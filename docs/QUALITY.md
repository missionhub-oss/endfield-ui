# 质量状态

## 自动化

| 项 | 当前结果 |
| --- | --- |
| `npm run typecheck` | 通过 |
| `npm test` | 112 个测试文件 / 754 个用例通过 |
| `npm run build` | 通过 |
| `node scripts/audit.mjs` | 阻断问题 0；子组件 demo/test 由父级覆盖的提示保留 |
| Vue 消费方 | 空目录安装 tarball 后 `vite build`、渲染、v-model、表格均通过 |
| 原生消费方 | `<ef-*>` 升级、事件、键盘、多组 Field/Input 唯一 ID 通过 |

## 覆盖

- 160 个组件（146 主入口 + 14 Game），112 个演示，112 个测试。
- 每个组件文件都有文件头注释；没有 `!important`、没有硬编码颜色（Game 固定色板除外）。
- 全部组件拼贴墙：`/playground/all.html`，一屏总览，默认无分类、无介绍、无格子线。
- 截图：`screenshots/all-components.png`。

## 已知边界

- 原生 Web Components 使用 light DOM；复合组件的跨元素状态建议用 Vue 入口或 `mount()`。
- `TableRow` 的展开明细在原生页面用 `detail` prop；`TickRing` 的自定义内容用 `mount()`。
- 中文回退到系统字体；需要任何机器上字形一致时，请自行托管有授权的中文字体。
- 组件的悬停、按压、浮层打开态由交互触发，不进入静态组件墙截图。
