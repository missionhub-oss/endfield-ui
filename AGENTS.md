# AGENTS.md

给下一次打开这个项目的 AI 和子智能体。先读这一页，再读 [docs/GUIDE.md](./docs/GUIDE.md)。

## 这个项目是什么

`endfield-ui`：终末地工业编辑风的 Vue 3 + TypeScript + SCSS 组件库，
同时提供原生 Web Components 入口。

- 设计令牌唯一来源：`src/styles/_tokens.scss`
- 组件清单：`docs/COMPONENTS.md`
- 不要复制官方图片、Logo、立绘、字体；详见 `NOTICE.md`

## 常用命令

```bash
npm run dev            # 演示站 6106，自动扫描所有 .demo.vue
npm run typecheck      # vue-tsc
npm test               # vitest
npm run build          # dist/index.js + dist/styles.css + dist/game.js + dist/web.js + 类型
npm run build:registry # 扫描组件，重生成 src/components/index.ts、src/game/index.ts、Props 类型
node scripts/audit.mjs # 完整性：缺 demo/缺 test/硬编码色/文件头
```

## 加一个组件

1. 在 `src/components/<类别>/` 放 `<Name>.vue`（模板 + `<script setup>` + scoped SCSS）。
2. 放 `<Name>.demo.vue`（所有变体）和 `<Name>.test.ts`（渲染 + 关键交互）。
3. 跑 `npm run build:registry`。
4. 不需要改任何中心登记表；索引是扫描生成的。

## 写代码前必须知道

- 用 `reka-ui` 处理浮层、菜单、选择、组合框、滑块、页签、手风琴、滚动区。
- 颜色只用 `var(--ef-*)`；尺寸用 rem；圆角/阴影/动效只用令牌。
- 不要用 `v-if="$slots.x"` 控制布局，原生自定义元素的插槽会晚到；用 `:empty` / `:has()`，
  必要时加显式布尔 prop。
- 注释按 HOP：文件头写用法，每个业务步骤右边写一句，特殊数字写原因。
- 不写 `!important`、不为“可能发生”加防御代码、不引额外依赖。

## 并行开发

大改动按类别分工作树（`opencode.worktree_create`），每个工作树只写自己类别下的文件；
共享文件（`src/styles`、`vite.config.ts`、`package.json`、`src/index.ts`、`src/web.ts`）由主智能体改。
合并后统一跑 `build:registry`、`typecheck`、`test`、`build`。

## 交付前

- `npm run typecheck && npm test && npm run build` 全过。
- 演示站亮/暗/反色都看一遍；窄屏 900px 以下看一遍。
- `npm pack` 后在空项目里真的装一次，Vue 与原生两种用法各跑一遍。
- 全部组件墙 `/playground/all.html` 截图，确认没有缺块。
