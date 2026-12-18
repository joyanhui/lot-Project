# lot-Project

公开仓库 `joyanhui/lot-Project` 运行检查和发布任务。工作流按 `source_ref` 读取私有仓库 `joyanhui/lot-aio` 的源码。

## CI

- 私有仓库按改动范围选择检查：Go 平台、Zig 设备、Web 和 Taro 各自运行；共享前端依赖触发 Web 和 Taro，API 契约还会触发 Go。仅改 Markdown 不触发构建。
- `main` 需要更新公开文件或转发检查时，先同步白名单文件。同仓 PR 只运行检查，不同步、不发布；外部 PR 不触发跨仓库检查。
- `ci-platform-go.yml` 检查共享错误码，运行 Go 共享库、平台和设备相关测试。Protobuf 生成与核对方法见私有源码仓库的 `script/README.md`。
- `ci-userapp-shell-taro.yml` 检查类型和 ESLint，构建 H5 和小程序。

## 前端发布

- 前端相关改动推送到私有仓库 `main` 后，`ci-frontend-publish.yml` 构建并检查 `webapp-ui/` 和 `ops-ui/`。`publish=true` 时才上传到公开仓库的 `dist-frontend` 分支。Pages 域名为 `lot-frontend-b.leiyanhui.com`。
- 两个应用使用相对资源路径。`404.html` 把未知页面转回对应应用的首页，由前端恢复原路由。

## 正式发布

- `script/dev.py release:tag <tag>` 创建并推送标签。`v*` 标签触发正式发布；手动运行根发布工作流只验证构建。
- 启用 `lot-aio-release.yml` 后，工作流从 `source_ref` 构建，`release_tag` 标记版本，`publish_release` 控制是否上传到私有 Release。上传要求标签已存在；`TOKEN_GH` 提供源码与发布权限。
- Linux CI 用 `script/dev.py build:package x86_64` 生成 `linux_amd64.tar.gz` 和校验文件，不读取运行配置；部署方另行提供配置。
- Linux 包、未配制的 Zig 固件包和 Linux Zig 模拟器包只上传到私有 Release，固件和模拟器不纳入 Linux 平台包。
- Android 从 cf-aio 获取临时签名材料并验证 APK 证书。iOS 将模拟器 `.app` 压缩为 `.app.ipa`，不是实体 iPhone 发行包。正式发布时，APK 和 iOS 包同时上传到 GitHub Actions Artifacts 和私有 Release；它们与 Pages 文件都须通过公开产物检查。

## 遥测下载
