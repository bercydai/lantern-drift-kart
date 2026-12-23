// Main orchestrator for Lantern Drift: Kuroshio Night Market.
// Manages Three.js renderer, dynamic chase camera, input bindings, race state machine,
// deterministic fixed-timestep simulation, and multi-track switching.

import * as THREE from '../vendor/three.module.min.js';
import { FIXED_DT, TOTAL_LAPS } from './config.js';
import { buildTrack } from './tracks.js';
import { createKarts, resetKartToTrack, resolveKartCollisions, stepKartPhysics, updateRaceStandings } from './physics.js';
import { createItemWorld, stepItemWorld, useHeldItem } from './items.js';
import { computeAiInput } from './ai.js';
import { buildRaceScene } from './scene.js';
import { createKartRig, syncKartRig } from './karts.js';
import { VfxSystem } from './vfx.js';
import { RaceHud } from './hud.js';
import { SoundEngine } from './audio.js';

const CAMERA_MODES = [
  { name: 'CHASE', dist: 10.2, height: 4.3, lookAhead: 12.0, fov: 64 },
  { name: 'LOW', dist: 7.8, height: 3.1, lookAhead: 14.5, fov: 72 },
  { name: 'WIDE', dist: 13.8, height: 6.4, lookAhead: 13.0, fov: 60 },
];

class LanternDriftGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.vfxCanvas = document.getElementById('vfx-canvas');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;

    this.camera = new THREE.PerspectiveCamera(64, 16 / 10, 0.4, 720);
    this.camPos = new THREE.Vector3(0, 6, 20);
    this.camLook = new THREE.Vector3(0, 3, -30);
    this.cameraModeIdx = 0;

    this.sound = new SoundEngine();
    this.keys = new Set();
    this.trackId = 'kuroshio';
    this.phase = 'ready'; // ready | countdown | racing | finished
    this.countdownTimer = 0;
    this.lastCountdownDigit = -1;
    this.raceTime = 0;
    this.elapsed = 0;
    this.accum = 0;
    this.lastFrame = performance.now();
    this.victoryOrbitAngle = 0;
    this.cameraOverride = null;

    this.hud = new RaceHud({
      onStartRace: () => this.startCountdown(),
      onRestart: () => this.loadTrack(this.trackId, true),
      onSelectTrack: (id) => this.loadTrack(id, false),
      onUseItem: () => this.triggerPlayerItem(),
      onToggleMute: () => {
        this.sound.setMuted(!this.sound.muted);
        this.hud.setMuteLabel(this.sound.muted);
      },
      onCycleCamera: () => {
        this.cameraModeIdx = (this.cameraModeIdx + 1) % CAMERA_MODES.length;
        this.hud.flashEvent(`CAMERA · ${CAMERA_MODES[this.cameraModeIdx].name}`, '#00f0ff', 1.1);
      },
    });

    this.bindInputs();
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());

    this.loadTrack('kuroshio', false);
    this.exposeTestApi();
    requestAnimationFrame((t) => this.loop(t));
  }

  bindInputs() {
    window.addEventListener('keydown', (e) => {
      this.sound.unlock();
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      this.keys.add(e.code);

      if (this.phase === 'ready' && (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyW' || e.code === 'ArrowUp')) {
        this.startCountdown();
        return;
      }
      if (this.phase === 'finished' && (e.code === 'Space' || e.code === 'Enter')) {
        this.loadTrack(this.trackId, true);
        return;
      }
      if (e.code === 'KeyE' || e.code === 'KeyF' || e.code === 'Enter') {
        this.triggerPlayerItem();
      } else if (e.code === 'KeyC') {
        this.cameraModeIdx = (this.cameraModeIdx + 1) % CAMERA_MODES.length;
        this.hud.flashEvent(`CAMERA · ${CAMERA_MODES[this.cameraModeIdx].name}`, '#00f0ff', 1.1);
      } else if (e.code === 'KeyR' && this.phase === 'racing') {
        resetKartToTrack(this.karts[0], this.track);
        this.hud.flashEvent('KART RESET TO TRACK', '#ffc847', 1.1);
      } else if (e.code === 'KeyM') {
        this.sound.setMuted(!this.sound.muted);
        this.hud.setMuteLabel(this.sound.muted);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      this.sound.unlock();
      if (e.button === 0 && this.phase === 'racing') {
        this.triggerPlayerItem();
      }
    });
  }

  handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.vfxCanvas.width = w;
    this.vfxCanvas.height = h;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  loadTrack(trackId, autoStart = false) {
    this.trackId = trackId;
    this.track = buildTrack(trackId);
    this.world = buildRaceScene(this.track);
    this.vfx = new VfxSystem(this.world.scene, this.vfxCanvas);
    this.karts = createKarts(this.track);
    this.itemWorld = createItemWorld();

    this.rigs = this.karts.map((k) => {
      const rig = createKartRig(k);
      this.world.scene.add(rig.root);
      syncKartRig(rig, k, 0);
      return rig;
    });

    this.raceTime = 0;
    this.victoryOrbitAngle = 0;
    this.cameraOverride = null;
    this.hud.setActiveTrack(this.track);

    // Position grid camera behind the 6-kart pack framing all 5 visual elements clearly
    this.snapCameraBehindGrid();

    if (autoStart) {
      this.startCountdown();
    } else {
      this.phase = 'ready';
      this.hud.setPhase('ready');
    }
  }

  snapCameraBehindGrid() {
    const startPt = this.track.sampleAt(0);
    // Elevate & pull back behind all 6 grid karts so every single kart (#01-#06), checkered finish gantry,
    // glowing track kerbs, and the upcoming item prism row frame 100% unobstructed!
    const backDist = 42.5;
    const camS = (this.track.totalLength - backDist) % this.track.totalLength;
    const camPt = this.track.sampleAt(camS);
    this.camPos.set(camPt.x, camPt.y + 9.4, camPt.z);
    this.camLook.set(startPt.x + startPt.tx * 20, startPt.y + 2.3, startPt.z + startPt.tz * 20);
    this.camera.fov = 58;
    this.camera.updateProjectionMatrix();
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  startCountdown() {
    this.sound.unlock();
    this.phase = 'countdown';
    this.countdownTimer = 2.6;
    this.lastCountdownDigit = 4;
    this.hud.setPhase('countdown');
  }

  triggerPlayerItem() {
    if (this.phase !== 'racing') return;
    const player = this.karts[0];
    useHeldItem(player, this.karts, this.track, this.itemWorld, this.buildHooks());
  }

  readPlayerInput() {
    const throttle = (this.keys.has('KeyW') || this.keys.has('ArrowUp')) ? 1 : 0;
    const brake = (this.keys.has('KeyS') || this.keys.has('ArrowDown')) ? 1 : 0;
    let steer = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) steer -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) steer += 1;
    const drift = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('Space');
    return { throttle, brake, steer, drift };
  }

  buildHooks() {
    return {
      onHop: (k) => {
        if (k.isPlayer) this.sound.playTone(260, 0.08, 'triangle', 0.14, 340);
      },
      onDriftTierUp: (k, spec) => {
        if (k.isPlayer) {
          this.sound.playDriftTier(spec.tier);
          this.hud.flashEvent(`DRIFT TIER ${spec.tier} · ${spec.label}!`, spec.hex, 1.0);
        }
      },
      onMiniTurbo: (k, spec) => {
        if (k.isPlayer) {
          this.sound.playBoost();
          this.hud.flashEvent(`BOOST! ${spec.label}`, spec.hex, 1.25);
        }
      },
      onBoostPad: (k) => {
        if (k.isPlayer) {
          this.sound.playBoost();
          this.hud.flashEvent('TURBO PAD BOOST!', '#00f5ff', 1.1);
        }
      },
      onShortcutEnter: (k, name) => {
        if (k.isPlayer) {
          this.sound.playShortcut();
          this.hud.flashEvent(`SHORTCUT FOUND · ${name}!`, '#36ffba', 2.0);
        }
      },
      onItemPickup: (k) => {
        if (k.isPlayer) this.sound.playItemPickup();
      },
      onItemReady: (k, itemId) => {
        if (k.isPlayer) this.sound.playTone(960, 0.12, 'sine', 0.18, 1280);
      },
      onItemUse: (k, itemId) => {
        if (k.isPlayer) {
          if (itemId === 'surge' || itemId === 'typhoon') this.sound.playBoost();
          else this.sound.playTone(540, 0.16, 'sawtooth', 0.2, 860);
        }
      },
      onShieldBlock: (k) => {
        this.vfx.emitBurst(k.x, k.y + 0.8, k.z, 0x00f5a0, 22);
        if (k.isPlayer) {
          this.sound.playBoost();
          this.hud.flashEvent('JADE AEGIS BLOCKED HIT · COUNTER-BOOST!', '#00f5a0', 1.6);
        }
      },
      onSpinOut: (k, sourceLabel) => {
        this.vfx.emitBurst(k.x, k.y + 0.8, k.z, 0xffaa22, 26);
        if (k.isPlayer) {
          this.sound.playSpinHit();
          this.hud.flashEvent(`HIT BY ${sourceLabel} · 360° SPIN!`, '#ff4838', 1.5);
        } else {
          this.hud.flashEvent(`${sourceLabel} HIT #${k.code} ${k.name} · 360° SPIN!`, '#ffc847', 1.5);
        }
      },
      onProjectileBurst: (x, y, z, col) => {
        this.vfx.emitBurst(x, y, z, col, 26);
      },
      onWallScrape: (k) => {
        if (Math.random() < 0.45) {
          this.vfx.spawnParticle(k.x, k.y + 0.5, k.z, (Math.random() - 0.5) * 12, 4, (Math.random() - 0.5) * 12, 0xffb347, 0.22);
        }
      },
      onLapComplete: (k, newLap) => {
        if (k.isPlayer) {
          this.sound.playShortcut();
          this.hud.flashEvent(newLap === TOTAL_LAPS ? 'FINAL LAP · 3 / 3!' : `LAP ${newLap} / ${TOTAL_LAPS}`, '#ffc847', 2.0);
        }
      },
      onFinish: (k) => {
        if (k.isPlayer) {
          this.phase = 'finished';
          this.hud.setPhase('finished');
          this.hud.bannerTimer = 0;
          this.hud.el.banner.classList.add('hidden');
          this.hud.showFinishResults(this.karts, k, this.track);
          this.vfx.emitVictoryFireworks(k.x, k.y, k.z);
          this.sound.playVictory();
        }
      },
    };
  }

  stepSimulation(dt) {
    this.elapsed += dt;
    const hooks = this.buildHooks();

    if (this.phase === 'countdown') {
      this.countdownTimer -= dt;
      const digit = Math.ceil(this.countdownTimer);
      if (digit > 0 && digit !== this.lastCountdownDigit) {
        this.lastCountdownDigit = digit;
        this.hud.showCountdown(String(digit), false);
        this.sound.playCountdown(false);
      }
      if (this.countdownTimer <= 0) {
        this.phase = 'racing';
        this.hud.showCountdown('GO!', true);
        this.sound.playCountdown(true);
        setTimeout(() => this.hud.hideCountdown(), 850);
      }
    }

    if (this.phase === 'racing' || this.phase === 'finished') {
      if (this.phase === 'racing') this.raceTime += dt;

      for (const kart of this.karts) {
        let input;
        if (kart.isPlayer && this.phase === 'racing') {
          input = this.readPlayerInput();
        } else {
          input = computeAiInput(kart, this.karts, this.track, this.itemWorld, dt);
          if (input.useItem) {
            useHeldItem(kart, this.karts, this.track, this.itemWorld, hooks);
          }
        }
        stepKartPhysics(kart, input, this.track, this.raceTime, dt, hooks);
        this.vfx.emitKartTrails(kart);
      }

      resolveKartCollisions(this.karts, hooks);
      stepItemWorld(this.itemWorld, this.karts, this.track, dt, hooks);
      updateRaceStandings(this.karts);
    }

    // Sync 3D rigs & environment
    for (let i = 0; i < this.karts.length; i++) {
      syncKartRig(this.rigs[i], this.karts[i], this.elapsed);
    }

    const lightState = this.phase === 'countdown'
      ? Math.max(1, Math.ceil(this.countdownTimer))
      : (this.phase === 'racing' && this.raceTime < 2.2 ? 'go' : 0);
    this.world.updateEnvironment(this.elapsed, lightState);
    this.world.syncDynamicItems(this.itemWorld, this.elapsed);

    const player = this.karts[0];
    this.vfx.update(dt, player, this.elapsed);
    this.updateCamera(dt, player);
    this.hud.update(player, this.karts, this.track, this.raceTime, dt, this.elapsed);

    this.sound.updateContinuous(
      Math.abs(player.speed) / 56,
      player.drifting,
      player.driftTier,
      player.boostTimer > 0 || player.typhoonTimer > 0,
      this.phase === 'racing'
    );
  }

  updateCamera(dt, player) {
    if (this.cameraOverride) {
      this.camera.position.set(this.cameraOverride.x, this.cameraOverride.y, this.cameraOverride.z);
      this.camera.lookAt(this.cameraOverride.lx, this.cameraOverride.ly, this.cameraOverride.lz);
      if (this.cameraOverride.fov) {
        this.camera.fov = this.cameraOverride.fov;
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    if (this.phase === 'ready') {
      // Gentle living breathing motion framing all 6 grid karts + finish gantry + item prisms ahead
      const startPt = this.track.sampleAt(0);
      const camPt = this.track.sampleAt((this.track.totalLength - 42.5) % this.track.totalLength);
      const sway = Math.sin(this.elapsed * 0.7) * 0.9;
      this.camPos.set(camPt.x + camPt.rx * sway, camPt.y + 9.4 + Math.sin(this.elapsed * 1.1) * 0.16, camPt.z + camPt.rz * sway);
      this.camLook.set(startPt.x + startPt.tx * 20, startPt.y + 2.3, startPt.z + startPt.tz * 20);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      return;
    }

    if (this.phase === 'finished') {
      this.victoryOrbitAngle += dt * 0.45;
      const dist = 14.5;
      const desiredPos = new THREE.Vector3(
        player.x + Math.sin(player.heading + 0.55 + Math.sin(this.victoryOrbitAngle) * 0.4) * dist,
        player.y + 5.2,
        player.z + Math.cos(player.heading + 0.55 + Math.sin(this.victoryOrbitAngle) * 0.4) * dist
      );
      this.camPos.lerp(desiredPos, Math.min(1, dt * 4));
      this.camLook.lerp(new THREE.Vector3(player.x, player.y + 2.2, player.z), Math.min(1, dt * 6));
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      return;
    }

    const mode = CAMERA_MODES[this.cameraModeIdx];
    const isBoost = player.boostTimer > 0 || player.typhoonTimer > 0;
    const camYaw = player.heading - player.visualSlip * 0.32;
    const backX = -Math.sin(camYaw);
    const backZ = -Math.cos(camYaw);
    const boostPull = isBoost ? 1.55 : 0;

    const desiredPos = new THREE.Vector3(
      player.x + backX * (mode.dist + boostPull),
      player.y + mode.height + (player.grounded ? 0 : 0.45),
      player.z + backZ * (mode.dist + boostPull)
    );
    const desiredLook = new THREE.Vector3(
      player.x + Math.sin(player.heading) * mode.lookAhead,
      player.y + 1.9,
      player.z + Math.cos(player.heading) * mode.lookAhead
    );

    const smooth = this.phase === 'countdown' ? 6.5 : 8.5;
    this.camPos.lerp(desiredPos, Math.min(1, dt * smooth));
    this.camLook.lerp(desiredLook, Math.min(1, dt * 11));

    // Dynamic FOV rush on boost / drift turbo (boost that reads!)
    const targetFov = mode.fov + Math.max(0, (player.speed - 36) * 0.25) + (isBoost ? 11 : 0);
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 7);
    this.camera.updateProjectionMatrix();

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  loop(now) {
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.accum += dt;
    while (this.accum >= FIXED_DT) {
      this.stepSimulation(FIXED_DT);
      this.accum -= FIXED_DT;
    }
    this.renderer.render(this.world.scene, this.camera);
    requestAnimationFrame((t) => this.loop(t));
  }

  // Lightweight live telemetry & debug hook for automated headless playtest verification
  exposeTestApi() {
    window.__LANTERN_DRIFT__ = {
      getState: () => ({
        phase: this.phase,
        trackId: this.trackId,
        raceTime: this.raceTime,
        player: {
          rank: this.karts[0].rank,
          lap: this.karts[0].lap,
          s: this.karts[0].s,
          speed: this.karts[0].speed,
          drifting: this.karts[0].drifting,
          driftTier: this.karts[0].driftTier,
          heldItem: this.karts[0].heldItem,
          onShortcut: this.karts[0].onShortcut,
          finished: this.karts[0].finished,
          stats: this.karts[0].stats,
        },
        karts: this.karts.map((k) => ({ id: k.id, name: k.name, rank: k.rank, lap: k.lap, s: k.s, spinTimer: k.spinTimer })),
      }),
      startImmediate: () => {
        this.phase = 'racing';
        this.hud.setPhase('racing');
        this.hud.hideCountdown();
      },
      stepFrames: (count) => {
        for (let i = 0; i < count; i++) this.stepSimulation(FIXED_DT);
        this.renderer.render(this.world.scene, this.camera);
      },
      getInternals: () => ({
        game: this,
        track: this.track,
        karts: this.karts,
        itemWorld: this.itemWorld,
        vfx: this.vfx,
        hud: this.hud,
      }),
    };
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new LanternDriftGame();
});
