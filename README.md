# dsh-powerhub · 掌控台 1.2.1

左侧栏固定显示「掌控台」，主面板包含重启 DSH、关闭 DSH、开机自启；会话标题栏右上角另有电源图标，下拉菜单提供刷新页面、重启 DSH、关闭 DSH。操作对象是 DSH 应用。语言和颜色跟随宿主，支持简体中文与英文。没有额外托盘、常驻服务或设置页。

## 安装

面向 DSH Desktop 0.3.0-rc.2（Cordis 4.2.0）开发。先打开一次 DSH 初始化 desktop profile。保存工作，从 DSH 应用菜单选择「退出」。窗口右上角的关闭按钮可能只会隐藏窗口。在安装包所在目录打开 PowerShell，使用桌面版随附的 `dsh` 命令。如果命令尚未加入 PATH，可用 `&` 加安装目录下 `resources\runtime\cli\bin\dsh.cmd` 的完整路径调用。

本插件原包名为 `dsh-lifecycle`，现使用 `dsh-powerhub`，当前版本 `1.2.1`。从旧版升级时先卸载旧包，避免重复侧栏入口；已有登录启动项会由新版识别并迁移。

要求 DSH `>=0.3.0-rc.2`（`engines.dsh` 已限定）。插件路由由宿主 `auth: 'required'` 把关；处理器入口还会优先调用宿主 `connection.requestRejection` / `connection.admit` 复核，宿主未提供该服务或调用失败时回落到路由准入与插件自身的回环地址、Host、Origin 校验。

```powershell
# 仅从本项目旧版升级时执行下一行
# dsh plugin --profile desktop remove dsh-lifecycle
# 从 GitHub 安装
dsh plugin --profile desktop add github:kukafeiii/dsh-powerhub
# 或在已下载的安装包目录中运行：
$pkg = (Resolve-Path -LiteralPath '.\dsh-powerhub-1.2.1.tgz').Path
dsh plugin --profile desktop add $pkg
```

再正常打开 DSH。宿主提供 Cordis、Sidebar、WebServer 和 React。包仅声明这四个 peer，标记 optional 以避免包管理器自动下载副本。无需在源码目录执行 npm install。

### Web 版安装

选择实际使用的 profile。在 Web 服务停止后运行以下命令。

```powershell
# 从 GitHub 安装
dsh plugin --profile web add github:kukafeiii/dsh-powerhub
# 或使用本地安装包
$pkg = (Resolve-Path -LiteralPath '.\dsh-powerhub-1.2.1.tgz').Path
dsh plugin --profile web add $pkg
dsh web --host 127.0.0.1 --port 35186
```

端口可以替换为本机空闲端口。仅支持本机回环访问，使用宿主给出的正常浏览器入口。桌面版和 Web 版分别安装，建议只在常用版本启用自启。

## 使用与实现

会话标题栏右上角的电源图标提供下拉菜单：**刷新页面**只重建前端，**重启 DSH** 和 **关闭 DSH** 沿用与面板相同的二次确认和执行流程。若宿主没有渲染 `[data-conversation-header-corner]`，按钮会退到窗口右上角；节点恢复后会回到标题栏并清除浮动定位。

1. 打开「掌控台」，点「重启 DSH」或「关闭 DSH」，再次确认。点取消或按 Esc 将返回。进行中的任务可能中断。
2. **Windows 桌面版还需在弹出的原有应用菜单中点「退出」**。若宿主提示有活动任务，请自行决定是否继续。重启时从插件确认起有约 15 秒退出时间，等待助手在此期间检测到原桌面进程结束才启动一次同一可执行文件。若要放弃重启，关闭该菜单并保持 DSH 运行至等待结束。等待期间通过其他途径退出同一个进程也会触发重启。超过时限才退出需手动打开 DSH。
3. **Web 版**确认关闭直接通过 `ctx.get('appExit')(0)` 请求宿主清理退出。重启先启动一次性助手并等待就绪，再请求退出。助手最多等约 15 秒，原进程结束后按原程序、参数和工作目录重新启动。页面检测新实例后刷新。若启动失败或登录过期，请用正常的 DSH 启动方式重新进入。无持续监督和重复拉起。
4. **开机自启**默认保持现状。Windows 通过当前用户「启动」文件夹里的 `DSH PowerHub.lnk` 启动应用。新版也识别本项目旧版的 `DSH Lifecycle.lnk` 和 `DSH Sentinel.lnk`，读取状态时保留原文件。关闭自启只移除标记、目标和参数都匹配的快捷方式。重新开启时使用新名称。桌面版指向应用程序，Web 版使用默认 `web` profile 和当前端口，参数为 `web --no-open --port <端口>`。Web 登录启动不保留临时环境变量、自定义 TLS 或其他启动选项，可能显示终端。登录后是否执行还受 Windows 启动应用策略影响。非 Windows 显示不支持并禁用开关。

## 卸载和回滚

先在插件面板关闭自启。完全退出应用后，在独立 PowerShell 执行与安装 profile 对应的一条卸载命令。

```powershell
dsh plugin --profile desktop remove dsh-powerhub
# Web 版
dsh plugin --profile web remove dsh-powerhub
```

若先卸载了插件，按 Win+R，输入 `shell:startup`。核对目标程序和快捷方式说明，确认属于本项目后再删除。新版说明为 `DSH PowerHub (dsh-powerhub)`，旧版为 `DSH Lifecycle (dsh-lifecycle)` 或 `DSH Sentinel (@local/dsh-sentinel)`。移动 DSH 或更换 Web 端口前应先关掉自启。

## 本机接口依据和限制

- `dsh-app-boot/src/profile.ts` 读取 `dsh.bundle.patch`。`cordis.patch.yml` 以 insert 注册插件。客户端由 `window.__ModuleLoader__.load` 加载，使用 `sidebar.panellist` 和同键 `main`，参照本机 `dsh-client-ui-sidebar`、`dsh-client-ui-layout` 及 `dsh-client-ui-plugin-manager` 的槽位约定。
- `dsh-host-webserver/src/index.ts` 的 `webServer.register` 返回路由清理函数。`host.js` 通过 `ctx.effect` 管理唯一精确路径 `/_dsh-powerhub`，路由声明 `auth: 'required'`，并在处理器入口按 `connection.requestRejection`（宿主提供时）或 `connection.admit` 复核宿主准入；两者都不可用时返回 403。另要求本机请求、有效的实例标识及操作确认。桌面版 `dsh-app://app` 的请求由原生代理转发，代理会移除 Origin。
- `dsh/src/profile-boot.ts` 向插件提供 `appExit`。Desktop 的 `lib/main.js` 将 Host 作为子进程管理，单独退出 Host 会触发故障处理。发行版预加载接口未暴露直接重启整个桌面应用的命令。因此 Windows 桌面版通过 `lib/preload-app.cjs` 中已有的 `[data-windows-menu]` 打开原生应用菜单，保留用户选择退出和宿主任务提醒。此 DOM 结构属于版本相关实现。菜单缺失、全屏隐藏时请退出全屏并重新进入面板。非 Windows 桌面壳未适配，建议使用本机 Web 版。
- `platform/reopen.js` 中的 `process.kill(pid, 0)` 仅探测进程存活，不发送终止信号。助手只在确认重启时运行。自启脚本依赖 Windows PowerShell 和 WScript.Shell，沿用系统脚本策略。

## 从源码检查和打包

在源码根目录运行。测试使用 Node 内置模块，快捷方式往返测试在临时目录进行。

```powershell
node --check host.js
node --check client.js
node --check platform/control.js
node --check platform/reopen.js
npm.cmd test
npm.cmd pack
```

旧版已在隔离 Web profile 中通过 Chrome 检查侧边栏、面板、取消、重启后恢复和关闭。启动项测试验证临时目录中的真实 `.lnk` 文件。注销登录和桌面版退出、重启需在保存工作后另行验证。
