# SPEC-112: 全屏宋画电影演出舞台与 1v1 交锋打击感重铸

- **Spec ID**: `SPEC-112`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-104`, `SPEC-106`, `SPEC-110`, `SPEC-111`
- **Code Targets**: `src/ui/combat_vfx_stage.js`, `src/ui/prologue_story_view.js`, `src/ui/settlement_and_duel_views.js`, `src/ui/song_scroll_theme.css`, `src/ui/lacquer_cabinet_app.js`, `scripts/tests/spec_112.test.mjs`

## 1. 范围与目标（Scope）

确立**「人类视觉与情绪效果优先」**的全屏电影级宋画演出与交锋舞台标准：
- **包含**：
  - 零依赖 Canvas2D 舞台特效与氛围粒子引擎 `src/ui/combat_vfx_stage.js`（驱动冬雪飘落、午时浮尘、暮色飞灰、子夜烛火微尘等氛围粒子，以及基于手绘枯笔飞白/泼墨透明贴图的起势气场、双向交锋笔势、金石火星与创伤型微震屏，严禁程序几何矢量圆环或粗管线）；
  - 全屏宋画剧情演出舞台：全幅场景底图 + 动态气候粒子 + 无框呼吸待机大立绘 + 四通道分离台词/旁白/独白/水墨抉择条 + 「慈母刺字」暗室烛火四步亲手落针仪式；
  - 电影级双人对峙交锋舞台：左右无框大立绘相对而立（带呼吸待机、起势蓄力、突进冲锋、受击后仰闪白）、底部 `2:3` 竖版水墨秘技札悬停起势上扬、四拍完整双向交锋演出（起势蓄力 → 观札择招 → 飞白泼墨双向贯体与屏震 → 余韵定格）。
- **不包含**：不修改 `SPEC-109` 锁定的 `assets/art_manifest.json`、`src/ui/asset_resolver.js` 与 `scripts/tests/spec_109.test.mjs`。

## 2. 接口与数据契约（契约）

### 2.1 `src/ui/combat_vfx_stage.js`
- `ATMOSPHERE_MODES = ['snow_frost', 'day_warm', 'dusk_embers', 'night_candle', 'ice_storm', 'court_incense']`
- `createStageVfxDirector(canvas, { atmosphereMode })`：
  - `start()` / `stop()`：在 `prefers-reduced-motion` 下优雅降级为静帧，默认以 `requestAnimationFrame` 驱动细腻氛围粒子与手绘水墨交锋特效。
  - `triggerClash({ attackerSide, defenderSide, stanceTag, moveName, countered, heavyImpact, impactText })`：依据胜负方向触发双向手绘飞白枪影、泼墨火花与水墨书法招名定格。
- `triggerScreenShake(targetEl, intensity = 'medium')`：基于瞬时 CSS 关键帧施加短促微震屏（遵循 `prefers-reduced-motion`）。

### 2.2 `src/ui/prologue_story_view.js` & `src/ui/settlement_and_duel_views.js`
- 剧情场景统一采用 `.theatrical-stage` 全屏画幅架构（全幅宋画场景图 + 氛围粒子 Canvas + 角色无框大立绘舞台 + 四通道台词系统）。
- 试枪与正式 1v1 对决统一复用全屏双人大立绘对峙舞台（`.clash-arena-stage`），绑定 `#vfx-clash-canvas` 与 `lunge / recoil` 动作反馈，保留常驻招式区与压箱底牌特匣双区结构。

## 3. 硬性不变量（不变量）

1. **零“白纸问卷表单”**：剧情与 1v1 对决必须为全屏沉浸画幅舞台，左右对峙大立绘在桌面视口下 `>= 220px` 级舞台尺度，每次出招均有肉眼可见的动作 + 手绘飞白 VFX + 泼墨印记冲击。
2. **零外部依赖、零几何小人 SVG 与零程序矢量管线**：全部水墨飞白、火花与氛围粒子基于原生 Canvas2D 与透明水墨笔触贴图合成，全仓零 `<svg>`、零 `ctx.stroke()` 几何圆环线束。
3. **不卡输入与无障碍兜底**：出招演出期间防连点错乱，演出完毕自动解锁；遵守 `prefers-reduced-motion` 减弱动效。
4. **既有契约零退化**：与 `SPEC-109` 零锁冲突。

## 4. 异常与边界场景（边界）

- **非浏览器环境 / Canvas 不可用**：`combat_vfx_stage.js` 在 Node.js 单元测试中导入零报错，缺失 `canvas.getContext` 时安全空操作返回。
- **快速切换场景销毁**：离开剧情或对决舞台时自动 `stop()` 清理 `requestAnimationFrame` 循环，防止内存泄漏与后台空转。

## 5. 可执行验收标准（验收）

- [x] `AC-112-01`: `src/ui/combat_vfx_stage.js` 完整导出 `ATMOSPHERE_MODES`、`createStageVfxDirector` 与 `triggerScreenShake`，支持至少 5 种氛围粒子模式与 `fierce/steady/feint` 三架势差异化手绘水墨交锋特效，且在 Node 环境零崩溃。
- [x] `AC-112-02`: 周同试枪与正式 1v1 对决统一采用全屏双人大立绘对峙舞台（`.clash-arena-stage`），出招真实触发立绘突进/受击动画、中场手绘飞白泼墨火花与短促震屏，同时保留常驻招式与底牌双区。
- [x] `AC-112-03`: 剧情场景全面采用全屏宋画背景 + 氛围粒子 + 无框大立绘 + 四通道台词与四步落针「尽忠报国」刺字仪式，且 100% 通过 `SPEC-110`/`SPEC-111` 词禁与零 `<svg>` 门禁。
- [x] `AC-112-04`: `http://127.0.0.1:5179/` 实机浏览器验收周同试枪与 1v1 交锋实景截图视觉冲击达标、零报错、零破图、零裁切。
