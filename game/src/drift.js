// Intentional hop-into-drift system with 3-tier mini-turbo sparks and skid telemetry.

import { DRIFT_TIERS, PHYSICS } from './config.js';

export function resetDriftState(kart) {
  kart.drifting = false;
  kart.driftDir = 0;
  kart.driftCharge = 0;
  kart.driftTier = 0;
  kart.visualSlip = 0;
  kart.hopTimer = 0;
  kart.hopHeight = 0;
}

export function updateKartDrift(kart, input, dt, hooks) {
  // Hop impulse when player presses drift button on the ground
  const wantsDrift = Boolean(input.drift);
  if (wantsDrift && !kart.prevDriftInput && kart.grounded && kart.spinTimer <= 0) {
    kart.hopTimer = 0.19;
    kart.vy = Math.max(kart.vy, PHYSICS.hopVelocity);
    kart.grounded = false;
    hooks?.onHop?.(kart);
  }
  kart.prevDriftInput = wantsDrift;

  if (kart.hopTimer > 0) {
    kart.hopTimer = Math.max(0, kart.hopTimer - dt);
  }

  // Cancel drift if spinning out or nearly stopped
  if (kart.spinTimer > 0 || kart.speed < 18) {
    if (kart.drifting) {
      resetDriftState(kart);
    }
    kart.visualSlip += (0 - kart.visualSlip) * Math.min(1, dt * 10);
    return;
  }

  // Engage drift direction when holding drift + steering at speed
  if (wantsDrift && !kart.drifting) {
    if (Math.abs(input.steer) > 0.14 && kart.speed >= 22) {
      kart.drifting = true;
      kart.driftDir = input.steer > 0 ? 1 : -1;
      kart.driftCharge = 0;
      kart.driftTier = 0;
    }
  }

  if (kart.drifting) {
    if (!wantsDrift) {
      // Release drift -> trigger earned mini-turbo boost!
      const earnedTier = kart.driftTier;
      if (earnedTier > 0) {
        const tierSpec = DRIFT_TIERS[earnedTier - 1];
        kart.boostTimer = Math.max(kart.boostTimer, tierSpec.boostDuration);
        kart.boostPower = Math.max(kart.boostPower, tierSpec.boostPower);
        kart.boostSource = tierSpec.label;
        kart.stats.driftBoosts++;
        hooks?.onMiniTurbo?.(kart, tierSpec);
      }
      kart.drifting = false;
      kart.driftDir = 0;
      kart.driftCharge = 0;
      kart.driftTier = 0;
    } else {
      // Steering deeper into the turn charges drift faster (rewards tight apex lines!)
      const intoTurn = input.steer * kart.driftDir;
      const chargeRate = 0.85 + Math.max(0, intoTurn) * 0.72 + (kart.speed / PHYSICS.maxSpeed) * 0.25;
      kart.driftCharge += dt * chargeRate;

      let newTier = 0;
      for (const spec of DRIFT_TIERS) {
        if (kart.driftCharge >= spec.chargeTime) newTier = spec.tier;
      }
      if (newTier > kart.driftTier) {
        kart.driftTier = newTier;
        hooks?.onDriftTierUp?.(kart, DRIFT_TIERS[newTier - 1]);
      }

      const targetSlip = kart.driftDir * (0.34 + Math.max(-0.15, intoTurn) * 0.14);
      kart.visualSlip += (targetSlip - kart.visualSlip) * Math.min(1, dt * 11);
      return;
    }
  }

  // Smoothly recover visual slip back to straight
  kart.visualSlip += (0 - kart.visualSlip) * Math.min(1, dt * 9);
}
