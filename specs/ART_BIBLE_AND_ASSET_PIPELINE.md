# 《岳飞传：千里江山 × 三国志14》全局视觉圣经与 Flow Ultra 20x 美术管线规范

- **Document Role**: 全局美术宪法与资产生产单一事实来源（Art SSOT）
- **Status**: `Active Blueprint`
- **Owner / Updated**: `2026-12-25`
- **Primary Generator**: `https://flow.google.com`（优先消耗用户 Google AI Ultra 20x 免费额度：Imagen / Nano Banana + `Ingredients` 一致性锁 + Veo 3.1 首尾同帧活画）
- **Related ADR**: [ADR-001](./adr/ADR-001-zero-dep-esm-and-contract-lock.md)

---

## 1. 全局视觉宪法（Visual Bible）

### 1.1 唯一画风锚点：**「宋画厚涂 · 活绢江山（Neo-Song Ink-Impasto × Living Scroll）」**

针对 2026 年底《三国志 11 / 14》与《太阁立志传 V》核心玩家的审美共识，全游所有视觉域严格统一于同一位“北宋画院总画师”之手：

- **底图与战场（L0）**：《千里江山图》矿物青绿（石青、石绿、赭石）× 仿古熟绢肌理，中低饱和度护眼退后；
- **人物与名将（L3）**：《中兴四将图》×《三国志 14》厚涂写实骨相 × 墨线收边，严守宋金礼制甲胄（步人甲山文/鱼鳞札甲、展脚幞头、背嵬兜鍪、女真铁浮屠具装与髡发）；女将与才女重宋画端庄英爽风骨；
- **演义与城下町（L3）**：《清明上河图》风俗卷轴视角，配合 **「90% 静止工笔 + 10% 极克制微动态活画（Living Scroll）」**（江雾翻涌、旌旗微动、火船余烬、茶肆炊烟、烛火摇曳，**严禁人脸变形乱动**）；
- **UI 皮肤（L4）**：宋代乌木漆器 × 细错金框 × 仿古宣纸题跋 × 朱砂篆印，彻底替代现代暗黑网页玻璃感。

### 1.2 2026 年底玩家审美红线（明确禁用项）

- 🚫 网红锥子脸、韩系白幼瘦、过度磨皮美颜、二次元赛璐璐大眼；
- 🚫 油腻 AI 仙侠风、廉价塑料反光铠甲、无历史依据的高饱和霓虹发光特效；
- 🚫 活画视频中人脸五官抽搐、大幅度转身或口型乱动；
- 🚫 现代科技感暗蓝玻璃卡片与无材质扁平纯色按钮；
- 🚫 不同资产域画风割裂（如写实照片立绘贴在平面简笔地图上）。

### 1.3 五层明度/饱和度铁律与统一 Design Tokens

| 层级 | 画面职责 | 饱和度 / 明度控制 | 主色 Tokens |
| :--- | :--- | :--- | :--- |
| **L0** | 九州山河底图 / 战场底图 | 中低饱和 · 温润退后 | 石青 `#2a6f7f` / 石绿 `#3e8a6b` / 赭石 `#b88c52` / 古绢 `#efe4c8` |
| **L1** | 势力涂色格与兵站金线 | 半透矿物彩 + 描金 | 宋朱砂 `#b82420` / 金石青 `#226ea8` / 伪齐枯褐 `#6b7236` / 粮道金 `#e5bc66` |
| **L2** | 立体城池 / 地标 / 军阵 / 关塞 | 高对比墨线轮廓 + 地面投影 | 深墨 `#1b2022` / 暖金高亮 `#ffd978` |
| **L3** | 核心名将 / 职业母版 / 演义卷轴 | 全游最高精细度与笔触质感 | 绢本暖底 `#e9dcc0` + 考据服饰原色 |
| **L4** | UI 顶栏 / 边栏 / 按钮 / 印章 | 沉稳漆器框托举信息 | 乌木漆 `#161b1e` / 错金 `#e5bc66` / 宣纸 `#f2e7ce` / 朱印 `#a8201a` |

### 1.4 立绘 4 处统一裁切安全区（一图四用）

所有 S 级与 A 级立绘统一按 **3:4 竖版（建议 `768×1024` 或 `896×1152`，最终压制 WebP）** 构图，严格遵守同一套人物占比：
- **头顶留白**：顶部 `8%–12%`（不可裁切兜鍪冠缨）；
- **眼眉焦区（Cut-in 安全区）**：位于画面纵向 `22%–36%` 水平中心带，双眼清晰平视或微侧 `15°`，供 `tactical_board_16x12.js` 斜切战法特写横条直接截取；
- **头像方框（1:1 安全区）**：纵向 `8%–56%` 居中正方形，保证头肩完整；
- **侧栏半身 & 单挑对决**：完整呈现 `0%–92%` 胸甲、披风与兵器特征（左/右侧微留白便于双将对阵镜像排版）。

---

## 2. 六大美术资产域目录树与硬性红线（兼容 ADR-001）

```text
assets/
├── _raw_flow/                  # Flow 原始下载暂存（不进入运行态/打包，保留原档备溯源）
├── map/                        # 【既有冻结契约区】仅在用户验收批准后按键热替换
│   ├── san11_shanhe_relief_hd.jpg      # 红线：严格 6:5 比例、2400×2000 拓扑零像素偏移
│   ├── san11_iso_sprites_hd.png/.json  # 红线：保持 14 个切片 key 不变
│   ├── san11_tactical_sprites_hd.png/.json # 红线：保持 43 个切片 key 不变
│   └── tac_bg_*_hd.jpg (×4)            # 红线：保持第 6 行关隘/江河/冰面居中横向贯穿
├── portraits/
│   ├── heroes/                 # S 级 14 核心名将（hero_<id>.webp，对应 personages_combat.js）
│   └── archetypes/             # A 级 10 大太阁职业母版（arch_<role>.webp，对应 10 个 role）
├── events/                     # 历史剧横卷静帧（evt_<id>.webp）+ Veo 活画（evt_<id>_loop.webm/.mp4）
├── scenes/                     # 未来太阁城下町 8 大场景（scene_<id>.webp + 可选 _loop.webm）
├── cards/                      # 5 系秘技札统一卡框与画芯（card_<category>.webp）
├── ui/                         # 宋风乌木漆器边框、熟绢平铺底纹、朱砂篆印材质
└── art_manifest.json           # 全局资产清单（路径、尺寸、字节数、来源、状态、哈希）
```

### 性能与体积预算

- **S / A 级静态立绘（WebP）**：单张严格 `< 180 KB`；
- **历史剧横卷 / 城下町场景（16:9，如 `1280×720` WebP）**：单张严格 `< 350 KB`；
- **Veo 3.1 静音无缝循环活画（WebM VP9 或 MP4 H.264，3–4s，720p 无音轨）**：单段严格 `< 600 KB`；
- **零外部依赖原则**：运行态严禁引入任何 npm 依赖或外链图床，全部资产本地相对路径 `./assets/...` 直读。

---

## 3. 零依赖四级优雅回退契约（供后续 Director 接入 `AssetResolver`）

美术资产入库后，由 Director 在独立代码 Spec（如 `SPEC-008`）中实现纯 ESM `AssetResolver`，严格按以下优先级渲染，确保 **100% 零破图**：

1. **Level 1 · 活画视频（Living Video）**：`assets/events/evt_<id>_loop.webm`（静音 `autoplay loop muted playsinline`，若系统开启 `prefers-reduced-motion` 自动跳过至 Level 2）；
2. **Level 2 · 专属高清静帧（Hero / Event WebP）**：`assets/portraits/heroes/<heroId>.webp` 或 `assets/events/evt_<id>.webp`；
3. **Level 3 · A 级职业母版（Archetype WebP）**：`assets/portraits/archetypes/arch_<role>.webp`（覆盖全部 2,049 史实人物，叠加阵营色印/姓名篆章）；
4. **Level 4 · 既有程序化宋画 SVG 兜底**：`src/ui/song_portrait_and_relic_svg.js`（保证无头测试与缺图环境永久可用）。

---

## 4. `flow.google.com`（Ultra 20x）自动化生产协议与 Prompt 词典

### 4.1 浏览器代跑与人工授权规则

1. **优先消耗 `flow.google.com` Ultra 20x 免费额度**：新开美术执行会话应调用内置浏览器子代理访问 `https://flow.google.com`。
2. **合规暂停规则**：如遇未登录 Google 账号、浏览器域名访问确认提示或任何 CAPTCHA / 人机验证，**必须立即暂停并请用户本人在可见浏览器面板中完成登录或点击确认**，严禁尝试绕过登录、反爬或验证 gate。
3. **一致锁铁律（`Ingredients`）**：必须先完成 **Stage 1 三张画风母卡**并上传/保存至 Flow 的 **Ingredients** 素材库；后续 Stage 2 与 Stage 3 生成任何静帧时，均须挂载对应画风母卡，严禁裸 Prompt 盲抽。
4. **先验调再量产**：Stage 1（3 母卡）与 Stage 2（5 件风格标杆）全部落盘后，**必须暂停请用户肉眼验收画风是否统一对味**；获批后再推进 Stage 3 批量生产。

### 4.2 Stage 1：3 张画风母卡 Prompt（锁入 Flow `Ingredients`）

> **全局通用负向词缀（每条 Prompt 末尾统一追加）**：  
> `No anime style, no cel shading, no modern digital gloss, no plastic skin, no influencer face, no neon glow, no fantasy spiky armor, no watermark, no text, no modern UI frame.`

1. **`ANCHOR_A_SILK_LANDSCAPE`（16:9，千里江山古绢青绿山水材质卡）**
   ```text
   Historical Northern Song Dynasty blue-green landscape painting style inspired by Wang Ximeng's A Thousand Li of Rivers and Mountains, painted with natural mineral azurite blue, malachite green, ochre earth, and subtle antique ink washes on aged warm woven silk scroll texture (#efe4c8). Muted atmospheric perspective, delicate mist drifting through layered mountain ridges and winding river valleys, refined fine brush outlines, calm museum-grade archival lighting. Designed as a master style anchor reference for a historical strategy game map. No anime style, no cel shading, no modern digital gloss, no neon glow, no watermark, no text.
   ```
2. **`ANCHOR_B_SONG_PORTRAIT`（3:4，宋画厚涂写实人物笔触与布光卡）**
   ```text
   Masterpiece historical portrait painting style blending Song Dynasty court ink-and-color portraiture (Portraits of the Four Generals of the Restoration) with Koei Tecmo Romance of the Three Kingdoms XIV painterly realism. Crisp fine ink contour lines combined with restrained mineral-pigment impasto brushwork on aged warm silk parchment (#e9dcc0). Authentic weathered East Asian facial bone structure, dignified eyes, natural skin texture, soft warm diffused museum lighting from upper left. Style anchor reference sheet showing clean head-and-shoulders framing with generous top margin. No anime style, no cel shading, no plastic skin, no influencer face, no neon glow, no watermark, no text.
   ```
3. **`ANCHOR_C_ARMOR_COSTUME`（16:9，宋金甲胄与器物考据卡）**
   ```text
   Historical museum illustration plate of 12th-century Song Dynasty and Jurchen Jin Dynasty military armor and attire painted in authentic Song ink-and-mineral-pigment style on warm aged silk (#efe4c8). Left side: Song mountain-pattern iron lamellar armor (burenjia), crimson silk sash, bronze helmet trim. Right side: Jurchen Jin heavy lamellar cavalry armor (tiefutu) in slate steel-blue, fur collar trim, leather lamellar skirt. Grounded realistic craftsmanship, weathered iron and textile texture, accurate Song-era proportions. No anime style, no fantasy spiky armor, no neon glow, no modern gloss, no watermark, no text.
   ```

### 4.3 Stage 2：Wave 1 风格标杆切片（5 件同屏验调，完成后暂停等用户拍板）

> **注意**：以下静帧均须在 Flow 中挂载 `ANCHOR_B_SONG_PORTRAIT` + `ANCHOR_C_ARMOR_COSTUME`（事件图挂载 `ANCHOR_A_SILK_LANDSCAPE` + `ANCHOR_C_ARMOR_COSTUME`）作为 `Ingredients`。

1. **`assets/portraits/heroes/hero_yue_fei.webp`（3:4 · 岳飞）**
   ```text
   Half-body historical portrait of Yue Fei (Song Dynasty general, age 36), calm resolute weathered face, sharp dignified eyebrows, neat mustache and short beard, wearing authentic Song mountain-pattern dark iron lamellar armor over crimson silk robe, bronze shoulder guards, iron-trimmed Song helmet with modest crimson plume. Head and shoulders framed cleanly with 10% top margin, eyes centered at upper third for cut-in cropping. Warm aged silk parchment background (#e9dcc0) with faint ink cloud wash. Song court ink-impasto realism matching Ingredients. No anime style, no plastic skin, no influencer face, no neon glow, no fantasy spiky armor, no watermark, no text.
   ```
2. **`assets/portraits/heroes/hero_liang_hongyu.webp`（3:4 · 梁红玉）**
   ```text
   Half-body historical portrait of Liang Hongyu (Song Dynasty female commander, age 30), dignified heroic expression, authentic Song dynasty natural eyebrows and tied-up hair with understated bronze hairpin, wearing practical Song red-lacquered lamellar cuirass over slate-teal silk tunic, dark crimson cloak, holding carved wooden war-drum mallets across chest. Clean 10% top margin, eyes at upper third. Warm aged silk background (#e9dcc0) with faint ink wash. Song ink-impasto historical realism matching Ingredients. No anime style, no cute idol face, no makeup glam, no plastic skin, no fantasy armor, no watermark, no text.
   ```
3. **`assets/portraits/heroes/hero_wanyan_zongbi.webp`（3:4 · 完颜宗弼 / 兀术）**
   ```text
   Half-body historical portrait of Wanyan Zongbi (Jurchen Jin prince and supreme general, age 38), stern commanding northern features, thick dark brows, trimmed beard, wearing authentic Jurchen Jin heavy dark steel-blue iron lamellar armor (tiefutu) with wolf-fur collar trim and bronze-studded pauldrons, northern winter iron helm with braided side-locks beneath. Clean 10% top margin, eyes at upper third. Cool muted slate-silk background with subtle ink mist. Song-Jin ink-impasto historical realism matching Ingredients. No anime style, no fantasy horns, no neon glow, no plastic skin, no watermark, no text.
   ```
4. **`assets/portraits/archetypes/arch_medical_saint.webp`（3:4 · A 级职业母版：宋代医圣）**
   ```text
   Half-body historical portrait of a serene 12th-century Song Dynasty master physician scholar (age 55), gentle wise eyes, silver-streaked beard, wearing muted celadon-green Song cross-collar linen robe and soft black scholar cap (dongpojin), holding a small antique bronze herbal mortar or bamboo medical scroll. Clean 10% top margin, eyes at upper third. Warm aged silk parchment background (#e9dcc0). Song ink-impasto historical realism matching Ingredients. No anime style, no glowing magic aura, no plastic skin, no watermark, no text.
   ```
5. **`assets/events/evt_huangtiandang.webp`（16:9 · 黄天荡阻击横卷静帧）**
   ```text
   Cinematic 16:9 wide historical painting of the Battle of Huangtiandang (1130) on the misty Yangtze River, inspired by Song blue-green mineral landscapes on aged silk. Song paddle-wheel warships with crimson banners and elevated drum towers block the fog-shrouded river channel against dark blue Jurchen Jin river rafts in the distance. Subtle burning fire-arrow trails and warm lantern reflections over jade-green water waves. Dramatic yet refined museum-grade historical scroll composition, left third calmer for UI caption balance. Matching Ingredients. No anime style, no modern CGI gloss, no neon glow, no watermark, no text.
   ```
6. **`assets/events/evt_huangtiandang_loop.webm`（Veo 3.1 首尾同帧 3–4s 活画循环）**
   - **关键设置**：在 Flow Veo 3.1 中将 **`evt_huangtiandang` 同时设为 Start Frame 与 End Frame**，时长 `3–4s`，导出后去音轨压制为 `< 600 KB` WebM/MP4。
   ```text
   Extremely subtle seamless living scroll loop animation of the Song blue-green river battle painting. Only gentle drifting river mist, faint water ripples, softly fluttering crimson silk banners, and tiny warm embers slowly rising across the fog. All boats, architecture, and distant silhouettes remain completely locked and stable. Calm atmospheric motion, zero camera shake, zero zoom, zero warping.
   ```

### 4.4 Stage 3：Wave 2 & Wave 3 全量资产命名检查表

#### S 级 14 核心名将（`assets/portraits/heroes/<id>.webp`，严格对齐 `personages_combat.js`）
- [ ] `hero_yue_fei.webp`（岳飞 · Wave 1）
- [ ] `hero_liang_hongyu.webp`（梁红玉 · Wave 1）
- [ ] `hero_wanyan_zongbi.webp`（完颜宗弼 · Wave 1）
- [ ] `hero_yue_yun.webp`（岳云）
- [ ] `hero_han_shizhong.webp`（韩世忠）
- [ ] `hero_wu_jie.webp`（吴玠）
- [ ] `hero_wu_lin.webp`（吴璘）
- [ ] `hero_yang_zaixing.webp`（杨再兴）
- [ ] `hero_gao_chong.webp`（高宠）
- [ ] `hero_zong_ze.webp`（宗泽）
- [ ] `hero_zhang_xian.webp`（张宪）
- [ ] `hero_li_qingzhao.webp`（李清照）
- [ ] `hero_wanyan_loushi.webp`（完颜娄室）
- [ ] `hero_liu_yu.webp`（刘豫）

#### A 级 10 大太阁职业母版（`assets/portraits/archetypes/arch_<role>.webp`，严格对齐 `seed_officers_2030.js`）
- [ ] `arch_medical_saint.webp`（医圣 · Wave 1）
- [ ] `arch_frontier_marshal.webp`（边帅/武将）
- [ ] `arch_martial_grandmaster.webp`（武林宗师）
- [ ] `arch_civil_minister.webp`（文臣）
- [ ] `arch_literary_master.webp`（文豪/儒士）
- [ ] `arch_sovereign.webp`（君主）
- [ ] `arch_inquisitor_spymaster.webp`（密探/台谏）
- [ ] `arch_merchant_tycoon.webp`（商贾/盐铁巨贾）
- [ ] `arch_greenwood_overlord.webp`（绿林/水寨头领）
- [ ] `arch_master_artisan.webp`（巨匠/工匠）

#### 历史剧横卷与 Veo 3.1 活画（`assets/events/`，对齐 `historical_events.js`）
- [ ] `evt_huangtiandang.webp` + `evt_huangtiandang_loop.webm`（黄天荡阻击 · Wave 1）
- [ ] `evt_xianrenguan.webp` + `evt_xianrenguan_loop.webm`（仙人关大捷）
- [ ] `evt_shaoxing_north.webp` + `evt_shaoxing_north_loop.webm`（绍兴北伐）
- [ ] `evt_twelve_gold_plaques.webp` + `evt_twelve_gold_plaques_loop.webm`（十二道金牌 · 奉诏班师）
- [ ] `evt_if_huanglong.webp` + `evt_if_huanglong_loop.webm`（逆天改命 IF · 拒金牌直捣黄龙）

#### 未来太阁城下町 8 大场景（`assets/scenes/`，供后续 `SPEC-007` 使用）
- [ ] `scene_council_hall.webp`（评定间）
- [ ] `scene_parade_ground.webp`（校场）
- [ ] `scene_tea_tavern.webp`（茶室酒肆）
- [ ] `scene_clinic.webp`（医馆）
- [ ] `scene_workshop.webp`（锻冶工坊）
- [ ] `scene_dojo.webp`（武馆道场）
- [ ] `scene_river_dock.webp`（水寨漕港）
- [ ] `scene_market_street.webp`（宋城坊市）

---

## 5. 新美术会话文件所有权边界（零冲突锁）

- **独占写权限**：
  - `assets/_raw_flow/**`
  - `assets/portraits/**`
  - `assets/events/**`
  - `assets/scenes/**`
  - `assets/cards/**`
  - `assets/ui/**`
  - `assets/art_manifest.json`
  - `assets/map/*`（**仅在用户明确批准替换时**，且严格遵守 6:5 拓扑与 14/43 个 JSON 键锁）
- **严禁触碰**：
  - `index.html`、`src/**`、`scripts/**`、`specs/SPEC-*.md`、`specs/README.md`、`specs/WORKSTREAMS_BOARD.md`、`AGENTS.md`。
- **交付与接入机制**：
  - 美术会话每完成一个阶段（Wave 1 验调 / Wave 2 / Wave 3），需更新 `assets/art_manifest.json`（含路径、尺寸、字节大小、来源说明、是否通过预算检查），并输出验收摘要；
  - 资产就绪后，回到 **Director 总控会话** 立项 `SPEC-008`（宋风 UI 皮肤 + `AssetResolver` 四级回退 + 活画事件窗接入），执行全量 `verify_full_suite.mjs` 与 `127.0.0.1:5179` 实机浏览器验收。
