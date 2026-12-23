// Competitive AI racers that read apex racing lines, drift through hairpins,
// opportunistically take shortcuts, deploy items tactically, and keep races exciting.

export function computeAiInput(kart, karts, track, itemWorld, dt) {
  const player = karts[0];
  const sc = track.shortcut;

  // Decide whether to dive into the shortcut when approaching entry
  const sFrac = kart.s / track.totalLength;
  const scEntryFrac = sc.entryS / track.totalLength;
  if (Math.abs(sFrac - (scEntryFrac - 0.035)) < 0.015 && !kart.aiWantShortcut) {
    kart.aiWantShortcut = Math.random() < (kart.shortcutBias || 0.4);
  }
  if (sFrac > sc.exitS / track.totalLength + 0.03) {
    kart.aiWantShortcut = false;
  }

  let targetX;
  let targetZ;
  let upcomingCurve = 0;

  if ((kart.onShortcut || kart.aiWantShortcut) && sFrac >= scEntryFrac - 0.04 && sFrac <= sc.exitS / track.totalLength + 0.01) {
    // Steer cleanly along shortcut nodes
    let bestNodeIdx = 0;
    let bestD = Infinity;
    for (let i = 0; i < sc.nodes.length; i++) {
      const nd = sc.nodes[i];
      const d = Math.hypot(nd.x - kart.x, nd.z - kart.z);
      if (d < bestD) { bestD = d; bestNodeIdx = i; }
    }
    const lookIdx = Math.min(sc.nodes.length - 1, bestNodeIdx + 6);
    const tgt = sc.nodes[lookIdx];
    targetX = tgt.x;
    targetZ = tgt.z;
  } else {
    const lookAhead = 24 + kart.speed * 0.28;
    const ahead = track.sampleAt(kart.s + lookAhead);
    const farAhead = track.sampleAt(kart.s + lookAhead + 26);
    upcomingCurve = ahead.curvature + farAhead.curvature * 0.65;

    // Apex racing line: hug the inside of upcoming turns, or aim for nearby boost pads/item boxes
    let desiredLat = Math.sign(upcomingCurve) * Math.min(ahead.halfWidth * 0.56, Math.abs(upcomingCurve) * 14);
    if (Math.abs(upcomingCurve) < 0.06) {
      desiredLat = ((kart.id % 3) - 1) * 3.8;
    }

    // Steer around visible traps ahead
    for (const trap of itemWorld.traps) {
      const dist = Math.hypot(trap.x - kart.x, trap.z - kart.z);
      if (dist < 26) {
        const trapLat = (trap.x - ahead.x) * ahead.rx + (trap.z - ahead.z) * ahead.rz;
        if (Math.abs(trapLat - desiredLat) < 3.6) {
          desiredLat += trapLat > 0 ? -4.5 : 4.5;
        }
      }
    }

    desiredLat = Math.max(-(ahead.halfWidth - 2.6), Math.min(ahead.halfWidth - 2.6, desiredLat));
    kart.aiTargetLat += (desiredLat - kart.aiTargetLat) * Math.min(1, dt * 3.6);
    targetX = ahead.x + ahead.rx * kart.aiTargetLat;
    targetZ = ahead.z + ahead.rz * kart.aiTargetLat;
  }

  const desiredHeading = Math.atan2(targetX - kart.x, targetZ - kart.z);
  let diff = desiredHeading - kart.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;

  // Note: physics turnRate uses -steerInput, so positive diff (turn left in XZ) needs negative steer
  const steer = Math.max(-1, Math.min(1, -diff * 2.15));

  // Mild rubber-banding so packs stay dramatic without feeling unfair to a skilled player
  let throttle = kart.pace || 0.94;
  if (player && !player.finished) {
    const gap = kart.totalProgress - player.totalProgress;
    if (gap > 85) throttle = Math.min(throttle, 0.86);
    else if (gap < -95) throttle = Math.min(1.0, throttle + 0.08);
  }
  if (kart.finished) throttle = 0.72;

  const shouldDrift = Math.abs(upcomingCurve) > 0.24 && Math.abs(steer) > 0.32 && kart.speed > 36 && !kart.onShortcut;

  // Tactical item usage
  let useItem = false;
  if (kart.heldItem && !kart.finished) {
    kart.aiItemCooldown -= dt;
    if (kart.aiItemCooldown <= 0) {
      if (kart.heldItem === 'shockwave') {
        const rivalClose = karts.some((o) => o.id !== kart.id && Math.hypot(o.x - kart.x, o.z - kart.z) < 14);
        if (rivalClose) useItem = true;
      } else {
        useItem = true;
      }
      if (useItem) kart.aiItemCooldown = 2.6 + Math.random() * 2.4;
    }
  }

  return {
    throttle,
    brake: 0,
    steer,
    drift: shouldDrift,
    useItem,
  };
}
