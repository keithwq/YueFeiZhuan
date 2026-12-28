# SPEC-109: Wave 4 补齐 11 位核心人物专属宋画 WebP 立绘与具名优先解析

- **Spec ID**: `SPEC-109`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-28`
- **Depends On**: `SPEC-108`
- **Code Targets**: `assets/art_manifest.json`, `src/ui/asset_resolver.js`, `scripts/tests/spec_109.test.mjs`

## 1. 范围与目标（Scope）

在不改动 `src/engine/**` 与 `src/data/**` 契约的前提下，继续补齐 v1.0 编年史中最核心的 **11 位具名人物专属宋画厚涂 WebP 立绘**（`768×1024`，单张严格 `< 180 KB`，全员锁定 `ANCHOR_B_SONG_PORTRAIT` 与 `singles/` 宋金/契丹礼制服饰母卡），并将具名专属立绘优先级置于原型 `arch_*` 之前（确保 `xu_miaoyun` 等在数据表中曾指向 `arch_medical_saint` 的角色无缝升级至专属立绘）：
- **用户点名核心 5 位**：
  - `hero_zhao_gou.webp`（赵构 · 康王 / 宋高宗）
  - `hero_xin_qiji.webp`（辛弃疾 · 幼安 / 薪火衣钵传人）
  - `hero_niu_gao.webp`（牛皋 · 岳家军左军统制）
  - `hero_xu_miaoyun.webp`（徐妙云 · 军营外伤圣手 / 惠民局女医）
  - `hero_xiao_tabuyan.webp`（萧塔不烟 · 西辽感天皇后 / 摄政女帅，严守契丹左衽与骑射礼服考据）
- **高频主线与女性群像核心 6 位**：
  - `hero_yue_yinping.webp`（岳银瓶 · 岳府军帐女英）
  - `hero_zhou_tong.webp`（周同 · 铁臂神射宗师）
  - `hero_li_gang.webp`（李纲 · 铁血主战宰相）
  - `hero_zhao_ding.webp`（赵鼎 · 中兴贤相）
  - `hero_zhang_jun.webp`（张俊 · 枢密使 / 江东大帅）
  - `hero_yang_yao.webp`（杨幺 · 洞庭水寨大寨主）

## 2. 接口与数据契约（契约）

### 2.1 `src/ui/asset_resolver.js`
- `resolvePortraitAsset(character, manifestIndex)` 具名优先规则：
  1. 若 `character.portraitId` 为具名英雄（非 `arch_*`）且存在于清单，直出该具名英雄 WebP；
  2. 若存在 `hero_${character.id}` 具名 WebP（例如 `hero_xu_miaoyun.webp` 覆盖数据层旧 `arch_medical_saint`），优先直出 `hero_${character.id}`；
  3. 否则若显式 `character.portraitId`（如 `arch_*`）存在于清单，直出该原型 WebP；
  4. 否则按 Level 3 `pickArchetypeIdForCharacter` 解析原型 WebP；
  5. 最终优雅回退至 Level 4 仿古熟绢题跋篆印占位。

## 3. 硬性不变量（不变量）

1. **体积与画风硬门禁**：11 张新增专属立绘全部 `768×1024` WebP、单张严格 `< 180 KB`（`184320` 字节），登记于 `assets/art_manifest.json`，零水印、零文字、零几何小人 SVG。
2. **具名覆盖率跃升**：40 位编年史具名人物中，专属立绘覆盖率由 20/40 跃升至 **31/40（77.5%）**，其中女性群像专属立绘由 5/12 跃升至 **8/12（66.7%）**，全员 40/40 保持 100% 宋画厚涂覆盖且零性别错配。
3. **零改动核心数据与引擎**：`src/data/**` 与 `src/engine/**` 保持零变更。

## 4. 异常与边界场景（边界）

- **既有 `portraitId: 'arch_medical_saint'` 数据字段**：`xu_miaoyun` 在 `src/data/chronicle_characters.js` 中保持只读不变，由 `AssetResolver` 在表现层优先升级至 `hero_xu_miaoyun.webp`，加载失败时自动无闪烁回退熟绢题跋。

## 5. 可执行验收标准（验收）

- [x] `AC-109-01`: 新增 11 张核心人物专属 WebP 立绘全部落地于 `assets/portraits/heroes/`（`768×1024`，单张 `< 180 KB`）并登记于 `assets/art_manifest.json`，清单内总具名英雄立绘 ≥ 32 席。
- [x] `AC-109-02`: `AssetResolver` 优先解析具名 `hero_<id>.webp`，11 位核心人物（含 `xu_miaoyun`、`zhao_gou`、`xin_qiji`、`niu_gao`、`xiao_tabuyan`、`yue_yinping` 等）100% 命中专属 `/heroes/` WebP 而非 `/archetypes/`。
- [x] `AC-109-03`: 本地静态服务 HTTP 实测全部 11 张新增 WebP 均返回 `200 OK` 与 `image/webp` MIME，且 `sdd_cli.mjs lint`、`verify_full_suite.mjs` 与 `http://127.0.0.1:5179` 实机浏览器验收 100% 通过。
