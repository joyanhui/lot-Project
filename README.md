# lot-Project

本目录提供公开仓库 `joyanhui/lot-Project` 的 CI 和发布工作流。同步任务只发布白名单文件；工作流按 `source_ref` 读取私有仓库 `joyanhui/lot-aio` 的源码。

## CI

- 私有仓库按改动范围选择检查：Go 平台、Zig 设备、Web 和 Taro 各自运行；共享前端依赖触发 Web 和 Taro，API 契约还会触发 Go。仅改 Markdown 不触发构建。
- `main` 需要更新公开文件或转发检查时，先同步白名单文件。同仓 PR 只运行检查，不同步、不发布；外部 PR 不触发跨仓库检查。
- `ci-platform-go.yml` 检查共享错误码，运行 Go 共享库、平台和设备相关测试。用 `script/dev.py gen:proto --check` 单独校验 Protobuf 生成物。
- `ci-userapp-shell-taro.yml` 检查类型和 ESLint，构建 H5 和小程序。

## 前端发布

- `ci-frontend-publish.yml` 在 `main` 推送时用 `script/dev.py build:frontend-publish [repo] [branch]` 构建两个站点，发布到 `dist-frontend` 的 `webapp-ui/` 和 `ops-ui/`。GitHub Pages 域名为 `lot-frontend-b.leiyanhui.com`。
- 发布分支包含域名文件 `CNAME` 和根 `404.html`。两个站点使用相对资源路径，站点各自的 `404.html` 将未知路径重定向到对应的站点根，供 SPA 恢复路由。

## 正式发布

- `script/dev.py release:tag <tag>` 创建并推送标签。`v*` 标签触发正式发布；手动运行根发布工作流只验证构建。
- 启用 `lot-aio-release.yml` 后，工作流从 `source_ref` 构建，`release_tag` 标记版本，`publish_release` 控制是否上传到私有 Release。上传要求标签已存在；`TOKEN_GH` 提供源码与发布权限。
- Linux CI 用 `script/dev.py build:package x86_64` 生成 `linux_amd64.tar.gz` 并校验，不读取运行配置。部署方提供配置；ARM64 可在本地构建。
- Zig 固件和模拟器单独打包，不纳入 Linux 平台包。
- Android 从 cf-aio 获取临时签名材料并验证 APK 证书。iOS 将模拟器 `.app` 打包为 `.ipa`。APK、iOS 包和 Pages 文件通过公开产物检查后才能发布。

## 遥测下载

`telemetry-download/` 提供可选的私有遥测下载 Worker，运行配置由部署方提供。
