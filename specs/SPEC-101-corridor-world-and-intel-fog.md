# SPEC-101: 时空底座、15 节点风土拓扑、按天行脚与《朝廷邸报》迷雾引擎

- **Spec ID**: `SPEC-101`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `none`
- **Code Targets**: `src/data/corridor_15_nodes.js`, `src/engine/world_clock_and_travel.js`, `src/engine/intel_fog_and_dibao.js`, `scripts/tests/spec_101.test.mjs`

## 1. 范围与目标（Scope）

构建《岳飞传：千里江山》v1.0「两京一江汉」黄金垂直切片的底层时空、地理与情报引擎：
- **包含**：15 个异质正式据点（锚定 `2400×2000` 走廊专幅《千里江山》青绿绢本舆图坐标系，分离地图 2–3 字无括号纯净专名与详笺行政建制副题）、五大地域风土建筑槽 Schema（含单聚落封顶 6 栋铁律）、战火兴衰三态演替（焦土废墟 ↔ 军管屯垦 ↔ 太平繁华）、5 类路途荒野单栋微建筑、年月日 + 无宵禁四时辰（朝·昼·暮·夜）时钟、肉身按天行脚（体力/贯文同尺盘缠/天气封路）与《朝廷邸报》滞后阶位情报迷雾引擎。
- **不包含**：城内具体 NPC 交互与公案逻辑（归 `SPEC-103`）、人物属性与公私账本（归 `SPEC-102`）、大地图 Canvas 渲染（归 `SPEC-106` / `SPEC-139`）。

## 2. 接口与数据契约（契约）

### 2.1 `src/data/corridor_15_nodes.js`
- `MAP_DIMENSIONS = { width: 2400, height: 2000 }`
- `PHASES_OF_DAY = ['dawn', 'day', 'dusk', 'night']`（对应「朝·昼·暮·夜」）
- `PROSPERITY_STATES = ['scorched', 'military_colony', 'prosperous']`（对应「焦土废墟 / 军管屯垦 / 太平繁华」）
- `REGIONAL_CULTURE_TEMPLATES`：覆盖 `jiangnan_wealth`、`southeast_maritime`、`chuan_shan_tea_horse`、`central_plains_jin`、`northern_jurchen`、`western_xia_silk` 及三类特化据点（`border_market`、`stronghold_bandit`、`strategic_pass`）的独占建筑槽模版。
- `CORRIDOR_15_NODES`（15 个正式据点，锚定 `2400×2000` 走廊专幅青绿绢本舆图坐标；地图题签统一采用 2–3 字无括号历史专名 `mapName` / `mapNameByScenario`，行政建制入 `adminTitle` / `adminTitleByScenario` 详笺副题）：
  1. `linan` · 题签 `杭州`（1126）/ `临安`（1134）· 副题 `两浙西路余杭` / `行在临安府` · `capital` · 6 栋（江南富庶带）
  2. `kaifeng` · 题签 `汴京` · 副题 `东京开封府` · `capital` · 6 栋（1126 危城戒严 → 1134 金伪军管）
  3. `xiangzhou` · 题签 `相州` · 副题 `河北西路汤阴` · `prefecture` · 4 栋（中原河朔）
  4. `taihang_camp` · 题签 `太行寨` · 副题 `八百里太行忠义社` · `stronghold_bandit` · 3 栋
  5. `fengling_ferry` · 题签 `风陵渡` · 副题 `河东潼关黄河津要` · `strategic_pass` · 3 栋
  6. `luoyang` · 题签 `洛阳` · 副题 `西京河南府` · `prefecture` · 4 栋（焦土废墟 ↔ 军管屯垦样本）
  7. `yingchang` · 题签 `颍昌` · 副题 `京西北路朱仙重镇` · `prefecture` · 4 栋
  8. `xiangyang` · 题签 `襄阳` · 副题 `京西南路汉水帅镇` · `prefecture` · 5 栋（焦土→军屯→繁华全演替样本）
  9. `dengzhou_market` · 题签 `邓州` · 副题 `南阳商津`（1126）/ `邓州互市榷场`（1134）· `border_market` · 4 栋
  10. `ezhou` · 题签 `鄂州` · 副题 `荆湖北路武昌军寨` · `prefecture` · 5 栋（岳家军帅司大营）
  11. `jiangling` · 题签 `江陵` · 副题 `荆南荆州大都督府` · `prefecture` · 4 栋
  12. `yuezhou_water` · 题签 `岳州` · 副题 `八百里洞庭水寨` · `stronghold_bandit` · 3 栋
  13. `xuyi_market` · 题签 `盱眙津`（1126）/ `盱眙`（1134）· 副题 `淮南泗州淮津` / `淮河官办榷场` · `border_market` · 5 栋（含夜间芦苇荡走私黑渡）
  14. `chuzhou` · 题签 `楚州` · 副题 `淮南东路山阳重镇` · `prefecture` · 4 栋（淮东军屯前线）
  15. `huangtiandang` · 题签 `京口`（1126）/ `黄天荡`（1134）· 副题 `镇江大江水津` · `strategic_pass` · 3 栋（大江水津雄关）
- `CORRIDOR_EDGES`：无向加权水陆路网（`{ from, to, days, terrain: 'plain'|'river'|'mountain'|'marsh', weatherRisk, curveOffset }`），保证 15 节点全局单连通且水陆动线贴合山势河道。
- `WILDERNESS_MICRO_SITES`（5 类单栋微建筑）：`snowy_posthouse`（风雪野驿）、`ruined_temple`（荒山古刹）、`yellow_river_tavern`（黄河野渡酒旗）、`village_school`（乡间村塾）、`crossroad_inn`（十字坡黑店）。
- `resolveNodeBuildings(nodeId, prosperityState, phaseOfDay)`：返回当前状态下真实可用建筑数组（严格 `<= 6` 栋）。

### 2.2 `src/engine/world_clock_and_travel.js`
- `createWorldState(scenarioId)`：初始化 `1126` 或 `1134` 年月日、四时辰、季节（`spring/summer/autumn/winter`）、天气、15 节点初始归属与三态快照、主角物理所在位置 `playerLocation`。
- `advancePhase(worldState, steps = 1)`：按 `朝 → 昼 → 暮 → 夜 → 次日朝` 推进时钟，跨月自动触发邸报周期与季节潮汐钩子。
- `planShortestRoute(fromNodeId, toNodeId, worldState)`：返回最短行脚天数、路径节点与预估体力/盘缠开销。
- `stepTravelOneDay(worldState, travelState, rng)`：逐日推进肉身行脚（扣除体力与盘缠；检测天黑宿营、暴雪/大雨封路或奇遇追踪三条件之一时，**仅暂停当前行脚**并产出 `microSiteEncounter` 供上层路途实景剧场与声明式纪传引擎消费，交互完毕后须自暂停进度点按剩余段日程继续推进，严禁跳过余程直接瞬移至终点城池）。
- `transitionNodeProsperity(worldState, nodeId, nextState, reason)`：切换聚落兴衰三态并刷新实时建筑槽。

### 2.3 `src/engine/intel_fog_and_dibao.js`
- `createIntelState(worldState, playerFaction)`：友方与抗金同盟辖区初始 `visibility = 'clear'`，敌境与深宫默认为 `'fog'`（关闭上帝视角）。
- `getNodeIntelView(worldState, intelState, nodeId, context)`：对 `'fog'` 节点返回脱敏迷雾视图（隐藏实时兵力、主将与密谋，仅显示滞后风闻或未知），并按个体社会阶位控制友军确切兵额阅览权限，严禁泄漏真实敌情对象引用。
- `publishMonthlyDibao(worldState, intelState)`：每月生成滞后 15–30 天的公开《朝廷邸报》条目，写入 `intelState.dibaoArchive`。
- `revealIntel(intelState, targetId, source, ttlDays, payload)`：由斥候、歌馆花酒套话、关津盘查或自家酒楼暗桩调用，限时照亮敌军虚实或深宫弹劾密折。
- `applySeasonalTide(worldState)`：按秋高金骑叩关/春汛水师控江等季节潮汐，结合历史国力与玩家蝴蝶效应扰动推进宏观边防态势。

## 3. 硬性不变量（不变量）

1. **单聚落建筑封顶 6 栋铁律**：任意节点在任意兴衰三态、任意时辰下，`resolveNodeBuildings(...)` 返回数量必须严格满足 `3 <= count <= 6`（小关寨 3 栋、州镇 4–5 栋、帝都封顶 6 栋）。
2. **肉身位置铁律**：引擎级校验禁止任何跨节点远程内政调用；只有 `worldState.playerLocation.nodeId === targetNodeId` 且非行脚途中时才允许执行当地设施交互。
3. **迷雾隔离铁律**：在未获得斥候/暗桩/花酒情报前，`getNodeIntelView` 对敌境节点严禁返回真实 `exactTroops` 或 `secretPlots`。
4. **坐标精准锚定与纯净专名铁律**：全部 15 节点 `(x, y)` 必须落在 `[0, 2400] × [0, 2000]` 范围内并通过 `CORRIDOR_EDGES` 构成强连通图；全部大地图题签专名严格为 2–3 字无括号历史地名。
5. **行脚奇遇绝不瞬移跳程铁律**：多日长途行脚在途中任意一日触发荒野微建筑奇遇后，歇整完结必须继续消耗剩余日程、气力与盘缠直至真实走完 `route` 终点；严禁将“触发一次奇遇”等同于“抵达目标城池”，确保预览日程/气力/盘缠与实际行脚开销一致。

## 4. 异常与边界场景（边界）

- **体力/盘缠耗尽**：行脚途中体力归零或盘缠不足时，不得强行瞬移到达，必须强制触发就地野宿/荒野微建筑事件（如荒山古刹借宿或十字坡黑店险境）。
- **焦土废墟态切换**：当聚落转入 `scorched` 态，原歌馆、钱庄、茶坊自动关停不可进，强制替换为 `残破营垒 / 流民粥棚 / 伤兵义庄`（共 3 栋）。
- **非法节点/状态入参**：未知 `nodeId` 或非法三态值必须抛出明确错误，不得静默回退为默认城市。

## 5. 可执行验收标准（验收）

- [x] `AC-101-01`: 15 节点黄金走廊坐标均落在 `2400×2000` 边界内、全图单连通，且全部节点在三态四时辰下建筑数严格满足 `3 <= count <= 6`（帝都封顶 6 栋，焦土态仅存灾后 3 栋）。
- [x] `AC-101-02`: 肉身按天行脚真实推进年月日与四时辰并扣除体力/盘缠；遇天黑宿营、暴雪大雨封路或奇遇追踪三条件之一时确定性触发 5 类荒野微建筑之一，且歇整结束后继续走完剩余日程与路费（严禁第 1 日遇奇遇直接瞬移终点）。
- [x] `AC-101-03`: 情报迷雾严格遮蔽未侦察敌境真实兵力与深宫弹劾暗箭，跨月自动生成滞后《朝廷邸报》；经斥候/花酒套话/暗桩调用 `revealIntel` 后方可在有效期内读出真实军情，过期自动重新笼罩迷雾。
- [x] `AC-101-04`: 聚落兴衰三态演替（如襄阳 `scorched → military_colony → prosperous`）与季节潮汐真实改变可用建筑槽及边防态势，且严禁跨城远程操作非当前所在聚落。
