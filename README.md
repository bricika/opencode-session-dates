# opencode-session-dates

> **仅适用于旧版 Home（OpenCode Desktop 2.4.x—2.5.x）。** OpenCode 2.6.0 起已移除旧版 Home 会话列表，本插件不再适用，也不再维护；2.6.0+ 请改用 [opencode-project-sessions](https://github.com/bricika/opencode-project-sessions)（按项目浏览历史会话，显示创建时间与最后修改时间）。

给旧版 OpenCode Desktop 的 Home 会话列表加上「最后更新时间」，方便在几十条会话里快速判断哪条是新的。

## 功能

- 每行右侧显示日期：今天 `今天 18:06`、昨天 `昨天 09:12`、今年 `11-18 18:06`、更早 `2025-11-18`
- 鼠标悬停显示完整时间；每分钟刷新相对日期，每 5 分钟重新读取一次会话时间
- 中英文界面自动切换（`今天/昨天` 或 `Today/Yesterday`）
- 纯 GUI 插件：不修改 `app.asar`，不联网，不上传任何数据

## 安装（仅旧版 2.4.x—2.5.x）

在全局或项目的 `opencode.jsonc` 里加入插件：

```jsonc
{
  "plugins": ["opencode-session-dates"]
}
```

卸载：从 `plugins` 数组里删掉这一项，或在 **Settings → Extensions → Plugins** 里关闭插件；不会留下任何应用文件改动。

## 限制

- 只装饰旧版 **Home** 列表；搜索弹窗、侧边栏标签页不加日期
- 通过 DOM 注入 `[data-slot="home-session-labels"]` 实现，不是官方行渲染 API；OpenCode 改版导致选择器变化时会失效，删掉插件即可恢复原样
- 日期按系统本地时区显示；数据来自本机 OpenCode 服务，不发起外部请求

## 开发

语法检查：`npm test`。入口是 `gui-experimental.cjs`（CommonJS，默认导出 `Plugin.define({ setup })`）；本地加载时在 `opencode.jsonc` 的 `plugins` 里写本目录路径，修改后旧版 Desktop 会热加载插件。MIT License。
