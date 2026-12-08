# ASPE · Worksheet 4 品牌与营销物料

UWE / NEUSOFT · Advanced Skills in Practical English · Group 4
品牌：**寿司管家 / Sushi Mate** · 标语：**Every Bite Counts, Every Order Surprises! / 每一口都算数，每一单有惊喜**

---

## 1. 作业本体

| 文件 | 说明 |
|---|---|
| [`ASPE_Worksheet_4_Brand_and_Marketing.docx`](ASPE_Worksheet_4_Brand_and_Marketing.docx) | Worksheet 4 of 8「Build your brand and marketing plan」六页，含 A/B/C/D 四段 + 附录证据 |

## 2. Logo

| 文件 | 说明 |
|---|---|
| [`logos/logo-a-1024.png`](logos/logo-a-1024.png) | **选定方案 LOGO A**（预算版）：拟人寿司戴厨师帽，举金币 + 对勾清单 + 柱状图 |
| [`logos/logo-b-1024.png`](logos/logo-b-1024.png) | **备选 LOGO B**（游戏版）：耳机 + 游戏手柄，留作 App 内勋章页图标 |
| [`logos/logo-a-round-512.png`](logos/logo-a-round-512.png) | 圆角透明版，用于海报/分享卡 |
| [`logos/logo-showcase.png`](logos/logo-showcase.png) | 展示板：形状 / 颜色 / 信息三段说明 + 应用场景 + 96/48/32px 缩小对比 |
| [`logos/logo-ab-scale.png`](logos/logo-ab-scale.png) | A/B 在 512 / 96 / 32px 的可读性对比（选 A 的硬证据） |
| [`logos/logo-coin-512.png`](logos/logo-coin-512.png) | 更早的「金币 maki」方案，已弃用，留档 |

## 3. 促销物料

| 文件 | 说明 |
|---|---|
| [`poster/poster-a3.png`](poster/poster-a3.png) / [`.pdf`](poster/poster-a3.pdf) | A3 海报 2339×3308 @200dpi（自绘版，含 QR） |
| [`poster/poster-v2-wxcode.png`](poster/poster-v2-wxcode.png) / [`.pdf`](poster/poster-v2-wxcode.pdf) | **最终海报**：深蓝+黄配色 + 微信小程序码（1440×2563） |
| [`poster/poster-v2-placeholder.png`](poster/poster-v2-placeholder.png) | 二维码位留空版，便于替换 |
| [`poster/poster-sushimate-qr.png`](poster/poster-sushimate-qr.png) / [`.pdf`](poster/poster-sushimate-qr.pdf) | **SushiMate 海报 · 已贴网页版二维码**（1280×2279）：深蓝+黄，主标题 EVERY BITE COUNTS, EVERY ORDER SURPRISES!，底部 BUDGET / CALORIES / REWARDS 三栏 + 扫码解锁惊喜 |
| [`poster/poster-offline.png`](poster/poster-offline.png) / [`.pdf`](poster/poster-offline.pdf) / [`-preview.png`](poster/poster-offline-preview.png) | **现行海报**（1280×2279）：同一版式，二维码指向线上站点 `https://ikunkun3.github.io/`，页脚标语与全站统一为 `Every Bite Counts, Every Order Surprises!`。重新出图：`python _qr_poster.py <URL>` |
| [`social/social-post.png`](social/social-post.png) / [`.pdf`](social/social-post.pdf) | Instagram 图 1080×1350 |
| [`share/share-card.png`](share/share-card.png) | **微信小程序分享卡** 1080×864（微信转发卡 5:4） |
| [`share/share-card.jpg`](share/share-card.jpg) | 同一张卡压到 90 KB，满足微信 128 KB 限制 |
| [`share/share-card-inchat.png`](share/share-card-inchat.png) | 群聊效果图：卡片在真实对话里的样子 |
| [`share/card-compare.png`](share/card-compare.png) | 四版卡片对比（v0 预算版 / v1 游戏版 / v2 GAME×SUSHI / v3 FOOD×FINANCE） |

## 4. 二维码

| 文件 | 说明 |
|---|---|
| [`qr/wxacode-logo.png`](qr/wxacode-logo.png) | **微信小程序码** 1000×1000，中央嵌品牌吉祥物，右下角微信绿标 |
| [`qr/qr-lan.png`](qr/qr-lan.png) | 局域网网页版二维码（`http://192.168.137.1:5180/`），仅同网段可扫 |
| [`qr/qr-repo.png`](qr/qr-repo.png) | 本仓库地址二维码 |

> 小程序码生成脚本：[`tools/make_wxacode.py`](../../tools/make_wxacode.py)
> 用法：`python tools/make_wxacode.py --appid wx... --secret ... --page pages/index/index --env develop --logo frontend/static/brand/icon-512.png`
> `--env`：`develop`（仅开发者可扫）/ `trial`（体验成员）/ `release`（所有人，需审核发布）

## 5. 品牌资产（App 内使用）

完整 42 尺寸图标在 [`frontend/static/brand/`](../../frontend/static/brand/)：
`icon.svg`、`icon-{20..1024}.png`、`icon-rounded-512.png`、`icon-maskable-512.png`、`icon-mono-512.png`、`icon-ink-512.png`、`favicon.ico`、`lockup.png`、`lockup-dark.png`、`overview.png`。

---

## 物料与作业的对应关系

| Worksheet 4 段落 | 对应物料 |
|---|---|
| A · Business name and message | 品牌名 `Sushi Mate / 寿司管家`，标语 `Every Bite Counts, Every Order Surprises!` |
| B · Sketch two logo concepts | `logos/logo-a-1024.png` vs `logos/logo-b-1024.png`，选 A 的论证见 DOCX 第 2 页 |
| C · Plan your promotion | 五个渠道：微信群分享卡 / A3 海报 / Instagram / 餐桌立牌 QR / 社团招新传单 |
| D · Create one promotional item | 主物料 = **微信小程序分享卡**，测试方式 = 五秒测试 + 群内转发数据 |
| FOR YOUR REPORT | 附录第 4–6 页：scale test、分享卡、群聊图、海报、IG 图、文件清单 |
