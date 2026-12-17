# lot-Project

本目录提供 lot-aio 的 CI 与发布工作流。根工作流将本目录同步到公开的 `joyanhui/lot-Project`，并通过 `source_ref` 指定私有源码仓库 `joyanhui/lot-aio` 的构建版本。

## CI

- 主仓库 `main` 的 CI 先同步公开工作流，再按改动分发；同仓 PR 使用公开仓库 `main` 上的工作流，只触发检查。
- `ci-platform-go.yml` 检查 Go/TS 业务错误码是否一致，并运行共享库、平台和设备模拟器的测试。完整 Protobuf 生成物可用 `script/dev.py gen:proto --check` 单独检查。
- `ci-userapp-shell-taro.yml` 运行类型检查和 ESLint，并构建 H5 和小程序。`ci-frontend-publish.yml` 构建 webapp-ui 和运维前端，只在 `main` 推送时发布。
- 前端 CI 和发布从 `frontend/` 读取 Node.js、pnpm 版本及锁文件。

## 发布

- `lot-aio-release.yml` 必须在公开仓库启用。从 `source_ref` 构建，`release_tag` 标识版本；`publish_release` 控制是否上传私有 Release，发布 tag 须已存在。源码访问及发布凭据由 `TOKEN_GH` 提供。
- Linux job 在 Ubuntu 24.04 运行 `script/dev.py build:package x86_64`（含平台配置校验），再检查压缩包的 SHA-256。
- 私有仓库 `joyanhui/lot-aio` 的 Release 接收 `linux_amd64.tar.gz` 和校验文件。包内含唯一的 `m0-platform-go` 可执行文件、webapp-ui 静态文件、数据库迁移工具与 SQL。运行配置由部署方提供。`arm64` 可本地构建。
- 固件、App 和小程序从 `core-resources/inlet-artifacts/` 读取各自的入口文件。
- Android APK 和 iOS Simulator `.app.ipa` 使用各自平台的构建流程。运维前端通过独立静态站工作流发布。
- `script/dev.py release:tag <tag>` 创建并推送发行标签。`v*` 标签触发根工作流分发正式发布。手动运行根发布工作流只验证构建，不创建 Release 或上传产物。

- `telemetry-download/` 是可选私有下载边缘。绑定私有 R2 桶，设置下载域、允许的 webapp-ui 来源与 `TELEMETRY_CDN_KEY`，与后端 `storage.download` 对齐。
