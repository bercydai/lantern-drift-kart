// Crisp sprite-based 3D VFX system: radiant drift sparks, soft tire smoke clouds,
// plasma boost trails, impact starbursts, road skidmarks, victory confetti, and 2D speed lines.

import * as THREE from '../vendor/three.module.min.js';
import { DRIFT_TIERS } from './config.js';

function createRadialGlowTexture(softness = 0.45) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(softness, 'rgba(255,255,255,0.68)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

const SPARK_TEX = createRadialGlowTexture(0.32);
const SMOKE_TEX = createRadialGlowTexture(0.52);

export class VfxSystem {
  constructor(scene, overlayCanvas) {
    this.scene = scene;
    this.overlay = overlayCanvas;
    this.ctx = overlayCanvas.getContext('2d');

    this.particles = [];
    this.particleGroup = new THREE.Group();
    scene.add(this.particleGroup);

    this.skids = [];
    this.skidMax = 150;
    this.skidGroup = new THREE.Group();
    scene.add(this.skidGroup);
    this.skidGeo = new THREE.PlaneGeometry(0.34, 1.35);
    this.skidMat = new THREE.MeshBasicMaterial({
      color: 0x04060b,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });

    this.confetti = [];
  }

  spawnParticle(x, y, z, vx, vy, vz, colorHex, ttl, isSmoke = false, size = 0.75) {
    if (this.particles.length > 220) {
      const oldest = this.particles.shift();
      this.particleGroup.remove(oldest.sprite);
    }
    const mat = new THREE.SpriteMaterial({
      map: isSmoke ? SMOKE_TEX : SPARK_TEX,
      color: colorHex,
      transparent: true,
      opacity: isSmoke ? 0.42 : 0.95,
      blending: isSmoke ? THREE.NormalBlending : THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(x, y, z);
    sprite.scale.set(size, size, 1);
    this.particleGroup.add(sprite);
    this.particles.push({ sprite, vx, vy, vz, ttl, maxTtl: ttl, isSmoke, size });
  }

  emitKartTrails(kart) {
    const yaw = kart.heading - kart.visualSlip;
    const sinY = Math.sin(yaw);
    const cosY = Math.cos(yaw);
    const rightX = cosY;
    const rightZ = -sinY;

    if (kart.drifting && kart.grounded) {
      const tierSpec = kart.driftTier > 0 ? DRIFT_TIERS[kart.driftTier - 1] : { color: 0xffcc66 };
      for (const side of [-1, 1]) {
        const wx = kart.x + rightX * side * 1.08 - sinY * 1.15;
        const wz = kart.z + rightZ * side * 1.08 - cosY * 1.15;
        const wy = kart.y + 0.24;

        const skid = new THREE.Mesh(this.skidGeo, this.skidMat);
        skid.position.set(wx, kart.y + 0.05, wz);
        skid.rotation.order = 'YXZ';
        skid.rotation.y = yaw;
        skid.rotation.x = -Math.PI / 2;
        this.skidGroup.add(skid);
        this.skids.push(skid);
        if (this.skids.length > this.skidMax) {
          this.skidGroup.remove(this.skids.shift());
        }

        if (Math.random() < 0.82) {
          this.spawnParticle(
            wx, wy, wz,
            -sinY * (10 + Math.random() * 10) + rightX * side * (3.5 + Math.random() * 4.5),
            2.2 + Math.random() * 4.2,
            -cosY * (10 + Math.random() * 10) + rightZ * side * (3.5 + Math.random() * 4.5),
            tierSpec.color,
            0.28 + Math.random() * 0.14,
            false,
            0.55 + kart.driftTier * 0.24
          );
        }

        if (Math.random() < 0.42) {
          this.spawnParticle(
            wx, wy + 0.2, wz,
            -sinY * 3.5 + (Math.random() - 0.5) * 2.4,
            1.4 + Math.random() * 1.4,
            -cosY * 3.5 + (Math.random() - 0.5) * 2.4,
            0xdbe8f8,
            0.44,
            true,
            1.05 + Math.random() * 0.45
          );
        }
      }
    }

    if (kart.boostTimer > 0 || kart.typhoonTimer > 0) {
      const col = kart.typhoonTimer > 0 ? 0xe040ff : 0x00f0ff;
      for (const side of [-1, 1]) {
        const ex = kart.x + rightX * side * 0.44 - sinY * 1.95;
        const ez = kart.z + rightZ * side * 0.44 - cosY * 1.95;
        this.spawnParticle(
          ex, kart.y + 0.72, ez,
          -sinY * 12 + (Math.random() - 0.5) * 2.5,
          (Math.random() - 0.3) * 1.6,
          -cosY * 12 + (Math.random() - 0.5) * 2.5,
          col,
          0.22,
          false,
          0.78
        );
      }
    }
  }

  emitBurst(x, y, z, colorHex = 0xff7b29, count = 24) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.3;
      const spd = 6 + Math.random() * 14;
      this.spawnParticle(
        x, y + 0.7, z,
        Math.cos(a) * spd,
        3.5 + Math.random() * 9.5,
        Math.sin(a) * spd,
        i % 3 === 0 ? 0xffffff : colorHex,
        0.5 + Math.random() * 0.26,
        false,
        0.9 + Math.random() * 0.45
      );
    }
  }

  emitVictoryFireworks(x, y, z) {
    const palette = [0xff3b30, 0x00f0ff, 0xffc847, 0x36ffba, 0xe040ff];
    for (let k = 0; k < 5; k++) {
      const ox = (k - 2) * 5.5;
      this.emitBurst(x + ox, y + 6.5 + (k % 2) * 3, z, palette[k % palette.length], 20);
    }
    for (let i = 0; i < 85; i++) {
      this.confetti.push({
        x: Math.random() * 1280,
        y: -Math.random() * 220,
        vx: (Math.random() - 0.5) * 85,
        vy: 135 + Math.random() * 175,
        size: 6 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 8,
        color: ['#ff3b30', '#00f0ff', '#ffc847', '#36ffba', '#e040ff', '#ffffff'][i % 6],
      });
    }
  }

  update(dt, playerKart, elapsed) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.ttl -= dt;
      if (p.ttl <= 0) {
        this.particleGroup.remove(p.sprite);
        this.particles.splice(i, 1);
        continue;
      }
      p.sprite.position.x += p.vx * dt;
      p.sprite.position.y += p.vy * dt;
      p.sprite.position.z += p.vz * dt;
      const life = p.ttl / p.maxTtl;
      if (p.isSmoke) {
        const s = p.size * (1 + (1 - life) * 1.45);
        p.sprite.scale.set(s, s, 1);
        p.sprite.material.opacity = life * 0.42;
      } else {
        p.vy -= 16 * dt;
        const s = p.size * (0.4 + life * 0.6);
        p.sprite.scale.set(s, s, 1);
        p.sprite.material.opacity = life;
      }
    }

    const w = this.overlay.width;
    const h = this.overlay.height;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, w, h);

    if (playerKart && !playerKart.finished) {
      const speedNorm = Math.max(0, (playerKart.speed - 44) / 36);
      const boostIntensity = playerKart.typhoonTimer > 0 ? 1.0 : (playerKart.boostTimer > 0 ? 0.85 : 0);
      const linePower = Math.min(1, speedNorm * 0.6 + boostIntensity * 0.72);

      if (linePower > 0.1) {
        const cx = w * 0.5;
        const cy = h * 0.46;
        const lineCount = Math.floor(24 + linePower * 28);
        ctx.save();
        for (let i = 0; i < lineCount; i++) {
          const angle = (i / lineCount) * Math.PI * 2 + Math.sin(elapsed * 20 + i) * 0.03;
          const innerR = (0.42 - linePower * 0.08) * Math.max(w, h) + ((i * 53 + Math.floor(elapsed * 300)) % 85);
          const outerR = 0.76 * Math.max(w, h);
          const x1 = cx + Math.cos(angle) * innerR;
          const y1 = cy + Math.sin(angle) * innerR;
          const x2 = cx + Math.cos(angle) * outerR;
          const y2 = cy + Math.sin(angle) * outerR;

          const grad = ctx.createLinearGradient(x1, y1, x2, y2);
          const accent = playerKart.typhoonTimer > 0
            ? '224, 64, 255'
            : (boostIntensity > 0 ? '0, 240, 255' : '255, 210, 130');
          grad.addColorStop(0, `rgba(${accent}, 0)`);
          grad.addColorStop(0.55, `rgba(${accent}, ${(0.24 + linePower * 0.36).toFixed(2)})`);
          grad.addColorStop(1, `rgba(255, 255, 255, ${(0.3 + linePower * 0.4).toFixed(2)})`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.4 + linePower * 2.0;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    if (this.confetti.length > 0) {
      for (const cf of this.confetti) {
        cf.x += cf.vx * dt;
        cf.y += cf.vy * dt;
        cf.rot += cf.vrot * dt;
        if (cf.y > h + 20) {
          cf.y = -18;
          cf.x = Math.random() * w;
        }
        ctx.save();
        ctx.translate(cf.x, cf.y);
        ctx.rotate(cf.rot);
        ctx.fillStyle = cf.color;
        ctx.fillRect(-cf.size * 0.5, -cf.size * 0.3, cf.size, cf.size * 0.6);
        ctx.restore();
      }
    }
  }
}
