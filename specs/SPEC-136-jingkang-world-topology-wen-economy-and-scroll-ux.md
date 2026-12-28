# SPEC-136: 靖康山河真实战局、贯文同尺经济、入世视野分级与长卷构图重铸

- **Spec ID**: `SPEC-136`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-101`, `SPEC-102`, `SPEC-106`, `SPEC-110`, `SPEC-111`, `SPEC-114`, `SPEC-132`, `SPEC-135`
- **Code Targets**: `src/data/corridor_15_nodes.js`, `src/engine/intel_fog_and_dibao.js`, `src/engine/world_clock_and_travel.js`, `src/engine/character_career_and_ledger.js`, `src/engine/prologue_and_progression.js`, `src/engine/settlement_life_engine.js`, `src/ui/world_scroll_canvas.js`, `src/ui/settlement_and_duel_views.js`, `src/ui/lacquer_cabinet_app.js`, `src/ui/song_scroll_theme.css`, `scripts/tests/spec_110.test.mjs`, `scripts/tests/spec_111.test.mjs`, `scripts/tests/spec_129.test.mjs`, `scripts/tests/spec_136.test.mjs`

## 1. 范围与目标（Scope）

确立「山河行脚」大地图的史实战局、贯文同尺经济、阶位视野分级与走廊构图规范：
1. **1126 靖康元年真实战局拓扑、年代动态专名与义军同盟修通**：
   - `1126_jingkang` 剧本下将 `风陵渡`（完颜娄室渡河先锋）与 `洛阳`（西京兵燹焦土）设为真实金军前锋占领节点（笼罩战云迷雾，与东京留守司首单探河军令严丝咬合）；
   - 支持按时代区分地图无括号纯净专名与详笺建制白描：1126 北宋剧本下绝不穿越出现 1142 绍兴和议才设立的宋金榷场与 1129 才升府的 `临安`（分别采用北宋 `邓州`、`盱眙津`、`京口`、`杭州` 题签及对应北宋津市副题），且 1126 `汴京` 呈现「金骑逼河、城头戒严而樊楼灯火犹映危城」的靖康前夜张力；
   - 修通 `ALLIED_GROUPS`：`song_court` 与抗金义军 `loyalist_band`（`太行寨`）互认抗金同袍，消除友军乌龙黑雾。
2. **个体入世视野按阶分级与彻底清除桌游黑话（Diegetic-Only）**：
   - 全仓清零 `己盟辖区明牌` 等桌游/策划黑话，列入 `SPEC-110` 词禁门禁；
   - `getNodeIntelView(worldState, intelState, nodeId, { careerTier, playerNodeId })` 接入真实社会阶位权限：1 阶在野布衣（`careerTier = 1`）不拥有透视全国州府精确驻军数的上帝视角（仅获 `行商邸报风闻` 与定性体感）；2 阶小校仅明悉本驻地校场点卯兵额；升至 3 阶统制及以上方可凭 `枢密院军马文书` 查阅友军各镇确切兵额。
3. **全周期 `1 贯 = 1000 文` 贯文同尺经济**：
   - 全引擎统一 `1.000 贯 = 1000 文`（纯函数 `roundSongGuan` 与 `formatSongCurrency`：`< 1 贯` 自动显示为 `300文`/`220文`/`150文`，大宗军饷自动显示为 `贯`）；
   - 寒晨茅舍慈母所赠记为 `0.3 贯`（`300文`），集市解围扣 `0.08 贯`（`80文` -> 实存 `220文`）；单骑按日行脚盘缠为 `0.05 贯/日`（`50文/日`，相州赴汴京 3 日共 `150文`），客舍宿资为 `0.08 贯`（`80文`）；投效宗泽晋升 2 阶小校发放 `3 贯` 安家犒赏，实现从「农家文钱」到「军旅贯钞」的真实人生跃迁。
4. **大地图山水曲径古道、手绘阵营旌旗、无括号宋画题签与防漂移锚定**：
   - 20 条走廊水陆路线配置贴合河津山陉的二次贝塞尔曲径控制点（导出 `computeEdgeControlPoint` 与 `sampleQuadraticPoint`，陆路绘赭石车辙古驿道、水路绘石青水波航道，行脚轻骑沿同一曲径平滑推进，严禁几何均分直虚线）；
   - 移除屋顶悬浮圆球与 Web 左红竖条亮黄框标签：城池题签采用仿古熟绢暖宣与淡赭金暗线托底的 2–3 字无括号宋画题签，势力归属与主角驻节由插立城侧的手绘宋金五方牙旗及行辕大纛直观传达；
   - 导出确定性题签布局函数 `computeMapLabelLayout`，采用方位锚定消除碰撞且严格约束题签紧贴所属据点城基。
5. **镜头走廊安全区构图与就近安全停靠画笺**：
   - `WorldScrollCanvas.prototype.frameCorridorFocus` 按当前视口尺寸与顶底 HUD 安全区对焦核心走廊，确保 `相州—汴京—襄阳—鄂州—江陵` 核心走廊完整落于可视安全区内，`鄂州` 与 `江陵` 绝不被底部 `#stage-dock` 遮挡或裁切；
   - `#world-node-float` 随所选据点屏幕坐标就近停靠（自动左右/上下翻转并严格钳制于顶栏与底栏安全区内），大地图态纪事提示 `#chronicle-toast` 悬浮于顶栏下方留白带。

- **不包含**：严禁触碰并行 `SPEC-109` 独占锁定的 `assets/art_manifest.json`、`src/ui/asset_resolver.js` 与 `scripts/tests/spec_109.test.mjs`。

## 2. 接口与数据契约（契约）

### 2.1 `src/engine/character_career_and_ledger.js`
- `roundSongGuan(value)`: 将金额精确四舍五入至 `0.001 贯`（`1 文`），杜绝浮点尾差。
- `formatSongCurrency(guanValue, options = {})`: 按 `1 贯 = 1000 文` 格式化宋代货币（`0.3 -> "300文"`, `0.22 -> "220文"`, `0.15 -> "150文"`, `3 -> "3贯"`, `3.22 -> "3贯220文"`, `1200 -> "1200贯"`）。

### 2.2 `src/data/corridor_15_nodes.js` & `src/engine/intel_fog_and_dibao.js`
- `CORRIDOR_15_NODES`: 完整声明 `1126_jingkang` 金军南下先锋节点（`fengling_ferry`、`luoyang`）、2–3 字无括号地图专名（`mapName` / `mapNameByScenario`）、建制副题（`adminTitle` / `adminTitleByScenario`）与 `poeticNoteByScenario`；`CORRIDOR_EDGES` 声明山水地形曲率偏置 `curveOffset: { dx, dy }`。
- `resolveNodePoeticNote(nodeDef, scenarioId, prosperity)`: 返回贴合时代战局与兴衰三态的宋式风物白描。
- `getNodeIntelView(worldState, intelState, nodeId, context = {})`: 支持 `{ careerTier, playerNodeId }` 分级返回平民风闻 / 本营点卯 / 枢密军籍视野，零 `己盟辖区明牌` 黑话。

### 2.3 `src/ui/world_scroll_canvas.js`
- `computeEdgeControlPoint(nodeA, nodeB, edge)` & `sampleQuadraticPoint(p0, cp, p1, t)`: 水陆古道曲径几何与行脚插值纯函数。
- `computeMapLabelLayout(nodes, worldToScreenFn, measureTextWidthFn)`: 返回 15 节点宋画题签屏幕坐标 `{ nodeId, boxX, boxY, boxW, boxH, textX, textY, anchorDist }`，保证零重叠且紧贴据点锚距受控。
- `WorldScrollCanvas.prototype.frameCorridorFocus(primaryNodeId, secondaryNodeId)`: 按当前视口尺寸与顶底 HUD 安全区对焦目标走廊。

## 3. 硬性不变量（不变量）

1. **货币连续不变量**：玩家从序章最后一步迈入大地图的瞬间，`ledger.personalPurse` 与 `formatSongCurrency(ledger.personalPurse)` 必须 100% 连续一致（零汇率跳变、零静默抹除集市花销）。
2. **视野阶位铁律**：`careerTier === 1`（在野布衣）对任何非斥候特照据点，`getNodeIntelView` 返回的 `exactTroops` 必须为 `null`；全仓玩家可见文本严禁出现 `己盟辖区明牌`。
3. **1126 战局与同盟铁律**：`1126_jingkang` 初始世界必须包含至少 2 处 `jin_yanjing` 金军威胁节点（呈迷雾态），且 `taihang_camp`（`loyalist_band`）对大宋主角必须为非迷雾友方（`visibility === 'clear'`）。
4. **题签零脱锚零重叠与安全区构图铁律**：在 `860×720` 与 `1280×720` 标准视口下，15 节点题签两两零重叠且紧贴所属城基；离乡初始镜头下核心走廊据点均完整处于顶栏与底部 `#stage-dock` 之间的安全可视区，零遮挡零裁切。
5. **美学与并行锁红线**：零 `<svg>`、零中文伪斜体、与 `SPEC-109` 零文件锁冲突。

## 4. 异常与边界场景（边界）

- **集市花钱后赴汴京**：玩家在汤阴集市选「自掏八十文」剩 `220文`（`0.22 贯`），赴汴京 3 日耗 `150文`（`0.15 贯`），抵汴京时实剩 `70文`（`0.07 贯`），全程足额成行、账目分毫不差；若途中连走远路盘缠低于 `50文`（`0.05 贯`），触发野宿打尖微建筑兜底，绝不死档。
- **边缘据点画笺翻转**：点击靠近视口边缘的据点时，`#world-node-float` 自动向左/向上翻转钳制，绝不溢出视口或压住底部 `#stage-dock`。

## 5. 可执行验收标准（验收）

- [x] `AC-136-01`: `1126_jingkang` 战局拓扑与年代地名考据准确（含至少 2 处金军前锋迷雾节点、北宋时期杭州/盱眙津/邓州地名及靖康危城汴京白描），且 `太行寨` 对大宋阵营修通为清晰友军（零乌龙黑雾）。
- [x] `AC-136-02`: `getNodeIntelView` 严格实施 `careerTier` 视野分级（1 阶白身 `exactTroops === null`、2 阶仅知驻地、3 阶始阅友军军籍），且全仓彻底清零 `己盟辖区明牌` 等系统黑话。
- [x] `AC-136-03`: 全周期贯文同尺（`1 贯 = 1000 文`）：茅舍 `300文` -> 集市扣 `80文` 剩 `220文` -> 离乡大地图零跳变 -> 赴汴京 3 日路费 `150文` -> 投效宗泽获 `3贯` 犒赏跃迁，账目与 UI `formatSongCurrency` 分毫一致。
- [x] `AC-136-04`: `computeEdgeControlPoint` 驱动 20 条山水曲径古道与行脚曲径插值；移除屋顶悬浮红圆球与符号叠压；`computeMapLabelLayout` 在 `1280×720` 与 `860×720` 下保证 15 节点题签两两零碰撞且紧贴所属据点。
- [x] `AC-136-05`: `frameCorridorFocus` 消除空置边角与底栏遮城，实机强制刷新核验 `1280×720` 与 `860×720` 下 `鄂州`/`江陵` 零被 `#stage-dock` 遮挡裁切、`#world-node-float` 就近安全停靠且零报错零破图。
