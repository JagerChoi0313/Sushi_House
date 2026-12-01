# 小程序构建说明

这个目录是 **uni-app 构建产物**，不是源码。源码在 `../frontend/`。

## 怎么构建

```powershell
# 在 C:\sxproj 下（构建工作区，前端源码通过 C:\sxfront 同步过去）
robocopy C:\sxfront C:\sxproj /E /XD node_modules unpackage .hxcli .hbuilderx dist src /XF index.html vite.config.js _serve.mjs package.json _chk.py _hxdev.mjs
Copy-Item C:\sxfront\index.html C:\sxproj\index.html -Force
if (Test-Path C:\sxproj\src) { Remove-Item -Recurse -Force C:\sxproj\src }
$env:UNI_INPUT_DIR='C:\sxproj'
$env:UNI_PLATFORM='mp-weixin'
$env:UNI_OUTPUT_DIR='C:\sxproj\dist\build\mp-weixin'
node node_modules\@dcloudio\vite-plugin-uni\bin\uni.js build --platform mp-weixin

# 同步到本目录
robocopy C:\sxproj\dist\build\mp-weixin D:\ai\工作区\dsh\小组作业\Sushi_House\miniprogram /E
```

## 怎么在开发者工具里打开

1. 打开「微信开发者工具」→ 导入项目
2. 目录选 **这个文件夹**（`Sushi_House/miniprogram`）
3. AppID 已写在 `project.config.json` 里：`wx20beb9792e3f0124`
4. 后端要先跑起来（`cd backend && node src/server.js`，监听 13000）
   - 小程序里访问的是 `http://192.168.137.1:13000`（见 `frontend/common/config.js` 的 `LAN_HOST`）
   - 手机和电脑要在同一个 WiFi 下
   - 开发者工具里记得勾「不校验合法域名」

## 发体验版给同学

1. 公众平台 → 管理 → 成员管理 → **体验成员** → 添加对方微信号
2. 开发者工具右上角「上传」→ 填版本号
3. 公众平台 → 管理 → 版本管理 → 开发版本 → **选为体验版**
4. 同页面下载体验版二维码，发给体验成员扫

只有体验成员扫这个码能进；别人扫会提示无权限。
