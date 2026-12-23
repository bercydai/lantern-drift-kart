// Original comeback-oriented item system: prism pickup roulette, readable homing foxfire orbs,
// illuminated oil-lantern traps, expanding taiko shockwaves, jade shields, and typhoon rush.

import { ITEM_KEYS, ITEMS } from './config.js';
import { triggerSingleSpinOut } from './physics.js';

export function createItemWorld() {
  return {
    projectiles: [],
    traps: [],
    shockwaves: [],
    nextEntityId: 1,
  };
}

export function rollWeightedItem(rank, rng = Math.random) {
  const slot = Math.max(0, Math.min(5, rank - 1));
  let total = 0;
  for (const key of ITEM_KEYS) {
    total += ITEMS[key].weights[slot];
  }
  let pick = rng() * total;
  for (const key of ITEM_KEYS) {
    pick -= ITEMS[key].weights[slot];
    if (pick <= 0) return key;
  }
  return 'surge';
}

export function useHeldItem(kart, karts, track, itemWorld, hooks) {
  if (!kart.heldItem || kart.itemRouletteTimer > 0 || kart.spinTimer > 0) return false;
  const itemId = kart.heldItem;
  kart.heldItem = null;
  hooks?.onItemUse?.(kart, itemId);

  if (itemId === 'surge') {
    kart.boostTimer = Math.max(kart.boostTimer, 1.65);
    kart.boostPower = Math.max(kart.boostPower, 24);
    kart.boostSource = 'LANTERN SURGE';
    return true;
  }

  if (itemId === 'aegis') {
    kart.shieldTimer = 6.5;
    kart.boostTimer = Math.max(kart.boostTimer, 0.5);
    kart.boostPower = Math.max(kart.boostPower, 10);
    kart.boostSource = 'JADE AEGIS';
    return true;
  }

  if (itemId === 'typhoon') {
    kart.typhoonTimer = 3.8;
    kart.boostTimer = Math.max(kart.boostTimer, 3.8);
    kart.boostPower = Math.max(kart.boostPower, 28);
    kart.boostSource = 'TYPHOON RUSH';
    return true;
  }

  if (itemId === 'trap') {
    const backX = kart.x - Math.sin(kart.heading) * 3.8;
    const backZ = kart.z - Math.cos(kart.heading) * 3.8;
    itemWorld.traps.push({
      id: itemWorld.nextEntityId++,
      ownerId: kart.id,
      x: backX,
      y: kart.y + 0.55,
      z: backZ,
      radius: 2.35,
      armTimer: 0.35,
      ttl: 26,
      pulse: 0,
    });
    return true;
  }

  if (itemId === 'shockwave') {
    itemWorld.shockwaves.push({
      id: itemWorld.nextEntityId++,
      ownerId: kart.id,
      x: kart.x,
      y: kart.y + 0.4,
      z: kart.z,
      radius: 2.2,
      maxRadius: 17.5,
      speed: 34,
      hitIds: new Set(),
    });
    return true;
  }

  if (itemId === 'seeker') {
    // Target the closest rival currently ahead in race standings
    let target = null;
    let bestLead = Infinity;
    for (const other of karts) {
      if (other.id === kart.id || other.finished) continue;
      const lead = other.totalProgress - kart.totalProgress;
      if (lead > 2 && lead < bestLead) {
        bestLead = lead;
        target = other;
      }
    }
    if (!target) {
      // Fallback: pick whoever is closest ahead spatially
      let bestD = Infinity;
      for (const other of karts) {
        if (other.id === kart.id) continue;
        const d = Math.hypot(other.x - kart.x, other.z - kart.z);
        if (d < bestD) { bestD = d; target = other; }
      }
    }
    const fwdX = Math.sin(kart.heading);
    const fwdZ = Math.cos(kart.heading);
    itemWorld.projectiles.push({
      id: itemWorld.nextEntityId++,
      ownerId: kart.id,
      targetId: target ? target.id : null,
      x: kart.x + fwdX * 3.0,
      y: kart.y + 1.15,
      z: kart.z + fwdZ * 3.0,
      s: kart.s,
      heading: kart.heading,
      speed: 84,
      ttl: 5.5,
      trail: [],
    });
    return true;
  }

  return false;
}

export function stepItemWorld(itemWorld, karts, track, dt, hooks) {
  // Clear transient threat banners before refreshing
  for (const k of karts) {
    k.incomingThreat = null;
  }

  // 1. Update item prism boxes & pickup roulette
  for (const box of track.itemBoxes) {
    if (!box.active) {
      box.respawnTimer -= dt;
      if (box.respawnTimer <= 0) {
        box.active = true;
        box.respawnTimer = 0;
      }
      continue;
    }
    for (const k of karts) {
      if (k.finished) continue;
      const dx = k.x - box.x;
      const dz = k.z - box.z;
      if (dx * dx + dz * dz < 6.4 && Math.abs(k.y - (box.y - 1.2)) < 3.4) {
        box.active = false;
        box.respawnTimer = 4.2;
        if (!k.heldItem && k.itemRouletteTimer <= 0) {
          k.pendingItem = box.isShortcutBonus ? 'surge' : rollWeightedItem(k.rank);
          k.itemRouletteTimer = 0.55;
          hooks?.onItemPickup?.(k, box);
        }
        break;
      }
    }
  }

  for (const k of karts) {
    if (k.itemRouletteTimer > 0) {
      k.itemRouletteTimer = Math.max(0, k.itemRouletteTimer - dt);
      if (k.itemRouletteTimer === 0 && k.pendingItem) {
        k.heldItem = k.pendingItem;
        k.pendingItem = null;
        hooks?.onItemReady?.(k, k.heldItem);
      }
    }
  }

  // 2. Update homing Kitsune Seeker projectiles (clearly telegraphed before impact)
  for (let i = itemWorld.projectiles.length - 1; i >= 0; i--) {
    const p = itemWorld.projectiles[i];
    p.ttl -= dt;
    if (p.ttl <= 0) {
      itemWorld.projectiles.splice(i, 1);
      continue;
    }

    const target = p.targetId !== null ? karts.find((k) => k.id === p.targetId) : null;
    if (target && !target.finished) {
      const dist = Math.hypot(target.x - p.x, target.z - p.z);
      if (dist < 62) {
        target.incomingThreat = { kind: 'SEEKER', dist: Math.round(dist), x: p.x, z: p.z };
      }
      const desired = Math.atan2(target.x - p.x, target.z - p.z);
      let diff = desired - p.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.heading += Math.max(-4.6 * dt, Math.min(4.6 * dt, diff));
    } else {
      const proj = track.projectPoint(p.x, p.z, p.s, false);
      const desired = Math.atan2(proj.tx, proj.tz);
      let diff = desired - p.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.heading += diff * Math.min(1, dt * 4);
    }

    p.x += Math.sin(p.heading) * p.speed * dt;
    p.z += Math.cos(p.heading) * p.speed * dt;
    const road = track.projectPoint(p.x, p.z, p.s, true);
    p.s = road.s;
    p.y += (road.roadY + 1.15 - p.y) * Math.min(1, dt * 12);

    p.trail.push({ x: p.x, y: p.y, z: p.z });
    if (p.trail.length > 18) p.trail.shift();

    // Hit check
    let hit = false;
    for (const k of karts) {
      if (k.id === p.ownerId && p.ttl > 5.1) continue;
      const dx = k.x - p.x;
      const dz = k.z - p.z;
      if (dx * dx + dz * dz < 6.5 && Math.abs(k.y - (p.y - 1.0)) < 3.5) {
        const owner = karts.find((o) => o.id === p.ownerId);
        if (triggerSingleSpinOut(k, 'KITSUNE SEEKER', hooks) && owner) {
          owner.stats.itemsHit++;
        }
        hooks?.onProjectileBurst?.(p.x, p.y, p.z, 0xff4838);
        hit = true;
        break;
      }
    }
    if (hit) itemWorld.projectiles.splice(i, 1);
  }

  // 3. Update rear Oil Lantern traps (bright warning rings)
  for (let i = itemWorld.traps.length - 1; i >= 0; i--) {
    const trap = itemWorld.traps[i];
    trap.ttl -= dt;
    trap.pulse += dt * 5;
    if (trap.armTimer > 0) trap.armTimer = Math.max(0, trap.armTimer - dt);
    if (trap.ttl <= 0) {
      itemWorld.traps.splice(i, 1);
      continue;
    }

    let triggered = false;
    for (const k of karts) {
      if (trap.armTimer > 0 && k.id === trap.ownerId) continue;
      const dx = k.x - trap.x;
      const dz = k.z - trap.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < 360 && !k.incomingThreat) {
        const fwdDot = Math.sin(k.heading) * (trap.x - k.x) + Math.cos(k.heading) * (trap.z - k.z);
        if (fwdDot > 4) {
          k.incomingThreat = { kind: 'TRAP', dist: Math.round(Math.sqrt(d2)), x: trap.x, z: trap.z };
        }
      }
      if (d2 < trap.radius * trap.radius && Math.abs(k.y - trap.y) < 3.0) {
        const owner = karts.find((o) => o.id === trap.ownerId);
        if (triggerSingleSpinOut(k, 'OIL LANTERN', hooks) && owner && owner.id !== k.id) {
          owner.stats.itemsHit++;
        }
        hooks?.onProjectileBurst?.(trap.x, trap.y + 0.5, trap.z, 0xffc93c);
        triggered = true;
        break;
      }
    }
    if (triggered) itemWorld.traps.splice(i, 1);
  }

  // 4. Update expanding Taiko Shockwave rings
  for (let i = itemWorld.shockwaves.length - 1; i >= 0; i--) {
    const sw = itemWorld.shockwaves[i];
    const owner = karts.find((o) => o.id === sw.ownerId);
    if (owner) {
      sw.x = owner.x;
      sw.y = owner.y + 0.45;
      sw.z = owner.z;
    }
    sw.radius += sw.speed * dt;
    for (const k of karts) {
      if (k.id === sw.ownerId || sw.hitIds.has(k.id)) continue;
      const d = Math.hypot(k.x - sw.x, k.z - sw.z);
      if (d <= sw.radius + 1.2 && Math.abs(k.y - sw.y) < 4.0) {
        sw.hitIds.add(k.id);
        if (triggerSingleSpinOut(k, 'TAIKO PULSE', hooks) && owner) {
          owner.stats.itemsHit++;
        }
      }
    }
    if (sw.radius >= sw.maxRadius) {
      itemWorld.shockwaves.splice(i, 1);
    }
  }
}
