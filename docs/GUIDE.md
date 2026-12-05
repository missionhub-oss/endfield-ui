# 组件实现手册

这份文档是写组件、改组件时的唯一约定。目标不是“像某个库”，而是让读代码的人
零背景也能找到、看懂、敢改。

## 一、一个组件 = 一个文件

```
src/components/<类别>/<Name>.vue        组件：模板 + 脚本 + scoped SCSS
src/components/<类别>/<Name>.demo.vue   演示：所有变体与状态
src/components/<类别>/<Name>.test.ts    行为测试：渲染 + 一次关键交互
```

类别只有八个，按“用户会去哪里找”分：

`action`、`form`、`feedback`、`overlay`、`display`、`navigation`、`motif`、`game`。

文件名就是导出的组件名；子组件各自一个文件（`TableRow.vue`、`DialogClose.vue`）。
`src/components/index.ts` 由 `scripts/build-registry.mjs` 扫描生成，不要手改。
加一个组件 = 放一个 `.vue` 文件；删一个组件 = 删文件，再跑一次 `npm run build:registry`。

## 二、Vue API 约定

### Props

- 用 `withDefaults(defineProps<{...}>(), {...})`。
- 布尔 prop 默认 `false`；字符串/枚举默认值与组件语义一致。
- 需要区分“没传”和“显式 false”时，把默认值写成 `undefined`，这样表单上下文才能透传。
- 公开类型写在文件顶部的普通 `<script lang="ts">` 里并 `export type`；
  `<script setup>` 里不要再写 `export`。
- 原生属性（`id`、`aria-*`、`class`、`style`、`data-*`）靠 Vue 的 fallthrough 直接落到根元素；
  多根组件要 `inheritAttrs: false` 并显式 `v-bind="$attrs"`。

#### 类型面与运行时 props（易踩的坑）

`defineProps<T>()` 的运行时 props 由编译器从 `T` 推导。下面两种写法会让编译器
**整份丢掉运行时声明**，字段永远是 `undefined`，而类型检查全绿：

- `interface X extends /* @vue-ignore */ 导入类型 { …有自有字段… }`
- 注释里出现 `@vue-ignore` 字面量、紧挨着接口声明

正确写法是把两层分开：

```ts
// 运行时：不 extends 任何导入类型
type XOwnProps = { size?: "sm" | "md"; label?: string };
const props = withDefaults(defineProps<XOwnProps>(), { size: "md" });

// 公开类型：在普通 <script lang="ts"> 里导出，把原生属性并进来
export type XProps = XOwnProps &
  Omit<HTMLAttributes, "children"> & { [key: `data-${string}`]: unknown };
```

`src/props-contract.test.ts` 会真的导入每个组件、比对运行时 props；出现缺字段直接失败。
`onXxx` 事件监听器不算自有字段——它们走 attrs，只在类型层补全。
- 受控/非受控都用 `useControllableState`。

### 事件与 v-model

- 表单控件：`modelValue` + `update:modelValue`，并支持 `v-model`。
- 开关型浮层：`open` + `update:open`；同时允许 `defaultOpen`。
- 其它交互用语义化事件名（`select`、`change`、`remove`、`submit`）。

### 槽位

- `children` → 默认插槽。
- 组件库常见的节点属性（`iconStart`、`title`、`footer`、`description`…）→ 同名 kebab 命名插槽。
- 能同时用 prop 文本和插槽的，插槽优先；文件头写清。
- 复合组件（Table、Tabs、DropdownMenu…）用子组件 + 插槽组合。
- **不要用 `v-if="$slots.x"` 控制布局**。原生 Web Components 升级时插槽可能还没解析完；
  容器一直渲染，用 `:empty` / `:has()` 在 CSS 里收掉空位，必要时加显式布尔 prop。

### 多态

能当链接的组件支持 `href` 和 `as`（`as` 可传路由库组件），内部用 `<component :is="tag">`。

## 三、行为

- 浮层、菜单、选择器、组合框、滑块、标签页、手风琴、滚动区的焦点、键盘、定位
  一律用 `reka-ui`。不要自己写 focus trap、碰撞检测、typeahead。
- 浮层内容默认 Teleport 到 `body`；`z-index` 用 `--ef-z-*` 令牌。
- 打开/关闭动效 200ms，内容出现 300ms；只用透明度、位移 4px、高度 0fr→1fr。
- 所有交互元素都要有可见焦点环、键盘可达、读屏名称。
- 尊重 `prefers-reduced-motion`；`forced-colors` 下靠底色成形的部分要另写画法。

## 四、样式

- 每个组件 `<style scoped lang="scss">`；需要 mixin 时 `@use "../../styles/mixins" as *;`。
- 类名：`ef-<block>`、`ef-<block>__<element>`、`ef-<block>--<modifier>`。
  根元素同时保留 `data-variant` / `data-size` / `data-state`，方便使用方覆盖。
- 颜色只用 `var(--ef-*)`；尺寸写 `rem`（1rem = 16px）。
- 圆角只用 `--ef-radius-*`；阴影只用 `--ef-shadow-*`；动效时长/缓动只用 `--ef-duration-*` / `--ef-ease-*`。
- 常用换算：

| 常见工具类写法 | SCSS |
| --- | --- |
| `p-4` / `px-6` / `py-2` | `padding: 1rem` / `padding-inline: 1.5rem` / `padding-block: .5rem` |
| `gap-2` / `gap-3` | `gap: .5rem` / `gap: .75rem` |
| `size-8` / `h-10` / `w-px` | `width/height: 2rem` / `height: 2.5rem` / `width: 1px` |
| `text-sm` / `text-lg` | `font-size: var(--ef-text-sm)` / `var(--ef-text-lg)` |
| `rounded-sm` | `border-radius: var(--ef-radius-sm)` |
| `bg-surface` / `text-ink` | `background: var(--ef-surface)` / `color: var(--ef-ink)` |
| `outline-2 outline-offset-2 outline-focus` | `@include focus-ring` |

## 五、注释

HOP 的密度，不是每行写废话，而是右边一栏能单独读成流程：

```ts
const visible = computed(() => props.count > 0 || props.showZero) // 0 默认不显示，除非显式要
```

- 文件头：这个文件管什么、怎么调用、两三个可复制示例。
- 每个业务步骤右边一条短注释；连续三行没有注释就检查。
- 特殊数字、反直觉写法、设计取舍写“为什么”。
- 中文注释，短句，尽量对齐。

## 六、测试与演示

- 每个组件至少一个测试：能渲染、关键交互生效（打开/关闭、选择、输入、禁用）。
- 用 `@vue/test-utils` + `vitest`，不依赖真实网络与图片。
- 演示覆盖组件的全部变体；用本库自己的组件搭，不引外部图。
- 演示文件会自动出现在 playground，不需要登记。

### 原生入口（`<ef-*>`）

- `src/web-host.ts` 统一负责四件事，组件里不要各自打补丁：
  宿主 `display`（`HOST_DISPLAY`）、父先子后注册（`REGISTRATION_DEPTH`）、
  整棵组件树的 provides 桥、Teleport 目标补登。
- 宿主属性由同一层收口：`id` / `title` / `slot` 只留宿主，`data-*` 与多词 `aria-*`
  在内层保持原名，不会被 camelize 成 `datatestid`。
- 组件里判断“是否在自定义元素里”用 `useIsCustomElement()`，不要各自
  `getCurrentInstance()?.isCE`。
- 原生下 `emit("click")` 会和原生冒泡重复；按钮类组件统一在自定义元素里
  只冒泡、不手动 emit（见 `Button.vue`、`RoundedButton.vue`）。
- 新增宿主规则只加到 `src/web-host.ts` 的数据表，不要在组件的 scoped 样式里
  写 `:global(ef-xxx)`；前缀是可配置的，硬编码会漏掉其他前缀。

## 七、验收清单

- [ ] 每个导出名都有对应 `.vue`，默认值、尺寸、状态一致。
- [ ] 所有变体、尺寸、禁用、加载、错误、亮/暗/反色都有样式。
- [ ] 键盘可用，焦点环可见，读屏有名称。
- [ ] 减少动态效果与高对比模式有处理。
- [ ] 没有新增依赖，没有全局样式泄漏，没有 `!important` 补丁。
- [ ] 文件头、步骤注释、类型导出齐全。
- [ ] `npm run typecheck` 与 `npm test` 通过。
- [ ] 演示在亮色和暗色下都看一遍。

## 八、不要做的事

- 不要改 `src/styles/**`、`vite.config.ts`、`package.json`、`src/index.ts`、`src/web.ts`，
  除非你负责这一层。
- 不要为“以后可能用到”加 prop、加分支、加工具函数。
- 不要用 `any` 逃避类型；需要时写 `unknown` 并在边界收窄。
- 不要复制官方图片、Logo、立绘、字体文件；Game 入口用原创占位。
- 不要把组件结构照抄成无意义的 `<div>` 套 `<div>`；能合并的合并，但视觉与可访问性不能变。

