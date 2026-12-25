/**
 * 《岳飞传：千里江山 × 三国志14》全量自动化回归套件
 * 校验：
 *  1. 全模块语法（node --check）
 *  2. 史实数据层（254城、2,030+人物、核心名将、八大兵种、五大关塞工事）与宋画 SVG 立绘
 *  3. 16×12 奇偶错行正六角涂色与四重平衡兵站法则（<35%防偷格 / 行粮珠零减益缓冲 / 零强制混乱软乏粮 / 【因粮于敌】反哺）
 *  4. 零依赖启动 HTTP 服务 + 无头 Chrome CDP 实机校验：9 份超采样高清图集 naturalWidth > 0、右键拖视角、Shift+右键调俯仰、滚轮大小地图无缝切换
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createStaticServer } from './serve_web_sandbox.mjs';
import { lintSpecs, parseAllSpecs } from './sdd_cli.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

let passCount = 0;
const verifiedAcSet = new Set();
function pass(label, detail = '', acIds = []) {
  passCount += 1;
  for (const id of acIds) verifiedAcSet.add(id);
  const acTag = acIds.length > 0 ? ` [${acIds.join(', ')}]` : '';
  console.log(`  [PASS ${passCount}] ${label}${acTag}${detail ? ` — ${detail}` : ''}`);
}

async function runSuite0SpecGovernance() {
  console.log('\n=== Suite 0: Spec 驱动开发治理校验（sdd_cli.mjs lint） ===');
  const res = lintSpecs(ROOT);
  for (const w of res.warnings) console.warn(`  [WARN] ${w}`);
  assert.equal(res.ok, true, `SDD 治理校验失败:\n${res.errors.map((e) => `  - ${e}`).join('\n')}`);
  pass(
    'AGENTS.md、specs/、模板、ADR 与 AC 静态追溯校验通过',
    `共 ${res.summary.totalSpecs} 份 Spec（Implemented=${res.summary.implementedSpecs}, Draft=${res.summary.draftSpecs}, AC引用=${res.summary.implementedAcTraced}/${res.summary.implementedAcTotal}）`
  );
}

async function runSuite1SyntaxAndAssets() {
  console.log('\n=== Suite 1: 模块语法与 9 份高清图集校验 ===');
  const jsFiles = [
    'src/data/world_geography.js',
    'src/data/seed_officers_2030.js',
    'src/data/personages_combat.js',
    'src/data/economy_logistics.js',
    'src/data/historical_events.js',
    'src/data/officer_bonds_and_tactics.js',
    'src/engine/grand_strategy.js',
    'src/engine/save_store.js',
    'src/engine/tactical_battle_16x12.js',
    'src/ui/map_label_layout.js',
    'src/ui/tactical_vfx_renderer.js',
    'src/ui/song_audio_synth.js',
    'src/ui/song_portrait_and_relic_svg.js',
    'src/ui/tactical_board_16x12.js',
    'src/ui/sandbox_map_canvas.js',
    'src/ui/app_main.js',
    'scripts/serve_web_sandbox.mjs',
    'scripts/sdd_cli.mjs'
  ];
  for (const rel of jsFiles) {
    execFileSync(process.execPath, ['--check', path.join(ROOT, rel)], { stdio: 'pipe' });
  }
  pass('全部 JS/MJS 模块语法检查通过', `${jsFiles.length} 个文件`);

  const requiredAssets = [
    'san11_shanhe_relief_hd.jpg',
    'san11_iso_sprites_hd.png',
    'san11_iso_sprites_hd.json',
    'san11_tactical_sprites_hd.png',
    'san11_tactical_sprites_hd.json',
    'tac_bg_mountain_pass_hd.jpg',
    'tac_bg_river_crossing_hd.jpg',
    'tac_bg_frozen_river_hd.jpg',
    'tac_bg_walled_siege_hd.jpg'
  ];
  for (const name of requiredAssets) {
    const p = path.join(ROOT, 'assets', 'map', name);
    assert.ok(fs.existsSync(p) && fs.statSync(p).size > 500, `Missing or empty asset: ${name}`);
  }
  pass('assets/map 全部 9 份超采样高清资产就位');
}

async function runSuite2DataAndPortraits() {
  console.log('\n=== Suite 2: 史实数据层与宋画工笔 SVG 立绘 ===');
  const geo = await import('../src/data/world_geography.js');
  const pc = await import('../src/data/personages_combat.js');
  const svgMod = await import('../src/ui/song_portrait_and_relic_svg.js');

  assert.equal(geo.MAP_WORLD_W, 2400);
  assert.equal(geo.MAP_WORLD_H, 2000);
  assert.equal(geo.CITIES_254.length, 254, '必须包含全部 254 座城池');
  pass('2400×2000 世界坐标系 254 座城池校验通过', '', ['AC-001-01']);

  const coreNames = ['岳飞', '岳云', '韩世忠', '梁红玉', '吴玠', '杨再兴', '高宠', '宗泽', '完颜宗弼', '完颜娄室'];
  for (const n of coreNames) {
    const found = pc.getPersonageByName(n);
    assert.ok(found, `缺少核心名将: ${n}`);
  }
  assert.ok(pc.ALL_PERSONAGES.length >= 2030, `人物总数应 >= 2030，实际 ${pc.ALL_PERSONAGES.length}`);
  assert.equal(Object.keys(pc.TROOP_TYPES_16X12).length, 8, '必须导出八大兵种');
  assert.equal(pc.PASS_FORTIFICATION_SLOTS.length, 5, '必须导出五大关塞工事');
  pass('核心名将 + 2,030+ 史实人物 + 八大兵种 + 五槽关塞工事校验通过', `总人物 ${pc.ALL_PERSONAGES.length}`, ['AC-003-01']);

  for (const hero of [pc.getPersonageByName('岳飞'), pc.getPersonageByName('梁红玉'), pc.getPersonageByName('完颜宗弼'), pc.getPersonageByName('宗泽')]) {
    const spec = svgMod.resolvePersonagePortraitSpec(hero.id, { forceCombatAttire: true });
    const svg = svgMod.generatePersonagePortraitSvg(hero.id, { forceCombatAttire: true, size: 64 });
    assert.ok(spec.personageId && spec.cultureLabel && spec.attireLabel && spec.ageLabel);
    assert.ok(svg.startsWith('<svg') && svg.includes('</svg>'));
  }
  const inlineSvg = svgMod.generatePersonagePortraitSvg({ id: 'inline_test', name: '测试先锋' }, { size: 24, showSeal: false });
  assert.ok(inlineSvg.startsWith('<svg'));
  pass('宋画工笔 SVG 立绘（含性别/阵营/年龄与内联对象）零报错直出', '', ['AC-003-02']);
}

async function runSuite3FourTierSupplyEngine() {
  console.log('\n=== Suite 3: 16×12 正六角涂色与四重平衡兵站状态机 ===');
  const eng = await import('../src/engine/tactical_battle_16x12.js');

  // 3.1 验证八大阵型映射与奇偶错行 6 邻格
  assert.equal(eng.TROOP_SAN14_FORMATION_MAP.buren_heavy_infantry, '方圆');
  assert.equal(eng.TROOP_SAN14_FORMATION_MAP.beiwei_heavy_cavalry, '锋矢');
  assert.equal(eng.TROOP_SAN14_FORMATION_MAP.paddle_wheel_navy, '楼船');
  assert.deepEqual(eng.getHexNeighborAtEdge16x12(2, 5, 0), { row: 3, col: 6 }); // 偶行 SE
  assert.deepEqual(eng.getHexNeighborAtEdge16x12(3, 5, 0), { row: 4, col: 5 }); // 奇行 SE
  pass('奇偶错行正六角 6 邻格拓扑与三国志14阵型映射准确', '', ['AC-002-01']);

  // 3.2 验证水路自给（黄天荡大车船）
  const riverSess = eng.createTacticalBattleSession('huangtiandang_river');
  const hanShip = riverSess.units.find((u) => u.id === 'u_def_han_flag');
  assert.equal(hanShip.maxFieldRations, 3);
  assert.equal(hanShip.supplyStatus, 'water_self_sufficient');
  pass('拍竿大车船江河格水路漕运自给（water_self_sufficient）且初始 3 珠行粮', '', ['AC-002-02']);

  // 3.3 验证 <35% 防游骑偷格（harassed_unbroken）
  const passSess = eng.createTacticalBattleSession('xianrenguan_pass');
  assert.equal(passSess.hexPaint.length, 192);
  const wujie = passSess.units.find((u) => u.id === 'u_def_wujie');
  assert.equal(wujie.supplyStatus, 'supplied');
  assert.equal(wujie.maxFieldRations, 2);

  // 将所有敌军移开并仅放一支 1200 人轻骑（< max(1500, 6800*0.35=2380)）在吴玠后方涂满切断行，
  // 且移除前线羊马塞锚点以确保回连路径必须经过第 9 行敌方涂色带
  passSess.fortifications.forEach((f) => { f.destroyed = true; f.durability = 0; });
  for (const e of eng.getLivingUnits(passSess, 'attacker')) {
    e.row = 1;
    e.col = 1;
  }
  const smallRaider = passSess.units.find((u) => u.id === 'u_atk_salihe');
  smallRaider.troops = 1200;
  smallRaider.row = 9;
  smallRaider.col = 8;
  for (let c = 1; c <= 16; c += 1) {
    passSess.hexTerritory[`9,${c}`] = 'attacker';
  }
  eng.evaluateSan14SupplyLines(passSess);
  assert.equal(wujie.supplyStatus, 'harassed_unbroken', '小于35%阈值偷格应为 harassed_unbroken 不断粮');
  pass('防游骑偷格 <35% 阈值验证通过（harassed_unbroken 不断粮）', '', ['AC-002-03']);

  // 3.4 验证重兵真正截断（南北双钳合围，6邻格均在距>=35%重兵<=2格内）-> ration_buffer -> exhausted
  smallRaider.troops = 4000;
  smallRaider.row = 9;
  smallRaider.col = 8;
  const northPincer = passSess.units.find((u) => u.id === 'u_atk_loushi');
  northPincer.troops = 4000;
  northPincer.row = 7;
  northPincer.col = 8;
  for (const nb of eng.getHexNeighbors16x12(wujie.row, wujie.col)) {
    passSess.hexTerritory[`${nb.row},${nb.col}`] = 'attacker';
  }
  eng.evaluateSan14SupplyLines(passSess);
  assert.equal(wujie.supplyStatus, 'ration_buffer');
  assert.equal(wujie.fieldRations, 2);

  // 与满战力攻击对照（ration_buffer 必须 0% 减益，攻击正北紧邻 1 格的 northPincer）
  northPincer.facing = 'S';
  const beforeDmgBuf = eng.executeTacticalAttack(structuredClone(passSess), { attackerId: wujie.id, targetUnitId: northPincer.id });
  assert.ok(!beforeDmgBuf.specialEffects.includes('exhausted_soft_penalty_minus_20pct'), '缓冲期间不得有乏粮减益');

  // 推进 2 回合耗尽 2 珠行粮（保持重兵合围）
  eng.advanceTacticalRound(passSess); // 2 -> 1
  assert.equal(wujie.fieldRations, 1);
  assert.equal(wujie.supplyStatus, 'ration_buffer');
  eng.advanceTacticalRound(passSess); // 1 -> 0 -> exhausted
  assert.equal(wujie.fieldRations, 0);
  assert.equal(wujie.supplyStatus, 'exhausted');
  assert.notEqual(wujie.status, 'disordered', '严禁强制混乱罚站');
  assert.equal(wujie.immobilizedTurns, 0, '严禁强制禁足');

  const morBefore = wujie.morale;
  eng.advanceTacticalRound(passSess);
  assert.equal(wujie.morale, Math.max(35, morBefore - 12), '乏粮每回合士气 -12');
  const afterDmgEx = eng.executeTacticalAttack(structuredClone(passSess), { attackerId: wujie.id, targetUnitId: northPincer.id });
  assert.ok(afterDmgEx.specialEffects.includes('exhausted_soft_penalty_minus_20pct'), '乏粮应触发 -20% 柔和攻击减益');
  assert.ok(afterDmgEx.totalLossToDefender < beforeDmgBuf.totalLossToDefender, '乏粮伤害应低于满粮缓冲态');
  pass('随军行粮珠缓冲(零减益)与柔和乏粮(零强制混乱/-20%攻/-12气保底35)验证通过', '', ['AC-002-04']);

  // 3.5 验证【因粮于敌】击溃回补 +2 珠、+18 士气、反涂 7 格
  northPincer.troops = 100;
  wujie.hasActed = false;
  wujie.morale = 50;
  const killRes = eng.executeTacticalAttack(passSess, { attackerId: wujie.id, targetUnitId: northPincer.id });
  assert.equal(killRes.foragedFromEnemy, true);
  assert.equal(wujie.fieldRations, 2);
  assert.equal(wujie.morale, 68);
  assert.equal(passSess.hexTerritory['7,8'], 'defender');
  pass('【因粮于敌】击溃敌营回补 +2 行粮珠、+18 士气并反涂 7 格验证通过', '', ['AC-002-05']);

  // 3.6 验证霹雳火炮破冰 & 九龙猛火油暗道
  const iceSess = eng.createTacticalBattleSession('huanghe_frozen');
  const iceRep = eng.executePilipaoIceBombard(iceSess, { centerRow: 6, centerCol: 7 });
  assert.ok(iceRep.brokenIceTilesCount >= 4 && iceRep.totalDrownedTroops > 0);
  const fireSess = eng.createTacticalBattleSession('xianrenguan_pass');
  const fireRep = eng.detonateFireOilTrap(fireSess, { slotIndex: 3 });
  assert.ok(fireRep.affectedTileCount >= 5);
  pass('霹雳火炮破冰与九龙猛火油暗道特技验证通过', '', ['AC-002-06']);
}

async function waitForJson(url, timeoutMs = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return await r.json();
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timeout waiting for ${url}`);
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.events = [];
  }

  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
      }
    });
  }

  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true
    });
    if (res.exceptionDetails) {
      throw new Error(`Browser eval exception: ${res.exceptionDetails.text} ${res.exceptionDetails.exception?.description || ''}`);
    }
    return res.result?.value;
  }

  close() {
    this.ws.close();
  }
}

async function runSuite4HeadlessBrowserE2E() {
  console.log('\n=== Suite 4: 无头 Chrome 实机加载、9 份高清图集、右键拖视角与无缝缩放校验 ===');
  const chromePath = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
  ].find((p) => fs.existsSync(p));
  assert.ok(chromePath, '未找到 Chrome/Edge 可执行文件');

  const server = createStaticServer(ROOT);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}/`;

  const dbgPort = 19222 + Math.floor(Math.random() * 500);
  const profileDir = path.join(ROOT, '_chrome_test_profile');
  fs.rmSync(profileDir, { recursive: true, force: true });
  fs.mkdirSync(profileDir, { recursive: true });

  const chrome = spawn(chromePath, [
    '--headless=new',
    '--disable-gpu-sandbox',
    '--no-sandbox',
    '--no-first-run',
    '--window-size=1440,900',
    `--remote-debugging-port=${dbgPort}`,
    `--user-data-dir=${profileDir}`,
    baseUrl
  ], { stdio: 'ignore' });

  let cdp = null;
  try {
    const targets = await waitForJson(`http://127.0.0.1:${dbgPort}/json/list`, 10000);
    const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
    cdp = new CdpClient(pageTarget.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');

    // 等待页面与资源就绪
    await cdp.eval(`new Promise((resolve, reject) => {
      const deadline = Date.now() + 12000;
      const tick = () => {
        if (window.__YUEFEI_APP__) return resolve(true);
        if (Date.now() > deadline) return reject(new Error('__YUEFEI_APP__ missing'));
        setTimeout(tick, 100);
      };
      tick();
    })`);

    const assetCheck = await cdp.eval(`(async () => {
      await window.__YUEFEI_APP__.sandboxCtrl.whenAssetsReady();
      await window.__YUEFEI_APP__.tacticalCtrl.whenHdAssetsReady();
      const sb = window.__YUEFEI_APP__.sandboxCtrl;
      const tc = window.__YUEFEI_APP__.tacticalCtrl;
      const imgs = {
        san11_shanhe_relief_hd: sb._reliefImg?.naturalWidth || 0,
        san11_iso_sprites_hd: sb._spriteImg?.naturalWidth || 0,
        san11_tactical_sprites_hd: tc._spriteImg?.naturalWidth || 0,
        tac_bg_mountain_pass_hd: tc._bgImages?.mountain_pass_fortress_16x12?.naturalWidth || 0,
        tac_bg_river_crossing_hd: tc._bgImages?.river_crossing_16x12?.naturalWidth || 0,
        tac_bg_frozen_river_hd: tc._bgImages?.frozen_river_16x12?.naturalWidth || 0,
        tac_bg_walled_siege_hd: tc._bgImages?.walled_prefecture_siege_16x12?.naturalWidth || 0
      };
      const isoJson = await fetch('./assets/map/san11_iso_sprites_hd.json').then(r => r.json());
      const tacJson = await fetch('./assets/map/san11_tactical_sprites_hd.json').then(r => r.json());
      return {
        imgs,
        isoJsonKeys: Object.keys(isoJson).length,
        tacJsonKeys: Object.keys(tacJson).length,
        citiesCount: window.__YUEFEI_APP__.state.cities.length
      };
    })()`);

    for (const [k, nw] of Object.entries(assetCheck.imgs)) {
      assert.ok(nw > 0, `图像解码失败: ${k}`);
    }
    assert.ok(assetCheck.isoJsonKeys >= 10 && assetCheck.tacJsonKeys >= 40);
    assert.equal(assetCheck.citiesCount, 254);
    pass('全部 9 份高清图集与 JSON 在浏览器内加载解码成功 (naturalWidth > 0)', JSON.stringify(assetCheck.imgs), ['AC-001-02']);

    // 右键拖拽平移 + Shift+右键调整 2.5D 俯仰角
    const camTest = await cdp.eval(`(() => {
      const cv = document.getElementById('sandbox-map-canvas');
      const sb = window.__YUEFEI_APP__.sandboxCtrl;
      const beforeX = sb.centerX, beforePitch = sb.pitchDeg;
      cv.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
      cv.dispatchEvent(new MouseEvent('mousedown', { button: 2, clientX: 500, clientY: 400, bubbles: true, cancelable: true }));
      window.dispatchEvent(new MouseEvent('mousemove', { clientX: 420, clientY: 360, bubbles: true }));
      window.dispatchEvent(new MouseEvent('mouseup', { button: 2, clientX: 420, clientY: 360, bubbles: true }));
      const afterPanX = sb.centerX;

      cv.dispatchEvent(new MouseEvent('mousedown', { button: 2, clientX: 500, clientY: 400, bubbles: true, cancelable: true }));
      window.dispatchEvent(new MouseEvent('mousemove', { clientX: 500, clientY: 360, shiftKey: true, bubbles: true }));
      window.dispatchEvent(new MouseEvent('mouseup', { button: 2, clientX: 500, clientY: 360, bubbles: true }));
      const afterPitch = sb.pitchDeg;

      // 定位仙人关热点并滚轮推近 >= 2.65x 无缝俯冲进 16×12 战场
      sb.centerOnWorld(826, 1036, 2.52);
      const rect = cv.getBoundingClientRect();
      cv.dispatchEvent(new WheelEvent('wheel', { deltaY: -120, clientX: rect.left + rect.width * 0.5, clientY: rect.top + rect.height * 0.5, bubbles: true, cancelable: true }));
      const modalOpenAfterDive = document.getElementById('tactical-modal').classList.contains('open');
      const hexCount = document.querySelectorAll('#tactical-grid-16x12 .tac-hex-cell').length;
      const plaqueCount = document.querySelectorAll('#tactical-grid-16x12 .tac-san14-plaque').length;
      const metrics = window.__YUEFEI_APP__.tacticalCtrl.getLastTacticalVisualMetrics();

      // 战棋内滚轮缩小 < 0.76x 无缝拉升回大沙盘
      const wrap = document.querySelector('.tactical-board-wrap');
      window.__YUEFEI_APP__.tacticalCtrl.camZoom = 0.80;
      wrap.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, bubbles: true, cancelable: true }));
      const modalOpenAfterPullout = document.getElementById('tactical-modal').classList.contains('open');
      const minimizedFlag = window.__YUEFEI_APP__.tacticalCtrl.minimizedToWorldMap;

      // 再次滚轮放大重返战场
      sb.centerOnWorld(826, 1036, 2.52);
      cv.dispatchEvent(new WheelEvent('wheel', { deltaY: -120, clientX: rect.left + rect.width * 0.5, clientY: rect.top + rect.height * 0.5, bubbles: true, cancelable: true }));
      const modalReopened = document.getElementById('tactical-modal').classList.contains('open');

      // 验证三轨总控合入（排版摘要、推进一旬、VFX 实例、SongAudioSynth 实例）
      sb.render();
      const layoutSummary = sb.getLastLabelLayoutSummary();
      const hasVfx = typeof window.__YUEFEI_APP__.vfxCtrl?.computeFortTagOffsetY === 'function';
      const hasAudio = typeof window.__YUEFEI_APP__.audioSynth?.play === 'function';
      document.getElementById('btn-advance-turn')?.click();
      const turnAfterAdvance = window.__YUEFEI_APP__.state.strategy?.turnIndex;

      return { beforeX, afterPanX, beforePitch, afterPitch, modalOpenAfterDive, hexCount, plaqueCount, metrics, modalOpenAfterPullout, minimizedFlag, modalReopened, layoutSummary, hasVfx, hasAudio, turnAfterAdvance };
    })()`);

    assert.ok(camTest.afterPanX > camTest.beforeX, '右键拖拽应平滑平移沙盘视角');
    assert.ok(camTest.afterPitch > camTest.beforePitch, 'Shift+右键拖拽应调整 2.5D 俯仰角');
    assert.equal(camTest.modalOpenAfterDive, true, '大地图滚轮 >=2.65x 应无缝俯冲进入 16×12 战场');
    assert.equal(camTest.hexCount, 192, '应渲染满 16×12 = 192 枚正六角格');
    assert.ok(camTest.plaqueCount >= 6, '应渲染宋画立绘阵型横牌');
    assert.equal(camTest.metrics.hdBackdropActive, true, '战术 2.5D 千里江山底图应激活');
    assert.equal(camTest.metrics.hdTroopSpritesActive, true, '战术高清 3D 微缩军阵图集应激活');
    assert.equal(camTest.modalOpenAfterPullout, false, '战场滚轮 <0.76x 应无缝拉回大沙盘');
    assert.equal(camTest.minimizedFlag, true, '拉回后应保留后台合战标记');
    assert.equal(camTest.modalReopened, true, '重推近交战信标应无缝重返战场');
    assert.ok(camTest.layoutSummary?.visibleCount > 0, '屏幕空间标签避让应渲染可见铭牌');
    assert.equal(camTest.hasVfx, true, 'TacticalVfxRenderer 应已接入');
    assert.equal(camTest.hasAudio, true, 'SongAudioSynth 应已接入');
    assert.equal(camTest.turnAfterAdvance, 1, '点击推进一旬应将 strategy.turnIndex 推进至 1');

    const exceptions = cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown');
    assert.equal(exceptions.length, 0, `页面存在运行时异常: ${JSON.stringify(exceptions)}`);
    pass(
      '右键拖拽视角、Shift+右键俯仰、滚轮大小地图无缝切换、192六角格与三国志14横牌零报错通过',
      `plaque=${camTest.plaqueCount}, painted=${camTest.metrics.paintedHexCount}`,
      ['AC-001-03', 'AC-001-04', 'AC-002-07']
    );
  } finally {
    if (cdp) cdp.close();
    chrome.kill('SIGKILL');
    server.close();
    await new Promise((r) => setTimeout(r, 250));
    try {
      fs.rmSync(profileDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 });
    } catch {}
  }
}

async function runSuite5GrandStrategyAndSave() {
  console.log('\n=== Suite 5: 大战略回合、城池映射、多分支事件与 <500 KB 存档（SPEC-004） ===');
  const geo = await import('../src/data/world_geography.js');
  const pc = await import('../src/data/personages_combat.js');
  const gs = await import('../src/engine/grand_strategy.js');
  const ev = await import('../src/data/historical_events.js');
  const save = await import('../src/engine/save_store.js');

  const snapshot = JSON.stringify(geo.CITIES_254);

  // AC-004-01: 回合推进结算 254 城且确定性可复现
  const s0a = gs.createInitialStrategyState({ playerOfficerId: 'hero_yue_fei' });
  const s0b = gs.createInitialStrategyState({ playerOfficerId: 'hero_yue_fei' });
  assert.equal(s0a.schemaVersion, '4.6.0');
  assert.equal(Object.keys(s0a.cities).length, 254);
  const s1a = gs.dispatchStrategyAction(s0a, { type: 'ADVANCE_TURN' });
  const s1b = gs.dispatchStrategyAction(s0b, { type: 'ADVANCE_TURN' });
  assert.equal(s1a.worldCalendar.turnIndex, 1);
  assert.deepEqual(s1a.cities, s1b.cities);
  assert.deepEqual(s1a.worldCalendar, s1b.worldCalendar);
  pass('战略回合推进结算 254 城粮饷产销与 worldCalendar 且确定性可复现', `turn=${s1a.worldCalendar.turnIndex}`, ['AC-004-01']);

  // AC-004-02: citySlug 映射 + 内政百业 + 拒绝透支
  const validIds = new Set(geo.CITIES_254.map((c) => c.id));
  for (const p of pc.ALL_PERSONAGES) {
    const resolved = gs.resolveCityIdFromSlug(p.cityId, geo.CITIES_254);
    assert.ok(resolved && validIds.has(resolved), `映射失败: ${p.id} -> ${p.cityId}`);
  }
  const unknownFallback = gs.resolveCityIdFromSlug('unknown_frontier_999', geo.CITIES_254);
  assert.ok(unknownFallback && validIds.has(unknownFallback));
  const ezhouId = gs.resolveCityIdFromSlug('ezhou', geo.CITIES_254);
  const devOk = gs.dispatchStrategyAction(s1a, { type: 'DEVELOP_FARM', payload: { cityId: ezhouId, amount: 6, costGold: 200 } });
  assert.equal(devOk.lastError, null);
  assert.ok(devOk.cities[ezhouId].devFarm > s1a.cities[ezhouId].devFarm);
  const devFail = gs.dispatchStrategyAction(devOk, { type: 'DEVELOP_TRADE', payload: { cityId: ezhouId, costGold: 99999999 } });
  assert.ok(devFail.lastError, '资金不足应拒绝透支');
  assert.equal(devFail.cities[ezhouId].gold, devOk.cities[ezhouId].gold);
  pass('citySlug 全量映射至 city_1..254（零 undefined）且城池内政百业拒透支', `persons=${pc.ALL_PERSONAGES.length}`, ['AC-004-02']);

  // AC-004-03: 多分支历史事件（含十二道金牌 IF 门控）与防重复触发
  const multiChoiceCount = ev.HISTORICAL_EVENTS.filter((e) => Array.isArray(e.choices) && e.choices.length >= 2).length;
  assert.ok(multiChoiceCount >= 2);
  let st = s1a;
  for (let i = 0; i < 4; i += 1) st = gs.dispatchStrategyAction(st, { type: 'ADVANCE_TURN' });
  const pending = ev.evaluateHistoricalEvents(st);
  assert.ok(pending.some((e) => e.id === 'evt_twelve_gold_plaques'));
  const blockedIf = ev.applyHistoricalEventChoice(st, 'evt_twelve_gold_plaques', 'defy_plaques_huanglong');
  assert.equal(blockedIf.ok, false, '未达标时必须拒绝 IF 分支');
  const cleared = gs.dispatchStrategyAction(st, { type: 'COMMIT_TACTICAL_BATTLE_RESULT', payload: { cityId: 'city_122', winnerFaction: 'song_yue', playerWon: true, meritGain: 350, attackerRemainingTroops: 9000 } });
  const allowIf = ev.applyHistoricalEventChoice(cleared, 'evt_twelve_gold_plaques', 'defy_plaques_huanglong');
  assert.equal(allowIf.ok, true);
  assert.equal(allowIf.state.eventOutcomes.evt_twelve_gold_plaques, 'defy_plaques_huanglong');
  const dupTry = ev.applyHistoricalEventChoice(allowIf.state, 'evt_twelve_gold_plaques', 'obey_recall');
  assert.equal(dupTry.ok, false, '已触发事件禁止重复执行');
  pass('多分支历史事件精确触发、防重复、十二道金牌 IF 门控与战果回写通过', `multiChoice=${multiChoiceCount}`, ['AC-004-03']);

  // AC-004-04: <500 KB 存档往返无损 & 拒绝损坏版本
  const stWithMeta = gs.dispatchStrategyAction(
    gs.dispatchStrategyAction(allowIf.state, { type: 'UPDATE_RELATION', payload: { officerId: 'hero_yue_yun', affinityDelta: 40, sworn: true } }),
    { type: 'LEARN_CARD', payload: { cardId: 'scroll_tactics_beiwei' } }
  );
  const saved = save.serializeGameSave(stWithMeta);
  const bytes = save.getUtf8ByteLength(saved);
  assert.ok(bytes < 500 * 1024, `存档体积超限: ${bytes}`);
  const restored = save.deserializeGameSave(saved);
  assert.equal(restored.ok, true);
  assert.deepEqual(restored.state.playerProfile, stWithMeta.playerProfile);
  assert.deepEqual(restored.state.officerRelations, stWithMeta.officerRelations);
  assert.deepEqual(restored.state.eventOutcomes, stWithMeta.eventOutcomes);
  assert.equal(save.deserializeGameSave('{"schemaVersion":"1.0.0"}').ok, false);
  pass('存档往返无损（含太阁根节点）且体积严格 <500 KB', `${(bytes / 1024).toFixed(2)} KB`, ['AC-004-04']);

  // AC-004-05: 功勋与官阶晋升 + CITIES_254 只读未污染
  assert.ok(cleared.playerProfile.merit >= 350);
  assert.notEqual(cleared.playerProfile.rankId, s0a.playerProfile.rankId);
  assert.equal(JSON.stringify(geo.CITIES_254), snapshot, '严禁污染只读 CITIES_254 底表');
  pass('COMMIT_TACTICAL_BATTLE_RESULT 结算功勋官阶晋升且未污染 CITIES_254', cleared.playerProfile.rankTitle, ['AC-004-05']);
}

async function runSuite6LayoutAndVfx() {
  console.log('\n=== Suite 6: 大地图浮标避让、LOD 排版与战术特效（SPEC-005） ===');
  const geo = await import('../src/data/world_geography.js');
  const layoutMod = await import('../src/ui/map_label_layout.js');
  const vfxMod = await import('../src/ui/tactical_vfx_renderer.js');

  // AC-005-01: 高优热点与地标 AABB 零重叠 + leaderLine + 无 NaN
  const cluster = [
    { id: 'huanghe_frozen', anchorX: 600, anchorY: 320, width: 140, height: 18, priority: layoutMod.LABEL_PRIORITY.hotspot, preferredOffsetY: -48 },
    { id: 'kaifeng_siege', anchorX: 608, anchorY: 326, width: 140, height: 18, priority: layoutMod.LABEL_PRIORITY.hotspot, preferredOffsetY: -48 },
    { id: 'lm_1', anchorX: 604, anchorY: 324, width: 96, height: 16, priority: layoutMod.LABEL_PRIORITY.landmark, preferredOffsetY: -28 },
    { id: 'bad_nan', anchorX: Number.NaN, anchorY: Number.NaN, width: 80, height: 16, priority: layoutMod.LABEL_PRIORITY.city, preferredOffsetY: -24 }
  ];
  const res = layoutMod.resolveScreenLabelLayout(cluster, { viewportW: 1280, viewportH: 720, padding: 4 });
  const highs = res.slice(0, 3).map((r, i) => ({ ...r, w: cluster[i].width, h: cluster[i].height }));
  for (let i = 0; i < highs.length; i += 1) {
    assert.ok(highs[i].visible && Number.isFinite(highs[i].x) && Number.isFinite(highs[i].y));
    for (let j = i + 1; j < highs.length; j += 1) {
      const a = highs[i];
      const b = highs[j];
      const overlap = a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
      assert.equal(overlap, false, `高优标签重叠: ${a.id} <-> ${b.id}`);
    }
  }
  assert.ok(highs.some((h) => h.leaderLine !== null), '发生偏移的高优信标应返回 leaderLine');
  assert.ok(Number.isFinite(res[3].x) && Number.isFinite(res[3].y));
  pass('高优信标与战略地标 AABB 零重叠、返回 leaderLine 且无 NaN', '', ['AC-005-01']);

  // AC-005-02: computeCityLabelLod & 271+ 项 <4ms
  assert.equal(layoutMod.computeCityLabelLod(geo.CITIES_254[0], 0, false), 'hidden');
  assert.equal(layoutMod.computeCityLabelLod(geo.CITIES_254[0], 1.2, true), 'full');
  const fullItems = [
    ...geo.BATTLE_SCENARIOS.map((sc) => ({ id: sc.key, anchorX: sc.worldX * 0.5, anchorY: sc.worldY * 0.35, width: 120, height: 18, priority: layoutMod.LABEL_PRIORITY.hotspot, preferredOffsetY: -48 })),
    ...geo.WORLD_ARMY_TOKENS.map((a, i) => ({ id: `army_${i}`, anchorX: a.x * 0.5, anchorY: a.y * 0.35, width: 76, height: 14, priority: layoutMod.LABEL_PRIORITY.army, preferredOffsetY: -40 })),
    ...geo.STRATEGIC_LANDMARKS.map((lm, i) => ({ id: `lm_${i}`, anchorX: lm.x * 0.5, anchorY: lm.y * 0.35, width: 72, height: 14, priority: layoutMod.LABEL_PRIORITY.landmark, preferredOffsetY: -28 })),
    ...geo.CITIES_254.map((c) => ({ id: c.id, anchorX: c.x * 0.5, anchorY: c.y * 0.35, width: 64, height: 15, priority: c.tier >= 3 ? layoutMod.LABEL_PRIORITY.metropolis : layoutMod.LABEL_PRIORITY.city, preferredOffsetY: -24 }))
  ];
  assert.ok(fullItems.length >= 271);
  const t0 = performance.now();
  layoutMod.resolveScreenLabelLayout(fullItems, { viewportW: 1280, viewportH: 720, padding: 4 });
  const elapsed = performance.now() - t0;
  assert.ok(elapsed < 4, `271+ 项排版耗时超标: ${elapsed.toFixed(2)}ms`);
  pass('computeCityLabelLod 确定性有效且 271+ 项单次排版耗时 <4ms', `${elapsed.toFixed(2)}ms (${fullItems.length}项)`, ['AC-005-02']);

  // AC-005-03: TacticalVfxRenderer 5 方法非纯文字演出描述符 & computeFortTagOffsetY
  const vfx = new vfxMod.TacticalVfxRenderer(null);
  const rText = vfx.spawnFloatingText({ leftPct: 50, topPct: 50, text: '测试' });
  const rSlash = vfx.spawnTacticalMeleeSlash({ row: 6, col: 8, lossToDefender: 500, arcMultiplier: 1.4 });
  const rArrow = vfx.spawnTacticalArrowVolley({ fromRow: 9, fromCol: 6, toRow: 6, toCol: 8, lossToDefender: 320 });
  const rFire = vfx.spawnTacticalFireOilRipple({ row: 6, col: 8, burnDamage: 480 });
  const rIce = vfx.spawnTacticalPilipaoIceFracture({ row: 6, col: 7, drownedTroops: 900 });
  assert.ok(rText && rSlash.svgMarkup.includes('<svg') && rSlash.layers.some((l) => l.type === 'slash_arc'));
  assert.ok(rArrow.svgMarkup.includes('<svg') && rArrow.layers.some((l) => l.type === 'arrow_trajectory'));
  assert.ok(rFire.svgMarkup.includes('<svg') && rFire.layers.some((l) => l.type === 'fire_ripple'));
  assert.ok(rIce.svgMarkup.includes('<svg') && rIce.layers.some((l) => l.type === 'ice_crack_web'));
  assert.ok(vfxMod.computeFortTagOffsetY(6, 8, false) < 0);
  pass('TacticalVfxRenderer 5 方法无 DOM 安全返回 SVG/结构化演出层及关塞标签避让', '', ['AC-005-03']);
}

async function runSuite7BondsAndAudio() {
  console.log('\n=== Suite 7: 名将羁绊、太阁秘技札与雅乐战鼓合成音效（SPEC-006） ===');
  const pc = await import('../src/data/personages_combat.js');
  const bt = await import('../src/data/officer_bonds_and_tactics.js');
  const aud = await import('../src/ui/song_audio_synth.js');

  // AC-006-01: 全部成员可解析 + 岳飞岳云去重激活 + affinity 同袍默契
  for (const bond of bt.OFFICER_BONDS) {
    for (const mId of bond.members) {
      assert.ok(pc.PERSONAGES_BY_ID[mId], `羁绊成员不存在: ${bond.id} -> ${mId}`);
    }
  }
  const yueUnit = { id: 'u1', side: 'defender', commanderId: 'hero_yue_fei', row: 6, col: 6, troops: 5000 };
  const yunAlly = { id: 'u2', side: 'defender', commanderId: 'hero_yue_yun', row: 6, col: 7, troops: 4000 };
  const zhangAlly = { id: 'u3', side: 'defender', commanderId: 'hero_zhang_xian', row: 7, col: 6, troops: 4000 };
  const bondRes = bt.resolveActiveBondsForUnit(yueUnit, [yunAlly, zhangAlly]);
  assert.equal(bondRes.bonds.filter((b) => b.id === 'bond_yue_beiwei').length, 1, '同羁绊必须去重');
  assert.deepEqual(bt.resolveActiveBondsForUnit(yueUnit, []), { bonds: [], atkPct: 0, defPct: 0, moraleBonus: 0 });
  const peerA = pc.ALL_PERSONAGES.find((p) => p.id.startsWith('p_') && Number.isFinite(p.affinity));
  const peerB = pc.ALL_PERSONAGES.find((p) => p.id.startsWith('p_') && p.id !== peerA.id && Number.isFinite(p.affinity) && Math.abs(p.affinity - peerA.affinity) <= 12);
  const rapRes = bt.resolveActiveBondsForUnit(
    { id: 'ra', side: 'defender', commanderId: peerA.id, row: 1, col: 1, troops: 3000 },
    [{ id: 'rb', side: 'defender', commanderId: peerB.id, row: 1, col: 2, troops: 3000 }]
  );
  assert.ok(rapRes.bonds.some((b) => b.source === 'affinity'), '应支持 affinity <= 12 同袍默契');
  pass('OFFICER_BONDS 成员全可解析、岳飞岳云去重激活及同袍默契校验通过', `bonds=${bt.OFFICER_BONDS.length}`, ['AC-006-01']);

  // AC-006-02: 10 位核心名将专属战法
  const coreIds = [
    'hero_yue_fei', 'hero_yue_yun', 'hero_han_shizhong', 'hero_liang_hongyu',
    'hero_wu_jie', 'hero_yang_zaixing', 'hero_gao_chong', 'hero_zong_ze',
    'hero_wanyan_zongbi', 'hero_wanyan_loushi'
  ];
  for (const id of coreIds) {
    const t = bt.SIGNATURE_TACTICS[id];
    assert.ok(t && t.title && t.subtitle && ['crimson', 'cyan', 'gold'].includes(t.theme) && t.powerMultiplier > 1);
  }
  pass('SIGNATURE_TACTICS 覆盖全部 10 位核心名将且字段合法', `count=${Object.keys(bt.SIGNATURE_TACTICS).length}`, ['AC-006-02']);

  // AC-006-03: 7 类 Cue + BGM 开关 + 静音/无 AudioContext 安全降级
  assert.equal(aud.SUPPORTED_AUDIO_CUES.length, 7);
  const synth = new aud.SongAudioSynth();
  for (const cue of aud.SUPPORTED_AUDIO_CUES) {
    const r = synth.play(cue);
    assert.equal(r.played, false);
    assert.ok(r.reason);
  }
  assert.deepEqual(synth.play('non_existent_cue'), { played: false, reason: 'unknown_cue' });
  synth.setMuted(true);
  assert.equal(synth.play('war_drum_muster').reason, 'muted');
  synth.setBgmEnabled(true);
  assert.equal(synth.startAmbientBgm('world').played, false);
  synth.stopAmbientBgm();
  pass('SongAudioSynth 完整支持 7 类音效 Cue 与 BGM 开关且无 AudioContext/静音安全返回', '', ['AC-006-03']);

  // AC-006-04: SECRET_SCROLL_CARDS 覆盖 5 大类别且导师全可解析
  const cats = new Set(bt.SECRET_SCROLL_CARDS.map((c) => c.category));
  for (const cat of ['tactics', 'duel', 'domestic', 'medical', 'artisan']) {
    assert.ok(cats.has(cat), `缺少秘技札类别: ${cat}`);
  }
  for (const card of bt.SECRET_SCROLL_CARDS) {
    assert.ok(pc.PERSONAGES_BY_ID[card.masterOfficerId], `秘技札导师不存在: ${card.id} -> ${card.masterOfficerId}`);
  }
  pass('SECRET_SCROLL_CARDS 覆盖全部 5 类太阁系秘技札且导师全可解析', `cards=${bt.SECRET_SCROLL_CARDS.length}`, ['AC-006-04']);
}

try {
  await runSuite0SpecGovernance();
  await runSuite1SyntaxAndAssets();
  await runSuite2DataAndPortraits();
  await runSuite3FourTierSupplyEngine();
  await runSuite4HeadlessBrowserE2E();
  await runSuite5GrandStrategyAndSave();
  await runSuite6LayoutAndVfx();
  await runSuite7BondsAndAudio();

  // 运行时 AC 覆盖率闭环断言：所有 Implemented Spec 的 AC 必须在本轮实跑中被 pass() 命中
  const implementedAcs = parseAllSpecs(ROOT)
    .filter((s) => s.status === 'Implemented')
    .flatMap((s) => s.acItems.map((a) => a.id));
  const missingAcs = implementedAcs.filter((id) => !verifiedAcSet.has(id));
  assert.equal(missingAcs.length, 0, `以下 Implemented Spec AC 未在本轮测试运行时命中: ${missingAcs.join(', ')}`);
  const pct = implementedAcs.length > 0 ? Math.round(((implementedAcs.length - missingAcs.length) / implementedAcs.length) * 100) : 100;
  console.log(`\n🎉 ALL ${passCount} CHECKS 100% PASS! (Implemented ACs verified: ${implementedAcs.length}/${implementedAcs.length} = ${pct}%)`);
} catch (err) {
  console.error('\n❌ VERIFICATION FAILED:', err);
  process.exit(1);
}
