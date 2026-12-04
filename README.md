# lot-Project

`lot-Project` 是发布与 CI 工程目录，核心入口是 `.github/workflows/lot-aio-release.yml`。该目录用于从私有源码仓库 `joyanhui/lot-aio` 拉取源码，在 nix 开发环境中构建全部产物并发布压缩包资产与私有 ghcr 镜像。

## 目录结构

- `.github/workflows/lot-aio-release.yml`：手动 release workflow，通过 `dev.py build:all` 构建并发布资产。
- `.github/workflows/ci-go-services.yml`：M0-1、M1-1、M1-2 Go 服务、前端契约和 `frontend/ops-ui` 校验。
- `.github/workflows/ci-m4-1-userApp-taro.yml`：M4-1 客户端 CI（weapp/h5/rn 校验）。
- `.github/workflows/ci-m2-1-listener-rs.yml`：M2-1 接入层 CI。
- `.github/workflows/ci-m2-2-archive-query-rs.yml`：M2-2 归档查询层 CI。
- `.gitignore`：发布工程忽略规则。

## release workflow

入口：`.github/workflows/lot-aio-release.yml`

输入参数：

- `publish_release`：是否发布到 release。
- `release_tag`：发布 tag。
- `source_ref`：源码 ref，通常是分支、tag 或 commit。

私有仓库拉取凭据：GitHub Actions secret `TOKEN_GH`。

构建环境统一复用私有仓库的 `flake.nix` / `flake_pkgs_let.nix` / `flake.lock`（`cachix/install-nix-action` + `nix develop`），不在 runner 上手写依赖；仅 iOS job 因 macOS 无法使用 linux flake 而保留原生步骤。

## 构建方式

- Linux job 运行 `script/dev.py build:all <arch>`，将三套 Go 服务、两套 Rust 服务和 WebUI 打包为相应架构的 `.tar.zst`。Go 静态构建，Rust 使用 `cargo-zigbuild` 构建 glibc 动态二进制。
- 两个 Linux job 随后调用 `script/dev.py build:dockerimage <arch>`，将服务镜像推送至私有 `ghcr.io/joyanhui/lot-aio`。`merge-image` 合并两个平台标签，仅正式版本附加 `latest`。
- iOS job（macos）：构建无签名 iOS Simulator `.app`，压缩为 `.app.ipa`（zip 格式，非真机可安装 IPA）。

## 发布资产

- `linux_x86.tar.zst` + `linux_x86.tar.zst.sha256`
- `linux_arm64.tar.zst` + `linux_arm64.tar.zst.sha256`
- `lotManager-userapp-ios-simulator.app.ipa`
- 私有 Docker 镜像：`ghcr.io/joyanhui/lot-aio`（`<release_tag>-amd64`/`-arm64` 单平台 tag，`<release_tag>` 多平台清单；仅正式版本 `^v[0-9]+\.[0-9]+\.[0-9]+$` 附加 `latest`；可见性 private）

服务压缩包包含五套服务二进制、`frontend_dist/` 和 `config/cfg.lot.v3.lua`。运维前端 `frontend/ops-ui` 独立部署，旧设备端和模拟器不再构建发布。Docker 镜像独立发布，使用 `SERVICE_ROLE` 选择服务，详见[构建与部署](../script/README.md)。

## 与主仓库的关系

- 主仓库源码来源：`https://github.com/joyanhui/lot-aio`。
- 主仓库触发链路：`.github/workflows/trigger-lot-project-release.yml` → `lot-Project/.github/workflows/lot-aio-release.yml`。
- 发布资产最终上传回 `joyanhui/lot-aio` 的目标 release；Docker 镜像推送到私有 ghcr `ghcr.io/joyanhui/lot-aio`，供远端 docker-compose 部署拉取。

## 使用方式

手动触发 release：在仓库根目录执行 `release-tag` 命令，创建并推送 tag 即可通过 `.github/workflows/trigger-lot-project-release.yml` 自动调度 release workflow。

```bash
script/dev.py release:tag <tag>
```

`v*` 和在用服务的模块标签（如 `m1-1-app-api-go-v*`）统一触发全量发布；只有正式版本标签（`vX.Y.Z`）才会同时打 `latest`。
