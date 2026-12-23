// Detailed procedural 3D kart & driver assembly with steerable front wheels, twin boost flames,
// 3-tier drift spark emitters, jade hex shield, typhoon aura, and high-contrast number plates.

import * as THREE from '../vendor/three.module.min.js';
import { DRIFT_TIERS } from './config.js';

function makePlateTexture(code, bgHex, accentHex) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0d1322';
  ctx.fillRect(0, 0, 128, 96);
  ctx.strokeStyle = bgHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(5, 5, 118, 86);
  ctx.fillStyle = accentHex;
  ctx.fillRect(10, 10, 108, 12);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 54px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, 64, 58);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 14, 64, 64, 60);
  g.addColorStop(0, 'rgba(0,0,0,0.72)');
  g.addColorStop(0.65, 'rgba(0,0,0,0.34)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

const sharedShadowTex = makeShadowTexture();

export function createKartRig(kart) {
  const root = new THREE.Group();
  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: kart.body,
    roughness: 0.24,
    metalness: 0.42,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: kart.trim,
    roughness: 0.35,
    metalness: 0.3,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x121826,
    roughness: 0.6,
    metalness: 0.35,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd8e6f5,
    roughness: 0.18,
    metalness: 0.85,
  });
  const accentEmissive = new THREE.MeshStandardMaterial({
    color: kart.accent,
    emissive: kart.accent,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  // Ground contact shadow plane
  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 4.4),
    new THREE.MeshBasicMaterial({ map: sharedShadowTex, transparent: true, depthWrite: false })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.04;
  root.add(shadowMesh);

  // Under-chassis neon glow strip
  const underGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 3.1),
    new THREE.MeshBasicMaterial({
      color: kart.body,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  underGlow.rotation.x = -Math.PI / 2;
  underGlow.position.y = 0.08;
  bodyRig.add(underGlow);

  // Lower floor pan & rear diffuser
  const floorPan = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.22, 3.25), darkMat);
  floorPan.position.set(0, 0.36, 0);
  bodyRig.add(floorPan);

  // Sculpted main fuselage & tapered nose cone
  const mainHull = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.44, 2.35), bodyMat);
  mainHull.position.set(0, 0.64, -0.05);
  bodyRig.add(mainHull);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.32, 1.05), bodyMat);
  nose.position.set(0, 0.56, 1.42);
  nose.rotation.x = 0.14;
  bodyRig.add(nose);

  const frontWing = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.12, 0.46), trimMat);
  frontWing.position.set(0, 0.38, 1.78);
  bodyRig.add(frontWing);

  // Center racing stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 2.42), trimMat);
  stripe.position.set(0, 0.87, 0.22);
  bodyRig.add(stripe);

  // Twin sidepods with neon intake accents
  for (const side of [-1, 1]) {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 1.68), bodyMat);
    pod.position.set(side * 0.84, 0.56, -0.02);
    bodyRig.add(pod);

    const trimLine = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 1.56), accentEmissive);
    trimLine.position.set(side * 1.06, 0.62, -0.02);
    bodyRig.add(trimLine);
  }

  // Elevated carbon rear spoiler wing
  const wingDeck = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.11, 0.54), bodyMat);
  wingDeck.position.set(0, 1.24, -1.42);
  wingDeck.rotation.x = -0.15;
  bodyRig.add(wingDeck);
  for (const side of [-1, 1]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.56, 0.26), darkMat);
    strut.position.set(side * 0.56, 0.94, -1.38);
    bodyRig.add(strut);
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.62), trimMat);
    endplate.position.set(side * 1.02, 1.26, -1.42);
    bodyRig.add(endplate);
  }

  // Rear number plate (crisp high contrast for camera-behind readability)
  const plateTex = makePlateTexture(kart.code, kart.hex, '#ffbf3f');
  const plateMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.56),
    new THREE.MeshBasicMaterial({ map: plateTex })
  );
  plateMesh.position.set(0, 0.78, -1.55);
  plateMesh.rotation.y = Math.PI;
  bodyRig.add(plateMesh);

  // Tail light bar & front twin LED headlights
  const tailBar = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.14, 0.08),
    new THREE.MeshBasicMaterial({ color: 0xff2233 })
  );
  tailBar.position.set(0, 0.62, -1.64);
  bodyRig.add(tailBar);

  const headMat = new THREE.MeshBasicMaterial({ color: 0xe8fbff });
  for (const side of [-1, 1]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.13, 0.12), headMat);
    lamp.position.set(side * 0.52, 0.62, 1.88);
    bodyRig.add(lamp);
  }

  // Twin chrome exhaust pipes + animated turbo flame cones
  const flameMatOuter = new THREE.MeshBasicMaterial({
    color: 0x00eeff,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flameMatCore = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flames = [];
  for (const side of [-1, 1]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.65, 10), chromeMat);
    pipe.rotation.x = Math.PI / 2 - 0.18;
    pipe.position.set(side * 0.44, 0.72, -1.58);
    bodyRig.add(pipe);

    const flameGroup = new THREE.Group();
    flameGroup.position.set(side * 0.44, 0.78, -1.94);
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.55, 8), flameMatOuter);
    outer.rotation.x = -Math.PI / 2;
    outer.position.z = -0.68;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.0, 8), flameMatCore);
    inner.rotation.x = -Math.PI / 2;
    inner.position.z = -0.45;
    flameGroup.add(outer, inner);
    bodyRig.add(flameGroup);
    flames.push({ group: flameGroup, outer, inner });
  }

  // Driver torso, shoulders, scarf, helmet & glowing visor
  const driverGroup = new THREE.Group();
  driverGroup.position.set(0, 0.92, -0.18);
  const suitMat = new THREE.MeshStandardMaterial({ color: kart.trim, roughness: 0.45, metalness: 0.15 });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.48), suitMat);
  torso.position.y = 0.24;
  driverGroup.add(torso);

  const helmetMat = new THREE.MeshStandardMaterial({ color: kart.helmet, roughness: 0.18, metalness: 0.55 });
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.37, 16, 14), helmetMat);
  helmet.position.set(0, 0.74, 0.04);
  driverGroup.add(helmet);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.2, 0.26),
    new THREE.MeshStandardMaterial({
      color: kart.visor,
      emissive: kart.visor,
      emissiveIntensity: 1.25,
      roughness: 0.1,
      metalness: 0.8,
    })
  );
  visor.position.set(0, 0.74, 0.26);
  driverGroup.add(visor);
  bodyRig.add(driverGroup);

  // 4 chunky racing wheels (front pair pivots with steering; all 4 roll)
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x14171f, roughness: 0.85, metalness: 0.1 });
  const rimMat = new THREE.MeshStandardMaterial({
    color: kart.accent,
    emissive: kart.accent,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.75,
  });

  const wheels = [];
  const wheelSpecs = [
    { x: -1.04, y: 0.40, z: 1.16, r: 0.38, w: 0.36, front: true },
    { x: 1.04, y: 0.40, z: 1.16, r: 0.38, w: 0.36, front: true },
    { x: -1.12, y: 0.45, z: -1.05, r: 0.44, w: 0.48, front: false },
    { x: 1.12, y: 0.45, z: -1.05, r: 0.44, w: 0.48, front: false },
  ];
  for (const ws of wheelSpecs) {
    const pivot = new THREE.Group();
    pivot.position.set(ws.x, ws.y, ws.z);
    const spinGroup = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(ws.r, ws.r, ws.w, 14), tireMat);
    tire.rotation.z = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(ws.r * 0.62, ws.r * 0.62, ws.w + 0.03, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    spinGroup.add(tire, rim);
    pivot.add(spinGroup);
    bodyRig.add(pivot);
    wheels.push({ pivot, spinGroup, front: ws.front });
  }

  // 3-tier rear drift spark clusters
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0xffaa22,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const driftSparks = [];
  for (const side of [-1, 1]) {
    const cluster = new THREE.Group();
    cluster.position.set(side * 1.14, 0.24, -1.32);
    for (let k = 0; k < 4; k++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.95, 5), sparkMat);
      cone.rotation.x = -Math.PI / 2 - 0.18 + (k - 1.5) * 0.16;
      cone.rotation.z = (k - 1.5) * 0.28;
      cone.position.set((k - 1.5) * 0.08, 0.08, -0.35);
      cluster.add(cone);
    }
    cluster.visible = false;
    bodyRig.add(cluster);
    driftSparks.push(cluster);
  }

  // Jade Aegis hex shield bubble
  const shieldMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.15, 1),
    new THREE.MeshBasicMaterial({
      color: 0x00f5a0,
      wireframe: true,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
    })
  );
  shieldMesh.position.y = 0.95;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  // Typhoon Rush storm rings
  const typhoonGroup = new THREE.Group();
  const tRing1 = new THREE.Mesh(
    new THREE.TorusGeometry(2.1, 0.12, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xd84cff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
  );
  tRing1.rotation.x = Math.PI / 2;
  tRing1.position.y = 0.7;
  const tRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.7, 0.1, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
  );
  tRing2.rotation.x = Math.PI / 2 + 0.25;
  tRing2.position.y = 1.15;
  typhoonGroup.add(tRing1, tRing2);
  typhoonGroup.visible = false;
  root.add(typhoonGroup);

  // Incoming threat red target reticle on ground around kart (items read before they hit!)
  const warningRing = new THREE.Mesh(
    new THREE.RingGeometry(2.35, 2.75, 28),
    new THREE.MeshBasicMaterial({
      color: 0xff2b3d,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  warningRing.rotation.x = -Math.PI / 2;
  warningRing.position.y = 0.14;
  warningRing.visible = false;
  root.add(warningRing);

  return {
    root,
    bodyRig,
    driverGroup,
    wheels,
    flames,
    flameMatOuter,
    driftSparks,
    sparkMat,
    shieldMesh,
    typhoonGroup,
    warningRing,
    tailBar,
  };
}

export function syncKartRig(rig, kart, elapsed) {
  rig.root.position.set(kart.x, kart.y, kart.z);
  rig.root.rotation.order = 'YXZ';
  rig.root.rotation.y = kart.heading - kart.visualSlip + kart.spinAngle;
  rig.root.rotation.x = kart.pitch;
  rig.root.rotation.z = kart.roll - kart.visualSlip * 0.22 - kart.steerVisual * 0.06;

  // Never hide the kart body completely during post-hit invulnerability; pulse under-glow instead
  rig.bodyRig.visible = true;

  // Driver leans into corners & drift
  rig.driverGroup.rotation.z = -kart.steerVisual * 0.24 - kart.visualSlip * 0.35;

  // Wheel steering & spin
  for (const w of rig.wheels) {
    if (w.front) w.pivot.rotation.y = -kart.steerVisual * 0.42;
    w.spinGroup.rotation.x = kart.wheelSpin;
  }

  // Twin exhaust flames scale with speed, countdown revving, or boost/typhoon
  const isBoosting = kart.boostTimer > 0 || kart.typhoonTimer > 0;
  const flicker = 0.85 + Math.sin(elapsed * 54 + kart.id * 2) * 0.22;
  const flameScaleZ = isBoosting
    ? (kart.typhoonTimer > 0 ? 2.5 : 1.95) * flicker
    : kart.speed > 10
      ? (0.35 + (kart.speed / 60) * 0.5) * flicker
      : 0.42 * flicker; // warm idle/launch grid glow
  const flameScaleXY = isBoosting ? 1.38 : 0.72;

  if (kart.typhoonTimer > 0) rig.flameMatOuter.color.setHex(0xe040ff);
  else if (isBoosting) rig.flameMatOuter.color.setHex(0x00f0ff);
  else rig.flameMatOuter.color.setHex(0xff8c2b);

  for (const f of rig.flames) {
    f.group.scale.set(flameScaleXY, flameScaleXY, flameScaleZ);
  }

  // 3-tier drift spark visual feedback
  const showSparks = kart.drifting && kart.grounded;
  if (showSparks) {
    const tierSpec = kart.driftTier > 0 ? DRIFT_TIERS[kart.driftTier - 1] : { color: 0xffd27a };
    rig.sparkMat.color.setHex(tierSpec.color);
    const pulse = (0.78 + kart.driftTier * 0.42) * (0.85 + Math.sin(elapsed * 65) * 0.25);
    for (const c of rig.driftSparks) {
      c.visible = true;
      c.scale.set(pulse, pulse, pulse * 1.25);
    }
  } else {
    for (const c of rig.driftSparks) c.visible = false;
  }

  // Shield & Typhoon visuals
  rig.shieldMesh.visible = kart.shieldTimer > 0;
  if (rig.shieldMesh.visible) {
    rig.shieldMesh.rotation.y = elapsed * 2.4;
    rig.shieldMesh.rotation.x = Math.sin(elapsed * 1.8) * 0.4;
  }
  rig.typhoonGroup.visible = kart.typhoonTimer > 0;
  if (rig.typhoonGroup.visible) {
    rig.typhoonGroup.rotation.y = elapsed * 8.5;
  }

  // Telegraph incoming hit reticle
  rig.warningRing.visible = Boolean(kart.incomingThreat) || kart.spinTimer > 0;
  if (rig.warningRing.visible) {
    const s = 1 + Math.sin(elapsed * 20) * 0.14;
    rig.warningRing.scale.set(s, s, 1);
    rig.warningRing.material.color.setHex(kart.spinTimer > 0 ? 0xffbb22 : 0xff2b3d);
  }
}
