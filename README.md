# lot-Project

本目录提供 lot-aio 的 CI 与发布工作流。根工作流将本目录同步到公开的 `joyanhui/lot-Project`，并通过 `source_ref` 指定私有源码仓库 `joyanhui/lot-aio` 的构建版本。

## CI

- `ci-go-services.yml` 校验共享契约、Go 服务、M2-1 Zig 构建和配置，以及 WebUI 与运维前端。
- `ci-m4-1-userApp-taro.yml` 校验 M4-1 客户端。`ci-frontend-publish.yml` 构建和发布静态站。
- M2-1 默认使用 Go 版。Go 版实现、验证和文档完成后，由独立 AI agent 任务对齐 Zig 版。服务 CI 构建两个实现。

## 发布

- `lot-aio-release.yml` 从 `source_ref` 构建，使用 `release_tag` 标识版本。`publish_release` 控制是否上传私有 Release，源码访问及发布凭据由 `TOKEN_GH` 提供。
- Linux job 在 Ubuntu 24.04 运行 `script/dev.py build:all x86_64`，检查 SHA-256 并启动解包后的 Go 版与 Zig 版 listener 执行配置校验。
- 私有仓库 `joyanhui/lot-aio` 的 Release 接收 `linux_amd64.tar.gz` 和校验文件。包内含 Backend Core、M2-1 Go、M2-1 Zig、M2-2、WebUI 和数据库迁移工具与 SQL。运行配置由部署方提供。`arm64` 可本地构建。
- Android APK 和 iOS Simulator `.app.ipa` 使用各自平台的构建流程。运维前端通过独立静态站工作流发布。
- `script/dev.py release:tag <tag>` 创建并推送发行标签。`v*` 和服务模块标签由根发布工作流分发，统一触发全量发布。
