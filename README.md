# Endfield UI

终末地风格的 UI 组件库，使用 **Vue 3 + TypeScript + SCSS** 实现。
同一套组件同时提供 Vue 入口和原生 Web Components 入口，普通网页也能直接用。

- 160 个组件，112 个演示，754 个行为测试
- 亮 / 暗 / 反色主题，信号黄可整体替换
- 设计令牌与母题工具类可以脱离组件单独用
- 无额外 CSS 框架依赖；样式是手写 SCSS
- 浮层与选择器的键盘、焦点、定位建立在 [Reka UI](https://reka-ui.com) 上
- 每个组件一个 `.vue` 文件，模板、逻辑、样式在同一处

> 项目名与视觉语言取自《终末地》的工业界面风格。这是一个独立的非官方项目，
> 与鹰角网络无关；仓库不包含任何官方图片、Logo、立绘或字体文件。
> 详见 [NOTICE.md](./NOTICE.md)。

## 安装

```bash
npm install endfield-ui
```

需要 Vue 3.5+。样式入口一行：

```ts
import "endfield-ui/styles.css";
```

本包是 ESM-only；CommonJS 项目请用动态 `import()`，或者把消费端切到 ESM。

## 在 Vue 里用

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Button, Field, Input, Tag } from "endfield-ui";

const code = ref("");
</script>

<template>
  <Tag variant="outline">限时活动</Tag>

  <Field label="代号" help="两到十二个字母。">
    <Input v-model="code" placeholder="例如 SEVENTH" />
  </Field>

  <Button variant="action">前往游戏</Button>
</template>
```

或者整包注册：

```ts
import { createApp } from "vue";
import EndfieldUI from "endfield-ui";
import "endfield-ui/styles.css";
import App from "./App.vue";

createApp(App).use(EndfieldUI).mount("#app");
```

## 主题

默认亮色。在 `<html>` 或任意容器上写 `data-theme`：

```html
<html data-theme="dark">
  ...
  <section data-theme="inverse">和当前页相反的一条带</section>
</html>
```

反向条（标题带、色带）用 `data-theme="inverse"`，里面的按钮、复选框、焦点环会自动按这条带的底色取值。

信号黄可以整体换掉：

```css
:root {
  --ef-action: #00d5c8;
  --ef-action-pressed: #00b8ad;
  --ef-accent-ink: #005f5a;
}
```

切换主题用组合式函数（会记住选择、跟随系统、支持 View Transition）：

```ts
import { useTheme } from "endfield-ui";

const { theme, resolvedTheme, setTheme } = useTheme();
setTheme("dark"); // "light" | "dark" | "system"
```

## 只用令牌或工具类

```css
@import "endfield-ui/theme.css";
@import "endfield-ui/utilities.css";
```

```html
<button class="bg-action px-6 py-3 text-on-action">前往游戏</button>
<h2 class="ghost-outline text-6xl">GHOST</h2>
<div class="corner-brackets relative p-6">四角括号</div>
```

可用工具类：`cut-tr` `cut-br` `cut-diagonal` `wedge` `wedge-l` `wedge-r`
`corner-brackets` `ghost-hatch` `ghost-outline` `dot-grid` `blueprint-grid`
`hatch` `hatch-mid` `hatch-fine` `hazard` `contour` `marker-bar` `marker-arrow`。

字体是可选的：

```ts
import "endfield-ui/fonts.css"; // Archivo / Outfit / Space Grotesk
```

## 在原生网页里用

```html
<link rel="stylesheet" href="https://unpkg.com/endfield-ui/dist/styles.css" />
<script type="module" src="https://unpkg.com/endfield-ui/dist/web.js"></script>

<ef-button variant="action">前往游戏</ef-button>

<ef-field label="代号" help="两到十二个字母。">
  <ef-input placeholder="例如 SEVENTH"></ef-input>
</ef-field>
```

- 每个组件注册成 `<ef-*>` 自定义元素，使用 light DOM，所以全局样式直接生效。
- 属性用 kebab-case；布尔属性写 `disabled`；对象/数组用 JS 设置：`el.options = [...]`。
- 事件是原生 `CustomEvent`，例如 `el.addEventListener("update:modelValue", (e) => ...)`。
- 原生入口以“叶组件 + 常用表单组合”为主；Tabs、Table 的展开行、SideRail 的层级等
  复合组件建议用 Vue 入口，或用下面的 `mount()` 把整棵组件树放进同一个 Vue app。

```html
<script type="module">
  import { mount } from "endfield-ui/web";
  import { Button } from "endfield-ui";
  mount(Button, document.querySelector("#save"), { variant: "action" }, {
    default: () => "保存",
  });
</script>
```

## 组件

| 类别 | 组件 |
| --- | --- |
| 操作 | Button / ButtonGroup、IconButton、Spinner |
| 表单 | Field、Input、Textarea、Checkbox、Radio / RadioGroup、Switch、SegmentedControl、Stepper、Slider、Select、Combobox、TagInput、OtpInput、DatePicker / DateRangePicker / Calendar、FileUpload / FileItem、FilterChip、FilterBar |
| 反馈 | Alert、Toast、Badge、Progress / ProgressRing、Skeleton、EmptyState、Loader、SplashScreen、CompletionBanner、RecIndicator、Countdown |
| 浮层 | Tooltip、Popover、HoverCard、Dialog、Drawer、DropdownMenu、ContextMenu、FlyoutBar |
| 展示 | Table、Stat、RollingNumber、Sparkline、DataRowList、List、Accordion、ScrollArea、MediaCard、EntryCard、PlayButton、Carousel、ImageViewer、ItemSlot / ItemGrid、Avatar / AvatarSwitcher、Timeline、Schedule、Term、ResourceChip、Marquee、ScrollHint、Panel、Toolbar、Tabs、Kbd、Tag / TagPair |
| 导航 | SideRail、TopBar、NavMenu、NavAction、PageHeader、Breadcrumb、Pagination、Navigator、DashIndicator、Steps、Toc、BackToTop |
| 母题 | CornerBrackets、Viewfinder、GhostText、Hatch、HazardStripe、Texture、RegistrationStrip、TickRing、SectionTitle、BracketTitle |
| Game | 独立入口 `endfield-ui/game`，固定游戏灰黄，不含官方素材 |

完整清单见 [docs/COMPONENTS.md](./docs/COMPONENTS.md)。

## 开发

```bash
npm install
npm run dev        # 演示站 http://localhost:6106
npm run typecheck  # vue-tsc
npm test           # vitest
npm run build      # dist/index.js + dist/styles.css + 类型
```

演示站：

- `/` 单组件演示（亮/暗对照）
- `/playground/all.html` 全部组件拼贴墙（无分类、无介绍）
- `/playground/web.html` 原生 `<ef-*>` 示例

## 发布

提交信息遵循 Conventional Commits：`feat:` 升 minor，`fix:` 升 patch，
`BREAKING CHANGE:` 升 major（`docs:`、`ci:`、`chore:` 不触发发版）。

合并到 `main` 后，Release 工作流会自动判断版本、更新 `CHANGELOG.md` 与
`package.json`、发布 npm 包并创建 GitHub Release。首次发布和手动重跑可在
Actions 里执行 `Release` 工作流。

目录：

```
src/
  components/<类别>/<Name>.vue        组件（模板 + 逻辑 + scoped SCSS）
  components/<类别>/<Name>.demo.vue   演示（自动出现在演示站）
  components/<类别>/<Name>.test.ts    行为测试
  styles/                             令牌、重置、工具类、mixin
  composables/                        主题、受控状态、表单上下文
  icons/                              原创线性图标
  lib/                                日期、文件、类名、组件判定
playground/                           演示站与全部组件墙
scripts/                              索引生成、CSS 编译、演示扫描
docs/                                 实现手册、组件清单、设计令牌说明
```

加一个组件：在对应类别放一个 `<Name>.vue`，再放 `.demo.vue` 和 `.test.ts`，
运行 `npm run build:registry`。没有中心登记表要改。

写法约定见 [docs/GUIDE.md](./docs/GUIDE.md)；
设计令牌含义见 [docs/DESIGN_TOKENS.md](./docs/DESIGN_TOKENS.md)。

## 质量

- `npm run typecheck`、`npm test`、`npm run build` 全部通过。
- 112 个测试文件、754 个用例；覆盖渲染与关键交互，主题和键盘路径另有专项用例。
- 发布前会在空目录安装 tarball，分别验证 Vue 入口和原生 Web Components 入口。
- 全部组件墙的截图：`screenshots/all-components.png`。

## 参与

问题与建议请走 GitHub Issues。开发约定、组件新增流程和验收清单见
[CONTRIBUTING.md](./CONTRIBUTING.md) 与 [docs/GUIDE.md](./docs/GUIDE.md)。

## 许可

原创代码与文档以 MIT 发布。《终末地》及其官方素材的权利归鹰角网络所有，
不在本许可范围内；本库不附带任何官方素材。详见 [NOTICE.md](./NOTICE.md)。

