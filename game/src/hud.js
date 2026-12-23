// High-contrast racing HUD: rank badge, lap counter, stopwatch, item roulette slot,
// real-time minimap with shortcut line and 6 color-coded karts, drift-charge gauge,
// incoming-hit alert, start banner, and victory podium scorecard.

import { DRIFT_TIERS, ITEM_KEYS, ITEMS, TOTAL_LAPS, TRACK_ORDER, TRACK_THEMES } from './config.js';

function ordinalSuffix(n) {
  if (n === 1) return 'ST';
  if (n === 2) return 'ND';
  if (n === 3) return 'RD';
  return 'TH';
}

export function formatRaceTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00.00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const cs = Math.floor((seconds * 100) % 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export class RaceHud {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.el = {
      trackName: document.getElementById('hud-track-name'),
      trackSub: document.getElementById('hud-track-sub'),
      minimap: document.getElementById('minimap-canvas'),
      posNum: document.getElementById('hud-pos-num'),
      posSuf: document.getElementById('hud-pos-suf'),
      lapVal: document.getElementById('hud-lap-val'),
      timerVal: document.getElementById('hud-timer-val'),
      itemSlot: document.getElementById('hud-item-slot'),
      itemIcon: document.getElementById('hud-item-icon'),
      itemName: document.getElementById('hud-item-name'),
      itemHint: document.getElementById('hud-item-hint'),
      speedNum: document.getElementById('hud-speed-num'),
      boostTag: document.getElementById('hud-boost-tag'),
      driftFill: document.getElementById('hud-drift-fill'),
      driftLabel: document.getElementById('hud-drift-label'),
      countdown: document.getElementById('hud-countdown'),
      banner: document.getElementById('hud-event-banner'),
      threat: document.getElementById('hud-threat-alert'),
      startOverlay: document.getElementById('start-overlay'),
      finishOverlay: document.getElementById('finish-overlay'),
      finishTitle: document.getElementById('finish-title'),
      finishSub: document.getElementById('finish-sub'),
      finishStats: document.getElementById('finish-stats'),
      finishTable: document.getElementById('finish-table'),
      trackButtons: document.getElementById('track-selector'),
      finishTrackButtons: document.getElementById('finish-track-selector'),
      muteBtn: document.getElementById('btn-mute'),
      camBtn: document.getElementById('btn-cam'),
    };
    this.mapCtx = this.el.minimap.getContext('2d');
    this.bannerTimer = 0;

    document.getElementById('btn-start-race').addEventListener('click', () => callbacks.onStartRace());
    document.getElementById('btn-race-again').addEventListener('click', () => callbacks.onRestart());
    this.el.itemSlot.addEventListener('click', () => callbacks.onUseItem());
    this.el.muteBtn.addEventListener('click', () => callbacks.onToggleMute());
    this.el.camBtn.addEventListener('click', () => callbacks.onCycleCamera());

    this.buildTrackButtons(this.el.trackButtons);
    this.buildTrackButtons(this.el.finishTrackButtons);
  }

  buildTrackButtons(container) {
    container.innerHTML = '';
    for (const id of TRACK_ORDER) {
      const t = TRACK_THEMES[id];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'track-pill';
      btn.dataset.trackId = id;
      btn.textContent = t.name;
      btn.addEventListener('click', () => this.callbacks.onSelectTrack(id));
      container.appendChild(btn);
    }
  }

  setActiveTrack(track) {
    this.el.trackName.textContent = track.theme.name.toUpperCase();
    this.el.trackSub.textContent = track.theme.subtitle;
    document.querySelectorAll('.track-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.trackId === track.id);
    });
  }

  setPhase(phase) {
    this.el.startOverlay.classList.toggle('hidden', phase !== 'ready');
    this.el.finishOverlay.classList.toggle('hidden', phase !== 'finished');
    if (phase !== 'countdown') {
      this.el.countdown.classList.add('hidden');
    }
  }

  showCountdown(text, isGo = false) {
    this.el.countdown.classList.remove('hidden');
    this.el.countdown.textContent = text;
    this.el.countdown.classList.toggle('go', isGo);
  }

  hideCountdown() {
    this.el.countdown.classList.add('hidden');
  }

  flashEvent(text, accent = '#00f0ff', duration = 1.9) {
    this.el.banner.textContent = text;
    this.el.banner.style.borderColor = accent;
    this.el.banner.style.color = '#ffffff';
    this.el.banner.style.boxShadow = `0 0 24px ${accent}66`;
    this.el.banner.classList.remove('hidden');
    this.bannerTimer = duration;
  }

  setMuteLabel(muted) {
    this.el.muteBtn.textContent = muted ? '🔇' : '🔊';
  }

  showFinishResults(karts, playerKart, track) {
    const standings = [...karts].sort((a, b) => a.rank - b.rank);
    const won = playerKart.rank === 1;
    this.el.finishTitle.textContent = won
      ? '1ST PLACE · CHAMPION'
      : `${playerKart.rank}${ordinalSuffix(playerKart.rank)} PLACE FINISH`;
    this.el.finishTitle.classList.toggle('champion', won);
    this.el.finishSub.textContent = `${track.theme.name.toUpperCase()} · LAP ${TOTAL_LAPS}/${TOTAL_LAPS} COMPLETE`;

    const bestLap = Number.isFinite(playerKart.bestLapTime) ? formatRaceTime(playerKart.bestLapTime) : '--:--.--';
    this.el.finishStats.innerHTML = `
      <div class="stat-chip"><span>TOTAL TIME</span><b>${formatRaceTime(playerKart.finishTime)}</b></div>
      <div class="stat-chip"><span>BEST LAP</span><b>${bestLap}</b></div>
      <div class="stat-chip"><span>DRIFT BOOSTS</span><b>${playerKart.stats.driftBoosts}</b></div>
      <div class="stat-chip"><span>SHORTCUTS</span><b>${playerKart.stats.shortcutsTaken}</b></div>
      <div class="stat-chip"><span>TOP SPEED</span><b>${playerKart.stats.topSpeedKmh} KM/H</b></div>
    `;

    this.el.finishTable.innerHTML = standings
      .map((k, idx) => {
        const estTime = k.finished
          ? formatRaceTime(k.finishTime)
          : `+${(Math.max(0.3, (playerKart.totalProgress - k.totalProgress) / 44)).toFixed(2)}s`;
        const cls = k.isPlayer ? 'row-player' : '';
        return `<tr class="${cls}">
          <td class="col-rank">${idx + 1}${ordinalSuffix(idx + 1)}</td>
          <td class="col-driver"><span class="swatch" style="background:${k.hex}"></span>#${k.code} ${k.name}</td>
          <td class="col-car">${k.title}</td>
          <td class="col-time">${estTime}</td>
        </tr>`;
      })
      .join('');
  }

  update(playerKart, karts, track, raceTime, dt, elapsed) {
    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer === 0) this.el.banner.classList.add('hidden');
    }

    // Position & Lap
    this.el.posNum.textContent = String(playerKart.rank);
    this.el.posSuf.textContent = ordinalSuffix(playerKart.rank);
    this.el.posNum.parentElement.classList.toggle('first-place', playerKart.rank === 1);
    this.el.lapVal.textContent = `${Math.min(TOTAL_LAPS, playerKart.lap)} / ${TOTAL_LAPS}`;
    this.el.timerVal.textContent = formatRaceTime(raceTime);

    // Speed & boost state
    const kmh = Math.round(Math.abs(playerKart.speed) * 3.1);
    this.el.speedNum.textContent = String(kmh);
    const isBoost = playerKart.boostTimer > 0 || playerKart.typhoonTimer > 0;
    this.el.boostTag.classList.toggle('active', isBoost);
    this.el.boostTag.textContent = isBoost ? (playerKart.boostSource || 'TURBO BOOST') : 'SHIFT · DRIFT';

    // 3-tier Drift Charge Gauge
    const chargeRatio = playerKart.drifting ? Math.min(1, playerKart.driftCharge / DRIFT_TIERS[2].chargeTime) : 0;
    this.el.driftFill.style.width = `${Math.round(chargeRatio * 100)}%`;
    if (playerKart.drifting && playerKart.driftTier > 0) {
      const spec = DRIFT_TIERS[playerKart.driftTier - 1];
      this.el.driftFill.style.background = spec.hex;
      this.el.driftLabel.textContent = `DRIFT TIER ${spec.tier} · ${spec.label}`;
      this.el.driftLabel.style.color = spec.hex;
    } else if (playerKart.drifting) {
      this.el.driftFill.style.background = '#ffe28a';
      this.el.driftLabel.textContent = 'CHARGING DRIFT...';
      this.el.driftLabel.style.color = '#ffe28a';
    } else {
      this.el.driftFill.style.background = '#38d6ff';
      this.el.driftLabel.textContent = isBoost ? 'TURBO ENGAGED!' : 'HOLD SHIFT TO DRIFT';
      this.el.driftLabel.style.color = isBoost ? '#00f5ff' : '#9ab4d6';
    }

    // Held Item / Roulette display
    if (playerKart.itemRouletteTimer > 0) {
      const cycleKey = ITEM_KEYS[Math.floor(elapsed * 22) % ITEM_KEYS.length];
      const spec = ITEMS[cycleKey];
      this.el.itemIcon.textContent = spec.icon;
      this.el.itemName.textContent = 'ROLLING...';
      this.el.itemSlot.style.borderColor = '#ffc847';
      this.el.itemHint.textContent = 'ITEM BOX';
    } else if (playerKart.heldItem) {
      const spec = ITEMS[playerKart.heldItem];
      this.el.itemIcon.textContent = spec.icon;
      this.el.itemName.textContent = spec.name;
      this.el.itemSlot.style.borderColor = spec.color;
      this.el.itemHint.textContent = 'PRESS E / CLICK';
    } else {
      this.el.itemIcon.textContent = '◈';
      this.el.itemName.textContent = 'NO ITEM';
      this.el.itemSlot.style.borderColor = 'rgba(130,175,230,0.38)';
      this.el.itemHint.textContent = 'HIT PRISM GATE';
    }

    // Incoming Threat or Wrong Way warning (items read before they hit!)
    if (playerKart.wrongWay) {
      this.el.threat.textContent = '⚠ WRONG WAY — TURN AROUND';
      this.el.threat.classList.remove('hidden');
    } else if (playerKart.incomingThreat) {
      const t = playerKart.incomingThreat;
      this.el.threat.textContent = `⚠ INCOMING ${t.kind} · ${t.dist}M`;
      this.el.threat.classList.remove('hidden');
    } else {
      this.el.threat.classList.add('hidden');
    }

    this.drawMinimap(track, karts);
  }

  drawMinimap(track, karts) {
    const ctx = this.mapCtx;
    const w = this.el.minimap.width;
    const h = this.el.minimap.height;
    ctx.clearRect(0, 0, w, h);

    const { minX, maxX, minZ, maxZ } = track.bounds;
    const pad = 18;
    const spanX = Math.max(1, maxX - minX);
    const spanZ = Math.max(1, maxZ - minZ);
    const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanZ);
    const ox = (w - spanX * scale) * 0.5 - minX * scale;
    const oy = (h - spanZ * scale) * 0.5 - minZ * scale;

    const mapX = (x) => ox + x * scale;
    const mapY = (z) => oy + z * scale;

    // Main circuit outline
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    track.samples.forEach((p, i) => {
      const mx = mapX(p.x);
      const my = mapY(p.z);
      if (i === 0) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    });
    ctx.closePath();
    ctx.strokeStyle = 'rgba(0, 220, 255, 0.36)';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.strokeStyle = '#d9eeff';
    ctx.lineWidth = 4.5;
    ctx.stroke();

    // Discoverable shortcut dashed golden line
    if (track.shortcut) {
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      track.shortcut.nodes.forEach((nd, i) => {
        const mx = mapX(nd.x);
        const my = mapY(nd.z);
        if (i === 0) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      });
      ctx.strokeStyle = '#36ffba';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.restore();
    }

    // Start / Finish marker tick
    const st = track.samples[0];
    const sx = mapX(st.x);
    const sy = mapY(st.z);
    ctx.strokeStyle = '#ff3b30';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx - st.rx * 7, sy - st.rz * 7);
    ctx.lineTo(sx + st.rx * 7, sy + st.rz * 7);
    ctx.stroke();

    // All 6 color-coded karts (player drawn on top with crisp white halo)
    for (let i = karts.length - 1; i >= 0; i--) {
      const k = karts[i];
      const kx = mapX(k.x);
      const ky = mapY(k.z);
      ctx.beginPath();
      ctx.arc(kx, ky, k.isPlayer ? 6.2 : 4.4, 0, Math.PI * 2);
      ctx.fillStyle = k.hex;
      ctx.fill();
      ctx.lineWidth = k.isPlayer ? 2.4 : 1.4;
      ctx.strokeStyle = k.isPlayer ? '#ffffff' : '#08101e';
      ctx.stroke();
    }
  }
}
