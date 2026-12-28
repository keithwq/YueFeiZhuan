# 《岳飞传：千里江山》全局视觉圣经与宋画资产管线规范

- **Document Role**: 全局美术宪法与资产生产单一事实来源（Art SSOT）
- **Status**: `Active Blueprint`
- **Owner / Updated**: `2026-12-28`
- **Primary Generator**: 北宋院体宋画母卡管线（`https://flow.google.com` Imagen / Nano Banana + `Ingredients` 一致性锁 + Veo 3.1 首尾同帧活画 / 原生透明图层烘焙）
- **Related ADR**: [ADR-002](./adr/ADR-002-clean-slate-2026-song-taikou-overhaul.md) · [ADR-006](./adr/ADR-006-ru-celadon-song-silk-aesthetics.md)

---

## 1. 全局视觉宪法（Visual Bible）

### 1.1 唯一画风锚点：**「宋画厚涂 · 活绢江山（Neo-Song Ink-Impasto × Living Scroll）」**

全游所有视觉域严格统一于同一位“北宋画院总画师”之手：

- **走廊山河舆图与战场（L0）**：王希孟《千里江山图》矿物青绿金碧（石青、石绿、赭石、泥金水纹）× 披麻斧劈皴法 × 仿古熟绢经纬肌理，100% 画幅聚焦「两京一江汉—淮海江南」历史走廊，中低饱和度温润护眼退后；
- **大地图水陆路网与城塞旌旗（L1 & L2）**：陆路为随山谷关隘蜿蜒的赭石双辙古驿道，水路为石青淡墨水波航道；据点为北宋院体手绘 2.5D 微缩城阙、瓮城、栈道雄关、水津楼船港、山泊忠义寨与互市牙行，配插立城侧的手绘宋金五方牙旗与仿古熟绢八角折角题签；
- **人物与名将（L3）**：《中兴四将图》× 光荣历史厚涂写实骨相 × 墨线收边，严守宋金礼制甲胄与人物年龄跨度（如岳飞「少年布衣 ➔ 23 岁无须轻甲青年小校 ➔ 绍兴蓄须山文甲统帅」）；女将与才女重宋画端庄英爽风骨；
- **城坊全景、室内舞台与交锋笔触（L3）**：《清明上河图》2.5D 实体建筑城坊全景、全幅宋画室内立绘舞台、竖版 `2:3` 水墨秘技札实卡与枯笔飞白/泼墨透明交锋贴图，配合 **「90% 静止工笔 + 10% 极克制微动态活画（Living Scroll）」**；
- **UI 皮肤（L4）**：**「汝窑素绢 · 雅宋画卷」**——仿古熟绢暖宣承载面（叠合经纬绢纹）× 汝窑天青釉点染 × 松烟墨字 × 1px 淡赭墨宋裱细双线 × 朱砂篆印点睛 × 水平羽化素笺宣纸横签，平日全游明润通透，仅子夜戏与 1v1 压箱奥义切镜片刻沉墨压场。

### 1.2 玩家审美红线（明确禁用项）

- 🚫 全域东亚微缩塑料高程图 6% 局部放大导致的马赛克糊图，或程序低多边形几何积木假冒古建精灵；
- 🚫 Web 后台提醒条式的「黑底 + 左侧红竖条 + 亮黄线框」地图铭牌、`ctx.setLineDash` 几何均分流程图虚线、屋顶贴方块字或圆形 `✕` 网页关闭按钮；
- 🚫 Canvas 程序几何矢量圆环、十字线与粗管线假冒武学刀光枪影；
- 🚫 网红锥子脸、韩系白幼瘦、过度磨皮美颜、二次元赛璐璐大眼、油腻仙侠塑料反光铠甲；
- 🚫 活画视频中人脸五官抽搐、大幅度转身或口型乱动；
- 🚫 大面积压抑黑褐底框（`#120e0a` / `#1d1612`）与浓重四角黑暗角遮罩，以及纯白 `#FFFFFF` SaaS 键值对表单卡片、网页 `<select>` 下拉框与无材质高饱和胶囊贴纸。

### 1.3 五层明度/饱和度铁律与统一 Design Tokens

| 层级 | 画面职责 | 饱和度 / 明度控制 | 主色 Tokens |
| :--- | :--- | :--- | :--- |
| **L0** | 走廊专幅《千里江山》青绿绢本舆图 / 战场底图 | 中低饱和 · 温润退后 | 石青 `#2e5e6e` / 石绿 `#3e8a6b` / 赭石 `#b88c52` / 古绢 `#e9dfcc` |
| **L1** | 山水古驿道、江淮水脉航道与战云水墨迷雾 | 自然毛笔浓淡飞白 · 贴合山河 | 驿道赭墨 `#6f5334` / 水脉石青 `#346273` / 战云淡墨 `#2c3234` |
| **L2** | 手绘立体城阙 / 关津 / 山寨 / 牙旗与熟绢题签 | 院体墨线勾勒 + 矿物设色 + 暖宣题签 | 暖宣熟绢 `#f3ece0` / 淡赭金线 `#9d7b4b` / 松烟墨字 `#2a231c` / 宋朱旗 `#a63226` / 金皂旗 `#27547d` |
| **L3** | 核心名将 / 年龄差分立绘 / 城坊全景 / 飞白特效 | 全游最高精细度与手绘笔触质感 | 绢本暖底 `#e9dcc0` + 考据服饰原色 + 枯笔飞白墨韵 |
| **L4** | 顶栏题跋 / 经折书匣 / 对话手卷 / 素笺抉择条 | 清雅明润素绢器物托举信息，子夜与切镜片刻沉墨 | 熟绢 `#f3ece0` / 汝窑天青 `#4d706a` / 松烟墨 `#2a231c` / 淡赭墨线 `rgba(92,72,48,0.28)` / 朱砂印 `#a63226` |

### 1.4 立绘 4 处统一裁切安全区（一图四用）

所有 S 级与 A 级立绘统一按 **3:4 竖版（`768×1024` 或 `896×1152`）** 构图，严格遵守同一套人物占比：
- **头顶留白**：顶部 `8%–12%`（不可裁切兜鍪冠缨）；
- **眼眉焦区（特写安全区）**：位于画面纵向 `22%–36%` 水平中心带，双眼清晰平视或微侧 `15°`；
- **头像微像（1:1 安全区）**：纵向 `8%–56%` 居中正方形，保证头肩完整；
- **全屏剧场 & 单挑对决**：完整呈现 `0%–92%` 胸甲、披风与兵器特征，边缘融入舞台柔光暗影而不套生硬证件照金框。

---

## 2. 美术资产域目录树与硬性契约

```text
assets/
├── _raw_flow/                                # 原始母图暂存（不进入运行态加载）
├── map/
│   ├── qianli_jiangshan_corridor_hd.jpg      # 2400×2000「两京一江汉—淮海江南」走廊专幅《千里江山》青绿绢本舆图
│   ├── song_corridor_sprites_hd.png/.json    # 北宋院体手绘 32-bit 透明等距城阙/关津/山寨/郊野/五方牙旗/轻骑图集
│   ├── san11_tactical_sprites_hd.png/.json   # 12×8 六角快战棋 43 切片兵种与冰火机关精灵图集
│   └── tac_bg_*_hd.jpg (×4)                  # 12×8 六角快战棋 4 幅山水战场底图
├── city/
│   ├── bg_song_city_panorama.jpg             # 北宋 2.5D 斜俯视城坊鸟瞰全景底图
│   └── bldg_*.png (×6)                       # 6 栋独立透明北宋实体建筑（治所/校场/坊市/营田/楼阁/草堂）
├── prologue/                                 # 序章实景画卷及少年/23岁青年小校年龄阶段专属立绘
├── portraits/
│   ├── heroes/                               # S 级核心具名人物宋画 WebP 立绘（hero_<id>.webp）
│   └── archetypes/                           # A 级 11 席男女职业身份母版 WebP（arch_<role>.webp）
├── events/                                   # 历史剧横卷静帧（evt_<id>.webp）+ Veo 静音循环活画（_loop.webm）
├── scenes/                                   # 城内风俗与室内实景横卷（scene_<id>.webp）
├── cards/                                    # 2:3 竖版宋刻武谱水墨秘技札牌画
├── vfx/                                      # 北宋枯笔飞白/泼墨交锋贴图（vfx_brush_*.png）
├── ui/                                       # 仿古熟绢、素笺宣纸与木纹无缝平铺材质
└── art_manifest.json                         # 清单索引（注：并行轨道锁定期严禁跨轨写冲突）
```

### 性能与体积预算

- **走廊专幅《千里江山》舆图（`2400×2000`）**：高清石青石绿皴法绢本，单张 `< 1.8 MB`；
- **S / A 级静态立绘（WebP）**：单张 `< 180 KB`；
- **历史剧横卷 / 城坊风俗场景（16:9 WebP）**：单张 `< 350 KB`；
- **Veo 3.1 静音无缝循环活画（WebM VP9，3–4s，720p 无音轨）**：单段 `< 600 KB`；
- **零外部依赖原则**：运行态严禁引入任何 npm 依赖或外链图床，全部资产本地相对路径 `./assets/...` 直读。

---

## 3. 零依赖四级优雅回退契约（`AssetResolver`）

纯 ESM `AssetResolver` 严格按以下优先级渲染，确保 **100% 零破图**：

1. **Level 1 · 活画视频（Living Video）**：`assets/events/evt_<id>_loop.webm`（静音 `autoplay loop muted playsinline`，若系统开启 `prefers-reduced-motion` 自动降级至 Level 2）；
2. **Level 2 · 专属高清静帧（年龄阶段立绘 / 具名 Hero / Event / Scene）**：按年代与阶位优先匹配年龄专属立绘或 `assets/portraits/heroes/<heroId>.webp`；
3. **Level 3 · A 级职业母版（Archetype WebP）**：`assets/portraits/archetypes/arch_<role>.webp`（严格区分男女与文武商侠职介）；
4. **Level 4 · 高雅熟绢题跋篆印兜底**：渲染「仿古熟绢底纹 + 宋刻楷书题跋 + 朱砂篆印」，永久禁用廉价几何小人 `<svg>`。

---

## 4. 母卡一致性生产协议与 Prompt 规范

> **全局通用负向词缀**：  
> `No anime style, no cel shading, no low-poly geometric blocks, no satellite relief map, no modern digital gloss, no plastic skin, no influencer face, no neon glow, no fantasy spiky armor, no watermark, no text, no modern UI frame.`

1. **`ANCHOR_A_SILK_LANDSCAPE`（千里江山古绢青绿山水舆图母卡）**
   ```text
   Authentic Northern Song Dynasty blue-green landscape scroll map inspired by Wang Ximeng's A Thousand Li of Rivers and Mountains, painted with natural mineral azurite blue, malachite green, ochre earth, pine ink brushwork, and subtle gold-mud water ripples on aged warm woven silk (#efe4c8). Elevated bird's-eye cartographic scroll perspective covering the Taihang mountains, Yellow River bends, Central Plains, Huai River marshes, Han-Yangtze river confluence, Dongting lake, and Jiangnan waterways. Crisp axe-cut and hemp-fiber cunfa mountain textures, drifting silk mist, museum-grade archival lighting. No satellite terrain, no plastic 3D relief, no text, no modern borders.
   ```
2. **`ANCHOR_B_SONG_PORTRAIT`（3:4，宋画厚涂写实人物笔触与布光母卡）**
   ```text
   Masterpiece historical portrait painting style blending Song Dynasty court ink-and-color portraiture (Portraits of the Four Generals of the Restoration) with painterly historical realism. Crisp fine ink contour lines combined with restrained mineral-pigment impasto brushwork on aged warm silk parchment (#e9dcc0). Authentic East Asian facial bone structure, dignified eyes, natural skin texture, soft warm diffused museum lighting. No anime style, no plastic skin, no influencer face, no neon glow, no text.
   ```
3. **`ANCHOR_C_SONG_ARCHITECTURE_SPRITES`（北宋院体手绘 2.5D 微缩城阙关寨与旌旗母卡）**
   ```text
   Hand-painted Northern Song Dynasty isometric miniature architectural landmarks and military standards in the fine line-and-mineral-wash style of Along the River During the Qingming Festival (Zhang Zeduan): rammed-earth and grey-brick Song imperial city gates with double-eave corner towers, fortified river passes, palisade mountain strongholds, riverside trade docks, golden rice paddies, and fluttering Song crimson and Jurchen dark-blue war banners. Clean ink outlines, authentic Song timber brackets, isolated on clean keyable background. No low-poly 3D primitives, no flat vector shapes, no modern gloss, no text.
   ```
