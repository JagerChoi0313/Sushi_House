# Sushiro 全球菜单素材库 — 七地区总览

寿司郎（スシロー / Sushiro）七个可访问地区官网的全量菜单采集结果。结构化菜品 **1525 道**，菜品图 **965 张 / 106.24 MB**，菜单原图 **13 张 / 104.53 MB**，跨地区对齐组 **351 组（其中 4 站以上 53 组）**。

采集时间：2026-11（各站页面为采集当时快照）
币种换算：全部折算为人民币 CNY，汇率见下表

---

## 一、七地区总表

| 地区 | 代码 | 官网 | 菜品数 | 菜品图 | 菜单原图 | 币种 | 汇率→CNY | 价格区间 | 中位价 | 均价(CNY) | 价格档位 | 数据形态 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 台湾 | TW | sushiro.com.tw | 249 | 249 张 / 38.31 MB | — | TWD | 0.227 | 30–600 元 | 50 | ¥15.4 | 21 档 | HTML 直出 |
| 日本 | JP | akindo-sushiro.co.jp | 272 | 272 张 / 31.13 MB | — | JPY | 0.047 | 110–4720 円 | 250 | ¥21.9 | 71 档 | 672 门店合并去重 |
| 韩国 | KR | sushiro.co.kr | 217 | 217 张 / 6.05 MB | — | KRW | 0.0051 | 1,900–12,000 원 | 3,200 | ¥17.3 | 18 档 | HTML 属性直出 |
| 新加坡 | SG | sushiro.com.sg | 136 | — | 4 张 / 3.37 MB | SGD | 5.3 | 2.60–65.00 S$ | 3.20 | ¥22.9 | 27 档 | 4 张 A4 菜单图转录 |
| 马来西亚 | MY | sushiro.com.my | 152 | — | 4 张 / 97.15 MB | MYR | 1.68 | 5.80–28.00 RM | 7.80 | ¥15.2 | 11 档 | 2 张 A1 海报转录 |
| 印度尼西亚 | ID | sushiro.co.id | 272 | — | 5 张 / 4.01 MB | IDR | 0.00045 | 3,000–280,000 Rp | 25,000 | ¥14.0 | 22 档 | 5 张菜单图转录 |
| 香港 | HK | sushirohk.com.hk | 227 | 227 张 / 30.75 MB | — | HKD | 0.925 | 3–352 HK$ | 17 | ¥29.0 | 36 档 | HTML 直出 |
| **合计** | | | **1525** | **965 张 / 106.24 MB** | **13 张 / 104.53 MB** | | | | | | | |

> 图片明细：菜品图 965 张 / 106.24 MB（台湾 249 + 日本 272 + 韩国 217 + 香港 227）+ 菜单原图 13 张 / 104.53 MB（新加坡 4 张 A4、马来西亚 2 张 A1 + 2 张预览、印尼 5 张）。
> 打包：`_archives/sushiro_global_all7.zip` — **1295 文件 / 247.04 MB**（图片 1214 条目：唯一菜品图 965 张 + 台湾 `images_by_category/` 镜像 249 张；菜单原图 13 张），解压后 8 个目录逐项校验文件数与字节数全部一致。
> 2026-11-07 17:30 重打包：日本 232 道补中文名 + 30 条分类修正后重新归档。
> 2026-11-07 20:15 再重打包：韩国 217 道 + 新马印 560 道补中文名，四个站的 CSV/SQL 同步加 `name_zh` 列。

> 日本另有 **301 道历史下架菜品**（仅过敏原数据，无价格图片），见 `catalog_jp/historical_offmenu.json`。
> 印尼另有 59 道旧版菜单已下架项，见 `catalog_id/catalog.historical.json`（331 道为含历史的完整版）。

### 官方三语对照（43 道，已映射 40 道）

日本官网 `/cn/`、`/en/`、`/kr/` 三个语言版本各有一条 **43 道推荐菜**区块，含官方中文名 / 英文名 / 韩文名 + 官方热量，三语热量完全一致（0 条不一致）。已按日文菜名精确映射回 `catalog_jp` 的 **40 道**，映射后 kcal 交叉校验 **39/40 完全一致**（唯一差异：`厳選 天然本鮪赤身` 本地 83 kcal vs 官方 81 kcal，属版本漂移）。

| 文件 | 说明 |
|---|---|
| `catalog_jp/trilingual_official.json` | 43 道官方三语原始记录（含官方图名） |
| `catalog_jp/trilingual_official.csv` | 同上 CSV |
| `catalog_jp/trilingual_applied.json` | 40 道映射结果（官方名 ↔ 日文名 ↔ itemId） |
| `catalog_jp/trilingual_pending.json` | 3 道无对应品（长鳍金枪鱼腩 / 腐皮寿司 / 油炸豆腐乌冬，日本当期菜单无此品） |

映射后 `catalog_jp/catalog.json` 的 40 道获得 `nameZhOfficial` / `nameEnOfficial` / `nameKoOfficial` / `officialImg` 四个字段。剩余 232 道由 `_scrape/jp_zh_map.mjs` 手工译名补齐（`nameZh` 字段），**272/272 全覆盖**；七地区主表的 `name_zh` 列优先取 `nameZh`。

---

## 二、目录结构

```
Sushi_House/
├── catalog/         台湾 249 道 + 249 图（本项目主库，已入 SQLite）
├── catalog_jp/      日本 272 道 + 272 图 + 过敏原/产地/门店/历史档案 + 官方三语
├── catalog_kr/      韩国 217 道 + 217 图（韩日双语）
├── catalog_sg/      新加坡 136 道 + 4 张菜单原图
├── catalog_my/      马来西亚 152 道 + 2 张 A1 海报原图
├── catalog_id/      印尼 331 道（当期 272 + 历史 59）+ 5 张菜单原图
├── catalog_hk/      香港 227 道 + 227 图
└── catalog_all/     七地区交叉分析（跨语言对齐 + 价格对比 + 统一主表）
```

每个地区目录均含：`catalog.json`（主数据）、`catalog.csv`（UTF-8 BOM，Excel 直开）、`catalog.sql`（可直接导入）、`categories.json`（分类统计）、`README.md`（该站采集说明）。

### 资料总索引

采集全过程产生的全部资产（数据文件、脚本、原始网页快照、验收截图、打包 ZIP）已盘清并编制索引：

| 文件 | 内容 |
|---|---|
| **`catalog_all/ASSETS.md`** | **可导航的资料总览**：按「我要找什么」组织，含体积统计、重复项清单、脚本流水线、可信度自查 |
| `catalog_all/manifest.csv` | 全量清单 354.0 KB（UTF-8 BOM，Excel 直开） |
| `catalog_all/manifest.json` | 同上结构化版 856.5 KB，含 `summary` + `files` |

manifest 覆盖 **3089 个文件 / 1049.46 MB**，每行 `path / top / region / region_name / kind / bytes / kb / rows / md5`。
重新生成：`node _scrape/make_manifest.mjs`

```bash
# 按体积找最大的文件
sort -t, -k6 -rn catalog_all/manifest.csv | head -20
# 找重复文件（同 md5）
awk -F, 'NR>1{print $9}' catalog_all/manifest.csv | sort | uniq -d
```

---

## 三、跨地区菜品对齐

七地区菜名分别为中文（繁/简）、日文、韩文、英文，无法用字符串匹配。`_scrape/concepts.mjs` 建立**四语概念桥**：

- **食材概念** 47 项（salmon / tuna / shrimp / squid / eel / roe / scallop / crab / uni / engawa …），每项含日/中/韩/英关键词
- **形态概念** 20 项（gunkan / roll / sashimi / aburi / tempura / udon / ramen / chawanmushi / parfait …）
- **调味概念** 16 项（spicy / tartar / yuzu / basil / sesame / soysauce / smoked / grilled / truffle …）
- 英文关键词走**词边界正则**匹配（避免 eggplant→egg、Hakushika→ika 这类子串误判）
- **简繁统一**：`zh` 词表为繁体，官方 `/cn/` 站为简体，通过内置 `S2T` 简→繁映射表双向命中

对齐键 = `食材集合 | 形态集合 | 调味集合`。

**对齐结果：1525 道 → 概念标签 1293 道（84.8%），签名组 351 组；中文名覆盖 1525 道（100%）**

| 覆盖站数 | 组数 |
|---|---|
| 7 站全覆盖 | 11 |
| 6 站 | 7 |
| 5 站 | 15 |
| 4 站 | 20 |
| 3 站 | 24 |
| 2 站 | 47 |
| 仅 1 站 | 227 |

### 七站全覆盖菜品（11 组）

| 对齐键 | 台湾 | 日本 | 韩国 | 新加坡 | 马来西亚 | 印尼 | 香港 |
|---|---|---|---|---|---|---|---|
| onion+salmon | 洋蔥鮭魚 ¥11 | オニオンサーモン ¥7 | 연어 양파 ¥16.3 | Onion Salmon ¥12.2 | Salmon with Onion ¥9.7 | Salmon with Onion ¥11.3 | 香蔥生三文魚 ¥15.7 |
| onion+tuna+gunkan | 蔥花鮪魚軍艦 ¥9 | ねぎまぐろ軍艦 ¥6 | 네기마구로 군함 ¥11.2 | Minced Tuna Gunkan ¥12.2 | Tuna with Green Onion Gunkan ¥9.7 | Tuna Minced with Green Onion Gunkan ¥8.5 | 蔥花吞拿魚軍艦 ¥11.1 |
| salmon+aburi | 炙烤鹽味生鮭 ¥14 | 炙りサーモンバター醤油 ¥7 | 스페셜 생연어 아부리 시오다레 ¥25.5 | Aburi Salt and Sauce Salmon Belly ¥12.2 | Aburi Fresh Salmon with Butter ¥26.5 | Aburi Thick Cut Salmon ¥6.3 | 炙燒三文魚腩 ¥11.1 |
| shrimp+aburi | 炙燒赤蝦 ¥11 | 店内殻剥き 炙り赤えび塩レモン ¥14 | 생대하 아부리 ¥11.2 | Aburi Shrimp Basil Choco ¥15.4 | Aburi Red Shrimp with Salt & Lemon ¥9.7 | Aburi Raw Shrimp ¥6.3 | 炙燒赤蝦 ¥11.1 |
| squid | 烏賊 ¥9 | 大切りムラサキいか食べ比べ ¥5 | 오징어 시오레몬 ¥11.2 | Salt and Sesame Oil Squid ¥12.2 | Squid ¥9.7 | Ika Shio with Lemon ¥8.5 | 魷魚(六貫) ¥33.3 |
| egg | 玉子 ¥9 | たまご ¥6 | 스팸 계란말이 ¥16.3 | — | Tamago ¥9.7 | Topping: Onsen Tamago ¥6.8 | 玉子燒(六貫) ¥33.3 |
| octopus | 北海道產水章魚 ¥14 | たこ ¥9 | 타코야끼 ¥11.2 | Takoyaki ¥18.6 | Octopus ¥13.1 | In-Store Boiled Octopus ¥6.3 | 八爪魚 ¥15.7 |
| tuna | 醬烤黑鮪魚大腹 ¥23 | 厳選 天然本鮪赤身 ¥15 | 혼마구로 대뱃살 ¥25.5 | Hon-Maguro Fatty Tuna ¥26 | Fatty Bluefin Tuna (Otoro) ¥26.5 | Tuna Broth Abura Soba ¥14.9 | 特選中吞拿魚腩(六貫) ¥94.4 |
| salmon | 生鮭魚 ¥14 | マーラー風サーモン揚げネギ添え ¥9 | 연어 포케 ¥45.4 | Big Cut Fresh Salmon ¥15.4 | Assorted Salmon ¥18.1 | Fresh Fatty Salmon ¥11.3 | 生三文魚(六貫) ¥47.2 |
| shrimp | 鮮蝦天滿滿 ¥23 | 特大赤えび 頭付き ¥13 | 코코넛 새우 타르타르 ¥11.2 | Fresh Red Shrimp ¥26 | Assorted Shrimp ¥18.1 | Ebi Broth Abura Soba ¥14.9 | 熟蝦．甜蝦 ¥11.1 |
| beef | 鹽味牛五花 ¥9 | 牛塩カルビ ¥7 | 한우 고로케 ¥17.9 | Beef Cutlet ¥15.4 | Yakiniku Beef (Kalbi) ¥9.7 | Topping: Gyudon Beef ¥9 | 牛奶味軟雪糕 ¥16.7 |

> ⚠️ 概念桥是**粗对齐**：食材+形态相同即归一组，个别组内会混入形态相近但不同的品（如 egg 组里 `Wishout Egg`、tuna 组里 `Tuna Broth Abura Soba`、beef 组里 `牛奶味軟雪糕` 属误收）。做精确比价请挑同一行里语义一致的那几条，不要假设整行同品。**日文菜名 + 官方三语名是最可靠的基准**，其余地区按英文名对照。

### 同菜跨地区价格对比（CNY 折算，语义已人工核对）

| 菜品 | 台湾 | 日本 | 韩国 | 新加坡 | 马来西亚 | 印尼 | 香港 | 最高/最低 |
|---|---|---|---|---|---|---|---|---|
| 洋葱鲑鱼 | ¥11 | ¥7 | ¥16.3 | ¥12.2 | ¥9.7 | ¥11.3 | ¥15.7 | **2.33×**（韩/日） |
| 葱花鲔鱼军舰 | ¥9 | ¥6 | ¥11.2 | ¥12.2 | ¥9.7 | ¥8.5 | ¥11.1 | **2.03×**（新/日） |
| 玉子握寿司 | ¥9 | ¥6 | ¥11.2 | ¥12.2 | ¥9.7 | ¥8.5 | ¥11.1 | **2.03×**（新/日） |
| 花枝握寿司 | ¥9 | ¥7 | ¥11.2 | ¥12.2 | ¥9.7 | ¥8.5 | ¥15.7 | **2.24×**（港/日） |
| 章鱼握寿司 | ¥9 | ¥7 | ¥11.2 | ¥12.2 | ¥9.7 | ¥8.5 | ¥15.7 | **2.24×**（港/日） |
| 鲑鱼刺身 | ¥27 | — | — | ¥26.5 | ¥26.5 | ¥31.5 | ¥31.5 | **1.19×**（港印/新马） |
| 豆皮乌冬 | ¥25 | — | ¥23 | ¥33.4 | ¥23.2 | ¥19.8 | — | **1.69×**（新/印） |
| 茶碗蒸 | ¥13.6 | ¥13.2 | ¥16.3 | ¥18.6 | ¥13.4 | ¥11.3 | — | **1.65×**（新/印） |

**各地区整体均价（CNY，含全部品）：** HK ¥29.0 > SG ¥22.9 > JP ¥21.9 > KR ¥17.3 > TW ¥15.4 > MY ¥15.2 > ID ¥14.0

> 均价受各站菜品结构影响（香港 46 道外卖拼盘、日本 46 道套餐拉高均值），**单品比价应看上面的同菜对照表**。结论：**日本单点最便宜，香港与新加坡最贵**；韩国鲑鱼握寿司 ¥19.9 是日本 ¥6 的 3.3 倍。

---

## 四、各地区数据来源与采集方式

### 台湾 TW — HTML 直出，249 道

- 源：`https://www.sushiro.com.tw/Menu`（118,790 B）
- 页面为 **7 个 `<section class="menu-section">`** 一次性输出全部菜品，JS 仅做 hide/show 切换，无分页无懒加载
- 解析锚点：`class="sushi-box"` × 249、`class="sushi-name"`、`class="sushi-price"`、`<div class="sushi"><img src=...>`
- **陷阱**：8 个 `/Menu?name=` 分类 URL 返回同一份 249 条，循环请求无意义
- 分类：期間限定19 / 外帶菜單84 / 握壽司87 / 軍艦16 / 卷類7 / 麵類4 / 湯類2 / 副餐類9 / 甜點12 / 飲料9
- **注意**：外帶菜單 84 道与内用菜品 **77 组同名同价但图片不同**，是外带包装版本，不是重复数据，已全量保留

### 日本 JP — 672 门店合并，272 道

- 三源合并：
  1. **菜品**：`/menu/?shopId=N` 列出 **672 家门店**，逐店抓 `menu_detail/?s_id=NNN` 菜单页，每页 436 道，全集去重得 272 道唯一菜品（233 道在多店共现）
  2. **过敏原**：`https://www3.akindo-sushiro.co.jp/pdf/menu/allergy.pdf`（483 道）+ `allergy_dotonbori.pdf`（508 道，道顿堀店专属）→ 合并 518 道
  3. **产地**：`https://www3.akindo-sushiro.co.jp/pdf/menu/origin.pdf`（3 页）→ 153 项原料原产地
- 图片：`cmsimage.akindo-sushiro.co.jp/menu/*.png`（350×350 居多）
- 官方热量：227/272 道有 `menu-item__calorie` 标注
- **PDF 解析关键**：过敏原是竖排表头 + ●○ 坐标矩阵，纯文本提取会丢列。改用 pdfplumber 按字符 x 坐标吸附到 28 个列中心（容差 12pt）→ 483 道 × 28 品目 / 4494 个标记 / 0 列归属错误
- **● 与 ○ 必须分开**：● = 原材料使用（一定摄入），○ = 工厂产线共用（可能交叉污染）
- 过敏原语义三分：`contains`（官方标注含）/ `none`（**官方确认不含 28 品目**，正面安全信息）/ `unknown`（官方表未收录）——混用会漏掉安全选项
- 分类：握寿司98 / 套餐58 / 军舰26 / 饮料22 / 副餐20 / 甜点15 / 面类13 / 卷类11 / 汤类9
- 官方三语：`/cn/`、`/en/`、`/kr/` 各 43 道，见第一节

### 韩国 KR — data-* 属性直出，217 道

- 源：`https://www.sushiro.co.kr/gm`（479,479 B）
- **关键陷阱**：价格在 `data-menu-price="3,200"` 属性里，**不带「원」符号**，用 `/[\d,]+\s*원/` 正则会匹配 0 个，整站会被误判成"没有价格"
- 完整字段：`data-menu-name-ko` / `data-menu-name-ja` / `data-menu-price` / `data-menu-image`
- **分类不在菜品卡上，在父级** `<div class="... menu-item" data-category="N">`。解析需用交替正则按出现顺序 tokenize，捕获组切换时更新当前分类
- 分类：4=鲔鱼/鲜鱼/鲑鱼(51) / 5=虾/贝/鱿鱼(36) / 6=肉类/其他(20) / 7=军舰/卷类(42) / 8=副餐(37) / 9=甜点/饮料(31)
- 韩日双语菜名齐全

### 新加坡 SG — 菜单图转录，136 道

- 官网只提供 4 张 A4 菜单图（`Sushiro-A4-Menu-1/2.png` 旧价、`Digiro-A4-Menu-1/2.png` 新价，1655×2340）
- 人工/vision 转录 136 道，含中英日三语 + **新旧双价**
- 128/136 条价格变动：**121 涨 5 降**。降价 5 条：Beef Udon 6.9→6.6、Premium Triple Tuna Plate 10.3→10.2、Matcha Warabi Mochi 4.8→4.6、Hokkaido Milk Cheese Cake 4.9→4.6、Caramel Milk Crepe Cake 4.9→4.6
- 分类：握寿司87 / 副餐8 / 面类11 / 汤类2 / 刺身6 / 甜点13 / 饮料9

### 马来西亚 MY — CMS API + A1 海报转录，152 道

- `/menu` 页是 Next.js App Router 纯客户端渲染，HTML 里无任何菜品
- 反编译 `/_next/static/chunks/app/menu/page-*.js` 找到真实数据源：`https://cms.sushiro.com.my/api/menu`
- 但 API 只返回 **2 条记录**——两张 A1 海报的 URL，无结构化菜品数据
- 海报下载：`grand-menu-1.jpg` 48.01 MB / 9921×14031、`grand-menu-2.jpg` 47.03 MB / 9921×14031
- **下载关键**：该 CDN 单连接约 100 KB/s，用 Node `https` 多段 Range 并发（10 并发 + `.partN` 断点续传）各耗时约 9.5 分钟
- 转录：海报 9921×14031 无法直接切块（`Image.Clone` 会 OOM），必须用 `Graphics.DrawImage` 缩放
- 分类：握寿司73 / 军舰19 / 卷类9 / 刺身6 / 面类7 / 汤类5 / 副餐14 / 甜点15 / 饮料4
- 两页均标注 **NO PORK / NO LARD**

### 印度尼西亚 ID — 菜单图转录，272 道（+59 历史）

- 官网只提供 5 张菜单图：`GM-Aug-26.jpg`(3544×7087)、`GM-A.jpg`、`GM-B.jpg`、`grand-menu.jpeg`、`other-menu.jpeg`
- 转录 331 道 = 当期 272 + 旧版已下架 59
- `GM-Aug-26.jpg` 是最新版，独有 **Sugoi Rp14K 入门档 25 道** + 温泉蛋 55K 系列 + 周末特价巨型卷（Giga Unagi Roll Rp280K / Giga Salmon Roll Rp170K / Giga Aburi Salmon Roll Rp170K）
- 分类：握寿司119 / 军舰25 / 副餐25 / 卷类20 / 饮料17 / 刺身5 / 面类21 / 汤类5 / 甜点23 / 加料10 / 套餐2
- **加料档**（Topping）单独成类 10 道：Negi Rp3K / Tenkasu Rp3K / Wakame Rp5K / Nasu Tempura Rp5K / Kitsune Rp8K / Chicken Tempura Rp8K / Ebi Tempura Rp14K / Onsen Tamago Rp15K / Jumbo Kanikama Rp15K / Gyudon Beef Rp20K

### 香港 HK — PHP 服务端直出，227 道

- 源：`https://sushirohk.com.hk/tc/menu.php?wid=5&cid=7|9|13|15|25|31`（6 个分类页）+ 总览页 `?wid=11&cid=23`
- **HTML 结构**：`<div class="col-md-3"><div class="menu-wrapper-box"><div class="menu-img" data-toggle="modal" data-target="#itemNNN"><img src="../attachment/news/NNNN.png" class="img-fluid"></div><span>菜名 <br> HK$NN</span></div></div>`
- 解析：按 `<div class="menu-wrapper-box">` 切块，取 `img@src` + `<span>` 内文本，`<br>` 换行后分离菜名行与 `HK$` 价行 → 227 道 / 227 个唯一 itemId / 重复 0
- 分类：握壽司86 / 軍艦・卷物29 / 副餐類24 / 甜品・飲料26 / 外賣自取46 / 嚴選二貫16
- 价格：HK$3–352，36 档，中位 HK$17，均价 HK$31.37；握壽司仅 12/17/22/27 四档，外賣自取含拼盤多规格（88/176/264/352）
- **图片格式必须按 magic byte 嗅探，不能信扩展名**：227 张里 3 张实为 JPEG（日式叉燒、百事可樂、美年達橙汁），其余 224 张是 PNG
- 图片尺寸以 402×286 为主（203 张），少数大图 1500×922 / 1000×673 / 827×684
- 下载：跨文件并发 10 × 单文件串流，227/227 成功，408.5 秒，稳定 ~75 KB/s

---

## 五、无法获得的地区（负面结论，已取证）

| 地区 | 域名 | 结论 |
|---|---|---|
| 泰国 | sushiro.co.th | WordPress REST 返回 8 页，`menus`/`app-menu` 的 content 均为 **0 字符**；媒体库 98 项全是 1920×1080 营销 KV；菜单只在 App 内 |
| 中国大陆 | www.akindo-sushiro.co.jp/cn/ | **不是独立站点**，是国内无法访问 sushiro.co.jp 时的镜像入口（43 道推荐菜，已收录为官方三语来源）。`sushiro.com.cn` 仅 587 B ICP 占位页 |
| 美国 | sushiro-usa.com | 真实域名（早前误判为 sushiro.com）。页面仅 "DROP / Coming Soon / Get updates on our NYC opening"，**无菜单** |
| 菲律宾 | sushiro.com.ph | 无 A 记录 |
| 越南 | sushiro.vn | 无 A 记录 |
| 澳门 | sushiro.com.mo | 无 A 记录 |
| 加拿大 | sushiro.ca | 无 A 记录 |
| 英国 | sushiro.co.uk | 无 A 记录 |
| 澳洲 | sushiro.com.au | 无 A 记录 |

> **域名纠错**：香港真实域名是 **`sushirohk.com.hk`**（不是 sushiro.com.hk），早前因域名写错导致 DNS 查无 A 记录、被误判为"站点不存在"。美国真实域名是 **`sushiro-usa.com`**。这两条是上一版 README 的错误结论。
> **Wayback 不可用**：`archive.org` 与 `web.archive.org` 在本机网络均 `fetch failed`（http/https 都不通），无法用快照补历史菜单。
> 马来西亚与印尼曾因 **TLS 证书问题** 报 `fetch failed`，加 `NODE_TLS_REJECT_UNAUTHORIZED='0'` 后可达——早期把它们判为"不可达"是错的。

---

## 六、数据字段说明

### 通用字段

| 字段 | 说明 |
|---|---|
| `name` / `nameEn` / `nameJa` / `nameKo` | 各地区菜名（日韩新三站含多语） |
| `nameZhOfficial` | **官方中文名**（日本 40 道，来自官网 `/cn/`） |
| `category` | 该站原生分类 |
| `price*` | 本币原价 |
| `price_cny` / `priceCny` | 折算人民币 |
| `image` / `fileName` | 图片相对路径 |

### 台湾专有

`section` / `sectionId` / `sectionIndex` / `subsection`（页面原始分区）、`priceText`（`NN元` 原文）、`limited`（限量标记，19 道）、`uuid` / `width` / `height` / `bytes` / `sourceUrl`（图片溯源）

### 日本专有

`itemId`（官方菜品 ID）、`kcal`（官方热量，227 道有值）、`shopCount`（供应门店数）、`availability`（全国通年 218 / 多数门店 15 / 部分门店 / 期間限定 39）、`allergenStatus`（contains / none / unknown）、`allergens`（28 品目日文名数组）、`allergensLine`（原文行）、`origin`（原料产地）、`annotation`（官方标注，176 道有值）、`nameZh`（**中文名，272 道 100% 覆盖**：40 道官方 `/cn/` 译名 + 232 道手工译名）、`categoryOld`（分类修正前的原分类，30 道有值）、`nameZhOfficial` / `nameEnOfficial` / `nameKoOfficial` / `officialImg`（40 道有官方三语）

### 香港专有

`imageKind`（png / jpeg，按 magic byte 嗅探）、`imageW` / `imageH`、`priceHkdAll`（拼盘多规格全价列表）、`priceText`（`HK$NN` 原文）

> **注意 `catalog_hk/catalog.sql` 用的是 snake_case 列名**：`item_id` / `price_hkd` / `price_cny` / `image_kind` / `image_w` / `image_h` / `image_url` / `source_url`，表名 `hk_dishes`。用 JSON 里的 camelCase 字段名（如 `imageKind`）直接查 SQL 会报 `no such column`。

### 新加坡专有

`priceSgd`（旧价）、`priceSgdNew`（新价）——用于追踪调价

---

## 七、统一主表 `all_dishes`

七地区全部菜品拉平成一张表，便于做跨地区检索、比价、去重分析。

| 文件 | 说明 |
|---|---|
| `all_dishes7.json` | 1525 条完整记录（含概念标签与对齐签名） |
| `all_dishes7.csv` | UTF-8 BOM，Excel 直开 |
| `all_dishes7.sql` | `DROP + CREATE + INSERT`，可直接导入 SQLite / MySQL |

字段：

| 字段 | 说明 |
|---|---|
| `region_code` / `region` | TW/JP/KR/SG/MY/ID/HK 与中文名 |
| `idx` | 该地区内序号 |
| `name` / `name_alt` | 主名 / 副名（日韩新站的双语第二列，日本为官方英文名） |
| `name_zh` | 中文名（1525/1525 全覆盖：日本官方 `/cn/` 40 道 + 日本手工 232 道 + 韩国日文名翻译 217 道 + 新马印英文名翻译 560 道 + 台湾/香港本身即中文） |
| `category` | 该站原生分类 |
| `price` / `currency` / `price_display` | 本币原价 + 符号展示 |
| `price_cny` | 折算人民币 |
| `ingredients` / `forms` / `flavors` | 概念标签（逗号连接） |
| `signature` | 对齐签名 = `食材\|形态\|调味` |
| `image` | 图片相对路径 |

**导入实测（Python sqlite3）：** 1525 行全部成功，965 行有图片，1525 行（100%）有中文名，**CNY 价缺失 0 条**，签名组 351 个（4 站以上 53 组）。

> `all_dishes.json` / `.csv` / `.sql`（无 7 后缀）是旧的六地区版本（1298 条），保留作对比；**新项目请用 `all_dishes7.*`**。

---

## 八、配套脚本

| 脚本 | 用途 |
|---|---|
| `_scrape/concepts.mjs` | 四语概念桥：47 食材 + 20 形态 + 16 调味 + 简繁映射 |
| `_scrape/cross_lang.mjs` | 跨语言菜品对齐 → `catalog_all/cross_lang.*` |
| `_scrape/cross_region.mjs` | 各站适配器 + 同名统计 → `catalog_all/summary.json` |
| `_scrape/all7_build2.mjs` | 七地区统一主表 → `catalog_all/all_dishes7.*` |
| `_scrape/jp_official_map.mjs` | 43 道官方三语 → JP 精确映射（按日文名） |
| `_scrape/multilang2.mjs` | 官方 `/cn/ /en/ /kr/` 三语解析 |
| `_scrape/hk_probe.mjs` / `hk_extract.mjs` / `hk_dl.mjs` / `hk_build2.mjs` | 香港：结构探测 / 227 道解析 / 并发下载 / catalog+SQL |
| `_scrape/my_build.mjs` | 马来西亚海报转录 → `catalog_my/` |
| `_scrape/id_build.mjs` | 印尼菜单转录 → `catalog_id/` |
| `_scrape/kr_extract2.mjs` | 韩国 data-* 属性 tokenize 解析 |
| `_scrape/dl_bg.mjs` | 多段 Range 并发下载（`dlParallel(url,out,conc)`） |
| `_scrape/jp_build_export2.mjs` | 日本分类规则 + 导出 |
| `_scrape/jp_zh_map.mjs` | 日本 232 道手工中文译名 + 30 条分类修正 |
| `_scrape/jp_reexport.mjs` | 日本 catalog.csv / catalog.sql 重导出（含 `name_zh`） |
| `_scrape/en2zh.mjs` | 英→中组合式译名器（新马印 510 条唯一英文名） |
| `_scrape/apply_en_zh.mjs` | 把 en2zh 结果写入 SG/MY/ID 三个 catalog.json |
| `_scrape/ja2zh.mjs` | 日→中组合式译名器（韩国 217 条日文名） |
| `_scrape/apply_kr_zh.mjs` | 把 ja2zh 结果写入 catalog_kr/catalog.json |
| `_scrape/reexport_zh.mjs` | KR/SG/MY/ID 四站 CSV+SQL 重导出（含 `name_zh`） |
| `_scrape/build_menu_preview.mjs` | 单文件 HTML 预览页 → `menu_preview.html` |
| `_scrape/verify_zh.py` | KR/SG/MY/ID 四站 SQL 导入自检 |
| `_scrape/phash_match2.mjs` | 感知哈希跨源匹配（**已废弃**，见陷阱 13） |
| `_scrape/verify7.py` | 七地区主表 SQL 导入自检 |

---

## 九、已知陷阱清单（踩过的坑）

1. **PowerShell 变量名大小写不敏感**：`$H` 和 `$h` 是同一个变量，会被循环变量覆盖导致负数高度 → 一律用 `$imgW`/`$imgH`/`$bandH`
2. **大图 `Image.Clone()` 会 OOM**：9921×14031 上必须用 `Graphics.DrawImage` 缩放
3. **手写 JPEG 解码器不可靠**：DQT/DHT 段偏移容易算错（报 `offset out of range ... Received 36274`）→ 用 PowerShell `System.Drawing` GDI+
4. **价格正则要匹配实际情况**：韩国价格不带「원」，台湾价格带「元」，日本带「円(税込)」，香港带 `HK$`，印尼带 `Rp`，马来西亚带 `RM`
5. **NFKC 不能单用**：CJK 部首字符（`⿊` U+2F4A）需先映射到正字（`黒`），NFKC 会转成简体导致反向不匹配
6. **分类可能在父级而非卡片上**：韩国 `data-category` 在 wrapper div 上，菜品卡上读到 null
7. **合并 section 的分类不能从 description 反解**：台湾「軍艦・卷類」这类合并 section 反解只有 199/249 成功，必须用显式 order→dishId 映射
8. **同名不代表重复**：台湾外带 84 道同名不同图；日本 9 组同名但 itemId 不同（不同门店不同价，如赤だし 220 円 vs 340 円）
9. **官方菜单 API 可能只返回图片 URL**：马来西亚 CMS API 只有 2 条海报记录，不是菜品数据
10. **CDN 带宽是物理限制**：马来西亚 CMS 稳定 90–100 KB/s，48 MB 文件就是 9 分钟，并发提不上去；香港 ~75 KB/s
11. **图片格式按 magic byte 嗅探**：香港 227 张里 3 张扩展名是 `.png` 但实际是 JPEG
12. **官方图 URL 需带语言前缀**：`akindo-sushiro.co.jp/img/top/sushi/X.png` 返回 404（37,189 B 错误页），正确是 `/cn/img/top/sushi/X.png`
13. **图像平均哈希跨源不可用**：官方图（akindo 首页 350×350 白底居中）与 CMS 图构图/裁剪不同，8×8 平均哈希在 33 个 d≤6 的"精确"结果里大量误配（`碳烤拍鲣鱼寿司` 配到 `えび＋サーモン` d=3）。**跨源找同名必须用文字（日文名 / kcal）+ 人工核对，不能用图哈希**
14. **简繁不统一会导致概念表全失配**：`concepts.mjs` 的 `zh` 词表是繁体，官方 `/cn/` 站是简体，不加 S2T 映射时 43 条官方译名一条都对不上（映射 0/43）
15. **kcal 会随版本漂移**：`厳選 天然本鮪赤身` 本地 83 vs 官方 81。用 kcal 当唯一键匹配会系统性错位，只适合当**交叉校验**，不能当初筛
16. **PowerShell `Save` 用相对路径会不落盘**：`$bmp.Save("_shots\x.png")` 静默失败 → 必须用 `Join-Path (Get-Location).Path` 拼绝对路径
17. **ZIP 不能输出到被归档的目录内**：输出到 `catalog_all\` 会把正在写的 zip 包进自己 → `PermissionDenied ... 正由另一进程使用`，输出到 `_scrape\` 才对
18. **NFKC 会改写查表键**：`ja2zh.mjs` 的 `EXACT` 表键若含 `（）`/`ｶﾞ`/`＆`，NFKC 归一化后变成 `()`/`ガ`/`&` 导致查不到 → 先按**原文**查 `EXACT[raw]`，未命中再按归一化形式查
19. **`concepts()` 只返回 `{ing, form}`**：调味要走独立导出 `flavors(text)`，写 `c.ing/c.form/c.flav` 会报 `TypeError: ci.flav is not iterable`
20. **`node -e` 里别做带引号的字符串替换**：PowerShell 解析器会把内联 JS 的双引号+反斜杠拆碎（`参数列表中缺少参数`）→ 用文件编辑工具改，不要在 pwsh 内联脚本里改源码
