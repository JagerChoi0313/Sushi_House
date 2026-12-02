# 部署到任意一台设备

从零到跑起来，只需要 Node.js 和这台机器上的一份仓库副本。
不需要 HBuilderX、不需要 Docker、不需要 npm 之外的任何全局工具。

---

## 0. 先看结论：两种跑法

| 跑法 | 命令 | 用途 |
|---|---|---|
| **A. 只看效果（推荐先做）** | `node backend/src/server.js` | 后端 API 起来，配合已经构建好的 `miniprogram/` 导入微信开发者工具，或直接浏览器看 API |
| **B. 完整开发** | 见第 4 节 | 改前端代码、重新构建小程序 / H5 |

`miniprogram/` 里已经放了**构建好的小程序产物**，所以不装前端依赖也能直接把小程序跑起来。

---

## 1. 环境要求

| 项 | 版本 | 说明 |
|---|---|---|
| Node.js | **≥ 22.5.0** | 用了内置 `node:sqlite`，低版本会报 `Cannot find module 'node:sqlite'` |
| 磁盘 | ≥ 1 GB | 仓库 54 MB + 菜品图 128 MB（可选） |
| 系统 | Windows / macOS / Linux 都行 | 后端零依赖，没有原生编译模块 |

检查：

```bash
node --version     # 需要 v22.5.0 以上
```

> `npm` 只在第 4 节（重新构建前端）才需要，第 2、3 节用不到。

---

## 2. 拿代码

```bash
git clone https://github.com/JagerChoi0313/Sushi_House.git
cd Sushi_House
```

**仓库里已经有的东西**（480 个文件 / 52.9 MB）：

- `backend/` 全部源码（零依赖，不用 `npm install`）
- `database/sushi_house.db` —— 建好的数据库，含 1525 道世界菜 + 271 道本店菜 + 21 张表
- `uploads/` 249 张本店菜品图
- `miniprogram/` 构建好的微信小程序产物（69 文件 350 KB，可直接导入开发者工具）
- `frontend/` 前端源码 + 42 个尺寸的品牌图标 + `scripts/uni-build.cjs` 构建入口
- `catalog_all/` 七地区采集汇总表 17 个（字段对照 / 跨语言表 / 自检清单）
- `docs/` 设计文档 + ASPE Worksheet 4 + 全部品牌物料
- `tools/` 三个工具（`fetch-images.py` 拉菜品图、`set-public-url.py` 写公网地址、`make_wxacode.py` 生成小程序码）

**仓库里没有的**（体积原因单独分发）：`catalog*/images` 七地区菜品图 128 MB —— 见第 3 节。

---

## 3. 补菜品图（可选，但演示需要）

数据库里 1525 条 `world_dishes` 的 `image` 字段都指向 `/worldimg/<REGION>/<file>`，
文件不在仓库里，所以不补图的话「世界菜单」页全部是空白图。

```bash
python tools/fetch-images.py
```

脚本会自动：

1. 用 `gh`（如果装了）或直链，从 Release `v0.4.0` 下载 `worldimg-1525.zip`（126 MB）
2. 解压到仓库根，得到 `catalog/images`、`catalog_jp/images` … 七个目录
3. 对着数据库逐条核对，打印「本地缺失 N 张」

已经手动下好了 zip 的话：

```bash
python tools/fetch-images.py --zip ~/Downloads/worldimg-1525.zip
```

只想知道缺多少：

```bash
python tools/fetch-images.py --check
```

> 网络差的话，用浏览器打开 https://github.com/JagerChoi0313/Sushi_House/releases/tag/v0.4.0
> 手动下载 `worldimg-1525.zip`，解压到仓库根目录即可。

---

## 4. 启动后端

```bash
node backend/src/server.js
```

看到这行就成功了：

```
[Sushi Mate 后端] 已启动 http://0.0.0.0:13000
```

**自检三条命令**（另开一个终端）：

```bash
curl http://127.0.0.1:13000/api/health
curl http://127.0.0.1:13000/api/world/meta
curl -o /dev/null -w "%{http_code}\n" http://127.0.0.1:13000/uploads/110_d149caba.png
```

第一条会告诉你一切：

```json
{"ok":true,"node":"v24.22.1","uptime":3,
 "db":{"path":".../database/sushi_house.db","dishes":271,"worldDishes":1525},
 "images":{"ready":true,"missing":[],"hint":null}}
```

`images.ready: false` 说明七地区菜品图没补（第 3 节），`images.missing` 会列出缺哪几个地区。
第二条预期 `total=1525 withImage=1525`，第三条预期 `200`。

**换端口 / 换监听地址**：

```bash
PORT=8080 HOST=127.0.0.1 node backend/src/server.js
```

Windows PowerShell：

```powershell
$env:PORT='8080'; $env:HOST='127.0.0.1'; node backend/src/server.js
```

| 环境变量 | 默认 | 说明 |
|---|---|---|
| `PORT` | `13000` | HTTP 端口 |
| `HOST` | `0.0.0.0` | 监听地址。`0.0.0.0` 让同 WiFi 的手机能连；只想本机用就写 `127.0.0.1` |
| `SUSHI_DB` | `database/sushi_house.db` | 换数据库文件 |

---

## 5. 让手机能访问（内网穿透）

小程序跑在手机上，手机连不到你电脑的 `127.0.0.1`，所以需要一条公网地址。

### 方案 A：serveo（不需要任何账号）

```bash
ssh -o StrictHostKeyChecking=no -R 80:127.0.0.1:13000 serveo.net
```

终端会打印一行：

```
Forwarding HTTP traffic from https://xxxxxxxxxxxx-xx-xx-xx-xx.serveousercontent.com
```

这个地址就是公网入口。**注意必须写 `127.0.0.1`，不能写 `localhost`** —— Windows 上 `localhost`
会优先解析成 IPv6 `::1`，而后端只监听 IPv4，结果全是 502。

然后把这个地址填进小程序：

```bash
python tools/set-public-url.py https://xxxxxxxxxxxx-xx-xx-xx-xx.serveousercontent.com
```

脚本会改 `frontend/common/config.js` 的 `PUBLIC_BASE`，然后重新构建 `miniprogram/`。

> 缺点：地址每次重启都变；serveo 端会解密 HTTPS（菜单和 token 明文可见）；没有 SLA。

### 方案 B：cloudflared（要一个免费 Cloudflare 账号）

```bash
cloudflared tunnel --url http://127.0.0.1:13000
```

地址固定、有 SLA、端到端 TLS。装 cloudflared：

- Windows：`winget install --id Cloudflare.cloudflared`
- macOS：`brew install cloudflared`
- Linux：见 https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/

### 方案 C：自己的云服务器（最稳）

租一台学生机（2 核 2G 就够，约 10 元/月），把仓库和菜品图传上去，用 `nginx` 反代 13000 端口，
配 HTTPS 证书。国内服务器需要域名备案。

---

## 6. 跑小程序

### 6.1 直接用仓库里构建好的产物

1. 打开微信开发者工具 → 导入项目
2. 目录选 **`Sushi_House/miniprogram`**
3. AppID 填你自己的（或先用「测试号」）
4. 详情 → 本地设置 → 勾选「不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书」
5. 编译

`miniprogram/project.config.json` 里的 `appid` 是 `wxefd227d89968a069`（项目自己的号），
换成你自己的号才能上传。

### 6.2 从源码重新构建

```bash
cd frontend
npm install
npm run build:mp-weixin     # → frontend/unpackage/dist/build/mp-weixin
```

> **国内网络**：`npm install` 要装 344 个包，官方源经常几十秒一个包。换镜像快十倍：
> ```bash
> npm install --registry=https://registry.npmmirror.com
> ```
> 或者写进配置一次生效：`npm config set registry https://registry.npmmirror.com`。
> 装完约 400 MB，5–10 分钟。

`build:mp-weixin` 会做两件事：`uni build -p mp-weixin` + `scripts/prune-mp.cjs`（删掉小程序用不到的
42 个品牌素材，把主包从 1.69 MB 压到 350 KB，否则超过微信 1.5 MB 限制）。

产物拷到仓库的 `miniprogram/`：

```bash
# Windows
robocopy frontend\unpackage\dist\build\mp-weixin miniprogram /MIR
# macOS / Linux
rsync -a --delete frontend/unpackage/dist/build/mp-weixin/ miniprogram/
```

### 6.3 构建 H5（浏览器里看）

```bash
cd frontend
npm install
npm run dev:h5        # http://127.0.0.1:5199
```

或者构建静态文件：

```bash
npm run build:h5      # → frontend/unpackage/dist/build/h5
```

---

## 7. 微信小程序码

正式的小程序码（能被任何人扫）**需要小程序通过微信认证**（个人主体 30 元/年）。
未认证的号调 `wxa/getwxacodeunlimit` 会返回：

```json
{"errcode": 85412, "errmsg": "personal entity not verified"}
```

拿到认证后：

```bash
python tools/make_wxacode.py \
  --appid wx你的appid \
  --secret 你的appsecret \
  --page pages/index/index \
  --env release \
  --out wxacode.png \
  --logo frontend/static/brand/icon-512.png
```

`--env` 三个值：

| 值 | 谁能扫 |
|---|---|
| `develop` | 只有开发者自己 |
| `trial` | 体验成员（公众平台「成员管理」里加） |
| `release` | 所有人（需先审核发布） |

---

## 8. 常见问题

**`Cannot find module 'node:sqlite'`**
Node 版本太低。升到 22.5.0 以上。

**后端起来了但小程序一片空白 / 请求全失败**
小程序里的 `BASE_URL` 指向的地址手机访问不到。检查 `miniprogram/common/config.js` 里编译后的地址，
确认它是公网 HTTPS 地址而不是 `192.168.x.x` 或 `127.0.0.1`。

**世界菜单页图片全裂**
没跑第 3 节的 `fetch-images.py`。`/worldimg/*` 全部 404。

**`npm run build:mp-weixin` 报 `ENOENT: open '.../src/manifest.json'`**
直接调 `uni build` 时 uni-cli-shared 会去 `<cwd>/src` 找源码。用 `npm run build:mp-weixin`（内部走
`scripts/uni-build.cjs` 会设好 `UNI_INPUT_DIR`），不要手敲 `uni build`。

**主包超过 1.5 MB**
`scripts/prune-mp.cjs` 没跑。`npm run build:mp-weixin` 会自动跑；手动跑的话：
`node scripts/prune-mp.cjs unpackage/dist/build/mp-weixin`。

**`git push` 卡住 / `Connection was reset`**
国内访问 `github.com:443` 不稳定。`api.github.com` 一般正常（`gh` 命令能用），
但 `git push` 走 `github.com`。换网络、或用 `git -c http.sslBackend=openssl push origin main`。

---

## 9. 目录速查

```
Sushi_House/
├── backend/src/server.js      # 后端入口，零依赖，Node 内置 http + node:sqlite
├── database/sushi_house.db    # 数据库（已含全部数据，1.2 MB）
├── uploads/                   # 本店菜品图 249 张
├── catalog*/images/           # 七地区菜品图 1525 张（不在 git 里，见第 3 节）
├── frontend/                  # uni-app + Vue3 源码
│   ├── pages/                 # 11 个页面
│   ├── common/                # api / config / i18n / util
│   ├── scripts/uni-build.cjs  # 跨平台构建入口
│   └── scripts/prune-mp.cjs   # 小程序产物瘦身
├── miniprogram/               # 构建好的小程序产物（可直接导入开发者工具）
├── tools/
│   ├── fetch-images.py        # 拉七地区菜品图
│   ├── make_wxacode.py        # 生成小程序码
│   └── set-public-url.py      # 写入内网穿透地址并重建小程序
└── docs/                      # 设计文档 + ASPE 作业 + 品牌物料
```
