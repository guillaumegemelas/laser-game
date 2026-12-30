import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MAIN_JS_PATH = path.join(__dirname, 'main.js');

const GRID_SIZE = 6;
const TILE_SIZE = 1.15;
const BOARD_EXTENT = (GRID_SIZE * TILE_SIZE) / 2 + 1.1;

function gridToWorld(col, row) {
  return {
    x: (col - (GRID_SIZE - 1) / 2) * TILE_SIZE,
    z: (row - (GRID_SIZE - 1) / 2) * TILE_SIZE,
  };
}

function stepToAngle(step) {
  return (3 * Math.PI) / 4 - step * (Math.PI / 2);
}

function dirToEmitterStep(dx, dz) {
  if (dx === 1 && dz === 0) return 0;
  if (dx === 0 && dz === 1) return 1;
  if (dx === -1 && dz === 0) return 2;
  return 3;
}

function emitterStepToDir(step) {
  const s = ((step % 4) + 4) % 4;
  if (s === 0) return { dirX: 1, dirZ: 0 };
  if (s === 1) return { dirX: 0, dirZ: 1 };
  if (s === 2) return { dirX: -1, dirZ: 0 };
  return { dirX: 0, dirZ: -1 };
}

function intersectCircle(ox, oz, dx, dz, cx, cz, radius) {
  const fx = ox - cx;
  const fz = oz - cz;
  const b = 2 * (fx * dx + fz * dz);
  const c = fx * fx + fz * fz - radius * radius;
  const disc = b * b - 4 * c;
  if (disc < 0) return null;
  const t = (-b - Math.sqrt(disc)) / 2;
  return t > 0.03 ? t : null;
}

function intersectBounds(ox, oz, dx, dz, extent) {
  let tMin = Infinity;
  if (Math.abs(dx) > 1e-6) {
    const tx = ((dx > 0 ? extent : -extent) - ox) / dx;
    if (tx > 0.01 && tx < tMin) tMin = tx;
  }
  if (Math.abs(dz) > 1e-6) {
    const tz = ((dz > 0 ? extent : -extent) - oz) / dz;
    if (tz > 0.01 && tz < tMin) tMin = tz;
  }
  return tMin;
}

function checkOverlaps(room, label) {
  const used = new Map();
  const add = (col, row, kind) => {
    if (col < 0 || col >= GRID_SIZE || row < 0 || row >= GRID_SIZE) {
      throw new Error(`${label}: Out of bounds (${col},${row}) for ${kind}`);
    }
    const key = `${col},${row}`;
    if (used.has(key)) {
      throw new Error(`${label}: Overlap at (${col},${row}) between ${used.get(key)} and ${kind}`);
    }
    used.set(key, kind);
  };
  if (room.emitter) add(room.emitter.col, room.emitter.row, 'emitter');
  if (room.portalIn) add(room.portalIn.col, room.portalIn.row, 'portalIn');
  if (room.portalOut) add(room.portalOut.col, room.portalOut.row, 'portalOut');
  const lotuses = room.lotuses || (room.lotus ? [room.lotus] : []);
  lotuses.forEach((l, i) => add(l.col, l.row, `lotus[${i}]`));
  (room.mirrors || []).forEach((m, i) => add(m.col, m.row, `mirror[${i}]`));
  (room.obstacles || []).forEach((o, i) => add(o.col, o.row, `obstacle[${i}]`));
  (room.quartzes || []).forEach((q, i) => add(q.col, q.row, `quartz[${i}]`));
  (room.splitters || []).forEach((s, i) => add(s.col, s.row, `splitter[${i}]`));
  (room.portals || []).forEach((p, i) => add(p.col, p.row, `portal[${i}]`));
}

function traceRoom(room, mirrorSteps, emitterStep) {
  const src = room.emitter || room.portalIn;
  const eWorld = gridToWorld(src.col, src.row);
  const { dirX, dirZ } = room.emitter ? emitterStepToDir(emitterStep) : { dirX: src.dirX, dirZ: src.dirZ };

  const mirrors = (room.mirrors || []).map((m, i) => ({
    ...gridToWorld(m.col, m.row),
    angle: stepToAngle(mirrorSteps[i]),
  }));
  const obstacles = (room.obstacles || []).map((o) => ({
    ...gridToWorld(o.col, o.row),
    radius: 0.42,
  }));
  const splitters = (room.splitters || []).map((s) => ({
    ...gridToWorld(s.col, s.row),
    radius: 0.34,
  }));
  const portals = (room.portals || []).map((p) => ({
    id: p.id,
    ...gridToWorld(p.col, p.row),
    radius: 0.34,
  }));
  const quartzes = (room.quartzes || []).map((q) => ({
    ...gridToWorld(q.col, q.row),
    isLit: false,
  }));
  const targets = room.portalOut
    ? [{ ...gridToWorld(room.portalOut.col, room.portalOut.row), radius: 0.36, isLit: false }]
    : (room.lotuses || (room.lotus ? [room.lotus] : [])).map((l) => ({
        ...gridToWorld(l.col, l.row),
        radius: 0.36,
        isLit: false,
      }));

  const rayQueue = [{
    ox: eWorld.x + dirX * 0.44,
    oz: eWorld.z + dirZ * 0.44,
    dx: dirX,
    dz: dirZ,
    depth: 0,
    ignorePortal: null,
    ignoreSplitter: null,
    portalTraversals: 0,
  }];

  const MIRROR_HALF_WIDTH = 0.44;
  const EPS = 0.035;
  let qIdx = 0;
  let bounces = 0;
  let splitHits = 0;

  while (qIdx < rayQueue.length && qIdx < 44) {
    const ray = rayQueue[qIdx++];
    if (ray.depth >= 16) continue;
    const { ox, oz, dx, dz } = ray;
    let bestT = intersectBounds(ox, oz, dx, dz, BOARD_EXTENT);
    let hitType = 'bounds';
    let hitMirror = null;
    let hitPortal = null;
    let hitSplitter = null;
    let hitTarget = null;
    let hitDenom = 0;
    let hitNx = 0;
    let hitNz = 0;

    for (const m of mirrors) {
      const nx = Math.sin(m.angle);
      const nz = Math.cos(m.angle);
      const denom = dx * nx + dz * nz;
      if (Math.abs(denom) < 1e-5) continue;
      const t = ((m.x - ox) * nx + (m.z - oz) * nz) / denom;
      if (t <= EPS || t >= bestT) continue;
      const hx = ox + dx * t;
      const hz = oz + dz * t;
      const tx = Math.cos(m.angle);
      const tz = -Math.sin(m.angle);
      const proj = (hx - m.x) * tx + (hz - m.z) * tz;
      if (Math.abs(proj) <= MIRROR_HALF_WIDTH) {
        bestT = t;
        hitType = denom < 0 ? 'mirror-front' : 'mirror-back';
        hitMirror = m;
        hitDenom = denom;
        hitNx = nx;
        hitNz = nz;
      }
    }

    for (const obs of obstacles) {
      const tObs = intersectCircle(ox, oz, dx, dz, obs.x, obs.z, obs.radius);
      if (tObs !== null && tObs < bestT) {
        bestT = tObs;
        hitType = 'obstacle';
      }
    }

    for (const p of portals) {
      if (p === ray.ignorePortal) continue;
      const tPort = intersectCircle(ox, oz, dx, dz, p.x, p.z, p.radius);
      if (tPort !== null && tPort < bestT) {
        bestT = tPort;
        hitType = 'portal';
        hitPortal = p;
      }
    }

    for (const sp of splitters) {
      if (sp === ray.ignoreSplitter) continue;
      const tSplit = intersectCircle(ox, oz, dx, dz, sp.x, sp.z, sp.radius);
      if (tSplit !== null && tSplit < bestT) {
        bestT = tSplit;
        hitType = 'splitter';
        hitSplitter = sp;
      }
    }

    for (const tg of targets) {
      const tT = intersectCircle(ox, oz, dx, dz, tg.x, tg.z, tg.radius);
      if (tT !== null && tT < bestT) {
        bestT = tT;
        hitType = 'target';
        hitTarget = tg;
      }
    }

    if (ray.depth > 0) {
      const tEmit = intersectCircle(ox, oz, dx, dz, eWorld.x, eWorld.z, 0.38);
      if (tEmit !== null && tEmit < bestT) {
        bestT = tEmit;
        hitType = 'emitter';
      }
    }

    let ex = ox + dx * bestT;
    let ez = oz + dz * bestT;
    if (hitType === 'target' && hitTarget) {
      ex = hitTarget.x;
      ez = hitTarget.z;
      hitTarget.isLit = true;
    } else if (hitType === 'portal' && hitPortal) {
      ex = hitPortal.x;
      ez = hitPortal.z;
    } else if (hitType === 'splitter' && hitSplitter) {
      ex = hitSplitter.x;
      ez = hitSplitter.z;
    }

    const vx = ex - ox;
    const vz = ez - oz;
    const dist = Math.hypot(vx, vz);
    if (dist >= 0.01 && quartzes.length > 0) {
      const invDistSq = 1 / (dist * dist);
      for (const q of quartzes) {
        if (q.isLit) continue;
        const tProj = Math.max(0, Math.min(1, ((q.x - ox) * vx + (q.z - oz) * vz) * invDistSq));
        const px = ox + vx * tProj;
        const pz = oz + vz * tProj;
        if (Math.hypot(q.x - px, q.z - pz) <= 0.36) q.isLit = true;
      }
    }

    if (hitType === 'mirror-front' && hitMirror) {
      bounces += 1;
      const rx = dx - 2 * hitDenom * hitNx;
      const rz = dz - 2 * hitDenom * hitNz;
      const len = Math.hypot(rx, rz) || 1;
      const ndx = rx / len;
      const ndz = rz / len;
      rayQueue.push({
        ox: ex + ndx * 0.015,
        oz: ez + ndz * 0.015,
        dx: ndx,
        dz: ndz,
        depth: ray.depth + 1,
        ignorePortal: null,
        ignoreSplitter: null,
        portalTraversals: ray.portalTraversals,
      });
    } else if (hitType === 'portal' && hitPortal && ray.portalTraversals < 6) {
      const twin = portals.find((p) => p.id === hitPortal.id && p !== hitPortal);
      if (twin) {
        rayQueue.push({
          ox: twin.x,
          oz: twin.z,
          dx,
          dz,
          depth: ray.depth + 1,
          ignorePortal: twin,
          ignoreSplitter: null,
          portalTraversals: ray.portalTraversals + 1,
        });
      }
    } else if (hitType === 'splitter' && hitSplitter) {
      splitHits += 1;
      rayQueue.push({
        ox: hitSplitter.x,
        oz: hitSplitter.z,
        dx: -dz,
        dz: dx,
        depth: ray.depth + 1,
        ignorePortal: null,
        ignoreSplitter: hitSplitter,
        portalTraversals: ray.portalTraversals,
      });
      rayQueue.push({
        ox: hitSplitter.x,
        oz: hitSplitter.z,
        dx: dz,
        dz: -dx,
        depth: ray.depth + 1,
        ignorePortal: null,
        ignoreSplitter: hitSplitter,
        portalTraversals: ray.portalTraversals,
      });
    }
  }

  const solved = targets.length > 0 && targets.every((t) => t.isLit) && quartzes.every((q) => q.isLit);
  return { solved, bounces, splitHits };
}

/**
 * True Breadth-First Search (BFS) over control states:
 * - Emitter (if room.emitter exists): 1 click = +1 step mod 4
 * - Uncoupled non-fixed mirror: 1 click = +1 step mod 4
 * - Coupled mirror group (same coupleId): 1 click = +1 step mod 4 on all non-fixed mirrors in the group
 * Returns exact minimum moves (par) and true minimum bounces across all winning states.
 */
function bfsSolveRoom(room, worldIdx, levelIdx, label) {
  checkOverlaps(room, label);
  const mirrors = room.mirrors || [];
  const initMirrorSteps = mirrors.map((m) => ((m.initialStep % 4) + 4) % 4);

  // Compute initial emitter step identically to main.js
  let hasEmitter = Boolean(room.emitter);
  let initEmitterStep = 0;
  if (hasEmitter) {
    const solEmitterStep = dirToEmitterStep(room.emitter.dirX, room.emitter.dirZ);
    const isTutorial = (worldIdx === 0 || worldIdx === 3) && levelIdx < 2;
    const emitterOffset = isTutorial ? 0 : 1 + ((worldIdx * 7 + levelIdx * 3) % 3);
    initEmitterStep = (solEmitterStep + emitterOffset) % 4;
  }

  // Build control groups
  const controls = [];
  if (hasEmitter) {
    controls.push({ kind: 'emitter' });
  }
  const coupleMap = new Map();
  mirrors.forEach((m, idx) => {
    if (m.fixed) return;
    if (m.coupleId) {
      if (!coupleMap.has(m.coupleId)) {
        const grp = { kind: 'couple', id: m.coupleId, indices: [] };
        coupleMap.set(m.coupleId, grp);
        controls.push(grp);
      }
      coupleMap.get(m.coupleId).indices.push(idx);
    } else {
      controls.push({ kind: 'mirror', indices: [idx] });
    }
  });

  const K = controls.length;
  const totalStates = 1 << (2 * K);
  const dist = new Int16Array(totalStates).fill(-1);
  const queue = new Int32Array(totalStates);
  let head = 0;
  let tail = 0;

  dist[0] = 0;
  queue[tail++] = 0;

  let minMoves = Infinity;
  let minBounces = Infinity;
  let initSolved = false;
  const workSteps = new Array(mirrors.length);

  while (head < tail) {
    const state = queue[head++];
    const d = dist[state];

    // Decode state into emitterStep + workSteps
    let eStep = initEmitterStep;
    for (let i = 0; i < mirrors.length; i++) workSteps[i] = initMirrorSteps[i];
    for (let c = 0; c < K; c++) {
      const clicks = (state >> (2 * c)) & 3;
      if (clicks === 0) continue;
      const ctrl = controls[c];
      if (ctrl.kind === 'emitter') {
        eStep = (eStep + clicks) & 3;
      } else {
        for (const mi of ctrl.indices) {
          workSteps[mi] = (workSteps[mi] + clicks) & 3;
        }
      }
    }

    const res = traceRoom(room, workSteps, eStep);
    if (res.solved) {
      if (d === 0) initSolved = true;
      if (d < minMoves) minMoves = d;
      if (res.bounces < minBounces) minBounces = res.bounces;
    }

    // Expand neighbors (+1 click on any control group)
    for (let c = 0; c < K; c++) {
      const shift = 2 * c;
      const cur = (state >> shift) & 3;
      const nextVal = (cur + 1) & 3;
      const nextState = (state & ~(3 << shift)) | (nextVal << shift);
      if (dist[nextState] === -1) {
        dist[nextState] = d + 1;
        queue[tail++] = nextState;
      }
    }
  }

  return {
    solved: minMoves !== Infinity,
    minMoves,
    minBounces,
    initSolved,
  };
}

function collectLevelMechanics(lvl) {
  const rooms = Array.isArray(lvl.rooms) ? lvl.rooms : [lvl];
  let quartzesCount = 0;
  let fixedCount = 0;
  let coupleGroups = new Set();
  let splittersCount = 0;
  let obstaclesCount = 0;
  let mirrorsCount = 0;

  rooms.forEach((r, ri) => {
    quartzesCount += (r.quartzes || []).length;
    splittersCount += (r.splitters || []).length;
    obstaclesCount += (r.obstacles || []).length;
    (r.mirrors || []).forEach((m) => {
      mirrorsCount += 1;
      if (m.fixed) fixedCount += 1;
      if (m.coupleId) coupleGroups.add(`${ri}:${m.coupleId}`);
    });
  });

  const isDual = Array.isArray(lvl.rooms) && lvl.rooms.length === 2;
  const tags = [];
  if (quartzesCount > 0) tags.push(`Dalles(${quartzesCount})`);
  if (fixedCount > 0) tags.push(`Fixes(${fixedCount})`);
  if (coupleGroups.size > 0) tags.push(`Couplés(${coupleGroups.size})`);
  if (splittersCount > 0) tags.push(`Prisme(${splittersCount})`);
  if (isDual) tags.push('2-Salles');
  if (tags.length === 0) tags.push(obstaclesCount > 0 ? 'Miroirs+Piliers' : 'Miroirs');

  const advancedCount =
    (quartzesCount > 0 ? 1 : 0) +
    (fixedCount > 0 ? 1 : 0) +
    (coupleGroups.size > 0 ? 1 : 0) +
    (splittersCount > 0 ? 1 : 0) +
    (isDual ? 1 : 0);

  return {
    isDual,
    quartzesCount,
    fixedCount,
    coupleCount: coupleGroups.size,
    splittersCount,
    obstaclesCount,
    mirrorsCount,
    advancedCount,
    label: tags.join(' + '),
  };
}

function validateTier(num, minBounces, minMoves, initSolved, mech) {
  const reasons = [];
  if (initSolved) reasons.push('déjà résolu au départ');

  if (num <= 4) {
    if (minBounces < 1 || minBounces > 3) reasons.push(`rebonds=${minBounces} (attendu 1..3)`);
    if (minMoves < 1) reasons.push(`coups=${minMoves} (attendu >=1)`);
  } else if (num <= 9) {
    if (minBounces < 3) reasons.push(`rebonds=${minBounces} (<3)`);
    if (minMoves < 4) reasons.push(`coups=${minMoves} (<4)`);
    if (mech.quartzesCount < 1) reasons.push('manque dalle(quartz)');
    if (mech.obstaclesCount < 1 && mech.mirrorsCount <= minBounces) reasons.push('manque leurre/obstacle');
  } else if (num <= 15) {
    if (minBounces < 4) reasons.push(`rebonds=${minBounces} (<4)`);
    if (minMoves < 6) reasons.push(`coups=${minMoves} (<6)`);
    if (mech.quartzesCount < 1) reasons.push('manque dalle(quartz)');
    if (mech.fixedCount < 1 && mech.coupleCount < 1) reasons.push('manque fixe ou couplé');
    if ((num === 10 || num === 15) && !mech.isDual) reasons.push('doit être 2-Salles');
  } else if (num <= 24) {
    if (minBounces < 5) reasons.push(`rebonds=${minBounces} (<5)`);
    if (minMoves < 7) reasons.push(`coups=${minMoves} (<7)`);
    if (mech.advancedCount < 2) reasons.push(`mécaniques=${mech.advancedCount} (<2)`);
    if (num === 20 && !mech.isDual) reasons.push('doit être 2-Salles');
  } else {
    if (minBounces < 6) reasons.push(`rebonds=${minBounces} (<6)`);
    if (minMoves < 8) reasons.push(`coups=${minMoves} (<8)`);
    if (mech.quartzesCount < 2 || mech.quartzesCount > 3) reasons.push(`dalles=${mech.quartzesCount} (attendu 2..3)`);
    if (mech.coupleCount < 1) reasons.push('manque miroirs couplés');
    if ((num === 25 || num === 30) && !mech.isDual) reasons.push('doit être 2-Salles');
  }
  return reasons;
}

const src = fs.readFileSync(MAIN_JS_PATH, 'utf8');
const match = src.match(/const WORLDS = \[[\s\S]*?\n\];/);
if (!match) {
  console.error('Could not parse WORLDS from main.js');
  process.exit(1);
}
const WORLDS = eval('(' + match[0].slice(15, -1) + ')');
const w1 = WORLDS[0];

console.log(`\n=== VÉRIFICATION BFS — ${w1.name} (${w1.levels.length} niveaux) ===\n`);
console.log(
  'Niveau'.padEnd(28) + ' | ' +
  'Reb. min'.padEnd(8) + ' | ' +
  'Par'.padEnd(5) + ' | ' +
  'Mécaniques actives'.padEnd(36) + ' | ' +
  'Statut'
);
console.log('-'.repeat(104));

const writePar = process.argv.includes('--write-par');

let okCount = 0;
const parList = [];

w1.levels.forEach((lvl, idx) => {
  const num = idx + 1;
  const mech = collectLevelMechanics(lvl);
  let solved = false;
  let minMoves = Infinity;
  let minBounces = Infinity;
  let initSolved = false;

  if (mech.isDual) {
    const resA = bfsSolveRoom(lvl.rooms[0], 0, idx, `L${num} roomA`);
    const resB = bfsSolveRoom(lvl.rooms[1], 0, idx, `L${num} roomB`);
    solved = resA.solved && resB.solved;
    minMoves = resA.minMoves + resB.minMoves;
    minBounces = resA.minBounces + resB.minBounces;
    initSolved = resA.initSolved || resB.initSolved;
  } else {
    const res = bfsSolveRoom(lvl, 0, idx, `L${num}`);
    solved = res.solved;
    minMoves = res.minMoves;
    minBounces = res.minBounces;
    initSolved = res.initSolved;
  }

  parList.push({ name: lvl.name, par: minMoves });
  const reasons = solved ? validateTier(num, minBounces, minMoves, initSolved, mech) : ['INSOLUBLE'];
  if (!writePar && solved && lvl.par !== minMoves) {
    reasons.push(`par=${lvl.par} (attendu ${minMoves})`);
  }
  const status = reasons.length === 0 ? 'OK' : `KO (${reasons.join(', ')})`;
  if (reasons.length === 0) okCount++;

  const lvlStr = `M1-${String(num).padStart(2, '0')} ${lvl.name.slice(0, 20)}`;
  console.log(
    lvlStr.padEnd(28) + ' | ' +
    String(solved ? minBounces : '-').padEnd(8) + ' | ' +
    String(solved ? minMoves : '-').padEnd(5) + ' | ' +
    mech.label.padEnd(44) + ' | ' +
    status
  );
});

if (writePar) {
  const w1Start = src.indexOf("id: 'sanctuaire'");
  const w2Start = src.indexOf("id: 'relais'");
  let w1Slice = src.slice(w1Start, w2Start);
  for (const item of parList) {
    const escaped = item.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`("name":\\s*"${escaped}",\\s*\\n\\s*"hint":\\s*"[^"]*",)(?:\\s*\\n\\s*"par":\\s*\\d+,)?`);
    w1Slice = w1Slice.replace(re, `$1\n        "par": ${item.par},`);
  }
  const updated = src.slice(0, w1Start) + w1Slice + src.slice(w2Start);
  fs.writeFileSync(MAIN_JS_PATH, updated, 'utf8');
  console.log('\nUpdated exact BFS "par" values in main.js for all 30 World 1 levels.');
}

console.log('-'.repeat(112));
console.log(`Résultat : ${okCount}/${w1.levels.length} OK\n`);

if (okCount !== w1.levels.length) {
  process.exit(1);
}
