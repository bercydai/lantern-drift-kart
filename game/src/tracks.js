// Parametric 3D closed-loop circuit generator with elevation, banking, boost pads,
// item prism gates, and discoverable high-reward shortcut paths.

import { TRACK_THEMES } from './config.js';

const TRACK_BLUEPRINTS = {
  kuroshio: {
    samples: 560,
    controlPoints: [
      { x: 0, y: 2.0, z: 0, w: 23, b: 0 },
      { x: 0, y: 2.0, z: -92, w: 23, b: 0 },
      { x: 16, y: 3.4, z: -178, w: 22, b: -0.08 },
      { x: 86, y: 7.5, z: -222, w: 21, b: -0.14 },
      { x: 168, y: 12.0, z: -200, w: 21, b: -0.13 },
      { x: 206, y: 11.2, z: -124, w: 21, b: -0.12 },
      { x: 158, y: 6.5, z: -56, w: 22, b: 0.10 },
      { x: 96, y: 4.0, z: -16, w: 21, b: 0.14 },
      { x: 120, y: 3.2, z: 62, w: 21, b: -0.11 },
      { x: 192, y: 7.0, z: 112, w: 21, b: -0.14 },
      { x: 170, y: 11.5, z: 194, w: 21, b: -0.15 },
      { x: 78, y: 8.6, z: 214, w: 22, b: -0.10 },
      { x: 12, y: 4.2, z: 160, w: 22, b: 0.08 },
      { x: -16, y: 2.4, z: 96, w: 23, b: 0.04 },
    ],
    shortcut: {
      name: 'LANTERN PIER SHORTCUT',
      entryFraction: 0.255,
      exitFraction: 0.445,
      width: 12.0,
      boostOut: 1.15,
      midPoints: [
        { x: 162, y: 11.4, z: -178 },
        { x: 146, y: 10.6, z: -116 },
        { x: 120, y: 7.8, z: -56 },
      ],
    },
    boostFractions: [0.06, 0.21, 0.49, 0.67, 0.86],
    itemGateFractions: [0.048, 0.24, 0.47, 0.72, 0.90],
    archFractions: [0.0, 0.11, 0.34, 0.56, 0.78, 0.94],
  },
  cinder: {
    samples: 560,
    controlPoints: [
      { x: 0, y: 3.0, z: 0, w: 23, b: 0 },
      { x: 0, y: 3.0, z: -96, w: 23, b: 0 },
      { x: -46, y: 8.0, z: -186, w: 21, b: 0.14 },
      { x: -138, y: 14.5, z: -206, w: 21, b: 0.15 },
      { x: -196, y: 12.0, z: -124, w: 21, b: 0.12 },
      { x: -144, y: 6.5, z: -40, w: 21, b: -0.12 },
      { x: -186, y: 5.5, z: 54, w: 21, b: 0.14 },
      { x: -148, y: 10.5, z: 164, w: 21, b: 0.15 },
      { x: -58, y: 12.2, z: 204, w: 22, b: 0.11 },
      { x: 22, y: 6.2, z: 152, w: 22, b: -0.08 },
      { x: 16, y: 3.4, z: 86, w: 23, b: -0.04 },
    ],
    shortcut: {
      name: 'GLASS CHASM BRIDGE',
      entryFraction: 0.44,
      exitFraction: 0.60,
      width: 11.0,
      boostOut: 1.2,
      midPoints: [
        { x: -128, y: 8.4, z: 10 },
        { x: -116, y: 10.8, z: 68 },
        { x: -114, y: 9.8, z: 124 },
      ],
    },
    boostFractions: [0.06, 0.25, 0.52, 0.74, 0.89],
    itemGateFractions: [0.048, 0.22, 0.46, 0.69, 0.87],
    archFractions: [0.0, 0.15, 0.36, 0.62, 0.82],
  },
  aurora: {
    samples: 560,
    controlPoints: [
      { x: 0, y: 2.0, z: 0, w: 24, b: 0 },
      { x: 0, y: 2.0, z: -98, w: 24, b: 0 },
      { x: 54, y: 6.5, z: -188, w: 23, b: -0.13 },
      { x: 156, y: 13.0, z: -196, w: 22, b: -0.14 },
      { x: 208, y: 9.0, z: -102, w: 22, b: -0.10 },
      { x: 146, y: 4.5, z: -6, w: 22, b: 0.11 },
      { x: 182, y: 8.5, z: 104, w: 22, b: -0.14 },
      { x: 124, y: 12.5, z: 198, w: 22, b: -0.14 },
      { x: 24, y: 6.8, z: 186, w: 23, b: -0.09 },
      { x: -18, y: 3.0, z: 104, w: 24, b: 0.05 },
    ],
    shortcut: {
      name: 'GLACIER RIFT LEAP',
      entryFraction: 0.54,
      exitFraction: 0.71,
      width: 11.5,
      boostOut: 1.25,
      midPoints: [
        { x: 124, y: 7.4, z: 42 },
        { x: 106, y: 11.2, z: 102 },
        { x: 96, y: 10.6, z: 156 },
      ],
    },
    boostFractions: [0.06, 0.24, 0.45, 0.73, 0.88],
    itemGateFractions: [0.048, 0.21, 0.44, 0.72, 0.89],
    archFractions: [0.0, 0.16, 0.38, 0.64, 0.84],
  },
};

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (
    (2 * p1) +
    (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3
  );
}

function normalize3(x, y, z) {
  const len = Math.hypot(x, y, z) || 1;
  return { x: x / len, y: y / len, z: z / len };
}

function cross3(a, b) {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function buildShortcutRibbon(mainSamples, totalLength, scDef) {
  const entryS = scDef.entryFraction * totalLength;
  const exitS = scDef.exitFraction * totalLength;
  const pEntry = sampleMainAtS(mainSamples, totalLength, entryS);
  const pExit = sampleMainAtS(mainSamples, totalLength, exitS);

  const pts = [
    { x: pEntry.x, y: pEntry.y + 0.15, z: pEntry.z },
    ...scDef.midPoints,
    { x: pExit.x, y: pExit.y + 0.15, z: pExit.z },
  ];
  const segCount = 64;
  const nodes = [];
  let length = 0;

  for (let i = 0; i <= segCount; i++) {
    const u = i / segCount;
    const scaled = u * (pts.length - 1);
    const idx = Math.min(pts.length - 2, Math.floor(scaled));
    const lt = scaled - idx;
    const p0 = pts[Math.max(0, idx - 1)];
    const p1 = pts[idx];
    const p2 = pts[Math.min(pts.length - 1, idx + 1)];
    const p3 = pts[Math.min(pts.length - 1, idx + 2)];
    const x = catmullRom(p0.x, p1.x, p2.x, p3.x, lt);
    const y = catmullRom(p0.y, p1.y, p2.y, p3.y, lt);
    const z = catmullRom(p0.z, p1.z, p2.z, p3.z, lt);
    if (i > 0) {
      const prev = nodes[i - 1];
      length += Math.hypot(x - prev.x, y - prev.y, z - prev.z);
    }
    nodes.push({ x, y, z, dist: length, u, halfWidth: scDef.width * 0.5 });
  }

  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[Math.max(0, i - 1)];
    const b = nodes[Math.min(nodes.length - 1, i + 1)];
    const tx = b.x - a.x;
    const ty = b.y - a.y;
    const tz = b.z - a.z;
    const tan = normalize3(tx, ty, tz);
    const right = normalize3(-tan.z, 0, tan.x);
    const up = normalize3(
      right.y * tan.z - right.z * tan.y,
      right.z * tan.x - right.x * tan.z,
      right.x * tan.y - right.y * tan.x
    );
    nodes[i].tx = tan.x;
    nodes[i].ty = tan.y;
    nodes[i].tz = tan.z;
    nodes[i].rx = right.x;
    nodes[i].ry = right.y;
    nodes[i].rz = right.z;
    nodes[i].ux = up.x;
    nodes[i].uy = up.y;
    nodes[i].uz = up.z;
    nodes[i].sMapped = entryS + nodes[i].u * (exitS - entryS);
  }

  return {
    name: scDef.name,
    entryS,
    exitS,
    width: scDef.width,
    halfWidth: scDef.width * 0.5,
    boostOut: scDef.boostOut,
    length,
    savedMeters: Math.round((exitS - entryS) - length),
    nodes,
  };
}

export function sampleMainAtS(samples, totalLength, rawS) {
  let s = rawS % totalLength;
  if (s < 0) s += totalLength;
  const n = samples.length;
  // Binary search on cumulative s
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (samples[mid].s <= s) lo = mid;
    else hi = mid - 1;
  }
  const a = samples[lo];
  const b = samples[(lo + 1) % n];
  const segLen = lo === n - 1 ? totalLength - a.s : b.s - a.s;
  const t = segLen > 1e-5 ? (s - a.s) / segLen : 0;
  const lerp = (u, v) => u + (v - u) * t;
  const tan = normalize3(lerp(a.tx, b.tx), lerp(a.ty, b.ty), lerp(a.tz, b.tz));
  const right = normalize3(lerp(a.rx, b.rx), lerp(a.ry, b.ry), lerp(a.rz, b.rz));
  const up = normalize3(lerp(a.ux, b.ux), lerp(a.uy, b.uy), lerp(a.uz, b.uz));
  return {
    s,
    index: lo,
    x: lerp(a.x, b.x),
    y: lerp(a.y, b.y),
    z: lerp(a.z, b.z),
    width: lerp(a.width, b.width),
    halfWidth: lerp(a.width, b.width) * 0.5,
    bank: lerp(a.bank, b.bank),
    curvature: lerp(a.curvature, b.curvature),
    tx: tan.x, ty: tan.y, tz: tan.z,
    rx: right.x, ry: right.y, rz: right.z,
    ux: up.x, uy: up.y, uz: up.z,
  };
}

export function buildTrack(trackId = 'kuroshio') {
  const bp = TRACK_BLUEPRINTS[trackId] ?? TRACK_BLUEPRINTS.kuroshio;
  const theme = TRACK_THEMES[trackId] ?? TRACK_THEMES.kuroshio;
  const cps = bp.controlPoints;
  const m = cps.length;
  const count = bp.samples;
  const samples = [];
  let accumS = 0;

  for (let i = 0; i < count; i++) {
    const u = (i / count) * m;
    const idx = Math.floor(u) % m;
    const t = u - Math.floor(u);
    const p0 = cps[(idx - 1 + m) % m];
    const p1 = cps[idx];
    const p2 = cps[(idx + 1) % m];
    const p3 = cps[(idx + 2) % m];
    const x = catmullRom(p0.x, p1.x, p2.x, p3.x, t);
    const y = catmullRom(p0.y, p1.y, p2.y, p3.y, t);
    const z = catmullRom(p0.z, p1.z, p2.z, p3.z, t);
    const width = catmullRom(p0.w, p1.w, p2.w, p3.w, t);
    const bank = catmullRom(p0.b, p1.b, p2.b, p3.b, t);
    if (i > 0) {
      const prev = samples[i - 1];
      accumS += Math.hypot(x - prev.x, y - prev.y, z - prev.z);
    }
    samples.push({ x, y, z, width, halfWidth: width * 0.5, bank, s: accumS });
  }
  const closing = Math.hypot(
    samples[0].x - samples[count - 1].x,
    samples[0].y - samples[count - 1].y,
    samples[0].z - samples[count - 1].z
  );
  const totalLength = accumS + closing;

  // Compute tangents, banked frames, and horizontal curvature
  for (let i = 0; i < count; i++) {
    const prev = samples[(i - 1 + count) % count];
    const next = samples[(i + 1) % count];
    const tan = normalize3(next.x - prev.x, next.y - prev.y, next.z - prev.z);
    const flatRight = normalize3(-tan.z, 0, tan.x);
    const flatUp = cross3(flatRight, tan);
    const cb = Math.cos(samples[i].bank);
    const sb = Math.sin(samples[i].bank);
    const right = normalize3(
      flatRight.x * cb + flatUp.x * sb,
      flatRight.y * cb + flatUp.y * sb,
      flatRight.z * cb + flatUp.z * sb
    );
    const up = normalize3(
      right.y * tan.z - right.z * tan.y,
      right.z * tan.x - right.x * tan.z,
      right.x * tan.y - right.y * tan.x
    );
    samples[i].tx = tan.x; samples[i].ty = tan.y; samples[i].tz = tan.z;
    samples[i].rx = right.x; samples[i].ry = right.y; samples[i].rz = right.z;
    samples[i].ux = up.x; samples[i].uy = up.y; samples[i].uz = up.z;
  }

  for (let i = 0; i < count; i++) {
    const a = samples[(i - 4 + count) % count];
    const b = samples[(i + 4) % count];
    const crossY = a.tx * b.tz - a.tz * b.tx;
    samples[i].curvature = crossY;
  }

  const shortcut = buildShortcutRibbon(samples, totalLength, bp.shortcut);

  // Build boost pads on main track and shortcut exit
  const boostPads = bp.boostFractions.map((frac, idx) => {
    const pt = sampleMainAtS(samples, totalLength, frac * totalLength);
    const lat = idx === 0 ? 0 : (idx % 2 === 0 ? -3.4 : 3.4);
    return {
      s: pt.s,
      lateral: lat,
      x: pt.x + pt.rx * lat,
      y: pt.y + pt.ry * lat + 0.08,
      z: pt.z + pt.rz * lat,
      tx: pt.tx, ty: pt.ty, tz: pt.tz,
      rx: pt.rx, ry: pt.ry, rz: pt.rz,
      ux: pt.ux, uy: pt.uy, uz: pt.uz,
      radius: 3.4,
    };
  });

  // Build item prism gates (5 prisms across each gate)
  const itemBoxes = [];
  let boxId = 0;
  for (let g = 0; g < bp.itemGateFractions.length; g++) {
    const frac = bp.itemGateFractions[g];
    const pt = sampleMainAtS(samples, totalLength, frac * totalLength);
    const slots = g === 0 ? [-6.8, -3.4, 0, 3.4, 6.8] : [-5.6, -2.8, 0, 2.8, 5.6];
    for (const lat of slots) {
      itemBoxes.push({
        id: boxId++,
        gateIndex: g,
        s: pt.s,
        lateral: lat,
        x: pt.x + pt.rx * lat,
        y: pt.y + pt.ry * lat + 1.45,
        z: pt.z + pt.rz * lat,
        active: true,
        respawnTimer: 0,
      });
    }
  }
  // Bonus golden item prism inside the shortcut
  const midSc = shortcut.nodes[Math.floor(shortcut.nodes.length * 0.45)];
  itemBoxes.push({
    id: boxId++,
    gateIndex: 99,
    s: midSc.sMapped,
    lateral: 0,
    x: midSc.x,
    y: midSc.y + 1.5,
    z: midSc.z,
    active: true,
    respawnTimer: 0,
    isShortcutBonus: true,
  });

  // Compute 2D bounds for crisp minimap projection
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of samples) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }

  return {
    id: trackId,
    theme,
    samples,
    totalLength,
    shortcut,
    boostPads,
    itemBoxes,
    archFractions: bp.archFractions,
    bounds: { minX, maxX, minZ, maxZ },
    sampleAt(s) {
      return sampleMainAtS(samples, totalLength, s);
    },
    projectPoint(x, z, hintS = null, allowShortcut = true) {
      return projectOntoTrack(this, x, z, hintS, allowShortcut);
    },
    getGridSlot(slotIndex) {
      // Compact staggered 2x3 starting grid right behind the checkered finish gantry so all 6 karts frame cleanly
      const row = Math.floor(slotIndex / 2);
      const col = slotIndex % 2;
      const distBehind = 8.2 + row * 6.8 + (col === 1 ? 2.4 : 0);
      const s = (totalLength - distBehind) % totalLength;
      const pt = sampleMainAtS(samples, totalLength, s);
      const lateral = col === 0 ? -4.3 : 4.3;
      const heading = Math.atan2(pt.tx, pt.tz);
      return {
        s,
        lateral,
        x: pt.x + pt.rx * lateral,
        y: pt.y + pt.ry * lateral,
        z: pt.z + pt.rz * lateral,
        heading,
        pt,
      };
    },
  };
}

function projectOntoTrack(track, x, z, hintS, allowShortcut) {
  const samples = track.samples;
  const n = samples.length;
  let bestIdx = 0;
  let bestDist2 = Infinity;

  if (hintS !== null && Number.isFinite(hintS)) {
    const approx = Math.floor(((hintS % track.totalLength + track.totalLength) % track.totalLength) / track.totalLength * n);
    const window = 46;
    for (let d = -window; d <= window; d++) {
      const idx = (approx + d + n) % n;
      const p = samples[idx];
      const dx = x - p.x;
      const dz = z - p.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDist2) {
        bestDist2 = d2;
        bestIdx = idx;
      }
    }
  } else {
    for (let i = 0; i < n; i++) {
      const p = samples[i];
      const dx = x - p.x;
      const dz = z - p.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDist2) {
        bestDist2 = d2;
        bestIdx = i;
      }
    }
  }

  const p = samples[bestIdx];
  const dx = x - p.x;
  const dz = z - p.z;
  const along = dx * p.tx + dz * p.tz;
  const mainS = ((p.s + along) % track.totalLength + track.totalLength) % track.totalLength;
  const mainPt = sampleMainAtS(samples, track.totalLength, mainS);
  const mdx = x - mainPt.x;
  const mdz = z - mainPt.z;
  const mainLat = mdx * mainPt.rx + mdz * mainPt.rz;

  // Check if kart is on the shortcut ribbon
  if (allowShortcut && track.shortcut) {
    const sc = track.shortcut;
    let bestSc = null;
    let bestScDist2 = Infinity;
    for (let i = 0; i < sc.nodes.length; i++) {
      const nd = sc.nodes[i];
      const sdx = x - nd.x;
      const sdz = z - nd.z;
      const d2 = sdx * sdx + sdz * sdz;
      if (d2 < bestScDist2) {
        bestScDist2 = d2;
        bestSc = nd;
      }
    }
    if (bestSc) {
      const sLat = (x - bestSc.x) * bestSc.rx + (z - bestSc.z) * bestSc.rz;
      const onSc = Math.abs(sLat) <= sc.halfWidth + 2.4 && bestScDist2 < (sc.halfWidth + 4.5) ** 2;
      const closerThanMain = Math.abs(sLat) + 1.2 < Math.abs(mainLat);
      if (onSc && (closerThanMain || Math.abs(mainLat) > mainPt.halfWidth - 1.5)) {
        return {
          onShortcut: true,
          s: bestSc.sMapped,
          lateral: sLat,
          halfWidth: sc.halfWidth,
          roadY: bestSc.y + (sLat * bestSc.ry),
          tx: bestSc.tx, ty: bestSc.ty, tz: bestSc.tz,
          rx: bestSc.rx, ry: bestSc.ry, rz: bestSc.rz,
          ux: bestSc.ux, uy: bestSc.uy, uz: bestSc.uz,
          curvature: 0,
          shortcutNode: bestSc,
        };
      }
    }
  }

  return {
    onShortcut: false,
    s: mainS,
    lateral: mainLat,
    halfWidth: mainPt.halfWidth,
    roadY: mainPt.y + mainLat * mainPt.ry,
    tx: mainPt.tx, ty: mainPt.ty, tz: mainPt.tz,
    rx: mainPt.rx, ry: mainPt.ry, rz: mainPt.rz,
    ux: mainPt.ux, uy: mainPt.uy, uz: mainPt.uz,
    curvature: mainPt.curvature,
  };
}
