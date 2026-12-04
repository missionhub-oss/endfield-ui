# 参与开发

感谢关注。这个仓库是一个独立维护的 UI 组件库，不隶属于任何游戏或公司。

## 环境

- Node.js 22 或更高版本
- npm 10 或更高版本

```bash
npm ci
npm run dev      # 演示站 http://localhost:6106
```

## 提交前

```bash
npm run typecheck
npm test
npm run build
node scripts/audit.mjs
```

四项都应通过。`audit` 的提示项是允许的；阻断项必须清零。

## 新增组件

1. 在 `src/components/<类别>/` 放 `<Name>.vue`，模板、逻辑、scoped SCSS 放在同一个文件。
2. 放 `<Name>.demo.vue`，覆盖全部变体、尺寸、状态和禁用态。
3. 放 `<Name>.test.ts`，至少覆盖渲染与一次关键交互。
4. 运行 `npm run build:registry` 生成索引与 Props 类型。
5. 在演示站检查亮色、暗色、反色和 900px 以下窄屏。

## 约定

- 颜色只用 `var(--ef-*)`；尺寸用 rem；圆角、阴影、动效使用设计令牌。
- 复杂浮层、菜单、选择器、滑块、页签、手风琴使用 Reka UI，不自己写焦点陷阱。
- 不写 `!important`，不为“以后可能用到”增加 prop 或工具函数。
- 不提交官方图片、Logo、立绘或字体；游戏风格组件使用原创 CSS / `data:` SVG 占位。
- 文件头写用途与两三个可复制的调用示例；业务步骤右侧写短注释。
- 公共 API 的变更要同步更新 README、`docs/` 和 `CHANGELOG.md`。

## 提交与许可

提交信息遵循 Conventional Commits，自动化发版依赖它：

- `feat(scope): ...` — 新功能，升 minor
- `fix(scope): ...` — 修复，升 patch
- `docs:`、`ci:`、`chore:` — 不触发发版
- `BREAKING CHANGE:` — 升 major

提交即表示同意以仓库的 MIT 许可证发布你的贡献。
