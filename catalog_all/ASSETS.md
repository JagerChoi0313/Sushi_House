# 资料总索引 — 寿司郎七地区采集全资产

> **只交这一个文件就够。** 把它丢给任何 AI，它就能定位全部资料。
>
> | 项 | 值 |
> |---|---|
> | 项目根目录 | `D:\ai\工作区\dsh\小组作业\Sushi_House` |
> | 本文件所有路径 | 均相对于上述根目录 |
> | 文件总数 | 3090 个 / 1049.71 MB / 15 个顶层目录 |
> | 配套机器清单 | `catalog_all/manifest.csv`（3090 行逐文件 path/kind/bytes/rows/md5） |
>
> **AI 的推荐阅读顺序**：① 读「一、按需求找入口」定位目标 → ② 需要精确文件时查 `catalog_all/manifest.csv` → ③ 需要某地区字段含义时看该目录的 `README.md`。
> 如果只能再补一个文件，补 `catalog_all/manifest.csv`（它覆盖全部 3090 个文件的路径与大小，可 grep）。

一份可导航的清单：**3090 个文件 / 1049.71 MB**，分布在 15 个目录。按「我要找什么」组织，不按目录顺序。

机器可读版：`catalog_all/manifest.csv`（354.2 KB，UTF-8 BOM）与 `catalog_all/manifest.json`（857.1 KB）。
每行含 `path / top / region / region_name / kind / bytes / kb / rows / md5`，可直接 grep、可去重、可做体积统计。

```
重新生成：node _scrape/make_manifest.mjs
```

---

## 零、AI 入场须知（先读这段）

**根目录**：`D:\ai\工作区\dsh\小组作业\Sushi_House`，本文件所有路径相对它。

**一句话结构**：七地区原始采集（`catalog/` `catalog_jp/` `catalog_kr/` `catalog_sg/` `catalog_my/` `catalog_id/` `catalog_hk/`）→ 汇总主表（`catalog_all/`）→ 数据库表 `world_dishes`（`database/sushi_house.db`）→ 后端接口 `/api/world/*`（`backend/src/routes.js`）→ 前端页面 `frontend/pages/world/world.vue`。

**三条自检命令**（确认数据没坏）：

```powershell
cd 'D:\ai\工作区\dsh\小组作业\Sushi_House'
node -e "const d=require('./catalog_all/all_dishes7.json');console.log(d.length,'道')"          # 期望 1525
node -e "const m=require('./catalog_all/world_meta.json');console.log(m.total,m.withImage)"      # 期望 1525 965
python -c "import sqlite3;c=sqlite3.connect('database/sushi_house.db');print(c.execute('select count(*) from world_dishes').fetchone())"  # 期望 (1525,)
```

**数据库表 `world_dishes`（16 列）**：`id, region_code, region, idx, name, name_alt, name_zh, category, price, currency, price_display, price_cny, ingredients, forms, flavors, signature, image`。建表与灌数脚本：`catalog_all/world_dishes.sql` + `_scrape/import_world.py`。

**接口**（后端 `node --disable-warning=ExperimentalWarning backend/src/server.js`，端口 13000，无鉴权）：
- `GET /api/world/meta` → 七地区计数 + 每地区分类分布
- `GET /api/world/dishes?region=JP&category=握寿司&search=三文鱼&limit=2000&offset=0`
- `GET /api/world/dishes/:id` → 单品 + `siblings`（同 `signature` 的其他地区，按 `price_cny` 升序）
- `GET /worldimg/<REGION>/<文件名>` → 菜品图静态路由（REGION ∈ TW/JP/KR/HK；SG/MY/ID 无单品图）

**字段陷阱**（换手最容易踩）：`catalog_hk/catalog.sql` 用 snake_case 列名（表 `hk_dishes`），其余站是 camelCase；`catalog_id` 统计必须过滤 `in_current === false`；TW 图片文件名在 `d.fileName` 而不是 `imgPath` 的 basename。

---

## 一、按需求找入口

| 我想要 | 去哪里 |
|---|---|
| 七地区全部 1525 道菜，一张表 | `catalog_all/all_dishes7.json` / `.csv` / `.sql` |
| 直接灌进数据库 | `catalog_all/world_dishes.sql` → 表 `world_dishes`（已导入 `database/sushi_house.db`） |
| 单看某个地区 | `catalog/<地区>/catalog.json`（见第三节对照表） |
| 菜品图片 | 各站 `images/`；统一访问路径 `/worldimg/<CODE>/<文件名>` |
| 菜单原始海报 / A4 图 | `catalog_sg/menu_images/`、`catalog_my/menu_images/`、`catalog_id/menu_images/` |
| 网页原始快照（HTML/JS/PDF） | `_scrape/alt_sources/`（822 文件 / 88.0 MB） |
| 采集脚本 | `_scrape/*.mjs` / `*.py`（151 个） |
| 采集中间产物 | `_scrape/_intermediate/`（menu.html / menu.json / import.json / 报告 JSON） |
| 验收截图 | `_shots/`（42 张 / 15.6 MB） |
| 打包带走 | `_archives/sushiro_global_all7.zip`（247.0 MB，最新最全） |
| 历史归档 | `_archives/`（5 个 ZIP）、`_legacy/export/`（台湾站早期导出 507 文件） |
| 跨地区比价 | `catalog_all/cross_lang.csv`、接口 `GET /api/world/dishes/:id` 的 `siblings` |
| 浏览器里看效果 | `menu_preview.html`（单文件，双击即开） |

---

## 二、体积与文件数总览

| 目录 | 文件 | 体积 | 内容 |
|---|---:|---:|---|
| `_archives/` | 5 | 572.50 MB | 4 个采集 ZIP + 1 个旧项目副本归档 |
| `catalog/` | 511 | 77.61 MB | 台湾 249 道 + 图 249 ×2 份 |
| `catalog_jp/` | 291 | 32.24 MB | 日本 272 道 + 图 272 |
| `catalog_hk/` | 233 | 31.07 MB | 香港 227 道 + 图 227 |
| `catalog_my/` | 9 | 97.23 MB | 马来西亚 152 道 + 2 张 A1 海报 |
| `catalog_kr/` | 222 | 6.19 MB | 韩国 217 道 + 图 217 |
| `catalog_id/` | 12 | 4.27 MB | 印尼 331 道 + 5 张菜单图 |
| `catalog_all/` | 17 | 4.18 MB | 汇总表、跨地区对齐、manifest、本索引 |
| `catalog_sg/` | 9 | 3.44 MB | 新加坡 136 道 + 4 张 A4 图 |
| `uploads/` | 249 | 38.31 MB | 台湾图（与 `catalog/images` 逐字节相同） |
| `_scrape/` | 979 | 88.88 MB | 脚本 151 + 原始快照 822 + 中间产物 6 |
| `_legacy/` | 507 | 77.34 MB | 台湾站早期导出（MD5 全被 `catalog/` 覆盖） |
| `_shots/` | 42 | 15.62 MB | 截图与拼图验收 |
| `database/` | 2 | 0.80 MB | `sushi_house.db`（21 表）+ 备份 |
| `docs/` | 2 | 0.02 MB | `DESIGN.md` + 原始采集任务书 |
| `frontend/` | 56 | 1.2 MB | uni-app 11 个页面 |
| `backend/` | 11 | 0.1 MB | 零依赖 Node HTTP 服务 |

按类型：图片 2770 / 446.66 MB，压缩包 5 / 572.50 MB，HTML 26 / 12.28 MB，JSON 84 / 9.50 MB，PDF 4 / 4.49 MB，SQL 12 / 1.40 MB，脚本 155 / 0.89 MB，CSV 18 / 1.09 MB，SQLite 2 / 0.80 MB，文档 13 / 0.11 MB。

---

## 三、七个地区：数据文件与规模

| 地区 | 目录 | 菜数 | 图 | JSON 主文件 | 附加数据 | 字段前缀 |
|---|---|---:|---|---|---|---|
| 台湾 TW | `catalog/` | 249 | 249 | `catalog.json` | `catalog.clean.json` 249、`catalog.dedup_by_name.json` 172、`catalog.enriched.json` 249、`catalog_raw.json` 249、`categories.json` 10、`db_id_map.json` 249、`duplicates_by_name.csv`、`menu.html` | `priceNtd` `imgPath` `fileName` `limited` `section` |
| 日本 JP | `catalog_jp/` | 272 | 272 | `catalog.json` | `name_zh.json` 272、`trilingual_official.json` 43、`trilingual_applied.json` 40、`trilingual_pending.json` 3、`trilingual.json` 272、`allergens.json` 226、`official_allergy_518.json` 518、`origins.json` 135、`shops.json` 672、`set_meals.json` 22、`historical_offmenu.json` 301、`allergen_summary.json` 19 | `priceYen` `kcal` `itemId` `allergens` |
| 韩国 KR | `catalog_kr/` | 217 | 217 | `catalog.json` | `categories.json` 6 大类 | `nameKo` `nameJa` `priceKrw` `nameZh` |
| 新加坡 SG | `catalog_sg/` | 136 | — | `catalog.json` | `menu_images/` 4 张 A4 | `nameEn` `nameJa` `priceSgd` `priceSgdNew` |
| 马来西亚 MY | `catalog_my/` | 152 | — | `catalog.json` | `menu_images/` 2 张 A1 + 2 张预览 | `price_myr` `source_menu` |
| 印尼 ID | `catalog_id/` | 272（含历史 331） | — | `catalog.json` | `catalog.current.json` 272、`catalog.historical.json` 59、`menu_images/` 5 张 | `price_idr` `in_current` `sources` |
| 香港 HK | `catalog_hk/` | 227 | 227 | `catalog.json` | `raw.json` 227（未加工）、`imageKind/imageW/imageH` | `priceHkd` `priceHkdAll` `imageKind` |

**统一主表** `catalog_all/all_dishes7.json`：1525 行 / 16 列（`region_code region idx name name_alt name_zh category price currency price_display price_cny ingredients forms flavors signature image`），`name_zh` 1525/1525 全覆盖，CNY 价 0 缺失，有图 965。

**价格实测**（CNY，中位/均价）：TW ¥11.0/15.4、JP ¥12.0/21.9、KR ¥16.3/17.3、SG ¥15.4/22.9、MY ¥13.1/15.2、ID ¥11.3/14.0、HK ¥15.7/29.0。
均价被套餐与拼盘拉高（香港 46 道外卖拼盘、日本 46 道套餐），**单品比价必须看同菜对照表**，不能看均价排名。

---

## 四、跨地区对齐资料

| 文件 | 内容 |
|---|---|
| `catalog_all/cross_lang.json` / `.csv` | 概念签名 → 六站菜名与 CNY 价（早期版本，1298 道基数） |
| `catalog_all/cross_region.csv` | 菜名归一化后的跨地区同名归并（早期版本） |
| `catalog_all/summary.json` | 六地区统计快照（生成于 2026-11-07T08:29，**早于香港站入库，不含 HK**） |
| `catalog_all/world_meta.json` | 七地区 × 分类计数（当前版，接口 `/api/world/meta` 的数据源） |

七地区主表的 `signature` 字段是「食材集合|形态集合|调味集合」，共 **351 个签名组**（7 站 11 组 / 6 站 7 / 5 站 15 / 4 站 20 / 3 站 24 / 2 站 47 / 仅 1 站 227）。
语义边界：同签名 = **同食材同形态**，不等于同一道菜。界面上写的是「同食材同形态 · 跨地区比价」，不要写成「同款」。

---

## 五、原始快照 `_scrape/alt_sources/`（822 文件 / 88.0 MB）

| 路径 | 内容 |
|---|---|
| `jp_images/`（490 张 / 55.77 MB） | 日本站下载的全部图片，比 `catalog_jp/images` 多 218 张未被菜单引用的 |
| `kr_images/`（217 张 / 6.05 MB） | 与 `catalog_kr/images` 逐字节相同 |
| `jp_lang/`（50 文件 / 9.21 MB） | `cn.html` 2.48 MB / `en.html` 2.39 MB / `kr.html` 2.53 MB / `ja.html` 147 KB + `multilang.json` + `cn_items.json` / `en_items.json` |
| `jp_en/` | `index.html` 2.39 MB + `pairs.json`（日英菜名对照） |
| `hk/`（14 个 HTML / 0.92 MB） | 香港站 8 个页面各存两份（`menu_nigiri.html` 与 `nigiri.html` 等） |
| `region_menus/`（6 文件 / 5.00 MB） | `jp_allergy_dotonbori.pdf` 1.49 MB、`jp_origin.pdf` 180 KB、`sg_menu_1/2.png`、`sg_digiro_1/2.png` |
| `my_js/`（4 个 JS chunk / 0.22 MB） | 马来西亚 CMS 前端包 |
| 顶层 40 文件 | `jp_shop_menus.json` 1.84 MB（672 门店原始菜单）、`jp_menu_detail_639.html` 497 KB、`kr_gm.html` 468 KB、`jp_menu_shop1.html` 431 KB、`jp_complete.json` 401 KB、`allergy.pdf` 1.43 MB、`allergy_dotonbori.pdf` 1.49 MB、`jp_allergy_index.json` 206 KB、`jp_menu_with_allergy.json` 207 KB、`allergy_exact_pairs.json` 195 KB、`probe_sitemap.json`、`probe_dead_wayback.json`、`gap_analysis.json` 等 |

`probe_dead_wayback.json` 记录了一条结论：**archive.org 在本机网络完全不可达**（http/https 均 `fetch failed`），所以「无 A 记录的域名」没有 Wayback 兜底路径。

---

## 六、归档包 `_archives/`（5 个 ZIP / 572.50 MB）

| 文件 | 条目 | 体积 | 结构 |
|---|---:|---:|---|
| `_archives/sushiro_global_all7.zip` | 1322 | 247.0 MB | **最新最全**：8 个目录 `catalog`(524) `catalog_jp`(293) `catalog_hk`(234) `catalog_kr`(224) `catalog_id`(13) `catalog_all`(12) `catalog_my`(11) `catalog_sg`(11) |
| `_archives/sushiro_global_all6.zip` | 1054 | 215.9 MB | 六地区版（无 `catalog_hk`），历史留档 |
| `_archives/sushiro_full_249.zip` | 507 | 77.4 MB | 台湾单站，**展平结构**（`catalog.json` 等 9 文件 + `images/` 249 + `images_by_category/` 249） |
| `_archives/sushiro_japan_full_272.zip` | 283 | 31.9 MB | 日本单站（11 个 json/csv/sql/md + `images/` 272） |
| `_archives/legacy-project-copy-early.zip` | 165 | 0.25 MB | 项目早期旧副本（112 文件，无 world 页，已被当前版本完全超越） |

打包必须用 `tar.exe -a`，不能用 `Compress-Archive`（会把目录展平）；且输出文件不能放在被归档的目录内（会 `PermissionDenied`）。
脚本对应输出路径：`pack_zip.mjs` → `_archives/sushiro_full_249.zip`；`jp_pack_zip.mjs` → `_archives/sushiro_japan_full_272.zip`。

---

## 七、脚本 `_scrape/`（151 个 .mjs/.py 顶层脚本）

顶层 `_scrape/*.mjs` 137 个 + `*.py` 14 个，共 151 个；中间产物归入 `_scrape/_intermediate/`（6 个），原始快照在 `_scrape/alt_sources/`（822 个）。manifest 的 `script` 类型合计 155 个 / 0.89 MB（含 `alt_sources/my_js/` 4 个前端 chunk）。

按前缀：`probe_` 38、`jp_` 17、`build_` 7、`verify_` 7、`merge_` 6、`kr_` 5、`my_` 5、`parse_` 5、`hk_` 4、`import_` 3、`fix_` 3，其余单文件。

### 核心流水线（按执行顺序）

| 阶段 | 脚本 | 作用 |
|---|---|---|
| 台湾 | `step1_fetch.mjs` → `step2_parse.mjs` → `step3_build_import.mjs` → `step4_download.mjs` → `step5_write_db.mjs` → `step5b_merge_dup.mjs` | 抓取 → 解析 → 建表 → 下图 → 入库 → 合并重复 |
| 日本 | `jp_crawl_all.mjs` → `jp_finalize.mjs` → `jp_download_all.mjs` → `jp_build_export2.mjs` | 672 门店菜单合并去重 → 下载 → 导出 |
| 韩国 | `kr_extract2.mjs` → `kr_finalize.mjs` → `kr_download.mjs` | 提取 → 整理 → 下图 |
| 新加坡 | `sg_extract.mjs` → `sg_finalize.mjs` | A4 图转录 |
| 马来西亚 | `my_api_probe.mjs` → `my_build.mjs` → `my_dl_full.mjs` | CMS 探测 → 海报转录 → 下海报 |
| 印尼 | `id_build.mjs` | 5 张菜单图转录 + 历史版本并集 |
| 香港 | `hk_probe.mjs` → `hk_extract.mjs` → `hk_dl.mjs` → `hk_build2.mjs` | 结构探测 → 227 道解析 → 并发 10 下图 → 建表 |

### 多语言与译名

| 脚本 | 作用 |
|---|---|
| `concepts.mjs` | 概念桥：中/日/韩/英菜名 → 食材 + 形态 + 调味集合（47 食材 / 20 形态 / 16 调味） |
| `cross_lang.mjs` | 跨语言对齐，输出 `cross_lang.json` |
| `jp_official_map.mjs` | 官方 43 道三语名 → 日文名精确匹配（成功 40） |
| `jp_zh_map.mjs` | 日本 272 道中文名 + 30 条分类修正 |
| `en2zh.mjs` | 英文 → 中文组合式译名器（SG/MY/ID 510 条） |
| `ja2zh.mjs` | 日文 → 中文组合式译名器（KR 217 条） |
| `apply_en_zh.mjs` / `apply_kr_zh.mjs` | 把译名写回各站 `catalog.json` |

### 汇总与导出

| 脚本 | 输出 |
|---|---|
| `all_dishes.mjs` | 六地区主表（旧版，1298 道） |
| `all7_build2.mjs` | **七地区主表** `all_dishes7.*`（1525 道） |
| `build_world.mjs` | `world_dishes.sql` / `.json` / `world_meta.json` + 图片路径解析 |
| `import_world.py` | 导入 `world_dishes` 表 |
| `build_menu_preview.mjs` | `menu_preview.html` 单文件预览页 |
| `make_manifest.mjs` | `manifest.csv` / `manifest.json` |
| `jp_reexport.mjs` / `reexport_zh.mjs` | 重生成各地区 CSV / SQL（带 `name_zh` 列） |

### 已废弃 / 留作记录

| 脚本 | 为什么留着 |
|---|---|
| `phash_match2.mjs` | 图像感知哈希跨源匹配，**结论是不可用**（8×8 平均哈希在白底居中图上区分度不足，33 个「精确」里大量误配）。README 陷阱第 13 条引用它。 |

---

## 八、截图 `_shots/`（42 张 / 15.6 MB）

| 类别 | 文件 |
|---|---|
| 拼图验收 | `sushiro-249-sheet.png` 2.1 MB、`jp-menu-sheet.png` 3.0 MB、`kr-menu-sheet.png` 2.5 MB、`hk-menu-sheet.png` 2.3 MB |
| 七地区预览页 | `preview_all.png`、`preview_tw.png`、`preview_jp2.png`、`preview_kr.png`、`preview_sg2.png`、`preview_my.png`、`preview_id.png`、`preview_search.png` |
| H5 世界菜单 | `h5_world.png`、`h5_world_jp.png`、`h5_world_detail.png`、`h5_world_detail2.png`、`h5_world_search.png` |
| HBuilderX 界面 | `hx_index.png`、`hx_world.png`、`hx_world_final.png`、`hx_world_mobile.png` |
| 原有业务页 | `h5_index.png`、`h5_menu.png`、`menu-after-01/02.png`、`menu-detail-01/02.png`、`menu-detail-fixed.png`、`encyclopedia-after.png`、`admin-after.png`、`admin-thumbs.png`、`allergen-filter.png`、`allergen-tags.png`、`detail-nutrition.png`、`final-249-nigiri.png`、`final-menu.png`、`final-menu-2.png`、`sh-home.png`、`sh-plan.png` |

---

## 九、重复与可清理项

**已确认逐字节相同（MD5 全等），删一份不损失信息：**

| 重复对 | 文件数 | 说明 |
|---|---:|---|
| `catalog/images/` ≡ `uploads/` | 249 | 台湾图两处存放；`uploads/` 是后端静态目录，删不得 |
| `catalog/images_by_category/` ≡ `catalog/images/` | 249 | 仅目录名与文件名不同（`01_期間限定/001_xxx_NT40.png`），内容相同 |
| `catalog_kr/images/` ≡ `_scrape/alt_sources/kr_images/` | 217 | 采集中间产物 |

**`catalog/` ⊃ `_legacy/export/`**：507 个文件完全相同，`catalog/` 多 4 个（`catalog.enriched.json`、`db_id_map.json`、`ENRICHED_README.md`、`menu.html`）。`export/` 已移入 `_legacy/export/` 作历史归档。

**临时文件已清理**（上一轮删除 13 个，约 60 KB）：`_scripts.tsv`、`_x.txt`、`_x.py`、`_en_names.txt`、`_en_uniq.txt`、`_vocab.txt`、`_en2zh_preview.txt`、`_ja2zh_preview.txt`、`jp_missing_zh.txt`、`names_by_group.txt`、`backend.err.log`、`h5.err.log`、`h5.out.log`。

**本轮目录整理**（`User said: "整理好文件夹"`）：
- 删除嵌套旧副本 `Sushi_House/Sushi_House/`（112 文件 / 0.69 MB，未被 git 跟踪，先打包成 `_archives/legacy-project-copy-early.zip` 并逐文件校验清单一致后才删）。
- 4 个采集 ZIP 从 `_scrape/` 移到 `_archives/`，同步改 `pack_zip.mjs:7`、`jp_pack_zip.mjs:6`。
- `_scrape/export/`（507 文件 / 77.34 MB）移到 `_legacy/export/`，同步改 7 个脚本的 `EXPORT` 常量与 `organize_export.mjs:178` 的 import 路径。
- `_scrape` 顶层 6 个中间产物（`menu.html` `menu.json` `import.json` `download_report.json` `write_report.json` `backend.out.log`）移到 `_scrape/_intermediate/`，同步改 16 个脚本的读写路径。
- `_scrape/PROMPT_寿司郎菜单爬取.md`（0 引用）移到 `docs/`。

**若要把 1049.71 MB 压到最小**：删 `_scrape/alt_sources/jp_images/` 中未被引用的 218 张（约 25 MB）+ `catalog/images_by_category/`（38.3 MB）+ `_legacy/export/`（77.3 MB）+ 三个旧 ZIP（325.2 MB），可降到约 580 MB。但原始快照与旧 ZIP 是**可复现性的最后保障**，不建议删。

---

## 十、数据可信度

| 项目 | 实测 |
|---|---|
| 各地区菜数与图数 | TW 249/249、JP 272/272、KR 217/217、HK 227/227、SG 136/0、MY 152/0、ID 272/0 |
| 图片解码 | 965 张逐张 GDI+ 解码，异常 0 张 |
| 图片格式 | 按 magic byte 嗅探（不信扩展名）；香港 3 张 `.png` 实为 JPEG |
| 中文名覆盖 | 1525/1525（官方 40 + 手工 232 + 英文译 510 + 日文译 217 + 香港原生中文 227 + 台湾原生 249） |
| CNY 价 | 1525/1525，0 缺失 |
| 数据库 | `world_dishes` 1525 行 / 965 有图，分区与 JSON 完全一致 |
| 接口 | `/api/world/meta` total=1525 img=965 regions=7；`search=三文鱼` 命中 101 |

**已知不完美**：日本 74 条 + 香港 8 条中文名内含空格（`三文鱼 罗勒马苏里拉`、`A超人氣盛合 一人前`），是忠实还原官方原文，未做清洗。
