// Kart driving physics, 3D spline surface tracking, shortcut transitions, wall elasticity,
// inter-kart collisions, checkpoint lap progression, and exact single-360° spin-out recovery.

import { KART_ROSTER, PHYSICS, TOTAL_LAPS } from './config.js';
import { resetDriftState, updateKartDrift } from './drift.js';

export function createKarts(track) {
  return KART_ROSTER.map((spec, idx) => {
    const slot = track.getGridSlot(idx);
    return {
      ...spec,
      gridSlot: idx,
      x: slot.x,
      y: slot.y,
      z: slot.z,
      vy: 0,
      heading: slot.heading,
      speed: 0,
      steerVisual: 0,
      wheelSpin: 0,
      grounded: true,
      s: slot.s,
      prevS: slot.s,
      lateral: slot.lateral,
      onShortcut: false,
      enteredShortcutThisLap: false,
      pitch: 0,
      roll: 0,
      roadUp: { x: 0, y: 1, z: 0 },
      roadTan: { x: slot.pt.tx, y: slot.pt.ty, z: slot.pt.tz },

      // Drift & boost state
      drifting: false,
      driftDir: 0,
      driftCharge: 0,
      driftTier: 0,
      visualSlip: 0,
      hopTimer: 0,
      prevDriftInput: false,
      boostTimer: 0,
      boostPower: 0,
      boostSource: '',

      // Item & status effects
      heldItem: null,
      itemRouletteTimer: 0,
      pendingItem: null,
      shieldTimer: 0,
      typhoonTimer: 0,
      spinTimer: 0,
      spinTotal: PHYSICS.spinDuration,
      spinAngle: 0,
      invulnTimer: 0,
      incomingThreat: null,

      // Race progress
      lap: 1,
      checkpointMask: 0,
      totalProgress: -(idx * 10 + 10),
      rank: idx + 1,
      finished: false,
      finishTime: 0,
      lapStartTime: 0,
      bestLapTime: Infinity,
      lapTimes: [],
      wrongWay: false,

      // Telemetry for post-race summary
      stats: {
        driftBoosts: 0,
        shortcutsTaken: 0,
        itemsHit: 0,
        topSpeedKmh: 0,
      },

      // AI controller memory
      aiTargetLat: slot.lateral,
      aiItemCooldown: 2.2 + idx * 0.4,
      aiWantShortcut: false,
    };
  });
}

/**
 * Triggers a clean, readable 360-degree single spin-out when hit by an item.
 * Exactly one full rotation (2*PI) over PHYSICS.spinDuration with brief post-hit invulnerability.
 */
export function triggerSingleSpinOut(kart, sourceLabel = 'HIT', hooks = null) {
  if (kart.invulnTimer > 0 || kart.finished) return false;
  if (kart.typhoonTimer > 0) return false;

  if (kart.shieldTimer > 0) {
    kart.shieldTimer = 0;
    kart.boostTimer = Math.max(kart.boostTimer, 0.85);
    kart.boostPower = Math.max(kart.boostPower, 16);
    kart.boostSource = 'AEGIS PARRY';
    kart.invulnTimer = 1.0;
    hooks?.onShieldBlock?.(kart, sourceLabel);
    return false;
  }

  resetDriftState(kart);
  kart.spinTotal = PHYSICS.spinDuration;
  kart.spinTimer = PHYSICS.spinDuration;
  kart.spinAngle = 0;
  kart.invulnTimer = PHYSICS.spinDuration + PHYSICS.invulnDuration;
  kart.speed = Math.min(kart.speed * 0.42, 18);
  kart.boostTimer = 0;
  kart.boostPower = 0;
  hooks?.onSpinOut?.(kart, sourceLabel);
  return true;
}

export function stepKartPhysics(kart, input, track, raceTime, dt, hooks) {
  // Update timers
  if (kart.invulnTimer > 0) kart.invulnTimer = Math.max(0, kart.invulnTimer - dt);
  if (kart.shieldTimer > 0) kart.shieldTimer = Math.max(0, kart.shieldTimer - dt);
  if (kart.typhoonTimer > 0) kart.typhoonTimer = Math.max(0, kart.typhoonTimer - dt);
  if (kart.boostTimer > 0) {
    kart.boostTimer = Math.max(0, kart.boostTimer - dt);
    if (kart.boostTimer === 0) kart.boostPower = 0;
  }

  // Exact single 360° spin-out animation
  if (kart.spinTimer > 0) {
    kart.spinTimer = Math.max(0, kart.spinTimer - dt);
    const p = 1 - kart.spinTimer / kart.spinTotal;
    // Ease-out single rotation from 0 to exactly 2*PI radians
    const eased = 1 - Math.pow(1 - p, 2.2);
    kart.spinAngle = eased * Math.PI * 2;
    if (kart.spinTimer === 0) {
      kart.spinAngle = 0;
    }
  }

  // Drift update
  updateKartDrift(kart, input, dt, hooks);

  // Project onto track / shortcut before moving
  const preProj = track.projectPoint(kart.x, kart.z, kart.s, true);
  const offroad = !preProj.onShortcut && Math.abs(preProj.lateral) > preProj.halfWidth - 1.1;

  // Steering (visual + angular velocity)
  const steerInput = Math.max(-1, Math.min(1, input.steer || 0));
  kart.steerVisual += (steerInput - kart.steerVisual) * Math.min(1, dt * 12);

  if (kart.spinTimer <= 0) {
    const speedFactor = Math.min(1, Math.abs(kart.speed) / 14);
    const dirSign = kart.speed >= -0.5 ? 1 : -1;
    let turnRate = 0;
    if (kart.drifting) {
      turnRate = -(kart.driftDir * PHYSICS.driftSteerBase + steerInput * PHYSICS.driftSteerAdjust) * 0.92;
    } else {
      turnRate = -steerInput * PHYSICS.steerRate * (0.45 + 0.55 * speedFactor) * dirSign;
    }
    kart.heading += turnRate * dt;
  }

  // Speed & acceleration
  const isTyphoon = kart.typhoonTimer > 0;
  const isBoosting = kart.boostTimer > 0 || isTyphoon;
  let targetCap = offroad && !isBoosting ? PHYSICS.offroadSpeed : PHYSICS.maxSpeed;
  if (kart.boostTimer > 0) targetCap = Math.max(targetCap, PHYSICS.maxSpeed + kart.boostPower);
  if (isTyphoon) targetCap = PHYSICS.typhoonSpeed;

  const throttle = isTyphoon ? 1 : (input.throttle || 0);
  const brake = isTyphoon ? 0 : (input.brake || 0);

  if (kart.spinTimer > 0) {
    kart.speed += (14 - kart.speed) * Math.min(1, dt * 2.5);
  } else if (isBoosting) {
    const boostAccel = isTyphoon ? 62 : 52;
    kart.speed += (targetCap - kart.speed) * Math.min(1, dt * 4.4);
    kart.speed = Math.min(targetCap, kart.speed + boostAccel * 0.2 * dt);
  } else if (throttle > 0) {
    const accelMul = kart.speed < 25 ? 1.25 : 0.92;
    kart.speed += PHYSICS.accel * accelMul * throttle * dt;
    if (kart.speed > targetCap) {
      kart.speed += (targetCap - kart.speed) * Math.min(1, dt * 4.0);
    }
  } else if (brake > 0) {
    if (kart.speed > 1.5) {
      kart.speed = Math.max(0, kart.speed - PHYSICS.brakeDecel * brake * dt);
    } else {
      kart.speed = Math.max(PHYSICS.reverseMax, kart.speed - 22 * brake * dt);
    }
  } else {
    if (Math.abs(kart.speed) < 0.4) kart.speed = 0;
    else kart.speed -= Math.sign(kart.speed) * PHYSICS.coastDecel * dt;
  }

  // Gentle auto-guidance along centerline during Typhoon comeback storm
  if (isTyphoon) {
    const desiredHeading = Math.atan2(preProj.tx, preProj.tz);
    let diff = desiredHeading - kart.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    kart.heading += diff * Math.min(1, dt * 6.5);
  }

  // Integrate horizontal motion
  const fwdX = Math.sin(kart.heading);
  const fwdZ = Math.cos(kart.heading);
  kart.x += fwdX * kart.speed * dt;
  kart.z += fwdZ * kart.speed * dt;

  // Re-project after step to clamp boundaries & track elevation
  const proj = track.projectPoint(kart.x, kart.z, kart.s, true);
  const wasShortcut = kart.onShortcut;
  kart.onShortcut = proj.onShortcut;
  if (kart.onShortcut && !wasShortcut) {
    kart.stats.shortcutsTaken++;
    kart.boostTimer = Math.max(kart.boostTimer, 0.95);
    kart.boostPower = Math.max(kart.boostPower, 18);
    kart.boostSource = track.shortcut.name;
    hooks?.onShortcutEnter?.(kart, track.shortcut.name);
  }
  if (!kart.onShortcut && wasShortcut) {
    // Leap boost upon exiting shortcut bridge back onto main track
    kart.vy = Math.max(kart.vy, 7.2);
    kart.grounded = false;
    kart.boostTimer = Math.max(kart.boostTimer, track.shortcut.boostOut);
    kart.boostPower = Math.max(kart.boostPower, 20);
    kart.boostSource = 'SHORTCUT EXIT';
  }

  // Elastic illuminated guardrail constraint
  const maxLat = proj.halfWidth - PHYSICS.kartRadius;
  if (Math.abs(proj.lateral) > maxLat) {
    const sign = Math.sign(proj.lateral);
    const excess = Math.abs(proj.lateral) - maxLat;
    kart.x -= proj.rx * sign * excess;
    kart.z -= proj.rz * sign * excess;
    kart.lateral = sign * maxLat;

    // Redirect heading softly along track tangent on guardrail graze
    const wallDot = fwdX * proj.rx * sign + fwdZ * proj.rz * sign;
    if (wallDot > 0.08) {
      const tanHeading = Math.atan2(proj.tx, proj.tz);
      let dH = tanHeading - kart.heading;
      while (dH > Math.PI) dH -= Math.PI * 2;
      while (dH < -Math.PI) dH += Math.PI * 2;
      kart.heading += dH * 0.42;
      kart.speed *= (1 - PHYSICS.wallBounce * Math.min(0.65, wallDot));
      hooks?.onWallScrape?.(kart);
    }
  } else {
    kart.lateral = proj.lateral;
  }

  // Vertical integration (gravity + smooth suspension onto road surface)
  kart.vy -= PHYSICS.gravity * dt;
  kart.y += kart.vy * dt;
  if (kart.y <= proj.roadY) {
    kart.y = proj.roadY;
    kart.vy = 0;
    kart.grounded = true;
  } else {
    kart.grounded = false;
  }

  // Smooth surface orientation (pitch along slope, roll along bank)
  const targetPitch = -Math.asin(Math.max(-0.45, Math.min(0.45, proj.ty)));
  const targetRoll = Math.atan2(proj.ry, proj.uy);
  kart.pitch += (targetPitch - kart.pitch) * Math.min(1, dt * 10);
  kart.roll += (targetRoll - kart.roll) * Math.min(1, dt * 10);
  kart.roadUp = { x: proj.ux, y: proj.uy, z: proj.uz };
  kart.roadTan = { x: proj.tx, y: proj.ty, z: proj.tz };

  // Wheel rotation & telemetry
  kart.wheelSpin += kart.speed * dt * 1.45;
  const kmh = Math.round(Math.abs(kart.speed) * 3.1);
  if (kmh > kart.stats.topSpeedKmh) kart.stats.topSpeedKmh = kmh;

  // Boost pad detection
  for (const pad of track.boostPads) {
    const pdx = kart.x - pad.x;
    const pdz = kart.z - pad.z;
    if (pdx * pdx + pdz * pdz < pad.radius * pad.radius && Math.abs(kart.y - pad.y) < 3.5) {
      if (kart.boostTimer < 0.7) {
        kart.boostTimer = Math.max(kart.boostTimer, 1.05);
        kart.boostPower = Math.max(kart.boostPower, 21);
        kart.boostSource = 'TURBO PAD';
        hooks?.onBoostPad?.(kart);
      }
    }
  }

  // Wrong-way check
  const dotForward = fwdX * proj.tx + fwdZ * proj.tz;
  kart.wrongWay = dotForward < -0.35 && kart.speed > 5;

  // Checkpoint & Lap counting
  kart.prevS = kart.s;
  kart.s = proj.s;
  const frac = kart.s / track.totalLength;
  if (frac > 0.20 && frac < 0.42) kart.checkpointMask |= 1;
  if (frac > 0.45 && frac < 0.70) kart.checkpointMask |= 2;
  if (frac > 0.72 && frac < 0.94) kart.checkpointMask |= 4;

  // Crossing finish gantry forward (prevS near end, s near 0)
  if (kart.prevS > track.totalLength * 0.82 && kart.s < track.totalLength * 0.18) {
    if (kart.checkpointMask === 7 && !kart.finished) {
      const lapDuration = raceTime - kart.lapStartTime;
      kart.lapTimes.push(lapDuration);
      if (lapDuration < kart.bestLapTime) kart.bestLapTime = lapDuration;
      kart.lapStartTime = raceTime;
      kart.checkpointMask = 0;

      if (kart.lap >= TOTAL_LAPS) {
        kart.finished = true;
        kart.finishTime = raceTime;
        hooks?.onFinish?.(kart);
      } else {
        kart.lap++;
        hooks?.onLapComplete?.(kart, kart.lap);
      }
    }
  }

  // Continuous progress metric for real-time 1st-6th rankings
  let normalizedS = kart.s;
  if (kart.lap === 1 && kart.checkpointMask === 0 && kart.s > track.totalLength * 0.75) {
    // Still behind start line on grid launch
    normalizedS = kart.s - track.totalLength;
  }
  if (kart.finished) {
    kart.totalProgress = TOTAL_LAPS * track.totalLength + 5000 - kart.finishTime * 20;
  } else {
    kart.totalProgress = (kart.lap - 1) * track.totalLength + normalizedS;
  }
}

export function resolveKartCollisions(karts, hooks) {
  const minDist = PHYSICS.kartRadius * 2.02;
  const minDist2 = minDist * minDist;

  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i];
      const b = karts[j];
      if (Math.abs(a.y - b.y) > 2.6) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d2 = dx * dx + dz * dz;
      if (d2 > 0.0001 && d2 < minDist2) {
        const d = Math.sqrt(d2);
        const nx = dx / d;
        const nz = dz / d;
        const overlap = (minDist - d) * 0.52;
        a.x -= nx * overlap;
        a.z -= nz * overlap;
        b.x += nx * overlap;
        b.z += nz * overlap;

        // Typhoon comeback smash spins collided rivals once!
        if (a.typhoonTimer > 0 && b.typhoonTimer <= 0) {
          if (triggerSingleSpinOut(b, 'TYPHOON RUSH', hooks)) a.stats.itemsHit++;
        } else if (b.typhoonTimer > 0 && a.typhoonTimer <= 0) {
          if (triggerSingleSpinOut(a, 'TYPHOON RUSH', hooks)) b.stats.itemsHit++;
        } else {
          const avg = (a.speed + b.speed) * 0.5;
          a.speed = a.speed * 0.75 + avg * 0.25;
          b.speed = b.speed * 0.75 + avg * 0.25;
          hooks?.onKartBump?.(a, b);
        }
      }
    }
  }
}

export function updateRaceStandings(karts) {
  const sorted = [...karts].sort((a, b) => b.totalProgress - a.totalProgress);
  for (let i = 0; i < sorted.length; i++) {
    sorted[i].rank = i + 1;
  }
  return sorted;
}

export function resetKartToTrack(kart, track) {
  const pt = track.sampleAt(kart.s);
  kart.x = pt.x;
  kart.y = pt.y + 0.4;
  kart.z = pt.z;
  kart.vy = 0;
  kart.heading = Math.atan2(pt.tx, pt.tz);
  kart.speed = 14;
  kart.lateral = 0;
  kart.onShortcut = false;
  resetDriftState(kart);
}
