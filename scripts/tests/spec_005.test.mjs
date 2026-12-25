/**
 * SPEC-005 独立单元测试套件（Node.js 零 DOM / 零外部依赖）
 * 覆盖：AC-005-01, AC-005-02, AC-005-03
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

import {
  CITIES_254,
  STRATEGIC_LANDMARKS,
  BATTLE_SCENARIOS,
  WORLD_ARMY_TOKENS
} from '../../src/data/world_geography.js';

import {
  LABEL_PRIORITY,
  resolveScreenLabelLayout,
  computeCityLabelLod
} from '../../src/ui/map_label_layout.js';

import {
  TacticalVfxRenderer,
  computeFortTagOffsetY
} from '../../src/ui/tactical_vfx_renderer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');

let passed = 0;
function runTest(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

function aabbOverlaps(a, b, eps = 0.01) {
  return (
    a.x < b.x + b.width - eps &&
    a.x + a.width > b.x + eps &&
    a.y < b.y + b.height - eps &&
    a.y + a.height > b.y + eps
  );
}

function projectWorldToScreen(wx, wy, { centerX = 1280, centerY = 1040, scale = 1.08, pitchDeg = 26, vw = 1280, vh = 720 } = {}) {
  const pitchCos = Math.max(0.42, Math.cos((pitchDeg * Math.PI) / 180));
  return {
    sx: vw * 0.5 + (wx - centerX) * scale,
    sy: vh * 0.5 + (wy - centerY) * scale * pitchCos
  };
}

function assertFiniteLayoutEntry(entry) {
  assert.equal(typeof entry.id, 'string');
  assert.equal(typeof entry.visible, 'boolean');
  assert.ok(Number.isFinite(entry.x), `x must be finite for ${entry.id}, got ${entry.x}`);
  assert.ok(Number.isFinite(entry.y), `y must be finite for ${entry.id}, got ${entry.y}`);
  assert.ok(Number.isFinite(entry.offsetY), `offsetY must be finite for ${entry.id}, got ${entry.offsetY}`);
  if (entry.leaderLine !== null) {
    assert.ok(Number.isFinite(entry.leaderLine.x1), `leaderLine.x1 finite for ${entry.id}`);
    assert.ok(Number.isFinite(entry.leaderLine.y1), `leaderLine.y1 finite for ${entry.id}`);
    assert.ok(Number.isFinite(entry.leaderLine.x2), `leaderLine.x2 finite for ${entry.id}`);
    assert.ok(Number.isFinite(entry.leaderLine.y2), `leaderLine.y2 finite for ${entry.id}`);
  }
}

function buildWorldLabelItems(camera = { centerX: 1280, centerY: 1040, scale: 1.08, pitchDeg: 26, vw: 1280, vh: 720 }, { includeMinimized = false } = {}) {
  const items = [];
  for (const sc of BATTLE_SCENARIOS) {
    const { sx, sy } = projectWorldToScreen(sc.worldX, sc.worldY, camera);
    const isMin = includeMinimized && sc.key === 'kaifeng_siege';
    items.push({
      id: `hotspot:${sc.key}`,
      anchorX: sx,
      anchorY: sy,
      width: isMin ? 196 : 148,
      height: 18,
      priority: isMin ? LABEL_PRIORITY.minimized_beacon : LABEL_PRIORITY.hotspot,
      preferredOffsetY: isMin ? -64 : -48
    });
  }
  for (const city of CITIES_254) {
    const { sx, sy } = projectWorldToScreen(city.x, city.y, camera);
    const priority = city.isCapital
      ? LABEL_PRIORITY.capital
      : city.tier >= 3
        ? LABEL_PRIORITY.metropolis
        : city.tier === 2
          ? LABEL_PRIORITY.prefecture
          : LABEL_PRIORITY.city;
    items.push({
      id: `city:${city.id}`,
      anchorX: sx,
      anchorY: sy,
      width: Math.max(54, city.name.length * 12 + 22),
      height: city.tier >= 3 ? 17 : 15,
      priority,
      preferredOffsetY: -28
    });
  }
  for (const army of WORLD_ARMY_TOKENS) {
    const { sx, sy } = projectWorldToScreen(army.x, army.y, camera);
    items.push({
      id: `army:${army.id}`,
      anchorX: sx,
      anchorY: sy,
      width: 78,
      height: 14,
      priority: LABEL_PRIORITY.army,
      preferredOffsetY: -45
    });
  }
  for (const lm of STRATEGIC_LANDMARKS) {
    const { sx, sy } = projectWorldToScreen(lm.x, lm.y, camera);
    items.push({
      id: `lm:${lm.id}`,
      anchorX: sx,
      anchorY: sy,
      width: Math.max(60, lm.name.length * 11 + 16),
      height: 15,
      priority: LABEL_PRIORITY.landmark,
      preferredOffsetY: -34
    });
  }
  return items;
}

// ---------- AC-005-01 ----------

runTest('AC-005-01: priority ordering constant matches spec hierarchy', () => {
  assert.ok(LABEL_PRIORITY.minimized_beacon > LABEL_PRIORITY.hotspot);
  assert.ok(LABEL_PRIORITY.hotspot > LABEL_PRIORITY.capital);
  assert.ok(LABEL_PRIORITY.capital >= LABEL_PRIORITY.metropolis);
  assert.ok(LABEL_PRIORITY.metropolis > LABEL_PRIORITY.army);
  assert.ok(LABEL_PRIORITY.army > LABEL_PRIORITY.landmark);
  assert.ok(LABEL_PRIORITY.landmark > LABEL_PRIORITY.prefecture);
  assert.ok(LABEL_PRIORITY.prefecture > LABEL_PRIORITY.city);
});

runTest('AC-005-01: huanghe_frozen / kaifeng_siege / landmarks cluster zero AABB overlap and valid leaderLine', () => {
  const cam = { centerX: 1280, centerY: 960, scale: 1.08, pitchDeg: 26, vw: 1280, vh: 720 };
  const clusterIds = new Set([
    'hotspot:huanghe_frozen',
    'hotspot:kaifeng_siege',
    'lm:lm_huanghe_ice',
    'lm:lm_zhuxianzhen',
    'army:army_yue',
    'army:army_jin_wushu',
    'city:city_123', // 开封府 (verify by anchor match below too)
  ]);

  const rawItems = buildWorldLabelItems(cam, { includeMinimized: true });
  const kaifeng = CITIES_254.find((c) => c.name === '开封府');
  const huazhou = CITIES_254.find((c) => c.name === '滑州');
  const zhengzhou = CITIES_254.find((c) => c.name === '郑州');
  assert.ok(kaifeng && huazhou && zhengzhou);
  clusterIds.add(`city:${kaifeng.id}`);
  clusterIds.add(`city:${huazhou.id}`);
  clusterIds.add(`city:${zhengzhou.id}`);

  const clusterItems = rawItems.filter((it) => clusterIds.has(it.id));
  assert.ok(clusterItems.length >= 9, `Expected >=9 items in Kaifeng/Huanghe cluster, got ${clusterItems.length}`);

  const itemById = new Map(clusterItems.map((it) => [it.id, it]));
  const result = resolveScreenLabelLayout(clusterItems, { viewportW: 1280, viewportH: 720, padding: 4 });
  assert.equal(result.length, clusterItems.length);

  for (const r of result) {
    assertFiniteLayoutEntry(r);
  }

  // High-priority items (landmark and above) must be visible and pairwise non-overlapping
  const highPlaced = result
    .filter((r) => itemById.get(r.id).priority >= LABEL_PRIORITY.landmark)
    .map((r) => {
      const src = itemById.get(r.id);
      return { ...r, width: src.width, height: src.height, src };
    });

  for (const hp of highPlaced) {
    assert.equal(hp.visible, true, `High-priority item ${hp.id} must remain visible`);
    assert.ok(hp.x >= 0 && hp.x + hp.width <= 1280, `${hp.id} within horizontal viewport`);
    assert.ok(hp.y >= 0 && hp.y + hp.height <= 720, `${hp.id} within vertical viewport`);
  }

  for (let i = 0; i < highPlaced.length; i += 1) {
    for (let j = i + 1; j < highPlaced.length; j += 1) {
      assert.equal(
        aabbOverlaps(highPlaced[i], highPlaced[j]),
        false,
        `Overlap detected between ${highPlaced[i].id} and ${highPlaced[j].id}`
      );
    }
  }

  // At least one colliding high-priority beacon must be displaced and carry a valid leaderLine back to its anchor
  const displacedHotspots = highPlaced.filter(
    (hp) => hp.id.startsWith('hotspot:') && hp.leaderLine !== null
  );
  assert.ok(displacedHotspots.length >= 1, 'Expected at least one displaced hotspot with leaderLine');
  for (const d of displacedHotspots) {
    const { x1, y1 } = d.leaderLine;
    assert.ok(
      Math.hypot(x1 - d.src.anchorX, y1 - d.src.anchorY) < 0.01,
      `leaderLine start (${x1},${y1}) must point to anchor (${d.src.anchorX},${d.src.anchorY})`
    );
  }

  // Minimized beacon must stay visible near its preferred position (highest priority wins)
  const minBeacon = highPlaced.find((hp) => hp.id === 'hotspot:kaifeng_siege');
  assert.ok(minBeacon && minBeacon.visible);
  assert.ok(
    Math.abs(minBeacon.offsetY - minBeacon.src.preferredOffsetY) < 0.5,
    'Highest priority minimized beacon should keep its preferredOffsetY'
  );
});

runTest('AC-005-01: huangtiandang_river cluster with Zhenjiang/Jiankang & STRATEGIC_LANDMARKS zero overlap', () => {
  const cam = { centerX: 1545, centerY: 1125, scale: 1.08, pitchDeg: 26, vw: 1280, vh: 720 };
  const targetNames = new Set(['镇江府', '建康府', '扬州', '真州']);
  const cityIds = new Set(CITIES_254.filter((c) => targetNames.has(c.name)).map((c) => `city:${c.id}`));
  const items = buildWorldLabelItems(cam).filter(
    (it) =>
      it.id === 'hotspot:huangtiandang_river' ||
      it.id === 'army:army_han' ||
      it.id === 'lm:lm_huangtiandang' ||
      it.id === 'lm:lm_huai_granary' ||
      cityIds.has(it.id)
  );
  assert.ok(items.length >= 8);

  const itemById = new Map(items.map((it) => [it.id, it]));
  const result = resolveScreenLabelLayout(items, { viewportW: 1280, viewportH: 720, padding: 4 });
  const highPlaced = result
    .filter((r) => itemById.get(r.id).priority >= LABEL_PRIORITY.landmark)
    .map((r) => ({ ...r, width: itemById.get(r.id).width, height: itemById.get(r.id).height }));

  for (const r of result) assertFiniteLayoutEntry(r);
  for (let i = 0; i < highPlaced.length; i += 1) {
    assert.equal(highPlaced[i].visible, true, `${highPlaced[i].id} must be visible`);
    for (let j = i + 1; j < highPlaced.length; j += 1) {
      assert.equal(
        aabbOverlaps(highPlaced[i], highPlaced[j]),
        false,
        `Huangtiandang cluster overlap: ${highPlaced[i].id} vs ${highPlaced[j].id}`
      );
    }
  }
});

runTest('AC-005-01: empty input and malformed/NaN items never throw or emit NaN', () => {
  assert.deepEqual(resolveScreenLabelLayout([], { viewportW: 1280, viewportH: 720 }), []);
  assert.deepEqual(resolveScreenLabelLayout(null), []);
  const res = resolveScreenLabelLayout([
    { id: 'bad_nan', anchorX: NaN, anchorY: Infinity, width: NaN, height: -5, priority: NaN, preferredOffsetY: NaN },
    { id: 'zero_vp', anchorX: 100, anchorY: 100, width: 80, height: 18, priority: 80, preferredOffsetY: -40 }
  ], { viewportW: 0, viewportH: NaN, padding: NaN });
  assert.equal(res.length, 2);
  for (const r of res) assertFiniteLayoutEntry(r);
});

// ---------- AC-005-02 ----------

runTest('AC-005-02: computeCityLabelLod returns deterministic LOD by scale, tier, and selection', () => {
  const capital = CITIES_254.find((c) => c.isCapital);
  const metro = CITIES_254.find((c) => c.tier >= 3 && !c.isCapital);
  const pref = CITIES_254.find((c) => c.tier === 2);
  const small = CITIES_254.find((c) => c.tier === 1);
  assert.ok(capital && metro && pref && small);

  // Selected always full when scale > 0
  assert.equal(computeCityLabelLod(small, 0.55, true), 'full');
  assert.equal(computeCityLabelLod(pref, 0.6, true), 'full');

  // Extreme / invalid scale values never throw or produce NaN
  for (const badScale of [0, -1, -999, NaN, -Infinity, null, undefined]) {
    const lod = computeCityLabelLod(capital, badScale, false);
    assert.ok(['full', 'compact', 'hidden'].includes(lod));
    assert.equal(lod, 'hidden');
  }
  assert.equal(computeCityLabelLod(null, 1.2, false), 'hidden');

  // Zoomed out -> clean map
  assert.equal(computeCityLabelLod(capital, 0.6, false), 'compact');
  assert.equal(computeCityLabelLod(metro, 0.6, false), 'compact');
  assert.equal(computeCityLabelLod(pref, 0.6, false), 'hidden');
  assert.equal(computeCityLabelLod(small, 0.6, false), 'hidden');

  // Default 2.5D view (1.08x)
  assert.equal(computeCityLabelLod(capital, 1.08, false), 'full');
  assert.equal(computeCityLabelLod(metro, 1.08, false), 'full');
  assert.equal(computeCityLabelLod(pref, 1.08, false), 'compact');
  assert.equal(computeCityLabelLod(small, 1.08, false), 'hidden');

  // Zoomed in (1.4x)
  assert.equal(computeCityLabelLod(pref, 1.4, false), 'full');
  assert.equal(computeCityLabelLod(small, 1.4, false), 'compact');

  // Dive level (2.0x)
  assert.equal(computeCityLabelLod(small, 2.0, false), 'full');

  // Deterministic across repeated calls
  assert.equal(computeCityLabelLod(pref, 1.08, false), computeCityLabelLod(pref, 1.08, false));
});

runTest('AC-005-02: 271+ items (254 cities + 5 armies + 8 landmarks + 4 hotspots) layout runs < 4ms', () => {
  const items = buildWorldLabelItems();
  assert.equal(items.length, 271, `Expected 271 items, got ${items.length}`);

  // Warmup JIT
  resolveScreenLabelLayout(items, { viewportW: 1280, viewportH: 720, padding: 4 });

  const runs = 10;
  const durations = [];
  let lastResult = null;
  for (let i = 0; i < runs; i += 1) {
    const t0 = performance.now();
    lastResult = resolveScreenLabelLayout(items, { viewportW: 1280, viewportH: 720, padding: 4 });
    durations.push(performance.now() - t0);
  }
  durations.sort((a, b) => a - b);
  const medianMs = durations[Math.floor(durations.length / 2)];
  const p90Ms = durations[Math.floor(durations.length * 0.9)];
  console.log(`BENCH: 271 items median=${medianMs.toFixed(3)}ms p90=${p90Ms.toFixed(3)}ms`);

  assert.equal(lastResult.length, 271);
  for (const r of lastResult) assertFiniteLayoutEntry(r);
  assert.ok(medianMs < 4, `Expected median layout duration < 4ms, got ${medianMs.toFixed(3)}ms`);
});

runTest('AC-005-02: map_label_layout.js has zero DOM/Canvas/npm dependencies', () => {
  const src = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/map_label_layout.js'), 'utf8');
  assert.doesNotMatch(src, /\bdocument\b/);
  assert.doesNotMatch(src, /\bwindow\b/);
  assert.doesNotMatch(src, /\bHTMLCanvasElement\b/);
  assert.doesNotMatch(src, /^\s*import\s+/m);
});

// ---------- AC-005-03 ----------

function createStubDom() {
  const appended = [];
  const createEl = (tag) => {
    const el = {
      tagName: tag.toUpperCase(),
      className: '',
      style: {},
      textContent: '',
      innerHTML: '',
      dataset: {},
      children: [],
      removed: false,
      appendChild(child) {
        this.children.push(child);
        return child;
      },
      remove() {
        this.removed = true;
      }
    };
    return el;
  };
  const layerEl = {
    children: appended,
    ownerDocument: { createElement: createEl },
    appendChild(child) {
      appended.push(child);
      return child;
    }
  };
  return { layerEl, appended, createEl };
}

runTest('AC-005-03: TacticalVfxRenderer implements all 5 methods safely without DOM', () => {
  const vfx = new TacticalVfxRenderer(null);
  for (const method of [
    'spawnFloatingText',
    'spawnTacticalMeleeSlash',
    'spawnTacticalArrowVolley',
    'spawnTacticalFireOilRipple',
    'spawnTacticalPilipaoIceFracture'
  ]) {
    assert.equal(typeof vfx[method], 'function', `Missing method ${method}`);
  }

  const floatDesc = vfx.spawnFloatingText({
    surface: 'tactical',
    leftPct: 50,
    topPct: 40,
    text: '🏇 涂色突进 +2格',
    kind: 'heal'
  });
  assert.equal(floatDesc.vfxType, 'floating_text');
  assert.equal(floatDesc.text, '🏇 涂色突进 +2格');

  const slashDesc = vfx.spawnTacticalMeleeSlash({
    row: 6,
    col: 8,
    arcName: 'rear',
    arcMultiplier: 1.65,
    lossToDefender: 1200,
    counterLoss: 180,
    attackerRow: 7,
    attackerCol: 8
  });
  assert.equal(slashDesc.vfxType, 'melee_slash');
  assert.ok(slashDesc.layers.some((l) => l.type === 'slash_arc'));
  assert.ok(slashDesc.layers.some((l) => l.type === 'impact_burst'));
  assert.match(slashDesc.svgMarkup, /<path\b/);
  assert.ok(Number.isFinite(slashDesc.angleDeg));

  const arrowDesc = vfx.spawnTacticalArrowVolley({
    fromRow: 9,
    fromCol: 4,
    toRow: 6,
    toCol: 8,
    lossToDefender: 860,
    arcMultiplier: 1.35
  });
  assert.equal(arrowDesc.vfxType, 'arrow_volley');
  assert.ok(arrowDesc.arrows.length >= 3);
  assert.ok(arrowDesc.layers.some((l) => l.type === 'arrow_trajectory'));
  assert.match(arrowDesc.svgMarkup, /<path\b/);
  for (const a of arrowDesc.arrows) {
    assert.ok(Number.isFinite(a.x1Pct) && Number.isFinite(a.cyPct) && Number.isFinite(a.x2Pct));
  }

  const fireDesc = vfx.spawnTacticalFireOilRipple({
    row: 6,
    col: 7,
    burnDamage: 1450,
    bannerText: '💥 第3槽九龙猛火喷发!'
  });
  assert.equal(fireDesc.vfxType, 'fire_oil_ripple');
  assert.ok(fireDesc.rings.length >= 2);
  assert.ok(fireDesc.embers.length >= 4);
  assert.ok(fireDesc.layers.some((l) => l.type === 'fire_ripple'));
  assert.match(fireDesc.svgMarkup, /<circle\b/);

  const iceDesc = vfx.spawnTacticalPilipaoIceFracture({
    row: 6,
    col: 9,
    drownedTroops: 2100,
    shatteredTilesCount: 5
  });
  assert.equal(iceDesc.vfxType, 'pilipao_ice_fracture');
  assert.ok(iceDesc.cracks.length >= 4);
  assert.ok(iceDesc.shards.length >= 5);
  assert.ok(iceDesc.layers.some((l) => l.type === 'ice_crack_web'));
  assert.ok(iceDesc.layers.some((l) => l.type === 'ice_shards'));
  assert.match(iceDesc.svgMarkup, /<polygon\b|<polyline\b|<path\b/);
});

runTest('AC-005-03: TacticalVfxRenderer mounts non-text visual nodes into DOM stub safely', () => {
  const { layerEl, appended } = createStubDom();
  const vfx = new TacticalVfxRenderer(layerEl, { autoRemove: false });

  const slash = vfx.spawnTacticalMeleeSlash({ row: 5, col: 7, arcName: 'flank', arcMultiplier: 1.35, lossToDefender: 640 });
  const arrow = vfx.spawnTacticalArrowVolley({ fromRow: 8, fromCol: 5, toRow: 5, toCol: 7, lossToDefender: 520, arcMultiplier: 1.0 });
  const fire = vfx.spawnTacticalFireOilRipple({ row: 6, col: 8, burnDamage: 900 });
  const ice = vfx.spawnTacticalPilipaoIceFracture({ row: 6, col: 6, drownedTroops: 1100, shatteredTilesCount: 3 });

  assert.ok(appended.length >= 4, `Expected >=4 appended VFX nodes, got ${appended.length}`);
  for (const desc of [slash, arrow, fire, ice]) {
    assert.ok(desc.node, `${desc.vfxType} must attach node`);
    assert.match(desc.node.innerHTML, /<svg\b/, `${desc.vfxType} node must contain SVG layer`);
  }

  vfx.clear();
  assert.equal(appended.every((n) => n.removed), true);
});

runTest('AC-005-03: computeFortTagOffsetY lifts row 6 fort tags away from bottom coords and clears units', () => {
  const row6Empty = computeFortTagOffsetY(6, 8, false);
  const row6Occupied = computeFortTagOffsetY(6, 8, true);
  const row5Empty = computeFortTagOffsetY(5, 8, false);
  const row12Empty = computeFortTagOffsetY(12, 8, false);
  const badArgs = computeFortTagOffsetY(NaN, undefined, false);

  assert.ok(Number.isFinite(row6Empty) && row6Empty < 0);
  assert.ok(row6Empty <= row5Empty, 'Row 6 fort tag must lift at least as high as row 5');
  assert.ok(row6Occupied < row6Empty, 'Occupied hex must lift fort tag further than empty hex');
  assert.ok(Number.isFinite(row12Empty) && row12Empty < 0);
  assert.ok(Number.isFinite(badArgs));
  assert.equal(computeFortTagOffsetY(6, 8, false), new TacticalVfxRenderer(null).computeFortTagOffsetY(6, 8, false));
});

console.log(`\nALL SPEC-005 TESTS PASSED (${passed} cases)`);
