// Three.js 3D world builder: wet-reflection elevated highway ribbon with crisp red/white kerbs,
// lantern torii grand finish gantry, illuminated night-market harbor skyline, glowing shortcut bridge,
// corner chevron arrows, animated item prism gates, and dynamic telegraphed item meshes.

import * as THREE from '../vendor/three.module.min.js';

function createRoadTexture(theme) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Wet dark-slate asphalt with luminous specular center sheen
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#141a29');
  grad.addColorStop(0.14, '#24304a');
  grad.addColorStop(0.5, '#344568');
  grad.addColorStop(0.86, '#24304a');
  grad.addColorStop(1, '#141a29');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle asphalt grain + wet longitudinal streaks
  ctx.fillStyle = 'rgba(130, 220, 255, 0.05)';
  for (let i = 0; i < 42; i++) {
    ctx.fillRect(46 + (i * 43) % 420, 0, 3, 512);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
  for (let i = 0; i < 1400; i++) {
    ctx.fillRect((i * 73) % 512, (i * 197) % 512, 2, 3);
  }

  // Bold high-contrast red/ivory racing kerbs along both outer edges
  const kerbW = 38;
  const bands = 4;
  const bandH = 512 / bands;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 === 0 ? theme.kerbA : theme.kerbB;
    ctx.fillRect(0, i * bandH, kerbW, bandH);
    ctx.fillRect(512 - kerbW, i * bandH, kerbW, bandH);
  }

  // Luminous neon edge guide stripes
  ctx.fillStyle = theme.roadStripe;
  ctx.fillRect(kerbW + 3, 0, 8, 512);
  ctx.fillRect(512 - kerbW - 11, 0, 8, 512);

  // Warm gold dashed center racing line
  ctx.fillStyle = 'rgba(255, 212, 110, 0.72)';
  for (let y = 20; y < 512; y += 128) {
    ctx.fillRect(251, y, 10, 68);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShortcutTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#4e2716';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? '#6e381f' : '#592d19';
    ctx.fillRect(20, y + 2, 216, 28);
  }
  ctx.fillStyle = '#ffc847';
  ctx.fillRect(0, 0, 20, 256);
  ctx.fillRect(236, 0, 20, 256);
  ctx.fillStyle = '#36ffba';
  ctx.beginPath();
  ctx.moveTo(128, 30);
  ctx.lineTo(192, 116);
  ctx.lineTo(162, 116);
  ctx.lineTo(128, 72);
  ctx.lineTo(94, 116);
  ctx.lineTo(64, 116);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFinishStripTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  const cols = 16;
  const rows = 4;
  const cw = 512 / cols;
  const ch = 128 / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      ctx.fillStyle = (r + col) % 2 === 0 ? '#ffffff' : '#111622';
      ctx.fillRect(col * cw, r * ch, cw, ch);
    }
  }
  ctx.fillStyle = '#ff3b30';
  ctx.fillRect(0, 0, 512, 9);
  ctx.fillRect(0, 119, 512, 9);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNeonSignTexture(title, sub, borderColor, glowColor) {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 200;
  const ctx = c.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, 768, 200);
  bg.addColorStop(0, '#0d1428');
  bg.addColorStop(1, '#18142b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 200);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 748, 180);
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#fff9eb';
  ctx.font = '900 54px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 384, 78);
  ctx.fillStyle = borderColor;
  ctx.font = '800 28px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(sub, 384, 140);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBuildingFacadeTexture(warmHex, coolHex) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#1c2844');
  g.addColorStop(1, '#10182b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);

  // Illuminated harbor apartment / night-market shop windows
  const cols = 6;
  const rows = 14;
  for (let r = 1; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const hash = (r * 31 + col * 17) % 11;
      const x = 14 + col * 39;
      const y = 16 + r * 34;
      if (hash < 4) {
        ctx.fillStyle = warmHex;
      } else if (hash === 4 || hash === 5) {
        ctx.fillStyle = coolHex;
      } else if (hash === 6) {
        ctx.fillStyle = 'rgba(255, 130, 60, 0.55)';
      } else {
        ctx.fillStyle = 'rgba(18, 28, 48, 0.9)';
      }
      ctx.fillRect(x, y, 25, 19);
    }
  }
  // Glowing lower shopfront arcade
  ctx.fillStyle = warmHex;
  ctx.fillRect(10, 462, 236, 36);
  ctx.fillStyle = '#1b1414';
  ctx.fillRect(20, 470, 216, 20);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createItemFaceTexture(isBonus = false) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 128, 128);
  if (isBonus) {
    g.addColorStop(0, '#ffcf40');
    g.addColorStop(1, '#36ffba');
  } else {
    g.addColorStop(0, '#ff35b8');
    g.addColorStop(0.5, '#7c4dff');
    g.addColorStop(1, '#00e5ff');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 112, 112);
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#000000';
  ctx.shadowBlur = 8;
  ctx.font = '900 78px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBoostPadTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#08233c';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#00f5ff';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 240, 240);
  const colors = ['#00f5ff', '#ffc847', '#00f5ff'];
  for (let i = 0; i < 3; i++) {
    const y = 30 + i * 74;
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.moveTo(128, y);
    ctx.lineTo(212, y + 48);
    ctx.lineTo(182, y + 66);
    ctx.lineTo(128, y + 32);
    ctx.lineTo(74, y + 66);
    ctx.lineTo(44, y + 48);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createChevronTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#121a2d';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#ffbe2e';
  ctx.lineWidth = 7;
  ctx.strokeRect(4, 4, 248, 120);
  for (let i = 0; i < 3; i++) {
    const x = 36 + i * 74;
    ctx.fillStyle = i % 2 === 0 ? '#ffc847' : '#00f0ff';
    ctx.beginPath();
    ctx.moveTo(x, 18);
    ctx.lineTo(x + 36, 18);
    ctx.lineTo(x + 62, 64);
    ctx.lineTo(x + 36, 110);
    ctx.lineTo(x, 110);
    ctx.lineTo(x + 26, 64);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildRibbonMesh(nodes, closed, roadMat, underMat, repeatScale = 0.055) {
  const n = nodes.length;
  const segs = closed ? n : n - 1;
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  const underPos = [];
  const underIdx = [];

  for (let i = 0; i <= segs; i++) {
    const p = nodes[i % n];
    const hw = p.halfWidth;
    const lx = p.x - p.rx * hw;
    const ly = p.y - p.ry * hw;
    const lz = p.z - p.rz * hw;
    const rx = p.x + p.rx * hw;
    const ry = p.y + p.ry * hw;
    const rz = p.z + p.rz * hw;

    positions.push(lx, ly, lz, rx, ry, rz);
    normals.push(p.ux, p.uy, p.uz, p.ux, p.uy, p.uz);
    const v = (i === segs && closed) ? (nodes[n - 1].s + 2.5) * repeatScale : (p.s ?? p.dist ?? i * 2) * repeatScale;
    uvs.push(0, v, 1, v);

    const depth = 1.65;
    underPos.push(
      lx, ly - 0.04, lz,
      lx, ly - depth, lz,
      rx, ry - 0.04, rz,
      rx, ry - depth, rz
    );
  }

  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    // Counter-clockwise upward-facing road triangles so top surface catches full lighting & texture!
    indices.push(a, b, c, b, d, c);

    const u = i * 4;
    const v = u + 4;
    underIdx.push(u, v, u + 1, u + 1, v, v + 1);
    underIdx.push(u + 2, u + 3, v + 2, u + 3, v + 3, v + 2);
    underIdx.push(u + 1, v + 1, u + 3, u + 3, v + 1, v + 3);
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  roadGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  roadGeo.setIndex(indices);
  roadMat.side = THREE.DoubleSide;
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);

  const deckGeo = new THREE.BufferGeometry();
  deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(underPos, 3));
  deckGeo.setIndex(underIdx);
  deckGeo.computeVertexNormals();
  underMat.side = THREE.DoubleSide;
  const deckMesh = new THREE.Mesh(deckGeo, underMat);

  const group = new THREE.Group();
  group.add(roadMesh, deckMesh);
  return group;
}

function buildGuardrailStrips(nodes, closed, railColorA, railColorB) {
  const n = nodes.length;
  const segs = closed ? n : n - 1;
  const group = new THREE.Group();
  const matA = new THREE.MeshBasicMaterial({ color: railColorA, side: THREE.DoubleSide });
  const matB = new THREE.MeshBasicMaterial({ color: railColorB, side: THREE.DoubleSide });

  for (const side of [-1, 1]) {
    const pos = [];
    const idx = [];
    for (let i = 0; i <= segs; i++) {
      const p = nodes[i % n];
      const dist = p.halfWidth + 0.14;
      const bx = p.x + p.rx * side * dist;
      const by = p.y + p.ry * side * dist;
      const bz = p.z + p.rz * side * dist;
      pos.push(bx, by + 0.25, bz, bx, by + 0.62, bz);
    }
    for (let i = 0; i < segs; i++) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    group.add(new THREE.Mesh(geo, side > 0 ? matA : matB));
  }
  return group;
}

function buildLanternGantry(pt, theme, isFinish = false) {
  const g = new THREE.Group();
  g.position.set(pt.x, pt.y, pt.z);
  g.rotation.y = Math.atan2(pt.tx, pt.tz);

  const halfW = pt.halfWidth + 1.4;
  const height = isFinish ? 12.2 : 9.8;

  const pillarMat = new THREE.MeshStandardMaterial({
    color: isFinish ? 0xd92b32 : 0x2b3957,
    emissive: isFinish ? 0x450a0c : 0x0b1222,
    roughness: 0.36,
    metalness: 0.42,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffcf54,
    emissive: 0xff9e1c,
    emissiveIntensity: 0.65,
    roughness: 0.28,
    metalness: 0.68,
  });

  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.15, height, 1.15), pillarMat);
    pillar.position.set(side * halfW, height * 0.5 - 0.5, 0);
    g.add(pillar);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.55, 1.75), goldMat);
    cap.position.set(side * halfW, height - 0.2, 0);
    g.add(cap);
  }

  const beam = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 4.8, 0.95, 1.25), pillarMat);
  beam.position.set(0, height - 0.55, 0);
  g.add(beam);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 6.4, 0.58, 1.9), goldMat);
  roof.position.set(0, height + 0.25, 0);
  g.add(roof);

  // Warm glowing lanterns flanking the sides so center FINISH sign stays 100% unobstructed!
  const lanternWarm = new THREE.MeshBasicMaterial({ color: theme.lanternWarm });
  const lanternGold = new THREE.MeshBasicMaterial({ color: theme.lanternGold });
  const lanternPositions = isFinish
    ? [-0.90, -0.78, 0.78, 0.90]
    : [-0.82, -0.58, -0.34, -0.10, 0.10, 0.34, 0.58, 0.82];
  lanternPositions.forEach((u, i) => {
    const lx = u * halfW;
    const drop = isFinish ? (i % 2 === 0 ? 2.1 : 3.4) : 1.55 + Math.sin((i / 7) * Math.PI) * 0.55;
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 10, 8),
      i % 2 === 0 ? lanternWarm : lanternGold
    );
    lantern.scale.set(0.84, 1.25, 0.84);
    lantern.position.set(lx, height - 1.0 - drop, 0);
    g.add(lantern);
  });

  let lights = null;
  if (isFinish) {
    // Full-width unobstructed FINISH banner seated cleanly inside the pillars
    const signTex = createNeonSignTexture('START / FINISH', 'KUROSHIO GRAND PRIX · 3 LAPS', '#ffc847', '#ff6422');
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(halfW * 1.38, 2.9, 0.55),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    banner.position.set(0, height - 2.45, 0);
    g.add(banner);

    const checkMesh = new THREE.Mesh(
      new THREE.BoxGeometry(halfW * 1.92, 0.72, 0.62),
      new THREE.MeshBasicMaterial({ map: createFinishStripTexture() })
    );
    checkMesh.position.set(0, height - 4.35, 0);
    g.add(checkMesh);

    lights = [];
    for (let i = 0; i < 5; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x36ffba });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), mat);
      bulb.position.set((i - 2) * 1.75, height - 5.15, 0.45);
      g.add(bulb);
      lights.push(mat);
    }
  }

  return { group: g, lights };
}

function buildSkyDome(theme) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#' + theme.skyTop.toString(16).padStart(6, '0'));
  g.addColorStop(0.44, '#' + theme.skyHorizon.toString(16).padStart(6, '0'));
  g.addColorStop(0.58, theme.id === 'kuroshio' ? '#5e2c3e' : (theme.id === 'cinder' ? '#9e3c22' : '#136b74'));
  g.addColorStop(0.67, theme.id === 'kuroshio' ? '#25395e' : (theme.id === 'cinder' ? '#4a1b18' : '#0b384e'));
  g.addColorStop(1, '#' + theme.waterColor.toString(16).padStart(6, '0'));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);

  // Crisp tiny stars (avoid blurry blobs)
  ctx.fillStyle = 'rgba(255, 248, 228, 0.85)';
  for (let i = 0; i < 520; i++) {
    const sx = (i * 193.7) % 1024;
    const sy = (i * 71.3) % 210;
    const s = (i % 7 === 0) ? 2 : 1;
    ctx.fillRect(sx, sy, s, s);
  }

  // Luminous glowing crescent/full harbor moon on horizon
  const moonX = 512;
  const moonY = 175;
  const mg = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 86);
  mg.addColorStop(0, 'rgba(255, 244, 204, 0.95)');
  mg.addColorStop(0.32, 'rgba(255, 198, 108, 0.45)');
  mg.addColorStop(1, 'rgba(255, 160, 80, 0)');
  ctx.fillStyle = mg;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 86, 0, Math.PI * 2);
  ctx.fill();

  if (theme.id === 'aurora') {
    const ag = ctx.createLinearGradient(0, 75, 1024, 200);
    ag.addColorStop(0, 'rgba(30,255,180,0)');
    ag.addColorStop(0.3, 'rgba(40,255,190,0.45)');
    ag.addColorStop(0.65, 'rgba(80,190,255,0.4)');
    ag.addColorStop(1, 'rgba(30,255,180,0)');
    ctx.fillStyle = ag;
    ctx.fillRect(0, 85, 1024, 88);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.SphereGeometry(560, 28, 18),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
  );
}

function buildWaterPlane(theme) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#' + theme.waterColor.toString(16).padStart(6, '0');
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 620; i++) {
    const x = (i * 97) % 512;
    const y = (i * 53) % 512;
    const w = 16 + (i % 34);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 176, 72, 0.34)' : 'rgba(45, 240, 255, 0.30)';
    ctx.fillRect(x, y, w, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 24);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 1400),
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.14,
      metalness: 0.55,
      emissive: theme.waterGlow,
      emissiveIntensity: 0.24,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -2.2;
  return { mesh, tex };
}

function buildNightMarketScenery(track, theme) {
  const group = new THREE.Group();
  const signSpecs = [
    ['KUROSHIO RAMEN', 'OPEN UNTIL DAWN', '#ff7b29', '#ff3b30'],
    ['LANTERN DRIFT', 'MIDNIGHT HARBOR GP', '#00f0ff', '#00c8ff'],
    ['DRIFT TEA HOUSE', 'TURBO MATCHA', '#ffc847', '#ff9f1c'],
    ['HARBOR GARAGE', 'NITRO & TIRES', '#ff4d8d', '#e040ff'],
    ['PIER SHORTCUT', 'HIGH RISK · FAST', '#36ffba', '#00f0ff'],
  ];
  const signMats = signSpecs.map(
    ([t, s, b, g]) => new THREE.MeshBasicMaterial({ map: createNeonSignTexture(t, s, b, g) })
  );

  // Support piers beneath elevated viaduct
  const pierMat = new THREE.MeshStandardMaterial({ color: 0x263454, roughness: 0.65, metalness: 0.35 });
  for (let i = 0; i < track.samples.length; i += 20) {
    const p = track.samples[i];
    if (p.y > 2.4) {
      const h = p.y + 2.6;
      const pier = new THREE.Mesh(new THREE.BoxGeometry(2.4, h, 2.4), pierMat);
      pier.position.set(p.x, p.y - h * 0.5 - 1.2, p.z);
      group.add(pier);
    }
  }

  // Illuminated harbor towers & night-market shophouses with lit window grids
  const facadeWarmHex = '#' + theme.lanternGold.toString(16).padStart(6, '0');
  const facadeCoolHex = '#' + theme.railAlt.toString(16).padStart(6, '0');
  const facadeTexA = createBuildingFacadeTexture(facadeWarmHex, facadeCoolHex);
  const facadeTexB = createBuildingFacadeTexture('#ff8a3d', '#50f5ff');
  const bldgMatA = new THREE.MeshStandardMaterial({
    map: facadeTexA,
    emissiveMap: facadeTexA,
    emissive: 0xffffff,
    emissiveIntensity: 0.55,
    roughness: 0.5,
  });
  const bldgMatB = new THREE.MeshStandardMaterial({
    map: facadeTexB,
    emissiveMap: facadeTexB,
    emissive: 0xffffff,
    emissiveIntensity: 0.5,
    roughness: 0.5,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xc22b36,
    emissive: 0x420a10,
    roughness: 0.4,
  });
  const trimWarm = new THREE.MeshBasicMaterial({ color: theme.lanternGold });
  const trimCool = new THREE.MeshBasicMaterial({ color: theme.railAlt });

  for (let i = 0; i < track.samples.length; i += 13) {
    const p = track.samples[i];
    for (const side of [-1, 1]) {
      const offset = p.halfWidth + 13.5 + ((i * 7 + (side > 0 ? 5 : 11)) % 17);
      const bx = p.x + p.rx * side * offset;
      const bz = p.z + p.rz * side * offset;

      const check = track.projectPoint(bx, bz, null, true);
      if (Math.abs(check.lateral) < check.halfWidth + 7.2) continue;

      const h = 13 + ((i * 13 + (side > 0 ? 3 : 9)) % 28);
      const w = 8.5 + ((i * 5) % 8);
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), (i % 2 === 0) ? bldgMatA : bldgMatB);
      bldg.position.set(bx, h * 0.5 - 2.2, bz);
      group.add(bldg);

      // Pagoda roof eaves + neon roofline trim
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 2.2, 0.85, w + 2.2), roofMat);
      cap.position.set(bx, h - 1.85, bz);
      group.add(cap);

      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.48, w + 0.5), (i + side) % 2 === 0 ? trimWarm : trimCool);
      band.position.set(bx, h - 2.4, bz);
      group.add(band);

      if (i % 26 === 0) {
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 3.3), signMats[(i / 26 + (side > 0 ? 1 : 0)) % signMats.length]);
        sign.position.set(bx - p.rx * side * (w * 0.5 + 0.55), Math.min(h - 4, p.y + 6.8), bz - p.rz * side * (w * 0.5 + 0.55));
        sign.lookAt(p.x, p.y + 5.8, p.z);
        group.add(sign);
      }
    }
  }

  // Luminous corner chevron signs on outer edge of sharp turns
  const chevronMat = new THREE.MeshBasicMaterial({ map: createChevronTexture() });
  for (let i = 0; i < track.samples.length; i += 6) {
    const p = track.samples[i];
    if (Math.abs(p.curvature) > 0.20) {
      const outerSide = p.curvature > 0 ? -1 : 1;
      const dist = p.halfWidth + 1.3;
      const board = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.3, 0.24), chevronMat);
      board.position.set(
        p.x + p.rx * outerSide * dist,
        p.y + p.ry * outerSide * dist + 2.0,
        p.z + p.rz * outerSide * dist
      );
      board.lookAt(p.x - p.tx * 8, p.y + 1.8, p.z - p.tz * 8);
      group.add(board);
    }
  }

  // Sleek illuminated shortcut entrance arch (clear & non-intrusive)
  if (track.shortcut) {
    const scStart = track.shortcut.nodes[3];
    const scGate = new THREE.Group();
    scGate.position.set(scStart.x, scStart.y, scStart.z);
    scGate.rotation.y = Math.atan2(scStart.tx, scStart.tz);
    const signTex = createNeonSignTexture('SHORTCUT ▸', track.shortcut.name, '#36ffba', '#00f0ff');
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(9.6, 2.1, 0.36), new THREE.MeshBasicMaterial({ map: signTex }));
    signBoard.position.set(0, 6.8, 0);
    scGate.add(signBoard);
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.25, 7.2, 8),
        new THREE.MeshBasicMaterial({ color: 0x36ffba })
      );
      post.position.set(side * (track.shortcut.halfWidth + 0.35), 3.6, 0);
      scGate.add(post);
    }
    group.add(scGate);
  }

  // Floating glowing harbor lantern orbs drifting in sky atmosphere
  const orbGeo = new THREE.SphereGeometry(0.62, 10, 8);
  const orbMatA = new THREE.MeshBasicMaterial({ color: theme.lanternWarm });
  const orbMatB = new THREE.MeshBasicMaterial({ color: theme.lanternGold });
  const floatingOrbs = [];
  for (let i = 0; i < 52; i++) {
    const p = track.samples[(i * 10) % track.samples.length];
    const side = i % 2 === 0 ? 1 : -1;
    const mesh = new THREE.Mesh(orbGeo, i % 3 === 0 ? orbMatB : orbMatA);
    const baseY = p.y + 8.5 + (i % 7) * 2.6;
    mesh.position.set(p.x + p.rx * side * (p.halfWidth + 4 + (i % 5) * 3), baseY, p.z + p.rz * side * (p.halfWidth + 4));
    group.add(mesh);
    floatingOrbs.push({ mesh, baseY, phase: i * 0.7 });
  }

  return { group, floatingOrbs };
}

export function buildRaceScene(track) {
  const theme = track.theme;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(theme.fogColor, theme.fogNear + 35, theme.fogFar + 110);

  // Rich balanced lighting so vivid kart paint, red/white kerbs, and glowing night market all pop!
  const hemi = new THREE.HemisphereLight(0xaad0ff, 0x263858, 1.85);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(theme.sunColor, 2.2);
  keyLight.position.set(100, 165, 85);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(theme.rimColor, 1.45);
  rimLight.position.set(-130, 95, -110);
  scene.add(rimLight);

  scene.add(buildSkyDome(theme));
  const water = buildWaterPlane(theme);
  scene.add(water.mesh);

  // Main circuit ribbon + guardrails (upward normals + crisp kerbs)
  const roadTex = createRoadTexture(theme);
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: 0.34,
    metalness: 0.22,
    emissive: 0x101829,
    emissiveIntensity: 0.45,
  });
  const underMat = new THREE.MeshStandardMaterial({
    color: 0x18233a,
    roughness: 0.7,
    metalness: 0.35,
  });
  scene.add(buildRibbonMesh(track.samples, true, roadMat, underMat, 0.055));
  scene.add(buildGuardrailStrips(track.samples, true, theme.railGlow, theme.railAlt));

  // Discoverable Shortcut glowing wood/emerald bridge
  if (track.shortcut) {
    const scMat = new THREE.MeshStandardMaterial({
      map: createShortcutTexture(),
      emissive: 0x3b2210,
      emissiveIntensity: 0.65,
      roughness: 0.35,
    });
    scene.add(buildRibbonMesh(track.shortcut.nodes, false, scMat, underMat, 0.095));
    scene.add(buildGuardrailStrips(track.shortcut.nodes, false, 0x36ffba, 0xffc847));
  }

  // Painted Start/Finish checkered line on asphalt
  const startPt = track.sampleAt(0);
  const finishPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(startPt.width - 1.6, 5.2),
    new THREE.MeshBasicMaterial({ map: createFinishStripTexture(), polygonOffset: true, polygonOffsetFactor: -2 })
  );
  finishPlane.position.set(startPt.x, startPt.y + 0.07, startPt.z);
  finishPlane.rotation.order = 'YXZ';
  finishPlane.rotation.y = Math.atan2(startPt.tx, startPt.tz);
  finishPlane.rotation.x = -Math.PI / 2;
  scene.add(finishPlane);

  // Crisp glowing starting grid bracket boxes for all 6 karts
  const gridLineMat = new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.92 });
  for (let i = 0; i < 6; i++) {
    const slot = track.getGridSlot(i);
    const bracket = new THREE.Group();
    bracket.position.set(slot.x, slot.y + 0.06, slot.z);
    bracket.rotation.y = slot.heading;
    const frontBar = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 0.3), gridLineMat);
    frontBar.rotation.x = -Math.PI / 2;
    frontBar.position.z = 2.25;
    const leftBar = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 2.2), gridLineMat);
    leftBar.rotation.x = -Math.PI / 2;
    leftBar.position.set(-1.55, 0, 1.25);
    const rightBar = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 2.2), gridLineMat);
    rightBar.rotation.x = -Math.PI / 2;
    rightBar.position.set(1.55, 0, 1.25);
    bracket.add(frontBar, leftBar, rightBar);
    scene.add(bracket);
  }

  // Overhead Lantern Arches + Grand Finish Gantry
  let startLights = [];
  for (let i = 0; i < track.archFractions.length; i++) {
    const frac = track.archFractions[i];
    const pt = track.sampleAt(frac * track.totalLength);
    const arch = buildLanternGantry(pt, theme, i === 0);
    scene.add(arch.group);
    if (i === 0 && arch.lights) startLights = arch.lights;
  }

  // Illuminated Boost Pads
  const boostTex = createBoostPadTexture();
  const boostMat = new THREE.MeshBasicMaterial({ map: boostTex, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const pad of track.boostPads) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 9.2), boostMat);
    m.position.set(pad.x, pad.y + 0.06, pad.z);
    m.rotation.order = 'YXZ';
    m.rotation.y = Math.atan2(pad.tx, pad.tz);
    m.rotation.x = -Math.PI / 2;
    scene.add(m);
  }

  // Bold, unmistakable 3D Item Prism Cubes ("?" icon + glowing crystal frame + ground halo)
  const itemBoxMeshes = [];
  const outerGeo = new THREE.OctahedronGeometry(1.42, 0);
  const innerGeo = new THREE.BoxGeometry(1.26, 1.26, 1.26);
  const haloGeo = new THREE.RingGeometry(1.05, 1.48, 22);
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x00f5ff,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const stdItemMat = new THREE.MeshBasicMaterial({ map: createItemFaceTexture(false) });
  const bonusItemMat = new THREE.MeshBasicMaterial({ map: createItemFaceTexture(true) });

  for (const box of track.itemBoxes) {
    const g = new THREE.Group();
    g.position.set(box.x, box.y + 0.12, box.z);

    const frame = new THREE.Mesh(
      outerGeo,
      new THREE.MeshBasicMaterial({
        color: box.isShortcutBonus ? 0x36ffba : 0x00f0ff,
        wireframe: true,
      })
    );
    const core = new THREE.Mesh(innerGeo, box.isShortcutBonus ? bonusItemMat : stdItemMat);
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = -1.35;

    g.add(frame, core, halo);
    scene.add(g);
    itemBoxMeshes.push({ box, group: g, frame, core });
  }

  const scenery = buildNightMarketScenery(track, theme);
  scene.add(scenery.group);

  // Dynamic item entity visual pools (seekers with glowing trajectory ribbon, traps, shockwaves)
  const dynamicGroup = new THREE.Group();
  scene.add(dynamicGroup);
  const dynamicMeshes = {
    seekers: new Map(),
    traps: new Map(),
    shockwaves: new Map(),
  };

  function syncDynamicItems(itemWorld, elapsed) {
    const activeSeekers = new Set();
    for (const p of itemWorld.projectiles) {
      activeSeekers.add(p.id);
      let entry = dynamicMeshes.seekers.get(p.id);
      if (!entry) {
        const g = new THREE.Group();
        const core = new THREE.Mesh(
          new THREE.SphereGeometry(0.82, 14, 12),
          new THREE.MeshBasicMaterial({ color: 0xff5a2c })
        );
        const glow = new THREE.Mesh(
          new THREE.SphereGeometry(1.18, 12, 10),
          new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending })
        );
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1.32, 0.14, 8, 22),
          new THREE.MeshBasicMaterial({ color: 0xffe066, blending: THREE.AdditiveBlending })
        );
        const halo = new THREE.Mesh(
          new THREE.RingGeometry(1.45, 2.0, 22),
          new THREE.MeshBasicMaterial({ color: 0xff2b3d, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
        );
        halo.rotation.x = -Math.PI / 2;
        halo.position.y = -0.95;
        // Glowing trailing tail cone so seeker reads instantaneously before impact
        const tail = new THREE.Mesh(
          new THREE.ConeGeometry(0.58, 4.6, 10),
          new THREE.MeshBasicMaterial({ color: 0xff7b29, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending })
        );
        tail.rotation.x = -Math.PI / 2;
        tail.position.z = -2.4;
        g.add(core, glow, ring, halo, tail);
        dynamicGroup.add(g);
        entry = { g, ring };
        dynamicMeshes.seekers.set(p.id, entry);
      }
      entry.g.position.set(p.x, p.y, p.z);
      entry.g.rotation.y = p.heading;
      entry.ring.rotation.x = elapsed * 10;
      entry.ring.rotation.z = elapsed * 8;
    }
    for (const [id, entry] of dynamicMeshes.seekers) {
      if (!activeSeekers.has(id)) {
        dynamicGroup.remove(entry.g);
        dynamicMeshes.seekers.delete(id);
      }
    }

    const activeTraps = new Set();
    for (const tr of itemWorld.traps) {
      activeTraps.add(tr.id);
      let entry = dynamicMeshes.traps.get(tr.id);
      if (!entry) {
        const g = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(0.65, 0.78, 1.25, 12),
          new THREE.MeshBasicMaterial({ color: 0xffb324 })
        );
        body.position.y = 0.55;
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.75, 0.75, 0.2, 12),
          new THREE.MeshBasicMaterial({ color: 0x221614 })
        );
        cap.position.y = 1.22;
        const warn = new THREE.Mesh(
          new THREE.RingGeometry(1.75, 2.38, 26),
          new THREE.MeshBasicMaterial({ color: 0xff3b30, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
        );
        warn.rotation.x = -Math.PI / 2;
        warn.position.y = -0.35;
        g.add(body, cap, warn);
        dynamicGroup.add(g);
        entry = { g, warn };
        dynamicMeshes.traps.set(tr.id, entry);
      }
      entry.g.position.set(tr.x, tr.y, tr.z);
      const s = 0.92 + Math.sin(tr.pulse) * 0.14;
      entry.warn.scale.set(s, s, 1);
    }
    for (const [id, entry] of dynamicMeshes.traps) {
      if (!activeTraps.has(id)) {
        dynamicGroup.remove(entry.g);
        dynamicMeshes.traps.delete(id);
      }
    }

    const activeWaves = new Set();
    for (const sw of itemWorld.shockwaves) {
      activeWaves.add(sw.id);
      let mesh = dynamicMeshes.shockwaves.get(sw.id);
      if (!mesh) {
        mesh = new THREE.Mesh(
          new THREE.TorusGeometry(1, 0.14, 10, 40),
          new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending })
        );
        mesh.rotation.x = Math.PI / 2;
        dynamicGroup.add(mesh);
        dynamicMeshes.shockwaves.set(sw.id, mesh);
      }
      mesh.position.set(sw.x, sw.y, sw.z);
      mesh.scale.set(sw.radius, sw.radius, 1);
      mesh.material.opacity = Math.max(0.12, 1 - sw.radius / sw.maxRadius);
    }
    for (const [id, mesh] of dynamicMeshes.shockwaves) {
      if (!activeWaves.has(id)) {
        dynamicGroup.remove(mesh);
        dynamicMeshes.shockwaves.delete(id);
      }
    }
  }

  function updateEnvironment(elapsed, countdownPhase) {
    water.tex.offset.y = (elapsed * 0.03) % 1;
    water.tex.offset.x = Math.sin(elapsed * 0.25) * 0.08;

    for (const orb of scenery.floatingOrbs) {
      orb.mesh.position.y = orb.baseY + Math.sin(elapsed * 1.4 + orb.phase) * 0.85;
    }

    for (const item of itemBoxMeshes) {
      item.group.visible = item.box.active;
      if (item.box.active) {
        item.group.position.y = item.box.y + 0.12 + Math.sin(elapsed * 3.5 + item.box.id) * 0.24;
        item.frame.rotation.y = elapsed * 2.2 + item.box.id;
        item.frame.rotation.x = elapsed * 1.1;
        item.core.rotation.y = -elapsed * 2.4;
      }
    }

    for (let i = 0; i < startLights.length; i++) {
      const mat = startLights[i];
      if (countdownPhase === 'go') {
        mat.color.setHex(0x00ff88);
      } else if (typeof countdownPhase === 'number' && countdownPhase > 0) {
        const lit = 4 - countdownPhase;
        mat.color.setHex(i < lit + 1 ? 0xff2b38 : 0x2a1820);
      } else {
        mat.color.setHex(0x00ff9c);
      }
    }
  }

  return {
    scene,
    updateEnvironment,
    syncDynamicItems,
  };
}
