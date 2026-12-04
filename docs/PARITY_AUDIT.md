# 逐组件对齐审计（全量）

> 本报告是 160 个组件的逐项差距记录，不是“已对齐”声明。

## 范围与方法

- 当前项目：`endfield-ui`，160 个组件（146 主入口 + 14 Game）。
- 参考基线：只读克隆的参考仓库，组件目录、Storybook 故事、`apps/docs/browser-checks` 和样式文件。
- 方法：一个组件一个审计任务，逐项对照源码、样式、状态、动效、键盘、ARIA 和参考浏览器断言。
- 边界：本轮没有为每个组件启动真实浏览器截图，报告中的“需浏览器确认”项需后续截图/读屏复核；子组件没有独立参考时按父级参考审计。
- 代码未修改；报告文件位于 `C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/`。

## 总览

- 组件：**160**
- 差距总数：**979** 条（严重 **32** / 中等 **174** / 轻微 **606**）
- 组件总体评级：严重 **13** / 中等 **81** / 轻微 **66**
- 严重差距至少包括：可访问性断链、原生入口布局/分隔线消失、交互状态被覆盖、拖动/焦点链路缺失、进度条不可见等。
- 其中一部分严重项只发生在演示页或原生 Web Components 入口（例如 `BackToTop` 演示定位、`RoundedIconButton` 演示的可访问名、`List`/`Timeline` 原生结构）；具体影响范围以各组件报告的“当前实现/用户可见影响”为准。

## 结论

当前不能称为“全部对齐”。160 个组件里，13 个总体判为严重、81 个中等、66 个轻微；记录到 **979** 条具体差距，其中 **32** 条严重、**174** 条中等、**606** 条轻微。

最影响用户的第一梯队是：

1. 直接看不见的功能：`Loader` 确定进度条宽度为 0；`Combobox` 面板不定位；`Avatar` / `AvatarSwitcher` 图片与 fallback 同时占位；原生 `List` / `Timeline` 结构失效。
2. 交互链路断裂：`ToastProvider` 没有划走手势和完整的 F6/Tab/Escape 焦点链；`Drawer` 不能拖动关闭；`Tooltip` 没有常驻 `aria-describedby`；`TagInput` 删除后焦点掉到 body。
3. 状态/主题回归：`Slider` 拖动会跳值；`BracketTitle` 默认字号被全局重置吃掉；`RoundedButton` / `RoundedIconButton` 暗色焦点环错误；`Toolbar` / `ToolbarToggle` 按下态被 hover 覆盖。
4. 原生 Web Components 入口的复合结构：`List`、`Timeline`、`Table` 等子组件宿主与父级选择器不匹配，需单独修。

## 建议修复顺序

1. 先修严重项和原生入口结构回归，避免用户直接看到坏布局或无法操作。
2. 再修焦点、ARIA、拖动、键盘链，跑真实浏览器与读屏复核。
3. 然后处理中等的主题、状态覆盖和像素级排版。
4. 最后清理轻微项、演示覆盖和测试断言，并重新跑 `typecheck` / `test` / `build` / `audit`。

> 本报告的证据来自静态源码、Storybook 故事和参考 browser-check；标为“需浏览器截图确认”的条目还没有完成真实像素对照。修完后必须再做一轮 6106 / 6206 截图和交互复核，才能称像素级 1:1。

## 严重项（全部）

| # | 组件 | 缺口 |
|---|------|------|
| 1 | [form/Combobox](#audit-form-combobox) | 面板没有锚点，popper 不跟随外框 |
| 2 | [form/Combobox](#audit-form-combobox) | 多选小块不能聚焦，也没有 ←/→ 与块上退格 |
| 3 | [form/Combobox](#audit-form-combobox) | strong 面板里未选中项的键盘高亮变成黄底浅字 |
| 4 | [form/Slider](#audit-form-slider) | 指针拖动/点击的坐标基准是整个组件根，不是轨道；`show-value` 时右侧数值列也被算进宽度 |
| 5 | [form/TagInput](#audit-form-taginput) | 删除时“被删小块原地淡出、其余小块和输入框滑位、换行时外框高度收缩”三件事没有实现 |
| 6 | [form/TagInput](#audit-form-taginput) | 键盘删除小块后，焦点落到正在退场的那一个上，200ms 后掉到 `body` |
| 7 | [form/Textarea](#audit-form-textarea) | 高对比模式下，outline 聚焦的 `::before` 变成整块 Highlight，遮住正文 |
| 8 | [feedback/Loader](#audit-feedback-loader) | 确定进度的黄色填充没有宽度，`scaleX` 乘在 0 宽度上，任何进度都看不见 |
| 9 | [feedback/ToastProvider](#audit-feedback-toastprovider) | 整套划走手势缺失：没有按下/移动/松开监听，没有跟手位移，没有 40px 阈值，没有往下/往右两个方向，也没有拖动时禁止选中文字 |
| 10 | [overlay/Drawer](#audit-overlay-drawer) | 三个方向都不能拖动关闭（右/左/下），底部把手不可拖 |
| 11 | [overlay/Tooltip](#audit-overlay-tooltip) | 触发元素没有常驻的 `aria-describedby` 描述，关闭时读屏完全拿不到提示文字 |
| 12 | [display/Avatar](#audit-display-avatar) | 图片加载成功后，fallback 没有退出布局；图片和首字同时作为 flex 子项参与排版 |
| 13 | [display/AvatarSwitcher](#audit-display-avatarswitcher) | 有图头像的 fallback 没有退出布局，`<img>` 和首字同时作为 flex 子项参与排版 |
| 14 | [display/List](#audit-display-list) | 原生 Web Components 入口下，默认 `plain` 列表的所有行间分隔线消失，`<ul>` 的直接子元素变成自定义元素宿主 |
| 15 | [display/Timeline](#audit-display-timeline) | 原生自定义元素入口下，`:last-child` 对每个条目都成立，所有竖轴都被隐藏、所有条目下距都归零 |
| 16 | [display/Toolbar](#audit-display-toolbar) | 按下开关钮 / 打开菜单的触发钮，悬停或按住时反转填充被 hover / active 覆盖 |
| 17 | [display/ToolbarToggle](#audit-display-toolbartoggle) | 按下态在 hover / active 时丢失反转填充 |
| 18 | [navigation/BackToTop](#audit-navigation-backtotop) | “在滚动容器里”的示例与用法注释照搬 Tailwind 定位类，但当前库没有 `.absolute/.right-3/.bottom-3`，容器内按钮实际仍是 `fixed` |
| 19 | [navigation/SideRail](#audit-navigation-siderail) | `#action` 槽没有向 `NavAction` 提供展开/收起的布局上下文 |
| 20 | [navigation/SideRailSubItem](#audit-navigation-siderailsubitem) | 展开态整行样式重复落到 `<li>` 和可点控件，缩进翻倍 |
| 21 | [navigation/SideRailSubItem](#audit-navigation-siderailsubitem) | 当前项的 3px 粗条不在引线上 |
| 22 | [motif/BracketTitle](#audit-motif-brackettitle) | 默认字号 / 字重被全局 `h1–h6` 重置覆盖：`:where()` 零特异性导致组件默认值输给元素选择器 |
| 23 | [game/BannerAlert](#audit-game-banneralert) | 异步忙碌时没有把焦点留在面板，也没有在否决后恢复动作按钮 |
| 24 | [game/FullWidthAlert](#audit-game-fullwidthalert) | 长正文滚动区的 ARIA/键盘入口在 trigger 打开后不生效 |
| 25 | [game/ItemCard](#audit-game-itemcard) | 三种底纹的官方纹理与亮/暗/反转三套资源未对齐 |
| 26 | [game/ItemCard](#audit-game-itemcard) | 稀有度 1–6 的底边装饰图被 3px 色线替代 |
| 27 | [game/ItemHoverCard](#audit-game-itemhovercard) | 焦点进入面板后，ARIA 从真正触发的子元素被移到不可聚焦的 wrapper span |
| 28 | [game/ItemHoverCard](#audit-game-itemhovercard) | 关闭后的焦点归还策略不完整：错子元素、禁用元素、无回退链 |
| 29 | [game/ItemIcon](#audit-game-itemicon) | `#image` 槽内容拿到的图层类名没有样式，叠图布局失效 |
| 30 | [game/RoundedIconButton](#audit-game-roundediconbutton) | 演示页 5 个按钮的可访问名丢失；`aria-label` 没有类型约束 |
| 31 | [game/RoundedIconButton](#audit-game-roundediconbutton) | 深色主题下焦点环固定在近黑色 |
| 32 | [game/RoundedSelect](#audit-game-roundedselect) | 当前值是 `hidden` 选项时，触发器丢标签，表单也丢值 |

## 中等项（全部）

| # | 组件 | 缺口 |
|---|------|------|
| 1 | [action/IconButton](#audit-action-iconbutton) | `inverse` 按钮在它打开的菜单/展开条仍开着时，不保持墨底 |
| 2 | [form/Calendar](#audit-form-calendar) | 星期表头没有居中：每个“一 / 二 / 三…”贴在 40px 格子的左缘 |
| 3 | [form/Calendar](#audit-form-calendar) | 日期格没有显式清零浏览器给 `<button>` 的 UA 圆角，选中块、悬停块和区间带可能不是直角 |
| 4 | [form/Checkbox](#audit-form-checkbox) | 高对比模式下菱形选中/半选没有系统色实心填充 |
| 5 | [form/Checkbox](#audit-form-checkbox) | 禁用半选仍保留反转描边和底色 |
| 6 | [form/Checkbox](#audit-form-checkbox) | 菱形半选把短横一起隐藏了 |
| 7 | [form/Checkbox](#audit-form-checkbox) | hover 覆盖已选、半选和错误描边 |
| 8 | [form/Checkbox](#audit-form-checkbox) | 直接传入的 `aria-describedby` 被组件覆盖丢失 |
| 9 | [form/Combobox](#audit-form-combobox) | strong + 多选：选中行被铺成黄底 |
| 10 | [form/Combobox](#audit-form-combobox) | 普通多选中，已选项被键盘高亮时没有底色 |
| 11 | [form/Combobox](#audit-form-combobox) | 错误态聚焦时墨线盖住红色底边，错误色消失 |
| 12 | [form/Combobox](#audit-form-combobox) | 加载状态区只在 loading 时创建，读屏实时区不稳定 |
| 13 | [form/Combobox](#audit-form-combobox) | Portal 主题只抄字面值，inverse 反色带会抄错 |
| 14 | [form/Combobox](#audit-form-combobox) | 强制色模式下 outline 聚焦把整块填成 Highlight，且所有外框多一圈 Canvas |
| 15 | [form/DatePicker](#audit-form-datepicker) | 面板把键盘焦点循环锁在内部，Tab / Shift+Tab 出不去；参考是非模态，焦点可以移出，移出后关闭 |
| 16 | [form/DatePicker](#audit-form-datepicker) | 浮层没有把触发处的 `data-theme` / `data-choice` 带到 body 下 |
| 17 | [form/DatePicker](#audit-form-datepicker) | 错误态和禁用态的外框仍响应悬停，边线被 `ink-secondary` 覆盖 |
| 18 | [form/DatePicker](#audit-form-datepicker) | 错误态聚焦/打开时，2px 墨水线正好盖住 danger 底线；参考错误态不画这条擦出线 |
| 19 | [form/DatePicker](#audit-form-datepicker) | 默认在下方打开时，面板进场位移方向相反；左右侧翻出时也没有横向位移 |
| 20 | [form/Field](#audit-form-field) | 错误说明与帮助文字的上下顺序相反 |
| 21 | [form/Field](#audit-form-field) | `label` / `help` / `error` 只接受字符串 |
| 22 | [form/Field](#audit-form-field) | 错误退场被新错误打断时，当前会重新挂载并从 0 高度展开 |
| 23 | [form/FileItem](#audit-form-fileitem) | `as` 路由链接形态：链接元素收不到 `to` / `data-*` 等额外属性 |
| 24 | [form/Select](#audit-form-select) | 深色（strong）面板里非选中项的高亮用了按压黄，不是 5% 墨色提亮；当前项被聚焦时还会被高亮规则盖成按压黄 |
| 25 | [form/Select](#audit-form-select) | 多选 + strong 面板时，已选行被整行铺黄底 |
| 26 | [form/Select](#audit-form-select) | 面板打开时不锁页面滚动 |
| 27 | [form/Select](#audit-form-select) | 多选 listbox 没有 `aria-multiselectable` |
| 28 | [form/Select](#audit-form-select) | 全局“菱形表单符号”开关在 Select 里完全失效：多选小方格没有菱形样式，Portal 也不复制 `data-choice` |
| 29 | [form/Select](#audit-form-select) | 悬停会覆盖错误态/禁用态的边框颜色 |
| 30 | [form/Select](#audit-form-select) | 高对比模式下 strong 面板当前项没有系统“选中”竖条 |
| 31 | [form/SelectItem](#audit-form-selectitem) | `strong` 面板的高亮色不是 5% 墨色，而且会盖掉当前项的 `action` 底 |
| 32 | [form/SelectItem](#audit-form-selectitem) | `strong` + 多选时，已选行被画成整行黄底墨字，等于把单选当前项样式套到多选 |
| 33 | [form/SelectItem](#audit-form-selectitem) | 高对比模式 `strong` 当前项缺少系统 `Highlight` 左竖条 |
| 34 | [form/SelectItem](#audit-form-selectitem) | 全局 `data-choice="diamond"` 在 `SelectItem` 不生效：多选小方格仍是方形，Portal 也不携带 `data-choice` |
| 35 | [form/Slider](#audit-form-slider) | 数值输出和刻度也落在拖动热区里：点右侧数字、点刻度文字或轨道下方空白都会改值 |
| 36 | [form/Slider](#audit-form-slider) | 拖动不补偿抓握偏移；从 12px 宽拇指的边缘抓起会先跳一格 |
| 37 | [form/Slider](#audit-form-slider) | 区间滑块的 Home/End 作用在错误拇指上，也不会停在相邻拇指前一步 |
| 38 | [form/Slider](#audit-form-slider) | 区间滑块可以互相穿过；参考固定了 `thumbCollisionBehavior="none"` |
| 39 | [form/Slider](#audit-form-slider) | 两个拇指重叠/相等时没有活跃层级，后一个永远盖住前一个 |
| 40 | [form/Slider](#audit-form-slider) | `<output>` 没有 `aria-live="off"`，也没有 `for` 关联到滑块 |
| 41 | [form/Switch](#audit-form-switch) | 双标签“关”态 hover 轨道颜色错误：应为反转块实色，实际变成 `ink-tertiary` 中灰 |
| 42 | [form/TagInput](#audit-form-taginput) | 错误态和只读态仍然画聚焦墨线；只读 + 错误时红色边线被只读规则覆盖 |
| 43 | [form/Textarea](#audit-form-textarea) | 错误态聚焦时仍画墨色擦线，红线被盖 |
| 44 | [form/Textarea](#audit-form-textarea) | 只读与错误/禁用组合时，透明边框覆盖红/灰边框 |
| 45 | [form/Textarea](#audit-form-textarea) | 高对比模式的边线策略与参考相反：所有框先强制 Canvas，只读反而透明 |
| 46 | [form/Textarea](#audit-form-textarea) | 显式 `disabled` / `invalid` / `required` / `id` 只在 setup 读一次，动态变化不更新 |
| 47 | [form/Textarea](#audit-form-textarea) | 参考的 `defaultValue` / 原生 `value` 写法不生效 |
| 48 | [form/Textarea](#audit-form-textarea) | 内部 `<textarea>` 没有暴露给父组件 |
| 49 | [feedback/CompletionBanner](#audit-feedback-completionbanner) | 标题与说明没有按字阶取行高 |
| 50 | [feedback/CompletionBanner](#audit-feedback-completionbanner) | `animate` 从 `false` 切到 `true` 后不再开始观察视口 |
| 51 | [feedback/Countdown](#audit-feedback-countdown) | 服务端渲染会在 setup 阶段直接访问 `window` |
| 52 | [feedback/Skeleton](#audit-feedback-skeleton) | 使用方 `class` 无法覆盖默认尺寸与背景，文档承诺的“尺寸由 class 给”不成立 |
| 53 | [feedback/SplashScreen](#audit-feedback-splashscreen) | 多了一段参考没有的分段入场：底图淡入、标志/微标组向下 8px 淡入、进度条延迟 220ms 才出现 |
| 54 | [feedback/ToastProvider](#audit-feedback-toastprovider) | 拖动回弹的 `transform` 过渡缺失：当前只给 opacity 和 translate 配了过渡 |
| 55 | [feedback/ToastProvider](#audit-feedback-toastprovider) | 没有 Escape 关闭：焦点在提示里时按 Esc 无反应 |
| 56 | [feedback/ToastProvider](#audit-feedback-toastprovider) | 提示本身不在普通 Tab 顺序里，F6 的落点也与参考不同：参考 F6 落到 region，再 Tab 才到提示；当前 F6 直接落到提示（`tabindex=-1`） |
| 57 | [feedback/ToastProvider](#audit-feedback-toastprovider) | 关闭提示后不归还焦点：当前直接把节点从数组里删掉，没有记住进入前的焦点 |
| 58 | [feedback/ToastProvider](#audit-feedback-toastprovider) | 扩展的 `max` 没有堆叠布局：`max > 1` 时多条提示完全重叠；`dismiss()` 不传 id 只关最新一条，而参考 `close()` 不传 id 是全部关闭 |
| 59 | [overlay/Dialog](#audit-overlay-dialog) | 不能自定义打开时的初始焦点，也不能关闭自动聚焦 |
| 60 | [overlay/Dialog](#audit-overlay-dialog) | 不能自定义关闭后的最终焦点 |
| 61 | [overlay/Drawer](#audit-overlay-drawer) | 拖动过程缺少跟手位移、遮罩联动变淡、拖动中过渡归零与禁止选中 |
| 62 | [overlay/Drawer](#audit-overlay-drawer) | `title` 可为空，缺省时对话框没有可访问名称 |
| 63 | [overlay/DropdownMenuCheckboxItem](#audit-overlay-dropdownmenucheckboxitem) | 禁用复选项被方向键跳过，键盘和读屏无法停在禁用项上 |
| 64 | [overlay/DropdownMenuRadioGroup](#audit-overlay-dropdownmenuradiogroup) | 禁用单选项被方向键跳过；整组禁用后无法用 ↑/↓ 在组内逐项浏览 |
| 65 | [overlay/DropdownMenuSub](#audit-overlay-dropdownmenusub) | 子菜单里按 Esc 关闭整棵菜单，而不是只收起这一级 |
| 66 | [overlay/HoverCard](#audit-overlay-hovercard) | 标题行高比参考紧 0.3 |
| 67 | [overlay/Popover](#audit-overlay-popover) | 无标题时 `aria-label` 不生效，面板仍被触发按钮命名 |
| 68 | [overlay/Popover](#audit-overlay-popover) | 有标题时用 `aria-label` 覆盖了标题关系，且标题元素不是 `<h2>` |
| 69 | [overlay/Popover](#audit-overlay-popover) | 键盘焦点被锁在面板内，Tab 不能移出，和参考“不锁焦点、焦点移出即关”相反 |
| 70 | [overlay/TooltipProvider](#audit-overlay-tooltipprovider) | 即时阶段会在“仍有一个提示可见”时被 400ms 计时器重置 |
| 71 | [overlay/TooltipProvider](#audit-overlay-tooltipprovider) | 相邻交接时旧提示仍播放 200ms 退场淡出，和新提示重叠 |
| 72 | [display/Accordion](#audit-display-accordion) | `ArrowUp/Down/Left/Right/Home/End` 会在标题之间移动焦点 |
| 73 | [display/AccordionItem](#audit-display-accordionitem) | 标题按钮上按 ↑/↓/Home/End 会移动焦点并阻止页面滚动 |
| 74 | [display/Carousel](#audit-display-carousel) | ARIA / SSR |
| 75 | [display/Carousel](#audit-display-carousel) | 切换 / ARIA |
| 76 | [display/Carousel](#audit-display-carousel) | 动效 / 交互 |
| 77 | [display/CarouselSlide](#audit-display-carouselslide) | keyed 重排（组件不卸载）后，幻灯片记录顺序不更新，`position` / `current` / `aria-label` 与实际 DOM 顺序脱节 |
| 78 | [display/ImageViewer](#audit-display-imageviewer) | 演示/使用方的 scoped `class` 命不中缩略图列表，参考里由 `className` 控制布局的能力在 Vue 侧失效 |
| 79 | [display/ImageViewer](#audit-display-imageviewer) | 关闭没有淡出，整层瞬间消失 |
| 80 | [display/ImageViewer](#audit-display-imageviewer) | 取景角在打开时先以满长出现，再缩回重画；落位时长与缓动也不对 |
| 81 | [display/ImageViewer](#audit-display-imageviewer) | 缩略图顺序由注册顺序决定，动态重排后幻灯片、名称、位置标签与实际 DOM 脱节 |
| 82 | [display/ItemSlot](#audit-display-itemslot) | `as` 路由链接只换标签，不把路由组件自己的 props（`to` 等）传给面层 |
| 83 | [display/ItemSlot](#audit-display-itemslot) | 选中角括号的动效时长与缓动不对 |
| 84 | [display/ListRow](#audit-display-listrow) | 未声明 `selected` 的普通按钮行也被读成“切换按钮”：所有按钮行都输出 `aria-pressed` |
| 85 | [display/ListRow](#audit-display-listrow) | `as` 不能直接承接路由库链接组件：只传 `href`，`to` 等属性落在外层 `<li>` 上 |
| 86 | [display/Panel](#audit-display-panel) | `PanelRows` / `PanelBody` 的内边距、`Panel` 的底色/描边无法被普通 class 覆盖；参考的 `className="px-0"` 在 Dialog/Drawer 里能去掉左右 16px |
| 87 | [display/ScheduleItem](#audit-display-scheduleitem) | 链接形态的长名称失去省略号 |
| 88 | [display/ScheduleItem](#audit-display-scheduleitem) | 路由链接只能通过 `as` 注入 `href`，不能保留组件自己的 `to` |
| 89 | [display/ScrollArea](#audit-display-scrollarea) | 布局 / 滚动条 |
| 90 | [display/Stat](#audit-display-stat) | `unit` / `delta` 插槽存在性被缓存，动态或原生晚到插槽不生效 |
| 91 | [display/Tab](#audit-display-tab) | 胶囊“选中 + 禁用”丢失选中底，文字落到透明底上 |
| 92 | [display/Tab](#audit-display-tab) | 真实鼠标在 `mousedown` 就切换，`click` 无法取消 |
| 93 | [display/Table](#audit-display-table) | `TableCell` 的 `white-space` / padding 不能被普通类覆盖，参考的 `whitespace-normal` / `py-6` 逃生口失效 |
| 94 | [display/TableHead](#audit-display-tablehead) | 可排序的首/末列表头多保留 1rem 单元格内边距 |
| 95 | [display/TableRow](#audit-display-tablerow) | 选中行 + `stickyFirstColumn` 悬停时，冻结的首格底色与整行不一致 |
| 96 | [display/TableRow](#audit-display-tablerow) | `detail` 为 `null` / `false` 时仍被当作“可展开” |
| 97 | [display/TabList](#audit-display-tablist) | 胶囊滑动底首次出现是 200ms 淡入，和选中胶囊的底色交接不同步 |
| 98 | [display/TabList](#audit-display-tablist) | 页签子项动态增删或重排后不重新测量滑动底 |
| 99 | [display/TabPanel](#audit-display-tabpanel) | 未选中的面板仍保留完整内容，参考只保留空的 hidden 容器 |
| 100 | [display/Tabs](#audit-display-tabs) | 再次点击/键盘激活已选中的页签仍会发出 `update:modelValue` |
| 101 | [display/Tabs](#audit-display-tabs) | 未选中的面板仍保留完整内容，参考只保留空的 `hidden` 容器 |
| 102 | [display/Tabs](#audit-display-tabs) | 动态增删或重排页签时，胶囊的滑动底不会重新测量 |
| 103 | [display/Term](#audit-display-term) | 多出虚线下划线 |
| 104 | [display/TocItem](#audit-display-tocitem) | 点击不能被外部拦截：没有 `onClick` prop，`pick()` 无条件执行 |
| 105 | [display/TocItem](#audit-display-tocitem) | `as` 只是换标签，不能把路由链接组件自己的 `to`/地址交给它；`href` 被强制绑定 |
| 106 | [display/Toolbar](#audit-display-toolbar) | 菜单打开时触发钮不会保持反转填充：当前只认 `data-popup-open`，但 Reka 只发 `data-state="open"` |
| 107 | [display/Toolbar](#audit-display-toolbar) | 高对比模式（forced-colors）下，按下 / 禁用按下的图标颜色没有改成系统色 |
| 108 | [display/ToolbarToggle](#audit-display-toolbartoggle) | 高对比模式按下态图标不跟随系统色 |
| 109 | [navigation/Breadcrumb](#audit-navigation-breadcrumb) | 自定义链接组件拿不到自己的 props，`as` 只透传 `href` |
| 110 | [navigation/BreadcrumbItem](#audit-navigation-breadcrumbitem) | 自定义链接组件拿不到自己的 props/事件（最典型是 RouterLink 的 `to`） |
| 111 | [navigation/NavAction](#audit-navigation-navaction) | 收起侧轨没有把主行动块切成 `stacked` |
| 112 | [navigation/NavAction](#audit-navigation-navaction) | 注入的 layout 不支持收起/展开时动态切换 |
| 113 | [navigation/NavMenu](#audit-navigation-navmenu) | 全屏菜单 Teleport 到 `body` 后，没有把触发处的局部主题/符号方案带过去 |
| 114 | [navigation/NavMenu](#audit-navigation-navmenu) | 打开时没有锁背景滚动 |
| 115 | [navigation/SideRail](#audit-navigation-siderail) | 根节点的尺寸/定位写死在 scoped 样式里，消费者传 class 无法覆盖 |
| 116 | [navigation/SideRailItem](#audit-navigation-siderailitem) | 路由链接变体和额外 props 到不了真正的控件 |
| 117 | [navigation/SideRailItem](#audit-navigation-siderailitem) | 收起浮层打开时，触发项不保持 `surface-muted` / `ink` |
| 118 | [navigation/SideRailItem](#audit-navigation-siderailitem) | 收起浮层没有参考的 clip-path 进出场动效 |
| 119 | [navigation/SideRailSub](#audit-navigation-siderailsub) | 收起态菜单打开时，触发项没有保持“打开”底色和墨色文字 |
| 120 | [navigation/SideRailSub](#audit-navigation-siderailsub) | 收起菜单没有进场动效；退场反而横向位移、收缩顶部细条 |
| 121 | [navigation/SideRailSubItem](#audit-navigation-siderailsubitem) | 悬停/键盘焦点的可交互底色只覆盖内层控件，不覆盖整行 |
| 122 | [navigation/SideRailSubItem](#audit-navigation-siderailsubitem) | 收起菜单态完全忽略 `as`（路由库链接组件） |
| 123 | [navigation/SideRailSubItem](#audit-navigation-siderailsubitem) | 展开态自定义链接属性落在 `<li>` 上，没交给链接控件 |
| 124 | [navigation/Steps](#audit-navigation-steps) | 步骤动态插入或重排后，序号/状态仍按组件挂载顺序计算，和 DOM 顺序不一致 |
| 125 | [motif/BracketTitle](#audit-motif-brackettitle) | `animate` 从 `false` 动态切到 `true` 后不再建立 `IntersectionObserver`，标题永久透明 |
| 126 | [motif/SectionTitle](#audit-motif-sectiontitle) | 从非 `standard` 或 `animate=false` 动态切到可入场状态后，观察器不会建立 |
| 127 | [game/AnimatedDialog](#audit-game-animateddialog) | 非模态 / 内嵌时无法关闭自动聚焦，也没有 `finalFocus` |
| 128 | [game/AnimatedDialog](#audit-game-animateddialog) | 触发处的 `data-choice` 和外层主题没有带进传送门 |
| 129 | [game/AnimatedDialog](#audit-game-animateddialog) | `modal=false` 时仍硬编码 `aria-modal="true"` |
| 130 | [game/AnimatedDialog](#audit-game-animateddialog) | 没有参考的 viewport 包装，尺寸和裁切不随容器 |
| 131 | [game/BannerAlert](#audit-game-banneralert) | `modal=false` 时仍硬编码 `aria-modal="true"` |
| 132 | [game/BannerAlert](#audit-game-banneralert) | 缺少 `initialFocus` / `finalFocus`，无法指定初始焦点或关闭后的焦点 |
| 133 | [game/BannerAlert](#audit-game-banneralert) | 缺少 `classNames`（backdrop/alert/content）和参考的遮罩类名 |
| 134 | [game/BannerAlert](#audit-game-banneralert) | 没有把弹层强制为亮色主题，也没有把触发处的 `data-choice` 带进传送门 |
| 135 | [game/BannerAlert](#audit-game-banneralert) | 双按钮行比内容区宽 16px，右侧按钮贴住卡片边缘 |
| 136 | [game/FullWidthAlert](#audit-game-fullwidthalert) | 缺少参考的 `data-theme="light"` 隔离 |
| 137 | [game/FullWidthAlert](#audit-game-fullwidthalert) | 滚动条不是参考的自定义细轨，也没有显隐动效 |
| 138 | [game/FullWidthAlert](#audit-game-fullwidthalert) | busy 时没有参考的焦点兜底、恢复和 Tab 守卫 |
| 139 | [game/FullWidthAlert](#audit-game-fullwidthalert) | `aria-modal` 固定 true，忽略 `modal=false` |
| 140 | [game/FullWidthAlert](#audit-game-fullwidthalert) | 按钮图标小于参考 |
| 141 | [game/FullWidthAlert](#audit-game-fullwidthalert) | 左下标志底图和横幅纹理被原创占位替换，且无图片变量/关闭开关 |
| 142 | [game/FullWidthAlert](#audit-game-fullwidthalert) | `classNames` 分层样式钩子缺失，内部类名也不兼容参考选择器 |
| 143 | [game/FullWidthAlert](#audit-game-fullwidthalert) | `initialFocus` / `finalFocus` 缺失 |
| 144 | [game/ItemCard](#audit-game-itemcard) | 稀有度卡底部多出参考没有的色晕 |
| 145 | [game/ItemCard](#audit-game-itemcard) | 选择卡/链接卡的水平定位与参考相反 |
| 146 | [game/ItemCard](#audit-game-itemcard) | 选择/链接外层没有 `fit-content`，长禁用原因/长库存名被卡片宽度截断 |
| 147 | [game/ItemCard](#audit-game-itemcard) | 参考公开的 `--ef-game-itemcard-*` 变量契约缺失 |
| 148 | [game/ItemCard](#audit-game-itemcard) | 亮色主题的键盘焦点环颜色不同 |
| 149 | [game/ItemHoverCard](#audit-game-itemhovercard) | 指针在宿主子元素之间移动会重置打开计时 |
| 150 | [game/ItemHoverCard](#audit-game-itemhovercard) | 160ms 关闭延迟内重新进入宿主不会取消关闭 |
| 151 | [game/ItemHoverCard](#audit-game-itemhovercard) | 文档捕获阶段的 ↓/Esc 抢在宿主内控件之前处理，不检查 `defaultPrevented` |
| 152 | [game/ItemHoverCard](#audit-game-itemhovercard) | 数据解析变空或宿主失效时关闭面板不归还焦点（共享层/异常数据场景） |
| 153 | [game/ItemHoverCard](#audit-game-itemhovercard) | `rootRef` 语义与参考不同，空/晚挂载根的范围不受限（仅直接使用 Layer；ItemHoverCard 已省略 rootRef） |
| 154 | [game/ItemHoverCardLayer](#audit-game-itemhovercardlayer) | 进入 180ms 内移出宿主，卡片仍会打开（闪卡） |
| 155 | [game/ItemHoverCardLayer](#audit-game-itemhovercardlayer) | 从面板跨 8px 间隙回到宿主，待关不取消 |
| 156 | [game/ItemHoverCardLayer](#audit-game-itemhovercardlayer) | 只检查宿主自身，不跟踪实际指针/焦点目标；子元素禁用或移除不关闭 |
| 157 | [game/ItemHoverCardLayer](#audit-game-itemhovercardlayer) | 键盘监听在 document 捕获层，且不检查 `defaultPrevented` |
| 158 | [game/ItemHoverCardLayer](#audit-game-itemhovercardlayer) | 切换宿主 / 新宿主解析为空时，旧宿主 ARIA 不清理 |
| 159 | [game/ItemHoverCardLayer](#audit-game-itemhovercardlayer) | `className` 落点错误；`width` 与 `style.width` 优先级相反；缺 positioner 类名 |
| 160 | [game/ItemIcon](#audit-game-itemicon) | `#image` 槽拿不到 `fallback`，主图在适配器里加载失败时组件无法回退 |
| 161 | [game/ItemIcon](#audit-game-itemicon) | 原生自定义元素下 `class`/`style` 尺寸不落到根 `<span>` |
| 162 | [game/ItemTooltipCard](#audit-game-itemtooltipcard) | 标题带纹理与参考官方纹理不一致 |
| 163 | [game/ItemTooltipCard](#audit-game-itemtooltipcard) | 正文底图不是参考的九宫格 `detail.png` |
| 164 | [game/ItemTooltipCard](#audit-game-itemtooltipcard) | `linkAs` 不等价于参考 `renderLink`，直接传 RouterLink 不成立 |
| 165 | [game/RoundedIconButton](#audit-game-roundediconbutton) | 纹理从官方 75×75 PNG 换成 CSS 等高线，纹样不同 |
| 166 | [game/RoundedSelect](#audit-game-roundedselect) | `disabled` 与 `open` 同时为真时仍会展开；受控打开后无法关闭 |
| 167 | [game/RoundedSelect](#audit-game-roundedselect) | 开合动画把镜像触发器一起压扁 |
| 168 | [game/RoundedSelect](#audit-game-roundedselect) | 滚动条是原生常显，不是参考的 12px 细轨 |
| 169 | [game/RoundedSelect](#audit-game-roundedselect) | 打开时点击触发器下半部不切换/关闭 |
| 170 | [game/RoundedSelect](#audit-game-roundedselect) | 选项的可访问名丢掉 left/right 内容 |
| 171 | [game/RoundedSelect](#audit-game-roundedselect) | 非模态语义没有对齐：外部内容被 aria-hidden，Tab 被拦截 |
| 172 | [game/RoundedSwitch](#audit-game-roundedswitch) | Field 的 label / help / error 没有接到开关 |
| 173 | [game/RoundedSwitch](#audit-game-roundedswitch) | Field 的 disabled / required 没有继承 |
| 174 | [game/RoundedSwitch](#audit-game-roundedswitch) | 禁用且带 `name` 时仍然提交值 |

## 组件索引

| 类别 | 组件 | 总体 | 严重/中等/轻微 | 差距数 |
| --- | --- | --- | --- | --- |
| action | [Button](#audit-action-button) | 中等 | 0/0/0 | 11 |
| action | [ButtonGroup](#audit-action-buttongroup) | 轻微 | 0/0/6 | 6 |
| action | [IconButton](#audit-action-iconbutton) | 中等 | 0/1/6 | 7 |
| form | [Calendar](#audit-form-calendar) | 中等 | 0/2/4 | 6 |
| form | [Checkbox](#audit-form-checkbox) | 中等 | 0/5/6 | 11 |
| form | [Combobox](#audit-form-combobox) | 严重 | 3/6/5 | 14 |
| form | [DatePicker](#audit-form-datepicker) | 中等 | 0/5/5 | 10 |
| form | [DateRangePicker](#audit-form-daterangepicker) | 中等 | 0/0/5 | 9 |
| form | [Field](#audit-form-field) | 中等 | 0/3/4 | 7 |
| form | [FileItem](#audit-form-fileitem) | 中等 | 0/1/4 | 5 |
| form | [FileUpload](#audit-form-fileupload) | 轻微 | 0/0/1 | 5 |
| form | [FilterChip](#audit-form-filterchip) | 轻微 | 0/0/3 | 3 |
| form | [Input](#audit-form-input) | 中等 | 0/0/0 | 8 |
| form | [OtpInput](#audit-form-otpinput) | 中等 | 0/0/0 | 9 |
| form | [Radio](#audit-form-radio) | 轻微 | 0/0/0 | 4 |
| form | [RadioGroup](#audit-form-radiogroup) | 轻微 | 0/0/6 | 6 |
| form | [ResourceChip](#audit-form-resourcechip) | 轻微 | 0/0/2 | 2 |
| form | [Segment](#audit-form-segment) | 轻微 | 0/0/4 | 4 |
| form | [SegmentedControl](#audit-form-segmentedcontrol) | 中等 | 0/0/0 | 8 |
| form | [Select](#audit-form-select) | 中等 | 0/7/7 | 14 |
| form | [SelectGroup](#audit-form-selectgroup) | 轻微 | 0/0/2 | 2 |
| form | [SelectItem](#audit-form-selectitem) | 中等 | 0/4/3 | 7 |
| form | [SelectSeparator](#audit-form-selectseparator) | 轻微 | 0/0/3 | 3 |
| form | [Slider](#audit-form-slider) | 严重 | 1/6/7 | 14 |
| form | [Stepper](#audit-form-stepper) | 中等 | 0/0/0 | 7 |
| form | [Switch](#audit-form-switch) | 中等 | 0/1/4 | 5 |
| form | [TagInput](#audit-form-taginput) | 严重 | 2/1/8 | 11 |
| form | [Textarea](#audit-form-textarea) | 中等 | 1/6/3 | 10 |
| feedback | [Alert](#audit-feedback-alert) | 轻微 | 0/0/6 | 6 |
| feedback | [Badge](#audit-feedback-badge) | 轻微 | 0/0/5 | 5 |
| feedback | [CompletionBanner](#audit-feedback-completionbanner) | 中等 | 0/2/5 | 7 |
| feedback | [Countdown](#audit-feedback-countdown) | 中等 | 0/1/4 | 5 |
| feedback | [EmptyState](#audit-feedback-emptystate) | 轻微 | 0/0/4 | 4 |
| feedback | [Loader](#audit-feedback-loader) | 严重 | 1/0/1 | 2 |
| feedback | [Marquee](#audit-feedback-marquee) | 轻微 | 0/0/7 | 7 |
| feedback | [Progress](#audit-feedback-progress) | 轻微 | 0/0/2 | 2 |
| feedback | [ProgressRing](#audit-feedback-progressring) | 轻微 | 0/0/4 | 4 |
| feedback | [RecIndicator](#audit-feedback-recindicator) | 轻微 | 0/0/1 | 1 |
| feedback | [ScrollHint](#audit-feedback-scrollhint) | 轻微 | 0/0/4 | 4 |
| feedback | [Skeleton](#audit-feedback-skeleton) | 中等 | 0/1/2 | 3 |
| feedback | [Spinner](#audit-feedback-spinner) | 轻微 | 0/0/5 | 5 |
| feedback | [SplashScreen](#audit-feedback-splashscreen) | 中等 | 0/1/1 | 2 |
| feedback | [ToastProvider](#audit-feedback-toastprovider) | 严重 | 1/5/3 | 9 |
| overlay | [ContextMenu](#audit-overlay-contextmenu) | 中等 | 0/0/0 | 10 |
| overlay | [Dialog](#audit-overlay-dialog) | 中等 | 0/2/4 | 6 |
| overlay | [DialogClose](#audit-overlay-dialogclose) | 轻微 | 0/0/5 | 5 |
| overlay | [Drawer](#audit-overlay-drawer) | 严重 | 1/2/1 | 4 |
| overlay | [DropdownMenu](#audit-overlay-dropdownmenu) | 中等 | 0/0/0 | 8 |
| overlay | [DropdownMenuCheckboxItem](#audit-overlay-dropdownmenucheckboxitem) | 中等 | 0/1/3 | 4 |
| overlay | [DropdownMenuGroup](#audit-overlay-dropdownmenugroup) | 轻微 | 0/0/3 | 3 |
| overlay | [DropdownMenuItem](#audit-overlay-dropdownmenuitem) | 中等 | 0/0/0 | 5 |
| overlay | [DropdownMenuRadioGroup](#audit-overlay-dropdownmenuradiogroup) | 中等 | 0/1/2 | 3 |
| overlay | [DropdownMenuRadioItem](#audit-overlay-dropdownmenuradioitem) | 中等 | 0/0/0 | 7 |
| overlay | [DropdownMenuSeparator](#audit-overlay-dropdownmenuseparator) | 轻微 | 0/0/3 | 3 |
| overlay | [DropdownMenuSub](#audit-overlay-dropdownmenusub) | 中等 | 0/1/6 | 7 |
| overlay | [FlyoutBar](#audit-overlay-flyoutbar) | 中等 | 0/0/0 | 0 |
| overlay | [FlyoutBarItem](#audit-overlay-flyoutbaritem) | 中等 | 0/0/0 | 6 |
| overlay | [HoverCard](#audit-overlay-hovercard) | 中等 | 0/1/9 | 10 |
| overlay | [Popover](#audit-overlay-popover) | 中等 | 0/3/8 | 11 |
| overlay | [PopoverClose](#audit-overlay-popoverclose) | 轻微 | 0/0/3 | 3 |
| overlay | [Tooltip](#audit-overlay-tooltip) | 中等 | 1/0/0 | 6 |
| overlay | [TooltipProvider](#audit-overlay-tooltipprovider) | 中等 | 0/2/1 | 3 |
| display | [Accordion](#audit-display-accordion) | 中等 | 0/1/6 | 7 |
| display | [AccordionItem](#audit-display-accordionitem) | 中等 | 0/1/5 | 6 |
| display | [Avatar](#audit-display-avatar) | 严重 | 1/0/2 | 3 |
| display | [AvatarSwitcher](#audit-display-avatarswitcher) | 严重 | 1/0/0 | 9 |
| display | [AvatarSwitcherItem](#audit-display-avatarswitcheritem) | 轻微 | 0/0/1 | 2 |
| display | [Carousel](#audit-display-carousel) | 轻微 | 0/3/3 | 6 |
| display | [CarouselSlide](#audit-display-carouselslide) | 中等 | 0/1/5 | 6 |
| display | [DataRow](#audit-display-datarow) | 中等 | 0/0/0 | 6 |
| display | [DataRowList](#audit-display-datarowlist) | 轻微 | 0/0/3 | 3 |
| display | [ImageViewer](#audit-display-imageviewer) | 中等 | 0/4/6 | 10 |
| display | [ImageViewerItem](#audit-display-imagevieweritem) | 轻微 | 0/0/7 | 7 |
| display | [ItemGrid](#audit-display-itemgrid) | 轻微 | 0/0/8 | 8 |
| display | [ItemSlot](#audit-display-itemslot) | 中等 | 0/2/6 | 8 |
| display | [Kbd](#audit-display-kbd) | 轻微 | 0/0/7 | 7 |
| display | [List](#audit-display-list) | 轻微 | 1/0/3 | 4 |
| display | [ListRow](#audit-display-listrow) | 中等 | 0/2/4 | 6 |
| display | [MediaCard](#audit-display-mediacard) | 中等 | 0/0/0 | 7 |
| display | [Panel](#audit-display-panel) | 轻微 | 0/1/3 | 4 |
| display | [PanelBody](#audit-display-panelbody) | 轻微 | 0/0/3 | 3 |
| display | [PanelHeader](#audit-display-panelheader) | 轻微 | 0/0/4 | 4 |
| display | [PanelRow](#audit-display-panelrow) | 轻微 | 0/0/1 | 1 |
| display | [PanelRows](#audit-display-panelrows) | 轻微 | 0/0/2 | 2 |
| display | [PlayButton](#audit-display-playbutton) | 轻微 | 0/0/1 | 5 |
| display | [PlayMark](#audit-display-playmark) | 轻微 | 0/0/4 | 4 |
| display | [RollingNumber](#audit-display-rollingnumber) | 轻微 | 0/0/4 | 4 |
| display | [Schedule](#audit-display-schedule) | 轻微 | 0/0/6 | 6 |
| display | [ScheduleItem](#audit-display-scheduleitem) | 中等 | 0/2/5 | 7 |
| display | [ScheduleTrack](#audit-display-scheduletrack) | 轻微 | 0/0/7 | 7 |
| display | [ScrollArea](#audit-display-scrollarea) | 中等 | 0/1/8 | 9 |
| display | [Sparkline](#audit-display-sparkline) | 轻微 | 0/0/3 | 8 |
| display | [Stat](#audit-display-stat) | 中等 | 0/1/6 | 7 |
| display | [Tab](#audit-display-tab) | 中等 | 0/2/3 | 5 |
| display | [Table](#audit-display-table) | 中等 | 0/1/9 | 10 |
| display | [TableBody](#audit-display-tablebody) | 轻微 | 0/0/4 | 5 |
| display | [TableCell](#audit-display-tablecell) | 轻微 | 0/0/5 | 5 |
| display | [TableExpander](#audit-display-tableexpander) | 轻微 | 0/0/4 | 4 |
| display | [TableHead](#audit-display-tablehead) | 中等 | 0/1/2 | 3 |
| display | [TableHeaderCell](#audit-display-tableheadercell) | 中等 | 0/0/2 | 4 |
| display | [TableRow](#audit-display-tablerow) | 中等 | 0/2/5 | 7 |
| display | [TabList](#audit-display-tablist) | 中等 | 0/2/3 | 5 |
| display | [TabPanel](#audit-display-tabpanel) | 中等 | 0/1/2 | 3 |
| display | [Tabs](#audit-display-tabs) | 中等 | 0/3/6 | 9 |
| display | [Tag](#audit-display-tag) | 轻微 | 0/0/5 | 5 |
| display | [TagPair](#audit-display-tagpair) | 轻微 | 0/0/2 | 2 |
| display | [Term](#audit-display-term) | 中等 | 0/1/3 | 4 |
| display | [Timeline](#audit-display-timeline) | 轻微 | 1/0/3 | 4 |
| display | [TimelineItem](#audit-display-timelineitem) | 轻微 | 0/0/7 | 7 |
| display | [Toc](#audit-display-toc) | 轻微 | 0/0/4 | 4 |
| display | [TocItem](#audit-display-tocitem) | 中等 | 0/2/3 | 5 |
| display | [Toolbar](#audit-display-toolbar) | 中等 | 1/2/5 | 8 |
| display | [ToolbarButton](#audit-display-toolbarbutton) | 中等 | 0/0/0 | 8 |
| display | [ToolbarGroup](#audit-display-toolbargroup) | 轻微 | 0/0/4 | 4 |
| display | [ToolbarSeparator](#audit-display-toolbarseparator) | 轻微 | 0/0/2 | 2 |
| display | [ToolbarToggle](#audit-display-toolbartoggle) | 严重 | 1/1/3 | 5 |
| display | [ToolbarToggleGroup](#audit-display-toolbartogglegroup) | 中等 | 0/0/3 | 8 |
| navigation | [BackToTop](#audit-navigation-backtotop) | 中等 | 1/0/5 | 6 |
| navigation | [Breadcrumb](#audit-navigation-breadcrumb) | 中等 | 0/1/2 | 3 |
| navigation | [BreadcrumbItem](#audit-navigation-breadcrumbitem) | 中等 | 0/1/3 | 4 |
| navigation | [DashIndicator](#audit-navigation-dashindicator) | 轻微 | 0/0/3 | 3 |
| navigation | [NavAction](#audit-navigation-navaction) | 中等 | 0/2/7 | 9 |
| navigation | [Navigator](#audit-navigation-navigator) | 轻微 | 0/0/7 | 7 |
| navigation | [NavMenu](#audit-navigation-navmenu) | 中等 | 0/2/5 | 7 |
| navigation | [NavMenuItem](#audit-navigation-navmenuitem) | 轻微 | 0/0/4 | 4 |
| navigation | [PageHeader](#audit-navigation-pageheader) | 轻微 | 0/0/9 | 9 |
| navigation | [PageHeaderBack](#audit-navigation-pageheaderback) | 轻微 | 0/0/3 | 3 |
| navigation | [Pagination](#audit-navigation-pagination) | 轻微 | 0/0/4 | 4 |
| navigation | [SideRail](#audit-navigation-siderail) | 中等 | 1/1/2 | 4 |
| navigation | [SideRailGroup](#audit-navigation-siderailgroup) | 轻微 | 0/0/5 | 5 |
| navigation | [SideRailItem](#audit-navigation-siderailitem) | 中等 | 0/3/3 | 6 |
| navigation | [SideRailSub](#audit-navigation-siderailsub) | 中等 | 0/2/4 | 6 |
| navigation | [SideRailSubItem](#audit-navigation-siderailsubitem) | 严重 | 2/3/4 | 9 |
| navigation | [Step](#audit-navigation-step) | 轻微 | 0/0/5 | 5 |
| navigation | [Steps](#audit-navigation-steps) | 轻微 | 0/1/6 | 7 |
| navigation | [TopBar](#audit-navigation-topbar) | 中等 | 0/0/3 | 6 |
| motif | [BracketTitle](#audit-motif-brackettitle) | 严重 | 1/1/2 | 4 |
| motif | [CornerBrackets](#audit-motif-cornerbrackets) | 中等 | 0/0/2 | 2 |
| motif | [GhostText](#audit-motif-ghosttext) | 轻微 | 0/0/7 | 7 |
| motif | [Hatch](#audit-motif-hatch) | 轻微 | 0/0/6 | 6 |
| motif | [HazardStripe](#audit-motif-hazardstripe) | 轻微 | 0/0/4 | 4 |
| motif | [RegistrationStrip](#audit-motif-registrationstrip) | 轻微 | 0/0/2 | 4 |
| motif | [SectionTitle](#audit-motif-sectiontitle) | 中等 | 0/1/5 | 6 |
| motif | [Texture](#audit-motif-texture) | 轻微 | 0/0/4 | 4 |
| motif | [TickRing](#audit-motif-tickring) | 轻微 | 0/0/4 | 4 |
| motif | [Viewfinder](#audit-motif-viewfinder) | 轻微 | 0/0/3 | 3 |
| game | [AnimatedDialog](#audit-game-animateddialog) | 中等 | 0/4/6 | 10 |
| game | [BannerAlert](#audit-game-banneralert) | 中等 | 1/5/8 | 14 |
| game | [EndfieldSplashScreen](#audit-game-endfieldsplashscreen) | 中等 | 0/0/5 | 11 |
| game | [FullWidthAlert](#audit-game-fullwidthalert) | 严重 | 1/8/3 | 12 |
| game | [ItemCard](#audit-game-itemcard) | 严重 | 2/5/4 | 11 |
| game | [ItemHoverCard](#audit-game-itemhovercard) | 中等 | 2/5/6 | 13 |
| game | [ItemHoverCardLayer](#audit-game-itemhovercardlayer) | 中等 | 0/6/5 | 11 |
| game | [ItemIcon](#audit-game-itemicon) | 中等 | 1/2/4 | 7 |
| game | [ItemTooltipCard](#audit-game-itemtooltipcard) | 中等 | 0/3/5 | 8 |
| game | [RoundedButton](#audit-game-roundedbutton) | 中等 | 0/0/6 | 10 |
| game | [RoundedIconButton](#audit-game-roundediconbutton) | 中等 | 2/1/7 | 10 |
| game | [RoundedSelect](#audit-game-roundedselect) | 中等 | 1/6/7 | 14 |
| game | [RoundedSwitch](#audit-game-roundedswitch) | 中等 | 0/3/5 | 8 |
| game | [RoundedToggle](#audit-game-roundedtoggle) | 中等 | 0/0/0 | 9 |

## 完整逐组件报告

<a id="audit-action-button"></a>

### action / Button

- 总体：**中等**
- 差距：0 严重 / 0 中等 / 0 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/action/Button.md`

<details>
<summary>展开 Button 的完整审计</summary>

#### Button

##### 结论
- 参考对应：`packages/ui/src/components/button/Button.tsx`、`apps/docs/stories/Button.stories.tsx`、`apps/docs/browser-checks/button.check.ts`。
- 总体差距：中等。
- 一句话：六种变体、三种尺寸、主色、圆角、阴影、分隔线、箭头和焦点环基本对齐；加载态的“宽度不变”、action 加载指示的实际尺寸、text 变体排版、图标扩展性和高对比模式仍有明显简化。

###### 参考能力基线
- 变体：`control` 深灰；`action` 信号黄 + 右侧分隔条；`light` 浅灰 + 点阵；`back` 斜纹 + 默认左箭头；`text` 无底 + 下划线 + 默认斜箭头；`danger` 红底白字。
- 尺寸：`sm` / `md` / `lg`，高度 2rem / 2.5rem / 3.5rem；普通按钮最小宽 4rem / 6rem / 10rem，左右留白 1rem / 1.5rem / 2rem；back、action 另有自己的留白；text 高度随文字。
- 状态：默认、hover、active、focus-visible、disabled、loading、loadingText、block；链接形态与禁用链接；加载中保持可聚焦、`aria-busy` / `aria-disabled`、点击被拦下。
- 图标：`iconStart` 与文字之间一条 1px 竖线，高 12 / 14 / 16px；默认图标尺寸 14 / 16 / 20px；back 缺省左箭头，text 缺省右下斜箭头并在 hover 时平移 2px；加载方块占用已有位置，action 的加载方块在右侧分隔条内。
- 布局与动效：inline-flex、shrink-0、nowrap、select-none、relative、居中；颜色过渡 200ms ease；text 箭头 300ms ease；spinner 1s linear，reduced-motion 停成 45° 菱形。
- 键盘与 ARIA：原生 `type="button"`；2px outline、2px offset；装饰图标、分隔线、spinner 对读屏隐藏；加载中可聚焦且键盘触发被拦；禁用链接去掉 `href`、保留 link 角色。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | action 加载指示实际是 16px，塞在 8 / 12px 的定位盒里，向右下溢出且不居中 | `Button.tsx:106-110` actionSpinner 只给 8px / 12px 盒；`:298-310` `Spinner className="block size-full"` 让它填满盒 | `Button.vue:405-408` 定位盒宽高 8 / 8 / 12px；`:370` 只给子 spinner `display:block`，没有 `width/height:100%`；`Spinner.vue:47-48` 子 spinner 仍是 12 / 16px | sm / md 的加载方块变成参考的两倍大，右侧溢出按钮约 3–5px，垂直中心下移约 4px；lg 也大 4px | 中 |
| 2 | 加载时宽度不守恒：start / end 的 spinner 只有 8px，替代的是 14 / 16 / 20px 的图标或箭头 | `Button.tsx:198-206` spinnerBox 显式用 `iconSize` 做宽高；`:213-216` 有图标时替换 start；`:217-219` text 的 spinner 占箭头位；`Button.stories.tsx:99-121` 故事名就是“加载：宽度不变” | `Button.vue:372-376` 把 start / end 内的 spinner 固定成 8px；`:133-141`、`:156-160` 的槽位盒没有图标尺寸，只由内容撑开 | 带 iconStart 的按钮加载时缩窄 6–12px；text 按钮加载时缩窄 8px 左右；与参考“尺寸不跳动”的承诺相反 | 中 |
| 3 | text 变体行高不是 1，按钮比参考高 5.6 / 9.6 / 4px，下划线离文字更远 | `Button.tsx:173` 基础类含 `leading-none`；`:67-71` 只给字号不给行高；`:180` text 为 `h-auto + py-1 + border-b` | `Button.vue:207-209` 给 sm / md / lg 设了 `line-height: 1.4 / 1.6 / 1.2`；`:232-238` text 只覆盖 `height:auto` 和 `padding-block:.25rem` | 所有 text 按钮偏高，和同排文字/按钮基线不齐，下划线位置比参考低 | 中 |
| 4 | text 变体直接丢弃 `#icon-start` 图标 | `Button.tsx:207-216` start 保留；`:265-277` start 始终渲染，只有分隔线用 `hasStart && !isText` 排除 | `Button.vue:133` 整个 start 容器写成 `v-if="!isText"` | `<Button variant="text" #icon-start>` 的图标完全不出现；若图标承担语义，可访问名称也会丢内容 | 低 |
| 5 | text 的默认斜箭头无法关闭：没有 `iconEnd = null` 的等价能力 | `Button.tsx:26-27` 明确“text 默认斜箭头，传 null 去掉”；`:217-230` 只在 `end === undefined` 时补箭头；`Button.stories.tsx:140-142` 有“不带箭头”故事 | `Button.vue:156-160` 只要 `#icon-end` 没提供内容就回退到 `ArrowCorner`；空槽位仍会走 fallback，没有 null 语义 | 想要纯文字下划线按钮时无法去掉箭头；传一个空 span 仍会留下 8px 的 gap 和空槽位 | 低 |
| 6 | 使用方传入的图标尺寸被强制改成按钮档位 14 / 16 / 20px | `Button.tsx:118` 的 `inlineIconSize` 只用于 back 默认箭头、text 默认箭头和 spinnerBox；`:207-230` 使用方图标节点不被改写 | `Button.vue:327-329` 用 `.ef-button--sm/md/lg svg` 统一改所有后代 svg 的宽高 | 在 md 按钮里传 24px 图标会被压成 16px；图标组合不能按场景调整大小 | 低 |
| 7 | forced-colors 下 text 变体被补了整圈边框，hover 还被加上下划线；参考明确排除 text | `Button.tsx:180` text 只有底边；`:187-190` `!isText && forcedOutline`、`!isText && forcedHover`；`Button.test.tsx:236-239, 263-266` 断言 text 不带这些 forced 类 | `Button.vue:201-203` 在 forced-colors 下给所有 `.ef-button` 加四边 border；`:413-417` 给所有 hover 加 underline；text 的 `:232-236` 只覆盖底边，其余三边保留 | Windows 高对比模式下 text 按钮从“下划线文字”变成带整圈框的按钮，和参考/设计不一致；下划线偏移也被二次修改 | 低 |
| 8 | forced-colors 下分隔线仍保持 30% 透明；禁用态的分隔线、action 分隔条、加载方块仍是 ButtonText 而不是 GrayText | `Button.tsx:168-170` 禁用时 forcedMark 为 GrayText；`:270-275` 分隔线 forced 时 `opacity-100`；`Button.test.tsx:218-223, 282-296` 对这两点有断言 | `Button.vue:331-336` 分隔线固定 `opacity:.3`；`:422-426` forced 下统一 `background:ButtonText`，没有 disabled 分支 | 高对比模式的分隔线偏淡；禁用按钮的文字是灰的，但竖线/加载方块还是按钮字色，状态表达不一致 | 低 |
| 9 | 禁用/加载链接的 click 直接 `stopImmediatePropagation()`，父级和同元素后续监听都收不到；参考只 `preventDefault()` 后返回 | `Button.tsx:324-332`、`:356-362` 只 preventDefault；`Button.test.tsx:379-401` 断言父级 onNavigate 仍被调用且收到 defaultPrevented | `Button.vue:105-110` 在 inert 时调用 `preventDefault()` 后又调用 `stopImmediatePropagation()` | 禁用按钮放在菜单、卡片、埋点容器里时，父级的点击逻辑不会执行；与参考行为不同 | 低 |
| 10 | 分隔线缺少 `data-button-divider`，且图标外多了一层 `.ef-button__start`；参考 browser-check 无法直接复用 | `Button.tsx:266-276` 分隔线带 `data-button-divider=""`；`button.check.ts:181-210` 用该属性定位，并断言 `previousElementSibling` 是 svg | `Button.vue:133-144` 图标在 start 包装层里，分隔线没有 data 属性 | 无直接视觉影响；移植参考的浏览器检查时找不到分隔线，或 `previousElementSibling` 断言失败，分隔线尺寸/间距回归失去保护 | 低 |
| 11 | `:as` 路由链接形态不绑定 `href`：只有 `tag === 'a'` 才输出地址 | `Button.tsx:42-56`、`:324-346` 的 LinkElement 把 href、class、aria、事件合并到 render 组件；`Button.stories.tsx:163-176` 有路由链接故事 | `Button.vue:41-42` 只声明 `as`；`:85-92` 计算 href；`:117-119` 仅在 tag 为 `'a'` 时绑定 href | `<Button :as="RouterLink" href="/x">` 渲染出的链接没有 href，只能改用组件自己的 `to`；与参考“render 后仍保留链接地址”的行为不同 | 低 |

##### 需浏览器确认
- text 按钮三个尺寸的实际高度和下划线距离：静态计算为 28.6 / 34.6 / 33px，参考为 23 / 25 / 29px；需要用截图确认与相邻控件的基线偏移。
- action 加载方块的实际溢出和裁切：静态计算为 16px 放在 8 / 12px 盒里，sm / md 右溢约 3–5px；若父容器有 `overflow:hidden` 可能表现为被裁掉而不是外溢。
- Windows 高对比模式下 text 按钮的整圈边框、下划线偏移，以及分隔线 30% 透明度的实际可读性。
- 自定义 24px `#icon-start` 在 md 按钮里被压到 16px 的视觉差异。
- reduced-motion 下 spinner 停成 45° 菱形、text 箭头仍平移 2px 的实际观感。

##### 复核
- 已检查的变体/状态：`control`、`action`、`light`、`back`、`text`、`danger`；`sm`、`md`、`lg`；默认、hover、active、focus-visible、disabled、loading、loadingText、block；`href` 链接、禁用链接、`:as` 分支；iconStart / iconEnd / 默认 back 箭头 / 默认 text 箭头；action 分隔条；plain / start / end / action / text 五种 spinner 位置；亮色、暗色、inverse 令牌；forced-colors；reduced-motion。
- 已对照的样式：高度、最小宽、padding、gap、字号、行高、圆角 4px / text 0、阴影 xs / md、六变体底色与 hover / active、disabled 底色与字色、light 点阵、back 斜纹、分隔线 1px、action 分隔条位置与宽度、焦点环 2px + 2px offset。
- 未覆盖：真实浏览器截图、真实读屏软件、`RouterLink` 运行时导航、Windows 高对比模式实机、构建后样式顺序（工具类是否能覆盖组件内联样式）。
- 当前演示与测试缺口：demo 没有 text 三尺寸、没有 `iconEnd` 关闭箭头、没有六变体 disabled/loading 全矩阵、没有路由链接；`Button.test.ts` 只测了文字、点击、禁用、aria-busy、链接和禁用链接，未覆盖分隔线、action 分隔条、加载宽度、forced-colors 和 `:as` 分支。上述差距目前很难被现有回归拦住。
- 本次审计只读，未启动 dev server / Storybook，未修改项目文件。


</details>

<a id="audit-action-buttongroup"></a>

### action / ButtonGroup

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 6 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/action/ButtonGroup.md`

<details>
<summary>展开 ButtonGroup 的完整审计</summary>

#### ButtonGroup

##### 结论
- 参考对应：`reference-endfield/packages/ui/src/components/button/ButtonGroup.tsx`（Story：`Button.stories.tsx` 的 `Group`；设计规范：`docs/design/components/button.md` 的「按钮组」）
- 总体差距：轻微
- 一句话：组件结构、默认值、`role="group"`、`data-orientation`、8/12px 间距与参考基本逐项一致；差异集中在竖排仍保留横向的 `flex-wrap`、`align` 在竖排仍生效，以及演示和测试没有覆盖分组名称与布局断言。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 竖排组仍允许换行 | `reference-endfield/packages/ui/src/components/button/ButtonGroup.tsx:45-51`：竖排分支只输出 `flex-col items-stretch`，从未加 `flex-wrap`，即保持默认 `nowrap` | `src/components/action/ButtonGroup.vue:43-46` 基础规则写死 `flex-wrap: wrap`；`:54-57` 的竖排规则只改 `flex-direction` 和 `align-items`，没有重置 `flex-wrap` | 竖排组放在固定高度或窄栏容器里时，按钮可能被折成多列；参考始终是单列。普通自适应高度下不显现 | 轻微 |
| 2 | `align` 在竖排时仍然生效 | `ButtonGroup.tsx:48-50`：`orientation === "vertical"` 时完全不读取 `alignClass`；`ButtonGroup.test.tsx:30-36` 还专门断言竖排不能有 `justify-end` | `ButtonGroup.vue:27-32` 无论方向都拼上 `ef-button-group--align-*`；`:50-52` 直接输出 `justify-content: flex-start/flex-end/space-between`。默认 `align=end` 时竖排组也带 `justify-content: flex-end`，与同文件 `:17` 注释「横排时靠哪边」矛盾 | 竖排组在有富余高度的容器中会被推到最下（`end`）或上下分散（`between`）；参考保持正常排列。默认场景下因高度由内容撑开，通常不可见 | 轻微 |
| 3 | 演示组没有可访问名称 | `apps/docs/stories/Button.stories.tsx:182,186,190,196`：四个 `ButtonGroup` 都带 `aria-label`（如「表单操作」「向导步骤」「领取数量」「窄栏里的操作」）；`ButtonGroup.test.tsx:9-15` 用 `getByRole("group", { name: "表单操作" })` 验证；`docs/design/components/button.md:169` 明确要求用 `aria-label` 说明分组 | `src/components/action/ButtonGroup.demo.vue:11-30` 的四个组都没有 `aria-label`。组件根节点 `ButtonGroup.vue:36` 有 `role="group"`，Vue 的 attrs 透传让运行时仍可传入 `aria-label`，但演示没有展示 | 读屏用户只会听到一个没有名称的「group」，无法知道这组按钮管什么；复制演示代码的使用方也会漏掉名称 | 轻微 |
| 4 | 测试只验类名，不验布局与 ARIA | `ButtonGroup.test.tsx:18-23` 断言默认 `flex-wrap`、`justify-end`、`gap-3`；`:25-28` 断言 `align` 与 `gap` 替换；`:30-36` 断言竖排 `flex-col`、`items-stretch`、`data-orientation="vertical"` 且没有 `justify-end` | `src/components/action/ButtonGroup.test.ts:6-14` 只检查 `role` 和三个类名；还把 `orientation="vertical"` 与 `align="between"` 同时传入并断言 `--align-between` 存在，实际上把第 2 项的偏差固化进了测试；没有 `aria-label`、`data-orientation` 或布局断言 | 竖排换行、竖排错误对齐、默认间距/对齐回退都不会被现有测试发现 | 轻微 |
| 5 | 公开 Props 类型没有并入 `div` 属性 | `ButtonGroup.tsx:8-15` 使用 `ComponentProps<"div"> & { align... orientation... gap... }`，`aria-label`、`id`、`data-*`、事件等都在类型里 | `ButtonGroup.vue:15-25` 只声明 `align`、`orientation`、`gap`；`src/types/props.ts:103` 用 `InstanceType<typeof ButtonGroup>["$props"]` 生成 `ButtonGroupProps`，只含声明 props 和 Vue 的 `class`/`style` 等公共 props；项目内也没有对 `ComponentCustomProps` 的扩展 | Vue 模板运行时 attrs 仍能透传，普通 SFC 使用不受影响；但在 TSX / `h()` 中传 `aria-label`、`data-*` 时类型不如参考完整，参考的 `ButtonGroupProps` 可直接通过 | 轻微 |
| 6 | 竖排演示没有复刻参考的窄栏宽度 | `Button.stories.tsx:194-198`：竖排组额外传 `className="max-w-56"`（14rem），明确演示窄栏中的按钮组 | `src/components/action/ButtonGroup.demo.vue:27-30` 的竖排组继承外层 `:35` 的 `max-width: 22rem`，没有单独的窄栏宽度 | 演示里的竖排按钮明显更宽，无法看出参考在 14rem 窄栏下的效果；属于演示还原度问题，不是组件行为缺陷 | 轻微 |

##### 需浏览器确认
- 在固定高度容器中观察竖排组：当前 `flex-wrap: wrap` 是否真的折成多列，以及默认 `align="end"` 的 `justify-content: flex-end` 是否把按钮推到容器底部。静态 CSS 已确认声明差异，实际像素表现需浏览器截图。
- 在窄屏和 14rem 宽容器中对比参考竖排组与当前演示竖排组的按钮宽度、换行位置和主要行动落点。
- 用读屏或无障碍树确认：当前演示中未命名的 `role="group"` 与参考带 `aria-label` 的分组在朗读上的具体差异。

##### 复核
- 已检查的变体/状态：横排默认 `align=end`、`align=start`、`align=between`；`gap=sm`（8px）、`gap=md`（12px）；竖排 `orientation=vertical`；`role="group"`；`data-orientation`；`aria-label` 运行时透传；`class`/`style` 透传；横向换行与 `items-center`；竖向 `items-stretch`；子按钮的 `action`/`control`/`light`/`back` 组合；无组级变体、尺寸、图标、装饰、hover/active/focus/disabled/loading 样式，这些均由子 `Button` 承担。
- 参考的 `ButtonGroup` 本身没有键盘漫游、焦点管理、进出场动画或组级状态；当前同样没有，键盘行为保持浏览器原生 Tab 顺序。这个维度无差距。
- 未覆盖：真实浏览器中的固定高度竖排布局、RTL、读屏软件实际朗读、TSX 类型编译夹具；参考的 `button.check.ts` 只测 `Button`/`IconButton`，没有独立的 `ButtonGroup` 浏览器检查。


</details>

<a id="audit-action-iconbutton"></a>

### action / IconButton

- 总体：**中等**
- 差距：0 严重 / 1 中等 / 6 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/action/IconButton.md`

<details>
<summary>展开 IconButton 的完整审计</summary>

#### IconButton

##### 结论
- 参考对应：`packages/ui/src/components/icon-button/IconButton.tsx`（React + Tailwind），故事 `apps/docs/stories/IconButton.stories.tsx`；清单未提供 browser-check。
- 总体差距：中等
- 一句话：四种变体、三档尺寸、圆角、配色、焦点环、禁用和键盘语义基本 1:1；主要缺 inverse 的“浮层打开时保持墨底”、开关按下反馈，以及高对比模式、演示和测试的状态覆盖。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | `inverse` 按钮在它打开的菜单/展开条仍开着时，不保持墨底 | `IconButton.tsx:41-43` 给 inverse 加 `data-popup-open:bg-surface-inverse data-popup-open:text-accent-ink-inverse`；`IconButton.test.tsx:154-164` 专门锁这条行为 | `IconButton.vue:129-135` 只有 `:hover`、`:active`、`.is-pressed`，没有任何 `[data-state="open"]` / `[data-popup-open]` 规则。`FlyoutBar.vue:149-151` 用 `DialogTrigger as-child` 包住触发按钮，Reka 会把 `data-state="open"` 写到该按钮上（`node_modules/reka-ui/dist/Dialog/DialogTrigger.js:47`）；`FlyoutBar.vue:8` 文档又明确推荐 `variant="inverse"` | 点开分享/更多操作后，触发按钮从墨底退回浅灰，浮层与触发按钮的“连接态”丢失；参考故事里的文档语义是打开期间一直保持墨底 | 中等 |
| 2 | `accent` 已激活的开关，按下时没有更深的 `action-pressed` 反馈 | `IconButton.tsx:46-51`，尤其 `49`：`accent: "bg-action text-on-action active:bg-action-pressed"` | `IconButton.vue:121-127`：`:active` 在 `126` 行，`.is-pressed` 在 `127` 行，两者特异性相同且后者更晚，按下已激活按钮时背景仍是 `--ef-action`，没有 `.is-pressed:active` 规则 | 已选中的黄色按钮缺少按下瞬间的压暗反馈，操作手感比参考“软” | 轻微 |
| 3 | `floating` 已激活的开关，按下时没有 `neutral-300` 反馈 | `IconButton.tsx:46-51`，尤其 `48`：`floating: "bg-neutral-200 text-neutral-900 shadow-sm active:bg-neutral-300"` | `IconButton.vue:112-119`：`:active` 在 `118` 行，`.is-pressed` 在 `119` 行，后者覆盖前者；没有 `.is-pressed:active` 规则 | 成对翻页钮中当前页的圆形按钮按下不变色，触感与参考不一致 | 轻微 |
| 4 | 高对比模式细节不齐：`sm` 的点击区会缩到 38px；`disabled + pressed` 会带 Highlight 背景 | `IconButton.tsx:23-29` 的 `sm` 在 `forced-colors` 下把伪元素补到 `-inset-[5px]`，注释 `25-26` 说明要抵掉 1px 线；`IconButton.test.tsx:123-133` 锁定该值。`IconButton.tsx:89-101` 先判 `disabled` 再判 `pressed`，禁用态不会套用 Highlight 背景 | `IconButton.vue:84-89` 的 `::after` 始终 `inset: -0.25rem`，`151-162` 的强制色规则没有为 1px 边框补 1px；同段 `is-pressed` 设置 `background: Highlight`，`is-disabled` 只改边框和文字色、没有重置背景 | 高对比模式下 32px 按钮实际可点区域变成 38px；既禁用又处于开关激活态时会出现 Highlight 底 + GrayText 字，参考不会 | 轻微 |
| 5 | 演示站覆盖低于参考故事 | `IconButton.stories.tsx:50-70` 尺寸同时展示 `plain` 与 `floating` 两排；`72-107` 用可点击的 plain/accent/inverse 三个开关；`109-124` 禁用覆盖 plain/accent/floating；`126-141` 有成对翻页钮 `PagerPair`（`rounded-full bg-surface-muted p-1.5`、`font-tech tabular-nums` 的 `1 / 4`） | `IconButton.demo.vue:19-23` 只演示 plain 的三档尺寸；`25-29` 只演示静态 `pressed` 的 plain 和一个 plain 禁用；没有 floating 尺寸行、accent/inverse/floating 禁用、可切换开关和 PagerPair。`26-27` 还用文字 `B` / `I` 代替图标 | 文档读者看不到圆形按钮的尺寸节奏、各变体禁用色、交互开关和真实组合用法；文字字形也无法验证 `:deep(svg)` 的 16/20/24px 图标规则 | 轻微 |
| 6 | `aria-label` 只在注释里要求，类型层不强制 | `IconButton.tsx:8-10` 把 `aria-label` 从原生属性中剔除后以必填 string 加回：`Omit<ComponentProps<"button">, "aria-label"> & { "aria-label": string }` | `IconButton.vue:20-24` 只写了 JSDoc“必须有 aria-label”，没有声明该 prop，也没有类型层面的必填约束；运行时靠 Vue attrs 透传 | 运行时行为正确，但 TypeScript 用户可无警告地写出没有可访问名称的纯图标按钮，失去参考的编译期护栏 | 轻微 |
| 7 | 测试矩阵明显少于参考，禁用点击用例本身是空断言 | `IconButton.test.tsx:18-43` 锁四种变体 × 普通/按下/禁用的圆角；`45-59` 锁 `pressed={false}` 输出 `"false"`；`61-121` 锁强制色类名；`123-133` 锁 sm 点击区；`144-153` 用 `onClick` spy 证明禁用不触发；`154-164` 锁 inverse 打开态 | `IconButton.test.ts:5-30` 只有 3 条：aria-label / aria-pressed、非开关不输出 aria-pressed、禁用时点击。第 22-29 行组件本身没有监听 click，`emitted("click")` 恒为空，无法证明禁用逻辑；没有变体/尺寸类名、`pressed=false`、强制色和打开态测试 | 运行时不直接可见，但后续改样式或状态分支时，参考已锁住的行为在本项目会静默回归 | 轻微 |

##### 需浏览器确认
- 三档尺寸的实际盒模型是否为 32/40/48px，内部 SVG 是否为 16/20/24px；方形 4px 圆角与 floating 全圆在 100% 和 900px 窄屏下是否与参考一致。
- `sm` 的 `::after` 向外扩 4px 后，是否会与相邻工具栏按钮的点击区重叠（参考同样外扩，但需看实际排布）。
- 亮色、暗色、`data-theme="inverse"` 三种主题下：floating 是否始终不随主题翻转、inverse hover 的墨底/黄字对比度、accent 激活黄底是否与参考一致。
- 键盘 `focus-visible` 的 2px 焦点环与 2px 间隔，在暗色底和图像上是否清晰；强制色模式下环是否仍可见。
- 强制色模拟下 `sm` 的实际可点区域是 38px 还是 40px，以及 `disabled + pressed` 是否真的出现 Highlight 底 + GrayText 字。
- 打开 FlyoutBar / 菜单时，触发按钮上的 `data-state="open"` 是否确实落在 IconButton 的 `<button>` 上；静态 CSS 已确认当前没有对应选择器，但仍需看一眼灰→黑的视觉差。
- 开关按钮鼠标按下（mousedown 未松开）时，accent 是否停在 `--ef-action`、floating 是否停在 `neutral-200`，确认缺失的 pressed+active 反馈。
- 演示站用 `B` / `I` 文字代替 SVG 时，字形基线是否与图标按钮的视觉中心一致。

##### 复核
- 已检查的变体/状态：`plain` / `floating` / `accent` / `inverse` 四种变体；`sm` / `md` / `lg` 三档尺寸；rest / hover / active / pressed / pressed+active / disabled / disabled+pressed / forced-colors / 浮层打开态；根布局、`flex-shrink`、4px 与全圆圆角、阴影、过渡时长与缓动、`focus-visible` 焦点环、`type` 默认值、`aria-pressed` 有无、`aria-label` 透传、图标 `aria-hidden`、演示与测试覆盖。
- 已确认对齐：四种变体的基础底色/字色、hover/active 主路径、禁用配色、floating 不随主题翻转、32/40/48px 与 16/20/24px 图标、4px/9999px 圆角、`--ef-duration-fast` 200ms + `ease`、2px/2px 焦点环、原生 button 的 Enter/Space 键盘行为、`data-variant` / `data-size`、图标 24 格/2px/`aria-hidden`。
- 未覆盖：真实浏览器截图与像素对比、Storybook 运行、`npm pack` 后的消费者验证；清单中该组件没有 browser-check，故无对应自动化脚本可读。


</details>

<a id="audit-form-calendar"></a>

### form / Calendar

- 总体：**中等**
- 差距：0 严重 / 2 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/Calendar.md`

<details>
<summary>展开 Calendar 的完整审计</summary>

#### Calendar

##### 结论
- 参考对应：`packages/ui/src/components/calendar/Calendar.tsx`、`Calendar.test.tsx`、`apps/docs/stories/Calendar.stories.tsx`；清单中 Calendar 没有 browser-check。
- 总体差距：中等
- 一句话：行为、ARIA、键盘、区间、受控和翻月动效的主干已对齐；可见偏差集中在星期表头对齐和日期格 UA 圆角，另有强制色翻月钮、重复 change 和指针形状等轻微差异。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 星期表头没有居中：每个“一 / 二 / 三…”贴在 40px 格子的左缘 | `Calendar.tsx:353-359` 的 `<th>` 只有 `h-8 w-10 text-xs font-normal text-ink-tertiary`，没有 `text-align`，按 `th` 的 UA 默认居中；`docs/design/components/form.md:520` 定义星期行 | `Calendar.vue:540-547` 的 `.ef-calendar__weekday` 没有 `text-align`；`src/styles/_reset.scss:123-126` 写了 `th { text-align: inherit }`，把 UA 居中覆盖成左对齐。现有 `screenshots/all-components.png` 中表头明显比日期数字左偏（整页缩放后仍约 5px） | 星期字和下面的日期列明显错位，每个月的表头都偏左；亮/暗/常规主题都受影响 | 中等 |
| 2 | 日期格没有显式清零浏览器给 `<button>` 的 UA 圆角，选中块、悬停块和区间带可能不是直角 | `Calendar.tsx:432-467` 的日期按钮没有 `rounded-*`；`form.md:521` 指定日期格“40px 见方，直角”；`src/styles/index.css:10` 引入 Tailwind v4，preflight 给 `button` 设 `border-radius: 0` | `Calendar.vue:554-580` 的 `.ef-calendar__day` 只设 `border: 0` 和背景，没有 `border-radius: 0`；`_reset.scss:63-79` 只重置 margin/padding/font/border/background，没有按钮圆角 | Edge/Chromium 可能给每个日期格 2px 圆角：选中实心块四角变圆，10% 区间带在格子交界处出现小缺口。现有截图未明显显现，需按实际内核计算样式确认 | 中等（浏览器相关） |
| 3 | 高对比模式翻月钮与参考 IconButton 不一致：禁用边框仍是 `ButtonText`，32px 点击区少补 1px | `IconButton.tsx:26` 的 `sm` 在 `forced-colors` 下用 `after:-inset-[5px]`；`IconButton.tsx:58-69` 的禁用态是 `forced-colors:border-[GrayText]`；`IconButton.test.tsx:84-133` 明确锁了这两条 | `Calendar.vue:530-532` 对所有状态统一 `border: 1px solid ButtonText`；`Calendar.vue:507-511` 的 `::after` 始终 `inset: -0.25rem`，没有为强制色的 1px 线再加 1px。翻月钮还是手写按钮（`Calendar.vue:366-387`），没有复用 IconButton | 强制色模式下，到最小/最大月时禁用的“上个月/下个月”仍带和可用态一样的亮边框；加上 1px 边框后实际点击区约 38px，参考补到 40px | 轻微 |
| 4 | 重复点击已经选中的单日仍会触发 `change` / `update:modelValue`；参考对等值 set 直接短路 | `Calendar.tsx:271-274` 的 `commit` 调 `setValue`；`hooks/useControllableState.ts:21-25` 有 `if (Object.is(next, current)) return` | `Calendar.vue:267-270` 的 `commit` 调 `setValue`；`composables/useControllableState.ts:38-41` 每次 `set` 都执行 `onChange?.(next)`，没有等值判断。外部把值改成同月的另一天时，`Calendar.vue:152-163` 还会重复 `setMonth` 并多发 `update:month` | Calendar 本身画面不变，但事件消费者会多做一次副作用；`DatePicker.vue:165-167` 收到 change 就关面板，所以重选已选日期时当前会关闭，参考不会 | 轻微 |
| 5 | 日期格和翻月钮用 `cursor: pointer`，参考保持按钮默认箭头 | `Calendar.tsx:432-467` 与 `IconButton.tsx:89-103` 都没有 `cursor-pointer`；Tailwind preflight 不设 cursor，按钮保持 UA 的 `default` | `Calendar.vue:501`（翻月钮）和 `Calendar.vue:568`（日期格）显式 `cursor: pointer`；`_reset.scss:81-84` 的全局按钮默认又是 `cursor: default`，这里是组件自己的偏离 | 鼠标移入可点的日期/翻月钮时当前显示手型，参考显示箭头；桌面端悬停提示强度不同，触摸端无影响 | 轻微 |
| 6 | 翻月动效的触发时机和填充模式略有差异，可能晚一帧或少 `both` | `Calendar.tsx:209-235` 用 `useLayoutEffect`，在浏览器绘制前写 `data-turn`；`theme.css:412` 的 `animate-shift-in` 是 `300ms ease-out both` | `Calendar.vue:187-215` 用 `watch(..., { flush: "post" })`；`Calendar.vue:637-652` 的关键帧和 300ms/ease-out 一致，但 `Calendar.vue:645` 的 `animation` 没有 `both` | 正常点击观感应基本一致；连续翻月或低帧率下可能出现新月份先绘制一帧再开始位移。需浏览器逐帧确认 | 轻微 |

##### 需浏览器确认
- 用实际目标内核（Windows Edge/Chromium）读取 `.ef-calendar__day` 的 `getComputedStyle(...).borderRadius`，并放大看选中实心块四角、10% 区间带在相邻格子交界处是否出现圆角缺口；当前截图因整页缩放到约 0.37 倍，2px 圆角无法可靠判断。
- 翻月时给 `<tbody>` 写 `data-turn` 的时机：参考是 `useLayoutEffect`，当前是 post watcher；用 Performance 面板看新月份首帧是否先无动画绘制、再开始 8px 淡入。
- 强制色模式截图：确认禁用翻月钮边框实际是 `GrayText` 还是 `ButtonText`，以及 `::after` 点击区在 1px 边框下是否明显小于 40px。
- 实际桌面悬停：日期格和翻月钮的手型指针是否确实落在 `button` 上（`cursor: pointer` 已静态确认，但可复核是否有父级覆盖）。
- 参考自身边界行为：选中日期后来被 `min` / `max` / `isDateDisabled` 变为不可选时，参考的端点分支不会加删除线（`Calendar.tsx:432-458`），当前会（`Calendar.vue:597-615`）；静态上当前更符合 `form.md:527` 的“不可选加删除线”，建议不要直接照参考改，需产品确认。

##### 复核
- 已检查的变体/状态：单日默认/选中/今天；`min` / `max`；`isDateDisabled`；范围已选、起始日待定、指针/键盘预览、不可选端点、跨周末、跨月；受控 `modelValue` 与受控 `month`；`locale`（zh-CN / en-US）与 `weekStartsOn`（0 / 1）；键盘方向键、Home/End、PageUp/PageDown、Shift+PageUp/PageDown、Enter/Space、Escape；亮色、暗色、`data-theme="inverse"`、`forced-colors`、`prefers-reduced-motion` 的 CSS。
- 已确认对齐：图标几何（24 格、2px、butt/miter）与 16px 显示；翻月钮 32px、图标 16px、4px 圆角；日期格和星期列 40px、无间距、六行；标题 `text-sm`/700/等宽数字；星期 `text-xs`/400/`ink-tertiary`；日期 `font-tech`/`text-sm`/等宽；今天短线 12×2px、距底 6px、`accent-ink`，压在端点上换 `accent-ink-inverse`；范围中间 10%、预览 5%；端点反色底/反色字/700；格子内侧 2px 焦点环，端点换 `accent-ink-inverse`，强制色端点 `Highlight`/`HighlightText` 且焦点环内收 4px；ARIA grid、`aria-labelledby`、`aria-multiselectable`、`aria-selected`、`aria-current="date"`、`aria-disabled`、状态 live region；单 Tab 停靠点；范围两端/中间/预览的切换逻辑；翻月方向、8px、300ms、ease-out、连续翻月抑制。
- 未覆盖：参考仓库没有 Calendar 的 browser-check，无法套用现成浏览器断言；未做参考与当前的双屏像素对比、真实读屏、Safari/Firefox UA 差异验证；当前测试未锁高对比模式类名、受控 `month`、同值重复点击和实际计算圆角。
- 未修改项目代码、参考仓库或任何源码，也未启动服务。


</details>

<a id="audit-form-checkbox"></a>

### form / Checkbox

- 总体：**中等**
- 差距：0 严重 / 5 中等 / 6 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/Checkbox.md`

<details>
<summary>展开 Checkbox 的完整审计</summary>

#### Checkbox

##### 结论
- 参考对应：`packages/ui/src/components/checkbox/`（`Checkbox.tsx` + `choice-style.ts`）；参考故事实际在 `apps/docs/stories/Choice.stories.tsx` 的 `CheckboxStates / Indeterminate / LongLabel / Diamond`（manifest 的 story 为 null）；相关浏览器检查分散在 `apps/docs/browser-checks/forced-colors.check.ts`、`motion.check.ts`、`inverse.check.ts`。
- 总体差距：中等
- 一句话：20px 方格、8px 间距、40px 行高、14/3 图标、200ms 淡入淡出和基础配色都与参考一致；差距集中在菱形半选、强制色、组合态层叠、禁用来源和 ARIA 透传。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 高对比模式下菱形选中/半选没有系统色实心填充 | `choice-style.ts:26` 明确写 `forced-colors:checked:bg-[Highlight]` 和 `forced-colors:choice-diamond:checked:disabled:bg-[GrayText]`；`forced-colors.check.ts:626-639` 要求菱形中心是 `Highlight`；`form.md:347` 要求禁用的已选菱形仍然实心 | `Checkbox.vue:211-217` 的菱形规则比 `219-227` 的强制色规则多一个 `[data-choice]`，特异性更高；强制色块又没有写菱形专用选择器，`--ef-surface-inverse` / `--ef-ink-disabled` 会被强制色换成 `Canvas` | Windows 高对比模式下，已选菱形看起来是空心，和未选几乎一样；禁用已选也丢失实心，状态不可读 | 中等 |
| 2 | 高对比模式下禁用记号没有落到 `GrayText` | `choice-style.ts:38` 写 `forced-colors:peer-disabled:text-[GrayText]`；`Checkbox.test.tsx:108-112` 明确断言禁用记号的系统色 | `Checkbox.vue:225` 只给所有记号 `HighlightText`；`200` 的禁用记号是自定义 `--ef-ink-disabled`，强制色下没有显式 `GrayText` 覆盖 | 高对比 + 禁用已选/半选时，勾或短横不会按禁用灰显示，禁用语义只剩描边和标签在承担 | 轻微 |
| 3 | 禁用半选仍保留反转描边和底色 | `choice-style.ts:25` 的 `disabled:border-ink-disabled disabled:bg-surface-sunken` 在 Tailwind 输出中晚于 `indeterminate:*`；`form.md:336` 要求禁用时描边与记号都降到 `ink-disabled`；`Choice.stories.tsx:24-26` 专门展示禁用半选 | `Checkbox.vue:174-178` 的 `.ef-checkbox.is-indeterminate .ef-checkbox__input` 特异性 0,3,0，高于 `180-184` 的 `:disabled` 0,2,0，描边和底色都保持 `surface-inverse` | 禁用半选框仍是深色实心块，看起来像可用状态，只有短横变灰；和参考的灰描边 + 凹陷底不一致 | 中等 |
| 4 | 菱形半选把短横一起隐藏了 | `Checkbox.tsx:82` 只有 `Check` 带 `choice-diamond:hidden`；`85-89` 的 `Minus` 仍保留并在 indeterminate 时可见；`form.md:324` 明确“半选：实心菱形上一条 `accent-ink-inverse` 的短横” | `Checkbox.vue:210` 把 `[data-choice="diamond"] .ef-checkbox__mark` 全部 `display:none`，连 `Minus` 也隐藏；`199` 的 opacity 规则被 display 压住 | 菱形方案下，半选和全选都是同样的实心菱形；全选联动组无法表达“部分选中” | 中等 |
| 5 | hover 覆盖已选、半选和错误描边 | `choice-style.ts:25` 的 `group-hover:border-ink-secondary` 在变体顺序上早于 `checked:*` 和 `aria-invalid:*`；`form.md:342` 写明“悬停时未选的描边加深”，不是所有状态 | `Checkbox.vue:173` 的 `.ef-checkbox:hover .ef-checkbox__input:not(:disabled)` 特异性 0,4,0，高于 `174-179` 的 checked 0,2,0、indeterminate 0,3,0、invalid 0,2,0 | 鼠标悬停已选方格时，实心块外会多出一圈灰描边；悬停错误态时红色错误描边会被灰描边替换，错误提示暂时消失 | 中等 |
| 6 | 直接传入的 `aria-describedby` 被组件覆盖丢失 | `Checkbox.tsx:62` 把 `...props` 原样落到 `<input>`，没有后续覆盖；`README.md:123` 说明原生属性直接落在原生元素上 | `Checkbox.vue:48-51` 把 `aria-describedby` 留在 `inputAttrs`，但 `57-60` 没有把它交给 `useFieldControl`；`120` 在 `v-bind` 之后又绑定 `undefined`，Vue 的 `mergeProps` 会移除该属性 | 直接写 `<Checkbox aria-describedby="help">` 时，读屏读不到外部帮助/错误文字；只有包在 Field 里才有描述关联 | 中等 |
| 7 | 禁用态只认 `.is-disabled`，不跟随任意原生 disabled | `choice-style.ts:7` 用 `has-disabled:` 读 `<label>` 内控件的真实 disabled；`Checkbox.test.tsx:116-122` 断言标签的 `has-disabled` 灰字规则 | `Checkbox.vue:105` 的 `is-disabled` 只来自 prop / Field 上下文；`145-148` 只处理这个类 | 用原生 `<fieldset disabled>` 包住 Checkbox（且不在 Field 里）时，input 变灰，但标签文字、鼠标指针和已选记号仍是可用态 | 轻微 |
| 8 | 没有文字时多出一个 8px 的空标签 | `Checkbox.tsx:92` 只在 `children !== undefined` 时渲染标签 span；无文字时整行就是 20px 控件宽 | `Checkbox.vue:126` 无条件渲染 `<span class="ef-checkbox__label">`；`138` 的 `gap: 0.5rem` 仍生效；同项目 `Radio.vue:202-205` 用 `:empty` 处理了同类问题 | 表格表头/行首的裸复选框整行变成 28px 宽，点击区域比参考多 8px，窄格里的对齐会偏 | 轻微 |
| 9 | 错误态在半选、禁用组合下被盖掉 | `choice-style.ts:25` 的 `aria-invalid:border-danger` 在 Tailwind 变体顺序上晚于 `indeterminate:*` 和 `disabled:*`（aria 变体在 disabled 之后）；`form.md:345` 要求错误描边用 `danger` | `Checkbox.vue:179` 的 `[aria-invalid="true"]` 特异性 0,2,0，被 `174-178` 的半选规则和 `180-184` 的禁用规则压住 | 半选 + 错误时看不到红描边；禁用 + 错误时也只剩灰描边，错误状态在组合态下消失 | 轻微 |
| 10 | 演示没有覆盖菱形的关键状态 | `Choice.stories.tsx:160-170` 的 `Diamond` 故事展示未选、禁用未选、已选、禁用已选、半选、错误六种 | `Checkbox.demo.vue:56-59` 的菱形组只有已选和未选；没有禁用、半选、错误，也没有裸复选框 | 上面第 1、3、4 项在演示站里都看不到，评审和截图无法暴露这些回归 | 轻微 |
| 11 | 回归测试覆盖不足 | `Checkbox.test.tsx:8-135` 覆盖标签点击、空格切换、受控、indeterminate、禁用点击、ref/name/value/className、aria-invalid、记号过渡、强制色、菱形语义 | `Checkbox.test.ts:5-33` 只有 v-model、indeterminate DOM、checked 初始值、disabled 四项 | 菱形半选、强制色、组合态层叠和 `aria-describedby` 都没有测试保护，已经出现的差距不会被 CI 拦住 | 轻微 |

##### 需浏览器确认
- 高对比模式下菱形填充的最终计算色：静态看到当前菱形规则特异性高于强制色规则，但 `Canvas` / `Highlight` 的实际映射需在 Edge/Windows 高对比下截图确认。
- hover 已选/半选/错误态的实际描边：静态可确认当前选择器会覆盖，需与参考并排截图确认灰圈和红边消失的程度。
- 禁用半选的最终底色和描边：按特异性推断当前保持 `surface-inverse`，需浏览器计算值确认。
- 裸复选框在表格表头/行首的 28px 行宽与对齐：静态可算，需截图确认视觉影响。
- 键盘 `Tab` 聚焦后旋转 14px 菱形上的焦点环形状与偏移；暗色和 `data-theme="inverse"` 下禁用半选、菱形选中的对比度也未做截图确认。

##### 复核
- 已检查的变体/状态：未选、已选、半选、禁用未选、禁用已选、禁用半选、错误、错误+半选、错误+禁用、成组全选、长标签换行、菱形未选/已选/禁用/半选/错误、暗色与 inverse 令牌映射、键盘空格、标签点击、焦点环、原生表单属性、200ms 记号淡入淡出、减少动态效果。
- 已对照：参考 `Checkbox.tsx`、`choice-style.ts`、`Checkbox.test.tsx`、`Choice.stories.tsx`、`form.md`、`forced-colors.check.ts`、`motion.check.ts`、`inverse.check.ts`；当前 `Checkbox.vue`、`Checkbox.demo.vue`、`Checkbox.test.ts`、`_tokens.scss`、`_mixins.scss`、`useField.ts`，并用同项目 `Radio.vue` / `DropdownMenuCheckboxItem.vue` 的同类实现交叉核对。
- 未覆盖：未启动 dev server / Storybook，未做真实浏览器截图和读屏测试；未验证 Web Components 包装层、暗色/反色实际渲染、强制色下的最终计算值。


</details>

<a id="audit-form-combobox"></a>

### form / Combobox

- 总体：**严重**
- 差距：3 严重 / 6 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/Combobox.md`

<details>
<summary>展开 Combobox 的完整审计</summary>

#### Combobox

##### 结论
- 参考对应：`reference-endfield/packages/ui/src/components/combobox/Combobox.tsx`（Base UI），共享 `input/control-box.ts`、`input/value-chip.ts`、`dropdown-menu/menu-style.ts`、`MenuCheck.tsx`；故事 `apps/docs/stories/Combobox.stories.tsx`，行为 `apps/docs/browser-checks/combobox.check.ts`。
- 总体差距：严重
- 一句话：外框尺寸、图标、面板装饰大体对齐，但 popper 缺锚点导致面板不定位，多选小块缺键盘与焦点，strong 面板的高亮和多选配色串档，属于未完成对齐。

下表参考路径省略 `reference-endfield/` 前缀，当前路径省略 `endfield-ui/` 前缀。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 面板没有锚点，popper 不跟随外框 | `packages/ui/src/components/combobox/Combobox.tsx:206-210` 把 `anchorRef` 交给外框，`:289-301` 的 ref 回调同时挂 anchor，`:360-367` Positioner `anchor={boxRef}`；`combobox.check.ts:163-184` 断言面板在外框下方、左对齐、不窄于外框 | `src/components/form/Combobox.vue:80-90` 未引入 `ComboboxAnchor`，`:424-437` 外框未注册 anchor，`:522-532` 的 `ComboboxContent` 也没传 `reference`；Reka 只有 `PopperAnchor` 挂载才写 anchor（`reka-ui/dist/Popper/PopperAnchor.js:36`），无 reference 时 PopperContent 不计算位置并保持 `translate(0,-200%)`（`PopperContent.js:230,258`） | 面板可能完全离屏或落在左上角，用户看不到选项；定位、宽度、翻转全部失效 | 严重 |
| 2 | 多选小块不能聚焦，也没有 ←/→ 与块上退格 | `Combobox.tsx:303-337` 用 `Combobox.Chip`，Chip 自身带 `aria-label` 与 `focus-visible:outline-2`（`:309-320`）；`combobox.check.ts:254-267` 明确测 ← 走到小块、在小块上按 Backspace 删除 | `Combobox.vue:444-461` 小块是 `span`，只有删除叉按钮可聚焦；`:326-332` 退格只挂在输入框；`:397-402` 点小块只把焦点送回输入框，没有 ArrowLeft/Right 处理 | 键盘用户无法把焦点移到某个小块，不能按块删除，也看不到小块焦点环；与参考的键盘模型不一致 | 严重 |
| 3 | strong 面板里未选中项的键盘高亮变成黄底浅字 | `Combobox.tsx:149-152` 的 `currentHighlighted.strong` 只给“当前项”；`:238-251` 未选中项始终走 `menuItemHover`（`menu-style.ts:49`，`data-highlighted:bg-ink/5`） | `Combobox.vue:1082-1084` 对 strong 面板所有 `[data-highlighted]` 都铺 `action-pressed`，且不设文字色，文字继承深色主题的 `--ef-ink` `#fafafa`（`_tokens.scss:115,124-126`） | 方向键移到未选中项时整行黄底 + 近白字，选项基本读不出；参考只是轻微提亮 | 严重 |
| 4 | strong + 多选：选中行被铺成黄底 | `Combobox.tsx:240-251` 多选分支只用 `menuItemHover` 和 `font-medium`，从不套 `menuItemCurrent`（`:242-244`） | `Combobox.vue:1070-1080` 的 strong 选中规则（4 个类选择器）晚于且强于 `:1019-1024` 的 `.is-multiple` 规则，`data-state=checked` 的多选项仍得到 `background: action` | strong 多选面板打开时所有已选项整行黄底，参考是深色面板 + 仅加粗 + 行首方格；当前 demo `Combobox.demo.vue:98-104` 正好暴露这一组合 | 中等 |
| 5 | 普通多选中，已选项被键盘高亮时没有底色 | `Combobox.tsx:240-243` 多选分支无论是否选中都带 `menuItemHover`，选中时再加 `font-medium` | `Combobox.vue:1019-1024` 的 `.is-multiple[data-state=checked]` 把背景强制为 `transparent`，它排在 `:1014` 的 `checked + highlighted` 规则之后，覆盖了 5% 墨色高亮 | 多选面板里方向键移到已选项时没有任何视觉反馈，用户不知道当前在哪一项 | 中等 |
| 6 | 错误态聚焦时墨线盖住红色底边，错误色消失 | `control-box.ts:93` 只有 `!disabled && !invalid && !readOnly` 才接 `controlLine`，invalid 不画聚焦墨线；`:88-92` 红边保持 | `Combobox.vue:689-721` 无条件保留 `::before` 聚焦线，`:730` 只把边框改红；sunken 的 `::before` 正好是 2px 底线（`:697-704`） | sunken 输入框聚焦时黑线覆盖红底线，错误态在聚焦期间看起来像正常状态；参考聚焦时仍是红边 | 中等 |
| 7 | 加载状态区只在 loading 时创建，读屏实时区不稳定 | `Combobox.tsx:376-387` 注释明确 Status 元素要一直在，空着不占位 | `Combobox.vue:534-542` 用 `v-if="loading"` 才插入 `role=status`；空态 `:544-551` 也是 `v-if` | 加载提示是临时插入的 live region，部分读屏可能漏报“正在查找…”；DOM 结构与参考常驻状态区不同 | 中等 |
| 8 | Portal 主题只抄字面值，inverse 反色带会抄错 | `hooks/usePortalScope.ts:40-57` 先把 `inverse` 解析成实际 light/dark，再写到浮层；`Combobox.tsx:369` 只有 strong 才固定 dark | `Combobox.vue:374-383` 直接 `closest("[data-theme]")` 取字符串，`:525` 原样写到面板；面板被 Teleport 到 body 后 `inverse` 相对 body 再反一次 | 在 `data-theme="inverse"` 的局部带里打开组合框，面板亮/暗会与参考相反，可能白底白字或黑底黑字 | 中等 |
| 9 | `data-choice="diamond"` 不生效，多选方格仍是方形 | `usePortalScope.ts:59-61` 把 `data-choice` 带到浮层；`MenuCheck.tsx:11-12,26` 在 `choice-diamond` 祖先下变 16px 菱形、已选实心 | `Combobox.vue:374-383` 只同步主题，没有同步 `data-choice`；`:584-586` 只渲染固定方形 `check-box` | 菱形主题区域里的多选组合框与同页 Checkbox/Radio/DropdownMenu 不一致，仍是方形勾选框 | 轻微 |
| 10 | 面板顶部行动色细条没有进场展开，关闭时反而回缩 | `menu-style.ts:32-34` 细条 `scale-x` 从 0 展开，300ms ease-exit，只在 `data-starting-style` 设 0；退出不设收缩 | `Combobox.vue:913-936` 细条默认就是满宽，只有 `[data-state="closed"]::before` 设 `scale: 0 1` | 打开面板时标志性的半宽细条“啪”地出现，关闭时反而向左收回；参考是打开时伸出、关闭时随面板淡出 | 轻微 |
| 11 | 面板进出场时长、方向、退场位移与参考不同 | `menu-style.ts:24-31` 淡入 200ms、位移 300ms；`lib/motion.ts:5-15` 从触发侧进入，退场只淡出 | `Combobox.vue:905-911` 单个 `animation` 用 300ms 同时做透明和位移，`:1090-1102` 进场固定向上 4px，退场也向上 4px | 打开比参考慢 100ms；面板在触发框上方或侧边时仍从上方进入；关闭时多出向上滑动，而参考原地淡出 | 轻微 |
| 12 | 检索按“label + keywords 拼接串”匹配，全角与跨字段不齐 | `Combobox.tsx:227-231` 用 `contains` 分别匹配 label 和每个 keyword，注释声明不分全半角 | `Combobox.vue:195-213,340-342` 把 label 和 keywords 用空格拼成一个字符串再做 `includes`，只折重音和大小写，不做全半角折叠 | 输入全角编号（如 `Ｓ－０３`）找不到；跨 label 末尾与 keyword 开头的查询会误命中；参考逐字段匹配 | 轻微 |
| 13 | 错误图标左右多 4px 边距，右侧动作区变宽 | `Combobox.tsx:341-343` StatusDanger 只给 `shrink-0 text-danger`，无外边距 | `Combobox.vue:493-498` 图标，`:846-850` `margin-inline: 0.25rem` 两侧各 4px | 有错误时右侧动作区比参考多 8px，输入可用宽度少 8px；图标与清除钮的间距也不同 | 轻微 |
| 14 | 强制色模式下 outline 聚焦把整块填成 Highlight，且所有外框多一圈 Canvas | `control-box.ts:47-49` 只有 sunken 的 2px 线在强制色下换 Highlight，outline 不设背景；`:85` 只有只读才补 Canvas 边框 | `Combobox.vue:1115-1118` 对两种 variant 的 `::before` 都设 `background: Highlight`；`:650-652` 所有外框都加 1px Canvas 边框 | 强制色用户聚焦 outline 组合框时，1px 内框的伪元素被填成整块 Highlight，可能盖住输入文字；sunken 还多出参考没有的整圈边框 | 中等 |

##### 需浏览器确认
- 缺 anchor 的最终落点：按 Reka 代码应为视口左上 `translate(0,-200%)`，但需截图确认是否完全不可见。
- strong 面板未选中项黄底浅字的实际对比度与可辨认程度（`#eeea00` / `#fafafa`）。
- invalid 聚焦时黑线覆盖红底线的视觉程度（sunken，亮/暗两套主题）。
- 强制色模式 outline 聚焦时 Highlight 填充的实际覆盖范围。
- `data-theme="inverse"` 带内面板的实际配色（当前把 `inverse` 原样带到 body 下）。
- 多选窄容器（12rem）下三个小块的换行与是否溢出（参考 `combobox.check.ts:269-284`）。
- 清除后焦点是否回到输入框、面板是否保留（参考 check 未断言，当前 `clearSelection` 主动关面板）。

##### 复核
- 已检查的变体/状态：sunken/outline；sm/md/lg；单选/多选；分组/未分组；plain/strong；invalid/disabled/loading/empty/open；clear、chips、Backspace；ARIA（combobox/listbox/option/group、aria-activedescendant 由 Reka 提供）；图标；面板装饰；进出场；portal 主题；forced-colors；reduced-motion；当前 demo 与 test。
- 未覆盖：真实浏览器截图、屏幕阅读器、触摸、RTL、边缘翻转；当前 demo 未演示 `defaultOpen`/`Loading` 展开、`strong` 单选、窄容器（参考 story `Combobox.stories.tsx:144-156,212-241` 有）；当前 test 未覆盖面板定位、strong 配色、小块 ←、invalid 聚焦、forced-colors。


</details>

<a id="audit-form-datepicker"></a>

### form / DatePicker

- 总体：**中等**
- 差距：0 严重 / 5 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/DatePicker.md`

<details>
<summary>展开 DatePicker 的完整审计</summary>

#### DatePicker

##### 结论
- 参考对应：`packages/ui/src/components/date-picker/DatePicker.tsx`、共用外壳 `DateField.tsx`、`packages/ui/src/components/calendar/Calendar.tsx`、`input/control-box.ts`、`dropdown-menu/menu-style.ts`；故事 `apps/docs/stories/DatePicker.stories.tsx`；浏览器检查 `apps/docs/browser-checks/datepicker.check.ts`、`popover.check.ts`。
- 总体差距：中等
- 一句话：外框、三档尺寸、图标、月历几何、键盘选日、表单值和 ARIA 主体都对得上；主要缺口在非模态焦点循环、浮层主题作用域、错误/禁用态悬停与聚焦线、面板进场动效，以及高对比模式下的聚焦线。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 面板把键盘焦点循环锁在内部，Tab / Shift+Tab 出不去；参考是非模态，焦点可以移出，移出后关闭 | `DateField.tsx:83` 用 `BasePopover.Root`；`DateField.tsx:144-156` 的 Popup 只设 `initialFocus`，没有 trap/loop；`Popover.tsx:32-36` 明确“不是模态……焦点移出去都会关”；`popover.check.ts:1` 同义 | `DatePicker.vue:249-255` 使用 Reka `PopoverContent`；`node_modules/reka-ui/src/Popover/PopoverContentImpl.vue:56-63` 无条件给 FocusScope 传 `loop`；`PopoverContentNonModal.vue:34-50` 只把 `trapFocus` 设为 false，loop 仍在；`FocusScope.vue:343-373` 在最后一个可聚焦元素上按 Tab 会 `preventDefault()` 并回到第一个 | 键盘用户 Tab 到“清除/今天”后只能在面板内绕圈，无法把焦点移到页面下一个控件；参考的“焦点移出即关”路径在键盘上不存在，非模态日期面板实际表现得像模态。鼠标点外面仍能关 | 中等 |
| 2 | 浮层没有把触发处的 `data-theme` / `data-choice` 带到 body 下 | `DateField.tsx:77` 调 `usePortalScope()`，`:135-156` 把 `portalRef` 交给 Portal；`usePortalScope.ts:31-65` 把最近的 `data-theme` / `data-choice` 抄到浮层容器（`inverse` 先解析成实际亮暗） | `DatePicker.vue:248-255` 的 `<PopoverPortal>` 没有主题绑定，面板直接挂到 body；同项目 `overlay/Popover.vue:115-121` 已有 `useOverlayScope` 写法，DatePicker 未接 | 浅色页面里套 `data-theme="dark"` / `inverse` 的局部区域时，字段本身是深色，弹出的月历却按根主题渲染，底色、文字和顶部 action 条都会对不上 | 中等 |
| 3 | 错误态和禁用态的外框仍响应悬停，边线被 `ink-secondary` 覆盖 | `control-box.ts:85-93`：disabled → `border-line`，invalid → `border-danger`，只有 `!disabled && !invalid && !readOnly` 才挂 `hover:not-focus-within:border-ink-secondary` | `DatePicker.vue:358-363` 的 hover 选择器没有排除 `.is-invalid` / `.is-disabled`；`:365`、`:367-372` 的特异性只有 0,2,0，低于 hover 的 0,4,0（`[data-state]` 也在 `:has()` 里计一次） | 鼠标停在错误字段上，红边被换成灰边；停在禁用字段上，灰边变深，两个状态在悬停时都消失，禁用字段看起来像可用 | 中等 |
| 4 | 错误态聚焦/打开时，2px 墨水线正好盖住 danger 底线；参考错误态不画这条擦出线 | `control-box.ts:93` 只在 `!disabled && !invalid && !readOnly` 时调用 `controlLine()`，错误字段聚焦只剩外圈焦点环，底线保持 `danger` | `DatePicker.vue:327-356` 给所有非禁用字段挂 `::before`，`:350-356` 在 `:focus-within` / 打开时 `scale: 1 1`；它位于 `bottom: -2px`、高 2px，和 `:365` 的 danger 底边完全重叠，背景是 `--ef-ink` | 点开或聚焦一个错误字段时，红色底线被墨线替换，错误提示在交互中反而看不见；outline 变体同一位置也会被遮住 | 中等 |
| 5 | 默认在下方打开时，面板进场位移方向相反；左右侧翻出时也没有横向位移 | `menu-style.ts:29` 面板用 `enterFromSide`；`motion.ts:8-15` 下方为 `-translate-y-(--motion-shift)`，即起点向触发处偏 4px，再落到最终位置；`datepicker.check.ts:165-179` 注释“从外框那一侧挪过来 4px” | `DatePicker.vue:446` 用 `ef-date-panel-in`；`:467-472` 写死 `from { opacity: 0; translate: 0 4px }`，没有按 `data-side` 分支 | 面板在下方默认打开时从更下方往上顶，和参考“从触发处向下落”方向相反；翻到上方时碰巧同向，左右侧仍只有上下位移 | 中等 |
| 6 | 面板淡入比参考慢 100ms，透明度和位移用了同一个时长；且 keyframes 不是可中断的 transition | `menu-style.ts:29` `duration-[var(--duration-fast),var(--duration-base)]`；`theme.css:366-367` 为 200ms / 300ms，透明度 200ms、位移 300ms；`menu-style.ts:34` 顶部条用 transition 到 `scale-x-0` | `DatePicker.vue:446` 单个 animation 使用 `var(--ef-duration-base)`（300ms）和 `ease-exit`，`:467-472` 的透明度也从 300ms 开始；快速开关时 `animation-name` 切换会从关键帧起点重播 | 打开时“先隐约出现再落位”的层次变弱；退场 200ms 是对的，进场不一致。打开到一半立刻关闭、或关闭到一半再打开时，可能出现透明度/4px 位移的跳变 | 轻微 |
| 7 | 高对比模式下 sunken 聚焦线没有改成 `Highlight`；禁用的翻月钮边框仍是 `ButtonText` | `control-box.ts:47` 聚焦线 `forced-colors:before:bg-[Highlight]`；`IconButton.tsx:62,69,98` 禁用态边框 `forced-colors:border-[GrayText]` | `DatePicker.vue:327-356` 的聚焦线始终是 `background: var(--ef-ink)`，`:423-428` 只覆盖了图标颜色；`Calendar.vue:530-532` 的禁用翻月钮边框固定 `ButtonText` | 高对比模式下 sunken 外框的聚焦底线会被系统强制成 Canvas 而消失，键盘焦点只剩外圈环；禁用翻月钮的边框比图标亮，和参考的 GrayText 不一致 | 轻微 |
| 8 | 面板底部“今天/清除”的行高比参考大 1.4px | `DateField.tsx:26-30` 的 `dateFooterButton` 使用 `text-sm`；`theme.css:319-320` 的 `text-sm` 行高是 1.4 | `DatePicker.vue:498-516` 只设 `font-size`，没有 `line-height`，继承 `_reset.scss:15-17` 的 1.5 | 底部按钮高约 29px，参考约 27.6px；面板整体高约 1.4px，底行密度略松 | 轻微 |
| 9 | 面板名称只在打开时补写，运行中改 `panelLabel` 不会更新 | `DateField.tsx:144-147` 直接把 `panelLabel` 绑到 Popup 的 `aria-label`，改 prop 即更新 | `DatePicker.vue:170-176` 用 `patchPanelLabel()` 改 `[role=dialog]`；只在 `onOpenAutoFocus`（`:179-188`）和 `watch(open)`（`:190-194`）时执行，不监听 `panelLabel` | 打开状态下切换文案，读屏读到的还是旧名称；首次可访问名称也依赖 `nextTick` 补丁时机 | 轻微 |
| 10 | `format` 只能返回纯文本，触发按钮的 ref 没有转发出来 | `DatePicker.tsx:34` `format?: (date) => ReactNode`；`:53` `ref?: Ref<HTMLButtonElement>`；`:123-126` 把 ref 交给 DateField | `DatePicker.vue:31` `format?: (date: string) => string`；模板里的 `<button>` 未向外暴露，也没有 `defineExpose` | 需要在日期里放标记（强调、图标）或从外部聚焦/测量触发按钮时做不到；Vue 侧没有等价入口 | 轻微 |

##### 需浏览器确认
- **320px 窄屏**：参考共享外壳有断言 `datepicker.check.ts:291-312`（面板完整在视口内、页面不横向滚动）。当前面板内容宽约 296px + 边框，锚点左对齐，静态看能放下，但需在 320×760 实际截图确认翻月/碰撞时不出界。
- **`defaultOpen` 首屏的可访问名称**：当前靠 `onOpenAutoFocus` + `nextTick` 调 `patchPanelLabel()`（`DatePicker.vue:179-194`），而 Reka 初始会给面板挂指向触发按钮的 `aria-labelledby`（`node_modules/reka-ui/src/Popover/PopoverContentImpl.vue:81`）。需确认读屏第一次暴露时可访问名称已经是“选择日期”，焦点也已落在 `[data-date][tabindex="0"]`。
- **高对比下面板顶部 action 细条是否真的隐藏**：`DatePicker.vue:436-465` 的面板根样式都用 `:global`，但末尾 `:518-520` 的 `forced-colors` 隐藏规则没有；编译后是 `.ef-date-panel[data-v-…]::before`，而 `ef-date-panel` 挂在 Reka `PopperContent` 的内层 Primitive 上（`PopperContent.vue:431-480`，外层 wrapper 才是 DatePicker 子组件根），静态上可能不命中。需高对比截图确认细条是否露出。
- **局部主题的实际观感**：在浅色页面的 `data-theme="dark"` / `inverse` 容器里打开面板，核对底色、文字、顶部 action 条是否和字段一致；当前静态上确定没有把主题带过去。
- **进场/退场动画帧**：第 5、6 条已按 CSS 静态确认方向和时长；实际 4px 位移、300ms/200ms 的观感、快速开关是否跳变，需录屏或逐帧截图。
- **焦点循环**：第 1 条由 Reka 源码静态推出，未启动浏览器做真实 Tab/Shift+Tab 走查；需确认从“今天/清除”继续 Tab 是否回到“上个月”。
- **错误/禁用悬停的最终颜色**：第 3 条的特异性可静态确定，仍建议在亮/暗两套主题下截图核对红边/灰边的实际覆盖结果。

##### 复核
- 已检查的变体/状态：`Playground`、`InField`、`StartAndEnd`、`Sizes`（sm/md/lg + sunken/outline）、`States`（错误/必填/禁用）、`InForm`、`CustomFormat`、`Open`（`defaultOpen`）；未选/已选、`format` 自定义、`min`/`max`/`isDateDisabled`、`today` 不可用时“今天”禁用、必填时无“清除”、清除后回占位、受控 `open`/`modelValue`、Field 的 id/描述/错误关联、隐藏表单字段、Esc 不改值、方向键/Home/End/PageUp/PageDown、Enter 选日、选后焦点回触发按钮。
- 已对齐的几何/排版：外框高 32/40/56px、图标 14/16/20px、触发区 `px-3` 与 `gap-2`、面板最小 10rem、8px 内边距、8px 内容间距、直角 + 1px `line` + `surface-raised` + `shadow-sm`、顶部 50% 宽 7px 高 action 条及 36/32/28 的三角切口；月历 6×7、格子 40px、星期行 40×32、翻月钮 32px（视觉点击区补到 40px）、标题 14px/700、今天短线 12×2px、选中块反色加粗。均与参考一致。
- 图标核对：`CalendarIcon`、`StatusDanger`、`ChevronLeft`、`ChevronRight` 的路径、24 网格、2px 线宽、`butt`/`miter`、`aria-hidden` 与参考一致；错误态图标尺寸也一致。
- 未覆盖：没有启动 dev server / Storybook，没有做像素截图、录屏或真实读屏；未验证 RTL、触摸/指针点击区、SSR/Teleport 边界、DatePicker 放在 Dialog/Drawer 等嵌套浮层中的层叠与焦点暂停；未验证外部 class 覆盖和视口边缘的碰撞留白。参考打开时鼠标悬停仍会把边框改成 `ink-secondary`，当前有意排除 `[data-state="open"]`；由于聚焦线正好压在边线上，两种外框下几乎不可见，本次未单列为差距。
- 本次为只读审计，未修改当前项目、参考仓库或任何源码，也未启动服务。


</details>

<a id="audit-form-daterangepicker"></a>

### form / DateRangePicker

- 总体：**中等**
- 差距：0 严重 / 0 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/DateRangePicker.md`

<details>
<summary>展开 DateRangePicker 的完整审计</summary>

#### DateRangePicker

##### 结论
- 参考对应：`packages/ui/src/components/date-picker/DateRangePicker.tsx`，共用外壳 `DateField.tsx`；故事 `apps/docs/stories/DateRangePicker.stories.tsx`；本组件没有专属 browser check，共用外壳的行为/几何引用 `apps/docs/browser-checks/datepicker.check.ts`。
- 总体差距：中等
- 一句话：外框、图标、尺寸、两下选区、键盘与 ARIA 主体都对得上；主要缺口在面板进场方向、浮层主题继承，以及错误/禁用态边线在悬停、聚焦时被覆盖。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 默认在下方打开时，面板进场位移方向相反；左右侧翻出时没有横向位移 | `menu-style.ts:29-34` 面板用 `enterFromSide`；`motion.ts:7` 下方为 `-translate-y-(--motion-shift)`，即从触发侧向上 4px 起步；`datepicker.check.ts:165-179` 注释“从外框那一侧挪过来 4px”并断言落到框下 4px | `DateRangePicker.vue:443` 用 `ef-date-panel-in`；`:463-468` 写死 `from { opacity: 0; translate: 0 4px }`，没有 `data-side` 分支 | 面板在下方打开时从更下方往上顶，和参考“从触发处向下落”方向相反；翻到上方时碰巧同向，左右侧仍只有上下位移 | 中 |
| 2 | 面板淡入比参考慢 100ms，透明度和位移用了同一个时长 | `menu-style.ts:29` `duration-[var(--duration-fast),var(--duration-base)]`；`theme.css:366-367` 为 200ms / 300ms：透明度 200ms，位移 300ms | `DateRangePicker.vue:443` 单个 `animation` 使用 `var(--ef-duration-base)`，`:463-468` 的透明度也从 300ms 开始 | 打开时先隐约出现再落位的感觉变弱；退场 200ms 是对的，进场不一致 | 轻微 |
| 3 | 浮层没有把触发处的主题/调色板带到 body 下 | `DateField.tsx:77` 调 `usePortalScope()`，`:135-156` 把 `portalRef` 交给 Portal，`usePortalScope.ts:31-65` 把最近的 `data-theme` / `data-choice` 抄到浮层容器（`inverse` 先解析成实际亮暗） | `DateRangePicker.vue:251-257` `<PopoverPortal>` 未传 `to`、未绑 `data-theme` / `data-choice`，面板直接挂到 body；同项目 `overlay/Popover.vue:116-140` 已有 `useOverlayScope` 写法 | 浅色页面里套 `data-theme="dark"` / `inverse` / `data-choice` 的局部区域时，面板按根主题渲染，顶部 `--ef-action` 条和文字/底色都可能不对 | 中 |
| 4 | 错误态和禁用态的外框仍响应悬停，边线被 `ink-secondary` 覆盖 | `control-box.ts:85-93`：disabled → `border-line`，invalid → `border-danger`，只有 `!disabled && !invalid && !readOnly` 才挂 `hover:not-focus-within:border-ink-secondary` | `DateRangePicker.vue:356-361` 的 hover 选择器没有排除 `.is-invalid` / `.is-disabled`；`:363`、`:365-370` 特异性均只有 0,2,0，低于 hover 的 0,4,0 | 鼠标停在错误字段上，红边变灰；停在禁用字段上，灰边变深，两个状态在悬停时都消失 | 中 |
| 5 | 错误态聚焦/打开时，2px 墨水线正好盖住 danger 底线；参考错误态不画这条擦出线 | `control-box.ts:93` 只在 `!disabled && !invalid && !readOnly` 时调用 `controlLine`，错误字段聚焦只剩焦点环，底线保持 `danger` | `DateRangePicker.vue:326-354` 给所有非禁用字段挂 `::before`，`:348-354` 在 `:focus-within` / 打开时 `scale: 1 1`；它位于 `bottom: -2px`、高 2px，和 `:363` 的 danger 底边完全重叠，背景是 `--ef-ink` | 点开一个错误字段时，红色底线被墨线替换，错误提示在交互中不可见 | 中 |
| 6 | 高对比模式下聚焦线没有改成 `Highlight`；禁用的翻月钮边框仍是 `ButtonText` | `control-box.ts:47` 聚焦线 `forced-colors:before:bg-[Highlight]`；`IconButton.tsx:62,69` 禁用态边框 `forced-colors:border-[GrayText]` | `DateRangePicker.vue:330` 仍是 `background: var(--ef-ink)`，无高对比覆盖；`Calendar.vue:530-532` 的禁用翻月钮边框固定 `ButtonText` | 高对比模式下外框聚焦底线可能被系统强制成 Canvas 而消失；禁用翻月钮的边框比图标亮，和参考的 GrayText 不一致 | 轻微 |
| 7 | 面板底部提示和“清除”的行高比参考大 | `theme.css:317-324` `text-xs` 行高 1.25、`text-sm` 行高 1.4；`DateRangePicker.tsx:188-199` 分别使用 `text-xs` / `text-sm` | `DateRangePicker.vue:495-519` 只设 `font-size`，行高继承 `_reset.scss:15-17` 的 1.5 | 提示行 18px vs 15px，清除钮高 29px vs 27.6px，面板整体约高 1.4px，底行密度略松 | 轻微 |
| 8 | 面板名称只在打开时补写，运行中改 `panelLabel` 不会更新 | `DateField.tsx:144-147` 直接把 `panelLabel` 绑到 Popup 的 `aria-label` | `DateRangePicker.vue:161-166` 用 `patchPanelLabel()` 改 `[role=dialog]`；只在 `onOpenAutoFocus`（`:168-177`）和 `watch(open)`（`:179-183`）时执行，不监听 `panelLabel` | 打开状态下切换文案，读屏读到的还是旧名称；首次可访问名称依赖 `nextTick` 补丁时机 | 轻微 |
| 9 | `format` 只能返回纯文本，触发按钮的 ref 没有转发出来 | `DateRangePicker.tsx:35` `format?: (date) => ReactNode`；`:57-58` `ref?: Ref<HTMLButtonElement>` 转到触发按钮 | `DateRangePicker.vue:33` `format?: (date: string) => string`；模板中的 `<button>` 未向外暴露，也没有 `defineExpose` | 需要在日期里放标记（如强调/图标）或从外部聚焦、测量触发按钮时做不到 | 轻微 |

##### 需浏览器确认
- 面板在 `bottom` 默认方向和碰撞翻到 `top` / `left` / `right` 时的真实进场方向、300ms 位移和 200ms 淡出是否完整（Reka Presence 与 CSS keyframes 的组合）。静态代码已确认方向/时长差异，但最终帧要截图或录屏。
- `defaultOpen` 首屏：`role="dialog"` 的 `aria-label` 是否在可访问树首次暴露前写好，焦点是否已经落在 `[data-date][tabindex="0"]` 上（当前靠 `open-auto-focus` + `nextTick`）。
- 320px 窄屏：面板是否完整在视口内、页面不横向滚动。参考的共享外壳 check 有这条断言（`datepicker.check.ts:291-312`），本组件没有专属 check。
- 高对比模式：外框聚焦底线是否真的被系统强制成 Canvas；禁用翻月钮的边框亮度。
- 局部主题：在浅色页面里套 `data-theme="dark"` / `data-theme="inverse"` / `data-choice` 的容器中打开面板，核对底色、文字、顶部 action 条。
- 错误态与禁用态悬停的最终颜色（静态已能确定，截图可复核）。

##### 复核
- 已检查的变体/状态：`Playground`、`InField`、`Weekdays`、`Sizes`（sm/md/lg + sunken/outline）、`States`（错误/必填/禁用）、`InForm`、`SingleDay`、`CustomFormat`、`Open`；首点/次点选区、倒序选择、同一天、Esc 取消、清除（禁用/必填隐藏）、`min`/`max`/`isDateDisabled`、Field 的 id/描述/错误关联、隐藏表单字段、`defaultOpen`/受控 `open`、面板初始焦点与名称、范围格子的 `aria-selected` 和两端标签。
- 图标核对：`CalendarIcon` 与 `StatusDanger` 的路径、24 网格、2px 线宽、`aria-hidden` 均与参考一致；三档图标尺寸 14/16/20px 一致。
- 未覆盖：真实浏览器截图与动画帧、屏幕阅读器实际播报、触摸/指针点击区、RTL、SSR/Teleport 边界、嵌套弹窗中的层叠顺序。


</details>

<a id="audit-form-field"></a>

### form / Field

- 总体：**中等**
- 差距：0 严重 / 3 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/Field.md`

<details>
<summary>展开 Field 的完整审计</summary>

#### Field

##### 结论
- 参考对应：`packages/ui/src/components/field/Field.tsx`、`Field.test.tsx`、`apps/docs/stories/Field.stories.tsx`；规范见 `docs/design/components/form.md:55-56,69`，动效见 `docs/motion-plan.md:176-180`。
- 总体差距：中等
- 一句话：标签/控件/帮助/错误的关联、图标、字号、6px 间距和 200ms 收放都已对齐；但“错误说明在帮助文字之前”的层级被颠倒，字符串 API、退场对读屏隐藏、禁用必填记号和退场被打断时的动效没有跟上。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 错误说明与帮助文字的上下顺序相反 | `Field.tsx:159-201`：`messages` 先渲染 `errorMounted` 块，再渲染 `hasHelp`；`Field.test.tsx:35-44` 用例名即“错误说明排在帮助文字之前”，无障碍描述顺序为“代号不能为空 两到十二个字符” | `Field.vue:91-101`（group）与 `115-125`（单控件）：先 help，后 error | 两者同时存在时，参考是“错误贴着控件、帮助在错误下方”，当前是“帮助贴着控件、错误在最下”；而 `aria-describedby` 仍是 error→help，读屏顺序与视觉顺序相反 | 中等 |
| 2 | `label` / `help` / `error` 只接受字符串 | `Field.tsx:67-86` 三个属性都是 `ReactNode`；`142-199` 直接把节点放进标签与消息区 | `Field.vue:21-39` 类型为 `string`；`86-91`、`110-115` 用 `{{ }}` 插值 | 标签、帮助、错误里无法放 `Kbd`、链接、强调等行内内容；参考可用 JSX 组合，当前只能用纯文本 | 中等 |
| 3 | 错误退场时没有对读屏隐藏 | `Field.tsx:165-168`：`aria-hidden={errorLeaving || undefined}`；`docs/motion-plan.md:180` 明确要求“留着走完退场的那一段对读屏隐藏” | `Field.vue:116-125` 只用 `<Transition>` 加类，未设 `aria-hidden` | 错误已从 `aria-describedby` 断开后，节点仍会在无障碍树里停留 200ms，辅助技术可能仍能取到这段已撤掉的文字 | 轻微 |
| 4 | 错误消息额外加了 `role="alert"` | `Field.tsx:177-185`：只有 `<p id={errorId}>`，没有 live region，错误靠 `aria-describedby` 关联 | `Field.vue:95`、`119`：`<p role="alert">` | 错误出现/更新时会被立即播报；初始就带错误的页面可能一次出现多个 alert，和参考“只靠描述关联”的行为不一致 | 轻微（播报次数需读屏确认） |
| 5 | 禁用态的必填菱形没有变浅 | `Field.tsx:145-155`：菱形颜色 `disabled ? bg-ink-disabled : bg-accent-ink` | `Field.vue:146-154` 固定 `background: var(--ef-accent-ink)`；`208-209` 只让 label / help 变浅 | `<Field required disabled>` 时标签和帮助已经变灰，菱形仍是深黄，看上去仍像可填的必填项 | 轻微 |
| 6 | 错误退场被新错误打断时，当前会重新挂载并从 0 高度展开 | `Field.test.tsx:109-134`：收到一半又出错时不卸载、不加 `data-leaving`、文字原地换；`Field.tsx:115-122`、`161-174` 用 `usePresence` 保留节点 | `Field.vue:116-125` 用 `<Transition>` + `v-if`；离场中重新出现会走新的 enter，`enter-from` 把 `grid-template-rows` 设回 `0fr`、`opacity` 设回 `0` | 边打字边校验、错误快速撤掉又出现时，错误块会先塌一下/跳一下再长出来，而不是从当前高度折回；瞬间还可能同时存在新旧两个同 `id` 节点 | 中等（视觉幅度需录屏确认） |
| 7 | 空字符串的语义不同 | `Field.tsx:108-109`：`error=""`、`help=""` 仍算“有”，会进入错误态/保留空行 | `Field.vue:47-48`：`""` 视为“没有” | `error=""` 时参考显示红菱形和空白错误行，当前完全不进入错误态；`help=""` 时参考保留 6px 空行，当前不占位。正常文案不受影响 | 轻微 |

##### 需浏览器确认
- 快速撤掉再报错时的实际观感：当前 `<Transition>` 是否出现可见的塌陷/跳动，参考应是从当前高度连续折回。用 `Field.demo.vue` 的“通行证”连续输入，或参考 Story 的 `ErrorMotion` 对比录屏。
- `role="alert"` 在 NVDA / VoiceOver 下：页面初始加载、错误更新时各播报几次，是否与 `aria-describedby` 的朗读重复。
- `<Field required disabled>` 的实际颜色对比（令牌值已可静态确定，截图确认肉眼是否足够明显）。

##### 复核
- 已检查的变体/状态：单控件与 `group`（fieldset + legend）；`label` / `help` / `error` / `required` / `disabled` / `controlId`；错误初次挂载（静止）、进场、退场、退场中断；`aria-describedby`、`aria-invalid`、`aria-hidden`、必填菱形；图标路径与尺寸；字号/行高/字重/6px 间距；颜色令牌；标签点击聚焦的 `for` / `id` 关联；Vue `provide` 与 `useFieldControl` 的合并顺序。
- 已确认一致：`StatusDanger` 路径与 16px 尺寸、`mt-0.5` 对齐、`gap-1.5`；标签 14px/500/1.4/6px；帮助与错误 14px/1.4/6px；错误收放 200ms、`ease`、初始挂载不播、退场保留最后一句；`min-width: 0`；group 的竖排与原生 disabled 传导。
- 非缺口差异：参考必填菱形带 `data-required` 钩子（`Field.tsx:149`），当前只有 `.ef-field__required` 类名；参考 help 用 `<p>`（`Field.tsx:189-198`），当前用 `<div>`（`Field.vue:91`、`115`），两者视觉和描述关联一致。
- 未覆盖：真实浏览器截图与读屏实测；Field 包住 Input / Checkbox / RadioGroup 时的组合视觉；暗色、反色与 forced-colors 的实际渲染；窄屏换行后的错误块高度。


</details>

<a id="audit-form-fileitem"></a>

### form / FileItem

- 总体：**中等**
- 差距：0 严重 / 1 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/FileItem.md`

<details>
<summary>展开 FileItem 的完整审计</summary>

#### FileItem

##### 结论

- 参考对应：`packages/ui/src/components/file-upload/FileItem.tsx`（父级 `FileUpload.tsx`；故事 `apps/docs/stories/FileUpload.stories.tsx` 的 `Items`；检查 `apps/docs/browser-checks/fileupload.check.ts:321-410`）
- 总体差距：中等（核心文件行轻微；仅 `as` 路由链接形态有一处功能性断点）
- 一句话：常规文件行在结构、图标、尺寸、状态、ARIA 和动效上与参考基本 1:1；真实差距集中在 `as` 链接的额外属性没有透传到链接元素，以及错误行行高、禁用“重试”配色、强制色彩边框几处轻微偏差。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | `as` 路由链接形态：链接元素收不到 `to` / `data-*` 等额外属性 | `FileItem.tsx:47-48` 用 `render?: LinkRender` 接收一个已写好的元素；`:116-126` 交给 `LinkElement`；`LinkElement.tsx:18-24` 把控件算出的 class/属性合并到该元素上，元素自己的 `to` 等属性保留；`FileUpload.test.tsx:571-585` 专门断言 `render={<a data-router>}` 后链接上仍有 `data-router` | `FileItem.vue:63-64` 的 `as?: string \| Component` 只是组件类型；`:89` `linkTag = props.as ?? "a"`；`:124-133` 只向它传 `href/target/rel/title/class`；根节点是 `:108-111` 的 `<div>`，没有 `inheritAttrs:false` + `v-bind="$attrs"` 把其余属性转给内层链接。对照同库 `NavAction.vue:96-106`：动态标签就是根节点，`NavAction.test.ts:72-80` 的 `as + to` 能透传；FileItem 是“根 div 里再嵌链接”，同样的写法会失效 | `<FileItem as="RouterLink" :to="..." name="..." />` 时 `to` 落到行的 `<div>` 上，`RouterLink` 收不到目的地，点击不跳转或出现 Vue Router 告警；给链接加的 `data-*`、分析属性同样落错层。纯 `href` 链接不受影响 | 中等 |
| 2 | 文件名/错误说明的行高比参考大，错误行更高 | `FileItem.tsx:95` 根节点 `text-sm`；`theme.css:320` `--text-sm--line-height: 1.4`；`:133` 错误行 `text-xs`；`theme.css:318` `--text-xs--line-height: 1.25`；`:144` meta 也是 `text-xs` | `FileItem.vue:196` 只设 `font-size: var(--ef-text-sm)`；`:239` 只设 `font-size: var(--ef-text-xs)`；`:259` meta 只设 `font-size`；全局 `_reset.scss:16` 是 `line-height: 1.5`，组件没有覆盖 | 普通行列高仍被 `min-height: 2.5rem` 锁在 40px；错误行按 14px/12px 字体估算约 51px，参考约 47px，错误说明的行距更松，列表里错误行明显更高。实际像素受字体 metrics 影响，需截图确认 | 轻微 |
| 3 | 禁用时“重试”被降色并换成 not-allowed 光标 | `FileItem.tsx:157-168` 只给按钮传 `disabled`，类名没有 disabled 颜色或光标规则，文字继续继承根节点的墨色 | `FileItem.vue:281-284` `.ef-file-item__retry:disabled { cursor: not-allowed; color: var(--ef-ink-disabled) }` | `disabled + error + retryable` 时，当前“重试”是灰字和禁用光标；参考仍是正常墨色（只是点不动）。当前语义更清楚，但与参考视觉不一致 | 轻微 |
| 4 | 强制色彩模式多一圈行边框 | `FileItem.tsx:1-201` 全文没有 `forced-colors` 规则；参考只依赖强制色对背景的处理 | `FileItem.vue:317-318` `@media (forced-colors: active) { .ef-file-item { border: 1px solid CanvasText; } }` | Windows 高对比模式下每行多一条 1px 边框；参考没有。当前是有意增强，但属于视觉偏差 | 轻微 |
| 5 | `retryLabel` 只能是纯文本，不能像参考那样传富内容 | `FileItem.tsx:38` `retryLabel?: ReactNode` | `FileItem.vue:54` `retryLabel?: string`；只有 `error` 有插槽（`:140`），重试没有插槽 | 需要在“重试”里放图标或组合内容时无法实现；纯文字场景无影响 | 轻微（API 能力） |

##### 需浏览器确认

- 错误行实际高度与行距：当前按 14px/12px 估算约 51px，参考约 47px；字体 metrics、回退字体不同会浮动，建议亮/暗各截一张错误行对比。
- 扩展名标签文字的光学垂直位置：当前 `Tag.vue:55` 用 `line-height: 1.4`，参考 `Tag.tsx:56` 是 `leading-none`；标签固定 20px 高且 `align-items: center`，理论居中一致，但需像素截图确认字形是否偏上/偏下。
- 强制色彩模式：每行多出的 1px `CanvasText` 边框（样式静态确定存在）在 Windows 高对比下是否显得过重，需要实际截图判断。
- 窄容器长文件名：当前 CSS 已满足 `min-height: 2.5rem`、`text-overflow: ellipsis`、完整名在 `title` 里；建议在 FileItem 自己的 demo 窄容器里直接截图，确认 40px 行高与右侧不溢出。

##### 复核

- 已检查的变体/状态：仅列出、`href` 链接、uploading + 42%、uploading 不确定进度、done、error + 重试、disabled、无扩展名（FILE）、超长文件名、可移除/不可移除、无错误说明时的空错误行。
- 已检查的组合部件：`Tag`（inverse/muted、sm 尺寸、`aria-hidden`、`data-extension`）、`Progress`（sm 4px、`role=progressbar`、`aria-valuenow`、不确定进度动效）、`Close`/`StatusDanger`/`StatusSuccess`（24 格、2px、尺寸 14/12/16）。
- 已检查的视觉值：行高 `2.5rem`、间距 `0.75rem`、左右内边距 `0.5rem/0.75rem`、移除钮 `2rem` 见方、Tag `min-width 2.5rem`、meta 等宽数字、亮/暗/反色令牌与参考一致；移除钮 200ms 颜色过渡、进度 300ms 宽度过渡、不确定进度 1.2s 往返与参考一致。
- 已检查的 ARIA/键盘：移除钮 `aria-label` 默认“移除某某”、重试为真实 `button`、进度条有可访问名称、done 的“已上传”为 `sr-only`、链接焦点环 2px/offset 2、移除钮内嵌焦点环、禁用属性。
- 未覆盖：真实浏览器截图与像素测量、Windows 强制色彩、真实 Vue Router 路由跳转、真实文件拖放（属于 FileUpload）、`retryLabel` 富内容用法。
- 当前测试缺口：`FileItem.test.ts:84-92` 只测了 `href`，没有测 `as`/路由链接的属性透传；参考在 `FileUpload.test.tsx:571-585` 有对应断言。
- 跨组件边界备注（不计入 FileItem 严重度）：`fileupload.check.ts:325` 用 `li > div` 取文件行并读 `data-status`（`:329`）；当前 `FileUpload.vue:559-588` 在 `li` 与 `FileItem` 之间多了 `.ef-file-upload__row-inner`，脚本会读到包装层而不是 FileItem 根，行级状态断言会失真。这是 FileUpload 的结构差异，应归到 FileUpload 审计。


</details>

<a id="audit-form-fileupload"></a>

### form / FileUpload

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 1 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/FileUpload.md`

<details>
<summary>展开 FileUpload 的完整审计</summary>

#### FileUpload

##### 结论
- 参考对应：`packages/ui/src/components/file-upload/FileUpload.tsx`、`FileItem.tsx`、`FileUpload.test.tsx`；`apps/docs/stories/FileUpload.stories.tsx`；`apps/docs/browser-checks/fileupload.check.ts`；设计规范 `docs/design/components/form.md` §文件上传（589–666）。
- 总体差距：轻微（默认路径）；自定义 `#file` 行退场为中等。
- 一句话：md/sm 投放区、图标、40px 文件行、拖放/校验/表单同步/ARIA 与参考对齐；差距集中在自定义行退场、invalid + 拖入的状态叠加、取景角 DOM 钩子，以及退场中途恢复的动效边界。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 正在收起的行仍会调用 `#file` 插槽，且 `index` 变成 -1；行内容继续跟随外部状态重渲染 | `FileUpload.tsx:140-161` 的 `FileRow` 把上一次 children 存进 `last`，`leaving ? last : children`；`FileUpload.test.tsx:305-333` 明确断言移除后不再为退场行调 `renderFile`，退场行仍显示 40%；`docs/design/components/form.md:640`、`docs/motion-plan.md:254` 写明“走的那一行不再调 `renderFile`，画的是它最后一次渲染出来的样子” | `FileUpload.vue:202-251` 保留 leaving entry；`FileUpload.vue:559-588` 对全部 entries 调 `#file`；`FileUpload.vue:573-577` 传 `:index="indexOf(entry)"`；`FileUpload.vue:290` 的 `indexOf` 是 `files.value.indexOf`，文件已从 `files` 移除时为 -1；`FileUpload.vue:568-569` 只加 `inert`/`aria-hidden`，没有冻结内容 | 用 `#file` 显示进度的主要用法下，删文件的约 200ms 收合期间进度/状态可能跳变或闪回；按 `index` 取数组的自定义行会收到 -1，可能报错或渲染出错误的那一项；参考不会调这一次 | 中 |
| 2 | 错误态 + 拖入时，边框颜色被错误色覆盖，丢掉拖入态的墨色实线 | `FileUpload.tsx:349-359`：`dragging ? "border-solid border-ink" : ... invalid ? "border-danger"`；`docs/design/components/form.md:607-608`：拖到上面线变实线、`ink`；错误线变 `danger` 且仍是虚线 | `FileUpload.vue:481-489` 同时加 `is-dragging` 和 `is-invalid`；`FileUpload.vue:637-640` 的 `.is-dragging { border-style: solid; border-color: ink }` 在前，`FileUpload.vue:646` 的 `.is-invalid { border-color: danger }` 在后，同特异性下后者胜出 | 在错误字段上拖文件时，边框是“实线 danger”而不是参考的“实线 ink”；取景角/文字仍会出现，拖入提示只对了一半 | 轻 |
| 3 | 取景角缺少 `data-brackets` 钩子 | `FileUpload.tsx:402-410` 的取景角带 `data-brackets=""`；`apps/docs/browser-checks/fileupload.check.ts:105-112` 用 `zone.querySelector("[data-brackets]")` 并断言 `::after` 背景不是 none；`FileUpload.test.tsx:113-116` 也用同一选择器 | `FileUpload.vue:521` 只有 `class="ef-file-upload__brackets"` 和 `aria-hidden="true"`；`FileUpload.vue:694-709` 的样式挂在类上；全文件没有 `data-brackets` | 正常视觉不受影响；参考 browser-check 这一条会取到 null 而失败，外部按 data 钩子找取景角的测试/消费者也找不到 | 轻 |
| 4 | 退场途中又加回来：行距/透明度没有反向过渡，高度用 300ms 而不是 200ms | `FileUpload.tsx:150-156`：`transition-[grid-template-rows,margin,opacity] duration-(--duration-fast)`，注释写明“高度、行距、淡出都是 200ms”；`useLingering.ts:56-58`：走到一半又加回来，仍是同一个元素 | `FileUpload.vue:756-760` 基础行只过渡 `grid-template-rows`，用 `--ef-duration-base`（300ms）；`FileUpload.vue:773-781` 只在 `[data-leaving]` 下给 `margin`/`opacity` 加 200ms 过渡。移走 `data-leaving` 时这两个属性在新样式中没有过渡，直接跳回；`grid-template-rows` 按基础 300ms 回弹 | 受控值抖动或快速重新拖入同一文件时，正在收起的行会“啪”地恢复不透明度/行距，高度回弹比参考慢 100ms，不是参考的平滑折返 | 轻 |
| 5 | 取景角的装饰层没有 `print:hidden` | `FileUpload.tsx:406-409` 使用 `decor`；`decor.ts:5-6` 含 `print:hidden`；`docs/design/elements/brackets-and-markers.md:73` 说明装饰层打印时去掉 | `FileUpload.vue:521` 的取景角只带 `aria-hidden` 和类；`FileUpload.vue:706-708` 只在 `forced-colors` 下 `display:none`，没有 `@media print` 规则 | 只在“拖拽状态被打印”这种极端场景可见，角标会印出；正常页面/截图无影响 | 轻微 |

##### 需浏览器确认
- invalid + 拖入的最终边框色：静态 CSS 顺序已确定 `.is-invalid` 的 `border-color` 胜出；需在演示站用错误态 + 合成 `dragenter` 截图确认实际像素。
- 退场中途重新加入：静态样式已显示 `margin`/`opacity` 无过渡、`grid-template-rows` 300ms；需在浏览器里快速移除再拖回同一文件，确认视觉跳变和实际时长。
- 全局行高：当前 `text-sm`/`text-xs` 继承 `html { line-height: 1.5 }`，参考按字号给 1.4/1.25（`theme.css:317-322`）；40px 行高由 `min-height` 保住，但 md 投放区总高、sm 换行后的高度、FileItem 内基线可能有 1–2px 差异，需截图对比。
- 高对比模式：当前 `.ef-file-item` 在 `forced-colors` 下多出 1px `CanvasText` 边框（`FileItem.vue:317-322`），FileUpload 也多了 zone/rejections 的 `CanvasText` 规则（`FileUpload.vue:789-793`）；参考没有这些规则。两者可能都是额外的可访问性处理，需 Windows 高对比实机看是否保留。
- 打印拖拽态：确认当前缺少 `print:hidden` 时，取景角是否真的会出现在纸上。

##### 复核
- 已检查的变体/状态：md/sm；空、已有文件、只收一个、多个；初始文件和后来添加；移除中（leaving）、收完、最后一行移除（emptying）；invalid、disabled；dragenter/dragleave/dragover/drop（含子元素深度计数）；类型/大小/个数拒绝、重复文件、文件夹；受控/非受控；放进 `Field`、必填、帮助、错误；表单提交值；移除后的焦点落点；键盘 Tab/Enter；亮/暗主题令牌；`forced-colors`；`prefers-reduced-motion`。
- 对齐确认：图标与尺寸对得上——`Upload` 20/24、`StatusDanger` 16/12、`StatusSuccess` 16、`Close` 14；md 内边距 16px、sm 最小 40px + 8/12px、图标 20/24、文件行 40px、移除钮 32px、扩展名标签最小 40px（`FileUpload.tsx:106-109, 362-368`、`FileItem.tsx:101-112, 170-188`；当前 `FileUpload.vue:622-634, 496-500`、`FileItem.vue:188-210, 286-299`）。
- 对齐确认：排版/颜色对得上——标题 500、browse 下划线偏移 4px + 左间距 4px、描述 `text-sm` + `ink-secondary`、元数据 `text-xs` + tech + tabular、错误 `text-xs` + danger、done success；当前类与令牌一致（`FileUpload.tsx:377-398`、当前 `FileUpload.vue:676-691`；`FileItem.tsx:132-149`、当前 `FileItem.vue:235-269`）。行高差异见上方“需浏览器确认”。
- 对齐确认：动效主路径对得上——新行 200ms 淡入、退场 200ms 收高 + 淡出 + 收行距、列表 margin 200ms、取景角 200ms、移除钮 hover 200ms；全局 reduced-motion 把动画/过渡压到 0.01ms（`FileUpload.tsx:144-159`、当前 `FileUpload.vue:746-787`；`_tokens.scss:464-475`）。退场中途恢复的边界差异见差距 #4。
- 对齐确认：切换/交互对得上——只收一个时旧行直接换、不留退场；multiple 追加；已 leaving 的行不因后续新增而中断；add 时新 key 淡入；拖入子元素不闪；文件夹不收；同名同大小同修改时间不重复；accept/maxSize/maxFiles 的顺序与单收模式一致；写回原生 input、表单提交的是列表里的文件；移除后焦点下一行/上一行/投放区；禁用时不收、不出拖入态（`FileUpload.tsx:227-237, 257-323`、当前 `FileUpload.vue:337-453, 293-316`）。
- 对齐确认：ARIA 对得上——input 的 `aria-label`/`aria-describedby`/`aria-invalid`/`required`/`name`/`accept`/`multiple`；拒绝行 `aria-live="polite"`；列表 `aria-label`；leaving 行 `inert` + `aria-hidden`；扩展名 `aria-hidden`；进度条名称/`aria-valuenow`；done 的 sr-only“已上传”；移除钮名称（`FileUpload.tsx:414-431, 435-484`、当前 `FileUpload.vue:524-593`；`FileItem.tsx:101-199`、当前 `FileItem.vue:113-181`）。
- 参考 browser-check：按 `fileupload.check.ts` 逐条核对，除差距 #3 的 `[data-brackets]` 外，其余选择器和断言都能对上（焦点环/输入框覆盖投放区、drag 文案与取景角、文件行 40px、拒绝文案、表单同步、焦点落点、single/disabled/items/narrow/sizes）。
- 备注：`ref` 形态不同。参考 `ref` 直达 `<input>`（`FileUpload.tsx:103, 415`；`FileUpload.test.tsx:460-468`），当前是 `defineExpose({ input: inputRef })`（`FileUpload.vue:468`），使用方需 `ref.value.input`；按 Vue 惯例记为形态差异，不按缺失计。
- 备注：`#description` 插槽是当前新增的 Vue 能力；参考只在 `description` 有值时渲染 `<span>`（`FileUpload.tsx:389-398`），当前始终渲染并用 `:empty` 隐藏（`FileUpload.vue:512-517, 689`）。正常无描述时不可见；若插槽里只有换行/空格，`:empty` 不成立，会多出约 21px 行高 + 2px 间距。低风险，未计入主要差距。
- 备注：当前单测没有锁住退场行/焦点落点/`#file` 退场/入场淡入/`ref`（`FileUpload.test.ts:206-215` 只测删除后两个 tick 消失；参考在 `FileUpload.test.tsx:213-333, 369-397, 460-468` 有明确断言），所以差距 #1/#4 不会被本地测试拦住。
- 备注：`FileItem`、`Tag`、`Progress` 是共享组件，行内视觉只核对了本组件里的用法；`FileItem` 的独立审计另见其报告。当前多出的 `change` 事件、`#title/#browse/#drop/#description/#file` 插槽、`style`/任意 attr、forced-colors 规则属于 Vue 适配或额外能力，不按缺失计。
- 未覆盖：真实浏览器截图、原生文件对话框、移动端/触屏拖放、打印、SSR、原生自定义元素入口下的插槽时序。


</details>

<a id="audit-form-filterchip"></a>

### form / FilterChip

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/FilterChip.md`

<details>
<summary>展开 FilterChip 的完整审计</summary>

#### FilterChip

##### 结论

- 参考对应：`packages/ui/src/components/chip/FilterChip.tsx`、`capsule-style.ts`；故事 `apps/docs/stories/FilterChip.stories.tsx`；参考仓库没有 `browser-checks/filterchip.check.ts`。
- 总体差距：**轻微**（仅类型面、演示覆盖、测试覆盖；视觉/交互/ARIA 未发现差距）。
- 一句话：当前 Vue 版在胶囊外观、两档尺寸、四态、切换语义、焦点环、200ms 颜色过渡和高对比模式上逐项对齐参考，未发现用户可见的视觉或交互偏差。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 公共 Props 类型没有覆盖原生 `<button>` 属性 | `FilterChip.tsx:12-19` 使用 `Omit<ComponentProps<"button">, "aria-pressed">`，`form`、`name`、`value`、`autoFocus`、事件处理器等都有类型 | `FilterChip.vue:5-13` 只声明 `selected` / `defaultSelected` / `size` / `disabled` / `type`；`FilterChip.vue:45-49` 用 `useAttrs()` 收集其余属性，`72` 行运行时透传 | 运行时行为正常；TypeScript 使用方缺少这些原生属性的补全与校验，类型面比参考窄 | 轻微 |
| 2 | 演示缺少单颗 Playground 与 Storybook 控件 | `FilterChip.stories.tsx:5-18` 有 `Playground`，`size` 为 inline-radio，`selected` control 关闭；`20-53` 是多选，`55-75` 是尺寸与状态 | `FilterChip.demo.vue:18-45` 只有“多选筛选”和“尺寸与状态”两组，没有单颗 Playground，也没有可切换的尺寸控件 | 文档站访客不能单独试一颗胶囊，或通过控件切换尺寸；不影响组件本身 | 轻微 |
| 3 | 测试没有覆盖高对比模式 | `FilterChip.test.tsx:28-55` 明确断言 `forced-colors:border-[Highlight]`、`bg-[Highlight]`、`text-[HighlightText]`、`forced-color-adjust-none`、`focus-visible:outline-[Highlight]` 以及选中禁用态的 `GrayText` / `Canvas` | `FilterChip.vue:147-166` 已实现完整的 `@media (forced-colors: active)`；`FilterChip.test.ts:8-73` 只有开关、受控、禁用、`preventDefault`、尺寸六类断言 | 当前无直接可见影响；后续改样式时缺少高对比回归保护 | 轻微 |

##### 对齐核验（无差距项）

| 维度 | 参考证据 | 当前实现 | 结论 |
|------|----------|----------|------|
| 语义与切换 | `FilterChip.tsx:42-51`：原生 `<button>`，`type="button"`，`aria-pressed={on}`，`data-selected={on ? "" : undefined}`，点击翻转 | `FilterChip.vue:71-90`：同样的 `<button>`、`:type`、`:aria-pressed`、`:data-selected`；`64-67` 行点击翻转 | 一致 |
| 受控 / 非受控 | `FilterChip.tsx:36-40`：`selected` 优先，`defaultSelected` 只做初值；`onSelectedChange` 在切换时回调 | `FilterChip.vue:51-58`：`useControllableState` 读取 `selected`，`defaultSelected` 做初值；`54-57` 行同时发出 `update:selected` 与 `selectedChange` | 一致 |
| 禁用与拦截 | `FilterChip.tsx:46-51`：`disabled` 直接落到按钮；使用方 `onClick` 先执行，`preventDefault()` 可阻止翻转 | `FilterChip.vue:64-67, 84`：同样的顺序与 `defaultPrevented` 判断；`disabled` 落到原生按钮 | 一致 |
| 尺寸 | `capsule-style.ts:11-14`：`sm = h-7 px-3 text-xs`，`md = h-8 px-4 text-sm`，即 28px / 32px 高，12px / 16px 横向内边距，12px / 14px 字号 | `FilterChip.vue:115-124`：`1.75rem` / `2rem` 高，`0.75rem` / `1rem` 横向内边距，`--ef-text-xs` / `--ef-text-sm` | 数值一致 |
| 排版 | `capsule-style.ts:8-9`：`inline-flex shrink-0 items-center rounded-full border leading-none font-medium whitespace-nowrap` | `FilterChip.vue:97-113`：`inline-flex`、`flex-shrink: 0`、`align-items: center`、`9999px` 胶囊、`1px` 边、`line-height: 1`、`font-weight: 500`、`white-space: nowrap` | 一致；`9999px` 与 `rounded-full` 在胶囊高度下视觉等价 |
| 图标 | `FilterChip.tsx:42-66` 只有 `children`，没有图标槽或装饰图标；故事中的内容全是文字 | `FilterChip.vue:89` 只有默认 `<slot />`，没有图标槽或装饰图标 | 一致：两边都没有图标 |
| 未选 / 悬停 | `capsule-style.ts:30`：`border-line-strong text-ink hover:bg-ink/5` | `FilterChip.vue:101-104, 126-128`：`line-strong` 边、`ink` 字；悬停用 `color-mix(in srgb, var(--ef-ink) 5%, transparent)` | 静态等价；仅色彩插值空间不同，见“需浏览器确认” |
| 选中 | `capsule-style.ts:25-29`：`border-transparent bg-surface-inverse text-ink-inverse` | `FilterChip.vue:130-134`：`border-color: transparent`、`background: var(--ef-surface-inverse)`、`color: var(--ef-ink-inverse)` | 一致 |
| 禁用 | `capsule-style.ts:31`：`cursor-not-allowed border-line text-ink-disabled` | `FilterChip.vue:136-140`：`cursor: not-allowed`、`border-color: var(--ef-line)`、`color: var(--ef-ink-disabled)` | 一致 |
| 选中且禁用 | `capsule-style.ts:32-36`：`border-transparent bg-disabled text-on-disabled`，并附高对比 `GrayText` / `Canvas` | `FilterChip.vue:141-145`：`border-color: transparent`、`background: var(--ef-disabled)`、`color: var(--ef-on-disabled)`；`158-162` 行为高对比覆盖 | 一致 |
| 动效 | `capsule-style.ts:9`：`transition-colors duration-(--duration-fast) ease-standard`，即 200ms `ease`；`--duration-fast` 定义在 `theme.css:366` | `FilterChip.vue:109-111`：`background-color`、`border-color`、`color` 三项 200ms `--ef-ease-standard`；令牌在 `_tokens.scss:309,313` | 视觉等价；参考的 `transition-colors` 还列了 `text-decoration-color` / `fill` / `stroke`，胶囊没有这些内容 |
| 焦点环 | `focus-ring.ts:2-3`：`focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus` | `_mixins.scss:11-16`：`:focus-visible { outline: 2px solid var(--ef-focus); outline-offset: 2px; }`，在 `FilterChip.vue:112` 引入 | 一致：仅键盘聚焦，2px 环、2px 偏移 |
| 高对比模式 | `capsule-style.ts:21-35`：选中 `Highlight` 边/底 + `HighlightText` 字 + `forced-color-adjust-none`；选中禁用 `GrayText` 边/底 + `Canvas` 字；焦点环 `Highlight` | `FilterChip.vue:147-166`：同样的 `Highlight` / `HighlightText`、`GrayText` / `Canvas`、`forced-color-adjust: none`、`outline-color: Highlight`；未选中禁用 `GrayText` | 一致 |
| 主题 | `theme.css:23-176`：亮/暗/反色三套 `--ef-*` 值 | `_tokens.scss:20-225`：同值映射，包含 `[data-theme="inverse"]` | 令牌值一致 |
| 键盘与 ARIA | `FilterChip.tsx:47`：`aria-pressed` 随状态变化；原生按钮自带 Space / Enter | `FilterChip.vue:85`：`:aria-pressed="on"`；原生 `<button>`，`disabled` 时移出 Tab 顺序 | 一致；当前测试也断言了 `aria-pressed` 的 `true` / `false` |
| 使用方 `onClick` 顺序 | `FilterChip.tsx:49-52`：先调用使用方 `onClick`，再判断 `event.defaultPrevented` | `FilterChip.vue:60-67`：`buttonAttrs` 中的 `onClick` 先于模板 `@click` 合成；`64-65` 行先看 `defaultPrevented` | 一致；`FilterChip.test.ts:54-64` 覆盖 |

##### 需浏览器确认

- **悬停底色取色**：参考 `hover:bg-ink/5` 由 Tailwind 生成 `color-mix`（oklab 插值），当前显式写 `color-mix(in srgb, ...)`。静态看都是 5% 墨色透明，实际像素值可能有不到 1 个 RGB 的差异；需截图/取色确认，肉眼预计不可辨。
- **高对比模式实际渲染**：CSS 类与参考逐项对应，但 `Highlight` / `GrayText` / `Canvas` 的最终颜色由操作系统和浏览器决定；需在 forced-colors 模拟下截图确认选中、选中禁用、未选中禁用三态。
- **暗色 / 反色主题**：令牌值与参考相同，仍需在 `data-theme="dark"` 和 `data-theme="inverse"` 下各看一遍选中与选中禁用态，确认没有父级主题变量缺失。
- **焦点环裁切**：两边都是 2px 外环 + 2px 偏移；在 `overflow: hidden` 的筛选行里是否被裁切需实际页面确认（参考同样存在该前提，不属于当前实现独有差异）。
- **动效观感**：两边都是 200ms `ease` 的颜色过渡；静态代码一致，若需确认切换时的实际缓动，需浏览器录屏而非截图。

##### 复核

- 已检查的变体/状态：`sm` / `md`；未选 / 悬停 / 选中 / 禁用 / 选中且禁用；受控 / 非受控 / `defaultSelected`；`preventDefault` 拦截；`type="button"`；`aria-pressed` / `data-selected`；键盘焦点环；`forced-colors`；亮色 / 暗色 / 反色令牌映射；演示与测试覆盖。
- 未覆盖：真实浏览器截图与取色、屏幕阅读器实测、触屏/移动端、RTL（当前与参考的横向内边距对称，静态判断无差异）、Web Components 包装层（参考仓库无对应实现，不在本次对照范围）。
- 参考 `browser-checks`：无 FilterChip 条目，无法做参考检查脚本对照。


</details>

<a id="audit-form-input"></a>

### form / Input

- 总体：**中等**
- 差距：0 严重 / 0 中等 / 0 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/Input.md`

<details>
<summary>展开 Input 的完整审计</summary>

#### Input

##### 结论
- 参考对应：`packages/ui/src/components/input/Input.tsx` + `control-box.ts`，故事 `apps/docs/stories/Input.stories.tsx`，单测 `Input.test.tsx`；无 Input 专属 browser-check。
- 总体差距：中等
- 一句话：外框画法、三档尺寸、颜色、图标、聚焦擦线动效、ARIA 都已对齐；差距集中在 invalid / readOnly / disabled 的状态边界、高对比模式边线和 `ref` 能力。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 错误态聚焦时仍画墨色聚焦线 | `control-box.ts:93` 只有 `!disabled && !invalid && !readOnly` 才接 `controlLine`；`Input.test.tsx:141-149` 明确断言 invalid / disabled / readOnly 不出现 `before:scale-x-0` | `Input.vue:197-203` 对所有 `.ef-input:focus-within::before` 打开擦线；`Input.vue:210` 的 invalid 只把边框改红，未移除 `::before` | invalid 聚焦时，sunken 在红底线下再叠一条 2px 黑线（两层共 4px），outline 在红框外再套一圈黑框；参考只有红边 + 焦点环 | 中 |
| 2 | hover 规则未排除 invalid / disabled / readOnly，且选择器优先级高于状态规则 | `control-box.ts:86-93`：`hover:not-focus-within:border-ink-secondary` 只放在正常态分支；invalid/disabled/readOnly 各自分支不接 hover | `Input.vue:206-207` 写死 `.ef-input--sunken:hover:not(:focus-within)` / `.ef-input--outline:hover:not(:focus-within)`；状态规则在 `Input.vue:210-224`。编译后 hover 选择器带 3 个类级 + 作用域属性，优先级高于 `.ef-input.is-invalid` 等 2 类 + 属性 | 悬停错误框时红边变灰（错误信号消失）；悬停只读框时重新冒出底边/四边框，看起来像可编辑；悬停禁用框时边线反而加深 | 中 |
| 3 | readOnly + invalid 时红色边框被只读透明边框覆盖 | `control-box.ts:79-92`：readOnly 只先写透明，随后 `invalid ? "border-danger"` 仍生效；`Input.test.tsx:86-94` 专门覆盖 readOnly+invalid | `Input.vue:210` 先写 `.is-invalid { border-color: danger }`，`Input.vue:221-224` 后写 `.is-readonly { border-color: transparent }`；同优先级下后者胜出 | 只读的错误字段只剩右侧菱形图标，底线/外框不再是红色；参考仍保留红边 | 轻 |
| 4 | 右端内容与错误图标的间距是参考的两倍 | `Input.tsx:84-105`：input 有 suffix 或 invalid 时 `pr-2`；错误图标无左外边距，仅无 suffix 时 `mr-3`；suffix 的 `pl-2` 只在 invalid 时加 | `Input.vue:264` 只要存在 `#end` 就无条件给 `padding-left: .5rem`；`Input.vue:266-270` 错误图标固定 `margin-left: .5rem`、`margin-right: .75rem`；`Input.vue:279-282` input 同时已 `pr: .5rem` | 文本到单位/后缀由 8px 变成 16px；文本到错误图标也是 16px（参考 8px）。带 invalid + end 时尤其显松 | 轻 |
| 5 | 高对比模式把所有输入框边线强制成 `Canvas` | `control-box.ts:83-85` 只对 readOnly 写 `forced-colors:border-[Canvas]`；可编辑/错误/禁用保留原边线，由系统映射为可见色；`control-box.ts:47` 聚焦线用 `Highlight` | `Input.vue:150-152` 在 `forced-colors: active` 下给整个 `.ef-input` 写 `border: 1px solid Canvas`，sunken 的 2px 底线也被改成四边 1px；`Input.vue:284-287` 只补了聚焦线、禁用字色和错误图标 | 高对比模式下边线颜色等于页面底色，输入框边界很可能整体消失，可编辑/只读/禁用状态也难以区分；需要真实高对比模式截图复核 | 中 |
| 6 | 没有把内部 `<input>` 暴露给父组件 | `Input.tsx:34-35` 说明“其余属性与 `ref` 给里面的 `<input>`”；`Input.test.tsx:27-34` 断言 `ref` 指向 input、`className` 落在外框 | `Input.vue:112-123` 的 `<input>` 没有 `ref`，全文也没有 `defineExpose` / `expose`；对比同目录 `FileUpload.vue:468` 有 `defineExpose({ input: inputRef })` | 使用方无法通过组件实例调用 `focus()`、`select()`、`setSelectionRange()`，与参考的命令式能力不对等 | 中 |
| 7 | 空 slot 依赖 `:empty`，空白文本节点会留下幽灵内边距 | `Input.tsx:71-75`、`97-106` 只在 `start` / `end` 有值时渲染包裹 span | `Input.vue:110`、`131` 始终渲染 `.ef-input__start/__end`，`Input.vue:254-257` 仅用 `:empty` 隐藏；含换行/空格但无实际内容的 slot 不算 `:empty` | 多行写法或条件插槽留下空白时，左侧仍空出 12px、右侧仍空出 12px，且与参考的“完全不占位”不一致 | 轻 |
| 8 | 演示与单测没有覆盖参考的关键状态组合 | `Input.stories.tsx:62-79` 有 invalid + end（“数量 / 件”）；`Input.test.tsx:141-153` 覆盖 invalid / disabled / readOnly 不画聚焦线 | `Input.demo.vue:35-38` 的 invalid 只演示无后缀；`Input.test.ts:1-29` 只有 v-model、aria-invalid、Field 继承三条，未断言聚焦线、hover、readOnly+invalid、ref | 上面的状态回归不会被现有测试拦住，演示站也看不到 invalid + end 的真实间距 | 轻 |

##### 需浏览器确认
- 开启系统强制颜色（forced-colors / Windows 高对比）后，当前 `border: 1px solid Canvas` 是否真的让输入框边界消失，以及 sunken 是否从 2px 底线变成四边 1px 框。
- 鼠标悬停 disabled / readOnly 输入框时的最终计算边框色（静态 CSS 优先级已确认 hover 胜出，像素效果需截图）。
- invalid 聚焦时 sunken“红 2px + 黑 2px”叠线的实际观感，以及 outline 的红框外黑框宽度。
- 8px 与 16px 间距在演示站 900px 窄屏下的相对松紧程度。

##### 复核
- 已检查的变体/状态：sunken、outline；sm 32px / md 40px / lg 56px；默认、已填写、invalid、disabled、readOnly、readOnly+invalid；start 图标、end 文本、invalid 图标；hover、focus、focus-visible 焦点环；200ms/300ms 擦线；forced-colors；aria-invalid、aria-describedby、图标 aria-hidden；减少动态效果。
- 未覆盖：真实浏览器截图、暗色/反色主题下的最终像素、IME 组合输入、原生 `<ef-input>` 自定义元素下的插槽行为。
- 说明：当前多出的 `readonlyLine` 是参考没有的扩展，不按“缺失”计；参考 `value-chip.ts` 只被 Combobox/TagInput 使用，Input 未引用，未纳入差距。


</details>

<a id="audit-form-otpinput"></a>

### form / OtpInput

- 总体：**中等**
- 差距：0 严重 / 0 中等 / 0 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/OtpInput.md`

<details>
<summary>展开 OtpInput 的完整审计</summary>

#### OtpInput

##### 结论
- 参考对应：`packages/ui/src/components/otp-input/OtpInput.tsx`（包装 Base UI `OTPField`）、`apps/docs/stories/OtpInput.stories.tsx`、`apps/docs/browser-checks/otpinput.check.ts`；外框与聚焦线画法来自 `components/input/control-box.ts` 和 `lib/focus-ring.ts`。
- 总体差距：中等
- 一句话：32/40/56px 方格、6/8/8px 间距、8×2 短横、tech 字体与三档字号、掩码、分组、键盘路径、逐格 ARIA 和表单值都已对齐；差距集中在 invalid / readOnly / disabled 的状态线框级联、填字颜色过渡、已填满时重复粘贴的 complete 语义，以及根容器宽度和 `data-separator` 钩子。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 错误态聚焦时仍画墨色擦线，红底线被盖掉 | `control-box.ts:93` 只有 `!disabled && !invalid && !readOnly` 才接 `controlLine`；`control-box.ts:87-89` invalid 时保留 `border-danger` | `OtpInput.vue:476-506` 给所有格子建了 `::before` 并在 `:focus-within` 打开；`OtpInput.vue:515` 只把边框改成 danger | 填错后把焦点移回格子，2px 墨线正好压在红线上，错误信号消失；参考只留红边 + 2px 焦点环 | 中 |
| 2 | hover 规则未排除 invalid / disabled / readOnly，且选择器优先级压过状态色 | `control-box.ts:87-93`：`hover:not-focus-within:border-ink-secondary` 只在正常可编辑分支出现；invalid、disabled、readOnly 各自分支都不带 hover | `OtpInput.vue:508-513` 的 hover 选择器为 2 类 + `:hover` + `:not(:focus-within)`，即 4 个类级；`OtpInput.vue:515-529` 的 invalid/disabled/readOnly 规则是 2 类 + 1 属性，只有 3 个类级 | 悬停错误格时红线变灰；悬停只读格时重新冒出底线/四边框；悬停禁用格时线色反而加深 | 中 |
| 3 | 只读格聚焦时仍擦出“正在输入”的墨线 | `control-box.ts:79-82` 只读只写透明边线和透明底；`control-box.ts:93` 明确不给 readOnly 接 `controlLine` | `OtpInput.vue:526-529` 只清掉边框和背景；`OtpInput.vue:501-506` 的 `:focus-within::before` 仍在只读格上显示 | 只读格被聚焦/点击后看起来像可以输入，和参考“只读无输入线”不一致 | 中 |
| 4 | readOnly + invalid 叠加时红色边框被只读透明边框覆盖 | `control-box.ts:79-89`：readOnly 先写透明，随后 `invalid ? "border-danger"` 仍然生效，最终是透明底 + 红边 | `OtpInput.vue:515` 写 invalid 红边，`OtpInput.vue:526-529` 写 readonly 透明边；两者同特异性，readonly 在后，透明胜出 | 只读字段同时有错误时看不到红边，错误状态在视觉上丢失 | 轻 |
| 5 | 填字时字符颜色没有过渡，硬切出现 | `OtpInput.tsx:131-137` 的 input 类带 `transition-colors duration-(--duration-fast) ease-standard`；字色从透明到 ink / ink-disabled | `OtpInput.vue:532-548` 的 `.ef-otp__input` 没有 transition；`OtpInput.vue:550` 靠 `[data-filled]` 直接切到 `--ef-ink` | 每输入一位是瞬间出现，不是参考的 200ms 颜色淡入 | 轻 |
| 6 | 已填满时再次粘贴完整码，不触发 `complete` / `autoSubmit` | `OtpInput.tsx:149` 把 `onComplete` 接到 Base UI 的 `onValueComplete`；该回调的语义包含“已完整时粘贴完整值也会再次触发”（Base UI OTPField 文档），参考注释 `OtpInput.tsx:26` 也写明“粘贴一整串也算” | `OtpInput.vue:189-203` 只在 `complete && !wasComplete` 时 emit；`OtpInput.vue:314-324` 粘贴同值不改变 `displayValue` | 用户重新粘贴同一串完整口令时不会重新跑校验，`autoSubmit` 也不会再次提交；参考会再触发一次 | 轻-中 |
| 7 | 根节点锁成 `width: fit-content`，参考是满宽 flex 容器 | `OtpInput.tsx:164-170` 根节点是 `flex max-w-full min-w-0`，没有锁宽；`OtpInput.test.tsx:257-262` 断言外部 `className="justify-center"` 能落到分组 | `OtpInput.vue:431-437` 写死 `width: fit-content` | 传 `class="justify-center"` 时组内没有剩余空间，整排不会居中；放进 Field / 块级容器时分组也不占满宽 | 轻 |
| 8 | 分组短横没有 `data-separator` 钩子 | `OtpInput.tsx:183-185` 给短横加 `data-separator=""`；`OtpInput.test.tsx:190-202` 用 `[data-separator]` 定位并断言它夹在第 3、4 格之间 | `OtpInput.vue:366-370` 只有 `.ef-otp__separator` 类，无 `data-separator` | 视觉一致，但外部样式或测试脚本按参考属性选择时找不到短横 | 轻 |
| 9 | 演示站 InField 与字母数字示例弱于参考 story | `OtpInput.stories.tsx:104-137` 在口令正确前禁用提交按钮，并从 `FormData` 读提交值；`OtpInput.stories.tsx:69-86` 初值 `"n7"`，用来演示 uppercase 把值也变成大写 | `OtpInput.demo.vue:74-98` 提交按钮始终可用，提交读的是 v-model；`OtpInput.demo.vue:12`、`62` 初值已是 `"N7"` | 演示站无法暴露 `name` / 表单提交回归，也看不到 uppercase 的归一化效果 | 轻 |

##### 需浏览器确认
- invalid 聚焦时 sunken 的“红 2px + 墨 2px”同位置叠线、outline 的红框外再套墨框，实际像素观感需截图；readOnly / disabled 的 hover 与 focus 组合同样建议截图。
- 224px 窄容器里 lg 六格（含 `groupSize=3`）的实际宽度是否都落在 12–56px、高度保持 56px、单行且不溢出——静态 flex 写法与参考一致，仍需真实布局确认。
- `class="justify-center"` 在宽容器里的实际居中效果（静态推断当前 `fit-content` 会使其失效）。
- 当前 input `line-height: 1`，参考 `text-lg`/`text-2xl` 的行高为 1.2/1.1；md/lg 字号在 40px/56px 格内的光学垂直位置是否一致。
- 重新粘贴完整码时 `complete` / `autoSubmit` 的实际触发；`form.reset()` 后显示值是否清空；受控清空后 Tab 停靠点是否仍停在原来的第 4 格而不是第一格。

##### 复核
- 已检查的变体/状态：默认 Playground、sm/md/lg、numeric/alphanumeric + uppercase、mask、groupSize 3/4 与 length 8、Field 内（label/help/error/disabled/readOnly/required）、invalid、disabled、readOnly、outline、窄容器、defaultValue/受控值、粘贴、Backspace/Delete/方向键/Home/End、autoFocus、autoSubmit、表单隐藏字段。
- 已对齐项：方格 32/40/56px；gap 6/8/8px；短横 8×2px 且上下居中、读屏隐藏、forced-colors 用 `CanvasText`；input 字体 tech 500、tabular-nums、字号 base/lg/2xl、居中、caret ink；sunken 2px 底线 / outline 1px 四边框；聚焦环 2px、offset 2px、仅 `:focus-visible`；擦线 200ms 收 / 300ms 出、ease-standard / ease-exit；`one-time-code` 只给第一格、`inputmode=numeric`、其余 `autocomplete=off`；组名、第一格与后续格的 `aria-labelledby`/`aria-label`/`aria-describedby`、`aria-invalid`、Field 复用与点标签聚焦第一格；`name` 提交的是拼起来的一串；`mask` 用 `type=password`；参考为无图标组件，图标项 N/A。
- 未覆盖：真实浏览器截图、暗色/反色主题、Windows 高对比、移动端 OTP 自动填充、IME 组合输入、原生自定义元素入口、表单重置；当前单测没有参考中的焦点线、短横几何、窄容器、点标签四类断言，行为仅做静态核对。
- 说明：第 1/2/4 条与 `reports/form/Input.md` 的 1/2/3 条同源，OtpInput 复制了 Input 的同一套状态样式；参考的 `onValueInvalid` 未在包装层暴露，当前也静默丢弃非法字符，未按缺失计。


</details>

<a id="audit-form-radio"></a>

### form / Radio

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 0 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/Radio.md`

<details>
<summary>展开 Radio 的完整审计</summary>

#### Radio

##### 结论
- 参考对应：`packages/ui/src/components/radio/Radio.tsx`，外观复用 `packages/ui/src/components/checkbox/choice-style.ts`；清单里 `story` / `checks` 为空，最近的故事是 `apps/docs/stories/Choice.stories.tsx:72-98,156-186`，相关浏览器检查是 `forced-colors.check.ts:599-624` 与 `motion.check.ts:253-294`。参考单测 `radio/Radio.test.tsx`。
- 总体差距：轻微
- 一句话：圆形 / 菱形、20px 控件、40px 最小行高、四种状态、8px 圆点、200ms 淡入、焦点环和强制色都已逐项对齐；剩余差距集中在原生 input 属性透传、Field 的 `aria-describedby` 重复，以及 disabled + invalid 的边界描边。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | Field 的帮助 / 错误文本被重复挂到每一个 Radio 上，参考只挂在 radiogroup 上 | `Radio.tsx:101-102` 只有组容器上写 `aria-labelledby` / `aria-describedby`；`Radio.tsx:146-153` 的 `groupProps` 只含 `name` / `checked` / `required` / `aria-invalid`，`155-171` 的 input 不接 Field 的 describedBy | `Radio.vue:49-55` 每个 Radio 都调用 `useFieldControl()`；`Radio.vue:102` 把 `control.describedBy` 绑到 input；`RadioGroup.vue:124-125` 同时又在组上绑一次。`Field.vue:66` 在 `group` 字段里不提供 `controlId`，所以错误 / 帮助文字会在每个选项上重复，且非 group Field 下所有 Radio 共用同一个 `id` | `<Field group>` 的官方用法里，方向键经过每个单选项时读屏都会再念一遍同一段帮助 / 错误文字；非 group Field 还会产生重复 id，Field 的 label 只指向第一个 input | 轻 |
| 2 | 参考支持的 native `defaultChecked` 失效，单独使用时无法给初始选中 | `Radio.tsx:118-125` 的 props 继承全部 input 属性；`Radio.tsx:131-137` 只解构 `value` / `disabled` / `onChange` / `className` / `children`，其余原样展开到 input（`159-171`）；`Radio.test.tsx:157-170` 用 `<Radio ... defaultChecked>` 断言“甲”初始选中 | `Radio.vue:39-44` 把 `checked` 默认成 `undefined`，`64-66` 的 computed 在无组时返回 `props.checked === true`（即 `false`），`98` 又显式绑定 `:checked="checked"`；Vue 的 `checked=false` 会覆盖 `defaultChecked`。`Radio.vue:3-16` 的 Props 也没有声明 `defaultChecked` 或其余原生 input 属性 | 单独使用 `<Radio default-checked>` 时初始没有任何选项被选中；从参考迁移的写法要改成受 `checked` 控制，`defaultChecked` 在模板 / TSX 里都不可靠 | 轻 |
| 3 | 原生 `aria-invalid` 被内部绑定覆盖，参考写法不再出现错误描边 | `Radio.tsx:118-125` 接受全部 input 属性；`159-171` 在非组场景直接展开 `...props`，`aria-invalid` 原样落到 input；`choice-style.ts:25` 的 `aria-invalid:border-danger` 负责红边 | `Radio.vue:57-60` 把 `aria-invalid` 收进 `inputAttrs`，但 `101` 又绑定 `:aria-invalid="invalid || undefined"`；`73` 的 `invalid` 只读 group / Field / `invalid` prop，不读原生 attr。Vue 合并后后面的 `undefined` 会移除该属性 | 参考风格的 `<Radio aria-invalid="true">` 在当前实现里既没有 `aria-invalid`，也没有红边；必须改用当前新增的 `invalid` prop。独立使用时的错误态迁移会静默失效 | 轻 |
| 4 | disabled + invalid 同时存在时，参考保留红色描边，当前退成禁用灰边 | `choice-style.ts:25` 同时写 `aria-invalid:border-danger` 与 `disabled:border-ink-disabled`；参考的 Tailwind 4 构建产物中 `aria-invalid` 规则排在 `disabled` 之后，因此错误边优先。参考单测 `Radio.test.tsx:128-139` 也覆盖 Field 错误态 | `Radio.vue:170-172` 先写 `[aria-invalid="true"] { border-color: danger }`，`173-177` 后写 `:disabled { border-color: ink-disabled }`；两者特异性相同，后写的禁用规则胜出 | 禁用组 / 禁用项同时带错误时，当前红边消失，只剩灰边和灰色圆点；参考仍保留错误红边。选中、未选中、圆形、菱形都受影响，属于边界状态 | 轻 |

补充（API 透传差异，不计入默认视觉差距；与上表分开列，避免和视觉缺口混在一起）：
- `style` 的落点不同：参考只把 `className` 给整行，`style` 随 `...props` 落到 input（`Radio.tsx:131-137,159-171`）；当前把 `$attrs.style` 绑到 label（`Radio.vue:57-60,87`），从 input 上过滤掉。传宽度 / 高度 / 自定义变量时作用元素不同。
- `ref` 不转发到 input：参考注释明确“其余属性与 `ref` 给 `<input>`”（`Radio.tsx:127-129`）；当前 `Radio.vue:83-110` 没有 `defineExpose`，父组件拿到的是 label 所在的组件实例，不能直接 `focus()` / 读写 `checked`。
- 类型面比参考窄：参考继承 `ComponentProps<"input">`（`Radio.tsx:118-125`）；当前 `Radio.vue:3-16` 是封闭对象，TSX 下 `form` / `autoComplete` / `defaultChecked` 等原生属性没有类型入口。
- 过渡范围与 hover 媒体查询：参考 input 用 `transition-colors`（`choice-style.ts:25`），当前只过渡 `background-color` / `border-color`（`Radio.vue:159-160`）；参考 hover 受 `@media (hover:hover)` 限制，当前是裸 `:hover`（`Radio.vue:163`）。默认视觉无差，主题切换时焦点环颜色和触屏 sticky hover 可能有细微差异，见“需浏览器确认”。

##### 需浏览器确认
- disabled + invalid 的最终描边：静态 CSS 级联显示当前禁用灰边胜出、参考错误红边胜出；仍建议在亮色 / 暗色 / 反色块各截一张图，确认像素和强制色模式下的表现。
- 触屏设备上 `.ef-radio:hover` 是否在点按后粘住描边（参考 hover 只在 hover-capable 媒体下生效）。
- 真实读屏器（NVDA / VoiceOver）对 `<Field group>` 中每个 Radio 的 `aria-describedby` 重复播报程度；静态结构已确认重复，实际播报次数需听一遍。
- 长标签换行时 8px 圆点与首行基线是否完全对齐；双方都用 `1lh` 定位盒，理论上一致，窄屏下仍建议截图。
- 参考 `transition-colors` 额外包含 `outline-color` 等属性；当前主题切换时焦点环颜色是硬切，实际观感需录屏确认。

##### 复核
- 已检查的变体 / 状态：单独使用未选 / 已选 / 未选禁用 / 已选禁用 / 错误；RadioGroup 竖排 / 横排 / 整组禁用 / Field group / 非 group Field；圆形与 `data-choice="diamond"` 菱形；长标签换行；hover / focus-visible / disabled / invalid；200ms 记号淡入淡出；减少动态效果；forced-colors；原生方向键；`aria-invalid` / `aria-describedby` / `required` / `aria-required` / `aria-disabled`；原生 input 属性、`ref`、`style` 的落点。
- 已核对无差距：
  - 行布局：`inline-flex`、`min-height: 2.5rem`、`padding-block: .5rem`、`gap: .5rem`、`align-items: flex-start`、16px / 1.6 行高（`choice-style.ts:6-7` vs `Radio.vue:116-125`）。
  - 控件：定位盒 20px、input 20px、2px 描边、`border-radius: 50%`、`appearance: none`（`choice-style.ts:24-31` vs `Radio.vue:140-162`）。
  - 圆点：8px、绝对居中、`bg-accent-ink-inverse`、默认透明、选中淡入、禁用转 `ink-disabled`（`choice-style.ts:33-38`、`Radio.tsx:172-180` vs `Radio.vue:180-197`）。
  - 状态：选中反转块；错误红边；禁用灰边 + sunken 底；禁用已选仍可见；菱形 14px、旋转 45°、选中实心、禁用选中保持实心（`choice-style.ts:24-27`、`Radio.tsx:166-180` vs `Radio.vue:163-177,207-220`）。
  - 颜色令牌：`surface-sunken`、`surface-inverse`、`line-strong`、`ink-secondary`、`ink-disabled`、`accent-ink-inverse`、`danger`、`focus` 在两端取值一致（`theme.css:620-652` vs `_tokens.scss:24-68`）。
  - 动效：背景 / 描边与圆点均为 200ms `ease`；`prefers-reduced-motion` 下压到 0.01ms（`choice-style.ts:25,38`、`motion.check.ts:253-294` vs `Radio.vue:159-160,190`、`_tokens.scss:464-474`）。
  - 焦点：`:focus-visible` 2px 实线、2px offset、`focus` 令牌（`focus-ring.ts:1-3` vs `_mixins.scss:10-16`、`Radio.vue:161`）。
  - 强制色：选中 `Highlight` + `HighlightText` 圆点、禁用 `GrayText` / `Canvas`、禁用标签 `GrayText`、菱形选中禁用 `GrayText`（`Radio.tsx:176-178`、`choice-style.ts:26` vs `Radio.vue:222-244`）。
  - 键盘：原生 `input[type=radio]` 共用一个 `name`，方向键换值由浏览器负责；参考的菱形方向键测试（`Radio.test.tsx:207-219`）在当前结构下同样成立。
  - ARIA：组容器 `role="radiogroup"`、`aria-labelledby` / `aria-describedby` / `aria-invalid` / `aria-required` / `aria-disabled`、`data-orientation` 与参考一致（`Radio.tsx:96-113` vs `RadioGroup.vue:120-134`）；每个 input 的 `name` / `checked` / `required` / `aria-invalid` 也一致。
  - 演示：当前 `Radio.demo.vue` 覆盖单独使用、菱形、长标签；`RadioGroup.demo.vue` 覆盖竖排、横排、整组禁用、Field group 与错误态，参考 `Choice.stories.tsx` 的状态均有对应。
- 未覆盖：
  - 现有 `Radio.test.ts:8-44` 只测渲染 / 属性落点 / `invalid` prop / label 点击；没有覆盖参考的 `defaultChecked`、200ms 淡入、forced-colors 类名、菱形方向键、原生 `aria-invalid`。`RadioGroup.test.ts` 也没有方向键断言。上面第 1 / 2 / 3 / 4 条回归不会被现有测试拦住。
  - 未启动 dev server / Storybook，未做真实浏览器截图、触屏、读屏器、RTL、缩放和原生 Web Component 包装验证；未跑测试。
  - 当前额外提供 `invalid` prop、单独使用时的 Field id / describedBy 接入，属于参考没有的扩展，不按“缺失”计；但它们正是第 1 / 3 条重复 / 覆盖行为的来源。


</details>

<a id="audit-form-radiogroup"></a>

### form / RadioGroup

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 6 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/RadioGroup.md`

<details>
<summary>展开 RadioGroup 的完整审计</summary>

#### RadioGroup

##### 结论

- 参考对应：`packages/ui/src/components/radio/Radio.tsx:34-116`（`RadioGroup`）与 `:131-185`（`Radio`）；`packages/ui/src/components/radio/Radio.test.tsx`；实际示例见 `apps/docs/stories/Choice.stories.tsx:72-98` 与 `apps/docs/stories/Field.stories.tsx:65-89`；间接 browser-check 见 `apps/docs/browser-checks/forced-colors.check.ts:599-624,1198-1224`、`apps/docs/browser-checks/motion.check.ts:253-294`。清单里该条目的 `story` / `checks` 为空，参考侧没有独立的 RadioGroup 故事和检查脚本。
- 总体差距：**轻微**
- 一句话：组根节点的 `radiogroup` 语义、竖/横方向与 24px 列间距、Field 关联、禁用/必填/错误传导、焦点环、200ms 过渡和原生键盘切换都与参考静态对齐；没有图标，组本身没有动画。剩余差异集中在非 `group` 的 Field 下子项重复 `id` / 描述、逐项 `aria-describedby` 的读屏重复、公开 Props 类型面、额外的 DOM 同步，以及测试和演示覆盖。

对齐摘要：组根为 `flex`，竖排 `flex-col`，横排 `flex-wrap` + 24px 列间距；子项最小行高 40px、16px/1.6 正文、8px 间距、上下 8px 内边距；圆 20px、2px 描边、8px 圆点；菱形 14px 旋转 45°；选中 `surface-inverse`、未选 `surface-sunken` / `line-strong`、悬停 `ink-secondary`、错误 `danger`、禁用 `ink-disabled`；记号与底色都是 200ms `ease`；交互全部依赖同一个 `name` 的原生单选组。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 非 `group` 的 `<Field>` 中，组内每个 `Radio` 共用同一个 `id` | 参考 `Radio.tsx:146-171` 只把组的 `name` / `checked` / `required` / `aria-invalid` 交给 input，不接 Field 的 `controlId`，也不给 input 设 `id`；`Radio.test.tsx:128-139` 明确支持“普通 Field（不带 `group`）+ RadioGroup”，只断言 `role=radiogroup` 的名称、`aria-invalid` 与描述 | `Field.vue:41-42` 只生成一个 `controlId`，`Field.vue:65-73` 把它放进 Field 上下文；`RadioGroup.vue:124` 特意为“非 group Field”设置 `aria-labelledby`；但 `Radio.vue:49-55` 读取 `useFieldControl`，`:93` 把这个同一个 id 绑到每个 input。三个选项会得到三个相同 id | 同组多个 input 的 `id` 重复，HTML 无效；Field 的 `<label for>` 和 `getElementById` 只能命中第一个选项，第一个选项的无障碍名称可能把 Field 标签叠到自己的标签前，后面的选项则不会。仅影响“用普通 Field 包 RadioGroup”；`<Field group>` 的 `controlId` 为 `undefined`（`Field.vue:66`），不会重复 | 轻微 |
| 2 | `group` Field 中每个 Radio 都重复挂 Field 的 `aria-describedby` | 参考 `Radio.tsx:146-153` 没有把 Field 的 `describedBy` 放到 Radio 上；`Radio.test.tsx:128-139` 只要求描述落在 `role=radiogroup` 上 | `Radio.vue:49-55` 通过 `useFieldControl` 合并 `field.describedBy`，`:102` 把它绑到每个 input；同时 `RadioGroup.vue:125` 与 Field 的 `fieldset` 也各自带同一组描述 id | 帮助/错误文字会在读屏里随每个选项重复播报，而组与 `fieldset` 已经描述过一次；选项越多越啰嗦。不影响视觉和鼠标操作 | 轻微 |
| 3 | 公开 `RadioGroupProps` 不包含原生 `<div>` 属性，`ref` 也不指向根 div | 参考 `Radio.tsx:36-51` 的 `RadioGroupProps` 继承 `ComponentProps<"div">`，`aria-label`、`id`、`style`、`role`、事件处理器、`data-*` 都在类型面上；React 的 `ref` 直接给根 div | `RadioGroup.vue:21-31` 只声明 `modelValue` / `defaultValue` / `name` / `disabled` / `required` / `orientation`；根 div 仍靠 Vue fallthrough 接住 `aria-label` 等属性（`RadioGroup.vue:120-134`，测试 `RadioGroup.test.ts:14,29` 已证明 `aria-label` 可用）。消费方在 TSX / 严格类型里拿不到这些原生属性的补全，`ref` 得到的是组件实例而不是 div | 运行时行为不变，默认模板用法不受影响；TSX、手写渲染函数或需要直接操作根元素的消费方会缺类型和直接 `ref` | 轻微 |
| 4 | 多出一层 DOM 级 `checked` 同步 | 参考 `Radio.tsx:71-94` 只把值放在 context 里，由 `checked={group.value === value}` 重渲染；没有查询或直接改写 DOM | `RadioGroup.vue:83-100`：`select()` 在每次换值后调用 `nextTick(syncRadios)`，`syncRadios()` 用 `querySelectorAll('input[type="radio"]')` 把组内所有后代 radio 的 `checked` 强制对齐到外层的 `current` | 普通扁平单选组看不出差异；如果 RadioGroup 里嵌套了另一个独立 RadioGroup，或插入了自定义 radio，外层组的同步会把内层/自定义控件的选中状态改回外层的值。参考没有这个行为 | 轻微（边界） |
| 5 | 测试没有覆盖参考的关键分支 | 参考 `Radio.test.tsx:40-51`（未选不命中 indeterminate 样式）、`:99-116`（单个 Radio 禁用）、`:118-126`（显式 name）、`:128-139`（普通 Field）、`:173-183`（记号淡入淡出）、`:185-205`（强制色）、`:207-219`（菱形方案下的方向键）；browser-check 还覆盖强制色和动效 | `RadioGroup.test.ts:26-98` 只有 6 个用例：语义/共用 name、defaultValue、点击通知、受控不更新、横排+整组禁用、group Field；没有普通 Field、单个禁用、显式 name、键盘、强制色、记号过渡、非 group Field 的 id/描述断言。`Radio.test.ts:8-45` 也没有“脱离组时由原生单选自己切换”的用例 | 上述 #1/#2 以及强制色、动效、键盘行为缺少回归保护；后续改 Field 合并逻辑或 Radio 样式时测试不会失败 | 轻微 |
| 6 | 演示没有覆盖 Field 整组禁用和菱形方案下的组 | 参考 `Field.stories.tsx:81-86` 展示 `<Field group label disabled>` + 横排 RadioGroup；`Choice.stories.tsx:177-183` 展示菱形容器里的 RadioGroup | `RadioGroup.demo.vue:44-72` 的两个 Field 示例只有 required/help 和 error，没有 disabled Field；`:16-42` 的三组是竖排、横排、整组禁用，没有 `data-choice="diamond"` 的组。菱形只在 `Radio.demo.vue` 里单独演示 | 演示站看不到 Field 禁用传导到每个选项、以及菱形方案下组布局的实际效果；组件本身已实现这些路径 | 轻微（仅演示） |

##### 对齐核验（无差距项）

| 维度 | 参考证据 | 当前实现 | 结论 |
|------|----------|----------|------|
| 组根语义 | `Radio.tsx:98-113`：`role="radiogroup"`，`aria-labelledby` 仅在非 group Field 时指向 Field 标签，`aria-describedby` / `aria-invalid` / `aria-required` / `aria-disabled` 按状态输出，`data-orientation` 标记方向 | `RadioGroup.vue:121-134`：同名属性与条件逐项对应，`:129` 也写 `data-orientation` | 一致 |
| 组布局 | `Radio.tsx:108-112`：`flex`；竖排 `flex-col`；横排 `flex-wrap gap-x-6`，即 24px 列间距 | `RadioGroup.vue:137-151`：`display:flex`；`--vertical` 为 `flex-direction:column`；`--horizontal` 为 `flex-wrap` + `column-gap:1.5rem` | 数值与换行行为一致 |
| 排版 / 行高 | `choice-style.ts:7`：`min-h-10 items-start gap-2 py-2 text-base text-ink`；`text-base` 在 `theme.css:321-322` 为 16px / 1.6 | `Radio.vue:116-124`：`min-height:2.5rem`、`align-items:flex-start`、`gap:.5rem`、`padding-block:.5rem`、16px / 1.6、`var(--ef-ink)` | 一致 |
| 控件尺寸 | `choice-style.ts:25,31,38`：input / frame 20px、2px 描边、记号 8px；`Radio.tsx:176` 的圆点 `size-2` | `Radio.vue:140-162`：frame 20px、input 20px、2px 边；`:180-191`：8px 圆点 | 一致 |
| 菱形方案 | `choice-style.ts:25`：`choice-diamond:size-3.5 rotate-45`、禁用已选仍实心；`Radio.tsx:168,176`：`rounded-none`、隐藏圆点 | `Radio.vue:208-220`：14px、`rotate:45deg`、`border-radius:0`、隐藏 `.ef-radio__mark`、禁用已选用 `ink-disabled` 实心 | 一致 |
| 颜色 / 状态 | `choice-style.ts:25,38`：未选 `surface-sunken` + `line-strong`，悬停未选 `ink-secondary`，选中 `surface-inverse`，错误 `danger`，禁用 `ink-disabled`；记号 `accent-ink-inverse` | `Radio.vue:151-197` 使用同名语义令牌；`_tokens.scss:20-130` 的亮/暗值与参考 `theme.css:23-176` 相同 | 静态一致 |
| 动效 | `choice-style.ts:25,38`：底色/边色 `transition-colors`，记号 `transition-opacity`，都是 `--duration-fast`（`theme.css:366` 为 200ms）和 `ease-standard`（`:361`） | `Radio.vue:159-160`：背景/边框 200ms `--ef-duration-fast` `--ef-ease-standard`；`:190`：透明度同参数；`_tokens.scss:309,313` 为 `ease` / 200ms；减少动态效果时 `:464-474` 压到 0.01ms | 一致；参考的 `transition-colors` 还列了文字装饰/填充/描边，但圆本身没有这些内容 |
| 切换 / 键盘 / 表单 | `Radio.tsx:53-55`、`:131-185`：原生 radio，共用组 `name`，方向键和 Tab 交给浏览器；点击当前项不重复通知；`required` / `name` 直接落到 input | `RadioGroup.vue:120-135` + `Radio.vue:83-109`：原生 `input type=radio`，同一 `name`、`:checked` 由组值计算，label 包住 input；`select()` 再点当前项提前返回（`RadioGroup.vue:84-89`） | 一致 |
| 焦点环 | `lib/focus-ring.ts:2-3`：`focus-visible:outline-2 outline-offset-2 outline-focus` | `_mixins.scss:11-16` + `Radio.vue:161`：2px 实线、2px 偏移、仅 `focus-visible` | 一致 |
| 强制色 | `forced-colors.check.ts:599-624`：选中圆为 `Highlight`、中心为 `HighlightText`、未选不是实心；`:1198-1224`：禁用项标签为 `GrayText`；参考 `Radio.tsx:174-180` 处理禁用记号 | `Radio.vue:222-244`：`Highlight` / `HighlightText` / `GrayText` / `Canvas` 的映射逐项对应，菱形禁用已选也是 `GrayText` 实心 | 静态一致 |
| 图标 | 参考没有图标组件；圆点是 `Radio.tsx:172-180` 的 `span`，菱形由 input 自身变换 | 当前同样没有图标；圆点是 `.ef-radio__mark`，菱形由 `.ef-radio__input` 变换（`Radio.vue:105,208-216`） | 一致：没有图标差异 |
| Field 传导 | `Field.tsx:79-82,124-135` 把 `disabled` / `required` / `invalid` / `describedBy` 放进 context；`Radio.tsx:79-82` 组读取 | `Field.vue:65-73` 提供同一组字段；`RadioGroup.vue:102-117` 读取并 `provide`；`Radio.vue:67-73` 合并 | 一致；`<Field group>` 的命名仍由 legend 负责 |

##### 需浏览器确认

- **水平组在窄屏/长标签下的实际换行**：静态是 `flex-wrap` + 24px 列间距，与参考 `gap-x-6` 相同；参考没有 RadioGroup 的窄屏 browser-check，建议在 900px 以下、`Field group` 里、长标签和混合中英文下量一次每行间距与首行对齐。
- **参考 hover 的最终计算状态**：参考 `choice-style.ts:25` 同时列了 `group-hover:border-ink-secondary`、`checked:border-surface-inverse`、`aria-invalid:border-danger`、`disabled:border-ink-disabled`，最终值取决于 Tailwind 变体排序；当前 `Radio.vue:163-165` 显式排除 `:checked` / `:disabled` / `[aria-invalid=true]`，按 `form.md:342,345` 的意图只让“未选”变灰、错误保持红色。需在参考构建里实际悬停已选/错误/禁用项，确认两边最终颜色。
- **强制色的实际渲染**：静态 CSS 已逐项映射，但 `Highlight` / `HighlightText` / `GrayText` / `Canvas` 由操作系统和浏览器决定；需在 forced-colors 模拟下截图选中、未选、禁用已选、禁用未选四态，重点看 8px 圆点是否仍可见。
- **记号淡入淡出与减少动态效果**：当前是 200ms opacity 过渡，减少动态效果下走 0.01ms；参考 `motion.check.ts:253-294` 检查的是记号不透明度，建议录屏对比快速换项和长按方向键时的收尾。
- **非 group Field 的读屏结果**：静态可确认多个 input 共用同一个 `id`；需在 NVDA / VoiceOver 里确认第一个选项是否把 Field 标签并入自己的名称、后续选项是否正常，以及 Field 标签点击是否只落到第一个单选。
- **逐项 `aria-describedby` 的重复程度**：在带 help + error 的 `<Field group>` 里连续用方向键换项，确认读屏是否每个选项都重复播报说明；参考只在组上挂一次。
- **水平组的 ARIA 方向**：参考 `Radio.tsx:107` 与当前 `RadioGroup.vue:129` 都只输出 `data-orientation`，没有 `aria-orientation`；`role=radiogroup` 默认被当作 vertical。需在水平组上确认读屏是否误报方向；这是参考与当前共同的 ARIA 缺口，不计入对齐差距，若补建议两边一起补。
- **暗色 / 反色主题**：令牌值与参考相同，仍需在 `data-theme="dark"` 和 `data-theme="inverse"` 下各看一遍选中、禁用选中和错误态，确认圆点对比度。
- **原生自定义元素组合**（项目入口风险，非参考对照）：`src/web.ts:48-61` 为每个自定义元素创建独立 Vue app；`RadioGroup` 的 `provide`（`RadioGroup.vue:107-117`）与 `Radio` 的 `inject`（`Radio.vue:46`）静态判断无法跨 `<ef-radio-group>` / `<ef-radio>` 两个实例共享组状态。参考没有原生入口，需按项目的原生用法实测；若确实断开，应在文档里明确限制或建议用 Vue 入口 / `mount()`。
- **RTL / 缩放 / 触屏**：当前与参考都使用逻辑上对称的间距和原生 radio，静态无差异；尚未做 RTL、浏览器缩放和粗指针下的实际量取。

##### 复核

- 已检查的变体/状态：竖排默认、横排、整组禁用、组内单个禁用、`defaultValue` 初始选中、无选中、受控 / 非受控、外部拒绝更新、点击已选项、显式 `name`、自动 `name`、普通 Field、`<Field group>`、Field 的 help / error / required / disabled、菱形容器、长标签、空标签、亮色 / 暗色 / 反色令牌、`focus-visible`、强制色、200ms 动效、原生方向键与 Tab、表单提交语义。
- 已确认一致：`role=radiogroup` 与 ARIA 状态、竖/横方向类与 `data-orientation`、24px 横向列间距、40px 最小行高、8px 间距、16px/1.6 正文、20px 圆 / 2px 边 / 8px 点、14px 菱形、所有状态色、2px 焦点环、200ms `ease`、减少动态效果、原生单选组键盘行为。
- 非差距差异：React 的 `value` / `onValueChange` 在 Vue 里对应 `modelValue` / `valueChange`（同时提供 `update:modelValue`），这是框架写法差异；`defaultValue`、`name`、`disabled`、`required`、`orientation` 语义一致。参考把 `data-orientation` 写在 `{...props}` 之后，当前 fallthrough 允许调用方覆盖同名 `data-*`；正常用法不涉及，未计入差距。当前 `RadioGroupContext` 与 `RADIO_GROUP_KEY` 是额外公开导出，不影响行为。
- 测试状态：只读运行 `RadioGroup.test.ts` + `Radio.test.ts`，9 个用例全部通过；这些用例没有覆盖上表的普通 Field、单个禁用、显式 name、键盘、强制色、记号过渡和原生自定义元素路径。
- 未覆盖：真实浏览器截图与交互回放、屏幕阅读器实测、RTL、打印样式、浏览器缩放、触屏 / 粗指针、原生 `<ef-radio-group>` 的真实挂载；参考侧没有 RadioGroup 专用 story / browser-check，只有 Choice / Field 故事与间接的强制色、动效检查。


</details>

<a id="audit-form-resourcechip"></a>

### form / ResourceChip

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 2 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/ResourceChip.md`

<details>
<summary>展开 ResourceChip 的完整审计</summary>

#### ResourceChip

##### 结论
- 参考对应：`reference-endfield/packages/ui/src/components/chip/ResourceChip.tsx`；故事 `apps/docs/stories/ResourceChip.stories.tsx`；该组件无 `browser-checks/*.check.ts`
- 总体差距：轻微
- 一句话：尺寸、排版、图标底托、颜色、等宽数字和 label 的 ARIA 处理已逐项对齐；只剩图标底托“无条件渲染 + CSS 折叠”的结构差异，以及测试对字体/等宽数字的锁定缺口。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 无图标时仍输出图标底托节点，用 `:empty` 折叠；参考只在有 `icon` 时才渲染底托 | `ResourceChip.tsx:51-58`：`{icon && (<span aria-hidden="true" class="inline-flex size-5 ... rounded-full bg-on-control/15 [&_svg]:size-3">…</span>)}` | `ResourceChip.vue:42-44` 无条件渲染 `.ef-resource-chip__icon`；`:empty { display: none }` 在 `ResourceChip.vue:108-110`；有图标时靠 `:has(.ef-resource-chip__icon:not(:empty))` 把左内边距改为 `0.125rem` / `0.25rem`（`ResourceChip.vue:89-94`） | 常规用法无差异。若 `#icon` 插槽只剩空白文本节点，`:empty` 不匹配，会多出一个 20px 空圆，且左边距仍缩到 2px/4px；参考不会出现这个空圆 | 轻微 |
| 2 | 测试未锁定技术字体与等宽数字 | `ResourceChip.test.tsx:6-10`：`toHaveClass("font-tech", "tabular-nums")` | `ResourceChip.test.ts:9-47`：只断言 label/aria-hidden、图标底托 aria 与 `sm` 尺寸；未断言 `font-tech` / `tabular-nums` 或等效 computed style | 当前无可见差异；后续改样式时若丢掉技术字体或等宽数字，测试不会报警，数字仍可能左右跳动 | 轻微 |

##### 需浏览器截图确认
- `Space Grotesk` 实际加载后的字形宽度与 `1,280` 在 24px / 28px 胶囊内的垂直居中；静态只能确认字体族与 `font-variant-numeric: tabular-nums`。
- 20px 圆底托在 24px / 28px 胶囊内的光学居中，以及 12px SVG 的实际视觉重量（参考 `[&_svg]:size-3`，当前 `0.75rem`）。
- 亮/暗主题下 `--ef-control` / `--ef-on-control` 的实际级联值；令牌数值静态相同，但页面级主题覆盖需实看。
- 空 `#icon` 插槽含空白文本节点时是否真的露出 20px 空圆（当前 `:empty` 折叠策略的边界）。
- `forced-colors` / 高对比模式下的底色与字色；两端都没有 ResourceChip 专用覆盖，实际随系统。
- 125% / 200% 缩放与窄容器下 `shrink-0`、`nowrap` 的溢出表现。

##### 复核
- 已检查的变体/状态：`sm` / `md`；有图标 / 无图标；有 label / 无 label；默认插槽；亮/暗主题令牌；静态展示。参考故事中的 7 个组合（md：燃料、矿样、补给箱、无图标；sm：燃料、矿样、无图标）在当前 demo 中均有对应覆盖。
- 未覆盖：真实浏览器像素（只读审计，不启动服务）；无参考 browser-check；RTL；强制颜色；原生 Web Component 包装（参考无此入口）。
- 已核对无差距：
  - 尺寸：sm `h-6` = 1.5rem、md `h-7` = 1.75rem；gap `0.25rem` / `0.375rem`；右内边距 `0.625rem` / `0.75rem`；有图标左内边距 `0.125rem` / `0.25rem`（`ResourceChip.tsx:16-29` vs `ResourceChip.vue:75-94`）。
  - 图标：20px 圆、`bg-on-control/15`、SVG 12px、`aria-hidden="true"`（`ResourceChip.tsx:51-58` vs `ResourceChip.vue:97-114`）。
  - 排版：`inline-flex`、`flex-shrink: 0`、`rounded-full`、`font-tech`、700、`line-height: 1`、`white-space: nowrap`、`text-on-control`、`tabular-nums`（`ResourceChip.tsx:43-49` vs `ResourceChip.vue:61-73`）。
  - 颜色令牌：`control #383838`、`on-control #eeeeee`，亮/暗两套取值相同（`theme.css:54-57`、`133-136` vs `_tokens.scss:52-55`、`132-135`）。
  - ARIA：图标底托（存在时）`aria-hidden="true"`；有 label 时 value 的 `aria-hidden="true"` 且追加 sr-only 文本；无 label 时 value 正常可读（`ResourceChip.tsx:52-60` vs `ResourceChip.vue:42-53`；`ResourceChip.test.tsx:12-24` vs `ResourceChip.test.ts:10-38`）。
  - 动效/切换/交互：两端均无（静态 `<span>`，无 hover / focus / disabled / transition）。
  - `sr-only`：当前 mixin 与 Tailwind `sr-only` 的属性序列一致（`_mixins.scss:142-152`）。
  - 字体特性：参考 `--font-tech--font-feature-settings: "tnum" 1` 加 `tabular-nums`，当前 `font-variant-numeric: tabular-nums`；规范上等效。
  - 备注：当前根节点多一个 `data-size`（`ResourceChip.vue:40`），参考无此属性；无视觉或读屏影响，仅 DOM 差异。当前 value 的 `display: block` 在 flex 子项中会被块化，与参考 inline span 视觉等效。


</details>

<a id="audit-form-segment"></a>

### form / Segment

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/Segment.md`

<details>
<summary>展开 Segment 的完整审计</summary>

#### Segment

##### 结论
- 参考对应：`reference-endfield/packages/ui/src/components/segmented-control/SegmentedControl.tsx` 内的 `Segment`（178-243 行）＋同文件 `SegmentedControl` 的选中墨块；故事 `apps/docs/stories/SegmentedControl.stories.tsx` 的 `WithIcons` / `States` / `Narrow`；浏览器检查 `apps/docs/browser-checks/segmented.check.ts`、`forced-colors.check.ts:300-350`、`motion.check.ts:2409-2518`。参考没有独立的 Segment 文件或独立故事。
- 总体差距：轻微
- 一句话：图标 14/16/20px、间距 6/8/10px、内边距 12/16/24px、32/40/56px 高、等宽、200ms 滑动、焦点环、强制颜色和单选 ARIA 都已对齐；剩余是图标节点多包一层带来的 DOM/选择器差异、scoped 样式压过使用方 class、轨道滚动时墨块少算滚动偏移，以及缺少参考那套浏览器级回归。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 每段常驻一个图标壳，图标尺寸作用域也从“段内所有 svg”收窄到 `#icon` 槽 | `SegmentedControl.tsx:225-240` 在 label 内直接渲染 `<input>`、`{icon}` 和条件文字 span；`158-162` 的 `segmentPadding` 用 `[&_svg]:size-3.5/4/5` 给段内所有 svg 定 14/16/20px | `Segment.vue:95-98` 固定输出 `<span class="ef-segment__icon">` 再输出 `.ef-segment__label`；`144-157` 只给这个壳定 `--ef-segment-icon`，并且只对壳内 svg 做 `:deep(svg)`；`151-153`、`168-170` 用 `:empty` 隐藏空壳/空文字 | 默认文字段和图标段视觉一致；但 `label span` / `label > span:first-child` 会先命中隐藏的图标 span（参考的窄容器检查 `segmented.check.ts:341` 正是按 `label span` 找文字），默认文字槽里的 svg 也不再被强制成 14/16/20px；使用方自定义图标/文字样式、移植参考检查时会错位 | 轻微 |
| 2 | 使用方传 `class` 无法覆盖选中底、字色、内边距等段样式 | `SegmentedControl.tsx:177、199-223` 把 `className` 放在 `cn()` 最后，注释明确“`className` 给这一段的外壳”；`lib/cn.ts:35-36` 用 `twMerge` 移除冲突的旧 utility，因此 `className="bg-…"`、`px-…` 能覆盖组件默认 | `Segment.vue:77` 的 label 通过 Vue attrs 透传接收 class，但基础 `padding-inline/gap`（`112-113`）和选中/禁用/悬停规则（`173-192`）写在 scoped SCSS 里，编译成 `.ef-segment[data-v-…]` / `.ef-segment[data-selected][data-v-…]`，特异性高于普通 class；项目自己的 `src/lib/cn.ts:8-9` 也明确不做 tailwind-merge 式冲突覆盖 | 用 `class="bg-…"`、`class="px-…"` 定制一段时参考生效，当前会被组件样式压回；只能加 `!important`、内联 style 或改设计令牌。默认外观不受影响 | 轻微 |
| 3 | 轨道自身滚动时，Segment 的选中墨块不跟随滚动量 | `hooks/useIndicator.ts:42-47` 的 x/y 计算包含 `+ node.scrollLeft` / `+ node.scrollTop` | `SegmentedControl.vue:169-172` 只算 `(rect.left - box.left) / scale - clientLeft`、`(rect.top - box.top) / scale - clientTop`，没有加滚动量 | 参考允许用 `className` 给轨道加 `overflow-x:auto`；一旦轨道真的滚动，墨块会停在原处，和当前段错位。默认不可滚动的分段选择无影响。属于父组件绘制、影响 Segment 选中底 | 轻微 |
| 4 | 缺少参考的浏览器级行为/视觉回归 | `segmented.check.ts:59-348` 覆盖键盘换值、Tab 只停一次、焦点环、各段等宽、40px 高、选中块、无选中、禁用、表单提交、窄容器截断；`forced-colors.check.ts:300-350` 覆盖 Highlight/GrayText/`forced-color-adjust`；`motion.check.ts:2409-2518` 覆盖 200ms 滑动、首次到位、改宽不滑、中途改道、无→有淡入、减少动态效果 | `Segment.test.ts:23-68` 只有 4 条（选中/data、图标 aria、单段禁用、脱离组报错）；`SegmentedControl.test.ts:25-105` 6 条（语义、defaultValue、切换、受控、尺寸/禁用、Field）；仓库没有 browser-check 目录或对应脚本 | 图标壳、class 覆盖、滚动偏移、强制颜色、动效和窄屏截断都没有自动回归，后续改动只能靠人工看演示 | 轻微 |

##### 已核对为一致（无差距）
| 维度 | 参考 | 当前 | 结论 |
|---|---|---|---|
| 尺寸与内边距 | `input/control-box.ts:15-19` 的 `h-8/h-10/h-14`；`SegmentedControl.tsx:158-162` 的 gap 6/8/10、px 12/16/24、svg 14/16/20 | `SegmentedControl.vue:269-292` 的 `--ef-segment-gap` 6/8/10、`--ef-segment-pad` 12/16/24、`--ef-segment-icon` 14/16/20；高度 2/2.5/3.5rem | 一致 |
| 排版 | `SegmentedControl.tsx:200-201、238-240`：`relative flex min-w-0 items-center justify-center font-medium whitespace-nowrap select-none`，文字 `min-w-0 truncate pointer-events-none` | `Segment.vue:106-121、160-170`：同样的 flex 居中、`font-weight:500`、nowrap、`min-width:0`、省略号截断、文字不接收指针 | 一致 |
| 等宽 | `SegmentedControl.tsx:134-153`：`inline-grid max-w-full auto-cols-fr grid-flow-col p-0.5` | `SegmentedControl.vue:255-261`：`inline-grid; max-width:100%; grid-auto-columns:1fr; grid-auto-flow:column; padding:.125rem` | 一致 |
| 颜色与状态 | `SegmentedControl.tsx:207-221`：未选 `ink-secondary`、hover `ink + ink/5`；选中 `surface-inverse + ink-inverse`；禁用 `ink-disabled`；选中又禁用 `disabled + on-disabled` | `Segment.vue:117、173-192`：同四组颜色与 hover 5% 墨色；选中不加粗 | 一致 |
| 动效 | `lib/motion.ts` 的 `indicator`：translate/width/height/opacity 200ms ease，`off` 只过渡 opacity，`instant` 无过渡；`useIndicator.ts:30-67` 的 on/off/instant 判定 | `SegmentedControl.vue:144-201、307-338`：同一套 200ms、`off` 只留 opacity、`instant` 直接落位；`Segment.vue:119-120` 的字色/底色同拍过渡 | 一致 |
| 切换与交互 | `SegmentedControl.tsx:225-235` 原生 radio + `context.select(value)`；已有 test 覆盖点击、重复点击不通知、受控、键盘方向键、表单提交 | `Segment.vue:82-93` 原生 radio + `@change="select"`；`SegmentedControl.vue:89-105` 去重、受控回拉；`SegmentedControl.test.ts` 覆盖对应交互 | 一致 |
| 焦点 | `SegmentedControl.tsx:203`：`has-focus-visible:z-1 outline-2 outline-offset-2 outline-focus` | `Segment.vue:138-142`：`:has(input:focus-visible)` + `z-index:1` + 2px outline + 2px offset | 一致 |
| 强制颜色 | `SegmentedControl.tsx:140-143、210-221`：选中 Highlight/HighlightText、选中禁用 GrayText/Canvas、未选禁用 GrayText、`forced-color-adjust:none` | `Segment.vue:194-209`、`SegmentedControl.vue:341-343、402-419`：同样的系统色映射与 `forced-color-adjust` | 一致 |
| ARIA | `SegmentedControl.tsx:123-129、225-235`：radiogroup、`aria-labelledby/describedby/invalid/required/disabled`；每段 input 的 `aria-label/aria-invalid/required` | `SegmentedControl.vue:231-248`、`Segment.vue:82-93`：同一组属性；Field 内名称、帮助、错误和必填关联一致 | 一致 |

##### 需浏览器确认
- 空图标 span 在 `:empty` 下是否真的计算为 `display:none`、不占 gap；用 `label span` 查文字时是否会落到 `.ef-segment__label` 而非图标壳。
- icon-only 的多行写法若留下空白文本节点，`:empty` 是否失效并多出 gap/文字宽度。
- 320px 窄屏 + 图标 + 文字时，固定 14/16/20 的图标壳与参考可收缩 svg 的最终宽度、截断位置是否一致。
- 给轨道加 `overflow-x:auto` 后实际滚动，墨块偏移量是否等于 `scrollLeft`（静态已确认当前少加滚动量）。
- className 覆盖：编译后 scoped 选择器 vs utility 的实际计算值；至少验证选中底、文字色、水平内边距三项。
- 强制颜色模式：选中段角点/`::after` 是否为 Highlight，选中又禁用是否 GrayText，焦点环是否 Highlight，文字是否 HighlightText/Canvas。
- 亮/暗/反色主题下选中块与轨道的对比度、hover 5% 墨色、2px offset 焦点环的观感。
- 键盘：Tab 只停一次、方向键到头绕回、禁用段被跳过；鼠标点击不出现 focus-visible 环。
- 动效：200ms、隐藏轨道恢复无过渡、无选中→有选中只过渡 opacity、同项改宽直接到位、中途改道从半路出发。

##### 复核
- 已检查的变体/状态：文字段、图标+文字、只有图标；sm/md/lg；sunken/outline；未选、选中、hover、整组禁用、单段禁用、选中又禁用；无选中、首次选中、换段、中途改道、隐藏轨道重现；focus-visible 与鼠标点击；强制颜色；Field 内 label/help/error/required/disabled；320px 窄容器；减少动态效果；RTL（内边距对称）。
- 未覆盖：真实浏览器截图、读屏软件实际朗读、原生 `<ef-segment>` 自定义元素的 `aria-label` 传递、SSR 首帧、暗色/反色主题的像素级对比。
- 说明：参考用 `icon` prop，当前用 `#icon` 插槽，属于 Vue 化的 API 差异，不按视觉缺口计；当前 icon-only 的 `aria-label` 能落到内部 input，可访问名对齐。当前常驻空图标 span 与参考“图标节点直接渲染、文字条件渲染”的结构不同，已单列为第 1 项。


</details>

<a id="audit-form-segmentedcontrol"></a>

### form / SegmentedControl

- 总体：**中等**
- 差距：0 严重 / 0 中等 / 0 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/SegmentedControl.md`

<details>
<summary>展开 SegmentedControl 的完整审计</summary>

#### SegmentedControl

##### 结论
- 参考对应：`packages/ui/src/components/segmented-control/SegmentedControl.tsx`（同文件的 `Segment` 也参与本组件的选中、焦点与禁用外观），故事 `apps/docs/stories/SegmentedControl.stories.tsx`；清单 `checks` 为空，但参考仓库存在 `apps/docs/browser-checks/segmented.check.ts`，已纳入复核。当前拆成 `SegmentedControl.vue` + `Segment.vue`。
- 总体差距：轻微（1 项中等）
- 一句话：轨道/分段的结构、三档尺寸、颜色、等宽与截断、墨块 200ms 滑动、键盘和 ARIA 基本 1:1；差距集中在 invalid 聚焦墨线、轨道多出的 hover 边线，以及 ref、滚动偏移、演示与测试覆盖等边缘。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | invalid 聚焦时仍画墨色轨道线，盖住 danger 边线 | `SegmentedControl.tsx:146-150` 只有正常态才接 `controlLine(variant)`；`control-box.ts:93` 的条件是 `!disabled && !invalid && !readOnly`；`SegmentedControl.test.tsx:283-297` 专门断言 Field invalid 时 `border-danger` | `SegmentedControl.vue:351-378` 无条件定义 `.ef-segmented::before` 并在 `:focus-within` 时擦出；`:389-391` 的 `.is-invalid` 只把边线改红，没有隐藏 `::before` | sunken 聚焦时，2px 红底线被同位置的墨线覆盖；outline 聚焦时，四边红框被墨框覆盖。错误说明还在，但控件边线的错误信号在焦点内消失；参考 invalid 完全不画聚焦墨线，红边保留 | 中 |
| 2 | 轨道多出 hover 边线加深，参考没有 | `SegmentedControl.tsx:134-151` 轨道类里没有 hover；悬停只落在 Segment 上（`:221` 的 `hover:bg-ink/5 hover:text-ink`） | `SegmentedControl.vue:380-386` 给 sunken/outline 的整条轨道加 `:hover` 边线变色 | 鼠标进入整组（包括 padding、禁用段附近）时，外边缘由 line-strong 变 ink-secondary，多出参考没有的第二层 hover 动效；单独禁用的段附近会显得像可交互 | 轻 |
| 3 | 没有把轨道 DOM 暴露给父组件 | `SegmentedControl.tsx:86,131` 把外部 `ref` 与内部量位置用的 ref 合并到轨道；`SegmentedControl.test.tsx:149-180` 断言 `ref.current` 就是 `role=radiogroup` 的轨道 | `SegmentedControl.vue:128,232` 只有内部 `trackEl`，全文没有 `defineExpose` / `expose` | 使用方给 `<SegmentedControl ref>` 拿到的是组件实例而不是轨道，不能直接测量、滚动或读取轨道；参考可以直接拿 DOM | 轻 |
| 4 | 指示器 x/y 未计入轨道自身的滚动偏移 | `useIndicator.ts:42-47` 在 x/y 上加了 `node.scrollLeft` / `node.scrollTop` | `SegmentedControl.vue:169-172` 只减 `clientLeft` / `clientTop` | 默认轨道不滚动，所以默认用法无影响；使用方给轨道加 `overflow:auto` 并滚动后，墨块会整体偏离选中段 | 轻 |
| 5 | 指示器初始化缺少 `ResizeObserver` 存在性保护 | `useIndicator.ts:119` 在 `typeof ResizeObserver === "undefined"` 时直接返回 | `SegmentedControl.vue:211-215` 在 `onMounted` 里无条件 `new ResizeObserver` | 在不支持 ResizeObserver 的旧浏览器/精简运行时，挂载即抛错，整组不可用；现代浏览器和项目测试的 polyfill 下无影响 | 轻 |
| 6 | 轨道列定义是 `1fr`，参考是 `minmax(0,1fr)` | `SegmentedControl.tsx:136` 用 Tailwind `auto-cols-fr`，其标准展开为 `grid-auto-columns: minmax(0, 1fr)` | `SegmentedControl.vue:259` 写的是 `grid-auto-columns: 1fr` | 当前分段和文字都有 `min-width:0`（`Segment.vue:109,160-166`），正常窄容器应仍能等宽截断；但轨道最小尺寸更依赖子项兜底，长文本/混合图标在极窄容器里是否溢出或列宽不等需浏览器确认 | 轻 |
| 7 | 演示站状态编排与参考故事不一致 | `SegmentedControl.stories.tsx:43-61` 三档尺寸各自独立 `defaultValue="standard"`；`:96-114` 两个图标组独立（grid / list）；`:63-78` 用 `Input variant="outline"` 做同高对照；`:141-202` 用 `<form>` 提交后才显示错误与输出；`:143` 的 `missing` 初始为 false | `SegmentedControl.demo.vue:11-13` 三档共用 `density`；`:14,59,78` 两个图标组共用 `view`；`:40-45,175-182` 手写 `.plain-input` 代替 Input；`:15,128-132` 的 `shift=""` 使“值守班次”初始就显示错误；`:118-141` 没有 `<form>`，输出随 v-model 实时变化 | 演示站不能像参考那样让三档和两个图标组各自独立地展示不同选中值；描边组的输入框高度不受 32/40/56 三档控制，和分段选择可能差约 2px；必填字段一进页面就是错误态，和参考“提交后才报错”不一致 | 轻 |
| 8 | 单测没有覆盖参考的关键行为 | `SegmentedControl.test.tsx:95-110` 指示器；`:149-180` ref；`:182-192` 无初始值；`:194-202` 键盘；`:204-214` 表单提交；`:216-253` 禁用交互；`:323-329` 焦点环；`segmented.check.ts:129-203` 等宽/墨块/宽度不变，`:334-348` 窄容器 | `SegmentedControl.test.ts:25-106` 只有语义、默认值、点击、受控、尺寸/变体/禁用属性、Field 关联 | 指示器位置与过渡、键盘换值、表单提交、ref、焦点环、窄容器截断这些最容易回归的行为，现有测试都拦不住；演示站也不覆盖键盘和表单提交 | 轻 |

##### 需浏览器确认
- invalid + 聚焦时，sunken 的墨线是否完全盖住 2px 红底线、outline 的墨框是否完全盖住 1px 红框；亮色/暗色/反色三套都需截图确认。
- 轨道 hover 边线加深是否真的可见、是否与参考的无 hover 外框在观感上明显不同；同时看单段禁用时 hover 轨道是否误导。
- `grid-auto-columns:1fr` 与参考 `minmax(0,1fr)` 在 14rem 窄容器、混合图标/文字、三档字号下是否仍等宽且不溢出；静态推导应被 `min-width:0` 兜底，但需真实排版确认。
- 只有图标的段在 sm/md/lg 下是否没有空文本节点/空图标节点造成的额外 gap，图标是否分别落在 14/16/20px；模板静态编译显示未传的 slot 不会生成默认内容。
- 鼠标点击段落后是否只出现轨道聚焦线而不出现段上的 2px 焦点环（当前用 `:focus-visible`，与参考一致，但需目标浏览器确认）。
- 轨道被缩放、页面缩放或使用方加 `overflow:auto` 并滚动时，墨块与选中段的几何是否仍重合；当前已处理祖先缩放，未处理轨道自身滚动。
- 演示站 `.plain-input` 的实际高度与参考 `Input variant="outline"`（md 40px）相差多少；以及“值守班次”初始错误态的实际观感。
- 亮色/暗色/反色与 forced-colors 下，墨块、选中字、禁用字、焦点环的最终颜色；token 值与参考一致，仍需真实高对比模式截图。

##### 复核
- 已检查的变体/状态：sunken、outline；sm 32px / md 40px / lg 56px；字号 14/16/20px、行高 1.4/1.6/1.2、轨道 padding 2px、段内 gap 6/8/10px、段内水平 padding 12/16/24px、图标 14/16/20px；默认、未选、选中、悬停、focus-visible 焦点环、focus-within 擦线、整组禁用、单独禁用、选中且禁用、invalid、无初始值、窄容器截断；图标+文字、只有图标；亮色/暗色/反色 token、forced-colors、减少动态效果。
- 动效：墨块 `translate/width/height/opacity` 200ms ease-standard；首次到位、改尺寸、隐藏后重新量到都直接落位；从无到有只淡入 opacity，从有到无原地淡出；焦点线擦出 300ms ease-exit、收回 200ms ease-standard；段文字/底色 200ms。
- 键盘与 ARIA：原生 radio group，整个控件一个 Tab 停靠点，方向键换值并绕回、跳过禁用段，空格选中；group 的 `role=radiogroup`、`aria-labelledby`、`aria-describedby`、`aria-invalid`、`aria-required`、`aria-disabled`；radio 的 `name/value/checked/disabled/required/aria-label/aria-invalid`；`name` 随表单提交；Field 的标签/帮助/错误/禁用/必填关联。
- 等价实现未计差距：Segment 用 span 包 icon/text、参考直接渲染 icon/children，空槽用 `:empty` 隐藏；当前多出的 `data-invalid`、轨道 cursor、outline forced-colors 聚焦线属于扩展；`syncRadios` 是 Vue 受控回写的补充，行为与参考的受控行为一致。
- 未覆盖：未启动 dev server/Storybook，未做真实截图；未验证原生 Web Component 入口、SSR/hydration、表单 reset、受控切非受控、页面缩放/轨道滚动、非 SVG 自定义图标、IME、真实 Windows 高对比模式；未修改项目或参考仓库任何源码。


</details>

<a id="audit-form-select"></a>

### form / Select

- 总体：**中等**
- 差距：0 严重 / 7 中等 / 7 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/Select.md`

<details>
<summary>展开 Select 的完整审计</summary>

#### Select

##### 结论
- 参考对应：`packages/ui/src/components/select/Select.tsx`（外观复用 `input/control-box.ts`、`dropdown-menu/menu-style.ts`、`MenuCheck.tsx`；故事 `Select.stories.tsx`；浏览器检查 `select.check.ts`）
- 总体差距：中等
- 一句话：外框、尺寸、图标、选项排版和键盘基元基本对齐；深色面板的状态色、多选 ARIA、Portal 作用域和面板动效仍是简化版。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 深色（strong）面板里非选中项的高亮用了按压黄，不是 5% 墨色提亮；当前项被聚焦时还会被高亮规则盖成按压黄 | `menu-style.ts:49` `menuItemHover = "data-highlighted:bg-ink/5"`；`Select.tsx:333-343` 只有 `state.selected` 才用 `menuItemCurrent[variant]`，其余一律 `menuItemHover`；`menu-style.ts:61-66` strong 当前项是 `bg-action` | `SelectItem.vue:179-181` strong 面板 `[data-highlighted] { background: var(--ef-action-pressed) }`；tokens 里 `--ef-action: #fffa00`、`--ef-action-pressed: #eeea00`（`_tokens.scss:43-44`）；且高亮规则排在选中规则之后，`SelectItem.vue:165-177` 的当前项黄底会被它覆盖 | 键盘或鼠标经过时整行变近黄色，和当前项黄底几乎同色，选中与高亮分不清；参考只是轻微提亮 | 中等 |
| 2 | 多选 + strong 面板时，已选行被整行铺黄底 | `Select.tsx:337-341` 多选分支只给 `menuItemHover` + 选中时 `font-medium`，注释明确“不铺整行的底色”；`Select.test.tsx:324-341` 断言多选选中项没有 `bg-surface-muted` | `SelectItem.vue:112-119` 想把多选选中底改成透明，但 `SelectItem.vue:165-177` 的 strong 选中规则特异性更高（0,5,0 对 0,4,0），实际胜出；`Select.demo.vue:100-106` 正好演示了 strong + multiple + 已选值 | 深色多选下拉里所有已选项整行黄底，参考只有行首小方格 + 500 字重；演示页即可复现 | 中等 |
| 3 | 面板打开时不锁页面滚动 | `select.check.ts:69-78` 明确等 `html/body` 的 `overflow: hidden` 才继续断言；`Select.tsx:242-257` 的 Portal/Popup 没有关掉滚动锁 | `Select.vue:290` `:body-lock="false"`，把 reka 默认开启的滚动锁显式关掉 | 面板开着时滚轮/触摸仍能滚页面，面板只跟着触发器走；参考的浏览器检查在这一条会失败 | 中等 |
| 4 | 多选 listbox 没有 `aria-multiselectable` | `Select.test.tsx:255` 断言 `aria-multiselectable="true"`；`select.check.ts:181-188` 同样检查 | `Select.vue:220-229`、`281-305` 只把 `multiple` 传给 Root；reka 的 `SelectContentImpl.vue:344-345` 只写 `role="listbox"` 和 `data-state`，全库不写 `aria-multiselectable`（grep 确认） | 读屏只把它当普通单选列表，用户不知道可以连续多选 | 中等 |
| 5 | 全局“菱形表单符号”开关在 Select 里完全失效：多选小方格没有菱形样式，Portal 也不复制 `data-choice` | `MenuCheck.tsx:10-13,26,41`：祖先有 `data-choice="diamond"` 时内格缩到 12px、转 45°、不画对勾；`usePortalScope.ts:59-62` 把最近的 `data-choice` 抄到浮层；`Select.tsx:170` 用 `portalRef` 接上 | `SelectItem.vue:131-156` 只有 16px 方形（border 2px + 对勾）；`Select.vue:190-199` 只同步 `data-theme`，没有 `data-choice`；项目自己的 `utilities.scss:205` 虽有 `.ef-choice-mark` 菱形规则，Select 的小方格没有使用它 | 在 `<html data-choice="diamond">` 或局部 `data-choice="diamond"` 区域里，复选框/菜单勾选变成菱形，但 Select 的多选格仍是方的；局部区域下 Portal 也拿不到开关 | 中等 |
| 6 | 悬停会覆盖错误态/禁用态的边框颜色 | `control-box.ts:86-93` 把 hover 放在 `!disabled && !invalid && !readOnly` 分支里，禁用和错误态没有 hover 变深 | `Select.vue:391-396` 的 hover 选择器特异性 0,4,0（scoped 后）；`Select.vue:398` 的 `[data-invalid]` 是 0,3,0，`400-404` 的 `[data-disabled]` 也是 0,3,0，hover 胜出 | 悬停错误字段时红边变灰、错误提示消失；悬停禁用字段时边框也会变深，看起来像可交互 | 中等 |
| 7 | 面板进出场的时长、属性分配和退场位移与参考不同 | `menu-style.ts:24-35`：`transition-[opacity,translate] duration-[var(--duration-fast),var(--duration-base)] ease-[var(--ease-standard),var(--ease-exit)]`，即透明度 200ms/标准缓动、位移 300ms/退场缓动；退场只淡出（位移只写在 starting 上）；`motion.ts:8-15` 按 `data-side` 决定从哪一侧来 | `Select.vue:496` 进场整段 300ms `ease-exit`；`499-501` 退场 200ms；`537-549` 两个 keyframe 都同时改 opacity 和 translate，退场固定上移 4px，不区分 `data-side` | 淡入比参考慢 100ms；关闭时面板向上滑一下而不是原地淡出；面板翻到上方时进场方向相反 | 轻微 |
| 8 | 面板顶部黄条没有进场擦出；退场反而收回 | `menu-style.ts:32-34` 黄条 `data-starting-style:before:scale-x-0`、`transition-transform duration-base ease-exit`，打开时从 0 伸到半宽；没有退场收回规则 | `Select.vue:505-528` 黄条只有 `[data-state="closed"]::before { scale: 0 1 }`，没有 open/starting 的 0 起点，元素挂上就是 1 | 标志性的黄色顶条直接整条出现，没有参考的“从左擦出 300ms”；关闭时反而缩回（面板 200ms 就消失，条只收一半） | 轻微 |
| 9 | 占位文字不按参考做单行省略 | `Select.tsx:209,225` 单选/多选 Value 都带 `truncate`（`min-w-0 flex-1 truncate`） | `Select.vue:258,264` 的 `.ef-select__placeholder` 只有颜色；`.ef-select__value`（428-435）只 `overflow: hidden`，没有 `white-space: nowrap` / `text-overflow: ellipsis` | 长 placeholder 会换行后被硬裁，没有省略号；参考是单行截断加省略号 | 轻微 |
| 10 | 高对比模式下 strong 面板当前项没有系统“选中”竖条 | `menu-style.ts:58-65` strong 当前项专门补了 `forced-colors:before:...w-[3px] bg-[Highlight]`；`Select.test.tsx:212-221` 验证该分支 | `SelectItem.vue:165-171` strong 当前项 `::before { display: none }`（0,5,0）压过 `SelectItem.vue:187-192` 的 forced-colors 竖条（0,3,0），高对比下没有替代标记 | Windows 高对比模式下 strong 面板的当前项底色被系统换成 Canvas，竖条又被 display:none 去掉，只剩字重 500 可辨 | 中等 |
| 11 | Portal 只照抄最近的 `data-theme`，不解析 `inverse` 的相对主题 | `usePortalScope.ts:42-57` 遇到 `data-theme="inverse"` 会向上找真实基底主题并换算成 light/dark 再写到浮层 | `Select.vue:190-199` `syncPanelTheme()` 直接 `getAttribute("data-theme")`，把 `inverse` 原样写到 body 下的面板 | 反色带嵌在非根主题（例如亮页里的暗色容器）时，面板会按页面根主题再反一次，亮暗翻错 | 轻微 |
| 12 | 公开 API 比参考窄：`label`/`placeholder` 只收字符串，触发器 ref 不转发 | `Select.tsx:38-42` `SelectOption.label: ReactNode`；`51` `placeholder?: ReactNode`；`78-81` `ref?: Ref<HTMLButtonElement>` 明确给触发按钮 | `Select.vue:12-16` `SelectOption.label: string`；`20-23` `placeholder?: string`；组件没有 `defineExpose`/ref 转发到 `SelectTrigger` | 触发器里无法用图标或富文本做选项标签；外部拿不到触发器 DOM 做测量/聚焦 | 轻微 |
| 13 | 演示缺“默认打开”的面板状态 | `Select.stories.tsx:206-233` 有 `Open`、`OpenStrong`、`OpenMultiple` 三个 `defaultOpen` 故事，专门给截图核对 | `Select.demo.vue` 全篇没有 `default-open` 实例（只有普通交互示例，84-108 的多选也需要手动点开） | 演示站无法直接看到打开态、顶条、当前项和深色多选的静态样子，验收少一块 | 轻微 |
| 14 | 测试只覆盖点击路径，没覆盖参考检查里的键盘/ARIA/滚动/主题行为 | `Select.test.tsx:45-67` 键盘开合、方向键、回车、焦点回流；`238-273` 多选 `aria-multiselectable`；`select.check.ts:64-102` 位置与滚动锁 | `Select.test.ts`（42-231）只有点击选择、分组、禁用、Field、受控、表单提交；没有 keydown/Esc、滚动锁、`aria-multiselectable`、主题复制、菱形、strong 状态 | 表里的 3/4/5/10/11 出问题时测试不会报警 | 轻微 |

##### 需浏览器确认
- 面板贴近视口底部翻到上方后，进场位移方向是否真的与参考的 `data-side=top` 相反（静态看当前 keyframe 固定 `translate: 0 -4px`）。
- 顶部黄条“直接出现”和关闭时“缩回一半”的实际观感，用录屏或两帧截图比对。
- `#eeea00` 与 `#fffa00` 在深色面板真实显示器上的区分度，以及当前项在打开瞬间是否先变按压黄。
- Windows 高对比模式下 strong 面板当前项、普通多选选中项的可见标记。
- 在局部 `data-choice="diamond"` 容器里打开 Select，检查小方格是否仍为方形（静态已确认样式缺失，视觉需截图）。
- reka 基元在真实浏览器里的 Enter/方向键开合、Esc 关闭后焦点回到触发器、Dialog 内面板层级，是否与 `select.check.ts:22-212` 全部一致。
- 点击 Field 的 `<label>` 是否打开面板（参考 `select.check.ts:104-109`）。
- 长 placeholder 在窄容器里的换行/裁切形状。

##### 复核
- 已检查的变体/状态：`sm` / `md` / `lg`；`sunken` / `outline`；`plain` / `strong`；单选 / 多选；`invalid` / `disabled` / `required`；`open` / `defaultOpen`；Field 内；分组 / 分隔线；30 项长列表；窄容器；strong + multiple；forced-colors 的 CSS 分支；演示与测试文件。
- 未覆盖：真实浏览器键盘与读屏、动效逐帧、Windows 高对比实际渲染、Dialog 内层级、参考 `loop` 行为（参考文档未写，未敢判定）。


</details>

<a id="audit-form-selectgroup"></a>

### form / SelectGroup

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 2 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/SelectGroup.md`

<details>
<summary>展开 SelectGroup 的完整审计</summary>

#### SelectGroup

##### 结论
- 参考对应：`packages/ui/src/components/select/Select.tsx` 的 `SelectGroup`（363–381），标题样式共享 `dropdown-menu/menu-style.ts` 的 `menuGroupLabel`（68）；故事见 `apps/docs/stories/Select.stories.tsx` 的 `Groups`（98–115）。
- 总体差距：轻微
- 一句话：DOM 结构、组名 ARIA、标题排版与 12/8/4 的内边距都和参考一致；实际缺口只在公开 API——标题不能放图标/富文本，分组根节点的透传类型面比参考窄，没有发现用户可见的视觉差异。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 分组标题只接受字符串，不能放图标、徽标或带样式的文本 | `Select.tsx:363-366` 声明 `label: ReactNode`；`Select.tsx:376-378` 原样渲染进 `GroupLabel`（故事只用纯文本：`Select.stories.tsx:102,108`） | `SelectGroup.vue:5-8` 的 `SelectGroupProps.label: string`；`SelectGroup.vue:30` 用 `{{ label }}` 插值，HTML/组件会被转义或无法传入 | 想在组标题里加“已勘探 · 3”徽标、图标或快捷键时只能改组件源码；参考只需传 JSX | 轻微 |
| 2 | 分组根节点的公开属性类型面比参考窄 | `Select.tsx:363-366` 用 `Omit<ComponentProps<"div">, "style">`，允许 `id`、`data-*`、`aria-*`、事件与 `className` | `SelectGroup.vue:5-8` 只声明 `label`；`SelectGroup.vue:29` 没有显式 `v-bind="$attrs"`，虽然 Vue 单根节点会兜底透传 `class`/`id`/`data-*`，但导出的 `SelectGroupProps` 不描述这些能力 | 运行时大多可用，TS 用户和文档读者看不到这些入口；与参考的 API 契约不一致 | 轻微 |

##### 逐项核对
| 维度 | 参考 | 当前 | 结论 |
|---|---|---|---|
| 图标 | 标题本身无图标；`GroupLabel` 只承载 `label` | 标题同样无图标；无图标样式或插槽 | 一致（差距 1 是“不能加图标”的扩展性，不是现有样式缺失） |
| 排版 | `menuGroupLabel`：`text-xs` = 0.75rem/1.25，`text-ink-tertiary`（`theme.css:317-318,37,119,626`） | `SelectGroup.vue:44-46`：0.75rem、1.25、`--ef-ink-tertiary`（`_tokens.scss:34,117,285`，明暗主题同为 `#8a8a8a`） | 一致 |
| 尺寸/间距 | `px-3 pt-2 pb-1` → 左 12、上 8、下 4；单行内容盒 15px，总高约 27px | `padding: 0.5rem 0.75rem 0.25rem`（上 8 / 右 12 / 下 4 / 左 12），行高 1.25（`SelectGroup.vue:43`） | 一致 |
| 组容器 | Base UI `Select.Group`，默认 `div role="group"`（块级） | Reka `SelectGroup`，`div role="group"`，另加 `display:block`（`SelectGroup.vue:36-38`） | 一致 |
| 圆角/背景/边框 | 组和标题都没有独立背景、边框、圆角；面板统一 `py-1`（`menu-style.ts:28`） | 组和标题都没有背景/边框/圆角；面板 `padding-block:.25rem`（`Select.vue:491`） | 一致 |
| 动效/切换 | `SelectGroup` 自身无进出场或展开动效，随 Select 面板出现 | `SelectGroup` 自身无动效，沿用父级 `SelectContent` 的动画（`Select.vue:496-549`） | 一致（组不是动效承载者） |
| 交互 | 标签不可聚焦、不参与选项键盘顺序；组只做语义容器 | `SelectLabel` 渲染普通 `div`（`reka-ui/dist/Select/SelectLabel.js:25,33`），不在选项顺序里；组不拦截选择 | 一致 |
| ARIA | 参考单测要求 `role="group"` 且有可访问名：`Select.test.tsx:172-175` | Reka 的组输出 `role="group"` 和 `aria-labelledby`（`SelectGroup.js:28`），标签带同一 `id`（`SelectLabel.js:31-33`）；当前测试校验了 `aria-labelledby` 能指回“已勘探”（`Select.test.ts:119-124`） | 一致 |
| 深色/strong 面板 | 标题在 `data-theme="dark"` 作用域内取深色主题的 `ink-tertiary` | 面板 `data-variant="strong"` 时设 `data-theme="dark"`（`Select.vue:197-199,284`），标题用继承的 `--ef-ink-tertiary` | 一致（明暗同值 `#8a8a8a`，需看实际合成对比度） |
| 长标题 | 无截断，正常换行 | 无截断，`display:block` 正常换行 | 一致 |

##### 需浏览器确认
- 标题的计算盒：12px 字号、15px 行盒、上 8 / 右 12 / 下 4，总高 27px；在默认字体栈下与参考截图逐像素比对。
- `strong` 深色面板里 `#8a8a8a` 标题落在 `#1f1f1f` 面板上的实际对比度与视觉轻重（令牌值一致，但需截图确认观感）。
- 两个分组之间有 `SelectSeparator` 时，标题顶部间距（面板 4px + 标题 8px）与参考是否完全同高。
- 长标题换行后的行距、与首个选项之间的 4px 间距；以及 200% 缩放下的断行表现。

##### 复核
- 已检查的变体/状态：`Groups` 故事（已勘探 / 未开放）、`plain` 与 `strong` 面板、明暗主题、分隔线相邻分组、纯文本标题、空/未提供标题的渲染路径、`role="group"` 与 `aria-labelledby` 关联、标签键盘顺序与点击行为。
- 未覆盖：浏览器实拍与截图逐像素比对、真实字体加载后的基线偏移、高对比模式截图；未修改任何源码，未启动服务。


</details>

<a id="audit-form-selectitem"></a>

### form / SelectItem

- 总体：**中等**
- 差距：0 严重 / 4 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/SelectItem.md`

<details>
<summary>展开 SelectItem 的完整审计</summary>

#### SelectItem

##### 结论
- 参考对应：`packages/ui/src/components/select/Select.tsx` 的 `SelectItem`（318–361），共享 `packages/ui/src/components/dropdown-menu/menu-style.ts`（42–66）与 `MenuCheck.tsx`（16–45）；故事 `apps/docs/stories/Select.stories.tsx` 的 `Groups`（98–115）、`StrongPanel`（127–141）、`Multiple`（169–204）；浏览器检查 `apps/docs/browser-checks/select.check.ts`。
- 总体差距：中等
- 一句话：行高、间距、图标、字号、焦点环和键盘基元与参考对齐；真正的差距集中在 `strong` 面板的 hover/选中状态串色、`plain` 多选已选项失去 hover、缺少 `SelectItemText` 造成的 ARIA 悬空，以及高对比和 `data-choice="diamond"` 两个全局状态。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | `strong` 面板的高亮色不是 5% 墨色，而且会盖掉当前项的 `action` 底 | `menu-style.ts:49` `menuItemHover = "data-highlighted:bg-ink/5"`；`Select.tsx:333-343` 只有 `state.selected` 才用 `menuItemCurrent[variant]`，当前项不会再套 `menuItemHover`；`menu-style.ts:61-66` strong 当前项固定 `bg-action` | `SelectItem.vue:179-181` 在 strong 面板把 `[data-highlighted]` 设成 `--ef-action-pressed`（`_tokens.scss:44` = `#eeea00`）；该规则排在 `SelectItem.vue:165-177` 的选中规则之后且特异性相同，当前项被聚焦/悬停时也会从 `--ef-action`（`#fffa00`）变成 `#eeea00` | 深色面板里鼠标或键盘经过任意一行都会整行泛黄，和当前项几乎同色；非选中行文字仍是 `#fafafa`，落在 `#eeea00` 上对比度接近 1.1:1，几乎读不清；打开面板时当前项也会先呈按压黄，选中与高亮分不清 | 中等 |
| 2 | `strong` + 多选时，已选行被画成整行黄底墨字，等于把单选当前项样式套到多选 | `Select.tsx:333-343` 的 multiple 分支只加 `menuItemHover` 和选中时的 `font-medium`，不应用 `menuItemCurrent`；`Select.test.tsx:324-341` 断言多选选中项没有 `bg-surface-muted`；故事 `Select.stories.tsx:193-200` 专门有多选 strong 面板 | `SelectItem.vue:111-119` 原本把 `.is-multiple[data-state="checked"]` 设为透明，但 `SelectItem.vue:164-177` 的 strong 选中规则特异性更高（scoped 后约 0,5,0 对 0,4,0），最终胜出为黄底 + `on-action` 字色；`Select.demo.vue:100-106` 正好演示了 strong + multiple + 已选值 | 深色多选下拉里已选项整行黄底，看起来像单选当前项；行首对勾还在，但选中语义被双重强调，和参考的“只加粗 + 小方格”明显不同 | 中等 |
| 3 | `plain` 多选的已选行在 hover / 键盘高亮时没有 5% 墨底 | `Select.tsx:337-341` 多选分支对所有行都加 `menuItemHover`，选中只额外加 `font-medium`；`menu-style.ts:49` 高亮是 `bg-ink/5` | `SelectItem.vue:91-94` 的 `[data-highlighted]` 底被 `SelectItem.vue:111-119` 的 `.is-multiple[data-state="checked"] { background: transparent }` 以更高特异性压掉 | 在已选中的多选项上移动鼠标或走键盘没有可感知的 hover 反馈，只能靠指针位置判断当前在哪一行 | 轻微 |
| 4 | 选项文字没有用 Reka 的 `SelectItemText`，`aria-labelledby` 指向不存在的 id，选项也没有注册进 root 的 `optionsSet` | `Select.tsx:356-358` 用 `BaseSelect.ItemText` 包住 children；Reka 对应实现 `reka-ui/dist/Select/SelectItem.js:166` 固定输出 `aria-labelledby=textId`，由 `SelectItemText.js:42-46,53` 设置这个 id 并调用 `onItemTextChange` / `onOptionAdd` | `SelectItem.vue:66` 只是普通 `<span class="ef-select__item-text">`，没有 id，也没有引入 `SelectItemText`；全文件没有 `textValue` 或选项注册调用 | 每个 option 的 `aria-labelledby` 悬空；读屏通常回退到内容，但富文本/自定义标签时名称来源不稳定；Reka 的 `optionsSet` 为空，typeahead 只能靠 DOM `textContent` 兜底，后续依赖选项注册的路径（原生 select、required 等）退化 | 轻微 |
| 5 | 高对比模式 `strong` 当前项缺少系统 `Highlight` 左竖条 | `menu-style.ts:65` 给 strong 当前项专门补了 `forced-colors:before:absolute ... bg-[Highlight]`；`Select.test.tsx:212-221` 覆盖该分支 | `SelectItem.vue:165-171` 的 strong 当前项 `::before { display: none }`（约 0,5,1）压过 `SelectItem.vue:187-192` 的 forced-colors 竖条（约 0,3,1） | Windows 高对比模式下 selected row 的底色被系统换成 Canvas，竖条又被去掉，只剩字重 500 可辨；参考明确保留系统“选中”色标记 | 中等 |
| 6 | forced-colors 下“禁用且已选”的小方格仍按 `Highlight` 画成可用态 | `MenuCheck.tsx:27-33` 禁用分支优先，已选也只取禁用色；`MenuCheck.tsx:36` 的 Highlight 只给非禁用已选 | `SelectItem.vue:199-203` 的 forced-colors 已选规则没有排除 `[data-disabled]`，且排在 `SelectItem.vue:158-162` 禁用规则之后，禁用已选格会得到 `Highlight` / `HighlightText` | 高对比模式下禁用的多选项看起来仍像可勾选/已勾选的正常项 | 轻微 |
| 7 | 全局 `data-choice="diamond"` 在 `SelectItem` 不生效：多选小方格仍是方形，Portal 也不携带 `data-choice` | `MenuCheck.tsx:10-13,26,31-32,41`：祖先有 `data-choice="diamond"` 时内格缩到 12px、转 45°、不画对勾；`usePortalScope.ts:59-62` 把最近的 `data-choice` 抄到浮层；`Select.tsx:170` 用 `portalRef` 接上 | `SelectItem.vue:130-162` 只有 16px 方形 + 对勾；`Select.vue:190-199` 的 `syncPanelTheme()` 只同步 `data-theme`，没有同步 `data-choice` | 项目里的 Checkbox / Radio / Slider / DropdownMenu 都跟随菱形，Select 的多选格仍为方形（Switch 明确注明不受影响）；局部容器里打开下拉时 Portal 也丢失开关 | 中等 |

##### 逐项核对
| 维度 | 参考 | 当前 | 结论 |
|---|---|---|---|
| 图标 | `MenuCheck.tsx:40-42` 已选画 `Check size={10} strokeWidth={4}`；`icons/Check.tsx:4-6` 路径 `M4 12l6 6L20 6`，24 格、2px 线 | `SelectItem.vue:62` 同样 `Check :size="10" :stroke-width="4"`；`icons/Check.ts:5` 路径相同；`create-icon.ts:33-45` 视图盒、描边、端点、隐藏语义一致 | 一致 |
| 排版 | `menuItem` 用 `text-sm`（14px / 1.25rem）；选中 `font-medium`（`menu-style.ts:43,63,65`） | `SelectItem.vue:82-83` 14px、行高 1.4；`SelectItem.vue:99,114` 选中 500。行高差 0.4px，被 36px 最小高度吸收 | 基本一致（无可感差异） |
| 尺寸/间距 | `min-h-9`（36px）、`px-3`（12px）、`py-1.5`（6px）、`gap-2`（8px）；小方格 16px、2px 边（`menu-style.ts:43`；`MenuCheck.tsx:22,26`） | `SelectItem.vue:74-85` 最小高 2.25rem、padding `0.375rem 0.75rem`、gap `0.5rem`；`SelectItem.vue:131-150` 外层与内层都 1rem、border 2px；项目 reset 为 `border-box` | 一致 |
| 圆角/边框/背景 | 行与方格都不做圆角；当前项浅底 + 左缘 3px 墨条；方格未选凹陷底 + 强线描边，已选反色块 | `SelectItem.vue:97-109` 同样无圆角、`surface-muted`、3px `ink` 竖条；`SelectItem.vue:140-156` 同样无圆角、`surface-sunken` + `line-strong` 2px、已选 `surface-inverse` | 一致 |
| 动效/切换 | `MenuCheck.tsx:26` 方格用 `transition-colors` 快档；选项行自身没有进出场动画，也没有展开动效 | `SelectItem.vue:149-150` 只过渡 `background-color` / `border-color`，少 `color`；但勾选图标是 `v-if` 挂载，颜色过渡实际看不到。选项行无动画 | 基本一致（无可感差异） |
| 交互 | 指针点击选择；禁用项不可选；多选选中不关面板；指针进入行只改高亮，不改变选中值（`Select.test.tsx:238-273`、`select.check.ts:174-212`） | 由 Reka `SelectItem` 提供点击、禁用、多选保持打开（`SelectItem.vue:47-53`）；`Select.test.ts:131-164` 覆盖多选与取消 | 一致（高亮视觉差异见 #1/#3） |
| 键盘/焦点 | 方向键移动 `data-highlighted`，Enter 选中，Esc 关闭回触发器（`select.check.ts:22-62`）；选项焦点环画在内侧 2px（`focus-ring.ts:6-7`） | `SelectItem.vue:85` `@include focus-ring-inset`（`_mixins.scss:19-24`）；Reka 选项 `tabindex=-1`、方向键与 Enter 由父级管理 | 一致 |
| ARIA | `role=option`、`aria-selected`、`aria-disabled`、`data-state`；小方格 `aria-hidden`；文字由 `ItemText` 关联 | Reka 输出同样的 `role` / `aria-selected` / `aria-disabled` / `data-state`（`SelectItem.js:165-172`）；`SelectItem.vue:59` 小方格 `aria-hidden`；但 `aria-labelledby` 悬空 | 除 #4 外一致 |
| strong 当前项 | 整行 `bg-action`、`text-on-action`、500 字重；焦点环换 `on-action` 并向内收 4px（`menu-style.ts:61-66`） | `SelectItem.vue:165-176` 同样黄底、`on-action`、500；`SelectItem.vue:173-176` 同样 `outline-color: on-action`、`outline-offset: -4px` | 基本一致（hover/多选例外见 #1/#2） |
| 高对比 | plain 当前项左缘 `Highlight` 竖条；已选小方格 `Highlight` / `HighlightText`；strong 当前项额外补竖条（`menu-style.ts:63,65`；`MenuCheck.tsx:35-36`） | `SelectItem.vue:187-203` 有 plain 竖条与已选格 Highlight；strong 竖条被 `display:none` 压掉 | 部分一致（见 #5/#6） |
| 菱形开关 | `MenuCheck.tsx:10-13,26,31-32,41` 支持 `choice-diamond`，内格 12px、旋转 45°、实心不带勾 | `SelectItem.vue:130-162` 没有菱形分支，Portal 也不带 `data-choice` | 缺失（见 #7） |
| 演示/测试 | 故事有 `Groups`、`OpenMultiple`、多选 strong；单测覆盖选中 ARIA、strong 类名、高对比、多选小方格 | `Select.demo.vue` 覆盖分组、多选、strong + multiple（100-106）；`Select.test.ts` 只覆盖点击/值/表单，没有断言 strong 状态、`aria-labelledby`、forced-colors、菱形；`SelectItem` 没有独立 demo/test | 演示覆盖主要状态，测试未守住上述视觉/ARIA 分支 |

##### 需浏览器确认
- `strong` 面板打开瞬间：Reka 的 `focusSelectedItem()` 会把焦点放到当前项，`data-highlighted` 是否立刻把当前项从 `#fffa00` 变成 `#eeea00`，需录屏或两帧截图确认。
- `strong` 非当前项 hover：静态计算应从参考的约 `#2a2a2a`（`#fafafa` 5% 叠在 `#1f1f1f`）变成 `#eeea00`；需在深色面板里实拍确认对比度与观感。
- `plain` 多选已选项 hover：静态 CSS 判定为无变化，需截图确认确实没有 5% 墨底。
- `aria-labelledby` 悬空在真实读屏（NVDA / VoiceOver）下是否仍能稳定读出选项文字；复杂标签（图标 + 多段文字）时更需确认。
- typeahead 在缺少 `SelectItemText` 时依赖 `item.ref.textContent` 兜底；打开面板后键入“北”/“四”验证是否跳到对应项。
- Windows 高对比模式下 strong 当前项是否完全没有替代标记；禁用且已选的多选格是否会被误认为可用。
- 在 `<div data-choice="diamond">` 或 `<html data-choice="diamond">` 下打开多选下拉，确认小方格仍为方形；以及 Portal 是否丢失 `data-choice`。
- 鼠标滑过选项时 Reka 会主动 `focus()` 行（`SelectItem.js:118-123`），参考 Base UI 的高亮是否同样移动 DOM 焦点；需确认焦点环是否会在鼠标 hover 时意外出现。
- 长标签在窄容器里的省略号位置、勾选框与文字的 8px 间距，与参考截图逐像素比对。

##### 复核
- 已检查的变体/状态：`plain` / `strong` 面板；单选 / 多选；已选 / 未选 / 禁用；`data-highlighted` 与 `data-state="checked"` 同时存在；strong + multiple；forced-colors 的普通、strong、禁用已选分支；`data-choice="diamond"` 的样式与 Portal 透传；`role=option`、`aria-selected`、`aria-disabled`、`aria-labelledby`、小方格 `aria-hidden`；参考 `Groups` / `StrongPanel` / `Multiple` / `OpenMultiple` 故事与 `select.check.ts` 的键盘、多选检查；当前 `SelectItem.vue`、`Select.vue`、`Select.demo.vue`、`Select.test.ts`。
- 未覆盖：真实浏览器截图与录屏、Windows 高对比实际渲染、真实读屏、Base UI 与 Reka 的鼠标焦点模型逐项对比；面板级进出场、定位与滚动锁属于 `Select` 父组件，见 `reports/form/Select.md`；本次未修改任何源码，未启动服务。


</details>

<a id="audit-form-selectseparator"></a>

### form / SelectSeparator

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/SelectSeparator.md`

<details>
<summary>展开 SelectSeparator 的完整审计</summary>

#### SelectSeparator

##### 结论
- 参考对应：`packages/ui/src/components/select/Select.tsx` 的 `SelectSeparator`（384–389）；分隔线样式复用 `packages/ui/src/components/dropdown-menu/menu-style.ts` 的 `menuSeparator`（70）；故事见 `apps/docs/stories/Select.stories.tsx` 的 `Groups`（98–115，分隔线在 107）；单测在 `Select.test.tsx:155-177` 使用但未断言分隔线；`apps/docs/browser-checks/select.check.ts` 没有分隔线断言。
- 总体差距：轻微
- 一句话：1px `line` 色横线、上下各 4px、无圆角/图标/文字/动效的视觉结果与参考一致；差距只在公开 API 与 DOM 钩子（原生属性类型、默认插槽、`data-orientation`/`role`），不是用户能看到的排版或交互差异。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 公开属性类型面比参考窄：参考的分隔线类型包含所有原生 `div` 属性，当前只暴露 Vue 的 `class/style/key/ref` | `Select.tsx:384` 声明 `SelectSeparatorProps = Omit<ComponentProps<"div">, "style">`；`Select.tsx:388` 把 `...props` 展开给分隔线，因此 `id`、`data-*`、`aria-*`、事件和 `className` 在类型上都能直接写 | `SelectSeparator.vue:1-5` 没有 `defineProps`；`src/types/props.ts:149` 用 `InstanceType<typeof SelectSeparator>["$props"]` 导出类型；构建产物 `dist/components/form/SelectSeparator.d.ts:3` 是 `DefineComponent<{}, …>`，`$props` 只合并 Vue 的 `PublicProps`（`class/style/key/ref`）。运行时 Vue 仍会把属性落到根元素，但 TSX/类型文档看不到这些入口 | TSX 使用方给分隔线加 `data-testid`、`id`、`onClick` 或 `aria-*` 时需要类型断言；参考可直接写。Vue 模板运行时基本不受影响 | 轻微 |
| 2 | DOM/ARIA 钩子不同：参考输出 `role="presentation"` 和 `data-orientation="horizontal"`，当前输出 `aria-hidden="true"`，没有 `role` 和 `data-orientation` | 参考 `Select.tsx:386-388` 使用 Base UI 1.9.0 的 `Select.Separator`；其 `ListboxSeparator.tsx:18-23` 设置 state `{ orientation }`，并输出 `props: [{ role: "presentation" }, elementProps]`；Base UI 的 Select API 文档也列出 `data-orientation` | 当前依赖 Reka UI：`node_modules/reka-ui/src/Select/SelectSeparator.vue:13-19` 固定写 `aria-hidden="true"`，只转发 `as`/`asChild`；当前模板 `SelectSeparator.vue:19-21` 没有补 `role` 或 `data-orientation` | 读屏结果基本等价：两者都不会把这条线读成一个可操作控件，也不会进入选项键盘顺序。实际损失是 DOM 契约：依赖 `[data-orientation]` 的主题/测试不会命中；当前也无法通过 `role` 覆盖成有语义的分隔线 | 轻微 |
| 3 | 默认插槽被丢弃：参考可以接收 `children`，当前组件没有 `<slot />` | `Select.tsx:384` 的 `ComponentProps<"div">` 包含 `children`；`Select.tsx:386-388` 把 `...props` 原样展开给 Base UI 的分隔线，`<SelectSeparator>…</SelectSeparator>` 的子内容会进入 DOM | `SelectSeparator.vue:19-21` 是自闭合的 `<RekaSelectSeparator class="ef-select__separator" />`，没有 `<slot />`；Reka 的内部分隔线虽然实现了默认插槽（`reka-ui/dist/Select/SelectSeparator.js:25`），当前组件没有把插槽传进去 | 在分隔线里放文字、短标记或徽标时，参考会显示，当前会静默丢弃。分隔线本身通常不应承载内容，实际影响很小；但这是 API 契约差异 | 轻微 |

##### 逐项核对
| 维度 | 参考 | 当前 | 结论 |
|---|---|---|---|
| 图标 | 分隔线没有图标；`menuSeparator` 只有 `my-1 h-px bg-line` | `SelectSeparator.vue:23-28` 只有高度、外边距和背景，没有图标节点 | 一致 |
| 排版 | 没有文字；元素只占 1px 高的线，不参与文本排版 | 没有文字；`height: 1px` | 一致 |
| 尺寸 | `h-px` = 1px（`menu-style.ts:70`） | `height: 1px`（`SelectSeparator.vue:25`） | 一致 |
| 间距 | `my-1` = 上下各 0.25rem / 4px（`menu-style.ts:70`） | `margin-block: 0.25rem`（`SelectSeparator.vue:26`） | 一致；面板本身也是 4px 的纵向内边距（参考 `menuPanel` 的 `py-1`，当前 `Select.vue:491`） |
| 圆角/边框 | 没有圆角、没有边框 | 没有 `border-radius`、没有 `border` | 一致 |
| 颜色 | `bg-line` → `--color-line` → `--ef-line`；亮色 `#d9d9d9`，暗色 `#383838`（`theme.css:42,123,630`） | `background: var(--ef-line)`；亮色 `#d9d9d9`，暗色 `#383838`（`_tokens.scss:39,121`） | 一致 |
| 状态/切换 | 分隔线没有 hover、选中、禁用、展开状态；不可点击、不可聚焦 | Reka 分隔线没有状态样式，也没有交互监听；`aria-hidden` 也让它不进入可访问性树 | 一致（两种实现都不会把分隔线当成选项） |
| 进出场动效 | 分隔线自身没有动画；随 Select 面板整体出现/消失 | 分隔线自身没有动画；面板动画在 `Select.vue:496-549` | 一致 |
| 键盘/指针 | 不在选项列表中参与方向键、Home/End、字母跳转；点击无行为 | 不可聚焦、没有 `tabindex`，也不会被 Reka 的选项集合收集；点击无行为 | 一致 |
| 面板变体 | `plain` 跟随主题；`strong` 用 `data-theme="dark"`，分隔线取暗色 `line` | 当前面板在 `Select.vue:197-199,284` 设置 `data-theme`；分隔线继承 `--ef-line` | 一致 |
| 放置位置 | 直接放在 `BaseSelect.List` 内，位于两组之间 | 放在 `SelectViewport` 内，位于两组之间；`SelectViewport` 是 `overflow-y:auto` 的块级容器（`Select.vue:531-535`） | 一致；都是块级全宽线 |
| 高对比模式 | 参考的 `menuSeparator` 没有专门规则 | 当前也没有专门规则；同库的 `DropdownMenuSeparator.vue:27-31` 反而有 `background: CanvasText` | 与参考一致，但见“需浏览器确认”中的高对比观察 |

##### 需浏览器确认
- 在 `Groups` 故事里实测分隔线的 1px 高度、上下各 4px 间距和整条面板宽度；尤其确认 1x / 2x DPR 下不会出现半像素发虚或与分组标题的 8px 累计间距偏差。
- 高对比模式（Windows 强制颜色）：参考与当前都没有给分隔线写 `forced-colors` 规则，`background: var(--ef-line)` 可能被系统强制成 Canvas 而看不见；当前同库的 `DropdownMenuSeparator` 已有 `CanvasText` 兜底，而 `SelectSeparator` 没有。需要真实截图确认这是否造成“下拉分组之间没有线”的可见差异。
- 用 NVDA / VoiceOver 打开 `Groups` 故事，确认 `role="presentation"`（参考）与 `aria-hidden="true"`（当前）都不会多读一条分隔线；预期两者等价，但需真实读屏确认。
- 在 200% 缩放、窄面板和长分组标题下，确认分隔线仍然全宽、不被 `overflow` 裁切，并核对与参考的面板内边距累计值。

##### 复核
- 已检查的变体/状态：参考 `Groups` 故事、`Select.test.tsx` 的分组/分隔线用例、`select.check.ts`（无分隔线断言）；当前 `Select.demo.vue` 的分组示例、`Select.test.ts` 的分组用例；`plain` / `strong` 面板；亮色 / 暗色令牌；禁用分组相邻；面板打开时的滚动容器；分隔线前后两组选项的键盘顺序与点击行为。
- 未覆盖：真实浏览器截图、真实读屏、高对比模式截图、200% 缩放、竖排书写模式、调用方自定义 `class` / `style` / 原生事件的运行时验证；未修改任何源码，未启动服务。
- 说明：当前 `SelectSeparator` 没有独立的 `.demo.vue` / `.test.ts`，参考也没有独立 story/test，二者都只在父级 Select 的示例和测试中出现，因此不按“缺 demo/test”计为参考差距。


</details>

<a id="audit-form-slider"></a>

### form / Slider

- 总体：**严重**
- 差距：1 严重 / 6 中等 / 7 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/Slider.md`

<details>
<summary>展开 Slider 的完整审计</summary>

#### Slider

##### 结论
- 参考对应：`packages/ui/src/components/slider/Slider.tsx`、`Slider.test.tsx`；故事 `apps/docs/stories/Slider.stories.tsx`；浏览器检查 `apps/docs/browser-checks/slider.check.ts`；基元行为按 `packages/ui/package.json:77` 的 Base UI 1.9.0；字阶见 `styles/theme.css:317-320`。
- 总体差距：严重
- 一句话：尺寸、轨道/滑块比例、颜色、刻度几何、焦点环和数值格式基本逐项对齐；但指针交互以整个组件根为坐标系，并把右侧数值列和刻度也纳入热区，`show-value` 滑块拖动会明显跳值；另有区间键盘、碰撞层级和 output ARIA 的实质差距。

对齐摘要：控制区 32/40px、轨道 4px、拇指 12×20px、菱形 14px、拇指热区 40×40px、控制区左右 6px、根 `gap` 12px、刻度短线 6×1px 且间距 2px；轨道 `line`、走过段 `ink`、拇指 `surface-inverse` 加 2px `surface` 外圈、禁用 `ink-disabled`、刻度 `line-strong`/`ink-secondary`；200ms `ease`；焦点环 2px、偏移 2px；数值 14px/1.4、700、tech、tabular；区间分隔为 ` – `；尺寸、颜色、焦点和格式化均与参考一致（刻度行高除外，见 #9）。组件本身没有图标；唯一与图标相关的是 `marks.label` 能否放富节点（见 #10）。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 指针拖动/点击的坐标基准是整个组件根，不是轨道；`show-value` 时右侧数值列也被算进宽度 | `Slider.tsx:176-202` 交互只包在 `BaseSlider.Control` 内；Base UI Control 用自身 rect 减去 `px-1.5` 的内边距换算。`slider.check.ts:124-144` 断言拖到轨道 75% 时值应为 75 | `Slider.vue:298-316` 直接把 reka `SliderRoot` 当整行根，`316-339` 的 control/track 和 `354-361` 的 `<output>` 并列在根内；reka `SliderImpl.js:46,54` 用 `event.currentTarget.getBoundingClientRect()`，拿到的是整个 `.ef-slider` 的宽（`Slider.vue:380-391`） | 384px 宽、3ch 数值列时，50% 处的拇指中心只落在根宽约 45%，抓住后轻拖 1px 值会先跳到约 45；轨道 75% 处大约只映射到 67。576px 演示宽也仍有约 3 到 5 个点的偏差。拖动全程拇指追不上指针 | 严重 |
| 2 | 数值输出和刻度也落在拖动热区里：点右侧数字、点刻度文字或轨道下方空白都会改值 | `Slider.tsx:176-202` 可交互的只有 Control；marks 在 `204-224`、Value 在 `227-237`，都在 Control 外 | 当前根就是 reka 的交互根；`SliderImpl.js:54-61` 对任何非 thumb 目标都触发 `slideStart`；当前 marks `Slider.vue:341-351`、output `354-361` 都在根内 | 点右侧数值（已在轨道外）通常会把值夹到 max；点刻度文字或轨道下方空白会跳到该 x 对应比例。参考只有 32/40px 高的轨道区域响应 | 中等 |
| 3 | 拖动不补偿抓握偏移；从 12px 宽拇指的边缘抓起会先跳一格 | Base UI Control 在 pointerdown 记录按下点与拇指中点的差（`pressedThumbCenterOffsetRef`），拖动按这个偏移换算，不会把拇指中心硬吸到指针 | `Slider.vue:309` 使用 `thumb-alignment="overflow"`；reka `SliderHorizontal.js:48-54` 只在 `thumbAlignment === "contain"` 时计算 `offsetPosition`，overflow 下恒为 0，位置直接取 `clientX - rect.left` | 从拇指最左或最右抓起再拖，值会先跳约 6px 对应的量；轨道越窄越明显。即使修好 #1 的坐标基准，这一跳仍然存在 | 中等 |
| 4 | 区间滑块的 Home/End 作用在错误拇指上，也不会停在相邻拇指前一步 | Base UI Thumb 的 keydown 按当前 index 处理：End 取后一个值减 `step × minStepsBetweenValues`，Home 取前一个值加 gap；参考 `Slider.tsx:161-163` 把 largeStep 和 minSteps 交给基元 | `Slider.vue:238-246` 只接管 PageUp/PageDown 和 Shift+方向键，Home/End 落到 reka；reka `SliderRoot.js:171-172` 固定 Home 更新 index 0、End 更新最后一个 index | 聚焦“最小值”按 End：当前把“最大值”推到 max（或它已在 max 时什么都不动），最小值不动；参考把最小值推到最大值前一步。Home 同理。这是日常键盘操作，不是极端边界 | 中等 |
| 5 | 区间滑块可以互相穿过；参考固定了 `thumbCollisionBehavior="none"` | `Slider.tsx:163` | 当前只传 `minStepsBetweenValues`（`Slider.vue:308`），未设碰撞策略；reka `SliderRoot.js:129-137` 用 `getNextSortedValues` 排序，`utils.js:6-9` 会把两个值交换 | `min-steps-between-values=0`（默认）时把最小值拖过最大值，两个数值互换、拇指穿过；参考会直接挡住。参考区间故事设了 gap=1，所以演示里看不到这个问题 | 中等 |
| 6 | 两个拇指重叠/相等时没有活跃层级，后一个永远盖住前一个 | Base UI Thumb 给 active 拇指 `z-index: 2`、上次使用的 `1`；`Slider.tsx:163` 的 none 策略仍允许两个值相等 | `Slider.vue:327-337` 的拇指没有 z-index 或 active 状态，CSS `437-454` 也没有；相等时 DOM 顺序靠后的拇指永远在上面 | 两个值相等时只能抓到后一个；先聚焦的拇指被另一个压住，焦点环和边缘被遮。参考当前操作的拇指总在最上层 | 中等 |
| 7 | `<output>` 没有 `aria-live="off"`，也没有 `for` 关联到滑块 | Base UI SliderValue 默认 `aria-live="off"`（注释明确：避免拖动时连续播报），并把 `htmlFor` 设为所有拇指 input 的 id | `Slider.vue:354-361` 手写 `<output>`，没有 `for`、没有 `aria-live`；`<output>` 按 HTML-AAM 隐式 `role=status`、`aria-live=polite` | 读屏在拖动时可能每一步都播报数值；数值与滑块没有程序化关联。参考的 output 是明确关闭 live 的 status | 中等 |
| 8 | 单值滑块根缺少 `role="group"` 和字段标签关联 | Base UI Root 始终输出 `role="group"` 并接 `aria-labelledby`；`Slider.test.tsx:88-104` 用 group 名称取区间滑块 | `Slider.vue:310-312` 只有 `isRange` 时才设 `role="group"`、`aria-label`、`aria-labelledby`；单值根是普通 div | 单值滑块放在 Field 里时没有命名分组，读屏只从拇指上读标签。操作不受影响，但字段与滑块的组关系比参考弱 | 轻微 |
| 9 | 刻度标签行高比参考多 3px，固定 24px 的刻度槽装不下 | `Slider.tsx:205-211` 用 `h-6 text-xs`；`theme.css:317-318` 的 `text-xs` 是 12px / line-height 1.25，即 15px；短线 6 + gap 2 + 15 = 23px | `Slider.vue:486-490` 只设 `font-size: var(--ef-text-xs)`，行高继承 `_reset.scss:16` 的 1.5，即 18px；短线 6 + gap 2 + 18 = 26px，容器固定 24px（`Slider.vue:488`） | 刻度文字整体比参考低 3px，底部超出刻度区 2px；紧凑布局中会挤到下面的帮助文字或下一行。字号和短线位置本身一致 | 轻微 |
| 10 | `marks.label` 只收字符串，参考可以放 ReactNode（图标、上下标、强调片段） | `Slider.tsx:9-13` 的 `label?: ReactNode`；故事 `Slider.stories.tsx:97-103` 只是文字示例 | `Slider.vue:5-10` 的 `label?: string`，模板 `Slider.vue:349` 直接插值 | 刻度上不能放图标或富文本；参考可以直接把任意节点放进标注。组件默认本身没有图标 | 轻微 |
| 11 | RTL 下拇指位置没有过渡 | `Slider.tsx:84` 过渡 `inset-inline-start` | `Slider.vue:444-445` 过渡 `left`；reka 在 RTL 把位置写到 `right`（`SliderHorizontal.js:57,71`） | RTL 页面里用键盘或外部改值时拇指瞬移，参考是 200ms 滑过去；LTR 正常 | 轻微 |
| 12 | 单值/区间形态在挂载时锁死，不能随 v-model 形状切换 | `Slider.tsx:133` 每次渲染根据 `props.value ?? props.defaultValue` 判断 `range` | `Slider.vue:111-120` 注释明确“挂载时定下……之后不再在单值与区间之间切换”；`Slider.vue:163` 的 `thumbIndexes` 也固定 | 父组件把 v-model 从 number 改成 `[number, number]`（或反过来）时，当前仍渲染一个/两个拇指，`toOutput` 也继续按旧形状返回；参考会跟着切换 | 轻微 |
| 13 | 受控值越界时不夹到 min/max，拇指位置和数值/读屏会不一致 | Base UI Root 在渲染时对 values 做 clamp，再交给 Thumb/Value | `Slider.vue:122-126` 的 `controlledValues` 原样返回；`Slider.vue:171-173` 的 `valueText` 和 reka 的 `aria-valuenow` 都用未夹值 | 传 `modelValue=150`、`max=100` 时，拇指停在最右但 output 和读屏仍写 150；数值列还可能变宽挤轨道。参考显示 100 | 轻微 |
| 14 | 动态禁用时已聚焦的滑块不主动失焦 | Base UI Root 在 disabled 变化时主动 blur 内部焦点，兼容 Firefox/Safari 保留焦点的行为 | `Slider.vue:480-483` 只改颜色和光标；reka `SliderThumbImpl.js:77` 在 disabled 时去掉 tabindex，但已经聚焦的 span 不会自动失焦 | 键盘聚焦滑块后再把它设为 disabled，焦点环仍留在禁用滑块上，直到 Tab 走开；参考会立即移走焦点。指针操作已被正确挡住 | 轻微 |

##### 补充（不计入默认视觉差距）
- 参考的拇指是外层样式 `div` 加内嵌原生 `input[type=range]`；当前是 `span role="slider"`。两者的 role、min/max/now/label/describedby、键盘和禁用语义静态等价；当前用 `type=hidden` 输入提交同名值（`Slider.vue:363-372`），效果与参考原生 input 相同。差异在测试选择器（参考用 `input[type=range]`）和原生 form 关联细节，默认渲染不可见。
- 参考每个拇指带 `data-index`，浏览器检查用 `[data-index]` 选拇指（`slider.check.ts:39,196`）；当前拇指没有 `data-index`（`Slider.vue:327-337`）。默认视觉无差异，但移植参考检查或写按索引的样式会失效。
- 参考 Playground 故事用 `max-w-sm`（384px）包住滑块（`Slider.stories.tsx:25-31`）；当前演示 `.demo` 最大 36rem（576px，`Slider.demo.vue:125`），所以同样的拖动偏差在演示页看起来会比参考故事轻。当前菱形示例额外加了虚线框和内边距（`Slider.demo.vue:146`），参考故事没有；Field 帮助文案少了一个“的”（`Slider.demo.vue:83` 对 `Slider.stories.tsx:45`）。都只影响演示截图。
- 参考 `Slider.test.tsx` 还断言原生 input 的 tagName、`toBeDisabled()`、`data-index` 过渡类名；当前测试改为断言 `role=slider` 和 `aria-disabled`，语义等价但无法直接复用参考断言。

##### 需浏览器确认
- #1 的实际跳值幅度：用 384px（参考故事宽度）和 576px（当前演示宽度）各量一次，`show-value` 开/关都测；静态预测根坐标偏差是确定的，具体点数随字体和数值列宽变化。
- #3 从拇指左/右边缘起拖的实际跳值；需要真实 pointer 捕获和布局。
- 当前 `span` 拇指在亮色/暗色下的 2px 焦点环是否与参考 `[data-index]` 外层环像素一致；参考检查同时验证 `outlineStyle=solid`、`outlineWidth=2px`（`slider.check.ts:69-91`）。
- #4、#5 的真实浏览器回放：区间 Home/End、默认 gap=0 时两拇指对拖，确认 reka 的排序/碰撞行为与静态判断一致。
- #7 用 NVDA/VoiceOver 实际拖动，确认 `<output>` 的隐式 live region 是否连续播报；这依赖读屏实现。
- #6 两个值相等时，active/非 active 拇指的可见层级和点击命中；需要截图和实际点击。
- #9 刻度标签底部超出的 2px 在真实字体回退下是否可察觉，是否压到 Field 的帮助文字。
- #11 RTL（`dir=rtl`）下拇指过渡是否完全不动；#14 动态禁用时焦点环是否残留。
- 强制色模式：当前在 `Slider.vue:570-573` 去掉了拇指的 2px `surface` 阴影，参考保留（`Slider.tsx:81,93`）。需在 Windows 高对比下确认拇指与轨道/走过段是否真的糊在一起，再决定是否算差距。
- 菱形方案按住时中心小方块的实际位置和大小；当前显式写 `inset: .25rem; left: .25rem`（`Slider.vue:548-553`），参考依赖 Tailwind 类的层叠顺序，静态不能完全等价确认。
- 单值根缺少 group 的实际读屏体验；不同读屏对无名 group 的处理不同。

##### 复核
- 已检查的变体/状态：单值、区间、`sm`/`md`、`show-value`、百分比 `format`、`marks`、Field 内、禁用、受控/非受控、自定义 `large-step`、`name` 表单提交、菱形方案、forced-colors CSS、RTL 静态、两个拇指重叠/相等、单值与区间动态切换、越界受控值。
- 已静态核对且一致的关键值：控制区 32/40px；轨道 4px；拇指 12×20px；菱形 14px；拇指热区 40×40px；控制区左右 6px；根 gap 12px；刻度短线 6×1px、间距 2px、容器 24px；轨道/走过段/拇指/禁用/刻度/强调线颜色；200ms `ease`；焦点环 2px + 2px offset；数值 14px/1.4、700、tech、tabular；区间分隔符；`marks` 的 `aria-hidden`；Field 的 label/help 关联；表单同名多值；强制色的 Highlight/GrayText/ButtonText 映射。
- 未覆盖：未启动 dev server/Storybook，未做浏览器截图、录屏或指针回放，未跑测试；未验证真实读屏、触屏、移动端、窄容器、表单 reset、动态 min/max/step、浏览器缩放和真实字体回退。当前 `Slider.test.ts` 覆盖了单值/区间语义、部分键盘、受控、格式化、刻度、尺寸/禁用、name、Field，但没有覆盖拖动、点轨道、几何、焦点环、Home/End 区间、`output` 的 `for`/`aria-live`、强制色和菱形。


</details>

<a id="audit-form-stepper"></a>

### form / Stepper

- 总体：**中等**
- 差距：0 严重 / 0 中等 / 0 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/Stepper.md`

<details>
<summary>展开 Stepper 的完整审计</summary>

#### Stepper

##### 结论
- 参考对应：`packages/ui/src/components/stepper/Stepper.tsx`、`Stepper.test.tsx`，故事 `apps/docs/stories/Stepper.stories.tsx`；没有 Stepper 专属的 browser-check。
- 总体差距：中等
- 一句话：默认外观与交互（三档尺寸、图标、颜色、200ms 颜色过渡、上下限按钮切换、按住连发、键盘、spinbutton ARIA）基本逐项对齐；差距集中在动态 `step / min / max` 的小数精度不跟随、内部 `<input>` 的 `ref` 未暴露、`style` 落点不同，以及“撑满宽度”示例和行高细节。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 动态修改 `step / min / max` 后，小数精度和 `inputmode` 不会重算 | `Stepper.tsx:114-123` 的 `precision` 与 `normalize` 在每次 render 重算；`Stepper.tsx:280` 的 `inputMode` 也直接读它 | `Stepper.vue:90-95` 在 `setup` 顶层只算一次 `precision`；`Stepper.vue:97-103` 的 `normalize` 和 `Stepper.vue:264` 的 `inputmode` 一直用旧值 | 运行时把 `step` 从 1 改成 0.1（或把 `min/max` 改成多位小数）后，加一步会被旧精度取整：例如 3 + 0.1 仍显示 3，按钮看起来失灵；`max=9.55` 时还可能先夹到 9.55 再取整成 10，超过上限。移动端键盘也不会切到小数点。静态传参无影响 | 中 |
| 2 | 没有把内部 `<input>` 暴露给父组件 | `Stepper.tsx:83` 明确“其余属性与 `ref` 给中间的 `<input>`”；`Stepper.tsx:275-276` 把 `...props` 展开到 input；React 19 的 `ref` 作为 prop 会一并落入 | `Stepper.vue:257-279` 的 `<input>` 没有 `ref`，全文没有 `defineExpose` / `expose`；同目录 `FileUpload.vue:468` 有 `defineExpose({ input: inputRef })` | 使用方无法通过组件实例调用 `focus()`、`select()`、`setSelectionRange()`；只能退回 `id` + DOM 查询，和参考的命令式能力不对等 | 中 |
| 3 | `style` 的落点与参考相反 | `Stepper.tsx:103` 只解构 `className`；`Stepper.tsx:249-258` 把 `className` 合并到外框；`Stepper.tsx:275-276` 让 `style` 随 `...props` 落到 input；文档同句写明“className 给外框，其余属性与 ref 给 input” | `Stepper.vue:40` 明确写“class / style 给外框”；`Stepper.vue:75-78` 把 `style` 从 `inputAttrs` 排除；`Stepper.vue:238` 用 `:style="$attrs.style"` 落在外框 | 从参考迁移的 `style`（例如只改数字格宽、字号或文本对齐）会作用到整个控件而不是 input；当前文档已声明，属于有意的 API 差异，但和参考行为不一致 | 轻 |
| 4 | “撑满宽度”示例只给了宽度，没有把外框从 `inline-flex` 切成块级 flex | `Stepper.stories.tsx:79-86` 用 `className="flex w-full"`；`flex` 会覆盖组件内建的 `inline-flex`，`w-full` 撑满 | `Stepper.demo.vue:60-64` 只加 `class="stretch-control"`；`Stepper.demo.vue:80-81` 只写 `width: 100%`；组件 `Stepper.vue:301-306` 仍是 `display: inline-flex` | 宽度能撑满，但外框仍是行内级盒子；行盒基线可能让示例底部多出几像素空隙，也不完全等价于参考的块级 `flex w-full`。需截图确认实际差多少 | 轻 |
| 5 | 三档字号只复制了 `font-size`，没有复制参考的 `line-height` | `Stepper.tsx:50-54` 用 `text-sm / text-base / text-lg`；`theme.css:319-324` 对应行高 1.4 / 1.6 / 1.2；Tailwind preflight 让 input `font: inherit`，所以 input 也拿到这档行高 | `Stepper.vue:308-325` 只设 `font-size`；`_reset.scss:16` 全页 `line-height: 1.5`，`_reset.scss:63-72` 让 input `font: inherit`；input 最终是 1.5 而不是 1.4 / 1.6 / 1.2 | 数字在输入格内的行盒高度和基线可能差 1–6px（lg 最明显：30px vs 24px）。浏览器通常会把单行 input 文本垂直居中，实际像素需截图 | 轻 |
| 6 | 激活态按钮的鼠标指针比参考多一个 `pointer` | `Stepper.tsx:237-247` 的 `buttonClass` 只在 inactive 分支写 `cursor-not-allowed`，激活态没有 `cursor-pointer`；Tailwind v4 preflight 也不给 button 设 `cursor: pointer` | `Stepper.vue:337` 给 `.ef-stepper__button` 写死 `cursor: pointer`，`:disabled` 才改回 `not-allowed` | 参考的加减钮悬停时是默认箭头，当前是手型；纯观感差异，不影响点击 | 轻 |
| 7 | 演示和单测覆盖比参考少 | `ListPage.stories.tsx:394-401` 有 `min=3 max=9 step=3` 的真实用法；`Stepper.test.tsx:178-198` 测按住到头停表、`200-205` 测 click detail 0、`207-222` 测受控、`238-253` 测 forced-colors | `Stepper.demo.vue:20-64` 只有静态 step 1 / 0.1；`Stepper.test.ts:135-150` 只测按住 3 步后松手，未测到头停表；测试全文没有受控、detail 0、forced-colors 断言 | 没有直接默认视觉差；上面第 1 条这类动态回归、以及强制颜色/受控边界缺少演示和测试保护 | 轻 |

##### 已核对一致
| 维度 | 参考证据 | 当前实现 | 结论 |
|------|----------|----------|------|
| 图标 | `Stepper.tsx:68,273,316` 的 14 / 16 / 20px；`icons/Minus.tsx`、`Plus.tsx` 的 24 viewBox、2px 线宽、butt / miter | `Stepper.vue:254,293`；`src/icons/Minus.ts`、`Plus.ts`、`create-icon.ts:31-43` | 形状、线宽、端点、尺寸一致 |
| 三档尺寸 | `Stepper.tsx:50-68`：高 32 / 40 / 56，按钮宽 32 / 40 / 56，数字格 48 / 56 / 80，字号 14 / 16 / 20 | `Stepper.vue:308-325` | 全部一致；行高见差距 5 |
| 颜色 | `theme.css:617-659` 的 Tailwind 映射；亮/暗语义 token `theme.css:30-77`、`113-151` | `_tokens.scss:25-75`、`109-151`；`Stepper.vue:335-376` | `control / control-hover / control-pressed / disabled / on-disabled / surface-sunken / danger` 取值一致 |
| 状态切换 | `Stepper.tsx:134-136` 的 `atMin / atMax / locked`；`237-247` 深块与灰块；`265,289,301` 的 disabled / readOnly / invalid | `Stepper.vue:118-120`、`328-352`、`355-376` | 下限、上限、禁用、只读、错误底线的切换一致 |
| 动效 | `Stepper.tsx:240` 的 `transition-colors`；`theme.css:361,366` 的 `ease / 200ms`；组件内无关键帧 | `Stepper.vue:339-340`；`_tokens.scss:309,313` | 只有 200ms 颜色过渡，无进出场动画，一致 |
| 交互 | `Stepper.tsx:70-72,139-235`：400ms 后每 80ms 连发、到头停表、click detail 0、方向键一步、PageUp/PageDown 十步、Home/End、失焦/回车落定 | `Stepper.vue:81-223` | 逻辑逐项对应；动态精度见差距 1 |
| ARIA 与焦点 | `Stepper.tsx:260-317`：`role="spinbutton"`、`aria-valuenow/min/max/invalid/describedby`、按钮 `aria-label`、`tabindex="-1"`；`focus-ring.ts:10-11` | `Stepper.vue:242-294`；`_mixins.scss:27-32` | 语义、属性合并、外框焦点环一致 |
| 强制颜色 | `Stepper.tsx:241-242,297-298` 的两端 1px 线、中间上下 1px 线、禁用 GrayText | `Stepper.vue:378-393` | 画法一致；运行时观感见“需浏览器确认” |

##### 需浏览器确认
- 三档尺寸下数字在输入格内的垂直位置，尤其是 lg：当前行高 1.5，参考 1.2，`toFixed` 后数字基线是否肉眼可见偏移。
- “撑满宽度”示例底部是否出现额外基线空隙（当前 `inline-flex + width:100%`，参考 `flex w-full`）。
- 按住连发时数字宽度是否左右跳动，以及 Space Grotesk 未加载时 `font-variant-numeric: tabular-nums` 的回退效果。
- `forced-colors` 下三段边框是否真的连成三格，禁用态的 `GrayText` 边线和文字是否可辨。
- 暗色 / 反色主题下 `--ef-control` 深灰块与 `--ef-surface-sunken` 数字格的边界；静态 token 一致，但反色带的实际叠色需看屏幕。

##### 复核
- 已检查的变体/状态：`sm / md / lg`；默认、下限、上限、上下限相同；小数 0.1；Field + help / error；禁用；只读；撑满宽度；输入草稿、非法字符、回车/失焦落定；方向键、PageUp/PageDown、Home/End；按住连发与松手；指针 click 与 detail 0；受控/非受控逻辑；外框焦点环；forced-colors；亮/暗/反色 token；`class / style / id / name / aria-*` 的分发。
- 未覆盖：真实浏览器截图、系统强制颜色实跑、IME 组合输入、动态修改 `step / min / max` 的浏览器复现、原生 `<ef-stepper>` 自定义元素、SSR / hydration。
- 说明：没有 Stepper 专属 browser-check；参考没有进出场关键帧，只有按钮颜色过渡。参考 `font-tech` 还带 `font-feature-settings: "tnum" 1`，当前用 `font-variant-numeric: tabular-nums` 覆盖，效果等价，未单列为差距。当前多出的 `is-disabled` / `is-readonly` 类没有对应样式，不影响外观。


</details>

<a id="audit-form-switch"></a>

### form / Switch

- 总体：**中等**
- 差距：0 严重 / 1 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/Switch.md`

<details>
<summary>展开 Switch 的完整审计</summary>

#### Switch

##### 结论
- 参考对应：`packages/ui/src/components/switch/Switch.tsx`；无独立 story，实际示例见 `apps/docs/stories/Choice.stories.tsx:100-154`，强制色断言见 `apps/docs/browser-checks/forced-colors.check.ts:642-713`。
- 总体差距：中等
- 一句话：常规、禁用、双标签、强制色的尺寸、颜色、布局、焦点和 ARIA 主体基本逐项对齐；双标签“关”态的 hover 被通用 hover 选择器覆盖成中灰，另有两处 hover/动效范围偏差和一处原生 ARIA 属性覆盖。

对齐摘要：普通轨道 52×28px、旋钮 20px、位移 24px；双标签轨道高 32px、值区 `min-width` 36px 且左右内边距 12px（border-box）、旋钮半格；整行最小 40px、`gap` 12px、16px/1.6 正文；轨道与旋钮过渡 200ms `ease`；焦点环 2px、偏移 2px；颜色全部取自同一组语义令牌。这些均与参考一致。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 双标签“关”态 hover 轨道颜色错误：应为反转块实色，实际变成 `ink-tertiary` 中灰 | 双标签 input 单独使用 `group-hover:bg-surface-inverse`（`Switch.tsx:69`）；普通开关的 `group-hover:bg-ink-tertiary` 在另一条分支（`Switch.tsx:118`），两者互不混用 | 当前通用规则 `.ef-switch:hover .ef-switch__input:not(:disabled):not(:checked)`（`Switch.vue:203-205`，特异性 0,5,0）也命中双标签 input，覆盖了后面的 `.ef-switch__track--dual:hover .ef-switch__input:not(:disabled)`（`Switch.vue:222-224`，0,4,0）；实际取 `--ef-ink-tertiary` #8a8a8a，而不是 `--ef-surface-inverse`（亮色 #191919 / 暗色 #fafafa） | 未选中的双标签开关 hover 时轨道由深色变中灰。亮色主题下轨道上的 70% 白字（“开”值）对比度约从 9:1 降到 2.5:1；暗色主题下轨道反而变暗。触屏上 hover 可能粘住，问题会持续到下一次点击 | 中等 |
| 2 | 双标签 hover 只绑在轨道本体，参考绑在整行 label | 行容器带 `group`（`checkbox/choice-style.ts:7`），双标签轨道用 `group-hover:bg-surface-inverse`（`Switch.tsx:69`），悬停右侧文字也会触发 | 当前双标签 hover 选择器以 `.ef-switch__track--dual:hover` 开头（`Switch.vue:222`）；悬停 `.ef-switch__label`（`Switch.vue:136`）不命中该规则 | 双标签带文字时，悬停文字不会触发参考的 `surface-inverse` 轨道 hover；当前只会被 #1 的通用规则带成中灰。修掉 #1 后这一差异会显现。普通开关反而用 `.ef-switch:hover`（`Switch.vue:203`），两种开关的 hover 范围不一致 | 轻微 |
| 3 | 双标签旋钮多出 `background-color` 过渡 | 双标签旋钮只声明 `transition-[translate]`（`Switch.tsx:80`）；只有普通旋钮同时过渡 `translate, background-color`（`Switch.tsx:130`） | 共用旋钮统一过渡 `translate, background-color`（`Switch.vue:239-240`），双标签块（`Switch.vue:251-265`）没有覆盖 `transition` | 禁用双标签开关时旋钮底色会 200ms 渐隐到 `surface-raised`，参考是立即切换；状态切换手感比参考软 | 轻微 |
| 4 | 原生 `aria-invalid` 属性被 `invalid` prop 覆盖 | 参考 `SwitchProps` 继承全部 input props（`Switch.tsx:15`），并把 `...props` 原样展开到 input（`Switch.tsx:63`、`Switch.tsx:111`），因此 `aria-invalid` 可直接生效 | 当前先 `v-bind="inputAttrs"`（`Switch.vue:101`），随后 `:aria-invalid="control.invalid.value || undefined"`（`Switch.vue:111`）覆盖同名属性；只有 `invalid` prop 或 Field 的 invalid 能写入 | 调用方直接传 `aria-invalid` 而不传组件自有 `invalid` prop 时，属性被移除，读屏不再播报错误；使用 `invalid` prop 或 Field 时正常 | 轻微 |
| 5 | 轨道过渡属性范围比参考窄 | 轨道统一用 `transition-colors`（`Switch.tsx:21-22`），包含背景色、边框色等 | 当前轨道只写 `transition: background-color ...`（`Switch.vue:200`），强制色分支的 `border` 颜色变化不在过渡内 | 普通主题无可见差异；Windows 强制色模式下开/关、禁用时轨道边框色由参考的 200ms 过渡变成硬切 | 轻微 |

补充（不计入视觉差距）：当前把 `style` 绑到整行 label（`Switch.vue:93`），并从 input 上过滤掉（`Switch.vue:70`）；参考把 `style` 随其余 input props 落到 input（`Switch.tsx:50`、`Switch.tsx:63`）。默认渲染不受影响，但传入宽度/高度等内联样式时作用元素不同。参考文档还明确“其余属性与 ref 给 `<input>`”（`Switch.tsx:38`）；当前 `<script setup>` 没有 `defineExpose`，父组件拿不到 input 的 `focus()`/`checked`，需要改用 `id` 或 DOM 查询。

##### 需浏览器确认
- 双标签“关”态 hover 的实际计算背景和文字对比度：静态预测为 `#8a8a8a`（而不是亮色 `#191919` / 暗色 `#fafafa`）；需在亮色、暗色、反色块和触屏 sticky hover 下各截一张图确认。
- 参考普通开关“已开 + hover”的最终轨道色受 Tailwind 变体排序影响；当前显式排除 `:checked`，静态看符合参考“开是反转块”的注释，但建议同屏核对参考构建结果。
- 禁用双标签开关时，当前旋钮底色的 200ms 渐隐与参考硬切的观感差异，需实际交互确认是否可察觉。

##### 复核
- 已检查的变体/状态：普通关/开/关且禁用/开且禁用；双标签关/开/关且禁用/开且禁用；双标签 + 右侧文字；长标签换行；深色/反色块上的半透明轨道；Field 禁用；`data-choice="diamond"` 容器（开关不受影响）；`focus-visible`；原生 Space 切换；`aria-label` 与 label 文本命名；强制色映射（普通与双标签）；200ms/ease 动效。
- 已静态核对且一致的关键值：轨道 52×28px、旋钮 20px/位移 24px；双标签轨道 32px、值区 `min-width` 36px 且 `padding-inline` 12px（border-box）、旋钮 `calc(50% - 4px)`；行 `min-height` 40px、`padding-block` 8px、`gap` 12px、16px/1.6；轨道 `rounded-full`；关/开/禁用底色与旋钮色；双标签 80% 反转块；`focus-visible` 2px + 2px offset；强制色下的 `Highlight` / `HighlightText` / `GrayText` / `Canvas` 映射；动效 200ms `ease`。
- 未覆盖：未启动 dev server/Storybook，未做浏览器截图和交互回放；未跑测试。当前 `Switch.test.ts` 覆盖了 switch 语义、v-model、defaultValue、双标签显示、单标签回退、禁用点击和 Field，但未覆盖参考测试中的“点击标签切换”“Space 键切换”“受控父组件更新”“可访问名称”“双标签 `aria-hidden`”“强制色类名”断言。未检查 RTL、缩放、粗指针和真实字体回退下的像素差异。


</details>

<a id="audit-form-taginput"></a>

### form / TagInput

- 总体：**严重**
- 差距：2 严重 / 1 中等 / 8 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/TagInput.md`

<details>
<summary>展开 TagInput 的完整审计</summary>

#### TagInput

##### 结论

- 参考对应：`packages/ui/src/components/tag-input/TagInput.tsx`，共用 `components/input/control-box.ts`、`components/input/value-chip.ts`，以及 `hooks/useLingering.ts`、`hooks/useFlip.ts`、`lib/motion.ts`；故事 `apps/docs/stories/TagInput.stories.tsx`；浏览器检查 `apps/docs/browser-checks/taginput.check.ts`。
- 总体差距：**严重**。
- 一句话：静态的尺寸、颜色、图标、字号、ARIA 和大部分键盘规则都对上了，但删除流程把正在退场的小块留在了布局、命中区和焦点树里，补位动画实际不生效；结果是删除时整排跳动，键盘删小块会把焦点送到马上要卸载的按钮上，随后掉到 `body`。
- 已对齐的部分：外框 32/40/56px、小块 20/24/32px、输入框 20/24/32px、右端 30/38/54px、错误图标 14/16/20px、4px 间距、8px 左内边距、直角小块、`surface-muted` 底、`Close` 12px、`max` 计数 `font-tech` 等宽、重复闪 400ms 填充反转、新加小块 200ms 淡入、2px 焦点环、整个控件只占一个 Tab 停靠点、`summary` 与 `aria-live` 播报、必填/占位/`name` 隐藏字段、IME 与分隔符提交。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 删除时“被删小块原地淡出、其余小块和输入框滑位、换行时外框高度收缩”三件事没有实现 | `TagInput.tsx:192-199` 使用 `useFlip` / `useLingering`；`:387-392` 行容器带 `flipBox`；`:394-451` 退场项带 `data-leaving`、`flipLeaving`；`useFlip.ts:120-155` 钉住退场项并从旧高度收到新高度；`motion.ts:82-90` 的 `flipBox` 有 `relative isolate overflow-y-clip` 和 `min-height` 过渡；`docs/design/foundations/motion.md:234` 明确“被删的原地淡出；同时后面的小块和输入框从旧位置滑到新位置”，200ms | `TagInput.vue:376` 只有 `TransitionGroup`；`:380` 小块始终带 `data-tag`；`:658-666` 离场只做 `opacity`；`:668-670` 的 `.ef-tag-move` 过渡的是 CSS `translate`，但 Vue `TransitionGroup` 的移动写的是 `transform`，且 `hasCSSTransform` 只识别 `transform` / `all`（`node_modules/@vue/runtime-dom/dist/runtime-dom.esm-bundler.js:362,1689`），所以 move 类实际不生效；`:570` 的 `display: contents` 包装层也没有定位/裁切/高度容器；行容器 `:555-563` 无 `relative`、无 `overflow`、无 `min-height` 过渡 | 删除后原位空出 200ms，退场结束才整排瞬移；换行时外框瞬间变矮，后面的内容跟着跳。参考是“退场的同时补位”，当前是“先留空，再跳” | 严重 |
| 2 | 键盘删除小块后，焦点落到正在退场的那一个上，200ms 后掉到 `body` | `TagInput.tsx:207-217` 用 `pendingFocus` + `useLayoutEffect` 在渲染落地后交焦点；`:394-406` 只有非退场项有 `data-tag`，退场项 `inert`、`aria-hidden`；`:219-227` 的 `focusChip` 只查 `[data-tag] button`；`TagInput.test.tsx:258-317` 与 `browser-checks/taginput.check.ts:47-114` 都覆盖了“删掉焦点落到旁边/连删” | `TagInput.vue:231-238` 的 `focusChip` 查的是所有 `[data-tag] button`；`:240-250` 删除后 `await nextTick()` 再聚焦；`:380` 退场项仍保留 `data-tag`；`TransitionGroup` 在 200ms 离场结束前不移除 DOM；`:383` 也没有 `inert` / `aria-hidden` / `pointer-events: none` | 还有两个以上标签时，用 `Delete` / `Backspace` / 回车删任意一个小块，焦点都会先落到刚删掉的叉上，离场完按钮卸载后焦点掉到 `body`；只剩一个标签时会正确回输入框。鼠标删中间项后再按 `←` 也可能走到退场项。读屏仍能浏览到已删除的小块，退场中的叉也还能被点到 | 严重 |
| 3 | 错误态和只读态仍然画聚焦墨线；只读 + 错误时红色边线被只读规则覆盖 | `control-box.ts:79-94`：只读先透明，随后 `disabled` / `invalid` 分支覆盖边线，但聚焦墨线只在 `!disabled && !invalid && !readOnly` 时挂上；`docs/design/foundations/motion.md:128` 明确“错误、禁用、只读时不画：那时边线已经是别的意思” | `TagInput.vue:525-530` 的 `:focus-within::before` 无条件显示；没有像 `Input.vue:226-227` 那样在只读时隐藏；`:539` 设置错误边线，`:549-551` 的只读透明边线源序更后，同特异性把错误红覆盖掉 | 错误字段聚焦时，在错误红边之外再画一条黑色墨线（sunken 2px、outline 1px），同一状态被两种线同时表达；只读字段聚焦时出现像可编辑字段的墨线；只读 + 错误时完全没有红边 | 中等 |
| 4 | 只读时点框内空白区域不聚焦输入框 | `TagInput.tsx:374-379` 只要不是 `button` / `input` 就 `preventDefault()` 并 `inputRef.current?.focus()`，不因 `readOnly` 提前返回 | `TagInput.vue:343-348` 先判断 `if (!editable.value) return`；`editable` 在 `:147-149` 对只读为假 | 只读标签输入仍是可以聚焦、可以选中文本的输入框，但点标签之间的空白没有反应；参考会聚焦 | 轻微 |
| 5 | 高对比模式下禁用小块边线、只读外框和闪环偏移没有对齐 | `value-chip.ts:15-21` 小块默认 `ButtonText`，禁用时用 `GrayText`；`TagInput.tsx:419-421` 禁用小块写明 `forced-colors:border-[GrayText]`、`text-[GrayText]`；`control-box.ts:83-85` 只读且非禁用/错误时写 `forced-colors:border-[Canvas]`；`TagInput.tsx:416` 闪环是 2px `Highlight`，无额外 offset；`docs/design/components/form.md:244`、`docs/design/foundations/color.md:348` | `TagInput.vue:606-608` 小块的 forced-colors 边线始终 `ButtonText`；`:653-655` 只把文字改成 `GrayText`，未改边线；`:549-552` 只读只写透明，没有 `Canvas`；`:709-712` 闪环 `outline: 2px solid Highlight` 且 `outline-offset: 1px` | 高对比模式下禁用的标签小块边框仍像可用项；只读外框可能被系统重新画出一圈边线；闪环比参考外扩 1px | 轻微 |
| 6 | 小块和计数的行高继承外框，不是各自 `text-xs` / `text-sm` / `text-base` 的行高 | `value-chip.ts:8-13` 小块使用 `text-xs` / `text-sm` / `text-base`；`styles/theme.css:317-324` 的行高是 1.25 / 1.4 / 1.6；计数同样用 `text-xs` | `TagInput.vue:602` 小块只设 `font-size`，行高继承 `:486-488` 的外框（sm 1.4、md 1.6、lg 1.2）；`:692-695` 计数也只设字号 | 单行由 flex 居中会掩盖大部分差异，但行盒高度不同：lg 小块 16×1.6=25.6px，对 16×1.2=19.2px；md 22.4px 对 19.6px。多行、省略号和垂直节奏可能有肉眼差异，需截图确认 | 轻微 |
| 7 | 外框颜色过渡漏了 `color` | `control-box.ts:77` 用 `transition-colors`，覆盖文字色、背景、边线 | `TagInput.vue:476-477` 只过渡 `border-color` 和 `background-color` | 切换禁用时，里面输入框的文字色瞬间变灰，而小块的文字色仍按 200ms 过渡，两处不同拍 | 轻微 |
| 8 | 粘贴处理不尊重调用方的 `preventDefault()` | `TagInput.tsx:352-355` 先调用使用方的 `onPaste`，再判断 `event.defaultPrevented`，被拦截就不拆分 | `TagInput.vue:319-330` 没有检查 `event.defaultPrevented`；`inputAttrs` 在 `:403` 展开、`@paste` 在 `:418` 合并，使用方处理器拦不住内部拆分 | 使用方想把这次粘贴留作普通文本时，仍会被逗号/换行拆成标签 | 轻微 |
| 9 | `ref` 没有转发到内部 `<input>`，Props 类型也没有继承原生 input 属性 | `TagInput.tsx:113-117` 的 `TagInputProps` 继承 `ComponentProps<"input">`；`:454` 用 `mergeRefs(inputRef, ref)` 把 `ref` 交给 input | `TagInput.vue:20-41` 只声明自己的 props；模板 `:401-421` 的 input 只在内部持有，未 `defineExpose` 焦点/元素 | 父组件拿 `ref` 得到的是组件实例，不是 input；外部聚焦、测量、选择文本要自己再查 DOM。Props 类型也没有声明 `maxlength` / `inputmode` 等原生属性，类型契约不如参考完整 | 轻微 |
| 10 | 没有 50 项的补位上限 | `useFlip.ts:6` 定义 `FLIP_LIMIT = 50`；`:67-77` 超过就不做补位；`TagInput.tsx:196-199` 用 `tags.length < FLIP_LIMIT` 控制是否保留退场项 | `TagInput.vue:376` 始终使用 `TransitionGroup`，没有数量判断 | 标签很多时每个删除都保留退场 DOM、执行过渡；参考超过 50 个直接消失，避免无意义的测量和动画开销 | 轻微 |
| 11 | 整批替换或“新增同时删除”时，旧小块仍会播离场 | `useLingering.ts:56-59,73`：这一次有新增（`grew`）时，新走的不保留，直接换；`TagInput.tsx:196-199` 把 `enabled` 交给它 | `TagInput.vue:376` 的 `TransitionGroup` 对所有被移出 `tags` 的 key 都执行 leave | 受控地整批换标签时，旧小块淡出、新小块淡入同时发生；参考是旧项直接消失，只让新项淡入。视觉上更“花”，也可能短暂多占一行 | 轻微 |

##### 需浏览器确认

- **小块/计数行高的实际观感**：静态计算差异明确（尤其 lg 19.2px 对 25.6px），但单行由 flex 居中，需在真实中文字体下截图看文字基线、省略号和换行是否可辨。
- **高对比模式实际渲染**：禁用小块边线、只读外框、闪环 1px 偏移在 Edge/Chrome forced-colors 下的真实颜色与可见性；`disabled` 输入框是否被 UA 自动画成 `GrayText`。
- **删除后立刻重新加回同一个标签**：参考 `TagInput.test.tsx:384-401` 明确要求还是同一个元素、不重复；当前用 `TransitionGroup` 的 key 复用，需运行时确认是否会出现新旧两个小块或焦点错位。
- **受控整批替换**：参考 `useLingering` 在“有新增”时不保留退场项；当前 `TransitionGroup` 会同时 leave/enter，需截图确认是否出现旧标签停留、行高抖动。
- **窄容器换行/截断**：参考 `taginput.check.ts:291-346` 检查 140px 下换行、外框长高、计数贴底、长词截断；当前 CSS 静态看支持，但未跑浏览器检查。
- **初始载入不播入场**：参考 `TagInput.test.tsx:25-54` 要求一开始就在的小块静止；当前 `TransitionGroup` 未设 `appear`，理论上不播，仍需运行时确认首帧没有淡入闪烁。

##### 复核

- 已检查的变体/状态：`sm` / `md` / `lg`；`sunken` / `outline`；空、已有标签、`max` 未满/已满、`invalid`、`disabled`、`readOnly`；重复闪、添加、删除、粘贴拆分、IME 组字、`commitOnBlur`、键盘方向键与删除、`Field` 错误/帮助/必填、`name` 隐藏字段、焦点环、forced-colors 规则、减少动态效果。
- 参考故事覆盖：Playground、Sizes、Limit、Validate、InField、Outline、States、Narrow；当前 `TagInput.demo.vue` 对这八类都有对应演示。
- 当前测试覆盖：`TagInput.test.ts:16-220` 有 12 条，集中在添加、分隔符、粘贴、重复、上限、校验、鼠标删除/退格、失焦、禁用/只读、Field、`name`；**没有**断言键盘小块导航后的焦点、退场项的 `inert` / `aria-hidden`、快速连删、补位/高度动画、HCM、三档几何、`aria-describedby` 与必填的原生/ARIA 组合。
- 未覆盖：未启动服务、未开浏览器截图、未跑浏览器检查、未用读屏、未在 forced-colors 与真实中文字体下观察；所有结论来自参考源码/故事/浏览器检查/测试与当前源码的静态对照。未修改任何源码。


</details>

<a id="audit-form-textarea"></a>

### form / Textarea

- 总体：**中等**
- 差距：1 严重 / 6 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/form/Textarea.md`

<details>
<summary>展开 Textarea 的完整审计</summary>

#### Textarea

##### 结论
- 参考对应：`packages/ui/src/components/textarea/Textarea.tsx`、`Textarea.test.tsx`，共享外框 `components/input/control-box.ts`、焦点环 `lib/focus-ring.ts`，规范 `docs/design/components/form.md`；无 Textarea 专属 Story 与 browser-check，相关用法在 `Input.stories.tsx` 的 `Outline` / `Multiline`、`Dialog.stories.tsx`、`SettingsPage.stories.tsx`。
- 总体差距：中等
- 一句话：两变体、三行最小高度、内边距、字数区排版、颜色、焦点擦线和 ARIA 基本对齐；差距集中在错误/只读的状态边界、显式状态 prop 的响应式、高对比模式，以及 `defaultValue` / `ref` 能力。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 错误态聚焦时仍画墨色擦线，红线被盖 | `control-box.ts:93` 只有在 `!disabled && !invalid && !readOnly` 时才接 `controlLine(variant)`；`docs/design/components/form.md:69` 明确“错误态已经是红线，不画墨线”；同共享外框的 `Input.test.tsx:141-149` 也断言 invalid 不出现擦线 | `Textarea.vue:157-187` 无条件定义 `::before` 并在 `:focus-within` 时打开；`Textarea.vue:198-200` 的 `.is-invalid` 只改 `border-color: var(--ef-danger)`，没有隐藏 `::before`；`Textarea.vue:197` 注释还写着“聚焦线仍是墨色” | sunken 聚焦时 2px 墨线正好压住 2px 红底线；outline 聚焦时 1px 墨框盖住红框。错误信号在键盘聚焦的瞬间消失 | 中等 |
| 2 | 只读与错误/禁用组合时，透明边框覆盖红/灰边框 | `control-box.ts:79-92`：readOnly 先写 `border-transparent bg-transparent`，随后 disabled 分支仍写 `border-line`、invalid 分支仍写 `border-danger`；`form.md:91` 明确“只读又报错、只读又禁用时边线是错误 / 禁用的颜色” | `Textarea.vue:198-200` invalid、`:203-210` disabled、`:213-219` readonly 依次写；三者都是 `.ef-textarea.is-*` 二类选择器，readonly 在最后，`border-color: transparent` 胜出 | 只读的错误字段没有红边；只读+禁用没有灰边。只剩文字/背景差异，和参考的状态语义不一致 | 中等 |
| 3 | 高对比模式下，outline 聚焦的 `::before` 变成整块 Highlight，遮住正文 | `control-box.ts:45-50`：只有 sunken 的 `lineFrame` 带 `forced-colors:before:bg-[Highlight]`；outline 的 `::before` 只有 1px `border-ink`，没有背景 | `Textarea.vue:174-180` outline 的 `::before` 是 `inset:-1px` + `background:none`；`Textarea.vue:261-264` 的 `@media (forced-colors:active) .ef-textarea:focus-within::before { background: Highlight }` 对两种变体都生效，且选择器优先级高于 outline 的 `background:none` | Windows 高对比 / forced-colors 下，outline 文本框一聚焦就在整个框上盖一块 Highlight 实色，正文和光标被压在下面 | 中等（该模式下为严重） |
| 4 | 高对比模式的边线策略与参考相反：所有框先强制 Canvas，只读反而透明 | `control-box.ts:83-85` 只对 `readOnly && !disabled && !invalid` 写 `forced-colors:border-[Canvas]`；默认、错误、禁用保留原边线由系统映射；共享外框的 `forced-colors.check.ts:1517-1540` 断言只读输入框底线为 `Canvas`、可编辑为 `CanvasText` | `Textarea.vue:139-141` 对所有 `.ef-textarea` 写 `border: 1px solid Canvas`；`:145-154` 之后 sunken 只补回下边 2px、outline 补回四边；`:213-219` readOnly 再用更高优先级的 `border-color: transparent` 盖掉 Canvas | 高对比下 sunken 多出 1px 上/左/右边，宽高会变；只读框没有参考的 Canvas 占位线，系统可能把透明边显形，只读看起来仍像可编辑 | 中等 |
| 5 | 显式 `disabled` / `invalid` / `required` / `id` 只在 setup 读一次，动态变化不更新 | `Textarea.tsx:40-46` 每次渲染都调用 `useFieldControl`；`Field.tsx:47-64` 用当前 props 与 Field 上下文即时合并 | `Textarea.vue:57-63` 把 `props.id / disabled / required / invalid` 和 `attrs['aria-describedby']` 的值传给 `useFieldControl`；`useField.ts:48-59` 用这些普通值建 computed，没有持有 prop/attr 的响应式引用。`readonly` 直接读模板所以会更新，Field 上下文变化也会更新 | `<Textarea :disabled="busy" :invalid="hasError">` 初次渲染后切换 prop，textarea 的 disabled、aria-invalid、边框、`is-disabled` 计数灰字都不跟着变；`id`、`required`、显式 `aria-describedby` 同理。表单提交中/校验中的动态状态会停在旧值 | 中等 |
| 6 | 参考的 `defaultValue` / 原生 `value` 写法不生效 | `Textarea.tsx:32-35` 取 `value` / `defaultValue`；`:48-52` 非受控时用 `defaultValue` 初始化字数；`:74-75` 传给 textarea；`Input.stories.tsx:118-129`、`SettingsPage.stories.tsx:247-252` 都使用 `defaultValue` | `Textarea.vue:45` 只用 `defineModel` 且默认 `''`；`:101` 始终绑定 `:value="model"`；`textareaAttrs` 里的 `default-value` / `value` 先绑定，随后被 `:value` 覆盖 | 按参考写法 `<Textarea default-value="..." show-count>` 初始内容为空、计数为 0；原生 `value` 也被忽略。只能用 `v-model` / `modelValue` 达到同等效果 | 中等 |
| 7 | 内部 `<textarea>` 没有暴露给父组件 | `Textarea.tsx:20-21` 文档写明“`ref` 给里面的 `<textarea>`”；React 19 的 `...props` 让 `ref` 落到 textarea | `Textarea.vue:96-109` 的 `<textarea>` 没有 `ref`，全文也没有 `defineExpose` / `expose` | 父组件拿不到 `focus()`、`select()`、`setSelectionRange()` 等命令式能力；只能通过 `$el` 再查内部节点，和参考契约不一致 | 中等 |
| 8 | 外层过渡少了 `color`，禁用文字色瞬跳 | `control-box.ts:77` 用 `transition-colors duration-(--duration-fast) ease-standard`，包含 color / background-color / border-color | `Textarea.vue:135-136` 只过渡 `border-color` 和 `background-color` | Field 切换 disabled 时，文字从 `ink` 到 `ink-disabled` 是瞬时跳变；边框和底色仍是参考的 200ms | 轻微 |
| 9 | `style` 落在外框，而参考把“其余属性”都给内部 textarea | `Textarea.tsx:20-21` 只把 `className` 给外框，其余属性（含 `style`）随 `...props` 给 textarea | `Textarea.vue:17` 文档和 `:66-69` 明确把 `style` 从 `textareaAttrs` 中拿出，`:92` 绑到外框 | 使用方写 `style="height: ..."`、`resize` 等原本针对 textarea 的内联样式时，实际作用在外框；与参考的样式落点不同 | 轻微 |
| 10 | 演示与单测没有覆盖参考的关键状态组合 | `Input.stories.tsx:113-132` 有 disabled + showCount + defaultValue、error、outline + showCount；`Textarea.test.tsx:57-83` 覆盖 forced-colors 计数、invalid、outline；`forced-colors.check.ts:1504-1514` 覆盖禁用 textarea 的计数灰字 | `Textarea.demo.vue:31-56` 有字数、禁用、只读、错误，但禁用不带字数、outline 不带错误/禁用/只读；`Textarea.test.ts:22-64` 未断言禁用计数、聚焦擦线、readOnly+invalid、动态 props、defaultValue | 上面的状态回归不会被现有测试或演示站拦住 | 轻微 |

##### 需浏览器确认
- forced-colors / Windows 高对比下的实际观感：outline 聚焦时 Highlight 是否真的铺满整框，sunken 是否多出 1px 三边，只读框的透明边是否被系统显形。静态 CSS 的层叠与优先级已确认，像素结果需截图。
- 错误态聚焦时墨线覆盖红线的实际厚度：sunken 是 2px 墨线正压 2px 红线，outline 是 1px 墨框压 1px 红框；截图确认是否还有红边露出。
- 只读+错误、只读+禁用两种组合的最终边框色和背景观感；静态层叠已确认透明胜出。
- 3 行 / 6 行时字数区的基线、右对齐和总高度（参考最小高度 `calc(3lh + 1rem)`）；窄屏 900px 以下的换行与计数位置。
- 暗色 / 反色主题下聚焦擦线、错误线和 `ink-secondary` 计数的最终对比度；令牌值与参考一致，仍建议截图。
- 中文输入法组合输入：当前是手写 `:value` + `@input`，没有 Vue `v-model` 的组合事件保护；拼字过程是否跳光标/提前提交需交互验证。
- 原生 `<ef-textarea>` 自定义元素下的 `id`、`style`、`ref` 行为；当前 `id` 是组件 prop，和 `Input.vue:37-41` 刻意使用 `inputId` 的做法不同，宿主 id 可能和内部 textarea id 重复。

##### 复核
- 已检查的变体/状态：sunken、outline；默认、已填写、invalid、disabled、readonly、readonly+invalid、readonly+disabled；hover、focus、focus-visible 焦点环；200ms 收起 / 300ms 擦出；showCount 有/无 maxLength；rows=3 / 6；Field 的 id、help、error、required、disabled 继承；`aria-invalid`、`aria-describedby`、`required`、`disabled`；forced-colors 边框、聚焦线、禁用字色和计数。
- 未覆盖：没有 Textarea 专属 Story 或 browser-check；没有真实浏览器截图；没有跑 IME 组合输入；没有实际挂载原生 `<ef-textarea>` 自定义元素；动态 prop 的非响应式结论来自静态代码，未做浏览器交互复现。
- 不按缺失计：参考 Textarea 本身没有 `size`、图标、loading、清除按钮和自定义键盘处理，当前也没有这些；参考的 `controlSize` 只被 Input 使用，Textarea 不接尺寸。当前 hover 规则已排除 invalid / disabled / readonly（`Textarea.vue:190-195`），这部分比 Input 的现状更接近参考。


</details>

<a id="audit-feedback-alert"></a>

### feedback / Alert

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 6 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/feedback/Alert.md`

<details>
<summary>展开 Alert 的完整审计</summary>

#### Alert

##### 结论
- 参考对应：`packages/ui/src/components/alert/Alert.tsx`（React 实现）；故事 `apps/docs/stories/Alert.stories.tsx`；`apps/docs/browser-checks/` 没有 Alert 专项检查（清单 `checks` 为空）。
- 总体差距：轻微
- 一句话：色调/图标、标题与正文、操作位、关闭钮尺寸与状态、收起动效、role 与焦点处理基本逐项一致；可量化的视觉差异只有正文行高（参考 1.4，当前继承 1.5），其余集中在关闭钮触发方式、原生属性类型面、收起时额外的 `aria-hidden`、演示布局和测试覆盖。

##### 参考能力
- 变体：`info` / `success` / `warning` / `danger` 四种色调，默认 `info`；色调只上左缘 4px 色条和图标，底色保持中性 `surface-raised`。
- 尺寸：没有 size 变体；图标 20px，关闭图标 16px，关闭钮 32×32px，左缘 4px，内边距四边 12px，子项间距 12px，正文 `text-sm`（14px / 1.4）。
- 状态：默认、关闭钮 `hover` / `active` / `focus-visible`、收起中（`inert`、`pointer-events: none`、`overflow: hidden`）、`open` 真/假；没有 disabled、loading、selected 状态。
- 图标：`StatusInfo` 方框、`StatusSuccess` 圆+对勾、`StatusWarning` 三角、`StatusDanger` 菱形；支持自定义图标，传 `null` 去掉；图标容器 `aria-hidden="true"`。
- 布局：`flex items-start gap-3`；图标 `shrink-0`；正文 `min-w-0 flex-1 wrap-anywhere`；有标题时标题 500 字重、正文 `ink-secondary` 且上边距 2px；操作位 `shrink-0`；关闭钮 32px、上下负 6px、右负 4px；直角、无外框、无阴影。
- 动效：只做关闭；`open=false` 时先量高度，再同时过渡 `height`、`padding`、`margin`、`border-width`、`opacity`，时长 200ms、缓动 `ease`；父容器为纵向 flex/grid 时把行间距一起收掉，卸载时后面内容不跳。没有进场动画。
- 键盘/焦点：关闭钮是原生 `button type="button"`，Enter/Space 可触发；`focus-visible` 为 2px `focus` 色外环、偏移 2px；收起开始后 `inert` 让焦点离开，没有 Escape 处理。
- ARIA：`info` / `success` 根为 `role="status"`，`warning` / `danger` 为 `role="alert"`；`role` 可被使用方覆盖；关闭钮有 `aria-label`（默认“关闭”）；除 role 外没有额外的 live region。
- API：`tone`、`title`、`action`、`onClose`、`open`、`onExited`、`closeLabel`、`icon`，并透传原生 `div` 属性。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 正文和标题没有套 `text-sm` 的 1.4 行高，继承全局 1.5 | `packages/ui/src/styles/theme.css` L319-320：`--text-sm: 0.875rem` / `--text-sm--line-height: 1.4`；`Alert.tsx` L129 根节点带 `text-sm`；设计说明 `docs/design/components/feedback.md` L102 也写 `text-sm` | `Alert.vue` L245 只写 `font-size: var(--ef-text-sm)`；`.ef-alert` 整块 L238-247 没有 `line-height`；`src/styles/_reset.scss` L15-17 给 `html` 设 `line-height: 1.5`，因此继承 21px（项目内其他 `text-sm` 组件会显式补 1.4，如 `Button.vue` L207、`ToastProvider.vue` L352） | 单行提示条约 45px，参考约 44px；标题+正文约高 3px，行距更松。属于肉眼可见但很小的排版差 | 轻微 |
| 2 | 关闭钮显示条件由 `closable` 布尔决定，参考由 `onClose` 是否存在决定 | `Alert.tsx` L22-26 注释“传了就出现关闭图标”；L152-165 `{onClose && <button ...>}`；故事 `Alert.stories.tsx` L61、L83 只传 `onClose`，没有独立开关 | `Alert.vue` L42 声明 `closable?: boolean`，L46 默认 `false`，L223-231 仅 `v-if="closable"` 渲染关闭钮；L19 注释要求“传了 closable 才出现关闭钮” | 按 React 习惯只写 `@close` 不会出现关闭钮；只写 `closable` 不监听 `close` 会得到一个点了没反应的按钮。参考不会出现这两种状态。属 API 适配的脚枪，不是纯视觉差 | 轻微 |
| 3 | 生成的 `AlertProps` 没有继承原生 `div` 属性类型 | `Alert.tsx` L15：`AlertProps = Omit<ComponentProps<"div">, "title"> & {...}`，因此 `id`、`role`、`aria-*`、`data-*`、`onClick`、`style` 等都在类型内 | `Alert.vue` L31-47 只声明 `tone` / `title` / `closeLabel` / `open` / `closable` / `icon`；`src/types/props.ts` L96 用 `InstanceType<typeof Alert>["$props"]`；生成的 `dist/components/feedback/Alert.d.ts` L5-37 只列出声明的 props + `onClose` / `onExited`。运行时 `Alert.vue` L56-62、L202 通过 `$attrs` 透传，所以 JS 用法正常 | 运行时传 `id`、`aria-label`、`role`、`data-*`、`onClick` 仍会落到根元素，但 TS/TSX 使用者会看到类型错误，生成的 API 文档也看不到这层能力；参考类型完整 | 轻微 |
| 4 | 收起时额外加了 `aria-hidden`，参考只用 `inert` | `Alert.tsx` L127：`inert={leaving}`，没有 `aria-hidden` | `Alert.vue` L200-202 同时绑定 `:inert="leaving || undefined"` 和 `:aria-hidden="leaving || undefined"`；CSS L311-320 再补 `pointer-events: none` / `overflow: hidden` | 支持 `inert` 的现代浏览器里两者等价；不支持 `inert` 的浏览器里，根被 `aria-hidden` 隐藏但关闭钮仍可 Tab 进入，可能形成“aria-hidden 内含可聚焦控件”的不一致。Chrome 在焦点未移走时还可能拒绝/警告 `aria-hidden`。参考没有这层多余属性 | 轻微 |
| 5 | 演示容器宽度/对齐与故事不一致，且缺少默认 Playground | 故事 `Alert.stories.tsx` L20 是默认 `Playground`；L25、L37 用 `max-w-xl`（36rem）；L60-61 用 `flex ... items-start` 并给 Alert `className="w-full"`；L67-69 的按钮保持内容宽；L82 窄容器 `w-56`（14rem） | `Alert.demo.vue` 没有不传 `tone` 的默认场景（L14-22 直接从四种色调开始）；L84 `.stack` 为 `display:flex; flex-direction:column; max-width:40rem`，没有 `align-items`；L44 的“再显示一次”按钮因此按 flex 默认 `stretch` 拉满 40rem；L85 窄容器 14rem 与参考一致 | 演示站里关闭示例的重试按钮会通栏，卡片比参考宽 4rem；默认 `info` 的裸用法没有单独展示。组件本身不受影响 | 轻微 |
| 6 | 测试没有覆盖收起中途状态、取消重开和 `onExited` 时序 | `Alert.test.tsx` L62-76 测“不传 open 时点关闭只是通知，提示条还在”；L86-112 测收起中的 `inert`、`pointer-events-none`、`overflow-hidden`、`height: 0px`、`opacity: 0` 和 `onExited` 尚未触发；L130-160 测收到一半又置真、样式撤销；L162-166 测 ref 指向根 div | `Alert.test.ts` L54-61 只测 `closable` 点击抛出 `close`；L71-81 只测最终卸载和 `exited`；没有断言收起中途的 `inert` / 高度 / 透明度，也没有取消重开、样式恢复和 ref 的测试 | 当前实现路径完整，7/7 测试通过；但收起中途和取消重开是这套动效最容易回归的部分，缺少保护。用户当前不受影响，属维护风险 | 轻微 |

##### 需浏览器确认
- 行高 1.4 与 1.5 的实际像素差：静态可算（单行约 1px、标题+正文约 3px），但仍建议在亮/暗主题各截一张，确认视觉松紧是否可接受。
- 收起的 200ms 过渡：高度、内边距、上下边线、外边距和透明度是否同步走完，父容器 `row-gap` 的负外边距补偿是否真的让后面的内容“不跳一下”。静态代码与参考同构，需真实浏览器实测。
- 关闭钮 hover / active 的实际色差：当前用 `color-mix(in srgb, var(--ef-ink) 5%/10%, transparent)`（`Alert.vue` L301-308），参考 Tailwind 生成的是 `ink/5`、`ink/10`（oklab 混合）。数值意图相同，混合空间不同，暗色主题下需看是否可辨。
- 额外 `aria-hidden` 与 `inert` 的焦点行为：关闭钮聚焦时把 `open` 置假，确认焦点是否立即离开、读屏是否还读得到，以及 Chrome 是否出现 aria-hidden 警告。
- 演示 `.stack` 下按钮是否确实被拉满 40rem；以及 224px 窄容器里标题、正文、关闭钮的实际换行和挤压情况。
- 高对比模式（forced-colors）下左缘色条、图标和关闭钮 hover 的可见性；当前有 `Alert.vue` L322-328 的额外覆盖，参考依赖浏览器默认，需实测是否更清楚。

##### 复核
- 已检查的变体/状态：四种色调与默认 `info`；有/无标题；有/无操作位；`closable` 开/关；`open=true`、`open=false`、收起中、收起中途重开（代码路径）；默认图标、自定义图标、`icon=null`；窄容器；亮色/暗色/反色令牌；关闭钮 hover/active/focus-visible；键盘 Enter/Space；`role="status"` / `role="alert"` 及覆盖；图标 `aria-hidden`；`closeLabel`；减少动态效果；forced-colors。
- 已逐项对齐且未发现差距的规格：根布局 `flex` + `items-start` + 12px gap + 12px padding；左缘 4px 与四色调色条；图标 20px、关闭图标 16px；关闭钮 32px、上下 -6px、右 -4px；标题 500 字重、正文 `ink-secondary`、标题到正文 2px；关闭钮 `hover:bg-ink/5`、`active:bg-ink/10`、颜色过渡 200ms `ease`、2px focus 外环；收起过渡的属性和时长；父容器行间距补偿；`role` 映射与覆盖；图标读屏隐藏；`closeLabel` 默认“关闭”；无进场动画；无 disabled/loading（参考本身没有）。四种状态图标的 SVG 路径与 `createIcon` 的 24 格、2px 线宽、平头/尖角设置也逐条一致。
- 结构差异说明：React 的 `onClose` / `onExited` 在 Vue 里映射为 `closable` + `close` 事件、`exited` 事件；`title` / `action` / `icon` 映射为同名插槽（`title` 仍保留字符串 prop），属于框架惯用适配，除第 2 条的“死按钮”状态外不计为缺陷。参考把 React `ref` 转到根 `div`（`Alert.tsx` L124，测试 L162-166）；当前没有 `defineExpose` 根元素，Vue 模板 ref 得到组件实例，需要 DOM 时用 `$el`，这是 Vue 语义差异，未按视觉缺陷计。
- 测试复核：`npx vitest run src/components/feedback/Alert.test.ts` 通过 7/7；jsdom 没有真实过渡，不能验证收起动画本身。
- 未覆盖：真实浏览器截图与像素测量；原生 `<ef-alert>` 自定义元素的布尔属性映射和晚到插槽时序；收起中途重开的视觉回弹（代码路径已静态核对，测试未覆盖）；RTL（参考和当前都用物理 `border-left` / `margin-right`，预期一致但未实测）。


</details>

<a id="audit-feedback-badge"></a>

### feedback / Badge

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/feedback/Badge.md`

<details>
<summary>展开 Badge 的完整审计</summary>

#### Badge

##### 结论
- 参考对应：`packages/ui/src/components/badge/Badge.tsx`（React 实现）；故事 `apps/docs/stories/Badge.stories.tsx`；`apps/docs/browser-checks/` 没有 Badge 专项检查，清单中的 `checks` 为空。
- 总体差距：轻微
- 一句话：数量/菱形、尺寸、颜色、显示逻辑、定位与 ARIA 基本逐项一致；实际差异集中在 attached 模式的交叉轴对齐，以及类型、测试、演示覆盖。

##### 参考能力
- 变体：`count` 数量角标；`dot` 无数字菱形；`showZero` 控制数量 0 是否显示；`max` 默认 99，超出显示 `max+`；`label` 提供读屏说明；无 children 时为独立角标，有 children 时压在右上角。
- 尺寸：只有一种。数量块 `h-4.5 min-w-4.5`（18 × 18px）、`px-1`（4px）、`text-xs`（12px）、`leading-none`（行高 1）；菱形 `size-2`（8 × 8px）旋转 45°。
- 状态：仅“显示 / 隐藏”；没有 hover、active、focus、disabled、loading、selected 等交互状态。
- 图标/装饰：没有图标、箭头或额外装饰；唯一图形是 8px 橙色菱形。
- 布局：独立模式 `inline-flex items-center`；附挂模式 `relative inline-flex`，角标 `absolute top-0 right-0 translate(50%, -50%)`，并设置 `pointer-events-none`；直角、无边框、无圆角。
- 动效：没有进出场、过渡或关键帧。
- 键盘/焦点：组件本身不可交互，没有 tabindex、键盘处理或 focus 样式。
- ARIA：`dot` 始终 `aria-hidden="true"`；`count` 在提供 `label` 时 `aria-hidden="true"`；`label` 用 `sr-only` 输出；组件没有 role 或 live region；参考还允许原生 `span` 属性（含 `aria-label`）透传。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | attached 模式根容器多了 `align-items: center` | `Badge.tsx` L64-66：有 children 时根为 `relative inline-flex`，未写 `items-center`，默认交叉轴为 `stretch` | `Badge.vue` L71-74：`.ef-badge` 设置 `align-items: center`；L77-80 的 `.ef-badge--wrapped` 只改 `position` / `display`，没有复位对齐；L50 两个类同时生效 | 单个 IconButton/Button 时容器高度由子项决定，中心对齐与拉伸结果相同；当默认插槽含多个高度不同的子元素，或外部给根显式设高时，子项高度/基线会与参考不同。常见单子项用法无可见差异 | 轻微 |
| 2 | 生成的原生 `span` 属性面缺失 | `Badge.tsx` L4：`BadgeProps = Omit<ComponentProps<"span">, "children"> & {...}`，`aria-label`、`id`、`data-*`、`style`、事件等都在类型内 | `Badge.vue` L14-31 只声明 `count` / `max` / `showZero` / `dot` / `label` / `wrapped`；运行时靠 L50 单根节点的 `$attrs` 透传，但生成的 `BadgeProps` 不包含原生属性 | 运行时传 `aria-label` 等仍会落到根 span；TypeScript/TSX 使用者和生成的 API 文档看不到这层能力，参考故事 `SideRail.stories.tsx` L192、L265 正是用 `aria-label` 给独立数量角标命名 | 轻微 |
| 3 | 测试没有覆盖默认数量、显式小上限和附挂 children | `Badge.test.tsx` L6-9 测 `count={12}`；L16-19 测 `max={9}`；L35-42 测 `dot` 的 `aria-hidden` 与 `label`；L44-52 测 children 与按钮共存 | `Badge.test.ts` L6-13 测 0 / showZero；L15-18 只测 `max=99`；L20-23 只测 `.ef-badge__dot` 存在；L25-29 测 `label` 的 `aria-hidden`；没有默认数量、自定义 `max=9`、children 包裹、`dot` 读屏属性的断言 | 功能当前通过，但附挂渲染、默认数量与上限行为缺少回归保护，后续改动可能悄悄破坏参考故事里的核心用法 | 轻微 |
| 4 | 演示缺少附挂大数与附挂零值场景 | `Badge.stories.tsx` L16-27 独立组含 3 / 12 / 120 / 12 max 9 / dot；L29-51 附挂组含 `count={5}` + label、`dot` + label、`count={128}` + 普通 `Button`、`count={0}` + 普通 `Button` | `Badge.demo.vue` L11-29：独立组有 3 / 120 / 120 max 9 / 0 / 0 showZero / dot；附挂组只有 `count=12` + label 和 `dot` + label，且被标记元素只有 IconButton | 演示站看不到大数溢出压在普通 Button 上的实际外形，也看不到“附挂且 count=0 时角标不出现”的场景；不直接影响组件运行 | 轻微 |
| 5 | `label` 的读屏副作用没有在组件注释里说明 | `Badge.tsx` L13：注释明确写“提供后角标本身对辅助技术隐藏” | `Badge.vue` L24 只写“给读屏的完整说明，如‘12 条未读’”；L58-59 实际把 `count` 设为 `aria-hidden` | 使用者可能只写“12”这类短标签，或不知道数字已被隐藏；读屏说明的完整性依赖调用方，参考的 API 文档把这层约束写明了 | 轻微 |

##### 需浏览器确认
- attached 模式多子元素/显式高度下，`align-items: center` 与参考默认 `stretch` 的实际差异：单子项静态推导无差异，多子项需要截图确认基线、子项高度和角标相对位置。
- 18px 数量块的像素级视觉：12px Space Grotesk 数字在 `line-height: 1` 下的光学居中、1/7 与 `99+` 的左右留白、4px 横向 padding 是否和参考截图一致。
- 8px 菱形在浅色、暗色、反色主题下的边缘抗锯齿，以及高对比模式（forced-colors）下橙色底和菱形是否仍可辨识；参考和当前都没有 forced-colors 专用规则，需实测。
- 跨浏览器对 `translate: 50% -50%` 这一独立变换属性的支持与渲染；静态值等价于参考的 `translate-x-1/2 -translate-y-1/2`，但旧版 Safari/Firefox 需要确认。
- Space Grotesk 未加载时的回退字体，是否仍保持等宽数字（tabular）和 18px 块的视觉宽度。

##### 复核
- 已检查的变体/状态：独立数量 3 / 12 / 120；`max=99` 与 `max=9`；`count=0` 默认隐藏；`showZero` 显示 0；`dot`；`label` 用于数量与菱形；附挂数量/菱形；无 children；原生属性透传；浅色/暗色/反色令牌值。
- 已逐项对齐且未发现差距的规格：数量块 `h-4.5 min-w-4.5` 18px、`px-1` 4px、`text-xs` 12px、`leading-none` 1、`font-bold` 700、`font-tech` + tabular（参考 L43；当前 L103-117）；菱形 8px / 45° / `notice`（参考 L35；当前 L95-101）；角标绝对定位与偏移（参考 L68；当前 L82-88）；显示/隐藏与 `max+` 逻辑（参考 L31-49；当前 L37-46）；`aria-hidden` 与 `sr-only`（参考 L42、L53；当前 L54、L58-59、L63）；颜色 `#fc6c00` / `#191919`、字体与字号令牌一致（参考 `theme.css` L264、L274、L306-307、L317；当前 `_tokens.scss` L246、L254、L279、L285）。
- 结构差异说明：当前独立模式多一层 `.ef-badge__inline` 包裹（L53、L90-93），参考是数量/菱形直接作为根 flex 子项；静态推导尺寸与对齐等价，未列为差距。当前新增 `wrapped` prop（L26-30）用于原生 Web Components 的插槽检测：Vue 用法有默认插槽会自动附挂，native 用法需显式传 `wrapped`，参考则按 children 自动附挂；这是有注释说明的适配，未按缺陷计，但 native 默认行为与参考不同。
- 测试复核：`npx vitest run src/components/feedback/Badge.test.ts` 通过 6/6（同一文件还包含 Spinner 的两条测试）。
- 未覆盖：真实浏览器截图与像素测量；forced-colors；RTL（两者都用物理 `right`，预期一致）；动效/键盘/焦点（参考本身没有）。


</details>

<a id="audit-feedback-completionbanner"></a>

### feedback / CompletionBanner

- 总体：**中等**
- 差距：0 严重 / 2 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/feedback/CompletionBanner.md`

<details>
<summary>展开 CompletionBanner 的完整审计</summary>

#### CompletionBanner

##### 结论

- 参考对应：`packages/ui/src/components/completion-banner/CompletionBanner.tsx`、`ghost-text/GhostText.tsx`、`hooks/useInView.ts`、`apps/docs/stories/CompletionBanner.stories.tsx`、`docs/design/components/feedback.md:286-292`；清单 `checks` 为空，另用 `docs/screenshots/depot-dark.png` 核对描边词观感。
- 总体差距：中等
- 一句话：结构、反转主题、448px 容器切换、300ms 擦入 + 200ms 延迟、`role="status"` / 动态标题层级 / `aria-hidden` 都与参考一致；差在标题与说明的行高、`animate` 运行中从 `false` 切 `true` 后不再观察视口，以及描边词的自托管字宽/字距、打印和空状态细节。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 标题与说明没有按字阶取行高 | `CompletionBanner.tsx:79,83` 用 `text-lg` / `text-xl` / `text-sm`；`theme.css:319-326` 给出 `1.4` / `1.2` / `1.1`，编译后的 `dist/styles.css` 的 `.text-*` 也确实带 `line-height` | `CompletionBanner.vue:164-175` 只设 `font-size`，没有设 `line-height`；`_reset.scss:15-16` 全局是 `1.5`，`_tokens.scss:288-293` 也没有按字阶的行高令牌 | 20px 标题行盒为 30px，参考 24px；28rem 以上 36px，参考 26.4px。说明行 21px 对 19.6px。横幅与左侧 4px 黄条约高 7–11px；标题换行时行距更松，行动按钮的垂直居中位置也跟着偏 | 中等 |
| 2 | `animate` 从 `false` 切到 `true` 后不再开始观察视口 | `useInView.ts:21-41` 的 effect 依赖 `disabled`，`animate` 重新打开时会重新 `observe`；当前项目自己的 `src/composables/useInView.ts:54-62` 也监听 `disabled` | `CompletionBanner.vue:47-61` 只在 `onMounted` 里判断一次 `props.animate`，为 `false` 时直接 `return`，之后没有 `watch`；`pending`（65）随即变成 `true`，`is-pending`（113-115）把整块裁成 `clip-path: inset(0 100% 0 0)` | 使用方按“减少动态效果”或设置项先传 `animate=false`、挂载后再打开时，横幅会被裁成不可见并永久停在那里；参考会重新观察并正常播放入场 | 中等 |
| 3 | 描边词没有完全复刻 `GhostText`：自托管变量字体时缺 `wdth 125`，字距又比参考实际渲染更紧 | `CompletionBanner.tsx:5,61-68` 直接复用 `GhostText`；`GhostText.tsx:39-44` 的 `font-display` 在 `theme.css:303-304` 带上 `"wdth" 125`，`utilities.css:168-172` 是描边实现。参考的 `text-ghost` 与 `text-5xl` 同类，`cn.test.ts:15-17` 明确同类字阶后者覆盖前者，所以 `theme.css:337-339` 的 `-0.04em` 不会留在最终类里 | `CompletionBanner.vue:122-141` 手写描边词：`font-family` 有，但没有 `font-variation-settings`；反而写死了 `letter-spacing: -0.04em`（132）。项目自己的 `motif/GhostText.vue:49-53` 有 `wdth 125`，说明这是手写分支漏掉的 | 默认 `fonts.css:11` 的 Google Fonts 请求返回 `font-stretch: expanded`，两者都呈 125%，只是当前字距紧约 0.04em（约 4–5% 宽）；换成默认宽度轴的自托管 Archivo 时，当前会窄约四分之一，COMPLETED 的宽体感明显弱于参考截图 `docs/screenshots/depot-dark.png` | 轻微 |
| 4 | 打印时没有隐藏描边词 | `GhostText.tsx:40` 的 `decor` 包含 `print:hidden`（`lib/decor.ts:5-6`）；横幅的描边词只来自 `GhostText` | `CompletionBanner.vue:197-202` 只处理 `forced-colors`，没有 `@media print`；`word` 又是手写的独立 span，不继承 `GhostText` 的 `decor` | 打印横幅时参考只剩色块与文字，当前可能多印一个巨大的 COMPLETED 描边词，且被容器裁掉一半 | 轻微 |
| 5 | 空状态契约与参考不同：`word=null` 仍留 `aria-hidden` 空节点，`title` 也不是必填 | `CompletionBanner.tsx:8-9` 的 `title` 必填；`60-69` 只在 `word !== null` 时渲染；`CompletionBanner.test.tsx:50-54` 断言 `word={null}` 后没有 `[aria-hidden]`。`82-96` 的说明与行动也按需渲染 | `CompletionBanner.vue:23-35` 的 `title` 可选；`80-82` 总是渲染 `<span aria-hidden="true">`，`182-184` 只靠 `:empty` 隐藏；`89-97` 的说明/行动也总是保留空 `p` / `div` | `word=null` 时屏幕阅读器不受影响，但 DOM 里仍有一个空装饰节点；`<CompletionBanner />` 会渲染一个没有标题的空 `role="status"`，参考在类型层就拦住。属于契约/DOM 差异，不是可见样式差 | 轻微 |
| 6 | “一个阶段全部完成”演示没有用完成态列表 | `CompletionBanner.stories.tsx:60-82` 用 `List` + `ListRow completed`，能同时看到横幅与已完成行的降低对比/描边词 | `CompletionBanner.demo.vue:43-47` 用普通 `<ul><li>`，没有 `completed`，也没有行尾日期样式（只是自写的 flex） | 演示站看不出这个组件真正的使用上下文：横幅出现后，下面列表应同时进入完成态；现在只像普通标题加列表 | 轻微 |
| 7 | 测试没有覆盖视口裁切、延迟子动画、主题继承和动态 `animate` | `CompletionBanner.test.tsx:69-93` 用 stub `IntersectionObserver` 断言 pending 裁切、playing 后 `animate-shift-in` + 延迟 200ms + `--shift-x`、action `animate-fade-in` + 延迟；`20-34` 断言 action 的最近 `[data-theme]` 是横幅；`50-54` 断言 word null 后节点消失 | `CompletionBanner.test.ts:57-62` 只靠 jsdom 没有 `IntersectionObserver` 来测“直接播”，没有 pending/延迟断言；`64-70` 只测 `animate=false` 的 class；`36-49` 反而把 `word=null` 的空 span 当作期望；没有 action 主题继承断言 | 以后改坏裁切、200ms 延迟、行动按钮反转主题或动态 `animate` 时，测试仍会绿；尤其第 2 条 bug 当前没有用例能拦住 | 轻微 |

##### 需浏览器确认

- 描边词的实际占宽与淡出位置：在 448 / 576 / 1024px 容器、亮/暗主题下对比参考截图，重点看 `COMPLETED` 的宽体感；再换自托管 Archivo 变量字体确认 `wdth 125` 兜底是否必要。静态样式除第 3 条外一致（`CompletionBanner.vue:122-141` 对 `CompletionBanner.tsx:61-68`）。
- 行高造成的横幅高度差：在 360 / 448 / 576px 宽、有/无 action 时截图，确认约 7–11px 的差值和左侧黄条高度；静态计算来自第 1 条，实际字体基线可能略有出入。
- 强制颜色模式下的层级：当前额外把标题/竖条设为 `CanvasText`、说明设为 `GrayText`（`CompletionBanner.vue:197-202`），参考只隐藏描边词、其余交给 UA。需确认说明的灰色是否仍达到可读对比，是否保留这个增强。
- 打印预览：源码明确缺 `print:hidden`，但透明字 + `-webkit-text-stroke` 在不同浏览器的打印结果可能不同；确认是否实际多印描边词。
- 28rem 阈值同帧切换：参考 `@md` 为 28rem，当前 `@container (min-width: 28rem)`（`CompletionBanner.vue:191-195`）；确认在阈值附近描边词出现、标题放大、padding 变化没有跳动。
- 入场动效：静态值一致（`ef-wipe-in` 300ms / `ef-shift-in` 300ms + 200ms / `ef-fade-in` 300ms + 200ms，`theme.css:407-413,524-610` 对 `_tokens.scss:308-320,391-440`）；逐帧确认 500ms 总时长、缓动和无回弹的观感。

##### 复核

- 已检查的变体/状态：Playground、WithAction、Entrance（pending / playing / `animate=false` / 无 `IntersectionObserver`）、TitleOnly（`word=null`、无 description、`level=2/3/6`）、AboveList、Narrow；亮/暗主题与 `data-theme="inverse"` 令牌映射；28rem 容器切换；描边词默认/自定义/null/插槽；title / description / 默认 / action 插槽；`role="status"`、标题层级、`aria-hidden`；图标（参考与当前都没有，无差距）；`forced-colors` 与打印分支。
- 未覆盖：真实浏览器截图与像素测量、读屏软件实际播报、打印预览、自托管 Archivo 变量字体、`prefers-reduced-motion` 产品要求（参考本身没有专门分支，当前也没有，未计为差距）、Web Components / Shadow DOM 下 `:has(> [data-theme="inverse"])` 的父级取色、打包后在外部项目中的 class/style 覆盖行为。


</details>

<a id="audit-feedback-countdown"></a>

### feedback / Countdown

- 总体：**中等**
- 差距：0 严重 / 1 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/feedback/Countdown.md`

<details>
<summary>展开 Countdown 的完整审计</summary>

#### Countdown

##### 结论
- 参考对应：`packages/ui/src/components/countdown/Countdown.tsx`（React 实现）；故事 `apps/docs/stories/Countdown.stories.tsx`；清单 `checks` 为空，参考仓库也没有 `countdown.check.ts`。
- 总体差距：轻微（浏览器默认用法）；SSR 场景为中等。
- 一句话：图标、排版、尺寸、状态色、格式化、切换、事件和 ARIA 默认行为逐项对齐；真正缺口集中在服务端渲染生命周期、hydration 抑制、`ReactNode` 能力收窄和原生属性类型面。

##### 参考能力
- 尺寸：`sm` 为 `h-5 gap-1 px-2 text-xs`，`md` 为 `h-7 gap-1.5 px-3 text-sm`；根节点 `inline-flex shrink-0 items-center rounded-full`（`Countdown.tsx` L31-34、L120）。
- 状态：`ample` 绿底 `bg-success text-ink-inverse`；`urgent` 红底并渲染一个 `aria-hidden="true"` 的 `!`；`expired` 用 `bg-surface-muted text-ink-secondary`（`Countdown.tsx` L40-44、L126）。
- 排版：`font-tech`、`font-bold`、`leading-none`、`whitespace-nowrap`、`tabular-nums`，数字等宽（`Countdown.tsx` L120）。
- 格式化：超过一天写成 `3天 04:12:09`，不到一天写成 `04:12:09`；秒数向上取整；到期显示 `expiredLabel`（默认“已结束”）并停表（`Countdown.tsx` L46-61、L129）。
- 切换/交互：每秒更新；到点清 interval；`onExpire` 只在“从非过期进入过期”时调用一次，挂载即过期不调用；`urgentWithin` 默认 24 小时（`Countdown.tsx` L81-111）。
- ARIA：计时文本 `role="timer" aria-live="off"`，不逐秒播报；有效截止时间用 `sr-only` 输出“截止 + `<time datetime>` + 本地化日期”；无效日期不输出 `<time>`（`Countdown.tsx` L127-142）。
- 动效：没有 transition、animation 或关键帧。
- 属性：`to`、`urgentWithin`、`expiredLabel`、`onExpire`、`dayUnit`、`deadlineLabel`、`size`，并继承除 children 外的原生 `span` 属性（`Countdown.tsx` L13-27）。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 服务端渲染会在 setup 阶段直接访问 `window` | `Countdown.tsx` L81-91：`setInterval` 放在 `useEffect` 内，SSR 不执行 effect | `Countdown.vue` L63-76 用 `watch(..., { immediate: true })` 在 setup 中执行；L69 直接调用 `window.setInterval` | 未来截止时间在 Nuxt/Vite SSR 渲染时会抛 `window is not defined`，含倒计时的页面直接 500；纯客户端不受影响 | 中等（仅 SSR） |
| 2 | 缺少 hydration 文本抑制 | `Countdown.tsx` L128：`role="timer"` 上带 `suppressHydrationWarning`；L132 的 `sr-only` 也带 | `Countdown.vue` L133 的 timer 和 L135 的截止说明都没有等价抑制；L133 文本来自客户端 `Date.now()`，L140 的本地化日期来自 `toLocaleString()` | 服务端首屏秒数/本地化日期与客户端不同，Vue 开发模式会报 hydration text mismatch 并替换文本，可能看到一次闪动，控制台有噪声；参考静默水合 | 轻微 |
| 3 | `expiredLabel` / `deadlineLabel` 从 `ReactNode` 收窄为 `string`，到期文字没有插槽 | `Countdown.tsx` L19、L25 都是 `ReactNode`；L129、L133-140 直接渲染节点 | `Countdown.vue` L31、L35 只声明 `string`；L136-141 的 `deadline` 插槽只覆盖截止说明，L108 的到期分支只能输出字符串 | 到期文字无法像参考那样放图标、强调标记或组合节点；富内容只能改组件或改用 CSS 生成；截止说明虽可用插槽补回，但 API 形态与参考不同 | 轻微 |
| 4 | 原生 `span` 属性只做运行时透传，类型面缺失 | `Countdown.tsx` L13：`CountdownProps = Omit<ComponentProps<"span">, "children"> & {...}`；L116-117 显式展开 `{...props}` | `Countdown.vue` L24-37 只声明 6 个业务 prop；L126-129 的根 `span` 依赖 Vue 隐式 fallthrough；生成的 `CountdownProps`（`src/types/props.ts` L107）不包含 `aria-label`、`title`、`data-*` 等 | 运行时传这些属性仍会落到根节点；TSX/类型用户和生成的 API 文档看不到，参考故事里用原生 span 属性命名的用法在 Vue TSX 下会报类型错误 | 轻微 |
| 5 | `deadlineLabel` 的空值语义与参考不同 | `Countdown.tsx` L134 用 `deadlineLabel ?? (...)`，`null` 和 `undefined` 都回退到默认截止说明 | `Countdown.vue` L137 用 `deadlineLabel !== undefined`；运行时传入 `null` 会命中该分支，但渲染为空 | 未类型化调用方传 `null` 时，参考仍会输出“截止 + 日期”，当前输出空的 `sr-only`，读屏丢失截止说明；属于边界行为 | 轻微 |

##### 需浏览器确认
- 参考没有 Countdown 专项 browser-check，以下只能按类名/令牌静态对齐，需截图确认：`sm` 20px / `md` 28px 胶囊的实际高度，12px / 14px Space Grotesk 数字的光学居中，`!` 与数字的基线，`gap-1` / `gap-1.5` 和 `px-2` / `px-3` 的像素留白。
- 浅色、暗色、反色主题下的状态色与抗锯齿：令牌值已逐项相同，但深色/反色带上的红绿底、`ink-inverse` 文字和胶囊边缘需要实拍确认。
- 高对比模式：当前 `Countdown.vue` L198-209 额外加了 1px `CanvasText` 边框、urgent 2px 边框；参考没有 Countdown 专用 forced-colors 规则，需要确认这是可接受的无障碍增强，还是应严格去掉。
- SSR：静态代码已证明 setup 会访问 `window`；仍需在真实 Nuxt/Vite SSR 环境确认抛错栈，以及 hydration mismatch 的实际警告和闪动。
- 读屏：`role="timer"` + 同级 `sr-only` 截止说明的阅读顺序，以及 `deadlineLabel` 传 `null` 时的空节点表现，需要用无障碍树确认。

##### 复核
- 已检查的变体/状态：`md` / `sm` × `ample` / `urgent` / `expired`；超过一天与不足一天；自定义 `dayUnit`、`expiredLabel`、`deadlineLabel`、`deadline` 插槽；`urgentWithin` 调整；到期只触发一次 `expire`；挂载即过期不触发；无效日期；卸载清理定时器。
- 已逐项对齐且未发现差距的规格：两档尺寸 `1.25rem` / `1.75rem`、`0.25rem` / `0.375rem` gap、`0.5rem` / `0.75rem` 横向 padding、`0.75rem` / `0.875rem` 字号、`9999px` 胶囊（`Countdown.vue` L163-175；参考 `Countdown.tsx` L31-34；字号令牌 `_tokens.scss` L285-286、参考 `theme.css` L317-320）；`font-tech` + 700 + 行高 1 + 等宽数字（`Countdown.vue` L150-161；参考 L120；字体令牌 `_tokens.scss` L279、参考 `theme.css` L306-307）；绿/红/灰状态色（`Countdown.vue` L181-194；参考 L40-44；亮色令牌 `_tokens.scss` L28、L33、L36、L72-73，参考 `theme.css` L31、L36、L39、L77-78；暗色令牌 `_tokens.scss` L112、L116、L119、L148-149，参考 `theme.css` L114、L118、L121、L151-152）；`!` 的顺序与 `aria-hidden`（`Countdown.vue` L130；参考 L126）；天数/时:分:秒格式化与向上取整（`Countdown.vue` L104-119；参考 L46-61）；1 秒 interval、到点停表、只触发一次 expire（`Countdown.vue` L62-102；参考 L81-111）；`role="timer" aria-live="off"` 与 `sr-only` 截止说明（`Countdown.vue` L133-142；参考 L127-142）；无过渡/动画（两边都没有）。
- 有意差异：当前多出 `deadline` 插槽（`Countdown.vue` L136-141），是 Vue 侧对 `deadlineLabel` 富内容的补充；当前多出 forced-colors 边框（L198-209），是参考没有的无障碍增强；两项都不影响默认视觉。
- 参考故事覆盖：`States`（`Countdown.stories.tsx` L27-40）和 `Expire`（L42-74）；当前演示 `Countdown.demo.vue` L27-68 覆盖了同样的两档尺寸、三种状态、6 秒到期、`urgentWithin` 和重新开始，并额外展示自定义天单位/到期文字/截止插槽。
- 测试：当前 `Countdown.test.ts` 覆盖 11 个行为场景，和参考 `Countdown.test.tsx` 的 9 个场景相比增加了尺寸类名与截止插槽；未运行测试（只读审计），也未做真实浏览器截图。
- 未覆盖：真实浏览器像素与截图、SSR 运行时、读屏软件、高对比模式实机、200% 缩放和长 `dayUnit` 文本溢出；参考本身没有这些自动化检查。


</details>

<a id="audit-feedback-emptystate"></a>

### feedback / EmptyState

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/feedback/EmptyState.md`

<details>
<summary>展开 EmptyState 的完整审计</summary>

#### EmptyState

##### 结论

- 参考对应：`packages/ui/src/components/empty-state/EmptyState.tsx`（同目录 `index.ts`、`EmptyState.test.tsx`）；故事 `apps/docs/stories/EmptyState.stories.tsx`；设计说明 `docs/design/components/feedback.md:251-271`；清单 `checks` 为空，`apps/docs/browser-checks/` 没有 EmptyState 专项检查。
- 总体差距：轻微
- 一句话：容器、默认取景角图标、间距、虚线、颜色、标题层级和 300ms 淡入都逐项对齐；实际差异只有标题/说明的行高、自定义图标被强制 56px、空占位容器靠 `:empty` 隐藏，以及演示 Cases 没复刻参考的两列容器查询。

##### 参考能力

- 结构：`div` 纵向 flex、居中、`px-6 py-10`（横向 24px、纵向 40px）、`text-center text-ink`；`bordered` 默认 true，1px `dashed` `line-strong`，无圆角、无背景。
- 图形：默认 56×56、viewBox 48、1.5px `ink-tertiary` 的取景角 + 准星；外层 `aria-hidden`，下边距 16px；`icon` 传 ReactNode 时原样渲染，`icon={null}` 时完全不渲染图形容器。
- 排版：标题为真实 `h{level}`，默认 h3，16px / 500 / `text-base` 行高 1.6；说明 14px / `text-sm` 行高 1.4 / `ink-secondary` / `max-w-[40ch]` / 上边距 4px；children 在说明之后；action 上边距 20px。
- 动效：挂载即播 `animate-fade-in`（`ef-fade-in 300ms ease-out both`），只淡入、不位移；`animate=false` 关闭；全局 `prefers-reduced-motion` 把动画缩到 0.01ms 并停在终态。
- 交互与 ARIA：组件本身不可交互，没有 hover、focus、键盘、tabindex、role 或 live region；标题是真实 h2–h6；默认图形与自定义图形外层都对辅助技术隐藏；行动按钮由使用方提供。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 标题和说明没有按字阶带行高 | `theme.css:319-322`：`--text-sm--line-height: 1.4`、`--text-base--line-height: 1.6`；`EmptyState.tsx:74` 标题用 `text-base`，`:76` 说明用 `text-sm` | `EmptyState.vue:121-131` 只写 `font-size` / `font-weight` / `color`，没有 `line-height`；`_reset.scss:16` 的 `html { line-height: 1.5 }` 一路继承下来 | 标题行盒 25.6px → 24px，说明 19.6px → 21px；单行只差 1–2px，多行说明每行多 1.4px，整块高度和到 action 的垂直距离会变；标题更紧、说明更松，松紧关系和参考相反 | 轻微 |
| 2 | 自定义 `icon` 被强制 56px | `EmptyState.tsx:56` 直接使用传入的 `icon` 节点，不注入尺寸；只有默认 Viewfinder 固定 `width={56} height={56}`（`:24-26`）；`feedback.md:269` 也只规定默认图形 56px | `EmptyState.vue:58` 为 `<component :is="icon" v-if="icon" :size="56" />`，所有经 prop 传入的图标组件都会收到 `size=56`；只有 `#icon` 插槽路径不受影响（`:57`） | 传第三方图标组件（常见默认 24px）时，参考按调用方给的尺寸显示，当前会被放大到 56px；不接受 `size` prop 的组件还会多收到一个 `size="56"` 属性。想保持原尺寸只能用 `#icon` 插槽，和参考的 prop 用法不一致 | 轻微 |
| 3 | 空图形 / 说明 / 行动容器常驻 DOM，用 `:empty` 隐藏 | `EmptyState.tsx:69-73` 只在 `graphic !== null` 时渲染图形容器；`:75-79` 只在 `description` 为真时渲染 `<p>`；`:81` 只在 `action` 为真时渲染行动容器 | `EmptyState.vue:56-89` 三个容器始终渲染；`:112-114` 用 `:empty { display: none }` 隐藏。`icon=null`、无 description、无 action 时 DOM 里仍留空节点 | 正常无内容时视觉应一致；若使用方给的具名插槽只剩空白文本节点，`:empty` 不匹配，会留下 16px（图形下边距）/ 4px（说明上边距）/ 20px（行动上边距）的空隙；外部用 `p` / `div` 选择器或 `:nth-child` 时也会看到参考没有的空节点 | 轻微 |
| 4 | 演示 Cases 没有复刻参考的两列容器查询 | `EmptyState.stories.tsx:45-47`：`@container` + `grid gap-6 @2xl:grid-cols-2`；两个案例在宽容器并排，间距 24px | `EmptyState.demo.vue:33-49` 用 `.grid`；`:93` 只写 `gap: 1rem; max-width: 44rem`，没有容器查询 / 两列规则 | 宽屏演示站里两个“不同的空”始终上下堆叠、间距 16px，参考故事在 `@2xl` 后并排、间距 24px；只影响演示，不影响组件本体 | 轻微（仅演示） |

##### 需浏览器确认

- 行高差异的实际观感：静态值已确定（标题 25.6 → 24px，说明 19.6 → 21px），但单行标题、两行说明在浅色 / 暗色 / 反色下的光学节奏、以及说明到 action 的总高度仍需截图对比。
- `:empty` 空槽行为：无 description、无 action、`icon=null` 时三个空容器是否真的完全无高度、无外边距；具名插槽只含空白文本节点或 `v-if` 注释时，`:empty` 是否仍匹配，需要实际渲染确认。
- 自定义图标：第三方图标组件接受 / 不接受 `size` prop 时，当前 56px 与参考默认尺寸（常见 24px）的实际差异，以及 `size="56"` 是否作为无意义属性泄漏到根元素。
- 虚线节距：参考 `feedback.md:269` 明确说虚线间隔由浏览器决定、不保证正好 4px；当前同样用浏览器 `dashed`，两边的 dash 长度 / 间距需截图对照。
- 主题与高对比：浅色、暗色、反色令牌静态一致；当前额外的 `forced-colors` 规则（`EmptyState.vue:135-140`）把说明改为 `GrayText`、标题 / 图形改为 `CanvasText`，实际可读性和虚线边框保留情况需在强制颜色模式确认。
- 默认 56px 取景角在 1.5px 线宽下的抗锯齿、以及 40ch 说明的换行位置，需真实字体加载后截图。

##### 复核

- 已检查的变体 / 状态：默认（标题 + 说明）；带 action；无 description；无 action；`bordered=false`；`icon=null`；`#icon` 自定义图形；`level=2/3/5`；`animate=true/false`；`key` 重播；浅色 / 暗色 / 反色令牌；`forced-colors` 静态规则；`prefers-reduced-motion`；根节点 attrs 透传（class / style / id / data / aria）。
- 已逐项对齐且未发现差距的规格：根 `flex-col` / 居中 / `px-6 py-10` / `text-center` / `text-ink`（参考 `:62`；当前 `:94-101`）；1px dashed `line-strong`（`:63`；`:103-105`）；图形 56×56、viewBox 48、1.5px、取景角 + 准星路径、`ink-tertiary`、下边距 16px（`:24-38, 70`；`:59-73, 116-119`）；标题 16px / 500 与 h2–h6（`:55, 74`；`:45, 77-79, 121-124`）；说明 14px / `ink-secondary` / 40ch / 上边距 4px（`:76`；`:126-131`）；children 顺序（`:80`；`:85`）；action 上边距 20px（`:81`；`:133`）；淡入 300ms ease-out both、挂载即播、无位移（`theme.css:407, 524-531`；`EmptyState.vue:108-110`；`_tokens.scss:311, 314, 391-394`）；`animate=false` 与 `prefers-reduced-motion`（`EmptyState.tsx:49-50, 65`；`EmptyState.vue:42, 108-110`；`_tokens.scss:464-475`）；`aria-hidden` / `focusable="false"`（`:33-34, 70`；`:56, 69`）。
- API 适配说明：参考的 `title` / `description` / `action` 是 ReactNode；当前用字符串 prop + `title` / `description` / `action` 插槽覆盖富内容，`action` 只提供插槽。默认视觉与参考一致，未按差距计。参考 `title` 在类型层必填（`EmptyState.tsx:6`），当前可选（`EmptyState.vue:30`）；省略且不给 `#title` 时会输出空 `<h3>`，参考运行时同样不兜底，属于 API 契约差异，未按组件视觉差距计。
- 当前额外提供 `forced-colors` 覆盖（`EmptyState.vue:135-140`），参考没有；这是增强，不是差距。
- 测试复核：参考 `EmptyState.test.tsx` 覆盖标题 / 说明 / 行动、level、默认图形与 null、bordered、animate；当前 `EmptyState.test.ts:9-67` 覆盖同样的行为并额外覆盖 `title` 插槽。两者都没有断言行高、自定义图标尺寸或空容器的实际布局；本次未运行测试，按源码静态审阅。
- 未覆盖：真实浏览器截图与像素测量；读屏软件实际播报；第三方图标组件在打包后的 `size` 处理；空具名插槽只含空白文本时的 `:empty` 结果；原生 Web Components 入口（本次只审 Vue 组件）。


</details>

<a id="audit-feedback-loader"></a>

### feedback / Loader

- 总体：**严重**
- 差距：1 严重 / 0 中等 / 1 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/feedback/Loader.md`

<details>
<summary>展开 Loader 的完整审计</summary>

#### Loader

##### 结论
- 参考对应：`reference-endfield/packages/ui/src/components/loader/Loader.tsx`（`index.ts` 同目录）、`apps/docs/stories/Loader.stories.tsx`；清单未列专属 browser-check，但 `apps/docs/browser-checks/forced-colors.check.ts:1045-1063` 与 `motion.check.ts:1532-1583` 覆盖本组件。
- 总体差距：严重
- 一句话：整页布局、字号、配色、ARIA、焦点/滚动锁定和 600ms 退场基本对齐；确定进度的黄色填充缺少宽度，实际永远不可见，另有标语行高未采用参考字阶的行高。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 确定进度的黄色填充没有宽度，`scaleX` 乘在 0 宽度上，任何进度都看不见 | `Loader.tsx:116-119` 的确定分支是 `absolute inset-0 origin-left ...`；`inset-0` 同时给 left/right，元素宽 = 轨道 100%，再 `scaleX(current/100)`。`forced-colors.check.ts:1045-1063` 还在 64% 进度处采样 x=10 断言 `Highlight` | `Loader.vue:158-162` 的 `span` 只有 `:style="{ transform: scaleX(...) }"`；`Loader.vue:232-239` 只写 `position:absolute; inset-block:0; left:0`，没有 `right:0`/`width`。空的绝对定位 `span` 在 left 固定、right auto 时宽度取 shrink-to-fit = 0 | `Playground`（64%）、`Reveal`（0→100）、窄容器和 `Loader.demo.vue` 的“确定进度”都只剩灰色 6px 轨道，数字在走、黄条不走；读屏报 64% 而视觉是 0%，高对比检查也会失败 | 严重 |
| 2 | 标语没有设置参考字阶的行高，宽容器下明显偏高 | `Loader.tsx:101-103` 用 `text-base @md:text-xl`；`theme.css:321-322` 定义 `--text-base--line-height: 1.6`，`theme.css:325-326` 定义 `--text-xl--line-height: 1.1` | `Loader.vue:220` 只写 `font-size: var(--ef-text-base)`；`Loader.vue:251` 在 28rem 容器下只写 `font-size: var(--ef-text-xl)`；没有 `line-height`，继承 `_reset.scss:16` 的 `1.5` | 参考：16px/25.6px，宽容器 24px/26.4px；当前：16px/24px，宽容器 24px/36px。宽容器下标语行盒高约多 9.6px，数字/标语/进度条的纵向节奏与参考不一致；单行文字的基线也会偏上约 4.8px | 轻微 |

除上表外，未发现图标（本组件无图标）、尺寸、颜色、切换、交互或 ARIA 的功能性差距。逐项核对如下：

| 核对项 | 参考值/实现 | 当前值/实现 | 结果 |
|---|---|---|---|
| 根布局与定位 | `flex flex-col justify-end`；`fixed inset-0` / `absolute inset-0`；`z-(--z-loader)` = 1000（`Loader.tsx:83-86`；`theme.css:392`） | 同布局；`position:fixed/absolute; inset:0`；`z-index: var(--ef-z-loader)` = 1000（`Loader.vue:172-192`；`_tokens.scss:333`） | 一致 |
| 底色与文字色 | `bg-neutral-950` / `text-neutral-0`，固定不随主题变（`Loader.tsx:83`；`theme.css:253,265`） | `var(--ef-neutral-950)` / `var(--ef-neutral-0)`（`Loader.vue:177-178`；`_tokens.scss:235,247`） | 一致（`#141414` / `#ffffff`） |
| 内容排列、间距、内边距 | `flex flex-col gap-4 p-6 @md:p-10`（`Loader.tsx:90`） | `gap:1rem; padding:1.5rem`，28rem 容器下 `2.5rem`（`Loader.vue:200-205,247-252`） | 一致 |
| 数字排版 | `font-tech leading-none font-medium tabular-nums`；`text-4xl @md:text-5xl`（`Loader.tsx:93-98`） | `font-tech; line-height:1; 500; tabular`；`3.25rem` → `4.5rem`（`Loader.vue:207-214,249`） | 一致 |
| 百分号排版 | `text-2xl font-normal @md:text-4xl`（`Loader.tsx:98`） | `2rem; 400` → `3.25rem`（`Loader.vue:215-218,250`） | 一致 |
| 标语字号 | `text-base @md:text-xl`（`Loader.tsx:102`） | `1rem` → `1.5rem`（`Loader.vue:220,251`） | 字号一致；行高见差距 2 |
| 进度条轨道 | `h-1.5` = 6px、`rounded-sm` = 4px、`bg-neutral-800` = `#383838`（`Loader.tsx:111`；`theme.css:262,348`） | `height:0.375rem; border-radius:var(--ef-radius-sm)=4px; background:var(--ef-neutral-800)`（`Loader.vue:224-230`；`_tokens.scss:244,298`） | 一致 |
| 确定填充 | `absolute inset-0` → 宽 100%，`scaleX(current/100)`（`Loader.tsx:116-119`） | 缺 `right:0`/`width`，宽度为 0（`Loader.vue:158-162,232-239`） | 见差距 1 |
| 不确定填充 | `w-2/5` = 40%，`inset-y-0 left-0`（`Loader.tsx:113-114`） | `width:40%; inset-block:0; left:0`（`Loader.vue:154-157,232-244`） | 一致 |
| 不确定动画 | `1.2s linear infinite alternate`，`translateX(0)→150%`（`Loader.tsx:114`；`theme.css:408,533-541`） | 同参数，同一关键帧（`Loader.vue:243`；`_tokens.scss:396-399`） | 一致 |
| 确定过渡 | `transition-transform`，`duration-(--duration-base)` = 300ms、`ease-standard` = ease（`Loader.tsx:117`；`theme.css:361,367`） | `transition: transform`，`var(--ef-duration-base)` = 300ms、`var(--ef-ease-standard)` = ease（`Loader.vue:238`；`_tokens.scss:309,314`） | 一致（除宽度缺失） |
| 退场 | `-translate-y-full`、`duration-(--duration-slower)` = 600ms、`ease-emphasis`，`pointer-events-none`；等元素上的动效走完再卸载并触发 `onExited`（`Loader.tsx:43-45,85-86`；`motion.check.ts:1532-1583`） | `translate:0 -100%`、`600ms ease-in-out`、`pointer-events:none`；`afterMotion` 等动效走完再卸载并抛 `exited`（`Loader.vue:41-88,180,194-198`） | 一致 |
| 整页锁定 | `fullscreen && open` 时 `documentElement.style.overflow="hidden"`、聚焦根节点、Tab `preventDefault`；关闭时恢复滚动与焦点（`Loader.tsx:48-69`） | 同条件、同三件事；`watchEffect` cleanup 恢复（`Loader.vue:91-116`） | 一致 |
| 非整页模式 | 只铺满定位容器，不碰页面滚动/焦点/Tab（`Loader.tsx:84,48-49,68`） | `not(.is-fullscreen)` 绝对定位；锁定与 Tab 判断均带 `fullscreen` 条件（`Loader.vue:91-92,115,189-192`） | 一致 |
| ARIA | `role="progressbar"`、`aria-label="加载中"`、`aria-valuemin=0`、`aria-valuemax=100`、确定时 `aria-valuenow=current`；数字整体 `aria-hidden="true"`（`Loader.tsx:93-110`） | 同五项，条件相同（`Loader.vue:137-153`） | 一致 |
| 关闭态/初始关闭 | `data-state="closing"`、`pointer-events:none`、`-translate-y-full`；初始 `open=false` 不渲染，再打开挂回（`Loader.tsx:77-86`；`Loader.test.tsx:167-173`） | 同 `data-state`、`is-closing`、`translate`；初始不渲染，`watch` 再挂回（`Loader.vue:62-88,124-133,195-198`） | 一致 |
| 高对比模式 | 轨道 `outline` 1px `CanvasText`、内缩 1px；填充 `Highlight`（`Loader.tsx:111,114,117`；`forced-colors.check.ts:1045-1063`） | 轨道 `outline:1px solid CanvasText; outline-offset:-1px`；填充 `Highlight`（`Loader.vue:262-270`） | 静态一致（线宽见“需浏览器确认”） |
| 减少动态效果 | 不确定色块停止动画，停在自身宽度的 75% 偏移（`Loader.tsx:114`；`theme.css:704-716`） | `animation:none; translate:75% 0`（`Loader.vue:255-260`） | 一致（最终视觉居中） |
| 容器断点 | `@md` 默认 28rem，字号与内边距同时升档（`Loader.tsx:90,97-102`） | `@container (min-width: 28rem)`（`Loader.vue:247`） | 静态一致，需截图确认 |
| 属性/API | `...props`、`className`、`onKeyDown`、`onExited`、`ref`（`Loader.tsx:11-24,30-40`） | Vue 的 attrs/class/style/事件默认落到根节点；`exited` 对应 `onExited`；`open/fullscreen/label` 默认值相同（`Loader.vue:16-35`） | 用户可见行为一致；React `ref` 语义不适用于 Vue，未计入差距 |

##### 需浏览器确认
- 确定进度填充的实际像素：静态推导宽度为 0，需在 `Playground`（64%）和 `Reveal`（0→100）截图留证；修复前 `forced-colors.check.ts:1045-1063` 的 `Highlight` 采样也会失败。
- 28rem 容器断点处的字号/内边距切换：参考用 Tailwind `@md`（默认 28rem），当前写死 28rem；需截图确认切换点与 1px 级排版无偏差。
- 高对比模式下轨道的线宽：参考用 `forced-colors:outline` 工具类，当前显式 `1px`；若该工具类实际使用 `medium`（3px），当前会偏细，需强制色截图确认。
- 600ms 滑出与中途重新打开的折返：静态看 `translate` + `awaitMotion` 与参考 `usePresence` 等价；需录屏确认首帧、落点和实际时长。
- 标语行高在 `Space Grotesk` / `HarmonyOS Sans SC` 回退下的实际观感：已静态计算 16px/25.6px ↔ 16px/24px、24px/26.4px ↔ 24px/36px；需截图确认差异是否可接受。

##### 复核
- 已检查的变体/状态：`Playground`（64%、`正在同步档案`、`fullscreen=false`）；`Indeterminate`（无 `value`、无数字、无 `aria-valuenow`）；`Narrow`（14rem 容器）；`Reveal`（0→100、`open=false`、滑出后卸载）；`fullscreen` 真/假；初始 `open=false` 与再打开；`value` 0 / 33.6 / 64 / 100 / 140；Tab 拦截；页面滚动锁定与恢复；焦点收进与归还；`exited` 触发；`prefers-reduced-motion`；`forced-colors`；28rem 容器升档；ARIA 五属性；`Loader.demo.vue` 四个变体。
- 未覆盖：真实浏览器截图/像素对比（本次未启动服务）、600ms 退场的逐帧录屏、真实强制色模式渲染、字体加载时序与回退、SSR/hydration、React 专属的 `ref`/`onKeyDown` 转发顺序。
- 演示差异（不计入组件差距）：`Loader.demo.vue` 的窄容器框高 18rem，参考 `Narrow` 为 16rem；窄容器示例取 `value=40` / `正在校验`，参考 story 继承 `value=64` / `正在同步档案`。这些差异只影响演示画面。


</details>

<a id="audit-feedback-marquee"></a>

### feedback / Marquee

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 7 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/feedback/Marquee.md`

<details>
<summary>展开 Marquee 的完整审计</summary>

#### Marquee

##### 结论
- 参考对应：`packages/ui/src/components/marquee/Marquee.tsx`（React 实现）；故事 `apps/docs/stories/Marquee.stories.tsx`；清单中的 `checks` 为空，`apps/docs/browser-checks/` 没有 Marquee 专项检查。
- 总体差距：轻微
- 一句话：组件本体的结构、复制与 ARIA、暂停、`overflowOnly` 测量、−50% / 80% 停顿关键帧与参考逐项一致；可见差异集中在演示站巨字的行高、字重、字距与示例容器尺寸，另有“根元素自身聚焦不暂停”和 Props 类型面两处边缘差异。

##### 参考能力
- 参数：`duration` 默认 20 秒；`gap` 默认 `2rem`；`pauseOnHover` 默认开；`paused` 默认关；`overflowOnly` 默认关。参考还接受全部原生 `div` 属性（`Marquee.tsx` L4-15）。
- 结构：根 `flex overflow-hidden`；轨道 `flex w-max shrink-0`；两份内容 `flex shrink-0 items-center`；间隔用第一份与副本的 `margin-right`（`Marquee.tsx` L55、L61-81）。
- 动画：`ef-marquee 20s linear infinite`（`theme.css` L401）；关键帧 0% 在 0，80% 到 −50% 后停住，80%–100% 静止（`theme.css` L482-491）。悬停或焦点进入时暂停；`paused` 由使用方控制；`prefers-reduced-motion: reduce` 时不动且不显示副本（`Marquee.tsx` L67-71、L87）。
- `overflowOnly`：挂载时量第一份内容的宽度，`copy.width <= root.clientWidth` 视为放得下；初始按“放得下”处理，放得下只渲染一份，放不下才复制并启动动画；用 `ResizeObserver` 同时观察根和第一份内容（`Marquee.tsx` L37-53）。
- ARIA：副本 `aria-hidden="true"` + `inert`，读屏与键盘只应看到第一份；根没有额外 `role`，巨字示例由使用方加 `aria-hidden="true"`；会动的内容由使用方提供暂停按钮（故事 L18、L41-49）。
- 排版/图标：组件本身不设置字体、字号、颜色、行高或图标，全部由使用方内容决定。故事给巨字套 `font-display text-5xl font-bold tracking-ghost uppercase text-surface-muted`；通知栏用 `text-sm`、标签 `font-tech text-xs`；没有图标。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 演示巨字没有锁定行高，实际继承了 1.5 | 故事 L19 用 `text-5xl`；`theme.css` L333-334 定义 `--text-5xl: 4.5rem` 且 `--text-5xl--line-height: 1` | `Marquee.demo.vue` L69-77 的 `.huge` 只设 `font-size: var(--ef-text-5xl)`，没有 `line-height`；`_reset.scss` L15-16 给 `html` 设了 `line-height: 1.5` | 72px 巨字的行盒从参考的 72px 变成 108px，跑马灯上下各多出约 18px 空白，巨字跑马灯这一条的高度比参考高 50% | 轻微 |
| 2 | 演示巨字字重 800，参考是 700 | 故事 L19 `font-bold`（Tailwind 默认 700；参考主题没有覆盖字重） | `Marquee.demo.vue` L72 `font-weight: 800` | 巨字笔画更重、更黑，与参考的 Display 标题重量不一致；在 72px 下可直接看出 | 轻微 |
| 3 | 演示巨字字距 −0.02em，参考是 −0.04em | 故事 L19 `tracking-ghost`；`theme.css` L341 `--tracking-ghost: -0.04em` | `Marquee.demo.vue` L73 `letter-spacing: -0.02em` | 每字多约 1.4px，整行更松；循环接缝处的视觉节奏也随之变化 | 轻微 |
| 4 | 通知示例容器更宽、按钮间距更大 | 故事 L29 外层 `max-w-md`（Tailwind 默认 28rem）且 `gap-3`（0.75rem）；L30 内层 `gap-3` | `Marquee.demo.vue` L68 `.stack` 为 `max-width: 30rem`、`gap: 1rem` | 通知栏宽 32px、按钮与通知栏间距多 4px；同一段文字开始溢出的时机与参考不同，演示观感略松 | 轻微 |
| 5 | 根元素自身获得焦点时不会暂停，只有焦点进入轨道才暂停 | `Marquee.tsx` L70 用 `group-focus-within/marquee:[animation-play-state:paused]`，判断的是根元素的 `:focus-within` | `Marquee.vue` L124 用 `.ef-marquee .ef-marquee__track.is-pausable:focus-within`，判断的是轨道自身的 `:focus-within` | 默认根不可聚焦时无差异；使用方若给跑马灯根加 `tabindex="0"`（让键盘用户聚焦即暂停的常见用法），焦点落在根上时当前不会暂停，参考会暂停 | 轻微 |
| 6 | 生成的 `MarqueeProps` 不含原生 `div` 属性 | `Marquee.tsx` L4：`MarqueeProps = ComponentProps<"div"> & {...}`，`aria-hidden`、`id`、`data-*`、`style`、事件都在类型内 | `Marquee.vue` L17-31 只声明 5 个业务 prop；`src/types/props.ts` L129 的 `MarqueeProps` 直接取 `$props`，不含原生属性；运行时靠单根节点透传仍生效 | 运行时传 `aria-hidden` 等仍会落到根 `div`；TypeScript/TSX 使用者和自动 API 文档看不到这层能力，参考故事 L18 正是给根传 `aria-hidden="true"` | 轻微 |
| 7 | 测试没有验证副本已从可访问树移除 | `Marquee.test.tsx` L20-33 断言 `getAllByRole("link")` 只有 1 个，直接覆盖 `aria-hidden` 的实际效果 | `Marquee.test.ts` L24-34 只断言副本的 `aria-hidden` / `inert` 属性，并断言页面里有 2 个 `<a>`；没有角色查询 | 无直接可见影响；回归保护弱于参考，若以后误删 `aria-hidden` 或改坏副本，测试仍可能通过 | 轻微 |

##### 需浏览器确认
- 循环接缝：两份内容各带 `gap` 时轨道宽为 `2 × (内容 + gap)`，`translateX(-50%)` 理论上是 `内容 + gap`，应无缝；但 4rem 间隔、72px 字体和子像素宽度下的实际接缝需要截图确认。
- 演示巨字三处排版差异（行高、字重、字距）的实际视觉幅度：数值已确定，但需要与参考故事并排截图判断观感差异是否明显。
- `inert` 在旧版 Safari / Firefox 与真实读屏中的行为：两份内容都设置了 `aria-hidden`，可访问树应只保留一份；键盘 Tab 是否还能进入副本需实测。
- `prefers-reduced-motion: reduce` 下，副本 `display: none` 后动画停在起点、放不下的内容被裁切的实际效果。
- 原生 `<ef-marquee>` 的布尔属性解析：`paused`、`overflow-only` 依赖 Vue 自定义元素对 props 类型的推断与 kebab-case 映射，静态看应该成立，但未在原生页面实测。
- 演示站通知示例在 30rem 容器下的溢出时机，以及悬停暂停与按钮 `aria-pressed` 的实际交互手感。

##### 复核
- 已检查的变体/状态：默认滚动；`duration=24/32`；`gap=4rem`；`paused`；`pauseOnHover=false`；`overflowOnly` 放得下（只渲染一份、无 `data-moving`）与放不下（两份、`data-moving`）；巨字 `aria-hidden`；通知栏暂停按钮；减少动态效果；浅色/暗色令牌。
- 已逐项对齐且未发现差距的规格：根/轨道/两份内容的结构与 flex 布局（参考 L61-81；当前 L71-102、L106-133）；`margin-right` 间隔（参考 L55；当前 L47-49）；副本仅在 `moving` 时渲染（参考 L82；当前 L93-100）；副本 `aria-hidden` + `inert`（参考 L85-86；当前 L94-95）；`paused` 与 `pauseOnHover` 的暂停类（参考 L67-71；当前 L78-84、L122-127）；`prefers-reduced-motion` 的 `animation: none` 与副本隐藏（参考 L67、L87；当前 L136-139）；关键帧 80%–100% 停顿（参考 `theme.css` L483-491；当前 `_tokens.scss` L368-371）；20s 默认时长与 `duration` 覆盖（参考 L73；当前 L85、L119）；`overflowOnly` 的 `<=` 判断、初始 `fits=true`、`ResizeObserver` 同时观察根与第一份内容（参考 L37-53；当前 L41-67）；`data-moving` 空字符串（参考 L61；当前 L73）。
- 排版说明：参考故事的 `font-display` 工具类还带 `font-variation-settings: "wdth" 125`（`theme.css` L303-304），当前演示没有写；但当前与参考使用同一条 Google Fonts 请求（参考 `apps/docs/.storybook/preview-head.html` L6；当前 `scripts/build-css.mjs` L38 / `fonts.css` L11），返回的 Archivo 已带 `font-stretch: expanded`（等价 125%），静态判断没有可见差异；只有改用未固定的本地可变字体时才会显现。
- 结构差异说明：当前根多了一个未使用的 `is-moving` 类（L74），不影响样式或行为；参考根上的 `group/marquee` 是 Tailwind 分组类，当前用后代选择器实现同样的悬停/焦点暂停，未计为差距。
- 测试复核：当前 `Marquee.test.ts` 覆盖两份渲染、`duration`/`gap`、`paused`、`pauseOnHover`、`overflowOnly` 两种结果；测试文件未执行，按静态阅读判断与实现一致。
- 未覆盖：真实浏览器截图与像素测量；移动端触摸的粘滞 hover；RTL（两者都用物理 `translateX` 与 `margin-right`，预期一致）；forced-colors；打印；SSR 水合；原生自定义元素的实际渲染。


</details>

<a id="audit-feedback-progress"></a>

### feedback / Progress

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 2 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/feedback/Progress.md`

<details>
<summary>展开 Progress 的完整审计</summary>

#### Progress

##### 结论
- 参考对应：`reference-endfield/packages/ui/src/components/progress/Progress.tsx`（`index.ts` 同目录）、`apps/docs/stories/Progress.stories.tsx`；该组件没有 browser-check。
- 总体差距：轻微
- 一句话：尺寸、间距、分段、填充、数值排版、进出场动效和 ARIA 已逐项对齐；差异只剩两项轻微项：`formatValue` 的返回类型被收窄，以及“不确定 → 确定”时首次充填是硬切而不是从 40% 过渡。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | `formatValue` 不能返回富内容，也没有等价的 `value` 插槽 | `Progress.tsx:18` 类型为 `(value, max) => ReactNode`；`Progress.stories.tsx:80` 直接返回字符串 | `Progress.vue:36` 类型为 `=> string`；`Progress.vue:64` 直接把返回值作为文本渲染 | 自定义数值只能是一段纯文本；想给单位、分数或图标单独上色/加粗时无法实现。纯文本自定义值的行为与参考一致 | 轻微 |
| 2 | “不确定 → 确定”首次出现数值时，填充从不确定态的 40% 直接跳到目标宽度，没有 300ms 过渡 | `Progress.tsx:78-99` 两个分支都返回同一位置的 `<span>`，确定分支带 `transition-[width]`（93 行）；React 会复用该 DOM 节点，宽度从 `w-2/5` 的 40% 过渡到目标值 | `Progress.vue:96-107` 的不确定/确定分支由 `v-else-if` 生成（Vue 编译后带不同 key，切换时重建节点），新节点直接以目标宽度插入 | 加载完成、从不确定切到确定时，参考是 300ms 平滑过渡，当前是一次跳变；确定值之间的更新仍是 300ms 过渡，不受影响 | 轻微 |

除上表外，未发现排版、尺寸、状态、切换、动效或 ARIA 的功能性差距。逐项核对如下：

| 核对项 | 参考值/实现 | 当前值/实现 | 结果 |
|---|---|---|---|
| 轨道高度 | `h-1` / `h-2` → 0.25rem / 0.5rem（`Progress.tsx:23-26`） | 0.25rem / 0.5rem（`Progress.vue:132-133`） | 一致 |
| 外层排列与间距 | `flex items-center gap-3`（`Progress.tsx:111`） → 0.75rem | `display:flex; align-items:center; gap:0.75rem`（`Progress.vue:118-123`） | 一致 |
| 分段缝隙 | `gap-1`（`Progress.tsx:68`） → 0.25rem | 0.25rem（`Progress.vue:141`） | 一致 |
| 轨道底色 / 填充色 | `bg-line` / `bg-action`（`Progress.tsx:32,38-39`） | `var(--ef-line)` / `var(--ef-action)`（`Progress.vue:129,145,153`） | 一致，且两端令牌值相同（`#d9d9d9` / `#fffa00`） |
| 分段轨道 | 分段时不加 `trackClass`（`Progress.tsx:127`） | `--segmented` 时背景透明（`Progress.vue:136`） | 一致 |
| 分段完成态 | `data-done=""` + `fillClass`（`Progress.tsx:70-74`） | `data-done=""` + `.is-done`（`Progress.vue:89-91,145`） | 一致 |
| 确定填充定位与宽度 | `absolute inset-y-0 left-0` + `width: ratio*100%`（`Progress.tsx:91-98`） | `position:absolute; inset-block:0; left:0` + 同宽度（`Progress.vue:149-155,106`） | 一致 |
| 宽度过渡 | `duration-(--duration-base)` = 300ms、`ease-standard` = ease（`Progress.tsx:93`；`theme.css:361,367`） | `var(--ef-duration-base)` = 300ms、`var(--ef-ease-standard)` = ease（`Progress.vue:154`；`_tokens.scss:309,314`） | 一致 |
| 不确定进度色块 | `w-2/5` = 40%，`animate-indeterminate`（`Progress.tsx:82`） | 40%，`ef-indeterminate`（`Progress.vue:158-159`） | 一致 |
| 不确定动画 | `1.2s linear infinite alternate`，`translateX(0)→150%`（`theme.css:408,533-541`） | 同参数，同一关键帧（`_tokens.scss:396-399`） | 一致 |
| 入场充填 | `origin-left animate-fill`，`600ms ease-out both`（`Progress.tsx:94`；`theme.css:398`） | `transform-origin:left`，`600ms ease-out both`（`Progress.vue:163-166`；`_tokens.scss:311,316,351-354`） | 一致 |
| 数值排版 | `min-w-[4ch] shrink-0 text-right font-tech text-sm leading-none font-bold tabular-nums`（`Progress.tsx:134`） | `min-width:4ch; flex-shrink:0; text-align:right; font-tech; 0.875rem; line-height:1; 700; tabular`（`Progress.vue:168-177`） | 一致 |
| 数值文案 | 百分比取整 / 分段 `current / total` / `formatValue` 优先（`Progress.tsx:102-107`） | 同优先级与格式（`Progress.vue:62-67`） | 一致 |
| 0 值 | 不渲染填充，轨道为空（`Progress.test.tsx:33-34`） | `v-else-if="ratio > 0"`，同样为空（`Progress.vue:103`；`Progress.test.ts:40-41`） | 一致 |
| ARIA | `role`、`aria-valuemin=0`、`aria-valuemax=total`、确定时 `aria-valuenow=current`、分段时 `aria-valuetext`（`Progress.tsx:115-122`） | 同四项，条件相同（`Progress.vue:77-82`） | 一致 |
| 属性转发 | `className/style` 留外层，其余 props 进轨道（`Progress.tsx:109-129`） | `class/style` 留外层，其余 attrs 进轨道（`Progress.vue:45-49,71-83`） | 一致 |
| 外层标记 | 根节点带 `data-size`（`Progress.tsx:113`） | 根节点带 `:data-size`（`Progress.vue:74`） | 一致 |
| 高对比模式 | 轨道空心 1px、填充 `Highlight`、分段各自空心/实心（`Progress.tsx:32-39`） | 同样的 1px outline、`Highlight` 与分段规则（`Progress.vue:191-208`） | 静态一致 |

##### 需浏览器确认
- “不确定 → 确定”时参考的首次充填是否真的从 40% 平滑过渡到目标宽度：静态看 React 复用同一个 `span` 且确定分支带 `transition-[width]`，应产生 300ms 过渡；当前 Vue 分支重建则为硬切。需录屏确认参考的实际首帧，以及 40% 起点是否可见。
- 不确定进度在 `prefers-reduced-motion: reduce` 下的停位：参考靠全局 `animation-duration:.01ms !important` 加 `motion-reduce:translate-x-3/4`（`theme.css:705-716`；`Progress.tsx:84`），当前显式 `animation:none` 加 `translate:75% 0`（`Progress.vue:180-185`）。静态推导两者最终都停在 30% 轨道偏移（色块视觉居中），但需实测确认没有首帧跳动。
- 强制色模式下轨道 1px `CanvasText` 空心与 `Highlight` 实心填充的实际边界，尤其是 100% 时右端是否出现缺线或双线（参考与当前规则等价，但属于浏览器强制色映射，静态无法确认）。
- 数值列在 `Space Grotesk` 未加载、回退到 `HarmonyOS Sans SC` / `sans-serif` 时，`4ch` 的列宽是否仍能容纳 `100%` 而不挤压轨道；两端使用同一字体令牌，风险较低。

##### 复核
- 已检查的变体/状态：`sm` / `md` 两档；值 0、8、50、92、100；`max=128` 自定义上限；`segments=6/value=3`、`segments=12/value=9`；两档尺寸的不确定进度；不确定 ↔ 确定的动态切换；`showValue`、`formatValue`、`animate` 重播；`class`/`style` 转发；分段 `data-done` 标记；0 值空轨道；ARIA 五属性；`forced-colors` 与 `prefers-reduced-motion` 降级；演示页对应全部故事变体（`Progress.demo.vue`）。
- 未覆盖：真实浏览器截图/像素对比、字体加载时序、强制色模拟的实际渲染、状态切换的录屏；`ProgressRing` 不在本条目范围（参考源码虽在同一目录，清单另有条目）。


</details>

<a id="audit-feedback-progressring"></a>

### feedback / ProgressRing

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/feedback/ProgressRing.md`

<details>
<summary>展开 ProgressRing 的完整审计</summary>

#### ProgressRing

##### 结论
- 参考对应：`packages/ui/src/components/progress/ProgressRing.tsx`（React 实现）；故事 `apps/docs/stories/Progress.stories.tsx` L86-118，另有 `Spinner.stories.tsx` L55-62 的 16px 行内用法；清单 `checks` 为空，但 `apps/docs/browser-checks/forced-colors.check.ts` L1097-1159 有进度环专项检查。
- 总体差距：轻微
- 一句话：轨道/弧、12 点顺时针、线宽 9%（最低 2px）、中心字号 30%、不确定进度旋转、减少动态效果虚线、强制颜色双色与 ARIA 都是逐项对齐的；实际差异只在 Props 类型面、`className` 覆盖能力、回归测试和 16px 演示覆盖。

##### 参考能力
- 变体：确定进度（轨道 + 按比例弧）、不确定进度（四分之一弧旋转）；中心可显示不带 `%` 的百分比、任意图标/头像，或什么都不放。
- 尺寸：`size` 为直径像素，默认 48；故事覆盖 24 / 32 / 48 / 56 / 72 / 96，`Spinner.stories.tsx` 另用 16。`thickness` 可覆盖，缺省为直径的 9%，最低 2px。
- 图形：轨道 `line` 细圆环，填充弧 `action`；弧从 12 点方向顺时针增长；`stroke-linecap` 未设置（默认 butt），轨道与弧都不描边。中心数字用 `font-tech`、700、`leading-none`、`tabular-nums`，字号 `Math.round(size * 0.3)`。
- 状态/动效：确定值变化时 `stroke-dashoffset` 过渡 300ms `ease`；不确定进度 1s 线性无限旋转；`prefers-reduced-motion: reduce` 时隐藏旋转弧、改为 `1 × stroke` 实线 + `2 × stroke` 间隙的一圈虚线，避免静止弧被读成 25%。
- 布局：根 `relative inline-flex shrink-0 items-center justify-center text-ink`，宽高写死为 `size`；SVG 绝对铺满并整体逆时针转 90°；中心内容 `relative flex items-center justify-center`。
- 键盘/交互：组件本身不可交互，没有 tabindex、hover/active/focus、点击或拖拽行为；只透传原生 div 属性。
- ARIA：根 `role="progressbar"`，`aria-valuemin=0`、`aria-valuemax=max`、确定时 `aria-valuenow=current`、不确定时省略 `aria-valuenow`；SVG `aria-hidden="true"`；名称由调用方 `aria-label` 提供。
- 高对比模式：轨道 `CanvasText` 且收成 1px，弧 `Highlight` 保持原线宽；浏览器检查在 48px 环上断言 `["1px", "4px"]`，并采样 25% / 100% 的右上、左下方位。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 公开 Props 类型不包含原生 div 属性 | `ProgressRing.tsx` L4：`Omit<ComponentProps<"div">, "children"> & {...}`，`aria-label`、`class`、`style`、`id`、`data-*`、事件都在类型内 | `ProgressRing.vue` L18-32 只声明 `value` / `max` / `size` / `thickness` / `showValue`；`src/types/props.ts` L140 用 `$props` 生成类型，`dist/components/feedback/ProgressRing.d.ts` L1-12 也只有这五个字段 | Vue 模板运行时仍可透传 `aria-label` 等属性，测试 L9-18 已验证；但 TS 消费者拿 `ProgressRingProps` 包组件或写 TSX 时看不到 `aria-label` / `class` / `style`，类型层比参考窄 | 轻微 |
| 2 | 调用方 `class` 不能像参考那样覆盖内部样式 | `ProgressRing.tsx` L118-121 用 `cn(...)` 合并 `className`；`lib/cn.ts` L8-36 是 `clsx + tailwind-merge`，README L915 明确说 `className` 用于覆盖内置类（如把 `text-ink` 换成 `text-danger`） | `ProgressRing.vue` L125、L128-135 为 scoped 样式，编译后是 `.ef-progress-ring[data-v-…]{color:var(--ef-ink)}`（`dist/styles.css` L1），选择器为类 + 属性（0,2,0）；调用方单个工具类（0,1,0）无法覆盖 | 参考里 `class="text-danger"` 能把环和中心数字改成危险色；当前同样写法会被组件内部颜色压住，只能用内联 `style`、更高特异性选择器或改令牌。默认用法不受影响 | 轻微 |
| 3 | 高对比模式缺少当前侧回归测试 | `ProgressRing.test.tsx` L75-95 断言轨道 `forced-colors:stroke-[CanvasText]` + `stroke-1`、弧 `forced-colors:stroke-[Highlight]` 且不加粗；`forced-colors.check.ts` L1097-1159 还在 48px 环上实测颜色、1px/4px 线宽和 25%/100% 弧段 | `ProgressRing.vue` L183-190 已实现同样的 CSS；但 `ProgressRing.test.ts` L8-88 没有任何 forced-colors 断言，当前也没有进度环的 browser-check | 当前行为按静态 CSS 与参考一致；缺口是回归保护，日后改类名或 SVG 结构时高对比模式可能悄悄失效 | 轻微 |
| 4 | 演示没有覆盖 16px 行内加载用法 | `Spinner.stories.tsx` L55-62：`<ProgressRing size={16} aria-label="加载中" />` 放在一行文字前，注释说明这是行内加载的推荐用法 | `ProgressRing.demo.vue` L8-51 覆盖 24 / 32 / 56 / 72 / 96 与自定义 2px / 8px 线宽，最小只到 24；`Spinner.demo.vue` 也没有引用 ProgressRing | 演示站看不到 16px 时“默认线宽最低 2px”对环的视觉占比，也无法核对行内与文字混排的基线；组件本身支持该尺寸 | 轻微 |

##### 需浏览器确认
- 12 点起点与顺时针方向：参考用 SVG 整体 `-rotate-90`，当前用 `rotate: -90deg`（`ProgressRing.vue` L140），静态等价；需在浏览器里按参考检查的右上 45° / 左下 45° 采样点确认 25% 与 100% 的弧段没有偏移。
- 高对比模式：当前 CSS 声明与参考一致，但需在真实 forced-colors 下核对轨道 `CanvasText` 1px、弧 `Highlight` 4px（48px 默认环）以及 0% 时只有轨道。
- 减少动态效果：当前用媒体查询隐藏 `.ef-progress-ring__arc--spin`、显示 `.ef-progress-ring__arc--dashed`（L173-176），需确认虚线间隔在 16 / 24 / 48px 下不会被看成“进度 25%”。
- 数字光学居中：`font-size = round(size * 0.3)`、`line-height: 1`、`tabular-nums` 与参考一致，但 24 / 48 / 96px 下的实际字形中心需截图确认，尤其是 Space Grotesk 未加载时的回退字体。
- 空中心 `<span>` 的影响：参考在没有 children 且未开 `showValue` 时不渲染中心节点；当前 L111-121 始终渲染一个零尺寸 `.ef-progress-ring__center`。默认布局看不到差异，但行内与文字混排时的基线、以及调用方 `> span` 选择器需实测。
- `class` 覆盖：静态选择器特异性已能解释当前内部颜色胜出；仍建议用参考的 `class="text-danger"` 场景在浏览器确认实际效果和可接受的替代写法。

##### 复核
- 已检查的变体/状态：确定值 0 / 25 / 64 / 100；自定义 `max`（1/3、归档记录数）；`size` 16 / 24 / 32 / 48 / 56 / 72 / 96；`thickness` 缺省、2、8；`showValue`；默认插槽头像/图标；`showValue` + 插槽时插槽优先；不确定进度（默认与 24px）；值夹在 0 与 max；0 时只有轨道；100 时整圈；确定值切换的 `stroke-dashoffset` 过渡；减少动态效果；强制颜色；浅色/暗色/反色令牌。
- 已逐项对齐且未发现差距的规格：`stroke = round(size * 0.09)` 且最低 2、`radius = (size - stroke) / 2`、`circumference = 2πr`、`dasharray = C`、`dashoffset = C × (1 - ratio)`（参考 L43-45、L51-57、L79-90；当前 L34-37、L65-72、L98-108）；轨道 `line`、弧 `action`（参考 L24-26；当前 L143-148）；根 `inline-flex shrink-0 relative` 与写死宽高（参考 L111-123；当前 L48-55、L128-141）；SVG 绝对铺满、`aria-hidden`、逆时针 90°（参考 L124-134；当前 L57-64、L137-141）；中心数字 `font-tech` / 700 / 1 行高 / tabular / 30% 字号（参考 L100-108；当前 L44、L111-119、L165-171）；不确定进度四分之一弧 1s 线性旋转（参考 L60-77；当前 L75-95、L150-153）；减少动态效果虚线（参考 L71-76；当前 L85-94、L173-176）；强制颜色 CanvasText 1px / Highlight（参考 L19-26；当前 L183-190）；`role="progressbar"` 与三个 aria 值（参考 L111-117；当前 L47-55）；`aria-label` 由调用方透传（测试 L9-18 通过）。
- 结构差异说明：当前始终渲染空的 `.ef-progress-ring__center`，参考只在有内容/数值时渲染；当前 SVG 多 `focusable="false"`（改善，不是缺口）；当前用默认插槽替代参考的 `children`，行为等价（插槽有内容时隐藏数值）；当前通过 Vue 的 `$attrs` 透传原生属性，运行时等价但类型面不足（差距 1）；当前演示多出“自定义线宽”一节（超出参考故事，不是缺口）。
- 测试复核：`npx vitest run src/components/feedback/ProgressRing.test.ts` 通过 8/8；参考 `ProgressRing.test.tsx` 共 9 条，当前缺少高对比模式一条（差距 3）。
- 未覆盖：真实浏览器截图与像素测量；forced-colors 实机；`prefers-reduced-motion` 实机；RTL（环本身旋转对称，预期无差异）；原生 Web Components 入口下 host 属性/插槽的表现；包安装后的类型消费场景（仅静态检查了生成声明）。


</details>

<a id="audit-feedback-recindicator"></a>

### feedback / RecIndicator

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 1 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/feedback/RecIndicator.md`

<details>
<summary>展开 RecIndicator 的完整审计</summary>

#### RecIndicator

##### 结论
- 参考对应：`packages/ui/src/components/rec-indicator/RecIndicator.tsx`（1:1 对应）；故事 `apps/docs/stories/RecIndicator.stories.tsx`；`apps/docs/browser-checks/` 下没有 RecIndicator 检查项。
- 总体差距：轻微
- 一句话：结构、8px 红点、12px 技术字、`[ ]` 弱化、1s `step-end` 硬切、`blink` 开关与 3 个 `aria-hidden` 全部对齐；唯一实差是参考 `font-tech` 自带的 `font-feature-settings: "tnum" 1` 在当前组件里缺失。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 技术字体没有等宽数字特性（tnum） | `RecIndicator.tsx:26` 根节点使用 `font-tech`；`theme.css:306-307` 定义 `--font-tech--font-feature-settings: "tnum" 1`，Tailwind v4 的 `font-tech` 会把该值输出为 `font-feature-settings` | `RecIndicator.vue:42` 只写 `font-family: var(--ef-font-tech)`；`_tokens.scss:279` 只有字体栈；`_mixins.scss:163-167` 虽有 `@include tabular`，但本组件未使用 | 默认 `REC` / `LIVE` 全是字母，不可见；当使用方传入含数字的 label（如 `CAM 02`、`REC 01`）时数字不等宽，字宽和视觉居中会随内容轻微变化 | 轻微 |

##### 非缺口差异（记录，不计入差距）
- **高对比模式**：当前 `RecIndicator.vue:67-70` 额外把红点设为 `CanvasText`、方括号设为 `GrayText`；参考 `RecIndicator.tsx` 没有 forced-colors 分支。当前属于可访问性增强，不是缺失。
- **label API**：参考接受 `ReactNode`，当前 prop 为 `string`，但默认插槽可放任意内容（`RecIndicator.vue:32`，测试 `RecIndicator.test.ts:33-36`），Vue 用法下能力等价；只有直接给 `label` 传非字符串时才有类型差异。
- **HTML 属性透传**：参考通过 `...props` 接收 `span` 属性；当前依赖 Vue 默认 attrs 落到唯一根节点，`class` / `style` / `data-*` / 事件监听等价。
- **演示与测试**：参考 story 的 Playground / Labels / OnMedia 与当前 demo 的三个状态、深色画面角位对应；当前 demo 额外加了一个 `CAM 02` 装饰字，不影响组件；当前测试比参考多一条插槽用例。

##### 逐项核对（通过项）
| 维度 | 参考 | 当前 | 结论 |
|------|------|------|------|
| 结构 / 图标 | `span` 根节点；CSS 红点 + `[` + label + `]`，红点是圆形而非 SVG 图标（`RecIndicator.tsx:22-45`） | 同样的 `span` 根节点和四个子节点；红点纯 CSS（`RecIndicator.vue:25-34`） | 一致 |
| 排版 | `font-tech`、12px、`font-medium`、`leading-none`、`uppercase`、`whitespace-nowrap`（`RecIndicator.tsx:26`） | `font-family: var(--ef-font-tech)`、`font-size: var(--ef-text-xs)` = 0.75rem、`font-weight: 500`、`line-height: 1`、`text-transform: uppercase`、`white-space: nowrap`（`RecIndicator.vue:38-49`） | 一致，除上表 tnum |
| 尺寸 / 间距 | 红点 `size-2` = 8px；`mr-0.5` = 2px；根 `gap-1` = 4px（`RecIndicator.tsx:26,34`） | 红点 0.5rem；`margin-right: 0.125rem`；`gap: 0.25rem`（`RecIndicator.vue:38-57`） | 一致 |
| 圆角 / 收缩 | `rounded-full`、`shrink-0`（`RecIndicator.tsx:34`） | `border-radius: 9999px`、`flex-shrink: 0`（`RecIndicator.vue:55-56`） | 视觉一致 |
| 颜色 | 红点 `bg-alert` = `#f62a2a`，两个主题相同；字 `text-ink`；括号 `text-ink-tertiary` = `#8a8a8a`（`theme.css:278`、`RecIndicator.tsx:34,38,42`） | 红点 `var(--ef-alert)` = `#f62a2a`；根 `var(--ef-ink)`；括号 `var(--ef-ink-tertiary)` = `#8a8a8a`（`_tokens.scss:258,32,34`、`RecIndicator.vue:48,57,65`） | 一致 |
| 动效 | `animate-blink` = `ef-blink 1s step-end infinite`；关键帧 `50% { opacity: 0 }`（`theme.css:404,499-503`） | `animation: ef-blink 1s step-end infinite`；同一条关键帧（`RecIndicator.vue:61-63`、`_tokens.scss:377-379`） | 一致 |
| 切换 | `blink` 默认 `true`，`false` 时去掉动画类（`RecIndicator.tsx:18,35`；测试 `RecIndicator.test.tsx:20-30`） | `blink` 默认 `true`，`false` 时去掉 `is-blinking`（`RecIndicator.vue:20,29,61`；测试 `RecIndicator.test.ts:20-26`） | 一致 |
| 交互 | 非交互状态指示，无 hover / focus / 点击行为，无 `tabindex` | 同样无交互、无 focus 样式、无 `tabindex` | 一致 |
| ARIA | 红点与两个方括号均 `aria-hidden="true"`，label 可读（`RecIndicator.tsx:32,38,42`；测试 `RecIndicator.test.tsx:12-18`） | 同样三个 `aria-hidden="true"`，`.ef-rec-indicator__label` 不带 aria-hidden（`RecIndicator.vue:28-33`；测试 `RecIndicator.test.ts:15-18`） | 一致 |
| 深色画面 | story 用 `data-theme="dark"` 包住深色占位图，`RecIndicator` 绝对定位 `top-3 left-3`（`RecIndicator.stories.tsx:27-34`） | demo 用 `data-theme="dark"`，`top: 0.75rem; left: 0.75rem`（`RecIndicator.demo.vue:19-24,58`） | 一致 |
| 减少动态 | 全局 `prefers-reduced-motion: reduce` 把动画缩到 0.01ms、迭代 1 次（`theme.css:705-716`） | 同样的全局规则（`_tokens.scss:463-475`） | 一致，红点最终回到常亮 |
| 高对比 | 参考组件没有 forced-colors 规则 | 当前显式设置 `CanvasText` / `GrayText`（`RecIndicator.vue:67-70`） | 当前增强 |

##### 需浏览器确认
- Space Grotesk 实际加载后的 12px 字宽，以及红点与文字的光学垂直居中；CSS 的 flex 居中已静态一致，回退字体可能带来 1px 级偏移。
- 含数字 label 的 tnum 差异肉眼程度；默认 `REC` / `LIVE` 预计看不出。
- Windows 高对比 / forced-colors 下红点与方括号的最终绘制；当前有显式系统色，参考依赖浏览器强制色。
- 1s `step-end` 明灭在真实刷新率下的硬切相位与观感；代码静态一致。

##### 复核
- 已检查的变体/状态：默认、`label="LIVE"`、`blink=false`、默认插槽、`data-theme="dark"` 容器、inverse 主题令牌、减少动态、forced-colors、HTML 属性透传、class 合并；参考 story 的 Playground / Labels / OnMedia 与当前 demo 对照；参考 4 条测试与当前 5 条测试对照。
- 未覆盖：未启动 dev server、未截图、未加载真实字体、未用屏幕阅读器、未在 Windows 高对比实机验证、未验证原生 Web Component 入口。


</details>

<a id="audit-feedback-scrollhint"></a>

### feedback / ScrollHint

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/feedback/ScrollHint.md`

<details>
<summary>展开 ScrollHint 的完整审计</summary>

#### ScrollHint

##### 结论
- 参考对应：`reference-endfield/packages/ui/src/components/scroll-hint/ScrollHint.tsx`，故事 `reference-endfield/apps/docs/stories/ScrollHint.stories.tsx`；`apps/docs/browser-checks/` 下没有 ScrollHint 的 check。
- 总体差距：轻微。
- 一句话：结构、图标、尺寸、颜色、动效、滚动显隐和 ARIA 基本 1:1；可见偏差集中在标签排版（行高、等宽数字）和一处演示覆盖，没有交互或无障碍缺口。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 标签行高没有固定为 1，随上下文继承 | `theme.css:315-316`：`--text-micro: 0.625rem; --text-micro--line-height: 1;`；`ScrollHint.tsx:62` 使用 `text-micro`，因此标签行盒为 10px | `ScrollHint.vue:107-112` 只设 `font-size: var(--ef-text-micro)`，没有 `line-height`；`_reset.scss:16` 的 `html { line-height: 1.5 }` 会被继承，演示中标签行盒约 15px | 提示整体比参考高约 5px（约 58px → 63px）；标签与竖线之间的视觉间距多约 2.5px。提示按底部定位时，标签会上移，首屏底部节奏偏松 | 轻微 |
| 2 | 技术字体缺少 `tnum` 等宽数字特性 | `theme.css:306-307`：`--font-tech` 同时定义 `font-feature-settings: "tnum" 1`；`ScrollHint.tsx:62` 的 `font-tech` 会带上该特性 | `_tokens.scss:279` 的 `--ef-font-tech` 只有字体族，没有 `font-feature-settings`；`ScrollHint.vue:107-112` 也没有单独声明 | 默认 `SCROLL` 不受影响；label 含数字（如 `01 / 03`、`SCROLL 02`）时，数字宽度和字距与参考不一致，可能出现轻微左右抖动或宽度差 | 轻微（条件性） |
| 3 | 第三个演示场景没有使用“可滚动容器 + 零剩余空间”，与参考 story 的覆盖不等价 | `ScrollHint.stories.tsx:24-42` 始终用 `h-72 overflow-y-auto` 的 scroller 作为 target；`NothingToScroll` 只是去掉长正文（`:56-59`），容器仍可滚动但没有剩余空间 | `ScrollHint.demo.vue:42-47` 把 `.frame--short` 本身作为 target，`:67` 只固定 `height: 18rem`，没有 `overflow-y: auto` | 演示结果同样是“不出现”，用户看到的最终状态一致；但示例没有覆盖参考中的真实分支（容器可滚动、`scrollHeight === clientHeight`），回归时可能漏掉这类场景 | 轻微（演示/回归覆盖） |
| 4 | 测试没有锁定“不挡点击” | `ScrollHint.test.tsx:21-27` 明确断言 `aria-hidden="true"`、`pointer-events-none` 和默认 `SCROLL` 文案 | `ScrollHint.test.ts:20-26` 断言了 `aria-hidden`、根类和文案，但没有断言 `pointer-events: none`；样式本身在 `ScrollHint.vue:99` 已实现 | 运行时行为与参考一致，当前用户不受影响；若以后误删 `pointer-events: none`，测试不会报警 | 轻微（测试覆盖） |

##### 一致项（核对通过）

| 维度 | 参考 | 当前 | 结论 |
|------|------|------|------|
| 图标 | `icons/ChevronDown.tsx:5`：`M4 9l8 8 8-8`；`icons/createIcon.tsx:15-26`：24 格、`stroke-width=2`、`butt`、`miter`、`aria-hidden`、`focusable=false` | `icons/ChevronDown.ts:5` 同一路径；`icons/create-icon.ts:32-44` 同一组 SVG 属性 | 完全一致 |
| 尺寸/布局 | `ScrollHint.tsx:56-74`：`inline-flex flex-col items-center gap-2`；竖线 `h-10 w-px`（40px × 1px）；光点 `size-1.5`（6px）、`left: -2.5px`；箭头 `size={16}` | `ScrollHint.vue:94-105`：`inline-flex`、`column`、`center`、`gap: 0.5rem`；`:114-130` 竖线 `1px × 2.5rem`、光点 `0.375rem`、`left: -2.5px`；`:132-135` 箭头 16px | 一致（除标签行高造成的整体高度差） |
| 颜色 | `theme.css:36,43,49` 亮色 `ink-secondary #626262`、`line-strong #b3b3b3`、`accent-ink #6b5d00`；`:118,124,129` 暗色对应 `#b3b3b3`、`#626262`、`#fffa00` | `_tokens.scss:33,40,46` 与 `:116,122,127` 的值完全相同；`ScrollHint.vue:100,118,128,133` 使用同名令牌 | 完全一致 |
| 动效 | `theme.css:399`：`ef-scroll-hint 1.4s ease-in-out infinite`；`theme.css:454-470`：0% `translateY(0)/opacity 0`、60% `opacity 1`、80% `translateY(1.5rem)/opacity 0`、100% `translateY(0)/opacity 0`；根淡入淡出 `duration-base 300ms` + `ease-standard`（`theme.css:361,367`） | `_tokens.scss:356-361` 的 `ef-scroll-hint` 关键帧逐帧相同；`ScrollHint.vue:129,134` 的 `1.4s ease-in-out infinite` 相同；`:102` 的 `opacity 300ms ease` 相同 | 完全一致 |
| 切换 | `ScrollHint.tsx:34-48,65-75`：`variant` 为 `line` 时渲染竖线+光点，`chevron` 时渲染箭头；`label` 默认 `SCROLL` | `ScrollHint.vue:20-32` 默认值与类型相同；`:83-89` 用 `v-if/v-else` 切换两种画法；测试 `ScrollHint.test.ts:75-85` 覆盖切换 | 一致 |
| 交互/显隐 | `useScrollPosition.ts:24-54`：监听目标或 window 的 `scroll`、window 的 `resize`、`ResizeObserver`；`ScrollHint.tsx:43-48`：`room > threshold && scrolled <= threshold`，默认阈值 8；target 未挂载时保持初始 `false` | `ScrollHint.vue:36-74`：同样的 `scroll`/`resize`/`ResizeObserver` 监听与清理；`:47` 同一条件；`:31` 默认阈值 8；`:39-42` target 为空时隐藏 | 一致 |
| ARIA | `ScrollHint.tsx:51-53`：根 `aria-hidden="true"`；`:56` `pointer-events-none`；图标默认 `aria-hidden` | `ScrollHint.vue:79` 根 `aria-hidden="true"`；`:99` `pointer-events: none`；`chevron` 继承 `create-icon.ts:42-43` 的 `aria-hidden/focusable=false` | 一致 |
| API 等价性 | `label?: ReactNode`、`target?: RefObject<HTMLElement \| null>`、`variant`、`threshold`，根节点可透传 div 属性 | `label?: string` + `label` 插槽、`target?: HTMLElement \| null`、同 `variant`/`threshold`，Vue 单根节点自动透传 attrs/class/style | 用法写法不同，能力等价；不构成视觉差距 |

##### 与参考的有意差异（非缺陷）
- `ScrollHint.vue:137-144` 增加了 `forced-colors` 规则：根文字 `GrayText`，光点/箭头 `CanvasText`。参考 `ScrollHint.tsx:50-76` 没有对应规则，依赖浏览器默认强制色映射。当前做法在高对比模式下让光点/箭头更可见，但标签会比参考默认的 `CanvasText` 暗一档；如果目标是逐像素复刻参考，需要确认是否保留。

##### 需浏览器确认
- 标签行高从约 15px 收到 10px 后，真实字体加载时的视觉间距是否与参考截图一致（静态 CSS 已能确定高度差，但字体度量会影响实际观感）。
- 含数字的 `label` 在缺少 `tnum` 时的宽度差是否肉眼可见。
- `forced-colors: active` 下标签 `GrayText` 与参考默认 `CanvasText` 的对比，需要在 Windows 高对比模式截图确认。
- 900px 以下窄屏、亮/暗/反色三种主题下，提示相对底部的位置与字距是否与参考 story 一致；本次未启动服务，未做截图。

##### 复核
- 已检查的变体/状态：`line`、`chevron`、默认 `SCROLL`、自定义 `label`、`label` 插槽、页面级 target、容器级 target、target 尚未挂载、无剩余滚动空间、滚动开始/回到顶部、`threshold` 变化、forced-colors、reduced-motion、SSR 初始隐藏态。
- 未覆盖：真实浏览器截图、Windows 高对比模式、触屏惯性滚动、目标 DOM 节点被替换后的重新绑定、参考 story 与当前 demo 的逐像素对比；参考仓库没有该组件的 browser-check 脚本。
- 参考测试中 `pointer-events-none` 的断言在当前测试里缺失，但 `ScrollHint.vue:99` 的样式实现是正确的，已在差距表第 4 条单独记录。


</details>

<a id="audit-feedback-skeleton"></a>

### feedback / Skeleton

- 总体：**中等**
- 差距：0 严重 / 1 中等 / 2 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/feedback/Skeleton.md`

<details>
<summary>展开 Skeleton 的完整审计</summary>

#### Skeleton

##### 结论
- 参考对应：`packages/ui/src/components/skeleton/Skeleton.tsx`，故事 `apps/docs/stories/Skeleton.stories.tsx`；清单 `checks` 为空，参考仓库里也没有 `skeleton.check.ts`。
- 总体差距：中等
- 一句话：三种形状、默认尺寸、文字行距/末行缩短、pulse 曲线、`surface-muted`、forced-colors 都与参考一致；真正的缺口是“尺寸/颜色由 class 给”的契约在 Vue scoped CSS 下失效，参考靠 `cn`/tailwind-merge 保证覆盖。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 使用方 `class` 无法覆盖默认尺寸与背景，文档承诺的“尺寸由 class 给”不成立 | `Skeleton.tsx:2` 引入 `cn`；`:21-22` 把 `bg-surface-muted` 放进 `fill`；`:66-69` 把 `className` 放在 `cn(...)` 最后，由 tailwind-merge 去掉冲突的 `h-16`/`size-10`；测试 `Skeleton.test.tsx:53-57` 明确要求 `className="h-40"` 能覆盖 `h-16` | `Skeleton.vue:58` 固定背景；`:62-65` 固定 `width:100%;height:4rem`；`:75-79` 固定 `2.5rem` 圆形；scoped 编译结果是 `.ef-skeleton--block[data-v-4295ebf1]`（`dist/styles.css`），权重 0,2,0，普通 `.h-32`/`.w-40`/`.bg-*` 只有 0,1,0，后加载也压不过；没有 `cn` 或等价合并。组件头注释 `Skeleton.vue:11` 仍写 `<Skeleton class="h-32" />`；demo `Skeleton.demo.vue:62`（`.block{height:8rem}`）和 `:64`（`.cover{height:auto}`）只是同为 0,2,0 且 demo 样式后注入才生效 | `<Skeleton class="h-32">` 仍是 4rem；`w-40` 仍是 100% 宽；`circle` 仍是 40px；`bg-*` 改不了底色。“与内容等大的占位”只能改用内联 `style` 或更高权重选择器，参考里普通 class 即可 | 中等 |
| 2 | `aria-hidden` 可被使用方透传属性覆盖，参考里是强制隐藏 | `Skeleton.tsx:40-43`、`:61-64` 先展开 `{...props}`，再写 `aria-hidden="true"`，后者覆盖前者；测试 `Skeleton.test.tsx:6-9` 只验证默认隐藏 | `Skeleton.vue:37-41` 在模板上写死 `aria-hidden="true"`；Vue 3 的 fallthrough attrs 会合并到单根 `<span>`，同名静态属性被使用方传入值覆盖 | 使用方传 `aria-hidden="false"` 时装饰色块会进入辅助技术树；参考始终隐藏。正常用法无影响，属边缘 API 差异 | 轻微 |
| 3 | 缺少参考里的两条关键回归测试：class 覆盖、forced-colors | `Skeleton.test.tsx:32-51` 验证 block/circle/每行文字的 GrayText 轮廓；`:53-57` 验证 `className` 覆盖默认高度 | `Skeleton.test.ts:8-43` 只测隐藏、默认 block、pulse、行数/末行、circle；没有 class 覆盖，也没有 forced-colors 用例 | 运行时 forced-colors 实现是有的，但第 1 条覆盖失效没有任何测试兜底，后续改样式容易再次破坏“尺寸由 class 给” | 轻微 |

##### 已核对一致
| 项 | 参考 | 当前 |
|---|---|---|
| 形状与默认尺寸 | `block` = `h-16 w-full`（4rem / 100%）、`circle` = `size-10 rounded-full`（2.5rem），`Skeleton.tsx:67` | `Skeleton.vue:62-65`、`:75-79`，数值与圆角一致 |
| 文字排版 | 外层 `flex flex-col gap-[0.6em]`，每行 `h-[0.9em]`，多行时末行 `w-3/5`，`Skeleton.tsx:44-52` | `Skeleton.vue:68-73` gap 0.6em；`:81-88` 行高 0.9em、末行 60% |
| 行数归一 | `Math.max(1, Math.floor(lines))`，`Skeleton.tsx:38` | `Skeleton.vue:32` 同式 |
| pulse 动效 | `--animate-pulse: ef-pulse 2s ease-in-out infinite`，`theme.css:410`；关键帧 1→0.6→1，`:554-562` | `_tokens.scss:406-409` 同曲线；`Skeleton.vue:91` 同 2s/ease-in-out，默认不动 |
| 颜色 | `surface-muted` 亮 `#e6e6e6`、暗 `#282828`，`theme.css:31`、`:114` | `_tokens.scss:28`、`:112` 完全一致 |
| 高对比模式 | 每个填充块一圈 1px `GrayText`、offset -1；text 的轮廓在行上不在外层，`Skeleton.tsx:21-22`、测试 `:44-50` | `Skeleton.vue:94-101` 选择器正是 block/circle/line，未包外层；1px solid GrayText、offset -1 |
| 减少动态效果 | 全局把动画压到 0.01ms/1 次，`theme.css:705-716` | `_tokens.scss:464-473` 同规则，pulse 会停在终态 |
| 变体切换 | `text` 条件渲染行，其他形状不渲染行，`Skeleton.tsx:37-58` | `Skeleton.vue:42-51` 同条件；切换后无残留行 |
| 默认 ARIA | 自身 `aria-hidden="true"`，加载状态交给外层 `aria-busy`，`Skeleton.tsx:26-27`、`:42` | `Skeleton.vue:16`、`:38` 同语义；demo `Skeleton.demo.vue:21` 用了 `aria-busy="true"` |
| 图标 / 交互 | 无图标、无内置交互，只做装饰块；参考允许透传 span 事件 | 无图标、无内置交互；Vue attrs/事件可透传到根 span |

##### 需浏览器确认
- Windows `forced-colors: active` 下三种形状的实际轮廓：block/circle/line 是否都有 1px `GrayText`，text 外层是否真的没有轮廓；静态 CSS 已对上，观感需截图。
- pulse 的 2s/1↔0.6 明度往返在亮色与暗色主题下的实际幅度与顺滑度；静态令牌与参考完全一致，但需要录屏/截图确认没有因层叠或合成器差异变弱。
- demo 的 `.block`（8rem）与 `.cover`（16:9 + `height:auto`）是否在开发站和构建站都真的压过 scoped 的 `.ef-skeleton--block`；二者同为 0,2,0，只靠样式注入顺序，属于需要实测的脆弱点。
- 打包后在纯消费者项目里用普通 `.h-32` / `.w-40` 覆盖 `<ef-skeleton>`，确认第 1 条差距的实际表现（预期失败）。
- 原生自定义元素 `<ef-skeleton pulse lines="4">` 的属性映射与尺寸表现；静态看 Vue 会按 Boolean/Number 转换，未见服务。

##### 复核
- 已检查的变体/状态：`block`、`text`、`circle`；`lines=1/2/4/6`；`pulse` 开/关；末行缩短；默认隐藏；variant 切换；forced-colors 规则；reduced-motion；亮/暗主题令牌；`dist/styles.css` 的 scoped 选择器；Web Components 自动注册（`src/web.ts:48-62`，Skeleton 在 `src/components/index.ts:86`）。
- 未覆盖：参考与当前都没有 Skeleton 的 browser-check；未启动 dev/build、未截图、未做真实 forced-colors 模拟；未在空项目里安装打包产物验证 class 覆盖与自定义元素；未做读屏实测；第 2 条的属性覆盖结论来自 Vue 3 fallthrough 合并规则，未跑运行时用例。


</details>

<a id="audit-feedback-spinner"></a>

### feedback / Spinner

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/feedback/Spinner.md`

<details>
<summary>展开 Spinner 的完整审计</summary>

#### Spinner

##### 结论

- 参考对应：`packages/ui/src/components/spinner/Spinner.tsx`、`apps/docs/stories/Spinner.stories.tsx`、`docs/design/components/feedback.md` 235–241；清单 `checks` 为空，额外核对了 `browser-checks/forced-colors.check.ts` 1300–1313 与 `motion.check.ts` 230–247 中与 Spinner 相关的用例。
- 总体差距：轻微
- 一句话：默认外观、ARIA、1s 线性旋转、减少动态效果下的 45° 菱形、高对比模式下的 `CanvasText` 都与参考一致；差在尺寸单位与可覆盖性，以及演示、测试覆盖。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 尺寸写死为 px，不随根字号缩放 | `Spinner.tsx:16-19` 用 `size-3` / `size-4`（Tailwind 4 对应 `0.75rem` / `1rem`）；设计文档 `feedback.md:237` 只写了 12px/16px | `Spinner.vue:47-48` 写死 `width: 12px; height: 12px` 与 `16px` | 默认根字号 16px 时两者相同；用户放大浏览器默认字号或根字号后，参考会跟着文字变大，当前仍是 12/16px，行内比例会偏小 | 轻微 |
| 2 | 自定义尺寸和背景色的公开路径缺失 | `Spinner.tsx:7` 明确“要别的尺寸用 `className` 给 `size-*`”；`Spinner.test.tsx:46-53` 验证 `className="size-2"` 覆盖尺寸；`Spinner.test.tsx:38-43` 用 `className="bg-action"` 直接换底色，因为参考的根元素就是旋转方块 | 当前根元素只是包装层，旋转与背景在 `Spinner.vue:51-56` 的 `.ef-spinner__box` 上，且背景固定为 `currentColor`；尺寸只有 `sm/md` 两个修饰类，scoped 选择器 `.ef-spinner--md[data-v]` 的优先级也高于使用方单个 class | 使用方无法照参考的 `className="size-2"` / `bg-action` 方式定制；要换尺寸或底色只能写内联样式或 `:deep(.ef-spinner__box)`，对库外使用方不直观 | 轻微 |
| 3 | 演示缺少行内文字、列表行尾和圆环替代示例 | `Spinner.stories.tsx:27-42` 演示 `label={null}` 跟在文字旁与颜色继承；`44-53` 演示放在 `ListRow` 行尾；`55-63` 演示圆环用 `ProgressRing` | `Spinner.demo.vue:10-16` 只有四个独立尺寸/文案样例，`17-21` 是 Button 加载态；没有行内文字、ListRow 行尾或 ProgressRing 的可视示例 | 演示站看不出最常见的“文字旁 12px 方块”和“列表行尾上传中”用法，“颜色继承文字”也只能从 Button 间接推断 | 轻微 |
| 4 | 测试没有覆盖动效、高对比、尺寸和自定义读屏文案 | `Spinner.test.tsx:5-53` 共 6 个用例：默认/自定义 `label`、方块 `aria-hidden` 与 `animate-spin`、`label={null}` 装饰态、`forced-colors:bg-[CanvasText]`、两档尺寸与 className 覆盖 | `Spinner.test.ts:5-16` 只验证默认 `role=status`/“加载中”和空 label 的装饰态 | 以后改坏旋转、减动效、高对比或尺寸时现有测试仍会通过，视觉回归不会被拦住 | 轻微 |
| 5 | `label` 的 API 语义与参考不同 | `Spinner.tsx:9-13` 的 `label` 是 `ReactNode`，默认“加载中”，传 `null` 表示纯装饰；`39-51` 只在 `label === null` 时返回装饰态 | `Spinner.vue:18-21` 的 `label` 是 `string`，用空串 `""` 表示装饰态；`28-34` 以真值判断分支 | 默认视觉和 ARIA 结果一致；但 Vue + TS 使用方不能照参考传 `null`，需要知道空串这个约定；传空串而非 `null` 时语义是“当前实现自定义”，不是参考行为 | 轻微 |

##### 需浏览器确认

- 减少动态效果下 45° 菱形的实际视觉大小与居中：静态样式与参考一致（`Spinner.vue:63-66` 对 `Spinner.tsx:23`），但没有截图确认高 DPI/缩放下的像素边缘。
- 高对比模式下方块是否始终可见：静态规则一致（`Spinner.vue:58-60` 对 `Spinner.tsx:26`），参考检查选择器 `[role=status] > span[aria-hidden]`（`forced-colors.check.ts:1304`）也与当前模板结构匹配，仍需在强制颜色模式实际渲染确认。
- 装饰态使用 `inline-flex`（`Spinner.vue:40-45`）而参考使用 `inline-block`（`Spinner.tsx:45`），在正文基线、不同行高下的垂直位置需要截图对比；两者都设置了 12/16px 与 `vertical-align: middle`，理论差异很小。
- 旋转周期和循环动画：静态均为 `ef-spin 1s linear infinite`（参考 `theme.css:402,493-497`；当前 `_tokens.scss:373-375`、`Spinner.vue:56`），实际帧率与 `label` 切换导致动画重启的观感需浏览器确认。

##### 复核

- 已检查的变体/状态：`sm`、`md`、默认读屏文案、自定义读屏文案、空 `label` 装饰态、`role=status` 与 `aria-hidden`、`forced-colors`、`prefers-reduced-motion`、颜色继承、Button 内嵌使用、ListRow 行尾用法（参考故事）、ProgressRing 替代用法（参考故事）。
- 未覆盖：真实浏览器截图、读屏软件实际播报、根字号放大后的版面、打包后在外部项目中的 class 覆盖行为。


</details>

<a id="audit-feedback-splashscreen"></a>

### feedback / SplashScreen

- 总体：**中等**
- 差距：0 严重 / 1 中等 / 1 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/feedback/SplashScreen.md`

<details>
<summary>展开 SplashScreen 的完整审计</summary>

#### SplashScreen

##### 结论
- 参考对应：清单里的 `packages/ui/src/game/splash-screen/EndfieldSplashScreen.tsx` 只是把官方素材塞进核心组件的插槽（`EndfieldSplashScreen.tsx:1-38`），排法、动效、ARIA 全在 `packages/ui/src/components/splash-screen/SplashScreen.tsx`；故事 `apps/docs/stories/SplashScreen.stories.tsx` 和浏览器检查 `apps/docs/browser-checks/splashscreen.check.ts` 用的也是核心组件。当前 `src/components/feedback/SplashScreen.vue` 对应核心；带官方素材的 game 预设对应 `src/components/game/EndfieldSplashScreen.vue`，是清单里的另一条，不在本报告范围。
- 总体差距：中等
- 一句话：1280×720 / 竖排的排法、三角标与方点图标、字号下限、0.5s 进度补间、2.4s 三段退场、焦点锁和 ARIA 都逐项对上了；唯一肉眼可见的偏差是当前给底图/标志/微标组/进度条加了一段参考没有的分段入场，另外退场的 1.5s / 2.6s 兜底计时器是写死的，不跟真实过渡时长走。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 多了一段参考没有的分段入场：底图淡入、标志/微标组向下 8px 淡入、进度条延迟 220ms 才出现 | `SplashScreen.tsx:208-232` 根节点只有 `transition`（进度变量和退场 opacity），没有 `animation`；`SplashScreen.tsx:238-329` 的子层没有进场动画类，全文只有不确定色块和退场 cover 两个动画；`SplashScreen.tsx:331-337` 只有铺满的 `animate-fill`；`docs/design/foundations/motion.md:300-308` 只列「充填 → 铺满 → 淡出」三段，没有入场 | `SplashScreen.vue:243,252,257,315` 给底图、标志、微标组、进度条加了 `ef-splash__enter`；`SplashScreen.vue:767-782` 是 500ms、`translate 0 var(--ef-motion-shift-lg)`（8px）、延迟 60/140/220ms；`:779` 底图单独 600ms 淡入；`:784-793` 的 `ef-splash-enter` / `ef-splash-fade` 在参考中不存在 | 首帧只看到近黑底，标志、微标、状态字依次淡入并往下移 8px，进度条到第 220ms 才可见；参考首帧就是最终排法。每次重新挂载（包括退场后再次打开）都会重播，和参考并排截图会明显不同 | 中等 |
| 2 | 退场用写死的 1.5s / 2.6s 兜底计时器，不是等实际的 opacity 过渡；`onReveal` / `onExited` 的时点可能与真实动画脱节 | 参考用 `hooks/usePresence.ts:33-56` 的 `afterMotion()` 读 `getAnimations()`，`:59-63` 注释明确「不另抄一份时长」，`SplashScreen.tsx:154-172` 用它；`motion.check.ts:1744-1747` 只要求卸载不早于 2350ms，时点由真实过渡决定 | `SplashScreen.vue:119-121` 写死 `setTimeout(reveal, 1500)` 和 `setTimeout(finishExit, 2600)`；`SplashScreen.test.ts:236-251` 也把这两个字面量当成契约。默认浏览器路径由 `transitionstart/transitionend` 在 1.4s/2.4s 触发，兜底只在事件丢失时生效 | 默认看不出差别；一旦过渡事件丢失，放开页面晚 100ms、卸载晚 200ms。更实际的风险是使用方改 `--ef-duration-slower` / `--ef-duration-slow` 后，CSS 淡出变长（例如 slower=800ms 时延迟 1.8s、淡出 1.2s），2.6s 的兜底会在淡出中途把整层卸掉；更长的令牌甚至会在淡出开始前就卸载 | 轻微 |

除上表外，未发现排版、尺寸、状态、切换、交互或 ARIA 的功能性差距。逐项核对如下：

| 核对项 | 参考值 / 实现 | 当前值 / 实现 | 结果 |
|---|---|---|---|
| 根节点主题、层级、进出场过渡属性 | `SplashScreen.tsx:208-232`：`bg-surface text-ink`、`data-theme="dark"`、`fullscreen ? fixed inset-0 z-(--z-loader) : absolute inset-0`，打开时只过渡两个进度变量，退场时多一条 opacity | `SplashScreen.vue:357-381`：`--ef-ink` / `--ef-surface`、`data-theme="dark"`、`--ef-z-loader`、同样的 progress/percent + opacity 过渡；`:384-396` 的 1s 淡出、1.4s 延迟与参考 1s/1.4s 一致 | 一致 |
| 缩放单位 | `SplashScreen.tsx:238`：`--ef-splash-unit: 0.625cqw`，竖排 `1.4815cqw`，横排为宽度的 1/160 | `SplashScreen.vue:403-413`：同两个值，容器查询同方向 | 一致 |
| 浏览器检查的实测尺寸 | `splashscreen.check.ts:94-179`：1280×720 下条 10×720、标志 132×134、微标底边 507、分隔线 560×2；375×812 下条宽 309.03、高 13.89、标志中心 187.5/277.78；`:204-235`：640×360 条宽 5、数字 17.5px、标志宽 66；1280×960 标志上边 221；1720×720 标志上边 244.3 | 当前 CSS 的 unit、min()、宽高和 margin 公式逐项能算出同值（见上表）；容器查询按所在框而不是视口 | 一致（静态） |
| 状态字 / 标语字号下限 | `SplashScreen.tsx:238`：`--_status: max(unit, --text-xs)`、`--_tagline: max(unit*1.5, --text-xs)` | `SplashScreen.vue:406-407`：同公式，`--ef-text-xs` = 0.75rem（`_tokens.scss:285`） | 一致 |
| 横排进度条 | `SplashScreen.tsx:286-301`：贴左缘、宽 1.25u、通高，填充从上往下长 | `SplashScreen.vue:584-590`、`:656-663`：同宽高、`height: progress%`、`top: 0` | 一致 |
| 竖排进度条 | `SplashScreen.tsx:293`：底部 `17.75u + (status-unit)*1.25 + (tagline-1.5u)*1.35`，宽 82.4074%、高 2.5u，填充从左往右 | `SplashScreen.vue:592-603`、`:665-669`：同公式、同宽高、`width: progress%` | 一致 |
| 读数排版与位置 | `SplashScreen.tsx:303-327`：基线在条末端；数字距左 3.125u、底边在末端上 1.625u；数字 4.375u、`%` 3.25u；状态字从末端上 0.5u 起，行高 1.25，字号下限 12px | `SplashScreen.vue:680-752`：同左距、同底距、同字号、同状态字位置；`:706-735` 数字用 `counter-reset` + `::before`，`:737-744` 状态字用 `--_status` / 1.25 | 一致 |
| 竖排读数 | `SplashScreen.tsx:307-310`：读数底边 -1.75u、左边跟进度、margin-left 0.75u；不确定进度时不额外下移 | `SplashScreen.vue:688-704`：同位置；`--travelling` 只平移 3u，竖排归零 | 一致 |
| 标志盒 | `SplashScreen.tsx:256-260`：左 64.4531%、上 `min(27.625u, 100%-44.25u)`、16.5×16.75u；竖排中心上 50u、19.3125×20.9375u、水平居中 | `SplashScreen.vue:450-480`：同百分比、同尺寸、同 `min()` 上限；竖排同 `translate(-50%,-50%)` | 一致 |
| 微标组、分隔线、标语 | `SplashScreen.tsx:262-284`：锚点 `min(63.375u, 100%-8.5u)`，左 64.4531%、右 2u；分隔线 70u×2px、`margin-top 1.25u`、`margin-bottom 1u`、`margin-left -21.625u`、白 10% 两头渐隐；标语 1.5u / 1.35 / `wrap-anywhere` | `SplashScreen.vue:484-501`、`:560-580`：同锚点、同左右边距；分隔线同尺寸/边距/渐变；标语同字号/行高/`overflow-wrap: anywhere` | 一致 |
| 三角标、加号、方点图标 | `SplashScreen.tsx:56-70` 三角标 `M0 0h11.6...`、`:76-106` 加号 `M.5.5h11v11H.5zM6 3v6M3 6h6`、12 个 7×7 方点、viewBox 62×18；位置 -2.5u/-3.375u，竖排隐藏 | `SplashScreen.vue:258-302` 同 path、同方点坐标、同 viewBox；`:504-515` 同位置、竖排 `display:none`；`:535-558` 同尺寸 | 一致 |
| 默认微标排版 | `SplashScreen.tsx:76-106`：`min-h 4u`、纵向 `justify-between`、gap 0.5u、`text-neutral-600`；加号 1.125u、caption `max(.75u, --text-micro)` / 1.2 / 500 / 0.05em / 大写 / pre-line / 竖排隐藏 | `SplashScreen.vue:525-553`：同 min-height、gap、颜色；同加号、同 caption 字号/字重/字距/大写/`pre-line`/竖排隐藏 | 一致 |
| 底图 | `SplashScreen.tsx:239-249`：铺满、`blur((100-progress)*0.08px)`、子元素 `size-full`、`img object-cover`、`aria-hidden` | `SplashScreen.vue:417-446`：同 blur 公式、同子元素尺寸、同 `object-fit: cover`、`aria-hidden="true"` | 一致 |
| 确定进度与计数器 | `SplashScreen.tsx:202-206,314-321`：夹在 0–100，`shown` 在退场时为 100，`--ef-splash-progress` 为小数、`--ef-splash-percent` 为整数，数字由 counter 画 | `SplashScreen.vue:192-209,723-735`：同夹取、同 `shown`、同两个变量、同 `counter-reset` + `::before` | 一致 |
| 不确定进度 | `SplashScreen.tsx:295-298`：40% 色块、`animate-indeterminate-y` 1.2s `linear infinite alternate`，竖排换成横向；减少动态效果时停在 75% | `SplashScreen.vue:619-654`：同 40%、同 1.2s / linear / infinite / alternate，竖排换 `ef-indeterminate`，reduced-motion 停在 `translate 75%` | 一致 |
| 三段退场 | `SplashScreen.tsx:51-54,331-337`：进度 0.5s、铺满 0.6s `cubic-bezier(1,0,0.7,1)` 延迟 0.5s、第 1.4s 起淡出 1s，总 2.4s | `SplashScreen.vue:383-396,756-763`：默认令牌相加为 500ms、600ms、1400ms、1000ms；曲线同 `cubic-bezier(1,0,0.7,1)` | 一致（默认令牌下） |
| 整页锁定与焦点 | `SplashScreen.tsx:174-200`：锁 `documentElement.overflow`、聚焦根、拦住 Tab；开始淡出才放开、还原焦点；非整页不碰页面 | `SplashScreen.vue:142-190`：同锁根、同 `nextTick` 聚焦、同 Tab 拦截；`blocking` 的放开时点同参考；`:399` 淡出中不挡点击 | 一致 |
| ARIA | `SplashScreen.tsx:286-293`：`role=progressbar`、`aria-label`、min 0 / max 100、确定时 `aria-valuenow`；读数 `aria-hidden`；底图/微标 `aria-hidden` | `SplashScreen.vue:314-343`：同角色/名称/min/max/valuenow；读数 `aria-hidden="true"`；底图、微标组、分隔线均对读屏隐藏 | 一致 |
| 高对比 / 打印 | `lib/decor.ts:1-6` + `SplashScreen.tsx:243,266,276,292-293,300,335`：装饰层 `forced-colors:hidden print:hidden`；进度轨道强制色下 1px `CanvasText` 线、填充 `Highlight`；cover `Highlight` | `SplashScreen.vue:431-446,605-676,754-763`：同四类规则；轨道 `outline: 1px solid CanvasText; outline-offset: -1px`；填充/cover `Highlight` | 一致（静态） |
| 变体覆盖 | `SplashScreen.stories.tsx:79-181`：Playground、Portrait、Indeterminate、Backdrop、Bare、Reveal、Fullscreen | `SplashScreen.demo.vue:100-213`：横排、竖排、不确定、带底图、只有进度、充填后揭示、整页，一一对应 | 一致 |

##### 需浏览器确认
- **像素位置**：静态 CSS 与 `splashscreen.check.ts:94-179` 的 1280×720 / 375×812 期望值逐项对得上；仍需浏览器截图确认 `cqw` 舍入、`min()` 收口、分隔线 2px 和标语折行后的实际盒子。
- **分段入场的观感**：需要按 0 / 60 / 140 / 220 / 500ms 截帧，确认首帧只有底色、标志与微标下移 8px 的幅度、进度条 220ms 后才可见；并与参考同尺寸并排录屏。这是差距 1 的视觉验收点。
- **底图模糊与分隔线渐变**：`blur(6.08px)`（24% 时）和 `linear-gradient(transparent, 白 10%, transparent)` 在近黑底上的实际观感需要截图；静态值一致。
- **计数器数字**：`counter-reset` + `::before` 的补间在目标浏览器（尤其 Safari）是否逐整数滚动、`tabular-nums` 在回退字体下是否仍不抖动，需要实机确认。
- **退场时点与焦点归还**：默认 1.4s 放开、2.4s 卸载、焦点回到打开按钮，需要真实浏览器按 `motion.check.ts:1681-1749` 的时点复核；当前第 2 条差距的兜底分支无法在静态阅读里验证。
- **强制颜色与减少动态效果**：`CanvasText` 轨道线、`Highlight` 填充、装饰层隐藏，以及 reduced-motion 下「直接终态」是否有首帧跳动，需要浏览器/系统设置实测。
- **退场途中重新打开**：参考要求回到打开态、进度回到原值、下一次关闭仍报一次 `onReveal`；当前逻辑看起来一致，但 `emit` 次数和页面锁定的实际时序建议在浏览器里复跑。

##### 复核
- 已检查的变体/状态：Playground / 横排（1280×720、640×360、1280×960、1720×720）；Portrait / 竖排（375×812、300×600 容器、560×315 容器）；Indeterminate；Backdrop（24%）；Bare（`decor=false`）；Reveal（open 关闭后的走满→铺满→淡出）；Fullscreen；值 0 / 24 / 33.6 / 51 / 64 / 100 / 140 / -5；`open` 初始 true/false、退场途中重新打开；`fullscreen` true/false；decor 默认 / 插槽 / false；logo、backdrop、tagline、caption、status 插槽；style/attrs 转发；ARIA 五属性；`forced-colors`、`print`、`prefers-reduced-motion`；演示页与参考故事的全部 7 个变体。
- 未覆盖：真实浏览器像素截图、录屏和读屏播报；`EndfieldSplashScreen`（game 预设）另见清单中的同名条目；官方 Logo / 底图 / 微标资源按项目 `NOTICE.md` 不打包，不比较素材本身。
- 边界说明：参考的 `decor`、`caption`、`tagline`、`status`、`logo`、`backdrop` 在 React 里接受 `ReactNode`；当前用对应插槽接受任意 Vue 节点，`caption` / `tagline` / `status` 另保留字符串 prop。纯文本用法等价，未计为视觉差距；`decor` 的「整组替换 / 不要」用 `#decor` 插槽和 `decor=false` 表达，行为与参考的「传节点 / 传 null」一致。


</details>

<a id="audit-feedback-toastprovider"></a>

### feedback / ToastProvider

- 总体：**严重**
- 差距：1 严重 / 5 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/feedback/ToastProvider.md`

<details>
<summary>展开 ToastProvider 的完整审计</summary>

#### ToastProvider

##### 结论
- 参考对应：`packages/ui/src/components/toast/`（`Toast.tsx`、`Toast.test.tsx`、`index.ts`）；故事 `apps/docs/stories/Toast.stories.tsx`；浏览器检查 `apps/docs/browser-checks/toast.check.ts`、`motion.check.ts` 的轻提示段、`forced-colors.check.ts` 的轻提示段；设计规范 `docs/design/components/feedback.md` 的「轻提示」。
- 总体差距：严重
- 一句话：黑底白字、16px 图标、10/20px 内边距、8px 进场、200/300ms 动效这些静态画法基本 1:1；缺的是参考整套「往下或往右划走」手势、拖动跟手与回弹，以及 Escape、普通 Tab 顺序、关闭后焦点归还这些键盘/焦点链，另外 `max > 1` 的扩展没有对应堆叠布局。

> 参考的键盘、手势和 ARIA 细节由 `@base-ui/react@1.9.0` 的 Toast 基元提供（版本见参考 `packages/ui/package.json:77`）。`Toast.tsx` 只覆盖样式，未覆盖基元的 `tabIndex`、Escape、划走和焦点管理；下文把这些基元行为也算作参考行为，并注明来源。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 整套划走手势缺失：没有按下/移动/松开监听，没有跟手位移，没有 40px 阈值，没有往下/往右两个方向，也没有拖动时禁止选中文字 | `Toast.tsx:86-108` 把根节点的位置和 `--toast-swipe-movement-x/y` 都写在 `transform` 上；`Toast.tsx:177-197` 的 `BaseToast.Root` 默认允许 `swipeDirection=['down','right']`（base-ui 1.9.0）；`toast.check.ts:121-194` 验证「指针走 20px 提示也走 20px」「没划够松手回原位」「往右划 160px 收起」；`docs/design/components/feedback.md:168` 明确「可以往下或往右划走」 | `ToastProvider.vue:279-294` 的提示根节点只有 `mouseenter/mouseleave/focusin/focusout`，没有 `pointerdown/pointermove/pointerup`；`ToastProvider.vue:369` 的 `transform` 只有 `translateX(-50%)`；`ToastProvider.test.ts:81-244` 没有划走用例 | 鼠标和触屏用户无法把提示划走；长驻提示只能去点 32px 的关闭按钮；参考里最顺手的移动端手势完全没有 | 严重 |
| 2 | 拖动回弹的 `transform` 过渡缺失：当前只给 opacity 和 translate 配了过渡 | `Toast.tsx:188-190` 写的是 `transition-[opacity,translate,transform]`，三档时长/缓动依次为 200ms ease、300ms ease-out、200ms ease；`motion.check.ts:720-724` 断言 `{ opacity: 0.2, translate: 0.3, transform: 0.2 }`；`motion.check.ts:773-776` 断言没划够松手应看到 `transform` 过渡 | `ToastProvider.vue:438-447` 进场只过渡 `opacity`（fast）和 `translate`（base），退场只过渡 `opacity`；没有任何 `transform` 过渡 | 现在没有划走所以暂时看不出来；一旦补手势，松手回原位会瞬跳，不会像参考那样 200ms 滑回去 | 中等 |
| 3 | 没有 Escape 关闭：焦点在提示里时按 Esc 无反应 | `Toast.tsx:177-197` 使用 `BaseToast.Root`；base-ui 1.9.0 的 Root 在焦点位于提示内时监听 `Escape` 并 `closeToast`（参考 `package.json:77`） | `ToastProvider.vue:279-294` 没有 `keydown`；`ToastProvider.vue:243-253` 只处理 F6；`ToastProvider.test.ts` 没有 Escape 用例 | 键盘用户按 F6 进入提示后，按 Esc 不会收起，必须再 Tab 到关闭按钮按 Enter | 中等 |
| 4 | 提示本身不在普通 Tab 顺序里，F6 的落点也与参考不同：参考 F6 落到 region，再 Tab 才到提示；当前 F6 直接落到提示（`tabindex=-1`） | `toast.check.ts:106-116` 先断言 F6 后焦点在 `[role=region]` 内，再循环最多两次 Tab 才到「关闭」，注释写着「从通知区域走到提示本身，再走到它的关闭按钮」；`Toast.tsx:177-197` 未覆盖 `BaseToast.Root` 的默认 `tabIndex=0` | `ToastProvider.vue:289` 给 `.ef-toast` 写死 `tabindex="-1"`；`ToastProvider.vue:251-252` F6 直接 `nodes.item(nodes.length - 1)?.focus()`；`ToastProvider.test.ts:215-230` 断言 `document.activeElement` 就是 toast | 不按 F6 时，普通 Tab 永远到不了提示里的操作/关闭；按 F6 后又比参考少一步，焦点顺序和读屏的「区域 → 提示 → 控件」路径不一致 | 中等 |
| 5 | 关闭提示后不归还焦点：当前直接把节点从数组里删掉，没有记住进入前的焦点 | `Toast.tsx:165-171` 的 `BaseToast.Viewport` 在 F6 时保存 `prevFocusElement`；base-ui 1.9.0 的 store `handleFocusManagement` 在关闭聚焦中的提示时把焦点还给之前的元素；`toast.check.ts:116` 用 Enter 关闭后只验证提示消失，未验证焦点，但基元行为如此 | `ToastProvider.vue:181-184` 的 `removeToast` 只做 `filter`；`ToastProvider.vue:243-253` F6 前不记录 `document.activeElement`；`ToastProvider.test.ts` 没有焦点归还断言 | 键盘用户从某个按钮按 F6 进来、关掉提示后焦点掉到 `body`，要重新 Tab 回原来的位置 | 中等 |
| 6 | 读屏暴露策略不同：参考的关闭按钮在提示未展开/未聚焦时 `aria-hidden`，warning/danger 根节点在未聚焦时也隐藏，另用隐藏的 `role=alert` 播报；当前关闭按钮始终在可访问树里，警告根节点也始终可见 | `Toast.tsx:223-232` 用 `BaseToast.Close`；`Toast.test.tsx:137-139` 注释明确「基元在指针或焦点进入提示区域之前不把关闭图标报给读屏，所以按标签查，不按角色查」；base-ui 1.9.0 的 Close 在 `!expanded && !hasFocus` 时加 `aria-hidden`，Root 在 high priority 且未聚焦时加 `aria-hidden` 并另渲染隐藏 `role=alert`；`Toast.tsx:144-147` 设置 high priority | `ToastProvider.vue:318-326` 的关闭按钮无条件渲染且没有 `aria-hidden`/`tabindex`；`ToastProvider.vue:285-288` warning/danger 根节点始终 `role="alertdialog"` 且 `aria-live="assertive"`，没有隐藏副本 | 读屏用户在没进入提示区域时也会遇到「关闭」按钮和 alertdialog；与参考「先进入区域再暴露控件、警告用独立 alert 播报」的层次不同。是否造成重复播报需读屏实测 | 轻微 |
| 7 | 窗口失焦时不暂停计时：切到别的窗口/标签，提示仍在倒计时 | `Toast.tsx:165-171` 的 `BaseToast.Viewport` 监听 window `blur/focus`，base-ui 1.9.0 在窗口失焦时 `pauseTimers()`，回来后恢复；`Toast.tsx:268` 使用 `BaseToast.Provider` 的 timeout 机制 | `ToastProvider.vue:255` 的 `onMounted` 只注册 `keydown`；`ToastProvider.vue:257-260` 只移除这个监听；没有 window blur/focus 处理 | 用户切走再回来，提示可能已经消失，来不及读或点「撤销」；参考会保留剩余时间 | 轻微 |
| 8 | 扩展的 `max` 没有堆叠布局：`max > 1` 时多条提示完全重叠；`dismiss()` 不传 id 只关最新一条，而参考 `close()` 不传 id 是全部关闭 | 参考固定 `limit={1}`：`Toast.tsx:268`；新增前先 `close()`：`Toast.tsx:139-140`；`Toast.tsx:158` 的 `dismiss` 直接转发 `close(id)`，不传 id 时 base-ui 1.9.0 关闭全部 | `ToastProvider.vue:38-39`、`:64` 暴露 `max`；`:202-209` 按上限删除最旧；但 `ToastProvider.vue:355`、`:378`、`:380-383` 所有 `.ef-toast` 都定位在同一个 `bottom:0`/`top:0`；`:214-222` 的 `dismiss()` 只删最新；`ToastProvider.test.ts:198-213` 只断言节点数量，不检查位置 | `max=2` 时两条提示叠在一起，只看得到上面那条，旧条仍可被聚焦；`dismiss()` 也只关一条。默认 `max=1` 不受影响，但这是公开 prop，属于扩展项缺口 | 中等（仅 `max>1`） |
| 9 | 消息和操作标签只接受字符串：参考允许任意 ReactNode，当前不能放行内强调、图标或链接 | `Toast.tsx:22-30`：`ToastAction.label: ReactNode`、`ToastOptions.message: ReactNode`；故事 `Toast.stories.tsx` 也按 ReactNode 使用 | `useToast.ts:20-25` 的 `ToastAction.label: string`；`useToast.ts:27-30` 的 `ToastOptions.message: string`；`ToastInput` 也只允许字符串或 `ToastOptions`（`:39`） | 需要在提示里放粗体、链接、图标或富文本时只能改组件；参考可以直接传节点。对纯文本场景无影响 | 轻微 |

##### 需浏览器确认

- **尺寸与位置截图**：在 1280px 和 900px 以下确认底部离底 24px、左右 16px、`max-width`、长文本换行、32px 关闭按钮与 16px 图标的实际间距。当前 CSS 值与参考 Tailwind 值一致，但静态阅读不能替代截图；参考 `narrow.check.ts:53` 也把轻提示列入窄屏检查。
- **黑底与阴影的实际观感**：`ToastProvider.vue:367` 用 `color-mix(in srgb, var(--ef-black) 80%, transparent)`，参考是 `bg-black/80`；暗色页面上 `shadow-sm` 的边界是否一样明显，需要在亮/暗/反色三种主题下看。
- **高对比模式边框**：当前 `ToastProvider.vue:373-375` 写 `border: 1px solid CanvasText`，参考是 `forced-colors:border forced-colors:border-[CanvasText]`；需在强制颜色模式确认四边都是 1px 且颜色被系统接受。
- **焦点环与状态色**：F6 后提示的 inset 焦点环在局部 `data-theme="dark"` 下是否可见；关闭按钮 hover 的 `ink-secondary → ink`、操作按钮 `active` 的 0.8 透明度是否与参考一致。
- **读屏实际播报**：当前是可见的 `role=alertdialog` + `aria-live=assertive`；参考是隐藏根节点 + 独立 `role=alert` 副本。两者在 NVDA/VoiceOver 下是否都只播一次、关闭按钮是否会被提前读到，需要读屏确认。
- **划走手势**：当前未实现，无法做浏览器验证；参考检查要求拖动 20px 时提示也走 20px、松手未过阈值回原位、往右划 160px 收起（`toast.check.ts:121-194`），补实现后按这套验收。
- **`max > 1` 的叠放**：默认值看不出问题；需要实际把 `max` 设为 2/3 截图，确认是否重叠（静态 CSS 已显示会重叠）。
- **减少动态效果**：当前 `ToastProvider.vue:457-464` 把时长压到 `--ef-duration-instant`（50ms）并去掉位移；参考全局规则是 0.01ms（`theme.css:705-716`）。两者都应接近瞬间，需在系统「减少动态效果」下确认没有可见滑入。

##### 复核

- 已检查的变体/状态：`placement="bottom"` / `"center"`；`neutral` / `info` / `success` / `warning` / `danger` 五种 tone；普通提示、带 action、`duration: 0`、自动 3 秒、带 action 默认 8 秒；新旧替换；悬停/焦点暂停；F6；`role=dialog` / `alertdialog`；`data-theme="dark"`；强制颜色边框；减少动态效果；`max` 默认值与 `max=2` 的节点数量。
- 无差距的项：圆角（两边都是 0）、边框（都只在强制颜色模式下补 1px `CanvasText`）、垂直 10px / 水平 20px 内边距、可关闭时右侧 8px、12px 间距、16px 字号 / 1.4 行高、16px 语义图标、操作按钮的下划线 / 14px / 500 字重 / `accent-ink` / `active:opacity-80`、关闭按钮 32px 点击区 / 16px 图形 / `ink-secondary → ink`、以及底部 8px 进场与 200/300ms 时长/缓动。
- 不适用：参考 `ToastOptions` 没有 loading / disabled 状态（`Toast.tsx:22-37`），当前也没有；Base UI 的 promise loading 不在参考封装里，故不比较。
- 结论边界：参考的键盘/手势/ARIA 细节来自 `@base-ui/react@1.9.0`（`packages/ui/package.json:77`）；参考仓库本身没有把基元源码放进只读副本，因此这些条目的证据是「参考组件对基元的用法 + 锁定版本的基元行为」，不是参考仓库内的 CSS 类名。


</details>

<a id="audit-overlay-contextmenu"></a>

### overlay / ContextMenu

- 总体：**中等**
- 差距：0 严重 / 0 中等 / 0 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/overlay/ContextMenu.md`

<details>
<summary>展开 ContextMenu 的完整审计</summary>

#### ContextMenu

> 参考根：`C:/Users/Kernyr/AppData/Local/Temp/opencode/reference-endfield`
> 当前根：`C:/Users/Kernyr/Projects/endfield-ui`

##### 结论
- 参考对应：`packages/ui/src/components/context-menu/`（`ContextMenu.tsx`、`index.ts`、`ContextMenu.test.tsx`）+ 共用的 `packages/ui/src/components/dropdown-menu/menu-style.ts`、`MenuCheck.tsx` + `apps/docs/stories/ContextMenu.stories.tsx` + `apps/docs/browser-checks/contextmenu.check.ts`。参考基元为 `@base-ui/react` 1.9.0（`packages/ui/package.json:77`）。
- 总体差距：中等
- 一句话：面板、选项、顶部强调条与 200/300ms 节奏基本 1:1；实质差距集中在键盘不循环、触屏长按的时长/取消阈值、指针右侧定位与 0px 贴边，以及继承自菜单项实现的禁用项键盘可达性和子菜单 `data-choice` 丢失。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 键盘方向键不循环 | `context-menu/ContextMenu.tsx:49-52` 没有覆盖 Base UI Root 的 `loopFocus`；Base UI ContextMenu Root 默认 `loopFocus=true`（base-ui.com/react/components/context-menu#root）；参考 `apps/docs/browser-checks/menu.check.ts:30-43` 明确要求走到最后一项后回到第一项 | `src/components/overlay/ContextMenu.vue:84-92` 的 `ContextMenuContent` 没有传 `loop`；Reka `MenuContentImpl.vue:89-92` 注释写明默认 `false`；同一项目的 `DropdownMenu.vue:99` 传了 `loop` | 最后一项按 ↓ 停住、第一项按 ↑ 停住；参考会绕回第一/最后一项，键盘用户少一条回路 | 中 |
| 2 | 触屏长按一有移动就取消 | Base UI 1.9.0 `ContextMenuTrigger.js` 的 `handleTouchMove` 只在 `deltaX > 10` 或 `deltaY > 10` 时取消长按（unpkg.com/@base-ui/react@1.9.0/context-menu/trigger/ContextMenuTrigger.js；参考 `package.json:77` 锁 `^1.9.0`） | Reka `ContextMenuTrigger.vue:120-126` 对所有 `pointermove` 直接 `clearLongPress()`，事件绑定在 `:156` | 手指轻微抖动（1–9px）就取消计时，触屏长按很容易打不开；参考允许 10px 内的自然抖动 | 中 |
| 3 | 触屏长按打开延迟多 200ms | Base UI 同文件 `const LONG_PRESS_DELAY = 500` | Reka `ContextMenuRoot.vue:39-44` 默认 `pressOpenDelay: 700`；`ContextMenu.vue:78` 没有覆盖 | 触屏长按要多等 200ms 才出菜单，手感比参考慢 | 低 |
| 4 | 触屏锚点尺寸不同 | Base UI `handleLongPress` 对 touch 用 `width: 10, height: 10` 的虚拟锚点 | Reka `ContextMenuTrigger.vue:39-50` 的 `virtualEl` 宽高都是 0 | 触屏菜单相对指尖少约 10px 的偏移；结合第 5 条的 side 差异，实际出现方向也和参考不同 | 低 |
| 5 | 默认出现在指针右侧，贴边没有余量 | `ContextMenu.tsx:55-56` 的 Positioner 未指定 side、align、offset、collisionPadding；Base UI Positioner 默认 `side="bottom"`、`collisionPadding=5`；`contextmenu.check.ts:11-13` 只允许 8px 指针误差 | Reka `ContextMenuContent.vue:56-61` 固定 `side="right"`、`side-offset=2`、`align="start"`；Reka `PopperContent.vue:27` 默认 `collisionPadding: 0`；`ContextMenu.vue:84-92` 没有覆盖 | 菜单从指针右侧出现而不是下方；靠近右缘时横向翻面而不是上下翻；面板可紧贴视口边（参考留 5px） | 低 |
| 6 | 进出场用 keyframes，快速开合不能折返 | `dropdown-menu/menu-style.ts:24-34` 用 `transition-[opacity,translate]` + `data-starting-style` / `data-ending-style`，位移只写在起点，打开到一半关闭会沿当前进度反向 | `ContextMenu.vue:126-138` 用 `[data-state="open"]` / `[data-state="closed"]` 两段 `animation`，`:142-164` 是 keyframes；`DropdownMenu.vue` 也是同一写法 | 常速下几乎一致；快速连点或打开一半立刻关闭时，当前重启动画，参考平滑折返，手感更硬 | 低 |
| 7 | 禁用项被方向键跳过（继承菜单项实现） | 参考 ContextMenu 的 Playground 同样含 `DropdownMenuItem disabled`“移动到…”（`ContextMenu.stories.tsx:34`）；共用的 `apps/docs/browser-checks/menu.check.ts:30-43` 要求禁用项仍在 ↓ 的序列里（读屏要能读到） | `src/components/overlay/DropdownMenuItem.vue:14` 注释“禁用项由 Reka 移出键盘导航”；Reka `MenuContentImpl.vue:217-222` 用 `[data-reka-collection-item]:not([data-disabled])` 过滤方向键目标 | ContextMenu 里的“移动到…”键盘走不到，读屏的菜单导航也落不到；参考能聚焦并朗读禁用状态 | 中 |
| 8 | 子菜单面板不继承 `data-choice` | `hooks/usePortalScope.ts:59-62` 会把 `data-choice` 抄到 Portal 容器；`ContextMenu.tsx:46,54` 使用同一个 `portalRef` | `DropdownMenuSub.vue:44-47` 只取 `theme`，`:65-72` 的子面板只带 `data-variant` / `data-theme`；`ContextMenu.vue:89` 只在主面板写 `data-choice` | 页面处于 `data-choice="diamond"` 时，主菜单复选是菱形，子菜单里的复选退回方块 | 低 |
| 9 | 主题在打开时快照，页面主题切换后不跟随 | `hooks/usePortalScope.ts:40-57` 只在局部/反色主题时把主题抄到 Portal；页面级主题不抄，跟随 `<html>` 实时变化；`ContextMenu.test.tsx:101-110` 只要求局部主题 | `overlay-style.ts:87-103` 每次 `sync()` 解析成具体 light/dark；`ContextMenu.vue:71-74` 只在打开时 `sync()`，`:88` 把结果写在 content 上 | 菜单打开期间切换页面亮/暗，当前面板保持旧主题；参考的页面级 plain 面板会跟着变。关闭重开即恢复 | 低 |
| 10 | 演示与浏览器检查覆盖不足 | `ContextMenu.stories.tsx:73-172` 的 Rows：表格行右键、复选不关、子菜单、行尾“更多”同一组操作；`contextmenu.check.ts:20-144` 六个场景（指针处打开/Esc、换位置、键盘、同一组操作、复选不关、区域外不拦） | `ContextMenu.demo.vue:29-93` 只有普通/strong 两段；`ContextMenu.test.ts:31-83` 只有打开、disabled、strong 三个单测 | 无直接视觉差异；参考里的指针定位、换位置、键盘、复选不关、区域外不拦和表格行组合没有回归保障，演示站也看不到 Rows 组合 | 低 |

##### 需浏览器确认
- 进场方向：当前 `data-side="right"` 时是 `-4px` 横向位移（`ContextMenu.vue:118-124`），参考 `motion.ts:8-15` 在 `side="bottom"` 时是 `-4px` 纵向位移。静态数值都对，但实际滑入方向需要录屏确认。
- 退场：当前 `ef-context-fade-out` 没有 `animation-fill-mode: forwards`（`ContextMenu.vue:136-138,148-152`），Reka 的 `Presence` 在 `animationend` 后卸载；需确认关闭最后一帧是否会在卸载前闪回 opacity 1。参考用 `data-ending-style:opacity-0` 的 transition，停在 0。
- 贴边与翻面：`collisionPadding` 当前 0、参考 5；当前 `sticky: "partial"`、参考 `sticky: false`；参考碰撞边界是 `clipping-ancestors`，Reka 默认视口。需在窄视口和 `overflow` 容器里实际看面板是否贴边、翻到哪一侧。
- 触屏长按：700ms 延迟 + 任意 `pointermove` 取消，需在真机或触摸模拟器上确认正常手指抖动是否触发 `pointermove`，以及长按成功率是否明显低于参考。
- 焦点：指针打开后焦点先落在 `role="menu"` 面板、键盘打开（Shift+F10 / 菜单键）直接到第一项、Esc 后回到触发元素；Reka 的 `MenuContentImpl` / `FocusScope` 路径存在，但项目测试没有覆盖。
- 顶部强调条：7px 条、3px 厚、8×4 三角、中心距左 32px、探进首行 2px；当前 `_overlay-shared.scss:94-114` 数值一致，但需要截图确认 `overflow-y: auto` 滚动或首行 hover 时三角是否被裁切/盖住。
- strong 面板在亮色、暗色、`inverse` 局部主题下的实际对比度，尤其是黄底当前项与禁用项的组合。

##### 复核
- 已检查的变体/状态：关闭/打开；`plain` / `strong`；`disabled`；右键、菜单键、触屏长按（静态）；Esc；区域外右键；复选（默认不关）；子菜单；分组标题；分隔线；危险项；键盘方向键/Home/End（静态）；焦点环；高对比模式；`prefers-reduced-motion`；局部主题与 `data-choice`。
- 已对齐的静态值：面板 `min-width 10rem`、`border 1px`、`padding-block 4px`、`shadow-sm`、顶部 50% 强调条（7px 高、3px 厚、32px 三角）；菜单项 `min-height 2.25rem`、`padding .375rem .75rem`、`gap .5rem`、14px 字；行尾 `margin-left 1rem`、12px、secondary；图标 16px；组标题 `8px 12px 4px`、12px、tertiary；分隔线 1px + 4px；复选方格 16px、勾 10px / 4px 线宽；plain 当前项浅灰底 + 3px 左条；strong 当前项黄底墨字 + 焦点环内缩 4px；危险项 `--ef-danger`；焦点环 2px 内缩。
- ARIA：`role="menu"` / `"menuitem"` / `"menuitemcheckbox"` / `"menuitemradio"`、`aria-checked`、`aria-disabled`、子菜单 `aria-haspopup="menu"` / `aria-expanded`、分组 `aria-labelledby` 都由 Reka 基元提供，和参考一致（`MenuContentImpl.vue:488-491`、`MenuItemImpl.vue:97-103`、`MenuCheckboxItem.vue:50-52`、`MenuSubTrigger.vue:157-159`、`MenuGroup.vue:26-29`）。触发元素本身的 `aria-haspopup` / 可访问名称参考也没有在基元里加，当前 demo 在 `ContextMenu.demo.vue:39-40` 手动补了，不算差距。
- 继承自菜单项/子菜单的其余已知差距（参考 ContextMenu 故事没有同时组合这些状态，详情见 `reports/overlay/DropdownMenu.md`）：`danger` 与 `disabled` 选择器同特异性且 `danger` 规则在后，禁用的危险项仍显红色；无标签 `DropdownMenuGroup` 会写一个指向不存在标签的 `aria-labelledby`；子菜单进场只处理左右方向。ContextMenu 的 demo/单测只覆盖了其中一部分。
- 已知微差但未单列（视觉影响 < 1px）：菜单项当前 `line-height: 1.4`（19.6px），参考 Tailwind `text-sm` 约 20px；组标题当前 `line-height: 1.25`（15px），参考 `text-xs` 约 16px。两者都被最小高度/固定行高吸收。
- API 差异（非视觉）：当前额外支持受控 `open` / `defaultOpen`（`ContextMenu.vue:26-28,58-62`），参考包装层只暴露 `onOpenChange`；当前用 `update:open` 事件，符合 Vue 习惯。Reka 触发器还会在触发元素上写 `data-state`、`data-disabled`（`ContextMenuTrigger.vue:145-152`），参考基元只写 `data-popup-open` / `data-pressed`，默认样式无影响，但消费者若按 `[data-state]` 写样式会命中。
- 未覆盖：未启动 dev server / Storybook，未运行 vitest 或浏览器 check；未测真机触屏、RTL / `inline-start` / `inline-end`、嵌套 ContextMenu、表格行触发、`overflow` 滚动容器、屏幕阅读器实际播报、受控 `open` 在打开期间被外部关闭的边界；未对以上差距做修复验证。


</details>

<a id="audit-overlay-dialog"></a>

### overlay / Dialog

- 总体：**中等**
- 差距：0 严重 / 2 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/overlay/Dialog.md`

<details>
<summary>展开 Dialog 的完整审计</summary>

#### Dialog

##### 结论
- 参考对应：`packages/ui/src/components/dialog/Dialog.tsx`、`overlay-style.ts`、`initial-focus.ts`；Story `apps/docs/stories/Dialog.stories.tsx`；Browser check `apps/docs/browser-checks/dialog.check.ts`；设计说明 `docs/design/components/overlay.md` 第 33–101 行。
- 总体差距：轻微（焦点 API 两项为中等，其余为轻微）
- 一句话：默认外观、三档宽度、深色斜纹标题带、点阵正文、关闭按钮、进出场和 footer 布局基本 1:1；缺口集中在 `initialFocus` / `finalFocus` 两个焦点 API、根主题作用域，以及省略 title / description 时的 ARIA 关联。

###### 参考能力清单
| 维度 | 参考行为 |
|---|---|
| 变体 | 默认、`alert`、`ornament`、`cornerArt`、`trigger`、受控 `open`、非受控 `defaultOpen`、`description`、`footer`、`closeLabel` |
| 尺寸 | `sm` 30rem / `md` 40rem / `lg` 65rem；窄屏通宽，四周留 16px |
| 状态 | open / closed；`alert` 时 `alertdialog`；焦点锁在弹窗内；背景 `inert` + 滚动锁；遮罩点击关闭（alert 除外）；Esc、关闭图标 |
| 图标 | Close 24px、40px 点击区、hover 旋转 90°、按下 `neutral-300`、深色标题带内 inset 焦点环 |
| 布局 | 标题带 64px、左右 48px；标题 24px / 400 / 1.1；标题下 6 个 4px 点；正文 20px 实色底 + 16px 点阵圈；footer 右对齐、12px 间距、上边 1px `line` |
| 动效 | 遮罩 200ms ease 淡入淡出；面板 200ms 淡入 + 8px / 300ms ease-out 上移；退场只淡出，不缩放、不回弹 |
| 键盘 | Enter 打开、Tab / Shift+Tab 循环、Esc 关闭、关闭后焦点回触发按钮 |
| ARIA | `dialog` / `alertdialog`、`aria-modal`、标题关联 `aria-labelledby`、说明关联 `aria-describedby`、关闭按钮 `aria-label`、装饰层 `aria-hidden` |

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 不能自定义打开时的初始焦点，也不能关闭自动聚焦 | `Dialog.tsx:56-59` 声明 `initialFocus?: PopupProps["initialFocus"]`；`:113` 传 `initialFocus ?? firstFocusableIn(contentRef)`；`overlay.md:86` 明确“可以用 initialFocus 改” | `Dialog.vue:20-37` 的 `DialogProps` 没有该 prop；`Dialog.vue:101-106` 固定取正文里第一个可聚焦元素 | 只能用“第一个字段 / 行动区第一个按钮”的默认落点；无法把焦点指到指定字段、标题或关闭图标，也无法禁用自动聚焦 | 中等 |
| 2 | 不能自定义关闭后的最终焦点 | `Dialog.tsx:59` 声明 `finalFocus?: PopupProps["finalFocus"]`；`:114` 传给 Popup | `Dialog.vue:20-37` 无该 prop；`Dialog.vue:122-130` 未传 `finalFocus`，只依赖 Reka 默认“回触发元素” | 关闭后焦点只能回到触发按钮；列表项、工具条按钮等“另一个触发者”无法作为返回目标 | 中等 |
| 3 | 打开期间不跟随根主题切换：当前把解析后的主题写死在面板上 | `usePortalScope.ts:53-57` 只有局部主题或 `inverse` 才写 `data-theme`；`Dialog.test.tsx:228-232` 明确“没有局部主题时不往浮层上写主题” | `overlay-style.ts:87-103` 每次都解析出 theme；`Dialog.vue:87-90` 只在打开时 sync；`Dialog.vue:127` 始终绑定 `:data-theme="theme"` | 根主题下打开弹窗后切换亮 / 暗，弹窗保持旧主题直到重新打开；参考会继续继承 `<html>` 跟随切换 | 轻微 |
| 4 | 省略 title / description 时仍输出悬空的 `aria-labelledby` / `aria-describedby` | `Dialog.tsx:35` 的 `title` 必填并在 `:133` 始终渲染 `Base.Title`；`:161-170` 只在 description 存在时渲染 `Base.Description`；Base UI `DialogPopup.js` 的关联取自 `titleElementId` / `descriptionElementId`，对应部件挂载时才写入 | `Dialog.vue:81-82` 允许无 title / description，`:134-136`、`:151-157` 条件渲染；Reka `node_modules/reka-ui/dist/Dialog/DialogContentImpl.js:98-99` 无条件把 `aria-describedby` / `aria-labelledby` 指向生成 id | 读屏会拿到不存在的标题 / 描述引用；Reka 开发环境还会报缺少 Description；参考的 title 必填，无 description 时也不产生描述引用 | 轻微 |
| 5 | 点阵装饰没有按参考在打印时隐藏 | `lib/decor.ts:5-6` 的 `decor` 包含 `pointer-events-none select-none forced-colors:hidden print:hidden`；`Texture.tsx:37-42` 应用该组类 | `Dialog.vue:285-294` 只有 `pointer-events:none`、`dot-grid` 和 forced-colors 下 `display:none`，没有 `print` 隐藏 / `user-select:none` | 打印弹窗时点阵仍会输出；参考把所有装饰层排除在打印外 | 轻微 |
| 6 | 参考的装饰测试钩子未移植 | `Dialog.tsx:139` 的 `data-ornament=""`、`:178` 的 `data-corner-art=""`；`Dialog.test.tsx:236-256` 用它们定位装饰 | `Dialog.vue:137-139`、`161-163` 只有 class，没有对应 `data-*` 属性 | 画面无差异；依赖参考选择器的测试、自动化或外部样式钩子失效 | 轻微（仅集成） |

##### 需浏览器确认
- **进出场可中断性**：当前用 keyframe animation，参考用 CSS transition；静态时长 / 缓动 / 8px 位移一致，但快速打开后立即关闭、或动画中途关闭时是否跳变，需要实际看。
- **关闭图标**：hover 旋转 90°、按下 `#d9d9d9`、深色标题带内 inset 焦点环，确认与参考视觉一致。
- **表面质感**：亮 50% / 暗 70% 遮罩、`shadow-lg`、标题带 hatch、正文 dot-grid 的密度与对比，需要截图并排看。
- **长内容**：面板是否始终在视口内，是否只有 `.ef-dialog__scroll` 滚动、标题带和 footer 固定。
- **窄屏 360px**：左右各 16px、无横向溢出，与参考 `dialog.check.ts:166-208` 一致。
- **键盘与焦点**：Tab / Shift+Tab 锁定、Esc 关闭、关闭后焦点回触发、遮罩点击关闭、alert 遮罩不关、背景 `inert` 与 body 滚动锁；当前 Vitest 只覆盖了打开 / 关闭 / alert 角色 / 默认焦点，其余需 browser check。
- **弹窗内 Select**：参考 story 在弹窗里放了 Select（`Dialog.stories.tsx:120-130`），当前 demo 没有；确认 Select 面板盖在弹窗之上并继承主题。
- **打开时切主题**：确认当前面板是否停在旧主题（静态判断会）；参考在根主题下会跟随。
- **打印预览**：确认点阵是否打印（静态判断会）。
- **高对比模式**：当前关闭按钮额外补了 1px `ButtonText` 边框（`_overlay-shared.scss:69-71`），参考 `overlay-style.ts:18-24` 没有；确认这是有意的可访问性增强，还是应该去掉以对齐参考。

##### 复核
- 已检查的变体/状态：`sm` / `md` / `lg`；默认、`alert`、`ornament`、`cornerArt`；`trigger`、受控 `open`、`defaultOpen`；`description`、`footer`；open / closed、hover / active / focus；标题带、正文、点阵、footer、关闭按钮；进场 / 退场；键盘与 ARIA 源码路径。
- 静态数值对照：三档上限 30 / 40 / 65rem；标题 `text-xl` 1.5rem / 1.1；`duration-fast` 200ms、`duration-base` 300ms；`ease-standard` / `ease-exit`；`motion-shift-lg` 8px；hatch 5% / 1.9px / 6px；dot-grid 10% / 1px / 16px；`shadow-lg` `0 0 24px rgb(0 0 0 / 0.3)`；遮罩亮 50% / 暗 70%。这些均与参考令牌一致。
- 未覆盖：未启动 dev server / Storybook，未做真实浏览器截图；当前 `Dialog.demo.vue` 没有 `Open` / `OpenAlert` / `OpenDecorated` 这类默认打开演示，表单里没有 Select、Textarea 仍是原生 `<textarea>`（参考 `Dialog.stories.tsx:120-130`）；当前 `Dialog.test.ts` 未覆盖 Esc / 焦点回触发 / 遮罩 / alert 遮罩 / 焦点锁定 / 长内容滚动 / 窄屏 / 主题作用域 / `closeLabel` 自定义 / 装饰 `aria-hidden`。参考的 `data-ornament` / `data-corner-art` 测试钩子未移植，但静态看没有画面差异。


</details>

<a id="audit-overlay-dialogclose"></a>

### overlay / DialogClose

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/overlay/DialogClose.md`

<details>
<summary>展开 DialogClose 的完整审计</summary>

#### DialogClose

##### 结论
- 参考对应：`packages/ui/src/components/dialog/Dialog.tsx:197-205`（`DialogClose`，`children: ReactElement` 必填，内部 `<BaseDialog.Close render={children} />`）；`dialog/index.ts:1-7` 导出。参考没有独立的 DialogClose story/check，实际由 `Dialog.stories.tsx:27-36`、`Drawer.stories.tsx:58-63`、`game/AnimatedDialog.stories.tsx:25-27` 使用，测试见 `Dialog.test.tsx:117-138`、`Drawer.test.tsx:43-62`、`AnimatedDialog.test.tsx:223-242`；`dialog.check.ts:15-23` 只验证焦点落在第一个 DialogClose 子按钮，`:73-76` 验证 Esc 回焦。当前：`src/components/overlay/DialogClose.vue:12-19`，`RekaDialogClose as-child` 包一个默认插槽。
- 总体差距：轻微
- 一句话：两边都是无自绘外观的“把关闭请求合并到唯一子元素”的包装；默认点击关闭、键盘、ARIA 与动画路径静态等价，焦点回收仍需浏览器确认；差距集中在单子元素 API 约束、几处回归测试缺失，以及表单示例把“保存”简化成纯关闭。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 子元素数量和类型没有约束 | `Dialog.tsx:197-200` 的 `DialogCloseProps.children` 是必填 `ReactElement<Record<string, unknown>>`；`:203-205` 用 `render={children}` 把关闭行为合并到这一个元素 | `DialogClose.vue:12-19` 没有 `defineProps`、没有插槽类型，`<slot />` 可空、可多根；Reka 的 `Slot` 只把 attrs 合并到第一个非注释子节点，其余节点原样渲染（`reka-ui/dist/Primitive/Slot.js:11-28`） | 正常的“一个按钮包一层”无影响；传空或传入多个根节点时，当前会静默无动作或只有第一个子节点会关闭，参考在 TypeScript 编译期就会拒绝。调用方很难发现写错 | 轻微 |
| 2 | 子按钮自己的 click 没有回归测试 | `Dialog.test.tsx:117-138` 明确断言：点击 `取消` 既调用子按钮的 `onCancel`，又关闭弹窗 | `Dialog.test.ts:36-41` 只在 footer 挂了一个 DialogClose；`:83-94` 只验证默认焦点，没有点击；当前没有 `DialogClose.test.ts`。静态上 Reka 用 `mergeProps(attrs, child.props)` 合并事件（`Slot.js:17`），行为大概率正确 | 默认路径大概率正确；一旦依赖升级或父级改动改变事件合并顺序，子按钮自己的保存/统计回调可能被吞，当前没有测试能发现 | 轻微 |
| 3 | 抽屉里的 DialogClose 关闭没有测试 | `Drawer.test.tsx:43-62` 点击 DialogClose 内的 `完成`，断言 `onOpenChange(false)` 且抽屉被移除 | `Drawer.test.ts:62-76` 只渲染 footer 并断言文字 `完成`；`:49-59` 只测标题带的关闭图标 | 参考明确覆盖“抽屉 footer 用 DialogClose 关闭”；当前只能靠 Dialog 测试间接推断，Drawer 侧回归无保护 | 轻微 |
| 4 | AnimatedDialog 的关闭否决没有 DialogClose 集成测试，示例也没有展示 | `AnimatedDialog.test.tsx:36-38` 在正文使用 DialogClose；`:223-242` 断言 `onClose` 返回 false 时保持打开、返回 true 才关，且 `keepMounted` 保留输入；`game/AnimatedDialog.stories.tsx:25-27` 同样使用 DialogClose | `DialogClose.vue:17` 走 Reka 根上下文；`AnimatedDialog.vue:189-193` 把 `update:open` 接到 `handleOpenChange`，`:170-173` 再走 `requestClose(false)`，`:131-151` 执行 `onClose` 守卫。静态路径应当等价，但 `AnimatedDialog.test.ts:22-67` 只测标题带关闭，`AnimatedDialog.demo.vue:38-43,71-82` 改用插槽 `{ close }`，未展示 DialogClose | 如果否决链路在依赖升级或重构中断，用户点“保存/取消”可能绕过未保存确认；参考明确保证，当前没有测试 | 轻微 |
| 5 | 表单示例把保存动作简化成纯关闭 | `Dialog.stories.tsx:104-110` 的 WithForm 只有“取消”包 DialogClose；“保存”是普通 Button + `setOpen(false)`，先执行保存逻辑 | `Dialog.demo.vue:90-91` 把“保存”也包进 DialogClose，没有保存处理 | 示例读者会以为主行动应直接包 DialogClose，复制到真实表单时会在保存前关闭，丢掉输入或中断请求 | 轻微 |

项目完整性提示：当前 `src/components/overlay/` 只有 `DialogClose.vue`，没有 `DialogClose.demo.vue` / `DialogClose.test.ts`，`scripts/audit.mjs:43-44` 会给出提示。参考也没有独立的 DialogClose story/check，只有父级故事和测试，所以这不是参考行为差距，只是本项目自身“每个组件有 demo/test”的完整性问题。

##### 已对齐（非差距）
- 图标/排版/尺寸/间距/圆角/颜色：参考 DialogClose 直接渲染 child（`Dialog.tsx:203-205`），没有 class、style 或图标；当前 `as-child` 同样不产生包裹节点（`DialogClose.vue:16-20`）。所以这一层没有可比的图标、字号、尺寸、间距、圆角或颜色。所在 footer 的排版由 Dialog/Drawer 父组件负责，不在本组件内。
- 动效：参考 DialogClose 本身没有 transition/animation；当前也没有。弹窗/抽屉的进出场在父组件（`Dialog.tsx:119-122`、`Dialog.vue:225-234`），点击 DialogClose 不额外播放动画。
- 切换/状态：两边都是无状态的关闭请求，不维护 open；受控/非受控由根组件处理。参考 `BaseDialog.Close` 的 `handleClick` 读取根的 open 并 `setOpen(false)`；当前 Reka `DialogClose` 调 `rootContext.onOpenChange(false)`（`reka-ui/dist/Dialog/DialogClose.js:29-35`），Reka 根把 false 写到 open（`reka-ui/dist/Dialog/DialogRoot.js:61-63`）。默认路径行为等价。
- 键盘/ARIA：两边都不额外加 `aria-*`，可访问名称来自子按钮文本；原生按钮的 Enter/Space 由浏览器处理。参考 Base UI 的 `useButton` 默认给原生按钮补 `type="button"`；当前 Reka DialogClose 也补 `type="button"`（`DialogClose.js:29-35`），`asChild` 合并时子元素自己的 `type` 可以覆盖（`Slot.js:17`），没有静态差异。
- 图标位置：参考的 24px 关闭图标在标题带（`Dialog.tsx:148-150`），不属于 DialogClose；当前标题带图标在 `Dialog.vue:141-143`，同样不属于 DialogClose。不要拿它评判本组件。
- 子事件合并：参考测试证明子按钮的 `onClick` 会保留并执行；当前 Reka `Slot` 用 `mergeProps` 合并（`Slot.js:17`），静态上也会保留，但没有测试。
- 弹窗/抽屉/AnimatedDialog 根：当前三者都用 Reka `DialogRoot`（`Dialog.vue:115`、`Drawer.vue:105`、`AnimatedDialog.vue:189`），所以同一个 DialogClose 能注入三种容器；参考也把 DialogClose 用于 Dialog、Drawer、AnimatedDialog。结构等价。

##### 需浏览器确认
- 点击 footer 里的 DialogClose 后，焦点是否回到触发按钮：参考 check 只覆盖 Esc 回焦（`dialog.check.ts:73-76`），没有 footer 点击的 browser check；当前也没有浏览器测试。需在 Dialog 和 Drawer、亮/暗主题各点一次。
- AnimatedDialog 中 DialogClose + `onClose` 返回 false/true、`keepMounted` 的链路：静态上应走 `requestClose`，但没有测试或浏览器验证；需确认点“保存”不会绕过否决。
- 子按钮是 `Button` 且 `loading`/`disabled` 时：参考把关闭 handler 作为 child 的 `onClick` prop，子组件可以先拦截（`Button.tsx:356-361`）；当前 `asChild` 把 handler 合并到子元素，依赖原生 disabled 或子组件 `stopImmediatePropagation`（当前 Button 在 `Button.vue:106-110` 有该保护）才能拦住。需实测“加载中的主行动包 DialogClose”是否会提前关窗。
- 360px 窄屏 footer 两个 DialogClose 按钮换行：DialogClose 本身无节点，理论上与参考一致；仍建议在整窗截图里确认没有因为 `as-child` 产生额外 inline 包裹。
- 真实读屏：footer 按钮的可访问名称是否完整（子按钮文本/图标混排时）；两边都不由 DialogClose 提供 label。

##### 复核
- 已检查的变体/状态：Dialog footer 的取消/主行动/危险行动/长内容/表单；Drawer footer 的重置/应用；AnimatedDialog 的 DialogClose + 关闭否决 + keepMounted；受控/非受控；单子元素/空/多根边界；`disabled`/`loading` 子按钮。
- 参考文件：`Dialog.tsx:197-205`、`dialog/index.ts:1-7`、`Dialog.stories.tsx:27-36,104-110`、`Dialog.test.tsx:117-138`、`dialog.check.ts:15-23,73-76`、`Drawer.test.tsx:43-62`、`Drawer.stories.tsx:58-63`、`AnimatedDialog.test.tsx:36-38,223-242`、`game/AnimatedDialog.stories.tsx:25-27`；上游 `@base-ui/react@1.9.0` 的 DialogClose 默认原生 button、`type="button"`、`open` 检查（`packages/ui/package.json:77`）。
- 当前文件：`DialogClose.vue:12-19`、`Dialog.vue:115,141-143`、`Drawer.vue:105,132-134`、`AnimatedDialog.vue:131-151,170-173,189-193`、`Dialog.test.ts:36-41,83-94`、`Drawer.test.ts:62-76`、`AnimatedDialog.test.ts:22-67`、`Dialog.demo.vue:90-91`、`AnimatedDialog.demo.vue:38-43,71-82`、`src/types/props.ts:110`。
- 未覆盖：无独立 demo/截图；真实浏览器焦点、触摸、读屏；非原生子元素（div/a）和第三方组件作为 child；`keepMounted` 关闭状态下隐藏按钮被程序点击的边界。当前没有 `DialogClose.test.ts`，`scripts/audit.mjs:43-44` 会提示缺 demo/test。


</details>

<a id="audit-overlay-drawer"></a>

### overlay / Drawer

- 总体：**严重**
- 差距：1 严重 / 2 中等 / 1 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/overlay/Drawer.md`

<details>
<summary>展开 Drawer 的完整审计</summary>

#### Drawer

##### 结论
- 参考对应：`packages/ui/src/components/drawer/Drawer.tsx`（Base UI Drawer）；故事 `apps/docs/stories/Drawer.stories.tsx`；无 Drawer 专属 check，`dialog.check.ts` 与 `motion.check.ts` 含抽屉覆盖。
- 总体差距：严重
- 一句话：尺寸、排版、图标、标题带、行动区与进出场参数基本对齐，但参考"整块可朝来向划走"的核心交互完全缺失，底部把手只是装饰；另有 `initialFocus/finalFocus` API 与 `title` 必填的 ARIA 约束未对齐。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 三个方向都不能拖动关闭（右/左/下），底部把手不可拖 | `Drawer.tsx:44` "都可以朝来的方向划走"；`:62-66` 定义 `swipeDirection: right/left/down`；`:129` 传给 `BaseDrawer.Root`；`Drawer.stories.tsx:113` "可以向下划走" | `Drawer.vue:104-156` 模板只有 `DialogRoot/Portal/Content`，无任何 pointer/touch 监听；`:128` 的 `ef-drawer__handle` 只是 `span`；`Drawer.demo.vue:88` 仍写着"可以向下划走" | 用户会按参考习惯去拖底部把手或侧边抽屉，抽屉纹丝不动；文档与演示文案承诺了不存在的手势 | 严重 |
| 2 | 拖动过程缺少跟手位移、遮罩联动变淡、拖动中过渡归零与禁止选中 | `Drawer.tsx:84-90` 用 `--drawer-swipe-movement-x/y` 让面板跟手；`:133-138` 遮罩 `opacity-[calc(1-var(--drawer-swipe-progress,0))]` 且 `data-swiping:duration-0`；`:155` 面板 `data-swiping:duration-0 data-swiping:select-none`；`:140-145` 用全屏 `Viewport overflow-hidden` 裁住拖动中的面板 | `Drawer.vue:233-256` 只有固定 keyframes 进出场；`:162-175` 遮罩按固定 scrim 渐隐，与拖动无关；`:177-263` 无 `data-swiping`、无 swipe 变量、无 viewport 包裹 | 即便后续补上手势，也缺少参考的"面板贴着手走、遮罩随手势变淡、松手前后不迟滞"的反馈；拖动中文字还可能被选中 | 中等 |
| 3 | 未提供 `initialFocus` / `finalFocus` 入口，焦点策略写死 | `Drawer.tsx:53-56` 暴露 `initialFocus`、`finalFocus`；`:148-149` 传给 Popup，`finalFocus` 默认回触发按钮 | `Drawer.vue:20-37` 的 `DrawerProps` 没有这两个 prop；`:96-101` 只在 `open-auto-focus` 里固定找正文第一个可聚焦元素 | 默认焦点行为与参考一致，但使用方无法指定"打开时聚焦搜索框""关闭后回到某个按钮"；API 与参考不齐 | 轻微 |
| 4 | `title` 可为空，缺省时对话框没有可访问名称 | `Drawer.tsx:34` `title: ReactNode` 为必填；`:176-178` 始终渲染 `BaseDrawer.Title` | `Drawer.vue:22` `title?: string` 可选；`:81` `hasTitle` 允许无标题；`:129` `v-if="hasTitle"` 才渲染 `DialogTitle` | 不传 `title` 且不传标题插槽时，读屏只报"对话框"，听不到这是哪个抽屉；Reka 也会给出缺 Title 的开发警告 | 中等 |

##### 需浏览器确认
- 快速反复开关、进场中途按 Esc：参考用 `transition-[translate]`（`Drawer.tsx:155`）可从当前位置反向，当前用两套 keyframes（`Drawer.vue:233-256`），可能出现先跳回全开再退场的闪跳。需录屏或看 `translate` 采样确认。
- 360px 窄屏打开时：参考靠全屏 `Viewport overflow-hidden`（`Drawer.tsx:140-145`）兜住移出屏幕的面板，当前直接平移 `position: fixed` 面板且无裁剪层；是否产生横向滚动或 1px 抖动，需量 `document.documentElement.scrollWidth`。
- 正文没有任何可聚焦元素时的焦点落点：当前 `onOpenAutoFocus`（`Drawer.vue:96-101`）直接 `return`，参考在无内容焦点时交还默认行为、落到标题带关闭按钮（`Drawer.tsx:148` + `initial-focus.ts:12-18`）。需键盘实测是否一致。
- 标题带斜纹、关闭按钮 hover 90° 与 active 色、`accent` 4px 边在亮/暗主题下的实际观感，需与参考故事截图逐像素比对。
- 强制色彩模式下 `accent` 边色：参考由 `forced-colors:border` 接管（`overlay-style.ts:26-28`），当前显式写 `Highlight`（`Drawer.vue:258-262`）；需模拟 forced-colors 确认是否出现可见色差。

##### 复核
- 已检查的变体/状态：右/`md` 默认、左/`sm`、底部、`accent`、有/无 description、有/无 footer、受控/非受控、`data-theme` 继承、打开/关闭动效；参考 6 个故事（Playground、Filters、LeftNavigation、BottomSheet、Open、OpenBottom）、`Drawer.test.tsx`、`dialog.check.ts:133-190`、`motion.check.ts:169-214`。
- 对齐确认：宽度 320/400/480（`Drawer.tsx:74-78` ↔ `Drawer.vue:189-218`）、底部 `85dvh`、头部 48px + 左右 `3rem/1rem`、底部把手 2×0.25rem/顶部 0.375rem、标题 20px/1.2/400、正文与行动区 `1rem`/`0.75rem` 间距、24px Close 路径、40px 关闭热区、hover 90°、`300ms ease-out` 进出场、遮罩 50%/70% 均一致。
- 未覆盖：真实触摸拖拽（当前无实现）、Safari 手势、真实读屏、像素级截图；当前 `Drawer.test.ts` 只覆盖打开、关闭图标、底部 accent/footer，未覆盖 Esc 焦点回归、主题继承、左右尺寸与进出场，静态上依赖 Reka 默认行为。


</details>

<a id="audit-overlay-dropdownmenu"></a>

### overlay / DropdownMenu

- 总体：**中等**
- 差距：0 严重 / 0 中等 / 0 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/overlay/DropdownMenu.md`

<details>
<summary>展开 DropdownMenu 的完整审计</summary>

#### DropdownMenu

> 参考根：`C:/Users/Kernyr/AppData/Local/Temp/opencode/reference-endfield`
> 当前根：`C:/Users/Kernyr/Projects/endfield-ui`

##### 结论
- 参考对应：`packages/ui/src/components/dropdown-menu/`（`DropdownMenu.tsx`、`menu-style.ts`、`MenuCheck.tsx`）+ `apps/docs/stories/DropdownMenu.stories.tsx` + `apps/docs/browser-checks/menu.check.ts`、`focus-ring.check.ts`、`inverse.check.ts`
- 总体差距：中等
- 一句话：视觉骨架已经基本 1:1（面板顶部强调条与三角、160px 最小宽、36px 行高、分组/单选/复选/子菜单、strong 黄底当前项都对得上），实质差距集中在禁用项的键盘可达性、禁用态被 tone/current 覆盖、子菜单没有继承 `data-choice`，以及演示覆盖不完整。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 禁用项被方向键 / Home / End 跳过，键盘走不到 | `apps/docs/browser-checks/menu.check.ts:20-43` 明确要求 ArrowDown 依次走到“移动到…”这个禁用项；`packages/ui/src/components/dropdown-menu/DropdownMenu.test.tsx:105-125` 注明“禁用项仍然能被方向键走到（读屏要能读到它）” | `src/components/overlay/DropdownMenuItem.vue:14` 明说“禁用项由 Reka 移出键盘导航”；`node_modules/reka-ui/dist/Menu/MenuContentImpl.js:208-213` 的方向键集合用 `:not([data-disabled])` 过滤 | 键盘和读屏用户无法在菜单里落到禁用项，读不到“移动到…”这类被禁用的操作；Home/End 与参考的落点也不同 | 中 |
| 2 | 禁用态颜色被 `danger` / `strong` 当前项覆盖 | `packages/ui/src/components/dropdown-menu/menu-style.ts:42-46` 的 `data-disabled:text-ink-disabled` 是变体选择器，压过 `DropdownMenu.tsx:170-175` 的 `text-danger`；同理 `menu-style.ts:61-65` 的 `text-on-action` 也压不过 disabled | `src/components/overlay/_overlay-shared.scss:157-159` 的禁用色与 `src/components/overlay/DropdownMenuItem.vue:92-94` 的 danger 色同特异性，danger 规则在后；`_overlay-shared.scss:188-196` 的 strong 当前项同理压过禁用色，`DropdownMenuRadioItem.vue:79-81` 直接套用 | 禁用的危险项仍显示红色，看起来可以点；“禁用组里已选中的单选项”在 strong 面板里仍是深色 on-action 文字，缺少禁用提示 | 低 |
| 3 | 子菜单面板没有继承 `data-choice`，菱形复选在子菜单里退回方块 | `packages/ui/src/hooks/usePortalScope.ts:59-62` 会把 `data-choice` 抄到 Portal 容器；`packages/ui/src/components/dropdown-menu/DropdownMenu.tsx:393,408-423` 的子菜单 Portal 使用同一个 `portalRef` | `src/components/overlay/DropdownMenuSub.vue:44-47` 只取 `theme`，`:65-72` 的 `SubContent` 只带 `data-variant` / `data-theme`，没有 `data-choice`；主面板在 `DropdownMenu.vue:100-103` 是带了的 | 页面处于 `data-choice="diamond"` 时，主菜单勾选是菱形，子菜单里的复选项又变回方块，同一套菜单出现两种勾选记号 | 低 |
| 4 | 子菜单进场位移只处理左右，翻到上下时没有 4px 位移 | `packages/ui/src/lib/motion.ts:8-15` 的 `enterFromSide` 覆盖 top/bottom/left/right；`menu-style.ts:31` 让子面板也套用这套类 | `src/components/overlay/DropdownMenuSub.vue:106-112` 只定义了 `data-side="left" / "right"` 的 `--ef-sub-shift-x`，没有 top/bottom 的 `--ef-sub-shift-y` | 子菜单被强制或翻转到触发项上方/下方时只淡入，不从触发那一侧挪进来，和主面板动效不一致 | 低 |
| 5 | 进出场用 keyframes，不是参考的 `transition` + `starting-style`，中断时不能反向 | `packages/ui/src/components/dropdown-menu/menu-style.ts:24-34` 明确“淡入 200ms、位移 300ms，两个时长、两条缓动按属性一一对应”，位移只写在起点；`lib/motion.ts:5` 同位移只写在 `data-starting-style` | `src/components/overlay/DropdownMenu.vue:139-153,168-172` 和 `DropdownMenuSub.vue:91-113` 用 `animation` + `@keyframes`；关闭时重新起一段 fade-out | 打开到一半立刻关闭、或快速连点时，位移会瞬间归零/重新起播，参考是沿当前进度平滑折返；快速开合的手感更硬 | 低 |
| 6 | 无标签单选组也会套 `role="group"` 并写一个指向不存在元素的 `aria-labelledby` | `packages/ui/src/components/dropdown-menu/DropdownMenu.tsx:250-279`，无 `label` 时第 270-271 行直接返回 `RadioGroup`，不包 `Group` / `GroupLabel` | `src/components/overlay/DropdownMenuRadioGroup.vue:58-68` 无条件套 `RekaDropdownMenuGroup`，Label 却是 `v-if`；`node_modules/reka-ui/dist/Menu/MenuGroup.js:26-29` 的 Group 总是写 `aria-labelledby` 到生成的 id | “语言”这类没有小标题的单选菜单（参考故事和当前 demo 都有）会暴露一个悬空的 `aria-labelledby`，读屏只报“组”而没有组名 | 低 |
| 7 | 演示触发图标不是参考的“更多”三小方块 | `apps/docs/stories/DropdownMenu.stories.tsx:19,45-47` 用 `MoreIcon`；`apps/docs/stories/_shared/ResourceIcons.tsx:20-28` 的 MoreIcon 是三个小方块 | `src/components/overlay/DropdownMenu.demo.vue:19,41` 用 `Menu`；`src/icons/Menu.ts:5` 是三条横线 | 演示首屏的触发按钮看起来像汉堡菜单，不像“更多操作”，和参考故事的视觉语义不同 | 低 |
| 8 | 演示缺参考的打开态与完整 strong 组合 | `apps/docs/stories/DropdownMenu.stories.tsx:130-170` 的 ViewOptionsStrong 复用完整 viewOptions（分组标题、禁用复选、分隔线、普通项）；`:172-215` 另有 Open / OpenStrong / OpenViewOptions 三个 `defaultOpen` 截图态 | `src/components/overlay/DropdownMenu.demo.vue:134-147` 的 strong 视图只有两个复选项和一个子菜单；整个 demo 没有 `default-open` 态 | 无法在演示站直接核对打开后的强调条、首行三角、strong 面板的分组标题/禁用项/分隔线；视觉回归少了一组参考明确的截图目标 | 低 |

##### 需浏览器确认
- 面板顶部强调条与三角的像素位置：参考 `menu.check.ts:236-301` 逐点检查 3px 条、8×4 三角、中心距左 32px、探进首行 2px，以及首行 hover 底是否盖住三角。当前 `_overlay-shared.scss:94-114` 的数值一致，但需要实际截图确认裁切与滚动时是否被 `overflow-y: auto` 影响。
- 子菜单首行是否与触发项对齐、右侧放不下时是否翻到左边、hover 打开与 300ms grace area：参考 `menu.check.ts:150-210`；当前 `DropdownMenuSub.vue:65-76` 用 `side-offset=2`、`align-offset=-5`，静态值对得上，但未在浏览器量过。
- 焦点环：普通项 2px 内缩、strong 面板当前项换成 `--ef-on-action` 且内缩 4px、高对比模式下当前项左缘系统色竖条。参考 `focus-ring.check.ts:203-241`、`DropdownMenu.test.tsx:211-314`；当前 `_mixins.scss:18-24`、`_overlay-shared.scss:188-208` 静态一致，需要 computed style / 截图确认。
- 键盘打开后焦点是否落在第一项、指针打开后是否先落在面板、Esc 关闭后是否回到触发按钮、按首字母跳转、空格切换复选：参考 `menu.check.ts:20-61,133-148`；当前依赖 Reka 的 `MenuContentImpl` / `RovingFocusGroup`，代码路径存在，但项目测试没有覆盖。
- 局部主题继承：触发按钮在 `data-theme="dark"` 或 `inverse` 区域里时，plain 面板是否取到实际主题；参考 `DropdownMenu.test.tsx:338-351`、`inverse.check.ts:183-200`；当前 `overlay-style.ts:64-104` 有 `sync()`，但子菜单只在挂载时取一次主题。
- 视口贴边：触发按钮贴近右/下边缘时的翻转与 `max-height`；参考 `menu.check.ts:104-123`；当前依赖 Reka Popper 的 `avoidCollisions` 默认值，未实测。
- 亮/暗/反色和 900px 窄屏下的实际观感，尤其是 strong 面板的黄底当前项与禁用项组合。

##### 复核
- 已检查的变体/状态：`plain` / `strong`；`side` 四向与 `align` start/center/end；触发插槽（IconButton / Button + ChevronDown）；分组标题；`icon-start` / `end` / Kbd / 禁用 / `href` 链接 / `tone="danger"`；单选当前项（plain 浅灰底 + 3px 左条，strong 黄底墨字）；复选未选/已选/禁用/菱形；子菜单打开高亮、右箭头、`side-offset=2`、`align-offset=-5`、strong 继承；分隔线；hover 高亮；内缩焦点环；高对比模式分支；进出场动效；demo 与测试文件。
- 已对齐的静态值：面板 `min-width 10rem`、`border 1px`、`py 1rem/4px`、`shadow-sm`、顶部 50% 强调条 + 32px 三角裁切；菜单项 `min-height 2.25rem`、`padding .375rem .75rem`、`gap .5rem`、14px 字；行尾 `ml 1rem`、12px、secondary；组标题 `8px 12px 4px`、12px、tertiary；分隔线 1px + 4px 上下边距；图标 16px、箭头 10px、勾 10px/4px 线宽。
- 已知微差但未单列（视觉影响 < 1px）：组标题当前 `line-height:1.25`（15px），参考 Tailwind `text-xs` 约 16px；菜单项当前 `line-height:1.4`（19.6px），参考 `text-sm` 约 20px。两者都被固定行高/最小高度吸收，未观察到布局影响。
- 文档备注：`DropdownMenu.vue:10-14` 的文件头示例把分隔线和危险项写在 `<DropdownMenuGroup>` 内，参考故事在 Group 外（`stories:21-34`）；`DropdownMenuSub.vue:13-18` 把“文字左侧的图标”注释挂在 `disabled` 上，且没有 `iconStart` prop，只能用 `#icon-start` 插槽。两者不影响运行时。
- 未覆盖：未启动 dev server / Storybook，未运行 vitest 或浏览器 check；未检查 RTL、`inline-start` / `inline-end`、触摸设备、屏幕阅读器实际播报、受控 `open` 在打开期间被外部关闭的边界；未对 8 条差距做修复验证。


</details>

<a id="audit-overlay-dropdownmenucheckboxitem"></a>

### overlay / DropdownMenuCheckboxItem

- 总体：**中等**
- 差距：0 严重 / 1 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/overlay/DropdownMenuCheckboxItem.md`

<details>
<summary>展开 DropdownMenuCheckboxItem 的完整审计</summary>

#### DropdownMenuCheckboxItem

##### 结论
- 参考对应：`packages/ui/src/components/dropdown-menu/DropdownMenu.tsx:323-366`（组件）、`MenuCheck.tsx:16-45`（行首方格）、`menu-style.ts:42-49`（行度量与悬停）；故事 `apps/docs/stories/DropdownMenu.stories.tsx:130-170`、`:202-215`；浏览器检查 `apps/docs/browser-checks/menu.check.ts:20-53`、`:133-156`；设计说明 `docs/design/components/overlay.md:174,176`。
- 总体差距：中等。
- 一句话：16px 方格、2px 描边、10px/4 对勾、12px 菱形、200ms 换色、36px 行高、8px 间距、strong/forced-colors 都与参考逐值对齐；实际差距只有禁用项被 Reka 跳过方向键（父级 `DropdownMenu.md` #1 同根因），以及 `data-checked` 挂载点、单 class 定制、strong 演示覆盖三处轻微差异。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 禁用复选项被方向键跳过，键盘和读屏无法停在禁用项上 | `apps/docs/browser-checks/menu.check.ts:20` 写明“方向键循环（禁用项也走得到）”；`:35-43` 的 `walk` 断言 `ArrowDown` 会停在 `menuitem:移动到…`，`:38` 注释“禁用项读屏要能读到”；`:153-156` 的子菜单用例按“缩略图 → 紧凑行距 → 按类别分组（禁用）→ 导出为”走三步；`docs/design/components/overlay.md:174` 同要求；故事 `DropdownMenu.stories.tsx:135` 的 `按类别分组` 就是禁用复选项 | `DropdownMenuCheckboxItem.vue:62` 把 `disabled` 交给 Reka；Reka `MenuItemImpl.js:82-83` 输出 `aria-disabled` / `data-disabled`；但 `MenuContentImpl.js:212` 的方向键候选集是 `[data-reka-collection-item]:not([data-disabled])`，`:216-226` 用它导航，禁用项永远不在 ↑/↓ 的候选里（Home/End 复用同一份 `itemsArray`）。当前演示的禁用项在 `DropdownMenu.demo.vue:123` | 键盘用户在“紧凑行距”之后按 ↓ 会直接跳到“导出为”，看不到也听不到“按类别分组”；参考会让焦点停在它上面并朗读“不可用”。这是 Reka 基元的行为，父级菜单的所有禁用项都受影响，不是本组件的方格样式问题 | 中等 |
| 2 | `data-checked` 挂在内部 16px 方块上，而不是参考的 16px 定位盒 | `MenuCheck.tsx:19-23` 把 `aria-hidden="true"` 和 `data-checked` 同时挂在外层 `flex size-4` 定位盒；`:24-38` 的内层才是画方格/对勾的 16px 方块；`DropdownMenu.test.tsx:383-386` 在条目内查 `[data-checked]` 确认勾选 | `DropdownMenuCheckboxItem.vue:67-70` 外层 `.ef-menu-item__check` 只有 `aria-hidden`，`data-checked` 在内层 `.ef-menu-item__check-box`；`DropdownMenu.test.ts:108` 也按 `.ef-menu-item__check-box[data-checked]` 断言。同项目的 `SelectItem.vue:55-59`、`Combobox.vue:578-582` 都把 `data-checked` 挂在外层，和参考一致 | 视觉完全一样；但消费者或测试按参考的 `[aria-hidden="true"][data-checked]` 选定位盒会找不到，按 `[data-checked] > span` 选内层也会落空；直接给 `[data-checked]` 涂底色时，参考涂在被内层盖住的定位盒上，当前涂在方块本身，效果不同。DOM 契约与参考、与兄弟组件不一致 | 轻微 |
| 3 | 消费者传单个 utility class 不能覆盖默认排版 | 参考 `DropdownMenu.tsx:357` 用 `cn(menuItem, menuItemHover, className)`；`packages/ui/src/lib/cn.ts:35-36` 是 tailwind-merge，`className="px-6"` / `min-h-11` / `text-base` 会合并掉默认的 `px-3` / `min-h-9` / `text-sm` | 当前 `DropdownMenuCheckboxItem.vue:66` 只是 `class="ef-menu-item ef-menu-item--check"`，`$attrs` 的 class 也落在同一个 span 上（`:59`）；scoped 样式编译成 `.ef-menu-item[data-v-…]`（`:87-93`，特异度 0,2,0），消费者单个 `.px-6` / `.min-h-11` / `.text-base`（0,1,0）压不过默认值 | 组件库使用方想单独调某一项的左右内边距、最小高度或字号时，参考一行 class 就够，当前必须写内联 `style` 或更高特异度选择器；默认外观不受影响 | 轻微 |
| 4 | `strong` 深色面板演示没有禁用复选项 | `DropdownMenu.stories.tsx:130-145` 的 `viewOptions` 含一个 disabled 的 `DropdownMenuCheckboxItem`（文案“按类别分组”，`:135`）；`:159-170` 的 `ViewOptionsStrong` 复用同一组内容，所以深色故事会展示禁用方格和禁用文字 | `DropdownMenu.demo.vue:134-147` 的 `variant="strong"` 演示只有已选/未选两项，没有 disabled；`ContextMenu.demo.vue:76-88` 的 strong 右键菜单同样没有禁用复选项 | 深色面板下禁用方格（`#626262` 边/字、`#000` 底）的实际对比度和“已选但禁用”的灰勾没有在演示页出现，回归时肉眼不容易发现；组件本身状态正确。父级 `DropdownMenu.md` #8 已总括演示覆盖，本条只保留与本组件禁用态有关的部分 | 轻微 |

##### 非缺口差异
- 方格本体：参考 `MenuCheck.tsx:26-42` 的 `size-4`、`border-2`、`Check size={10} strokeWidth={4}`、`choice-diamond:size-3` / `rotate-45`、`choice-diamond:hidden`；当前 `DropdownMenuCheckboxItem.vue:95-126` + `_overlay-shared.scss:210-236` 是 1rem、2px、10px/4、0.75rem/45deg、`svg { display:none }`，逐值一致。
- 动效：参考 `MenuCheck.tsx:26` 只给方格 `transition-colors`（`--duration-fast` / `ease-standard`），复选项没有独立的进场/退场；当前 `_overlay-shared.scss:221-223` 只对 background-color / border-color / color 做 200ms `ease`；参考的 `transition-colors` 还列了 text-decoration-color / fill / stroke，但方格的可见属性只有这三项（对勾的 stroke 跟随 currentColor），可见效果相同。复选项随菜单面板整体进出。
- 状态色：参考 `MenuCheck.tsx:28-37` 的未选 `border-line-strong bg-surface-sunken`、已选 `border-surface-inverse bg-surface-inverse text-accent-ink-inverse`、禁用 `border-ink-disabled bg-surface-sunken text-ink-disabled`、菱形禁用 `bg-ink-disabled`、forced-colors 的 `Highlight` / `HighlightText` / `GrayText`；当前 `DropdownMenuCheckboxItem.vue:104-110,149-165` + `_overlay-shared.scss:210-236` 使用同一组令牌，强面板下 `_tokens.scss:111,113,118,122,130` 与参考 `theme.css:113,115,120,124,131` 同值（`#000` / `#fafafa` / `#626262` / `#626262` / `#6b5d00`）。
- 行度量：参考 `menu-style.ts:42-46` 的 `min-h-9`、`px-3 py-1.5`、`gap-2`、`text-sm`、`cursor-default`、`select-none`、`data-disabled:text-ink-disabled`，`menuItemHover` 的 `data-highlighted:bg-ink/5`，`focusRingInset`；当前 `_overlay-shared.scss:142-164` 是 `2.25rem`、`0.375rem 0.75rem`、`0.5rem`、`var(--ef-text-sm)`、`line-height:1.4`、`cursor:default`、`user-select:none`、禁用色、`color-mix(in srgb, var(--ef-ink) 5%, transparent)`、内缩 2px 焦点环，全部对齐。行尾 `ml-4` / `text-xs` / `text-ink-secondary` 也与当前 `DropdownMenuCheckboxItem.vue:136-147` 对上（行高微差见下）。
- 切换与关闭：参考默认 `closeOnClick = false`（`DropdownMenu.tsx:344`），复选项默认不关菜单；`DropdownMenu.tsx:356` 把 `closeOnClick` 交给 Base UI。当前 `DropdownMenuCheckboxItem.vue:49-53` 在 `onSelect` 里仅当 `closeOnClick` 为 true 才放行，Reka `MenuItem.js:41-52` 会检查 `defaultPrevented` 再决定是否关闭，`MenuCheckboxItem.js:50-54` 切换 `modelValue`；空格切换、菜单保持打开的路径与参考 `menu.check.ts:133-148` 一致，回车走同一 `MenuItem` 的 Enter 分支（静态判断）。
- ARIA：参考把 `role="menuitemcheckbox"`、`aria-checked` 交给 Base UI，方格外层 `aria-hidden="true"`（`MenuCheck.tsx:19-23`）；Reka `MenuCheckboxItem.js:47-49` 同样输出 `role="menuitemcheckbox"`、`aria-checked`、`data-state`，当前 `DropdownMenuCheckboxItem.vue:57-77` 的 `as-child` 把属性落在根 span 上；读屏可读的勾选状态一致。
- 菱形：参考 `MenuCheck.tsx:10-13,26,32,41`；当前 `DropdownMenuCheckboxItem.vue:112-126` 的尺寸、旋转、隐藏对勾、实心/禁用实心、forced-colors 均对齐；主面板和右键菜单通过 `DropdownMenu.vue:102` / `ContextMenu.vue:89` 的 `data-choice` 传播（`overlay-style.ts:97`）能生效。子菜单内的复选项会退回方形，根因在 `DropdownMenuSub` 未带 `data-choice`，已由父级 `DropdownMenu.md` #3 记录，不在本组件重复计。
- 已知微差（未列入差距表）：参考行尾 `text-xs` 带 `line-height:1.25`（`theme.css:317-318`，12px 字 / 15px 行），当前 `.ef-menu-item__end` 只设 `font-size: var(--ef-text-xs)`，继承 `_overlay-shared.scss:151` 的 `1.4`（12px 字 / 16.8px 行）。单行时被 36px 最小行高吸收，几乎不可见；只有行尾文字折行时每行多约 1.8px，需浏览器量。
- 结构差异：参考条目根是 `<div>`（`DropdownMenu.tsx:358-360`），当前是 `<span class="ef-menu-item">`（`DropdownMenuCheckboxItem.vue:66`）；当前 `_overlay-shared.scss:143-145` 的 `display:flex` 加 `DropdownMenuCheckboxItem.vue:91-93` 的 `width:100%` 让布局与块级 div 相同，标签/行尾都不放块级内容时无视觉差异，但作为 API 不如 div 宽松。
- Prop 差异：参考 `end?: ReactNode`（`DropdownMenu.tsx:332`），当前 `end?: string | number` 加 `#end` 插槽（`DropdownMenuCheckboxItem.vue:19-20,73-75`）；节点内容走插槽仍可实现，不算功能缺口。

##### 需浏览器确认
- 方格的光学居中与描边：10px 字形的 4px 描边放在 16px 方块、2px 边框内；12px 菱形旋转 45° 后的外接框约 16.97px，比 16px 定位盒每侧多约 0.5px（参考同一几何）。静态数值一致，但 1x/2x 下是否被裁切、视觉是否对齐需截图。
- 强面板/暗色主题的对比度：已选是 `#fafafa` 方块 + `#6b5d00` 对勾，禁用是 `#000` 底 + `#626262` 边/字 + 灰勾；令牌与参考同值，实际屏幕上的可读性需截图。
- 禁用项的键盘与读屏：Reka 源码已确定方向键候选排除 `[data-disabled]`，但当前没有禁用项的键盘用例；需在浏览器里确认 ↑/↓/Home/End 的落点，以及 NVDA/VoiceOver 对 `aria-disabled` 的朗读。
- 子菜单内的菱形复选：主面板/右键菜单已带 `data-choice`，`DropdownMenuSub` 没有；静态上会把 `data-choice` 丢失、复选项退回方形（父级 #3），在浏览器里确认实际渲染与主面板混用时的观感。
- 悬停/焦点/forced-colors 的实际像素：`ink/5` 悬停底、内缩 2px 焦点环、checked 的 `Highlight` 反转块、disabled 的 `GrayText`，静态选择器与令牌都对，但需要 computed style 或截图。
- 行尾折行：`end` 行高 1.4 vs 参考 1.25，只有在长文本/窄面板折行时可见；需要构造长 `end` 文本量一次。
- 单 class 定制：给 `DropdownMenuCheckboxItem` 传 `class="px-6"` 或 `class="min-h-11"`，确认 scoped 默认样式是否如静态推断那样压过消费者 class。

##### 复核
- 已检查的变体/状态：已选/未选、`defaultChecked`、受控 `modelValue` / 非受控、`disabled`、`end` 文本 / `#end` 插槽 / 空 end、`closeOnClick` 默认 false 与 true、plain / strong、亮色 / 暗色 / forced-colors、菱形、悬停 / 内缩焦点环、空格与回车切换、菜单不关闭、右键菜单中的复用；参考侧看了 `ViewOptions` / `ViewOptionsStrong` / `OpenViewOptions` 和 ContextMenu 故事。
- 参考测试对照：`DropdownMenu.test.tsx:361-397` 覆盖 `aria-checked` true/false、未选方格仍在、点击切换、菜单不关、禁用项点击不切换；`:316-336` 覆盖 forced-colors 方格；`:399-419` 覆盖受控复选；`menu.check.ts:133-148` 覆盖空格切换且菜单不关。当前 `DropdownMenu.test.ts:83-109` 只覆盖点击切换、v-model、菜单不关和 `.ef-menu-item__check-box[data-checked]` 选择器，`aria-checked`、空格、禁用点击、`closeOnClick=true` 没有锁；行为和 Reka 源码一致，但回归保护弱于参考。
- 集成：`DropdownMenu.demo.vue:121-124` 的普通面板同时展示已选、未选、禁用；`:141-142` 的 strong 面板展示已选、未选但缺禁用；`ContextMenu.demo.vue:59-64,81` 覆盖右键菜单的受控和默认勾选。`DropdownMenu.vue:101-102` / `ContextMenu.vue:88-89` 把 `data-theme` 与 `data-choice` 带进浮层，strong 与菱形路径成立。
- 未覆盖：未启动 dev server / Storybook，未做浏览器截图或运行浏览器 check；未用真实读屏验证禁用项朗读；未验证 RTL、竖排书写、触摸设备、`as` / 自定义元素渲染；未验证强制 `open` 被外部关闭、Esc 后焦点回触发按钮；本组件没有独立的 `.demo.vue` / `.test.ts`，由 DropdownMenu 的演示和测试覆盖；未实测长 `end` 文本折行和消费者单 class 覆盖。


</details>

<a id="audit-overlay-dropdownmenugroup"></a>

### overlay / DropdownMenuGroup

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/overlay/DropdownMenuGroup.md`

<details>
<summary>展开 DropdownMenuGroup 的完整审计</summary>

#### DropdownMenuGroup

> 参考根：`C:/Users/Kernyr/AppData/Local/Temp/opencode/reference-endfield`
> 当前根：`C:/Users/Kernyr/Projects/endfield-ui`

##### 结论
- 参考对应：`packages/ui/src/components/dropdown-menu/DropdownMenu.tsx:207-227`（`DropdownMenuGroup`）+ `menu-style.ts:68`（`menuGroupLabel`）+ `apps/docs/stories/DropdownMenu.stories.tsx:21-35,130-136`；清单无 browser-check。
- 总体差距：轻微
- 一句话：视觉规格逐项一致——12px 字号、15px 行高、三级墨色、`8/12/4px` 内边距、无图标/圆角/独立动效；差距只在 ARIA：标签没有像参考那样 `aria-hidden`，无标签组会留下悬空的 `aria-labelledby`，以及空字符串 `label` 会渲染一条空白标签。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 分组标签没有从辅助技术树隐藏，读屏可能把组名和标签文本各播报一次 | 参考用 `BaseMenu.GroupLabel`（`DropdownMenu.tsx:219-223`）；参考锁定的 `@base-ui/react@1.9.0` 中 `MenuGroupLabel` 固定输出 `{ id, 'aria-hidden': true }`（`https://cdn.jsdelivr.net/npm/@base-ui/react@1.9.0/menu/group-label/MenuGroupLabel.js`），参考测试仍能用组名查询到 group（`DropdownMenu.test.tsx:52`），说明隐藏后仍参与组命名 | `DropdownMenuGroup.vue:30` 用 `RekaDropdownMenuLabel`；`reka-ui@2.12.0` 的 `MenuLabel` 只登记 `id`，没有 `aria-hidden`（`node_modules/reka-ui/dist/Menu/MenuLabel.js:26-32`） | 组标签在 `role="menu"` 里作为一个普通文本节点暴露；某些读屏进入分组时会先报“组：条目”再单独读一遍“条目”。是否真的重复取决于读屏，但参考明确把这一层隐掉了 | 轻微 |
| 2 | 没有 `label` 的组仍然写一个指向不存在元素的 `aria-labelledby`，可能压掉 `aria-label` 的组名 | 参考的 `MenuGroup` 初始 `labelId` 是 `undefined`，只在 `GroupLabel` 挂载后才注册并写 `aria-labelledby`（`https://cdn.jsdelivr.net/npm/@base-ui/react@1.9.0/menu/group/MenuGroup.js`）；`DropdownMenu.tsx:219` 无标签时不渲染 `GroupLabel`，组上就没有该属性 | `DropdownMenuGroup.vue:29-30` 无条件渲染 `RekaDropdownMenuGroup`，标签却由 `v-if` 控制；`reka-ui` 的 `MenuGroup` 始终生成 id 并写 `aria-labelledby`（`node_modules/reka-ui/dist/Menu/MenuGroup.js:26-31`） | `<DropdownMenuGroup aria-label="条目">` 或任何无可见标题的分组会带悬空引用；部分浏览器会退回 `aria-label`，部分会让组变成无名。默认带 `label` 的用法不受影响 | 轻微 |
| 3 | `label=""` 会渲染一条空白标签，参考直接不渲染 | `DropdownMenu.tsx:219` 用 `{label && (...)}`，空字符串为假，不渲染 `GroupLabel` | `DropdownMenuGroup.vue:30` 判断的是 `label !== undefined || $slots.label`，空字符串会渲染 `RekaDropdownMenuLabel`；样式在 `DropdownMenuGroup.vue:38-43`：上 8px + 下 4px，空内容不生成行盒时也有 12px 高的空条（若模板/插槽留下空白文本则加 15px 行高，约 27px） | 动态标题为空时会多出约 12px（最坏 27px）的空白，后续菜单项整体下移，组还带一个空名称；纯视觉上是“顶部多一块空” | 轻微 |

##### 需浏览器确认
- 组标签盒子的实际渲染：静态值应为 12px 字号 / 15px 行高 / `padding: 8px 12px 4px`，在 plain 与 strong 面板下与首项对齐；需截图确认，尤其 strong 的 `data-theme="dark"` 下三级墨色是否仍为 `#8a8a8a`。
- 读屏行为：缺少 `aria-hidden` 时组标签是否真的重复播报；无标签组在 Chrome/Firefox 可访问性树里是否仍能从 `aria-label` 取得名字（悬空 `aria-labelledby` 的回退差异）。
- 高对比模式：当前显式把标签改成 `CanvasText`（`DropdownMenuGroup.vue:45-49`），参考没有这一条，依赖系统强制色；理论上最终颜色一致，需截图确认。
- 长标签与窄菜单：菜单最小宽 10rem 时，长组名换行后的高度与首项间距。

##### 复核
- 已检查的变体/状态：带 `label`、`#label` 插槽、无 `label`、空字符串 `label`、`aria-label` 透传、plain / strong 面板、forced-colors；demo 中“条目”（`DropdownMenu.demo.vue:43-57`）与“显示”（`:120-124`）两处分组；父级 `DropdownMenu.test.ts:36-59` 的分组挂载。
- 已对齐的静态值：`padding: 0.5rem 0.75rem 0.25rem` 对参考 `px-3 pt-2 pb-1`；`font-size: var(--ef-text-xs)` = 0.75rem 对 `text-xs` = 0.75rem（`theme.css:317`）；`line-height: 1.25` 对 `--text-xs--line-height: 1.25`（`theme.css:318`，即 15px，不是 16px；父报告 `DropdownMenu.md:35` 的“约 16px”与此不符）；`color: var(--ef-ink-tertiary)` = `#8a8a8a` 对 `text-ink-tertiary`（`theme.css:37,119`）。组标签无图标、无圆角、无单独动效，参考同样没有。
- 等价项（不算差距）：参考 `label?: ReactNode`（`DropdownMenu.tsx:207-210`）对应当前 `label?: string` + `#label` 插槽（`DropdownMenuGroup.vue:11-14,30-32`），图标+文字可通过插槽表达；参考 `className` / div props 对应当前 `$attrs` 转发（`DropdownMenuGroup.vue:23,29`）；参考 `render` 对应当前 Reka 的 `as` / `asChild`（经 `$attrs`）。
- 维护备注：组标签样式与 `DropdownMenuRadioGroup.vue:72-83` 完全重复；参考是单一常量 `menuGroupLabel`（`menu-style.ts:68`），两处目前一致，后续改动容易漂移。
- 未覆盖：未启动 dev server / Storybook，未运行 vitest 或浏览器 check；未实测读屏、RTL、缩放、长文案；未修改任何代码。


</details>

<a id="audit-overlay-dropdownmenuitem"></a>

### overlay / DropdownMenuItem

- 总体：**中等**
- 差距：0 严重 / 0 中等 / 0 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/overlay/DropdownMenuItem.md`

<details>
<summary>展开 DropdownMenuItem 的完整审计</summary>

#### DropdownMenuItem

##### 结论
- 参考对应：`packages/ui/src/components/dropdown-menu/DropdownMenu.tsx:129-205`（`itemContent` + `DropdownMenuItem`）、`menu-style.ts:42-49`；故事 `apps/docs/stories/DropdownMenu.stories.tsx:21-35`；共享 browser-check `apps/docs/browser-checks/menu.check.ts:20-43`（清单里 `checks` 为空，但脚本里的 story 就是本菜单）；单测 `DropdownMenu.test.tsx:155-173, 487-500`。
- 总体差距：中等
- 一句话：36px 行高、8/12px 间距、16px 图标、12px 行尾、hover 墨色 5%、2px 内焦点环、危险色和菜单语义都已 1:1；真正差的是禁用项的键盘序列、`disabled + danger` 的级联色、空插槽占位和 item 级测试。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 禁用项被移出上下方向键序列，`Home` / `End` 却又能落到它上面 | `menu.check.ts:20-43` 的标题写明“禁用项也走得到”，`31-43` 的五步 ArrowDown 明确要求落在 `menuitem:移动到…`；`DropdownMenu.test.tsx:116-119` 也是同一意图 | `DropdownMenuItem.vue:14` 注释直接写“禁用项由 Reka 移出键盘导航”；`node_modules/reka-ui/dist/Menu/MenuContentImpl.js:212` 的方向键候选是 `:not([data-disabled])`，而同一文件 `:287-289` 的 Home/End 用完整 collection，没有排除禁用项 | 键盘用户在含禁用项的菜单里少一个停靠点，读屏听不到“移动到…”这类不可用项；同一项用 Home/End 能到、用方向键到不了，序列自相矛盾；参考的 browser-check 会直接失败 | 中 |
| 2 | `disabled + danger` 仍显示危险红，参考会退回禁用灰 | `DropdownMenu.tsx:170-175` 给危险项加 `text-danger`；`menu-style.ts:42-46` 给所有项加 `data-disabled:text-ink-disabled`。后者是带 `[data-disabled]` 的属性变体（优先级 0,2,0），高于单类 `.text-danger`（0,1,0），所以参考里禁用压过危险色 | `DropdownMenuItem.vue:88-94` 先展开 `menu-item` mixin，再补 `.ef-menu-item[data-tone="danger"]`；`_overlay-shared.scss:157-159` 的 `[data-disabled]` 与 `:92` 的 danger 规则同为 0,2,0，danger 在后面，于是红色胜出 | 因权限不足而禁用的“销毁”看起来仍然可执行，禁用信号被危险色盖住；参考显示的是灰字 | 轻 |
| 3 | 空图标槽 / 空行尾槽靠 `:empty` 隐藏，参考是条件渲染 | `DropdownMenu.tsx:136-149`：只有 `iconStart` / `end` 有值才创建对应的包裹 `span`，没有值时 DOM 里没有这两个节点 | `DropdownMenuItem.vue:74-80` 始终渲染 icon、label、end 三个 `span`，仅靠 `:101-103`、`:127-129` 的 `:empty { display: none }` 兜底 | 插槽里只要有一个空白文本节点就不算 `:empty`：左侧会留下 0.5rem 的 gap 和一个空的 `aria-hidden` 节点；参考根本不生成这个包裹 | 轻 |
| 4 | `href + disabled` 的语义和参考相反，且 `as` 路由链接的禁用并不彻底 | `DropdownMenu.tsx:178-190` 的 LinkItem 分支只传 `href` / `target` / `rel` / `closeOnClick` / `onClick`，虽然 `ItemOwnProps:114` 有 `disabled`，但这个分支没有把它传下去——参考里禁用的链接仍然是可点的链接 | `DropdownMenuItem.vue:47-52` 把 `href` 是否被视为链接、以及禁用后是否保留 href 分开处理；`:63` 仍把 `disabled` 交给 Reka，`:70` 在禁用时把 `href` 置空。Reka `MenuItem.js:41-52` 对 disabled 直接返回，不会 preventDefault；纯 `<a>` 因为没有 href 而不导航，但 `as` 成 RouterLink 时 `to` 仍会生成 href，鼠标点击照样导航 | 同一段 `href + disabled` 标记在参考里可导航，在当前纯链接里不可导航；换成路由组件又可能仍然导航。视觉说“禁用”、行为不一致，移植时容易误判 | 轻 |
| 5 | 测试没有锁住参考已经覆盖的 item 行为 | `DropdownMenu.test.tsx:155-173` 锁 `aria-disabled`、禁用点击无反应、链接的 `tagName=A` / `href`、危险项的 `data-tone`；`487-500` 锁 `render` 路由链接；`127-143` 锁首字母跳转；`menu.check.ts:35-43` 锁“快捷键算进可访问名”和禁用项在方向键序列里 | `DropdownMenu.test.ts:51-58` 只断言元素存在和 `data-disabled` / `data-tone` 属性；`61-81` 只覆盖操作项点击关闭；没有链接语义、`aria-disabled`、禁用点击、键盘、首字母跳转的断言，也没有独立的 `DropdownMenuItem.test.ts` | 后续改样式或状态分支时，参考已锁住的 ARIA、链接和键盘行为在本项目会静默回归；仓库 `scripts/audit.mjs` 也会报缺 demo/test | 轻 |

##### 需浏览器确认
- `disabled + danger` 的实际计算色：静态级联推断当前为 `--ef-danger`、参考为 `--ef-ink-disabled`，需在亮色、暗色和 `strong` 面板下各截一张确认。
- 空白 `#icon-start` 插槽是否真的留下 0.5rem 空档；Vue 的空白压缩可能吃掉一部分文本节点，需实际渲染确认。
- `:as="RouterLink"` + `to` 的最终 `href` 和 `role`：参考 `DropdownMenu.test.tsx:487-500` 锁了 `/app/detail`，当前演示和测试都没有这个路径。
- hover 底色用 `color-mix(in srgb, ink 5%, transparent)`，参考 Tailwind 的 `bg-ink/5` 是 oklab 混合；预计差 1 个色阶以内，需像素截图确认亮/暗/`strong` 三种面板。
- 窄面板 + 长标签 + 行尾快捷键时，ellipsis 截断点与行尾 1rem 外边距的实际观感。

##### 复核
- 已检查的变体/状态：默认中性项、`icon-start`、`end` 文本/数字/`Kbd`、`disabled`、`danger`、`href` 链接、`close-on-click` 默认/显式 true/false、指针 `data-highlighted`、键盘焦点、`:focus-visible` 焦点环、`strong` 深色面板、亮/暗主题、高对比模式、长标签截断、ARIA `role` / `aria-disabled` / 图标 `aria-hidden`。
- 已确认对齐：`min-height: 2.25rem`、`padding: 0.375rem 0.75rem`、`gap: 0.5rem`、`font-size: var(--ef-text-sm)`、图标 16px、行尾 `margin-left: 1rem` + 12px 字、hover `color-mix(ink 5%)`、禁用 `--ef-ink-disabled`、2px/内收 2px 焦点环、`cursor: default`、`user-select: none`、label 的 `min-width: 0` + ellipsis、`data-tone` 输出、`role="menuitem"`、`aria-disabled`、图标 `aria-hidden`。item 本身在参考里没有进出场动画，当前也没有，项级动效无差距。
- 等价映射（未计为差距）：参考的 `iconStart` prop → 当前 `#icon-start` 插槽；参考的 `end` ReactNode → 当前 `end` prop + `#end` 插槽；参考的 `render` → 当前 `as`。`href` 默认不关菜单、操作项默认关菜单的主路径两边一致（参考 `DropdownMenu.tsx:178-204`，当前 `DropdownMenuItem.vue:47-56`）。
- 未覆盖：真实浏览器截图、Storybook、`as` 路由链接的运行时、真实 forced-colors、IME / 首字母跳转的浏览器行为、Vue 自定义元素入口。清单给该组件的 `checks` 是空数组，但本次使用了同目录、同故事族的 `apps/docs/browser-checks/menu.check.ts` 作为交互依据；未运行任何服务或测试。


</details>

<a id="audit-overlay-dropdownmenuradiogroup"></a>

### overlay / DropdownMenuRadioGroup

- 总体：**中等**
- 差距：0 严重 / 1 中等 / 2 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/overlay/DropdownMenuRadioGroup.md`

<details>
<summary>展开 DropdownMenuRadioGroup 的完整审计</summary>

#### DropdownMenuRadioGroup

##### 结论
- 参考对应：`packages/ui/src/components/dropdown-menu/DropdownMenu.tsx:240-279`（`DropdownMenuRadioGroup`）；标签样式 `menu-style.ts:68`；故事 `apps/docs/stories/DropdownMenu.stories.tsx:79-104`（Sorting）、`:106-128`（Language）、`:180-200`（OpenStrong）；无 RadioGroup 专属 browser-check，用父级 `apps/docs/browser-checks/menu.check.ts:85-102`（单选选择/关闭）与 `:20-43`（禁用项键盘可达）；单测 `DropdownMenu.test.tsx:175-209`。
- 总体差距：中等
- 一句话：标签排版、颜色、受控/非受控、选中切换和选后关闭都对得上；差距集中在无障碍——禁用单选组的方向键行为与参考相反，无 label 时多套一层 group 且 aria-labelledby 悬空，`label=""` 还会多出一块空标签留白。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 禁用单选项被方向键跳过；整组禁用后无法用 ↑/↓ 在组内逐项浏览 | 参考把 `disabled` 交给原生单选组：`DropdownMenu.tsx:264`。父级浏览器检查明确要求禁用项仍在键盘序列里：`menu.check.ts:20` 标题、`:35-43` 断言 `ArrowDown` 会停在 `menuitem:移动到…`，注释写明“禁用项读屏要能读到，所以键盘走得到”；`DropdownMenu.test.tsx:159` 只要求 `aria-disabled="true"`，不隐藏焦点 | `DropdownMenuRadioGroup.vue:50` 只把 disabled 注入子项；`DropdownMenuRadioItem.vue:35-36` 合并组/项禁用，`:49` 传给 Reka；Reka `MenuItemImpl.js:82-83` 输出 `aria-disabled`/`data-disabled`；Reka `MenuContentImpl.js:212` 的方向键候选集直接排除 `[data-disabled]`，`:216-225` 用它导航 | 组内单个禁用选项或整组禁用时，↑/↓ 会直接跳过它们；参考会让焦点停在禁用项上并由读屏读出“不可用”。键盘/读屏用户无法确认被禁用的选项有哪些 | 中等 |
| 2 | 无 label 时仍套一层 `DropdownMenuGroup`，形成两层 `role="group"`；两层的 `aria-labelledby` 都指向不存在的 id | `DropdownMenu.tsx:270` `if (!label) return group;`：没有 label 时只渲染 RadioGroup，不再套 Group；有 label 时才套 `BaseMenu.Group` + `GroupLabel`（`:271-277`）。带 label 的组名由 `DropdownMenu.test.tsx:52` 的 `getByRole("group", { name: "条目" })` 验证 | `DropdownMenuRadioGroup.vue:58-68` 无条件包 `<RekaDropdownMenuGroup>`，内部再放 `<RekaDropdownMenuRadioGroup>`；Reka `MenuGroup.js:28` 恒写 `role="group"` 和 `aria-labelledby`，只有渲染 `MenuLabel` 时才有对应 id | Language 这类无 label 的单选组（参考故事 `:106-128`，当前演示 `DropdownMenu.demo.vue:101-105`）在 DOM 里是两层无名 group；读屏可能重复播报“分组”，或把悬空引用直接忽略。参考最多只有一层 | 轻微 |
| 3 | `label=""`（以及运行时 `null`）仍渲染空标签块，参考按 falsy 直接省略 | `DropdownMenu.tsx:270` 用 `if (!label)`，空字符串走 falsy 分支，不渲染 `GroupLabel`；有标签时 `menu-style.ts:68` 的 `pt-2 pb-1` 才会占位 | `DropdownMenuRadioGroup.vue:59` 条件是 `label !== undefined || $slots.label`，`label=""` 仍渲染 `div.ef-menu-group__label`；`:72-77` 保留 `0.5rem/0.75rem/0.25rem` 内边距 | 动态把标题清空后，第一项上方会多出至少 12px 的空条（上下内边距）；若 label 插槽留下空文本节点还会再多一行 15px。参考没有这块空白 | 轻微 |

补充：`disabled` 的落点也不同——参考把状态交给 `BaseMenu.RadioGroup` 本身，当前只注入子项，组根没有禁用状态可供样式或测试命中（`DropdownMenuRadioGroup.vue:62-65` 的 Reka RadioGroup 没有 disabled prop）。这条没有独立用户可见样式，并入第 1 条处理。

##### 需浏览器确认
- 双层/无名 group 在 NVDA、VoiceOver 下是否真的重复播报：静态 DOM 已确认 Reka 的 `role="group"` + `aria-labelledby` 恒定输出（`MenuGroup.js:28`），但读屏对悬空 id 的容忍度需实测。
- 禁用单选组的方向键路径：Reka 源码已确定过滤 `[data-disabled]`；当前没有禁用单选组的 demo/story，需在浏览器里临时构造，确认整组禁用时焦点是否停在首项、↑/↓ 是否完全无响应、Esc 是否回触发按钮。
- `label=""` 的实际占位高度：空 div 通常只有 12px 内边距，但 Vue 的空文本节点/插槽空白可能撑出一行（15px）；截图或量 `getBoundingClientRect().height` 一次即可定案。
- plain/strong 面板下标签 `#8a8a8a`、当前项左缘条与焦点环的像素观感：标签颜色随 `data-theme` 解析已静态对齐，但当前项和焦点环属于 `DropdownMenuRadioItem` 的审查范围，需与参考 `OpenStrong` 截图并排确认。

##### 复核
- 已检查的变体/状态：label 有/无/空字符串、label 插槽、`modelValue` 受控、`defaultValue` 非受控、plain/strong 面板、选中/未选、`closeOnClick` true/false、组/项 disabled、方向键与 Home/End 的 Reka 实现、`aria-checked`。参考侧看了 Sorting、Language、OpenStrong 三个故事，`menu.check.ts` 的单选与禁用键盘用例，`DropdownMenu.test.tsx` 的单选/强面板/焦点环/高对比用例。
- 对齐确认：标签 `0.5rem 0.75rem 0.25rem` ↔ `px-3 pt-2 pb-1`；`0.75rem` 字号 ↔ `text-xs`；`line-height: 1.25` ↔ `--text-xs--line-height: 1.25`；颜色 `#8a8a8a` ↔ `text-ink-tertiary`（亮暗主题同值）。有 label 时“外层 Group + 内层 RadioGroup”的结构与参考一致；`String(next)` 转换、`closeOnClick` 默认 true、选中项 `aria-checked`、选后关闭菜单均对齐。forced-colors 下当前显式把标签设为 `CanvasText`（`DropdownMenuRadioGroup.vue:79-83`），是相对参考的主动增强，不算缺口。
- 未覆盖：真实读屏与真实指针；禁用单选组没有独立 demo/test（当前正常单选和强面板在 `DropdownMenu.demo.vue:85-105`，`DropdownMenu.test.ts:111-143` 只断言 v-model 与 `is-current`，未断言 `aria-checked`、选后关闭、label 显隐、disabled）；像素截图未做。


</details>

<a id="audit-overlay-dropdownmenuradioitem"></a>

### overlay / DropdownMenuRadioItem

- 总体：**中等**
- 差距：0 严重 / 0 中等 / 0 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/overlay/DropdownMenuRadioItem.md`

<details>
<summary>展开 DropdownMenuRadioItem 的完整审计</summary>

#### DropdownMenuRadioItem

> 参考根：`C:/Users/Kernyr/AppData/Local/Temp/opencode/reference-endfield`
> 当前根：`C:/Users/Kernyr/Projects/endfield-ui`

##### 结论
- 参考对应：`packages/ui/src/components/dropdown-menu/DropdownMenu.tsx:281-320`（`DropdownMenuRadioItem`）+ `menu-style.ts:42-66`（菜单项、当前项）+ `apps/docs/stories/DropdownMenu.stories.tsx:79-128,173-200`（Sorting / Language / OpenStrong）+ `apps/docs/browser-checks/menu.check.ts:20-43,85-102`、`focus-ring.check.ts:203-216` + `DropdownMenu.test.tsx:175-314`；设计规则见 `docs/design/components/overlay.md:145-147,162-171,174`。
- 总体差距：中等
- 一句话：行高、内边距、字号、行尾、当前项底色/左缘条、strong 黄底、焦点环和高对比模式静态上已与参考 1:1；实质差距是禁用单选项的键盘序列、strong 面板里“禁用 + 当前项”的文字色、RadioGroup 的 ARIA，以及几个 DOM 状态/定制细节。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 禁用单选项被 ↑/↓ 跳过，Home/End 却仍可能落到它上面 | `menu.check.ts:20-43` 明确要求 ArrowDown 序列包含禁用项“移动到…”，并注明“禁用项读屏要能读到”；`DropdownMenu.test.tsx:116-119` 同样按“禁用项仍可被方向键走到”写；`DropdownMenu.tsx:264` 把组级 `disabled` 交给 RadioGroup。 | `DropdownMenuRadioItem.vue:35-36,49` 正确合并组/项禁用并传给 Reka；但 Reka `MenuContentImpl.vue:214-224` 的 `getOwnItems()` 用 `[data-reka-collection-item]:not([data-disabled])` 过滤，`:313-326` 的方向键只走这份列表；同一文件 `:354-363` 的 Home/End 又用完整 `collectionItems`，不排除禁用项。 | 含禁用单选项的组里，↑/↓ 序列少一个停靠点，读屏在方向键浏览时听不到“不可用”的选项；用 Home/End 却能落到同一项，键盘序列自相矛盾。 | 中 |
| 2 | strong 面板里“禁用 + 当前项”的文字仍是 `on-action` 深色，不是禁用灰 | `menu-style.ts:42-46` 给所有项写 `data-disabled:text-ink-disabled`，`:61-65` 的 strong 当前项写 `text-on-action`；Tailwind 的 `data-disabled:` 变体排在基础 `.text-on-action` 之后（包内 `dist/styles.css` 实测约 53577 与 95856 字节位置），所以禁用色胜出。 | `_overlay-shared.scss:157-159` 先写 `[data-disabled]` 禁用色；`:188-196` 的 `is-current-strong` 同特异性但在后，`color: var(--ef-on-action)` 覆盖它；`DropdownMenuRadioItem.vue:75-81` 把两类同时挂上。 | 组被禁用或该项被单独禁用、同时又是当前项时，它仍是黄底深色字，看起来像正常可选项；参考会保留黄底但字变禁用灰，禁用信号更明确。 | 轻 |
| 3 | 内层 RadioGroup 永远带悬空的 `aria-labelledby`；无 label 时外层还多一层无名 group | `DropdownMenu.tsx:270-271`：没有 label 时直接返回 `RadioGroup`；有 label 才在 RadioGroup 外包 `Group` + `GroupLabel`（`:271-277`）。Base UI `MenuRadioGroup.js` 自身的 `aria-labelledby` 只在组内有 GroupLabel 时才取值，参考的内层 RadioGroup 因此没有该属性。 | `DropdownMenuRadioGroup.vue:58-68` 无条件渲染外层 `RekaDropdownMenuGroup`，label 是 `v-if`；内层 `RekaDropdownMenuRadioGroup`（`MenuRadioGroup.vue:55-58`）又渲染一次 `MenuGroup`。Reka `MenuGroup.vue:21,28-29` 对每个 group 恒写 `role="group"` 和 `aria-labelledby=context.id`，但内层没有 Label，外层无 label 时也没有，两个 id 都不存在。 | Language 这类无标题单选组（`DropdownMenu.demo.vue:101-105`）在 DOM 里是两层无名 group；带标题的组内层也多一个悬空引用。读屏可能重复播报“分组”或忽略组名，单选条目的组名不可靠。 | 轻 |
| 4 | 空的 `#end` 插槽仍保留 1rem 外边距 | `DropdownMenu.tsx:145-149`：只有 `end` 为真才创建行尾 `span`；没有节点就没有外边距。 | `DropdownMenuRadioItem.vue:60-62` 始终渲染 `.ef-menu-item__end`，`:99-101` 仅用 `:empty` 隐藏；插槽里若有空白文本节点或占位节点，`:empty` 不成立，`:91-97` 的 `margin-left:1rem` 仍占位。 | 使用 `#end` 且内容由插槽异步决定、先渲染空白时，行尾可能多出 16px 空档，长标签更早被 ellipsis 截断；参考不生成该节点。 | 轻 |
| 5 | 缺少 Base UI 的 `data-checked` / `data-unchecked` 状态属性 | Base UI `MenuRadioItem.js` 输出 `role="menuitemradio"` 与 `aria-checked`，状态映射用 `MenuRadioItemDataAttributes.js` 的 `data-checked` / `data-unchecked`；参考测试按 `aria-checked` 查找（`DropdownMenu.test.tsx:198-202`）。 | Reka `MenuRadioItem.vue:48-51` 只写 `aria-checked` + `data-state="checked" / "unchecked"`，没有 `data-checked` / `data-unchecked`。 | 从参考移植的消费者 CSS/测试用 `[data-checked]` 定位或画选中态时匹配不到；内置视觉不受影响。 | 轻 |
| 6 | 消费者 class 不能像参考的 `className` 那样覆盖默认排版/颜色 | `DropdownMenu.tsx:310-315` 用 `cn(menuItem, ..., className)`；`lib/cn.ts:35-36` 基于 tailwind-merge，`className` 可以直接覆盖 padding/color。 | `DropdownMenuRadioItem.vue:44-58` 通过 `$attrs` 收 class，但 scoped `.ef-menu-item[data-v-…]`（`:70-72`）特异度 0,2,0；消费者单个 `.px-4` / `.text-danger` 是 0,1,0，覆盖不了。 | 使用方想调整单选行高、内边距或文字色时，参考一行 class 即可，当前需要 style 或更高特异度选择器。 | 轻 |
| 7 | 没有独立 demo/test，父级测试只锁了 v-model 和 `is-current` | `DropdownMenu.test.tsx:175-209` 锁 `aria-checked=true`、当前项类和选后关闭；`:211-230` 锁 strong 当前项；`:232-314` 锁焦点环/高对比；故事有 Sorting/Language/OpenStrong（`DropdownMenu.stories.tsx:79-128,173-200`）。 | `src/components/overlay/` 没有 `DropdownMenuRadioItem.demo.vue` / `.test.ts`；父级 `DropdownMenu.test.ts:111-143` 只断言 `sort.value` 和 `.is-current` 文案；`DropdownMenu.demo.vue:75-108` 覆盖 Sorting/Language（含 strong 当前项的可见示例），但没有禁用、空 end、焦点环和高对比的专项示例。 | 参考已锁定的 ARIA、选后关闭、strong 当前项和焦点环在本项目没有自动化守护，回归时用户先发现；独立验收也少一个入口。 | 轻 |

##### 非缺口差异
- 图标/选中记号：参考 `DropdownMenu.tsx:318` 的 `itemContent(null, …)` 不渲染行首图标或单选圆点，当前同样只有整行底色/左条；两边一致。
- 动效：参考菜单项本身没有 transition/animation，当前也没有；面板/子面板的进出场由 `DropdownMenu` 负责（父级报告另列 keyframes 与 transition 的差异）。条目级切换是瞬时的，与参考一致。
- `end` 的 ReactNode → 当前 `end` prop + `#end` 插槽，能力等价；`end=0` 时参考 JSX 会直接渲染一个裸文本 `0`（没有行尾样式），当前按行尾样式显示 `0`，当前更一致，未计为缺口。
- 参考渲染 `<div>`，当前用 `<span>` 承载 `as-child`；`display:flex` 会把 span 块级化，静态布局无差；只有把块级元素塞进默认插槽时才存在 HTML 内容模型风险。
- 行尾 `line-height` 微差：参考 `text-xs` 为 1.25（`theme.css:317-318`），当前 `_overlay-shared.scss:151` 继承 1.4；12px 字行盒差 1.8px，被 36px 行高和垂直居中吸收。

##### 需浏览器确认
- 禁用单选组的实际焦点序列：静态源码已确定方向键过滤 `[data-disabled]`、Home/End 不过滤；需在浏览器里构造“组里一个禁用项”和“整组禁用 + 一个选中项”，确认实际落点与读屏播报。
- strong 面板“禁用 + 当前项”的计算色与对比度：静态级联推断参考为禁用灰、当前为 `on-action`；亮/暗/strong 各截一张确认。
- 无 label 的 `DropdownMenuRadioGroup` 的悬空 `aria-labelledby` 在 NVDA / VoiceOver 下是重复报组还是直接忽略。
- 空 `#end` 插槽是否真的撑出 16px：Vue 的空白压缩可能吃掉文本节点，需实际渲染量 `getBoundingClientRect()`。
- strong 当前项的焦点环：`focus-ring.check.ts:203-216` 要求 `--ef-on-action`、-4px；当前静态值一致，但没有浏览器实测。
- hover 底色 `color-mix(in srgb, ink 5%, transparent)` 与参考 Tailwind `bg-ink/5` 的 oklab 混合色差；预计小于 1 个色阶，需像素截图。
- 亮/暗/`data-choice`/forced-colors、900px 窄屏下长标签 + 行尾 `end` 的截断与对齐观感。
- `data-checked` / `data-unchecked` 的实际 DOM 输出可在浏览器 console 一次确认；Reka 源码已明确只有 `data-state`。

##### 复核
- 已检查的变体/状态：plain / strong；选中 / 未选；单项禁用 / 整组禁用；`end` prop、`#end` 插槽、数字/Kbd；`closeOnClick` true/false；受控与非受控 RadioGroup；hover 高亮；键盘焦点；内缩焦点环；strong 黄底当前项；forced-colors 左缘竖条；长标签 ellipsis；消费者 class；`role` / `aria-checked` / `aria-disabled` / `data-state`。
- 已对齐的静态值：`min-height: 2.25rem`（36px）、`padding: .375rem .75rem`、`gap: .5rem`、`font-size: var(--ef-text-sm)`（14px）、`line-height: 1.4`、行尾 `margin-left: 1rem` + 12px + `--ef-ink-secondary`、plain 当前项 `surface-muted` + 3px `ink` 左条 + 500、strong 当前项 `action` 底 + `on-action` 字 + 500、strong 焦点环 `on-action` / -4px、普通焦点环 2px / -2px、forced-colors 3px `Highlight` 条。
- 等价映射（未计为差距）：参考 `className` → 当前 `$attrs` class；参考 `end` ReactNode → 当前 prop + slot；参考 Base UI 的 `state.checked` → 当前 Reka 的 `v-slot="{ checked }"`。
- 未覆盖：未启动 dev server / Storybook，未运行 vitest 或真实浏览器；未做屏幕阅读器、RTL、`inline-start`/`inline-end`、触摸、Vue 自定义元素入口、子菜单/右键菜单内的单选组集成；未对 7 条差距做修复验证。


</details>

<a id="audit-overlay-dropdownmenuseparator"></a>

### overlay / DropdownMenuSeparator

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/overlay/DropdownMenuSeparator.md`

<details>
<summary>展开 DropdownMenuSeparator 的完整审计</summary>

#### DropdownMenuSeparator

##### 结论
- 参考对应：`packages/ui/src/components/dropdown-menu/DropdownMenu.tsx` L229-238（`DropdownMenuSeparator`），样式常量 `menu-style.ts` L70（`my-1 h-px bg-line`）；Story 用法见 `apps/docs/stories/DropdownMenu.stories.tsx` L31、L137，`ViewOptionsStrong` L159-170 复用同一组内容。
- 总体差距：轻微。
- 一句话：1px 线高、上下 4px 间距、`--ef-line` 颜色、亮/暗与 `strong` 深色面板、ARIA 都与参考一致；只差默认不输出 `data-orientation`、消费者单个 class 覆盖被 scoped 选择器挡住，以及强面板演示里少了一条分隔线。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 默认 DOM 少 `data-orientation="horizontal"` | 参考用 Base UI 的 `BaseMenu.Separator`（`DropdownMenu.tsx` L236）。Base UI 1.9.0 的 `Separator` 把 `state.orientation` 交给 `getStateAttributesProps`，自动输出 `data-orientation="horizontal"`，同时输出 `role="separator"`、`aria-orientation="horizontal"`（`https://unpkg.com/@base-ui/react@1.9.0/separator/Separator.js`、`.../internals/getStateAttributesProps.js`）。 | 当前直接用 Reka 的 `DropdownMenuSeparator`（`DropdownMenuSeparator.vue` L17）；Reka 的 `MenuSeparator` 只输出 `role="separator"` 和 `aria-orientation="horizontal"`，没有 `data-orientation`（`node_modules/reka-ui/src/Menu/MenuSeparator.vue` L13-19）。 | 内置样式不受影响；但消费者或测试用 `[data-orientation="horizontal"]` 定位分隔线时会匹配不到，DOM 约定与参考不一致。 | 轻微 |
| 2 | 消费者无法像参考那样用单个 class 覆盖间距/颜色 | 参考 `cn(menuSeparator, className)`（`DropdownMenu.tsx` L236）；`cn` 用 tailwind-merge（`packages/ui/src/lib/cn.ts` L35-36），所以 `className="my-2 bg-danger"` 可以直接覆盖默认的 `my-1 h-px bg-line`。 | 当前 `class="ef-menu-separator"`（`DropdownMenuSeparator.vue` L17），scoped 样式编译成 `.ef-menu-separator[data-v-…]`（L21-25，特异度 0,2,0）。消费者传单个 `.my-2` / `.bg-danger`（0,1,0）会被默认样式压住，只能改用 `style` 或更高特异度选择器。 | 组件库使用方调整分隔线上下间距或颜色时，参考里一行 class 即可，当前需要内联样式或提高选择器权重；API 定制体验倒退。 | 轻微 |
| 3 | `strong` 深色面板的演示没有分隔线 | 参考 `viewOptions` 内含 `<DropdownMenuSeparator />`（`DropdownMenu.stories.tsx` L130-145，分隔线在 L137）；`ViewOptions` L147-157 与 `ViewOptionsStrong` L159-170 都复用它，因此深色面板 Story 会展示分隔线。 | 当前普通面板演示有分隔线（`DropdownMenu.demo.vue` L58、L125），但 `variant="strong"` 的“深色视图”演示 L134-147 只有复选项和子菜单，没有 `DropdownMenuSeparator`。 | 深色面板下 `#383838` 的分隔线没有被演示页展示，颜色/间距回归不容易被肉眼发现；组件本身仍可用。 | 轻微 |

##### 非缺口差异（有意或更宽松）
- 高对比模式：当前额外写了 `@media (forced-colors: active) { background: CanvasText; }`（`DropdownMenuSeparator.vue` L27-31）。参考 `menuSeparator` 没有这条规则（`menu-style.ts` L70），系统强制色下参考的线可能被覆成 Canvas 而看不见；当前反而更稳。这是改进，不是缺口，实际效果需截图确认。
- `style` 透传：参考 `DropdownMenuSeparatorProps` 明确 `Omit<ComponentProps<"div">, "style">`（`DropdownMenu.tsx` L229），当前 `$attrs` 会转发布局/样式属性（`DropdownMenuSeparator.vue` L17）。当前更宽松，不是缺失。
- 图标、文字排版、圆角、阴影、切换、悬停、焦点、单独动效：两边都没有；分隔线是纯装饰性横线，随菜单面板整体进场，没有自己的动画。当前与参考一致。
- 键盘行为：参考的 `menu.check.ts` 覆盖菜单方向键、Home/End、子菜单，但没有单独断言分隔线；当前 `DropdownMenu.test.ts` L45 只把分隔线放进基础菜单，也没有专门断言。两边都依赖菜单基元跳过不可聚焦的分隔线，覆盖程度相同。

##### 需浏览器确认
- 1x / 2x DPI 下实际渲染的 1px 线宽与抗锯齿观感；亮色 `#d9d9d9`、暗色 `#383838` 与所在面板底色的对比是否与参考截图一致（静态令牌已确认相同）。
- 高对比模式（forced-colors）下参考与当前的实际可见性差异；静态推断参考的 `bg-line` 会被系统覆成 Canvas，当前显式 `CanvasText` 会保留一条线，但没有跑浏览器。
- 分隔线在真实键盘序列中是否被完全跳过、读屏是否只把它当 `separator` 而不当成菜单项；静态看没有 `tabindex`，应由 Reka / Base UI 处理，仍需实际验证。
- 分隔线作为菜单第一项或最后一项时，上下 4px 边距与面板 4px 内边距的叠加观感；当前 demo 没有这种边界案例。
- `strong` 面板中 `#383838` 线在 `#1f1f1f` 底上的实际可见度；值一致，但深色低对比场景建议截图核对。

##### 复核
- 已检查的变体/状态：普通/`plain` 面板、`strong` 深色面板、亮色主题、暗色主题、基础菜单、视图选项菜单、高对比模式 CSS、`role`/`aria-orientation`、class/style 透传、父级 demo 与测试中的使用位置。
- 未覆盖：未启动服务，未做浏览器截图；未验证真实键盘/读屏；未验证 RTL、垂直书写模式、`as`/`asChild` 自定义元素渲染；未验证分隔线位于菜单首/尾的边界情况。


</details>

<a id="audit-overlay-dropdownmenusub"></a>

### overlay / DropdownMenuSub

- 总体：**中等**
- 差距：0 严重 / 1 中等 / 6 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/overlay/DropdownMenuSub.md`

<details>
<summary>展开 DropdownMenuSub 的完整审计</summary>

#### DropdownMenuSub

> 参考根：`C:/Users/Kernyr/AppData/Local/Temp/opencode/reference-endfield`
> 当前根：`C:/Users/Kernyr/Projects/endfield-ui`

##### 结论
- 参考对应：`packages/ui/src/components/dropdown-menu/DropdownMenu.tsx` L368-430（`DropdownMenuSub`）、L129-152（`itemContent`）、`menu-style.ts` L27-49、`hooks/usePortalScope.ts` L35-63；Story `apps/docs/stories/DropdownMenu.stories.tsx` L130-145、L202-215；参考仓库 `apps/docs/browser-checks/menu.check.ts` L150-210 覆盖子菜单（清单里本条目 `checks` 为空，没有独立的 DropdownMenuSub browser-check）。
- 总体差距：中等。
- 一句话：面板、强调条、箭头、行高、对齐、动效参数和 `strong` 深色子面板基本 1:1，真实差距集中在键盘语义（Esc 关闭整棵菜单、子菜单不循环、禁用行不可达）、子面板丢失 `data-choice`，以及 `iconStart` / `collisionPadding` 等 API 与边界。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 子菜单里按 Esc 关闭整棵菜单，而不是只收起这一级 | `DropdownMenu.tsx` L396 只把 `disabled` 交给 `SubmenuRoot`，没有覆盖 `closeParentOnEsc`；Base UI 1.9 的 `Menu.SubmenuRoot` 该 prop 默认 `false`（`https://base-ui.com/react/components/menu`；版本见 `packages/ui/package.json` L77），即 Esc 在子菜单里只关当前子菜单，焦点回到“导出为”这一行，父菜单仍开着 | `DropdownMenuSub.vue` L51 直接使用 Reka `DropdownMenuSub`，没有拦截 `escapeKeyDown`；`node_modules/reka-ui/dist/Menu/MenuSubContent.js` L164-167 在 Esc 时直接调用 `rootContext.onClose()`，关闭顶层菜单 | 子菜单开着时按一次 Esc 会把主菜单一起关掉，焦点回到页面或主触发按钮；参考只退一级，键盘用户丢失父菜单位置 | 中等 |
| 2 | 子菜单方向键不循环 | Base UI `Menu.SubmenuRoot` 的 `loopFocus` 默认 `true`（同上文档）；设计文档 `docs/design/components/overlay.md` L174 也要求“方向键在选项间循环” | `DropdownMenuSub.vue` L65-72 的 `SubContent` 没有传 `loop`；Reka `RovingFocusGroup.js` L34-37 默认 `loop: false`。主菜单在 `DropdownMenu.vue` L99 明确设了 `loop`，子菜单没有 | 子菜单最后一项按 ArrowDown、第一项按 ArrowUp 会停住；同一个菜单里主菜单循环、子菜单不循环，键盘手感不一致 | 轻微 |
| 3 | 禁用的子菜单行被方向键 / Home / End 跳过 | 设计文档 `docs/design/components/overlay.md` L174 明确“禁用项也走得到，读屏要能读到它”；`DropdownMenu.test.tsx` L105-125 和 `menu.check.ts` L35-43 都断言方向键会落到禁用项 | `DropdownMenuSub.vue` L52 把 `disabled` 放到 Reka `SubmenuTrigger`；`node_modules/reka-ui/dist/Menu/MenuContentImpl.js` L212 的方向键候选固定为 `[data-reka-collection-item]:not([data-disabled])`，禁用行被过滤（与父级 `DropdownMenuItem` 同一来源） | 禁用的子菜单行键盘落不到，读屏用户听不到“这一项被禁用”；参考可以落到并播报 `aria-disabled` | 轻微 |
| 4 | 子面板没有继承 `data-choice`，菱形复选在子菜单里退回方块 | `hooks/usePortalScope.ts` L59-62 会把最近的 `data-choice` 抄到 Portal 容器；`DropdownMenu.tsx` L393、L408-423 的子菜单 Portal 复用同一个 `portalRef` | `DropdownMenuSub.vue` L44-47 只取了 `theme`，把 `useOverlayScope` 返回的 `choice` 丢掉；L70-71 的 `SubContent` 只写 `data-variant` / `data-theme`。`DropdownMenuCheckboxItem.vue` L112-126 的菱形样式依赖祖先 `[data-choice="diamond"]` | 页面处于 `data-choice="diamond"` 时，主菜单的复选是菱形，子菜单里的复选项又变回方块，同一套菜单出现两种勾选记号 | 轻微 |
| 5 | 没有 `iconStart` prop，且类型注释挂错位置 | `DropdownMenu.tsx` L368-373 的 `DropdownMenuSubProps` 暴露 `iconStart?: ReactNode`；L406 把它交给 `itemContent`，L136-143 只在有值时渲染 16px 图标 | `DropdownMenuSub.vue` L13-18 只有 `label?: string` 和 `disabled?: boolean`；“文字左侧的图标，也可以用 #icon-start”这句注释挂在 `disabled` 上；实际图标只能走 L55 的 `#icon-start` 插槽 | 模板写法可用插槽达到同样视觉；按 prop 配置或 render function 的用法没有 `iconStart`，生成文档还会把图标说明错配给 `disabled` | 轻微 |
| 6 | 子面板贴视口边时没有参考的 5px 余量 | Base UI `Menu.Positioner` 的 `collisionPadding` 默认 `5`（同上文档）；`DropdownMenu.tsx` L409-413 没有覆盖，所以子面板四周保留 5px | `DropdownMenuSub.vue` L65-72 的 `SubContent` 没有传 `collision-padding`；Reka `PopperContent.js` L25 默认 `collisionPadding: 0` | 触发项贴近右/下边缘时，子面板可以贴到 0px 视口边，翻转和 `shift` 的触发点也比参考早 5px；参考始终留 5px 呼吸位。参考 `menu.check.ts` L188-210 只断言“不出视口”，两种默认值都能过 | 轻微 |
| 7 | 进出场用 keyframes，不是参考的 `transition` + `starting-style`，中断时不能反向 | `menu-style.ts` L24-34 明确“淡入 200ms、位移 300ms，两个时长、两条缓动按属性一一对应”，位移只写在起点；`lib/motion.ts` L5 也要求位移只写在 `data-starting-style` | `DropdownMenuSub.vue` L91-113 用 `animation` + `@keyframes`，L155-177 的 `from { opacity: 0 }` 在每次进入 `data-state="open"` 时从头起播；关闭也另起一段 fade-out | 打开到一半立刻关闭、或快速连点时，当前会从 opacity 0 重播淡入，参考是沿当前透明度平滑折返；快速开合会闪一下，手感更硬 | 轻微 |

##### 非缺口差异（有意或更宽松）
- 面板几何与强调条：当前 `menu-panel`（`_overlay-shared.scss` L83-123）的 160px 最小宽、1px 线、4px 上下内边距、`shadow-sm`、50% 宽 7px 行动色条、32px 中心三角裁切、`forced-colors` 隐藏三角，与 `menu-style.ts` L27-36 一致；当前额外在高对比模式补 `CanvasText` 边框（L116-122），比参考更稳。
- 行与箭头：当前 `menu-item`（`_overlay-shared.scss` L142-164）的 36px 最小高、6px/12px 内边距、8px 间距、14px 字、2px 内缩焦点环，与 `menu-style.ts` L42-49 一致；箭头 10px、右侧 16px、`ink-secondary`、`aria-hidden`，与 `itemContent` L144-148 一致。当前行高 1.4（19.6px），参考 Tailwind `text-sm` 约 20px，差 0.4px 且被 36px 最小高吸收；箭头外层没有参考的 `text-xs`（L146），但里面只有 10px SVG，同样被 36px 行高吸收，无可见影响。
- 打开态高亮：参考 L403 的 `data-popup-open:bg-ink/5` 与当前 L120-122 的 `[data-state="open"]` + `ink 5%` 是同一视觉效果；Reka 在 `MenuSubTrigger.js` L143 写 `data-state`。
- 定位：`sideOffset=2`、`alignOffset=-5`（当前 L68-69，参考 L410-412）一致；RTL 下 Reka `MenuSubContent.js` L151 会把 side 切成 `left`，与 Base UI 的 inline-end 行为对齐。
- `strong`：当前 L71 固定 `data-theme="dark"`，与参考 L416 一致；子面板 `data-variant` 也一致。参考测试 `DropdownMenu.test.tsx` L462-485 对此外有断言，当前组件实现相同，但本地测试没覆盖。
- API 宽松项：参考 `label` 必填且只接受 ReactNode；当前 `label` 可选并额外提供 `#label` 插槽。参考只有 `className` 能定制面板；当前 `v-bind="$attrs"` 会把 `class` 等落到 `SubContent`。两者都是能力更宽，不是缺失。

##### 需浏览器确认
- 子面板首项是否与触发行对齐、右侧放不下时是否翻到左侧、首项焦点是否落在“表格（CSV）”：参考 `menu.check.ts` L150-210；当前 `side-offset=2` / `align-offset=-5` 静态值一致，但项目测试 `DropdownMenu.test.ts` L159-186 只断言 ArrowRight 后 `.ef-menu--sub` 出现，没有断言焦点、行对齐、翻转。
- 指针停留 100ms 打开与离开后的关闭时机：参考 Base UI `SubmenuTrigger` 的 `delay` 100、`closeDelay` 0，另有安全多边形；当前 Reka `MenuSubTrigger.js` L70-76 是 100ms 打开，`graceDuration` 默认 300ms（L16-20）。两者在“从子面板斜着移回主菜单”时的手感需要实际鼠标轨迹确认。
- 主菜单开着时切换局部主题 / `data-theme="inverse"`，再打开子菜单，子面板是否还是旧主题：当前 `useOverlayScope` 只在挂载和 anchor 变化时 `sync()`（`overlay-style.ts` L94-101），参考是每次 Portal 挂载由 `portalRef` 重抄（`usePortalScope.ts` L35-57）。普通“关掉主菜单再开”两者一致，只有主菜单保持打开时切换主题才有差异。
- 动态把 `disabled` 从 `false` 改成 `true` 时，已经打开的子菜单是否应立即关闭 / 整块禁用：参考把 `disabled` 交给 `SubmenuRoot`（`DropdownMenu.tsx` L396），当前只禁触发行（`DropdownMenuSub.vue` L52），初始禁用时两者表现相同。
- 贴边时 5px 与 0px 的实际视觉差、以及翻转阈值：静态默认值已确认不同，但需要截图量 `getBoundingClientRect()`。
- 快速“开→关→开”时 keyframes 重播与参考 transition 折返的实际差异：需要录屏或逐帧截图。
- 面板顶部强调条在 `overflow-y: auto` 下是否被裁掉、三角是否压住首行底色：两边都是同一套 `overflow-y-auto` + `top:-1px` 伪元素，静态无法确认裁切边界。
- 读屏实际播报：`aria-haspopup="menu"`、`aria-expanded`、`aria-controls`、子面板 `aria-labelledby` 由 Reka 生成（`MenuSubTrigger.js` L140-143、`MenuSubContent.js` L149），静态与参考一致，但未用读屏验证播报顺序。

##### 复核
- 已检查的变体/状态：`plain` / `strong`；亮色 / 暗色令牌；关闭 / 打开 / 快速开合；禁用行；有图标 / 无图标；长文字截断；子面板内的普通项、复选项、单选当前项；`data-choice="diamond"`；键盘 ArrowRight / ArrowLeft / Esc / ArrowUp / ArrowDown / Home / End / 首字母；焦点环；`side-offset=2`、`align-offset=-5`；右边缘翻转；进出场两条动画与顶部强调条；demo 与测试。
- 已对齐的静态值：面板 160px 最小宽、1px 线、4px 上下内边距、`shadow-sm`、顶部 50% 宽 7px 条 + 32px 三角；行 36px 最小高、6px/12px 内边距、8px 间距、14px 字；箭头 10px、右侧 16px、`ink-secondary`；图标 16px；打开行 5% 墨色底；焦点环 2px / -2px；`strong` 深色子面板；duration 200/300ms、ease/ease-out、4px 方向位移。
- 测试覆盖：当前 `DropdownMenu.test.ts` L159-186 只覆盖“ArrowRight 打开子菜单”，没有覆盖 `aria-expanded`、ArrowLeft 回焦、Esc 分级关闭、循环、禁用行、strong 子面板、`data-choice`；参考 `DropdownMenu.test.tsx` L421-485 与 `menu.check.ts` L150-210 覆盖更全。
- 未覆盖：未启动 dev server / Storybook，未运行 vitest 或浏览器 check；未验证 RTL、触摸设备、屏幕阅读器、受控 `open`（当前组件未暴露）、动态 `disabled`、主题切换时机、真实像素对齐和翻转阈值。


</details>

<a id="audit-overlay-flyoutbar"></a>

### overlay / FlyoutBar

- 总体：**中等**
- 差距：0 严重 / 0 中等 / 0 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/overlay/FlyoutBar.md`

<details>
<summary>展开 FlyoutBar 的完整审计</summary>

#### FlyoutBar

##### 结论
- 参考对应：`packages/ui/src/components/flyout-bar/FlyoutBar.tsx`（含 `FlyoutBarItem`），故事 `apps/docs/stories/FlyoutBar.stories.tsx`，设计说明 `docs/design/components/overlay.md` 第 204–227 行。
- 总体差距：中等。
- 一句话：尺寸、底色、边框和菜单语义基本对齐；但悬停高亮、触发按钮保持打开态、视口边缘翻转、模态背景这四项核心交互缺失，动效基值和自定义链接转发也有偏差。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| G1 | 悬停/键盘移动时选项不变量 | `FlyoutBar.tsx:104-110` 的 itemClass 含 `data-highlighted:text-ink` 和 `transition-colors`；`overlay.md:213` 明确“悬停或键盘移到时变成 `ink`” | `FlyoutBarItem.vue:60-79` 从未写入 `data-highlighted`；`_overlay-shared.scss:280-282` 虽有该选择器，但 Reka 的 `RovingFocusGroup` 只读取、不写入该属性（`node_modules/reka-ui/dist/RovingFocus/RovingFocusGroup.js:88`）。当前文字/图标始终是 `--ef-ink-secondary`，只有焦点环 | 鼠标悬停或方向键移动时没有“变白”的反馈，定位当前项只能靠细焦点环；深色底上尤其不明显 | 中等 |
| G2 | 打开时页面其余部分仍可交互（非模态） | `FlyoutBar.tsx:50-55` 使用 `BaseMenu.Root`，未关闭 modal，默认是模态菜单；故事 `FlyoutBar.stories.tsx:128-133` 明确“开着的时候页面其余部分不可交互”；`overlay.md:226` 同样写明 | `FlyoutBar.vue:147` 显式写 `:modal="false"`。Reka 非模态模式不拦截背景指针、不锁定页面滚动，也不把外部内容置为 inert（`DialogContentNonModal.js:70-93` 强制 `trap-focus=false`、`disable-outside-pointer-events=false`） | 展开条开着时仍能滚动、悬停、被读屏浏览页面其余内容，和参考的模态菜单契约不同；点外部才关闭 | 中等 |
| G3 | 视口边缘不翻转、不夹取 | `FlyoutBar.tsx:58-62` 交给 `BaseMenu.Positioner`（`side` + `align="center"`），由浮层库处理碰撞翻转；`overlay.md:225` 明确“放不下时翻到另一侧，黄色竖条跟着换边，始终贴着触发按钮” | `FlyoutBar.vue:85-90`、`95-106` 只用 `getBoundingClientRect()` 算固定 `top/left`，没有任何视口边界判断；`164-165` 的 `data-side` 和 `197-204` 的黄色边也固定为传入值 | 触发按钮靠近窗口右缘时，向右展开的横条会超出视口被裁掉；参考会自动翻到左侧并把 4px 黄条换到右边 | 中等 |
| G4 | 打开时触发按钮不保持反转墨底 | `IconButton.tsx:41-43`：`inverse` 变体有 `data-popup-open:bg-surface-inverse data-popup-open:text-accent-ink-inverse`，浮层基元会把 `data-popup-open` 写到触发元素上 | `IconButton.vue:129-135` 的 `inverse` 只有 `:hover`、`:active`、`.is-pressed` 三种墨底状态；Reka 的 `DialogTrigger` 写的是 `data-state="open"`（`node_modules/reka-ui/dist/Dialog/DialogTrigger.js:47`），不是 `data-popup-open`，`FlyoutBar` 也没有补 `is-pressed` | 用键盘回车/空格打开后焦点进入第一项，触发按钮失去 hover/focus，立刻退回浅灰底灰图标；参考会一直保持墨底黄图标，用户看不出“是哪个按钮开着” | 中等 |
| G5 | 拉开动效缺少稳定的 `clip-path` 基值，且用 keyframes 代替过渡 | `FlyoutBar.tsx:70-74`：Pop-up 常驻 `[clip-path:inset(-12px)]`，用 `transition-[clip-path] duration-(--duration-base) ease-exit`，再用 `data-starting-style` / `data-ending-style` 设裁切终点；`overlay.md:215,224` 指定 `--duration-base`、`ease-exit` 的 `clip-path` 过渡 | `FlyoutBar.vue:208-222` 用 `animation`，`235-257` 的四个 keyframes 只写 `from` 或 `to`；`.ef-flyout` 和 `_overlay-shared.scss:243-258` 都没有常驻 `clip-path`，静止计算值是 `none`。关键帧实际是在 `inset(...)` 与未声明的 `none` 之间插值，且动画被打断时不能像 transition 一样反向 | 拉起/收起的方向大体一致，但起止外扩的 12px（给阴影留的位置）和快速来回切换的表现可能与参考不同，阴影在动画中可能被裁；是否真的出现跳变需浏览器确认 | 轻微 |
| G6 | 没有按字母跳选项 | `FlyoutBar.tsx:134-135` 给每一项传 `label={ariaLabel}`，Base UI 菜单据此做 typeahead；`overlay.md:174` 的菜单键盘清单包含“按字母跳到以它开头的项” | `FlyoutBarItem.vue` 没有 `label` 或 typeahead 逻辑；`FlyoutBar.vue:175-177` 的 `RovingFocusGroup` 只处理方向键和 Home/End（`RovingFocus/utils.js:12-17`） | 输入“复”“打”等首字母不会跳到对应项，键盘用户只能逐个按方向键 | 轻微 |
| G7 | 菜单名称在触发按钮没有 `aria-label` 时会退化成“操作” | `FlyoutBar.tsx:17-21` 说明触发按钮的名称就是横条名称；`FlyoutBar.test.tsx:44-46` 断言菜单名等于触发按钮的“分享” | `FlyoutBar.vue:92-105` 只从触发元素里 `querySelector("[aria-label]")` 取名称；取不到时 `170-173` 的隐藏标题回退成 `label ?? "操作"`。触发按钮靠可见文字或 `aria-labelledby` 命名时不会走这条路径 | 用文字按钮或 `aria-labelledby` 触发时，读屏把菜单读成“操作”而不是按钮名，和参考不一致 | 轻微 |
| G8 | 菜单多了一条隐藏说明 | `FlyoutBar.tsx:57-80` 只渲染菜单本身和菜单项，没有描述文本 | `FlyoutBar.vue:170-173` 渲染 `DialogDescription`“横向工具栏”；Reka 的 `DialogContentImpl.js:98` 会把它接到 `aria-describedby` 上 | 每次进入菜单，读屏会额外播报“横向工具栏”，参考没有这句 | 轻微 |
| G9 | `as` 自定义链接拿不到 `href/target/rel` | `FlyoutBar.tsx:128-142` 的 `LinkItem` 无论是否用 `render` 都展开 `href`、`target`、`rel` | `FlyoutBarItem.vue:44-46` 用 `as` 判断“是不是链接”，但 `70-72` 只在 `tag === "a"` 时绑定 `href/target/rel`；`as` 为路由组件时这些属性全部丢失，只透传 `$attrs` | 文档说“传 href 或 as 就是链接”，但 `as` 为组件且依赖 `href` 的链接不会带上地址，可能无法导航；Reka `render` 场景在参考测试 `FlyoutBar.test.tsx:121-136` 有覆盖 | 轻微 |
| G10 | 选项行高比参考大 | 参考 `FlyoutBar.tsx:105` 的 `text-sm` 在 `theme.css:319-320` 定义为 `.875rem/1.4`，行盒约 19.6px | `_overlay-shared.scss:269` 只设 `font-size: var(--ef-text-sm)`，没有行高；继承 `_reset.scss:16` 的 `line-height: 1.5`，行盒约 21px | 单行图标项看不出差别；带文字的长项换行时比参考高，在固定 40px 横条里更容易顶满或溢出 | 轻微 |
| G11 | 演示站没有“默认打开”的截图态 | 参考故事 `FlyoutBar.stories.tsx:128-133` 有 `Open`，`defaultOpen: true`，专门用于截图核对 | `FlyoutBar.demo.vue` 全部示例默认关闭，没有 `defaultOpen` 变体 | 演示站访客必须手动点开才能看到展开态；边框、黄条、悬停和进场动效缺少固定截图基准，回归时容易漏 | 轻微 |

##### 需浏览器确认
- G5：在 Chromium/Firefox 里录一次开合，确认 `clip-path` 从 `none` 到 `inset(...)` 是否平滑；若浏览器按离散值处理，打开会瞬现，严重度应升到“严重”。同时看阴影在动画期间是否被裁掉。
- G3：把触发按钮放到窗口最右/最下（900px 窄屏也看），确认横条是否越界；静态代码没有翻转或夹取，浏览器里应能直接复现。
- G4：只用键盘回车打开，确认触发按钮颜色；鼠标打开时指针还停在按钮上，会掩盖这个差距。
- G2：展开后滚动页面、悬停/点击背景链接，确认当前非模态行为；同时看读屏是否还能浏览背景内容。
- G1：在亮/暗两种页面下看悬停和方向键移动时的图标颜色，确认当前确实没有 `ink-secondary → ink` 的变化。
- G7/G8：用 NVDA/VoiceOver 听菜单名称与描述，确认是否读“操作 / 横向工具栏”。
- 首次打开定位：当前 `watch(open)` 在 `nextTick()` 后才量触发按钮（`FlyoutBar.vue:119-131`），确认是否有一帧落在 `0,0` 或旧位置。
- 关闭动效：确认 Reka `Presence` 是否让 `[data-state="closed"]` 的收起动画完整播完，以及 Esc 后焦点是否回到触发按钮。

##### 复核
- 已检查的变体/状态：右侧展开、左侧展开、带文字项、`sm/md/lg` 三种触发高度、打开反馈、`defaultOpen` 故事；受控/非受控、点击触发、Esc、点外部、左右方向键循环、Home/End、禁用项、操作项点击关闭、链接项默认不关闭、打开时聚焦第一项、打开态深色主题、1px 外框 + 4px 行动色边、40px 最小高度、20px 图标、10px 横向内边距。
- 未覆盖：没有启动浏览器或截图，没有实际读屏；没有在真实视口边缘验证翻转/夹取；没有测 reduced-motion、RTL、缩放 200%、触屏长按；没有验证 `as` 为具体路由组件时的完整导航。


</details>

<a id="audit-overlay-flyoutbaritem"></a>

### overlay / FlyoutBarItem

- 总体：**中等**
- 差距：0 严重 / 0 中等 / 0 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/overlay/FlyoutBarItem.md`

<details>
<summary>展开 FlyoutBarItem 的完整审计</summary>

#### FlyoutBarItem

##### 结论
- 参考对应：`packages/ui/src/components/flyout-bar/FlyoutBar.tsx` 中的 `FlyoutBarItem`（104–158 行）；故事 `apps/docs/stories/FlyoutBar.stories.tsx`；行为测试 `packages/ui/src/components/flyout-bar/FlyoutBar.test.tsx`。
- 总体差距：中等
- 一句话：尺寸、图标、字体、焦点环、深色底和关闭策略基本对齐；但项的悬停/键盘高亮态实际不生效，禁用项被移出菜单键盘顺序，且缺少参考的按字母跳转与自定义链接转发。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 悬停和键盘高亮不会提亮文字，`data-highlighted` 规则是死代码 | `FlyoutBar.tsx:107` 项类含 `data-highlighted:text-ink`；Base UI 的 `Menu.Item`/`LinkItem` 在指针悬停和键盘高亮时输出 `data-highlighted`（参考测试也依赖菜单项高亮语义） | `_overlay-shared.scss:280` 写了 `&[data-highlighted] { color: var(--ef-ink) }`，但 `FlyoutBarItem.vue:61` 用的是 Reka `RovingFocusItem`；`node_modules/reka-ui/src/RovingFocus/useRovingFocusItem.ts:166-175` 只输出 `tabindex`、`data-orientation`、`data-active`、`data-disabled`，不输出 `data-highlighted`，组件也没有 `:hover` 颜色规则 | 深色横条上文字平时是 `--ef-ink-secondary`（#b3b3b3）。鼠标移上去文字不变色，唯一反馈是光标；参考会变成 `--ef-ink`（#fafafa）。键盘移动时当前只看得到 2px 焦点环，文字同样不提亮 | 中 |
| 2 | 禁用项不可聚焦，键盘和读屏都无法到达 | `FlyoutBar.tsx:150` 把 `disabled` 交给 `BaseMenu.Item`，只输出 `aria-disabled`（测试 `FlyoutBar.test.tsx:99-102` 断言 `aria-disabled="true"`）；Base UI/APG 让禁用 menuitem 留在复合控件的键盘顺序中，可聚焦但不可激活 | `FlyoutBarItem.vue:61` 用 `:focusable="!disabled"`，`:74` 又给 `<button>` 加原生 `:disabled`。原生禁用按钮不能被聚焦；Reka 方向键的候选列表包含该项，但 `focusFirst` 聚焦失败后会跳到下一项（`RovingFocus/utils.ts:45-55`）。初始焦点也被 `FlyoutBar.vue:139` 的 `:not([aria-disabled="true"])` 明确过滤 | 键盘用户按左右方向键会直接跳过“打印”等禁用项，无从知道它存在；读屏也拿不到“不可用”的菜单项。参考实现可以停在禁用项上并朗读禁用状态 | 高 |
| 3 | 缺少按字母/首字跳转（typeahead） | `FlyoutBar.tsx:134-136`：链接项和普通项都把 `aria-label` 同时传给 Base UI 的 `label`，注释写明“只有图标时没有文字可供按字母跳转，用名称代替”；Base UI 菜单据此支持键入跳转 | `FlyoutBarItem.vue:12-24` 没有 `label` 之类的文本检索属性；RovingFocusGroup 的按键映射只有方向键、Home/End/PageUp/PageDown（`RovingFocus/utils.ts:9-18`），没有可打印字符处理 | 菜单打开后输入“复”“打”等首字不会跳到对应项，长菜单只能逐个按方向键 | 中 |
| 4 | `as` 自定义链接组件拿不到 `href` / `target` / `rel` | `FlyoutBar.tsx:130-139` 把 `defined({ href, target, rel })` 全部展开到 `BaseMenu.LinkItem`，再由 `render` 交给路由组件，自定义链接仍收到这些属性 | `FlyoutBarItem.vue:70-72` 只在 `tag === "a"` 时绑定 `href`、`target`、`rel`；`as` 传 Vue 组件时 `tag` 是组件，这三个属性全部被丢弃。`href` 又是声明过的 prop，不会落进 `$attrs` 自动透传 | `<FlyoutBarItem as="RouterLink" href="/detail">` 的 `href` 完全不会到达 RouterLink；依赖 `href` prop 的自定义链接不导航。参考的 `render` 路径会转发 | 中 |
| 5 | 禁用项的自由 `@click` 可能在内部守卫前先执行 | 参考禁用 `Menu.Item` 由 Base UI 拒绝激活，`onClick` 不会被调用；非禁用才执行 `FlyoutBar.tsx:137` / `152` 的 `onClick` | `FlyoutBarItem.vue:64` 先 `v-bind="$attrs"`（消费者的 `onClick` 在这里），`:75` 才绑定内部 `@click`；Vue 的事件合并会先调用 `$attrs` 里的监听器，内部 `onClick` 随后才 `stopImmediatePropagation()`。默认 `<button disabled>` 因原生禁用不会派发 click，但 `as` 自定义组件或禁用链接仍会先触发消费者回调 | 用自定义组件做项时，标了 `disabled` 仍可能执行一次业务回调；参考不会 | 低 |
| 6 | 带文字项的默认行高比参考高 | `apps/docs/stories/FlyoutBar.stories.tsx:63-79` 的文字项；`packages/ui/src/styles/theme.css:319-320` 的 `--text-sm: 0.875rem; --text-sm--line-height: 1.4` | `_overlay-shared.scss:269` 只设 `font-size: var(--ef-text-sm)`（0.875rem），没有行高令牌；`_reset.scss:16` 让页面继承 `line-height: 1.5`，文字项行盒为 21px 而非参考的 19.6px | 横条高度固定且垂直居中，正常单行几乎看不出；文字换行或窄屏时行距、项宽和换行位置会与参考略有差异 | 低 |

补充说明（非缺陷差异）：参考的链接项不接收 `disabled`（`FlyoutBar.tsx:130-139` 没传），当前会移除 `href` 并标 `aria-disabled`（`FlyoutBarItem.vue:68-70`）；当前比参考更严格。关闭策略已对齐：操作项默认关闭，链接项默认不关闭（Base UI `Item` 默认 `closeOnClick=true`、`LinkItem` 默认 `false`；当前 `FlyoutBarItem.vue:46` 的 `closeOnClick ?? !isLink` 等价）。

##### 需浏览器确认
- 实际悬停时计算样式是否确实停在 `--ef-ink-secondary`：静态代码已确认没有 `data-highlighted` 和 `:hover` 规则，但建议截图核对深色横条上的对比度。
- 禁用项在 NVDA/VoiceOver 的可访问树中是否完全不出现，以及左右方向键是否从上一项直接跳到下一项；静态证据指向“不可聚焦”。
- 中文 `aria-label` 的 typeahead 在参考的 Base UI 菜单里实际按首字还是前缀匹配；当前无论哪种都没有实现。
- 自定义 `as` + `href` 的实际导航行为，建议用 RouterLink 或最小自定义链接组件在浏览器里点一次。
- 高对比模式（forced-colors）下焦点环与禁用色是否仍可区分；参考未给项单独写强制色规则。

##### 复核
- 已检查的变体/状态：仅图标项、图标+文字项、`href` 链接项、禁用项、`closeOnClick` 默认与显式覆盖、右侧/左侧展开、`sm/md/lg` 触发按钮高度（32/40/48）、深色固定主题、横向方向键循环、初始焦点、Esc 关闭、`aria-label`/`aria-disabled`/`role`。
- 未覆盖：真实指针悬停与触摸、读屏软件、RTL、Windows 高对比模式、禁用项作为第一项时的打开焦点行为。
- 未改动任何源码，未启动服务。


</details>

<a id="audit-overlay-hovercard"></a>

### overlay / HoverCard

- 总体：**中等**
- 差距：0 严重 / 1 中等 / 9 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/overlay/HoverCard.md`

<details>
<summary>展开 HoverCard 的完整审计</summary>

#### HoverCard

##### 结论
- 参考对应：`packages/ui/src/components/hover-card/HoverCard.tsx`、`popover/panel-style.ts`、共享的 `dropdown-menu/menu-style.ts`、`lib/motion.ts`、`hooks/usePortalScope.ts`、`apps/docs/stories/HoverCard.stories.tsx`、`apps/docs/browser-checks/hovercard.check.ts`、`docs/design/components/overlay.md`、`docs/design/foundations/motion.md`。
- 总体差距：中等
- 一句话：触发延迟、宽限区、键盘、受控和局部主题这些行为骨架与参考一致；主要可见差距是标题行高、退场黄条、视口边距和主题抄写方式，演示与回归测试覆盖也明显少于参考。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 标题行高比参考紧 0.3 | `panel-style.ts:14` `popoverTitle = "text-base font-bold"`；`theme.css:322` `--text-base--line-height: 1.6`；同项目的 Popover 标题也是 1.6（`Popover.vue:202-207`）；`overlay.md:300` 明确“字号同气泡卡片” | `HoverCard.vue:165-170` 的 `.ef-hover-card__title` 写死 `line-height: 1.3` | 单行标题行盒少约 4.8px，标题与说明的整体高度更紧；多行标题更明显，且与同族 Popover 的标题节奏不一致 | 中等 |
| 2 | 面板多出高度上限和内部滚动 | `panel-style.ts:8-11` 只有 `max-w-[min(20rem,var(--available-width))]`、`gap-3`、`p-4`、`text-sm`，没有 `max-height`/`overflow`；`menu-style.ts:28-36` 同；`overlay.md:299` 只约定“最宽 320px” | `_overlay-shared.scss:126-139` 加了 `max-height: var(--reka-popper-available-height, none)`、`overflow-y: auto`、`overscroll-behavior: contain`；`_overlay-roots.scss:153-167` 又重复一套（158、165-166） | 内容高时当前卡片内部滚动、出现滚动条，顶部黄条随内容滚动并被裁切；参考把整块面板交给视口/碰撞处理，不出现内滚 | 轻微 |
| 3 | 关闭时顶部黄条瞬间缩没 | `menu-style.ts:34` 只在 `data-starting-style` 上写 `before:scale-x-0`，没有 ending/closed 的条动画；`menu-style.ts:29` 面板退场只过渡 opacity；`motion.md:147,153` “退场只淡出” | `_overlay-roots.scss:135-142` 在 `[data-state="closed"]::before` 上直接 `scale: 0 1; animation: none;` | 每次关闭，黄色强调条会在面板开始淡出的同一帧消失，而参考是整块面板（含黄条）一起淡出；这是开关一次就能看到的签名动效差别 | 轻微 |
| 4 | 进出场用不可中断的 keyframes，快速开关会跳变 | `menu-style.ts:29` 用 `transition-[opacity,translate]`，两组 duration/easing 一一对应；`motion.ts:5` 位移只写在 starting style，退场不位移 | `HoverCard.vue:144-156,176-198` 用 `ef-hover-fade-in` / `ef-hover-shift-in` / `ef-hover-fade-out` 三组 keyframes；`_overlay-roots.scss:59-76` 同样用 animation | 打开一半立刻关闭、或关闭一半重新打开时，透明度和 4px 位移会从关键帧起点重来，产生跳变；参考的 transition 会从当前值反向。慢速单次开关看不出 | 轻微 |
| 5 | 视口边缘留白比参考少 5px | `HoverCard.tsx:76-81` 的 Positioner 只传 `sideOffset={4}`，没有覆盖 `collisionPadding`；Base UI Positioner 默认 `collisionPadding` 为 5px（上游文档/类型默认值） | `HoverCard.vue:95-104` 未传 `collision-padding`；Reka `PopperContent.js:25` 默认 `collisionPadding: 0` | 320px 视口下参考卡片左右至少留 5px、最大宽度约 310px；当前可贴边、最大 320px。窄屏的留白和可用宽度不同 | 轻微 |
| 6 | 主题总是写在卡片自身，页面级主题不会跟随 | `HoverCard.tsx:61,75` 用 portal ref；`usePortalScope.ts:55-57` 最近的主题是 `<html>` 时不抄；`overlay.md:359` 明确“抄了的话，弹窗开着的时候切换全站主题，弹窗会停在旧主题上” | `HoverCard.vue:101-103` 始终 `:data-theme="theme"`；`overlay-style.ts:90-97` 永远返回 `light`/`dark`；`HoverCard.vue:78-80` 只在打开时 `sync()` | 卡片开着时切换全站主题，当前会停在旧主题直到关闭重开；参考继承 `<html>` 会跟着变。参考 browser-check 的 `underBody` 主题断言在当前 DOM 上也不成立：卡片自己就是 `[data-theme]`，父节点是 Reka 的定位 wrapper，不是 `<body>` | 轻微 |
| 7 | 空字符串 `title` / `description` 仍会渲染 header | `HoverCard.tsx:87-94` 用 `title || description` 和 `title &&` 的真值判断，空串不渲染 | `HoverCard.vue:71-73` 用 `!== undefined` 判断 `hasTitle`/`hasDescription`；`106-110` 无条件渲染 `<p>` | `title=""` 或 `description=""` 时会多出空段落和 4px 的 header gap，面板高度与参考不同；真实内容很少传空串，属边界 | 轻微 |
| 8 | 演示缺少“别的触发元素”和“窄容器” | `HoverCard.stories.tsx:167-193` 的 Triggers（`Button href`、`RouterLink`）；`230-242` 的 Narrow（`w-56` 容器，320px 检查用） | `HoverCard.demo.vue:17-135` 只有 InText / List / Person / Sides / LocalTheme 五段 | `Button href`、路由链接触发、窄容器这三条路径在演示站看不到；参考的 browser-check 也没有可直接对应的演示结构 | 轻微 |
| 9 | 正文演示少第三个站点卡 | `HoverCard.stories.tsx:88-101` 的 InText 有三个 `StationCard`（N-01 / N-07 / E-05） | `HoverCard.demo.vue:21-51` 只有两个 `HoverCard`；第三个“第三岩层营地”是纯文本 | 正文里的第三个预览缺失；参考键盘检查“Tab 到第三个链接”在当前演示上没有对应元素，键盘路径不完整 | 轻微 |
| 10 | 演示用自制标签/进度/头像，宽度和链接焦点环也与参考不同 | `HoverCard.stories.tsx:15-16` 的 `linkClass` 带 `focus-visible:outline-2 outline-offset-2 outline-focus`；`78-82` 用 `TagPair` + `Progress showValue`；`111` 列表 `w-64`；`148-160` Person 用 `Avatar size="lg"`（`Avatar.tsx:28` 为 `size-14` = 56px）、`className="w-64"`、真实 `Tag` | `HoverCard.demo.vue:30-34,44-48` 手写 `.tags` 和 `.bar`（无读数）；`85-90,173-183` 是 40px 自制头像；`148-154` 的 `.link` 没有 `focus-visible` 焦点环；`155` 列表宽 18rem；Person 卡没有 `w-64` | 演示里的标签、进度条（缺 62%/35% 读数）、头像尺寸（40px vs 56px）、卡片宽度和列表宽度都与参考组件成品不同；键盘聚焦链接时只剩浏览器默认轮廓，不是参考的 2px focus 色环 | 轻微 |

##### 需浏览器确认
- **强制色彩下黄条是否显示**：全局 `_overlay-roots.scss:238-244` 把 `::before` 画成 `ButtonText`；组件 scoped `_overlay-shared.scss:116-122` 在 `forced-colors` 下把 `::before` 设为 `display: none`。哪条命中取决于 Teleport 根是否带 `data-v-9b1bb4c7`；参考是隐藏（`menu-style.ts:35`）。需在强制色彩模式下实际看。
- **320px 的左右留白和最大宽度**：当前 `collisionPadding 0`，参考 Base UI 默认 5px。需截图量卡片左右边距、以及参考最大约 310px / 当前 320px 的差别。
- **黄条退场和快速开关**：第 3、4 条是静态可推的行为，但肉眼明显程度需录屏；`overflow-y: auto` 还会把绝对定位在 `top: -1px; left: -1px` 的 `::before` 裁掉顶部/左侧 1px，需看边框接缝是否露出。
- **卡片开着时切换全站主题**：验证当前是否停在旧主题（`HoverCard.vue:78-80` 只在打开时 sync）；局部暗色块下卡片背景是否确实等于 `--ef-surface-raised`。
- **触屏点按链接**：参考文档说触屏不出现（`overlay.md:316`）；Reka `enableTouch` 默认 false，但 `onFocus` 路径是否会在点按链接时短暂开卡，需真机/设备模拟确认。
- **外部 class 改宽**：参考 `className="w-64"` 有效（`HoverCard.test.tsx:108-113`）；当前 scoped `.ef-hover-card[data-v]` 特异性 0,2,0，普通 `.w-64` 是 0,1,0，大概率压不过，需在消费项目里确认是否必须用 `style`。
- **读屏实际播报**：参考与当前都不挂 `aria-describedby`、都没有 dialog 角色（参考单测 `HoverCard.test.tsx:71-79`）；实际播报顺序与是否读到卡片内容，仍需真实读屏确认。

##### 复核
- 已检查的变体/状态：
  - 方向 `top` / `bottom` / `left` / `right`，`align` 的 `start` / `center` / `end`，默认 `bottom + start`，`sideOffset=4`。
  - 打开：hover 600ms、focus 600ms、`defaultOpen`、受控 `open`、`update:open`；关闭：移开 300ms、指针移进卡片、Esc、blur。
  - 键盘：聚焦链接出现、Esc 收起且焦点留在链接、Tab 到下一个链接不进卡片；点击链接照常导航。
  - 主题：局部 `data-theme="dark"`、页面级主题、`inverse` 解析、`data-choice`；暗色下背景取 `surface-raised`。
  - 样式：直角、1px `line`、`surface-raised`、`shadow-sm`、最小 10rem、最大 20rem、`p-4`、`gap-3`、`text-sm`/1.4、标题 `text-base`/700、说明 `ink-secondary`、顶部 50% 宽 7px 高的 `action` 条及 36/32/28 的三角切口、`z-index: 300`、强制色彩边框、`prefers-reduced-motion`。
  - 图标：参考与当前都没有图标，无图标差距。
  - ARIA：参考与当前都不挂 `aria-describedby`、都没有 dialog 角色，行为一致；当前 `titleId`/`descriptionId`（`HoverCard.vue:69-70`）生成并挂到标题/说明元素上（`106-110`），但没有任何 `aria-labelledby`/`aria-describedby` 引用，属未被消费的 id，不构成与参考的行为差距。
  - 属性：`trigger` 用 slot（参考是 prop）、`onOpenChange` 用 `update:open`（Vue 惯用），其余 `side`/`align`/`delay`/`closeDelay`/`open`/`defaultOpen` 对齐；`$attrs` 可把 `id`/`class` 交给面板。
- 未覆盖：
  - 没有启动 dev server / Storybook，没有截图、录屏、真实读屏或触屏测试；当前实现未实际执行。
  - 未验证 Base UI 与 Reka 在 flip/shift、sticky、滚动关闭等定位策略上的全部差异；本次只确认了 `collisionPadding` 默认值。
  - 未验证 RTL / `inline-start` / `inline-end`（参考 `enterFromSide` 有逻辑方向，当前 `side` 类型只有物理方向）。
  - 未验证外部 class 覆盖、强制色彩下黄条命中、`overflow-y: auto` 对黄条的裁剪，已列入“需浏览器确认”。
  - 当前 `HoverCard.test.ts:27-63` 只有 2 个用例；参考有 11 个单测 + 7 个 browser-check。delay 不立即出现、移入卡片不关、移开关闭、Esc、Tab、`defaultOpen`、无 header、`className`/`id`、RouterLink、局部主题、四方向 4px、320px 都没有回归测试。


</details>

<a id="audit-overlay-popover"></a>

### overlay / Popover

- 总体：**中等**
- 差距：0 严重 / 3 中等 / 8 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/overlay/Popover.md`

<details>
<summary>展开 Popover 的完整审计</summary>

#### Popover

##### 结论
- 参考对应：`packages/ui/src/components/popover/Popover.tsx`、`panel-style.ts`、共享的 `dropdown-menu/menu-style.ts`、`apps/docs/stories/Popover.stories.tsx`、`apps/docs/browser-checks/popover.check.ts`、`docs/design/components/overlay.md`。
- 总体差距：中等
- 一句话：面板的形状、尺寸、间距、字体和动效时长基本对齐；主要差距在可访问名称、标题语义和“非模态不锁焦点”的行为，演示稿也有几处可见的简化。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 无标题时 `aria-label` 不生效，面板仍被触发按钮命名 | `Popover.test.tsx:119-135`：触发按钮“打开”，面板传 `aria-label="快速编辑"`，期望 dialog 名称为“快速编辑”；`Popover.tsx:16-17` 明确“没有 title 时自己传 aria-label”；`overlay.md:290` 同义 | `Popover.vue:77-81` 只在有 title 时挂 `aria-labelledby`；`Popover.vue:96-104` 的 `namePanel()` 在无 title 时直接返回；`node_modules/reka-ui/dist/Popover/PopoverContentImpl.js:168` 无条件把 `aria-labelledby` 指向触发按钮 `triggerId`。两者同时存在时 `aria-labelledby` 优先，`aria-label` 被忽略 | 读屏会把“打开”这类触发文字当成面板名称，而不是作者传入的面板标签；参考的单测场景当前会失败。演示里 IconButton 的标签恰好与面板标签相同，掩盖了这个问题 | 中等 |
| 2 | 有标题时用 `aria-label` 覆盖了标题关系，且标题元素不是 `<h2>` | `Popover.tsx:67-80` 使用 `BasePopover.Title`；Base UI 的 Title 渲染 `<h2>`；`popover.check.ts:23-28` 通过 `aria-labelledby` 找标题并断言文本为“显示” | `Popover.vue:142-145` 标题是 `<p class="ef-popover__title">`；`Popover.vue:96-104` 的 `namePanel()` 把 `aria-label` 设成标题文本并 `removeAttribute("aria-labelledby")`；`Popover.test.ts:43-48` 反而断言“有 aria-label、无 labelledby” | 面板名称仍能读到，但标题不再是可导航的 heading，读屏也失去 dialog 与标题的关联；参考的 browser-check 读取 `aria-labelledby` 会拿不到值 | 中等 |
| 3 | 键盘焦点被锁在面板内，Tab 不能移出，和参考“不锁焦点、焦点移出即关”相反 | `Popover.tsx:32-35` 注释：不是模态，焦点移出会关；`overlay.md:288-290`、`overlay.md:371`：焦点移入但不锁住，焦点移出去会关；`Popover.test.tsx:66-81` 覆盖焦点进入与 Esc 返回 | `Popover.vue:130-141` 使用 Reka `PopoverContent`；`node_modules/reka-ui/dist/Popover/PopoverContentImpl.js:144-147` 给 FocusScope 传 `loop` 且 `trapped=false`；`FocusScope.js:171-190` 在最后一个可聚焦元素上按 Tab 会 `preventDefault()` 并回到第一个；`PopoverContentNonModal.js:144-149` 只关掉焦点陷阱，没有关掉 loop | 键盘用户 Tab/Shift+Tab 只能在面板里循环，无法把焦点移到页面其余部分；因此参考里“焦点移出关闭”的路径在键盘上不存在，非模态面板实际表现得像模态 | 中等 |
| 4 | 面板多出 `max-height` + 内部滚动，参考面板没有内滚 | `panel-style.ts:8-11` 只有 `w-max max-w-[min(20rem,var(--available-width))]`、`p-4`、`gap-3`，没有高度上限或 overflow；`overlay.md:267` 只约定“宽度跟着内容走，最宽 320px” | `_overlay-shared.scss:126-139` 增加 `max-height: var(--reka-popper-available-height, none)`、`overflow-y: auto`、`overscroll-behavior: contain`；`_overlay-roots.scss:153-167` 重复同一套 | 长内容会出现面板内部滚动条，标题和顶部强调条跟着内容滚；参考是把面板整体交给视口/碰撞处理。超出视口时的观感不同 | 轻微 |
| 5 | 关闭时顶部强调条瞬间缩没，参考退场只淡出、条保持原样 | `menu-style.ts:34` 只在 `data-starting-style` 上写 `before:scale-x-0`，没有 ending/closed 的条动画；`menu-style.ts:29` 面板退场只过渡 opacity；`overlay.md:271` “退场只淡出” | `_overlay-roots.scss:135-142` 在 `[data-state="closed"]::before` 上直接 `scale: 0 1; animation: none;`；`Popover.vue:191-193` 只给面板 200ms 淡出 | 每次关闭，黄色强调条会在面板开始淡出的同一帧消失，而参考是整块面板一起淡出；这是每次开关都能看到的差别 | 轻微 |
| 6 | 进出场用 keyframes 而不是可中断的 transition，快速开关会跳变 | `menu-style.ts:29` 用 `transition-[opacity,translate]`，并用两组 duration/easing 一一对应；`motion.ts:5` 位移只写在 starting style，退场不位移 | `Popover.vue:181-193` 用 `ef-popover-fade-in` / `ef-popover-shift-in` / `ef-popover-fade-out` 三组 animation；`_overlay-roots.scss:59-76` 同样用 animation | 打开到一半立刻关闭、或关闭到一半重新打开时，动画会从关键帧起点重新开始，出现透明度/4px 位移的跳变；参考的过渡会从当前值反向。慢速单次开关看不出来 | 轻微 |
| 7 | 演示的“基本”面板用了 Checkbox，参考是 Switch | `Popover.stories.tsx:10,26-29`：引入 `Switch`，面板里是“缩略图”“紧凑行距”两个 Switch，内层只有 `flex flex-col`，没有额外 gap | `Popover.demo.vue:10,44-47` 用 `Checkbox`；`Popover.demo.vue:149` 的 `.stack` 还加了 `gap: 0.75rem` | 参考表达“立即生效的设置”，当前看起来像需要提交的复选表单；控件尺寸、行高和面板总高度都不同（参考 Switch 轨道 `h-7 w-13`，见 `Switch.tsx:110`） | 轻微 |
| 8 | 快速改名触发按钮多出默认斜箭头 | `Popover.stories.tsx:70-75`：`<Button variant="text" iconEnd={null}>改名</Button>`，明确去掉箭头 | `Popover.demo.vue:66-68` 只写 `variant="text"`；`Button.vue:156-160` 在 text 变体下默认渲染 `ArrowCorner` | 当前“改名”按钮右侧多一个斜箭头，参考没有；触发器的视觉重量和宽度不同 | 轻微 |
| 9 | 说明面板里的链接没有下划线 | `Popover.stories.tsx:127-129`：链接类名 `underline underline-offset-4` | `Popover.demo.vue:96` 的 `<a href="#quota">` 没有 underline 类；`Popover.demo.vue:152` 只设了颜色和 `text-underline-offset`；`_reset.scss:58-61` 把 `a` 的 `text-decoration` 设为 `inherit`，即默认没有线 | “查看核定记录”和普通正文同色、无线，链接的可点击性不可见；参考有明确下划线 | 轻微 |
| 10 | 快速改名的操作区间距和语义与参考 ButtonGroup 不一致 | `ButtonGroup.tsx:23-25`：`md: gap-3`（12px）；`ButtonGroup.tsx:36` 默认 `gap="md"`；`ButtonGroup.tsx:41-50` 输出 `role="group"`；`Popover.stories.tsx:91-100` 用它包“取消/保存” | `Popover.demo.vue:73-78` 用普通 `div.actions`；`Popover.demo.vue:150` 设 `gap: 0.5rem`（8px），没有 `role="group"` | 两个按钮比参考近 4px；演示里的操作组也没有组语义。纯视觉差距小，但和参考的按钮组规范不一致 | 轻微 |
| 11 | 演示缺少参考的默认打开静态状态 | `Popover.stories.tsx:144-156`：`Open` story 用 `defaultOpen: true`，并加 `min-h-72` 装饰器，专门供截图核对 | `Popover.demo.vue:35-133` 没有任何 `defaultOpen` 用法，所有面板都要交互后才出现 | 演示站无法直接看到“打开的样子”的静态快照，视觉评审少了一个基准状态 | 轻微 |

##### 需浏览器确认
- **强调条是否被 `overflow-y: auto` 裁掉 1px / 随内容滚走**：参考面板没有 overflow，`::before` 用 `top: -1px; left: -1px` 盖住边框；当前 `_overlay-shared.scss:126-139` 加了 `overflow-y: auto`，按 CSS 规则绝对定位的 `::before` 会被裁剪到 padding box，且长内容滚动时会跟着滚。需截图确认顶部是否露出 1px 边线、滚动时条是否消失。
- **外部 class 覆盖面板尺寸**：参考 `Popover.tsx:66` 用 `cn(popoverPanel, className)`，测试 `Popover.test.tsx:119-135` 传 `className="w-64"`；当前 `Popover.vue:133-135` 只是把 attrs 合并到 `.ef-popover`，scoped 样式会编译成 `.ef-popover[data-v-*]`（特异性 0,2,0），普通 `.w-64`（0,1,0）大概率压不过。需在消费项目里确认传 class 是否能改宽/改内边距，还是必须 `!important`/内联样式。
- **视口边缘的碰撞留白**：参考 Base UI Positioner 默认 `collisionPadding` 为 5px，参考包装层没有覆盖；当前 Reka `PopperContent.js:25` 默认 `collisionPadding: 0`。贴近视口边缘时当前面板可能比参考少 5px 留白，需截图对比。
- **快速开关的动画跳变**：第 6 条是静态可推的 animation 行为，但跳变是否肉眼明显取决于操作速度，建议录屏/截图对照。
- **读屏实际播报**：第 1、2 条可按 ARIA 规则静态判定；实际 VoiceOver/NVDA 是否把标题读成 heading、无标题面板读成触发文字，需真实读屏确认。

##### 复核
- 已检查的变体/状态：
  - `side`：`top` / `right` / `bottom` / `left`；`align`：`start` / `center` / `end`；默认 `bottom + start`，`sideOffset=4`。
  - 有标题 + 说明、只有标题、只有说明、无标题 + `aria-label`、受控 `open`、`defaultOpen`、`PopoverClose`、点外面、Esc、焦点进入与返回、非模态滚动/点击、局部主题、`forced-colors`、`prefers-reduced-motion`。
  - 面板：直角、1px `line`、`surface-raised`、`shadow-sm`、最小 10rem、最大 20rem、16px 内边距、12px 内容间距、14px/1.4 正文、16px/1.6 加粗标题、`ink-secondary` 说明、顶部 50% 宽 7px 高的 action 条及 36/32/28 的三角切口，均与参考一致。
  - 参考与当前都没有 Popover 级别的尺寸变体、disabled、loading 状态；触发器的禁用/加载由 Button/IconButton 自身负责，本次不计为 Popover 差距。
- 未覆盖：
  - 没有启动 dev server / Storybook，也没有做像素截图或真实读屏。
  - 未验证 RTL / `inline-start`、`inline-end` 方向和嵌套 `data-theme="inverse"` 的主题解析。
  - 未覆盖空字符串 `title` / `description` 的边界（当前 `hasTitle` 用 `!== undefined`，会渲染空标题/空说明；参考用 truthy 判断。空标题时 `namePanel()` 提前返回，面板仍由 Reka 的触发按钮 `aria-labelledby` 命名）。
  - 未验证外部 class 的实际计算样式、视口边缘 5px 留白、强调条裁剪/滚动，已列入“需浏览器确认”。
  - 未运行当前 `Popover.test.ts`；报告中关于焦点循环的结论来自 Reka 源码静态推演。


</details>

<a id="audit-overlay-popoverclose"></a>

### overlay / PopoverClose

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/overlay/PopoverClose.md`

<details>
<summary>展开 PopoverClose 的完整审计</summary>

#### PopoverClose

##### 结论
- 参考对应：`packages/ui/src/components/popover/Popover.tsx:89-96`（`PopoverCloseProps` 与 `PopoverClose`）；故事 `apps/docs/stories/Popover.stories.tsx:30-34,91-100`；单元测试 `Popover.test.tsx:83-101`；浏览器检查 `apps/docs/browser-checks/popover.check.ts:13-33,73-91`。
- 总体差距：轻微
- 一句话：关闭动作、无额外 DOM、原生 button 语义、`type="button"` 与子按钮自身回调保留都与参考一致，组件本身没有图标/排版/尺寸/动效；剩余差异是插槽“单个可交互元素”契约未约束、演示行动区没有按参考用 `ButtonGroup`（8px 对 12px、缺 `role="group"`/换行），以及一条参考有、当前缺的子按钮点击回调测试。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 插槽未约束为“单个可交互元素”；纯文本或多子节点时，关闭行为不完整 | `Popover.tsx:89-92` 的 `PopoverCloseProps` 明确要求 `children: ReactElement`；`:95-97` 用 `BasePopover.Close render={children}`，一个子元素即整个关闭控件 | `PopoverClose.vue:16-19` 只有 `<slot />`，没有单子节点类型或运行时约束；`types/props.ts:138` 生成的 `PopoverCloseProps` 也不含 children 约束；Reka `Primitive/Slot.js:11-28` 只把 attrs 合并到第一个非注释节点，其余节点原样保留 | 正常用法（包一个 `Button`）无差异。若写成 `<PopoverClose>完成</PopoverClose>`，文本节点没有可挂载的点击目标，点了不关；若直接放“图标 + 文字”两个节点，只有第一个节点拿到关闭处理器，另一半是死区。参考在编译期就拒绝这种写法 | 轻微 |
| 2 | 演示中的关闭按钮行动区没有用 `ButtonGroup`，间距、换行与分组语义和参考不一致 | `Popover.stories.tsx:30-34,91-100` 都把 `PopoverClose` 放进 `<ButtonGroup align="end">`；`ButtonGroup.tsx:25,36` 默认 `gap-3` = 12px，`:42` 输出 `role="group"`，`:50` 是 `flex flex-wrap items-center justify-end` | `Popover.demo.vue:48-52,73-78` 用普通 `<div class="actions">` 包 `PopoverClose`；`:150` `.actions { display:flex; justify-content:flex-end; gap:0.5rem; }`，8px、无 `role="group"`、无 `flex-wrap` | QuickEdit 里“取消 / 保存”两键间距 8px，参考是 12px；窄面板或长文案时当前不换行，可能横向挤出；读屏不会把这两个行动按钮报成一组。注意这是演示层继承，不是 `PopoverClose` 本体样式——它本身零样式，和参考一致 | 轻微 |
| 3 | 缺“子按钮自身点击回调仍保留”的当前测试 | `Popover.test.tsx:83-101` 在 `PopoverClose` 内按钮上挂 `onClick={onDone}`，点击后断言 `onDone` 恰好调用一次且面板关闭 | `Popover.test.ts:51-70` 只挂 `PopoverClose` + `Button`，点击后只断言面板为 `null`，没有子按钮回调断言；实现上 Reka `Slot.js:17` 用 `mergeProps(attrs, child.props)` 合并监听，静态上应保留 | 当前没有运行时差异；后续若替换包装层或调整合并顺序，可能出现“按钮自己的逻辑丢了”而测试不报 | 轻微（测试覆盖） |

##### 需浏览器确认

- 点击“完成 / 取消 / 知道了”后面板关闭，焦点是否回到触发按钮：Reka `PopoverContentNonModal.js:134-139,146-153` 静态显示关闭后会把焦点还给 trigger；当前 `Popover.test.ts` 没有断言这条路径，参考 browser-check 也只测了 Esc 回焦（`popover.check.ts:13-33`）。需键盘实测点击关闭路径。
- 关闭瞬间的退场动效：`PopoverClose` 本身无动效；参考面板由 `menuPanel` 的 `transition-[opacity,translate]` 与 `data-ending-style:opacity-0` 负责（`dropdown-menu/menu-style.ts:29-30`），当前由 `Popover.vue:181-193` 的 `ef-popover-fade-out` 负责。两者时长、位移与缓动是否一致需录屏/采样，这一项属于 Popover 面板，不应归因于 Close。
- 窄面板或本地化长标签下的行动区：当前 `.actions` 不换行（`Popover.demo.vue:150`），参考 `ButtonGroup` 会 `flex-wrap`（`ButtonGroup.tsx:50`）。在 320px 宽面板、长按钮文案时是否溢出，需浏览器量实际宽度。
- 亮/暗/反色主题下关闭按钮的观感：`PopoverClose` 没有自有颜色或状态样式，完全继承 `Button`；若要逐像素核对需截图，但差异应归到 Button/Popover，而不是本组件。

##### 复核

- 已检查的变体/状态：Playground 的“完成”（默认 control / sm）、QuickEdit 的“取消”（light / sm，位于 `<form>` 内，旁边是 submit 的“保存”）、右对齐 demo 的“知道了”（直接子节点）；点击关闭、键盘 Enter/Space、表单内默认 `type="button"`、禁用子按钮、纯文本/多子节点的静态路径；参考 Playground / QuickEdit / Placement / Open 四个故事、`Popover.test.tsx:83-101`、`popover.check.ts:13-33,35-51,73-91`。
- 对齐确认：无额外 DOM（参考 `render` ↔ 当前 `as-child`）；点击触发关闭（参考由 `BasePopover.Close` 接管，`Popover.tsx:95-97` ↔ 当前 Reka `PopoverClose.js:29-33` 调 `onOpenChange(false)`）；子按钮自身 `onClick` 由合并保留（Reka `Slot.js:17`）；`type="button"` 由 Reka 传入（`PopoverClose.js:29-33`），参考故事里的 `Button` 默认也是 button 类型（`Button.tsx:353,367`）；关闭后焦点回归由 Reka 处理（`PopoverContentNonModal.js:134-139,146-153`），实际路径仍需浏览器确认；图标、字体、尺寸、圆角、颜色、ARIA 均无组件自有实现，参考与当前都只输出子按钮本身。
- 未覆盖：真实浏览器焦点轨迹、退场动画逐帧、窄屏/长文案、触屏读屏、RTL、`disabled` 子按钮的显式测试；当前没有独立的 `PopoverClose.demo.vue` / `PopoverClose.test.ts`（`node scripts/audit.mjs` 会提示，父组件 Popover 已覆盖），参考同样没有独立 story，只在 Popover 故事和测试中出现。参考 Placement 复用 Playground 的完整面板内容、另有默认打开的 Open 截图故事（`Popover.stories.tsx:135-155`），当前右对齐 demo 只有一个“知道了”按钮且没有 Open 故事；这属于 Popover 演示复刻差异，不是 Close 本体差异，但关闭按钮在真实宽度面板中的位置未做截图核对。


</details>

<a id="audit-overlay-tooltip"></a>

### overlay / Tooltip

- 总体：**中等**
- 差距：1 严重 / 0 中等 / 0 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/overlay/Tooltip.md`

<details>
<summary>展开 Tooltip 的完整审计</summary>

#### Tooltip

##### 结论
- 参考对应：`packages/ui/src/components/tooltip/Tooltip.tsx`（同文件的 `TooltipProvider`）、`apps/docs/stories/Tooltip.stories.tsx`、`apps/docs/browser-checks/tooltip.check.ts`
- 总体差距：中等
- 一句话：底、字、内边距、宽度、三角尺寸、延迟、200ms 淡入 + 4px 位移都与参考一致；真正的差距在读屏描述链路，以及小三角和贴边碰撞的定位简化。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 触发元素没有常驻的 `aria-describedby` 描述，关闭时读屏完全拿不到提示文字 | `Tooltip.tsx:76-91` 在 `<body>` 下渲染常驻 `<span hidden>`；`:112` 生成 id；`:119-133` 把 id 追加到触发元素的 `aria-describedby`（并处理 disabled 与同名情况）；`:147` 渲染。测试 `Tooltip.test.tsx:68-78` 在未打开时断言 accessible description；浏览器检查 `tooltip.check.ts:69-78` 同样在未打开时读取。规范 `docs/design/components/overlay.md:256` 明确要求“挂一份常驻的隐藏文字”。 | `Tooltip.vue:110-127` 只渲染 `TooltipTrigger` 和 `TooltipContent`，没有描述节点，也没有 `aria-describedby` 计算。Reka 的实现是打开时才在触发元素上写 `aria-describedby`（`node_modules/reka-ui/dist/Tooltip/TooltipTrigger.js:100`），描述副本则位于浮层内部（`TooltipContentImpl.js:149-157`）。 | 键盘聚焦后到浮层挂载前的这段时间描述为空；关闭后读屏用户无法通过触发元素获知提示内容；依赖静态 `aria-describedby` 的测试/辅助技术直接失败。 | 严重 |
| 2 | 提示内容与触发元素 `aria-label` 一字不差时，仍然建立描述关联 | `Tooltip.tsx:118-123` 比较 `content.trim()` 与 `aria-label.trim()`，相同则 `described=false`，不克隆 `aria-describedby`；测试 `Tooltip.test.tsx:80-90`；规范 `overlay.md:247,256` 要求图标按钮的提示与 `aria-label` 一致时不要重复关联。 | `Tooltip.vue` 没有同名判断；`Tooltip.vue:110-112` 的 Trigger 直接交给 Reka。Reka 在打开时无条件把隐藏描述 id 挂到触发元素（`TooltipTrigger.js:100`）。`Tooltip.demo.vue:40-51` 的四个工具栏按钮正是“提示文字 = aria-label”的场景。 | 打开提示后，按钮的可访问名称与描述相同，部分读屏会重复播报同一句；与参考刻意规避的行为不一致（实际播报是否重复需 NVDA/VoiceOver 确认）。 | 中 |
| 3 | 触发元素已有的 `aria-describedby` 不合并，打开提示时提示描述会丢失 | `Tooltip.tsx:125-132` 读取已有的 `aria-describedby`，字符串时拼成 `existing + " " + descriptionId`；测试 `Tooltip.test.tsx:92-109` 断言已有说明与提示说明同时存在。 | `Tooltip.vue:110-112` 没有合并逻辑。Reka 通过 `Primitive/Slot.js:17` 的 `mergeProps(attrs, childProps)` 合并，子元素自身的 `aria-describedby` 在后、会覆盖 Reka 写入的提示 id；`Tooltip.vue:114-127` 也没有补偿。 | 已经带有说明文字的控件（如“需要管理员权限”）在提示打开时，读屏只读旧说明，提示内容丢失；参考会同时读出两段。 | 中 |
| 4 | 小三角固定对准面板中线，不对准触发元素 | `Tooltip.tsx:167-173` 使用 `BaseTooltip.Arrow`，箭头由 floating-ui 按触发元素锚点计算 `arrowStyles`（Base UI `TooltipArrow.js`：positioned against the tooltip anchor）；规范 `overlay.md:239` 写“一个小三角指向触发元素”，`:254` 写“指向触发元素”。 | `Tooltip.vue:190` 注释明确“始终对准面板中线”；`:205-223` 四边都用 `calc(50% - 4px)` 固定在面板中心。 | `align="start"` / `align="end"` 时，尤其按钮窄、提示宽，三角会指向触发元素旁边的空白；碰撞翻转/水平位移后同样指错。默认 `align="center"` 且未位移时看不出来。 | 中 |
| 5 | 贴视口边缘时缺少参考的 5px 碰撞内边距 | `Tooltip.tsx:149-154` 只传 `side` / `align` / `sideOffset`，未覆盖 Base UI `TooltipPositioner` 的默认 `collisionPadding=5`、`arrowPadding=5`（`@base-ui/react@1.9.0` 的 Positioner 默认值）。 | `Tooltip.vue:115-120` 未传 `collision-padding`；Reka `PopperContent.js:21,25` 默认 `arrowPadding: 0`、`collisionPadding: 0`。当前自定义三角又没接入 Reka 的 arrow middleware。 | 提示贴近视口边缘时可以紧贴甚至被裁切，参考始终留 5px 安全边；边缘翻转的位置和三角落点也不同。 | 轻 |
| 6 | 演示没有“强制打开”的状态，无法同屏核对四方向/无三角/富文本 | `Tooltip.stories.tsx:51-63` 的 `Sides` 四个提示全部 `open`；`:97-123` 补充说明也 `open`；`:125-128` 的 `NoArrow` 同样 `open`。 | `Tooltip.demo.vue:25-33` 四方向、`:59-67` 补充说明、`:74-82` 无三角都依赖 hover 才出现，没有 `open` 的演示变体。 | 演示站和截图无法一次看到四个方向、无三角与富文本的真实排布；属于交付验证缺口，不是运行时缺陷。 | 轻 |

##### 需浏览器确认
- 四方向 × `align`（start/center/end）下小三角的实际落点，尤其是 `align=start/end` 与视口边缘碰撞后；代码已能确定当前固定在面板中线，但具体偏离多少需截图。
- `collisionPadding=0` 与参考 5px 在窗口四边的实际观感（是否贴边、裁切或提前翻转）。
- 300ms 首次悬停、相邻提示 400ms 内跳过延迟、键盘聚焦立即出现、Esc 关闭后焦点留在触发元素——静态看 Reka 的 Provider/Root 路径存在，需实测时序。
- 指针快速移出窗口时是否立即关闭：Reka 的 grace area 依赖后续 `pointermove` 才触发 `onPointerExit`（`node_modules/reka-ui/dist/shared/useGraceArea.js:44-60`），与参考 closeDelay 0 可能有差别。
- 亮色/暗色/`data-theme="inverse"` 容器内提示是否按参考取反，提示内 `Kbd` 在深底/浅底上的对比度。
- `forced-colors` 下透明边线是否显形为 `CanvasText`、三角是否隐藏。
- 同名提示在 NVDA/VoiceOver 下是否真的重复播报（代码差异确定，播报结果需 AT 实测）。

##### 复核
- 已检查的变体/状态：`side` top/bottom/left/right；`align` start/center/end；`arrow` true/false 与 `sideOffset` 8/2；`delay` 默认 300、Provider 300/400；`open` / `defaultOpen` / `disabled`；`hover` / `focus` / `instant-open` / `closed`；200ms `ease` 淡入 + 4px 方向位移、退场只淡出；浅色/深色/反色主题；`max-width` 16rem、padding 6px/10px、`text-sm` 14px/1.4、无圆角、无阴影；`TooltipProvider`。
- 已核对一致项：面板颜色 `surface-raised` + `ink`（反色主题）、透明 1px 边线、256px 最大宽、6px/10px 内边距、14px/1.4、`overflow-wrap:anywhere`、8px 方块转 45°、`sideOffset` 8/2、300ms 延迟、200ms `ease`、4px 位移、`instant-open` 不过渡、`forced-colors` 隐藏三角、`prefers-reduced-motion` 全局降为近零。对应参考 `Tooltip.tsx:20,152,155-173`、`theme.css:319-320,361,366,375,390`；当前 `Tooltip.vue:135-181,192-223`、`_tokens.scss:286,309,313,319,331`。
- 未覆盖/无法静态确认：真实读屏播报、真实视口边缘碰撞、动画逐帧、触屏手势、跨浏览器 forced-colors。
- 附带发现：`.ef-tooltip` 在全局 `_overlay-roots.scss:171-200` 和组件 `Tooltip.vue:135-181` 各定义了一套样式与动画。当前数值一致，scoped 选择器特异性更高，实际以组件内一套为准，暂无可见差异；建议后续合并，避免两处漂移。
- 测试覆盖：当前 `Tooltip.test.ts:30-98` 只有 4 条（聚焦打开、禁用、受控打开、Provider 内打开），未覆盖参考的鼠标悬停、Esc、常驻描述、同名去重、已有 `aria-describedby` 合并、主题反色、相邻提示延迟；参考 `Tooltip.test.tsx` 有 11 条，`tooltip.check.ts` 另有 3 条浏览器检查。


</details>

<a id="audit-overlay-tooltipprovider"></a>

### overlay / TooltipProvider

- 总体：**中等**
- 差距：0 严重 / 2 中等 / 1 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/overlay/TooltipProvider.md`

<details>
<summary>展开 TooltipProvider 的完整审计</summary>

#### TooltipProvider

##### 结论
- 参考对应：`packages/ui/src/components/tooltip/Tooltip.tsx:24-48` 的 `TooltipProvider`（默认 `delay=300`，`timeout` 交给依赖的 400ms 默认值）；`apps/docs/stories/Tooltip.stories.tsx:66-95` 的工具栏故事；`apps/docs/browser-checks/tooltip.check.ts:31-51`；规范 `docs/design/components/overlay.md:252-253`。
- 总体差距：中等
- 一句话：默认值、单次 `delay` 覆盖、键盘聚焦立即出现、Esc 关闭都与参考一致；真正的差距集中在“相邻提示切换”的组状态——当前 Reka 的 skip-delay 会在新提示顶掉旧提示时开始倒计时，在切换后的提示上停留超过 400ms，再移到下一条就重新等 300ms；且旧提示仍播 200ms 淡出，切换会短暂重叠。Provider 不渲染 DOM，图标、排版、尺寸、圆角、颜色和 ARIA 没有自身差距。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 即时阶段会在“仍有一个提示可见”时被 400ms 计时器重置 | `Tooltip.tsx:42` 把 `delay`/`timeout` 交给 Base UI Provider。参考锁定的 Base UI 1.9.0（`pnpm-lock.yaml:300-302`）在 `packages/react/src/floating-ui-react/components/FloatingDelayGroup.tsx:216-241` 中：新提示打开时先 `timeout.clear()`，再把当前 id 设为新提示并令 `delay.open=0`；只有当前 id 的提示关闭时才在 `:178-201` 启动 timeout 重置。规范 `overlay.md:252`“第一个出现之后移到旁边的不用再等”，浏览器检查 `tooltip.check.ts:39-44` 只验证了“马上移到下一条”。 | `TooltipProvider.vue:36` 把 `timeout` 映射为 Reka 的 `skip-delay-duration`。Reka 2.12 `node_modules/reka-ui/dist/Tooltip/TooltipProvider.js:49-63` 的 `onClose` 不判断关闭的是不是当前提示，任何一次关闭都会启动重置计时；新提示打开时 `TooltipRoot.js:66-72` 会派发 `TOOLTIP_OPEN`，旧提示由 `TooltipContentImpl.js:121` 监听并关闭，于是旧提示的 `onClose` 在新提示的 `onOpen` 之后启动 400ms 计时。 | 在 A 上出现提示后移到 B，B 仍会立即出现；但在 B 上停留超过 400ms 再移到 C，C 会重新等约 300ms。只有连续快速扫过时才符合“相邻提示不用再等”。读提示时多停一会儿就会觉得工具栏卡顿。 | 中等 |
| 2 | 相邻交接时旧提示仍播放 200ms 退场淡出，和新提示重叠 | `Tooltip.tsx:158-164` 的浮层类名含 `data-instant:transition-none`，`:160` 注释明确“键盘聚焦、移到相邻的提示时……整个不过渡”。Base UI 1.9.0 在 `FloatingDelayGroup.tsx:234-237` 打开新提示时先把前一个设为 instant phase 再关闭；`packages/react/src/tooltip/root/TooltipRoot.tsx:102-118` 对“因兄弟提示打开而关闭”（reason `none`）也强制 `instantType='delay'`。规范 `overlay.md:253` 要求指针扫过时“提示是换内容，不是一个个重新飞进来”。 | `Tooltip.vue:168-172` 只有 `data-state="delayed-open"` 播淡入 + 4px 位移；`:174-177` 的 `instant-open` 只关掉了进场动画；`:179-181` 对所有 `data-state="closed"` 一律播 `ef-tooltip-fade-out`，时长 `--ef-duration-fast` = 200ms（`_tokens.scss:313`）。Reka 没有把“相邻切换”的 instant 状态传给正在关闭的浮层，`TooltipProvider.vue:36-37` 也没有补偿。 | 从 A 移到 B 时，B 立即出现，A 还在原地淡出约 200ms；工具栏切换会短暂同时看到两块提示（重影），与参考的“换内容”观感不同。 | 中等 |
| 3 | 初始打开或条件卸载时，Provider 的即时阶段没有同步 | 参考 `Tooltip.tsx:42` 使用的 Base UI 1.9.0 `FloatingDelayGroup.tsx:216-241` 是 layout effect，初次渲染即 `open` 的提示会立即成为当前提示并把组延迟设为 0；`:253-265` 在仍打开的提示卸载时清空当前 id、恢复初始延迟并清掉 timeout。 | Reka `TooltipRoot.js:66-72` 使用普通的 `watch(open, ...)`，没有 `immediate`，也没有卸载时通知 Provider 的钩子；`TooltipProvider.vue` 只做包装和传参。`Tooltip.vue:104-108` 的受控/默认打开提示不会在挂载时触发 Provider 的 `onOpen`。 | 在 Provider 里放一个初始 `open`/`defaultOpen` 的提示时，相邻提示第一次悬停仍等 300ms；一个打开中的提示被条件卸载后，Provider 会停在即时阶段，下一次相邻提示少等一次延迟。属于边缘场景，但状态与参考不一致。 | 轻微 |

##### 需浏览器确认
- 在 Provider 组里悬停 A → 移到 B → 停留 450ms → 再移到 C，实测 C 是否仍等待约 300ms。静态代码路径指向“会等待”，但需要用故事页计时或录屏确认。
- A → B 切换后的 0–200ms 内是否同时存在两个 `.ef-tooltip` 节点、肉眼是否看到重影。当前关闭动画为 200ms；参考为 `data-instant` 无过渡，截图/慢放最能说明差异。
- 初始 `open`/`defaultOpen` 与“打开中卸载”两种边缘场景需要专门用例；当前故事页和现有测试都没有覆盖。
- 300ms 首次延迟、400ms `timeout` 的真实计时误差，以及自定义 `timeout=0/1000` 时 Reka 的计时行为。数字静态一致，实际计时需浏览器确认。
- `prefers-reduced-motion: reduce` 下全局把动画压到 0.01ms（`_tokens.scss:464-474`），视觉重叠基本不可见，但差距 1 的组状态计时不受影响，仍需确认交互延迟。
- Provider 本身不产生 DOM，无图标、排版、尺寸、圆角、颜色或 ARIA 可截图；组内提示的 ARIA 由 `Tooltip` 承担。

##### 复核
- 已检查的变体/状态：默认 Provider（`delay=300`、`timeout=400`）；`delay=0`；单个提示用 `delay` 覆盖 Provider（`Tooltip.vue:76-77`）；首次悬停；相邻悬停；键盘聚焦；Esc 关闭；受控 `open` / `defaultOpen`；`timeout` 到 `skip-delay-duration` 的映射；浅色/深色触发元素下的反色提示；`prefers-reduced-motion`。
- 已核对一致项：默认延迟 300ms（参考 `Tooltip.tsx:19-20`，当前 `TooltipProvider.vue:26-28`）；`timeout` 默认 400ms（参考 Base UI 1.9.0 Provider 默认值，当前 `TooltipProvider.vue:28`）；Provider 只提供共享延迟、不产生 DOM；键盘聚焦立即打开、Esc 交给基元关闭；单条提示的 `delay` 可覆盖 Provider；`TooltipProvider` 类型从 `src/components/index.ts:131-132` 导出。
- 当前测试覆盖：`Tooltip.test.ts:76-98` 只验证“Provider 里的提示也能打开”，没有测首次延迟、相邻即时阶段、`timeout` 停留后重置或旧提示退场；参考 `Tooltip.test.tsx:166-179` 也只有打开测试，但 `tooltip.check.ts:31-51` 额外验证了相邻提示更快。`TooltipProvider.vue` 没有独立的 `.demo.vue`/`.test.ts`，工具栏场景由 `Tooltip.demo.vue:36-53` 覆盖。
- 未覆盖：真实浏览器计时和逐帧动画、触屏、嵌套 Provider、SSR/水合、原生 Web Components 入口、Provider 属性透传（无 DOM，参考同样无 className 入口）。
- ARIA：Provider 无自身 ARIA 表面，参考与当前一致；当前组内 Tooltip 的 `aria-describedby` 差异属于 `Tooltip` 审计范围，已记录在 `reports/overlay/Tooltip.md`，不重复计入本组件。


</details>

<a id="audit-display-accordion"></a>

### display / Accordion

- 总体：**中等**
- 差距：0 严重 / 1 中等 / 6 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/Accordion.md`

<details>
<summary>展开 Accordion 的完整审计</summary>

#### Accordion

##### 结论
- 参考对应：`packages/ui/src/components/accordion/Accordion.tsx`（`Accordion` + `AccordionItem`）、`apps/docs/stories/Accordion.stories.tsx`、`apps/docs/browser-checks/accordion.check.ts`。
- 总体差距：中等
- 一句话：尺寸、颜色、分隔线、加号/减号、ARIA 和内容区布局基本 1:1；主要差在键盘多出一套方向键导航，以及收起动效和行高的实现细节。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | `ArrowUp/Down/Left/Right/Home/End` 会在标题之间移动焦点 | `Accordion.tsx:67-78` 使用 Base UI Accordion，没有方向键处理；`docs/design/components/card.md:77` 明确写“标题之间不能用方向键移动……和页面滚动抢键”；`accordion.check.ts:25-56` 只验证 `Tab`、`Enter`、`Space` | `AccordionItem.vue:82-86` 直接使用 `RekaAccordionItem`，没有关闭或拦截其键盘行为；`node_modules/reka-ui/dist/Accordion/AccordionItem.js:84-110` 在 item 根上注册 `up/down/left/right/home/end`，`node_modules/reka-ui/dist/shared/useArrowNavigation.js:14-38` 对方向键 `preventDefault()` 后 `focus()` 下一项 | 焦点在标题上按 ↑/↓/Home/End 会跳到相邻标题，并阻止页面滚动；与参考明确的无障碍决定相反，键盘用户会失去用方向键滚动页面的方式 | 中等 |
| 2 | 收起动画时长 200ms，参考 300ms | `Accordion.tsx:163-168` 内容区用 `transition-[height] duration-(--duration-base)`；`packages/ui/src/styles/theme.css:367` 里 `--duration-base: 300ms`；`docs/design/components/card.md:62` 写明展开/收起都用 `--duration-base` | `AccordionItem.vue:253-255` 的关闭态使用 `--ef-duration-fast`；`src/styles/_tokens.scss:313` 里 `--ef-duration-fast: 200ms`；`AccordionItem.vue:244` 注释也写成“200ms 比展开短一档” | 收起比展开快 100ms，开合节奏和参考不一致 | 轻微 |
| 3 | 高度动画用两段 keyframes，不能从当前高度平滑反向 | `Accordion.tsx:165-167` 用 `transition-[height]` 配合 `data-starting-style:h-0` / `data-ending-style:h-0`，动画可被下一次切换打断并从当前高度继续 | `AccordionItem.vue:249-281` 用 `@keyframes`：展开固定从 `height: 0` 开始，收起固定从满高开始 | 动画中途反向点击时，会先跳到 0 或满高再走；快速连续开合可见跳变。参考可从当前高度平滑反向 | 轻微 |
| 4 | 标题和 `sm` 正文的行高是 1.5，参考是 1.4 / 1.6 | `packages/ui/src/styles/theme.css:319-322`：`--text-sm--line-height: 1.4`、`--text-base--line-height: 1.6`；`Accordion.tsx:87-88` 用 `text-sm` / `text-base`，`:170` 的 `sm` 内容区也用 `text-sm` | `src/styles/_reset.scss:15-16` 全局 `line-height: 1.5`；`AccordionItem.vue:164`、`:170`、`:262` 只设 `font-size`，没有补行高 | 多行标题行距不一致：`md` 当前 24px、参考 25.6px；`sm` 当前 21px、参考 19.6px，`sm` 正文同样偏松。长标题的两行高度和视觉密度会略变 | 轻微 |
| 5 | 演示里的 `NEW` 标签是手写样式，不是参考的 `Tag` | `Accordion.stories.tsx:88-92` 用 `<Tag size="sm" variant="accent">NEW</Tag>`；`Tag.tsx:27-30` 的 `sm` 是 `h-5 px-1.5 text-xs`，`:56` 还有 `font-medium` | `Accordion.demo.vue:102-104` 用 `<span class="tag tag--accent">`；`Accordion.demo.vue:191-201` 手写 `padding: 0.125rem 0.375rem`、`line-height: 1`、1px 边框，没有固定高度和字重 | 演示里的 `NEW` 约 18px 高、字重 400，比参考 20px、字重 500 的 `Tag` 更矮更细，和库里的 `Tag.vue` 也不一致 | 轻微（仅演示） |
| 6 | “放进面板”演示用原生 checkbox 代替参考的 `Switch` | `Accordion.stories.tsx:118-128` 的三个设置项都是 `<Switch>` | `Accordion.demo.vue:142-161` 用 `<input type="checkbox">` 包在 `<label>` 里；文件头 `Accordion.demo.vue:4` 注明不引表单控件 | 演示中的开关外观和交互与参考故事不同；Accordion 本身不受影响 | 轻微（仅演示） |
| 7 | 空格在 `keydown` 上触发，长按会重复开合 | `Accordion.tsx:128-134` 是原生 `<button>`，没有自定义键盘处理；`accordion.check.ts:47` 只按一次 `Space`。原生按钮的空格激活发生在 `keyup`，重复的 `keydown` 不会重复点击 | `AccordionItem.vue:70-78` 拦截 `" "` 后在 `keydown` 里立即 `click()`，没有判断 `event.repeat` | 长按空格会连续开合；参考只切换一次 | 轻微 |

##### 需浏览器确认
- 收起 200ms 与参考 300ms 的实际观感差异，以及快速反向时 keyframes 造成的跳变。
- 方向键 / Home / End 是否确实阻止页面滚动（静态已确认 Reka 调用了 `preventDefault()`，仍需在实际页面复核焦点移动）。
- 多行标题和 `sm` 正文的行高差异（当前 24/21px，参考 25.6/19.6px）。
- `searchable` 下按 Ctrl+F 命中收起内容时，是否自动展开且 `aria-expanded` 同步变成 `true`。
- 亮色、暗色、反色三种主题下，2px inset focus ring 的可见性和对比度。
- 根级 `disabled` 是否让所有项都显示 disabled 颜色并带正确的 `aria-disabled`（当前没有对应演示和测试）。
- 单选模式下再次点击已展开的标题是否应收起：参考 story / test 没有覆盖这一点，当前 `Accordion.vue:114` 的 `:collapsible="!multiple"` 允许收起。
- 900px 以下窄屏时，标题、`extra` 和右侧记号是否仍不互相挤压。
- 演示中的手写 `NEW` 标签与真实 `Tag` 组件的视觉差异。

##### 复核
- 已检查的变体/状态：默认收起、默认展开、单选、`multiple`、受控 `v-model`、非受控 `defaultValue`、`sm` / `md`、`level` 2–6、`extra` 字符串与 `#extra` 插槽、单项 `disabled`、`searchable`、放进 `Panel`、hover、展开加粗、禁用颜色、inset 焦点环、加号变减号、`Tab` / `Enter` / `Space`、标题元素与按钮、`aria-expanded` / `aria-controls` / `aria-disabled`、`role="region"` 内容区、内容区高度动画。
- 无差距项：颜色令牌（ink / ink-secondary / ink-disabled / line / focus）、标题行高 40/48px、左右内边距 16px、标题与 `extra` / 记号间距 12px、`extra` 内间距 8px、16px 加号记号、悬停 `ink` 5%、展开标题 700、禁用不响应悬停、上下 1px 分隔线、内容区 `0 16px 16px`、圆角和阴影（都无）。
- 未覆盖：真实浏览器渲染、根级 `disabled` 的视觉与可访问性、运行时切换 `searchable`、RTL、`prefers-reduced-motion` 下的实际表现、关闭动画被中断时的逐帧效果。当前单元测试对齐了参考的大部分行为，但没有断言加号的计算旋转值和内容区实际高度；参考侧由 browser-check 覆盖。


</details>

<a id="audit-display-accordionitem"></a>

### display / AccordionItem

- 总体：**中等**
- 差距：0 严重 / 1 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/AccordionItem.md`

<details>
<summary>展开 AccordionItem 的完整审计</summary>

#### AccordionItem

##### 结论
- 参考对应：`packages/ui/src/components/accordion/Accordion.tsx` 的 `AccordionItem` 部分（107-175 行，与 `Accordion` 同文件）、`apps/docs/stories/Accordion.stories.tsx`、`apps/docs/browser-checks/accordion.check.ts`；设计约束见 `docs/design/components/card.md:55-80`。
- 总体差距：中等
- 一句话：结构、图标、尺寸、颜色、ARIA 和开合逻辑基本 1:1；主要偏差是 Reka 自带的 ↑/↓/Home/End 会在标题间移动焦点并抢页面滚动，其余是关闭动效时长/不可中断、行高、Space 触发时机和鼠标指针的细节。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 标题按钮上按 ↑/↓/Home/End 会移动焦点并阻止页面滚动 | `Accordion.tsx:67-81` 的 Root 没有方向键处理，`Accordion.tsx:127-134` 的 Trigger 是原生按钮；`docs/design/components/card.md:77` 明确写“标题之间不能用方向键移动……和页面滚动抢键”；`accordion.check.ts:25-56` 只验证 `Tab` / `Enter` / `Space` | `AccordionItem.vue:82-86` 直接使用 `RekaAccordionItem`，没有拦截其键盘行为；`node_modules/reka-ui/dist/Accordion/AccordionItem.js:84-110` 在 item 根注册 `up/down/left/right/home/end`；`node_modules/reka-ui/dist/shared/useArrowNavigation.js:25-38` 对 ↑/↓/Home/End `preventDefault()` 后 `focus()` 下一项（垂直模式下左/右不生效） | 焦点在任一标题上按 ↑/↓ 会跳到相邻标题，Home/End 跳到首/尾，并阻止页面滚动；与参考明确的无障碍决定相反，键盘用户会失去用方向键滚动页面的方式 | 中等 |
| 2 | 收起动画 200ms，参考 300ms | `Accordion.tsx:165-168` 内容区用 `transition-[height] duration-(--duration-base)`；`packages/ui/src/styles/theme.css:367` 里 `--duration-base: 300ms`；`docs/design/components/card.md:62` 写明展开/收起都用 `--duration-base` | `AccordionItem.vue:253-255` 的关闭态使用 `--ef-duration-fast`；`src/styles/_tokens.scss:313` 里 `--ef-duration-fast: 200ms`；`AccordionItem.vue:244` 注释也写成“200ms 比展开短一档” | 收起比展开快 100ms，开合节奏和参考不一致 | 轻微 |
| 3 | 内容高度用两段 keyframes，不能从当前高度平滑反向 | `Accordion.tsx:165-168` 用 `transition-[height]` 配合 `data-starting-style:h-0` / `data-ending-style:h-0`，下一次切换可以从当前高度继续 | `AccordionItem.vue:249-281` 用 `@keyframes ef-accordion-open/close`：展开固定从 `height: 0` 开始，收起固定从满高开始，没有读取当前高度 | 动画中途反向点击时，会先跳到 0 或满高再走；快速连续开合可见跳变。参考可从当前高度平滑反向 | 轻微 |
| 4 | 标题和 `sm` 正文的行高是 1.5，参考是 1.4 / 1.6 | `packages/ui/src/styles/theme.css:319-322`：`--text-sm--line-height: 1.4`、`--text-base--line-height: 1.6`；`Accordion.tsx:87-88` 用 `text-sm` / `text-base`，`:170` 的 `sm` 内容区也用 `text-sm` | `src/styles/_reset.scss:15-16` 全局 `line-height: 1.5`；`AccordionItem.vue:164`、`:170`、`:262` 只设 `font-size`，没有补行高 | 多行标题行距不一致：`md` 当前 24px、参考 25.6px；`sm` 当前 21px、参考 19.6px，`sm` 正文同样偏松。长标题的两行高度和视觉密度会略变 | 轻微 |
| 5 | 空格在 `keydown` 上立即切换，长按会重复开合 | `Accordion.tsx:127-134` 是原生 `<button>`，没有自定义键盘处理；`accordion.check.ts:47` 只按一次 `Space`。原生按钮的空格激活发生在 `keyup`，重复的 `keydown` 不会重复点击 | `AccordionItem.vue:74-78` 拦截 `" "` 后在 `keydown` 里立即 `click()`，没有判断 `event.repeat` | 长按空格会连续开合；参考只切换一次。空格按下即切换，参考在松开时切换 | 轻微 |
| 6 | 常态鼠标指针是手型，参考是默认箭头 | `Accordion.tsx:135-142` 的标题按钮类只给禁用态 `data-disabled:cursor-not-allowed`，没有常态 `cursor` 声明 | `AccordionItem.vue:154` 常态 `cursor: pointer`；`:182-189` 才在禁用态改成 `not-allowed` | 悬停标题时当前显示手型，参考按浏览器默认按钮指针渲染；可用性影响很小，但交互语言不一致 | 轻微 |

##### 演示层（不计入 AccordionItem 组件）
- `NEW` 标签：参考 `Accordion.stories.tsx:88-92` 用 `<Tag size="sm" variant="accent">`，`Tag.tsx:28` 的 `sm` 是 `h-5 px-1.5 text-xs`，`:56` 还有 `font-medium`；当前 `Accordion.demo.vue:102-104` 用 `<span class="tag tag--accent">`，`:191-201` 手写约 18px 高、字重 400 的标签。视觉上比参考的 20px / 500 更矮更细。
- “放进面板”：参考 `Accordion.stories.tsx:118-128` 用 `<Switch>`，当前 `Accordion.demo.vue:142-161` 用原生 `<input type="checkbox">`。两者都属于共享演示层，`Accordion.md` 已记录。

##### 需浏览器确认
- ↑/↓/Home/End 在实际页面中的焦点移动和页面滚动阻止（静态已确认 Reka 调用 `preventDefault()` 并 `focus()`）。
- 快速连续开合时 keyframes 造成的跳变，以及收起 200ms / 参考 300ms 的实际观感。
- 多行标题和 `sm` 正文在 900px 以下窄屏的行高、换行与高度。
- `searchable` 下按 Ctrl+F 命中“开→关”之后的内容，是否仍自动展开并同步 `aria-expanded`（当前测试只覆盖初次挂载的 `hidden="until-found"`）。
- 根级 `disabled` 是否让所有项都变 disabled 色并带正确 `aria-disabled`；当前没有对应演示和测试。
- 亮色、暗色、反色三种主题下 2px inset focus ring 的可见性与对比度。

##### 复核
- 已检查的变体/状态：默认收起、默认展开、单选、`multiple`、受控 `v-model`、非受控 `defaultValue`、`sm` / `md`、`level` 2–6、`extra` 字符串与 `#extra` 插槽、单项 `disabled`、`searchable`、放进 `Panel`、hover、展开加粗、禁用颜色、inset 焦点环、加号变减号、`Tab` / `Enter` / `Space`、标题元素与按钮、`aria-expanded` / `aria-controls` / `aria-disabled`、`role="region"` 内容区、内容区高度动画。
- 无差距项：`<hN><button>` 结构（`AccordionItem.vue:50/87-98` vs `Accordion.tsx:126-134`）；上下 1px `line` 分隔线（`:132-134` vs `:124`）；`sm` 40px / `md` 48px 最小高度、左右 16px、上下 6/8px（`:160-171` vs `:86-89`、`:136`）；标题与 `extra` / 记号 12px 间距（`:144` vs `:136`）；标题字重 500、展开 700、`sm` 14px / `md` 16px（`:149-150/164/170/178-180` vs `:136-139`、`:87-88`）；标题 `flex:1`、`min-width:0`、`overflow-wrap:anywhere`（`:192-196` vs `:144`）；`extra` 8px 内间距、14px、400、secondary 及禁用色（`:199-211` vs `:145-149`）；16px 两笔 `Minus`、`aria-hidden`、secondary 及禁用色（`:108-111/213-231` vs `:150-160`）；竖笔 90° → 0°、200ms `ease`（`:234-242` vs `:156-159`）；hover `ink` 5%、禁用不响应 hover（`:173-189` vs `:137-139`）；inset 2px focus ring（`:158` vs `:140`）；内容区 `overflow:hidden`、`0 16px 16px`、`sm` 14px（`:245-263` vs `:163-172`）；`aria-expanded` / `aria-controls` / `role="region"` / `aria-labelledby` / `aria-disabled`、禁用项仍可聚焦（`Accordion.test.ts:62-72/157-169`，Reka 实现 vs `Accordion.tsx:127-134/163-173`、`accordion.check.ts:25-98`）；单选默认只开一个且可收起、`multiple`、默认展开、受控/非受控（`Accordion.vue:91-120`、`Accordion.test.ts:74-139` vs `Accordion.tsx:67-81` 及参考测试）；`searchable` 初次挂载的 `hidden="until-found"`（`Accordion.test.ts:178-186` vs 参考 `Accordion.test.tsx:117-121`）。
- 未覆盖：真实浏览器截图与录屏、屏幕阅读器、RTL、`prefers-reduced-motion` 下的实际表现、根级 `disabled`、运行时切换 `searchable`、快速切换动画的逐帧效果。当前单测没有断言加号的计算旋转值和内容区实际高度，参考侧由 `accordion.check.ts:16-23/100-111` 覆盖。


</details>

<a id="audit-display-avatar"></a>

### display / Avatar

- 总体：**严重**
- 差距：1 严重 / 0 中等 / 2 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/Avatar.md`

<details>
<summary>展开 Avatar 的完整审计</summary>

#### Avatar

##### 结论
- 参考对应：`packages/ui/src/components/avatar/Avatar.tsx`（Story：`apps/docs/stories/Avatar.stories.tsx`，浏览器检查：`apps/docs/browser-checks/avatar.check.ts`）
- 总体差距：严重
- 一句话：尺寸、选中环、ARIA 与首字规则都对上了，但当前实现让 `<img>` 和 fallback 同时留在 flex 布局里；有图头像会被裁偏，右侧还会露出被截断的首字。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 图片加载成功后，fallback 没有退出布局；图片和首字同时作为 flex 子项参与排版 | `Avatar.tsx:84-92`：`BaseAvatar.Image` 负责图片，`BaseAvatar.Fallback` 在图片未加载完成时显示、加载成功后不渲染（Base UI 源码 `AvatarFallback` 的 `enabled` 条件是 `imageLoadingStatus !== 'loaded'`）。Base UI 的 Avatar.Image 默认预加载，加载成功后才渲染 `<img>`；所以头像盒子里始终只有一个可见层。参考根类 `size-8/10/14/20` 是固定 32/40/56/80px（`Avatar.tsx:25-30`） | `Avatar.vue:84-87`：`<img v-if="hasImage">` 与 `<span class="ef-avatar__fallback">` 同时输出；根是 `display:inline-flex`（`Avatar.vue:94-107`），图片和 fallback 都写了 `width:100%;height:100%`（`Avatar.vue:122-135`）。fallback 有文字时，两个子项的 min-content 宽度之和超过头像宽度，`justify-content:center` 把溢出的内容居中，图片被推到左边裁掉，fallback 从右边露出一截 | 每个有图头像都不再是完整满幅的人像：按演示站实际首字（陈/林/MK/苏）量得图片左侧被裁 6/7/15/16px，右侧露出 6/7/15/16px 宽的首字残片（sm/md/lg/xl，用当前编译后的 CSS 在本地静态夹具实测）。头像越大越明显，lg 的“MK”和 xl 的“苏”都能看出半个字；AvatarSwitcher 里的图片头像同样受影响 | 严重 |
| 2 | 图片成功后，`#default` 插槽仍留在 DOM 里；参考的 fallback 在加载成功后退出渲染 | `Avatar.tsx:87-92`：`BaseAvatar.Fallback` 在图片未加载完成时存在，加载成功后退出 DOM，其子节点一起移除。参考测试 `Avatar.test.tsx:72-93` 只验证成功后 `<img>` 出现；Base UI 源码中 Fallback 的 `enabled` 条件为 `imageLoadingStatus !== 'loaded'` | `Avatar.vue:85-87` 的 fallback `<span>` 是无条件渲染，只有 `<img>` 受 `v-if` 控制；`Avatar.vue:84` 加载成功后只是插入图片，不会移除 fallback 或插槽内容 | 普通图标 fallback 只会以右侧残片出现；若 `#default` 里放了可聚焦元素，键盘仍可能 Tab 到被裁掉、不可见的内容；被裁掉的 SVG/动画也会继续存在。属于同一根因下的次要可访问性/生命周期问题 | 轻微 |
| 3 | 当前测试没有覆盖“加载成功后 fallback 不参与布局/不可见”，所以第 1 条不会被现有测试拦住 | 参考测试与浏览器检查都把“图片出现”和“首字 fallback”分开验证；`avatar.check.ts:29-61` 还会量四个头像的宽度必须是 32/40/56/80，并检查没有图的显示首字 | `Avatar.test.ts:59-79` 只断言 `<img>` 出现、`src` 正确、`alt=""`；没有断言 fallback 在图片成功后隐藏、宽度仍满幅，也没有断言头像内部可见内容只有图片 | 回归不会被测试发现；演示站和像素审查如果只看“图有没有加载”，也会漏掉右侧残字 | 轻微 |

##### 需浏览器确认
- 在演示站实际页面复核四档有图头像的右侧残字比例（静态夹具已用当前编译后的 CSS 和演示站实际首字量到 6/7/15/16px，实际页面还需看全局样式和缩放的影响）。
- 在 AvatarSwitcher 的选中/未选中（opacity 1 / 0.6）和横排、竖排滚动态下复核同一裁切是否叠加出更明显的边缘残片。
- 亮色、暗色、反色三种主题下复核选中环与图片裁切的叠加效果；环本身的 2px/3px/1px 数值与参考一致，不需要改。

##### 复核
- 已检查的变体/状态：sm/md/lg/xl 四档；无图首字；加载失败；`#default` 图标；`selected` 选中环；`alt=""` 装饰模式；`alt` 与 `name` 不同；图片加载成功；forced-colors 选中边线；亮/暗主题令牌；`initialsOf` 的中文、拉丁、空白输入；库入口导出。
- 未覆盖：没有启动演示站，AvatarSwitcher 的完整键盘/翻页/滚动交互不属于本条（另有 AvatarSwitcher 条目）；没有验证 Base UI 的 `data-loading`/`data-error` 对外样式钩子是否需要在本库补齐。


</details>

<a id="audit-display-avatarswitcher"></a>

### display / AvatarSwitcher

- 总体：**严重**
- 差距：1 严重 / 0 中等 / 0 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/AvatarSwitcher.md`

<details>
<summary>展开 AvatarSwitcher 的完整审计</summary>

#### AvatarSwitcher

##### 结论

- 参考对应：`packages/ui/src/components/avatar/AvatarSwitcher.tsx`（含 `AvatarSwitcherItem`）、`Avatar.tsx`、`icon-button/IconButton.tsx`；故事 `apps/docs/stories/Avatar.stories.tsx:93-164`；浏览器检查 `apps/docs/browser-checks/avatar.check.ts:84-221`。
- 总体差距：严重
- 一句话：根布局、头像尺寸、选中环、ARIA 和滚动逻辑基本对齐，但有图头像被 `Avatar` 的 `<img>` + fallback 双占位整体裁偏（切换器每个有图项都可见），翻页钮另缺 200ms 过渡与高对比描边，动态重排时翻页顺序会停在旧顺序。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 有图头像的 fallback 没有退出布局，`<img>` 和首字同时作为 flex 子项参与排版 | `Avatar.tsx:84-92`：`BaseAvatar.Image` 负责图，`BaseAvatar.Fallback` 只在图未加载成功时渲染；`avatar.check.ts:29-61` 要求四档头像盒宽仍为 32/40/56/80，参考项内不会出现“图 + 首字”并排 | `AvatarSwitcherItem.vue:67-76` 用 `Avatar`；`Avatar.vue:84-87` 无条件输出 fallback，`Avatar.vue:94-112` 根是固定尺寸 `inline-flex`，`Avatar.vue:122-141` 图片和 fallback 都写 `width:100%;height:100%`。用当前 Avatar 的 DOM/CSS 做静态夹具，Chromium 实测：sm/md/lg/xl 图片左移 6/7/16/16px，右侧露出同宽首字；`Avatar.md` 第 1 条同源 | 每个有图且加载成功的切换项都中招：头像内容整体左偏并被裁，选中环里的脸不在圆心，右侧露出半个到一个首字；图加载完成时还会从首字切到图并跳一下。无图或加载失败时只有首字，显示正常。这是切换器当前最明显的视觉缺陷 | 严重 |
| 2 | 翻页钮 hover/active 背景没有过渡 | `IconButton.tsx:93`：`transition-colors duration-(--duration-fast) ease-standard`；当前 `--ef-duration-fast` 为 200ms、`ease` | `AvatarSwitcher.vue:241-278` 的手写 `.ef-avatar-switcher__nav` 没有 `transition`；`:270-271` 直接切换 background | 悬停和按下时白→灰瞬间跳变，与库内其他 IconButton 的 200ms 过渡不一致；在切换器上尤其明显，因为翻页钮紧挨头像 | 低 |
| 3 | 翻页钮在高对比模式没有 IconButton 的描边和状态色 | `IconButton.tsx:26`：`forced-colors:after:-inset-[5px]`；`:58-62`：`forced-colors:border`、`ButtonText`、`GrayText`；`:96-101` 应用 | `AvatarSwitcher.vue:241-278` 没有任何 `forced-colors` 规则；`:259-263` 只有普通模式下的 4px 命中区补偿 | Windows 高对比下浮动白圆钮的圆边界消失，只剩图标；可用/禁用主要靠图标灰度区分。参考用 1px 系统线保住 32px 圆和 40px 命中区，当前没有对应兜底 | 中 |
| 4 | 动态重排或中间插入后，翻页顺序仍按挂载顺序 | `AvatarSwitcher.tsx:92-97`：每次渲染从 children 的当前顺序推导 `values` | `AvatarSwitcher.vue:102-115`：子项在 setup 时 `push`、卸载时 `splice`；`AvatarSwitcherItem.vue:34-44` 只登记一次，重排不会重新登记 | 对 `v-for` 列表排序、条件渲染后新增、或在中间插入 keyed 项时，DOM 顺序已变但 values 顺序没变；“上一个/下一个”会沿旧顺序跳，插到顶部的项反而排在最后 | 中 |
| 5 | 选中相同值时仍触发 change | `hooks/useControllableState.ts:22-24`：`Object.is(next, current)` 为真直接返回，值没变不触发 `onChange` | `composables/useControllableState.ts:38-41`：无条件调用 `options.onChange?.(next)` | 单项 + `loop` 时点翻页钮会重复 emit 同值；监听 `change` 做请求、埋点或联动动画的消费方会多跑一次 | 低 |
| 6 | 透传属性可以覆盖根元素的 `role` / `aria-orientation` | `AvatarSwitcher.tsx:144-154`：先展开 `{...props}`，再写 `role="radiogroup"` / `aria-orientation`，组件语义最后落定 | `AvatarSwitcher.vue:185-192`：模板写死语义属性；Vue 透传 attrs 会在其后合并。Vue SSR 夹具实测 `role="list" aria-orientation="horizontal"` 会覆盖组件自己的值 | 外层批量透传 ARIA（例如包装组件把 `$attrs` 全量下发）时，单选组可能被改成普通列表，读屏不再按单选组播报；参考不会出现 | 低 |
| 7 | 演示详情块的名字排版和括号语义与参考不一致 | `Avatar.stories.tsx:130-139`：名字 `text-2xl font-bold`（2rem）；左右括号 `text-line-strong` 且 `aria-hidden`；详情块 `min-w-40 gap-2` | `AvatarSwitcher.demo.vue:58-59` 直接输出 `[ {{ label }} ]`；`:115-116` 用 `--ef-text-xl`（1.5rem），括号同色、未 `aria-hidden`，`.detail` 没有最小宽度、gap 为 12px | 演示名字比参考小 8px；括号不弱化；读屏会在 `aria-live` 区域读出括号；长名字/短名字切换时详情块宽度会抖 | 低（仅演示） |
| 8 | 横排演示没有 live region 和岗位详情 | `Avatar.stories.tsx:130`：竖排、横排共用同一个 `aria-live="polite"` 详情块（名字 + `TagPair`） | `AvatarSwitcher.demo.vue:58` 只有竖排有 `aria-live`；`:81` 横排是普通 `<p class="note">`，没有 `TagPair` | 横排切换时读屏不播报当前人员，也看不到岗位；与参考横排故事的信息量不一致 | 低（仅演示） |
| 9 | 缺少浏览器级交互验证 | `avatar.check.ts:84-221` 覆盖 Tab 单停靠、↑/↓/←/→、翻页钮禁用、选中环/透明度、滚动进入视口、横排同一行；`Avatar.test.tsx:137-244` 覆盖受控和表单提交 | `AvatarSwitcher.test.ts` 8 个用例只覆盖结构、点击、翻页、loop、name、data-current；没有键盘、滚动、焦点环、受控、表单提交，也没有“图片成功加载后仍满幅”的断言 | 键盘、滚动、焦点和图片填充这些核心回归不会被测试拦住；第 1 条能通过现有全部测试就是例子 | 低（验证缺口） |

##### 已对齐（不列入差距）

- 结构：根 `inline-flex`、竖/横排方向、4px 根 gap、12px 滚动内边距、16px 头像间距、`max-width:100%`。
- 翻页钮静态外观：32px 圆、16px chevron、40px 伪元素命中区、`floating` 白底/阴影/hover 灰/active 深灰、禁用灰、焦点环 2px + 2px offset；三个 chevron 的路径与参考完全一致。
- 头像项：默认 `lg` 56px；选中环 2px surface + 3px action + 1px ink；未选中 0.6、hover 1、禁用 0.3；项内 opacity 过渡 200ms ease；焦点环 2px + 7px offset。
- 滚动：选中项滚入视口、只滚自己的容器、12px 安全边距、隐藏滚动条、竖/横两种方向。
- 行为：点击选中、`v-model`、`change`、上一个/下一个、到头禁用、`loop` 绕回、跳过禁用项、`name` 表单字段、横排。
- ARIA：`radiogroup` + 组名 + `aria-orientation`、radio 以 `label` 命名、头像 `alt=""` 装饰化、翻页钮 `aria-label` + `tabindex="-1"`、禁用态原生 `disabled`。
- 令牌：颜色、阴影、200ms/ease、焦点色、选中环取值与参考一致。

##### 需浏览器确认

- 在真实演示站复核图片头像的裁切：静态夹具量到 6/7/16/16px，但实际字体（HarmonyOS/Noto/YaHei）决定首字宽度，偏移会随之变化；需要在竖排、横排、选中（opacity 1）、未选中（0.6）和滚动状态下各截一张。
- 高对比模式下翻页钮的实际边界和命中区；需要用 forced-colors 模拟或 Windows 高对比截图确认。
- 焦点环 7px offset 在滚动容器首/尾项是否完整：静态计算 12px padding > 9px 外扩，但要在真实滚动位置复核。
- 6 个 56px 头像在 320px 高（横排为窄宽）内是否只滚自己的容器、选中项完整可见、页面不跟着滚。
- 原生 radio 的 Tab 单停靠和方向键换人：jsdom 不实现这套键盘行为，必须在 Chromium/Firefox/Safari 实机确认。
- 900px 以下横排的溢出、翻页钮位置和详情块换行。
- 亮/暗/反色主题下翻页钮（有意不随主题翻转）和选中环的叠加效果。
- 翻页钮 200ms 过渡的实际观感；静态只能确认缺失，不能截图证明“跳变”。

##### 复核

- 已检查的变体/状态：竖排、横排、到头发禁用、`loop` 绕回、跳过禁用项、无选中项、`size=sm/md/lg/xl` 上下文、`name` 表单字段、`aria-label`/`aria-orientation`、焦点环、选中环、opacity 三态、滚动安全边距、亮/暗令牌、chevron 图标路径、演示站三种用法、现有 8 个单测（`npx vitest run src/components/display/AvatarSwitcher.test.ts` 全过）。
- 额外验证：用当前 `Avatar.vue` 的 DOM/CSS 做静态夹具，Chromium 实测四档图片偏移；用 Vue SSR 夹具验证透传 `role`/`aria-orientation` 会覆盖模板值；读取 `dist/styles.css` 确认 scoped 规则与源码一致。
- 未覆盖：没有启动演示站或 Storybook，没有跑全量 `typecheck`/`build`；没有真实高对比截图、触摸设备、RTL、`prefers-reduced-motion`（参考也未处理）、Web Component 嵌套注入（`ef-avatar-switcher` 与 `ef-avatar-switcher-item` 分属独立 app root 时的 provide/inject）验证。`AvatarSwitcherItem` 的独立审计另见清单条目，本报告只在切换器上下文中引用它。


</details>

<a id="audit-display-avatarswitcheritem"></a>

### display / AvatarSwitcherItem

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 1 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/AvatarSwitcherItem.md`

<details>
<summary>展开 AvatarSwitcherItem 的完整审计</summary>

#### AvatarSwitcherItem

##### 结论
- 参考对应：`packages/ui/src/components/avatar/AvatarSwitcher.tsx` 的 `AvatarSwitcherItem`（194–262 行）；头像本体与选中环来自 `Avatar.tsx`（25–94 行）；使用场景见 `apps/docs/stories/Avatar.stories.tsx`（93–157 行）；项级行为由 `apps/docs/browser-checks/avatar.check.ts` 覆盖（84–161 行）。
- 总体差距：无用户可见差距；轻微（仅项级浏览器回归证据缺失）。
- 一句话：根 `label`、满铺透明 radio、装饰头像、0.6/1/0.3 三档透明度、2px 焦点环（7px offset）、200ms ease 过渡和四档尺寸都与参考逐项一致，没有发现需要改代码的视觉或交互差异；差的是当前没有像参考那样用浏览器断言这一项的选中环、透明度和键盘行为。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 没有项级浏览器/计算样式回归：参考直接对头像项断言选中环、非选中透明度、radio 名称和方向键换人 | `avatar.check.ts:84-112`（Tab 只停一次、↓/↑ 换人）、`139-161`（只有选中项有环、其余 opacity < 1）；`Avatar.test.tsx:137-147`（radio 名称与选中）、`234-242`（`data-selected` + `opacity-60`） | `AvatarSwitcher.test.ts:103-109` 只断言 `data-current` 和 `data-selected`，没有断言计算后的 `opacity`、`outline`、`box-shadow`；项目内没有任何 `*.check.ts`；`AvatarSwitcher.demo.vue:43-100` 只提供肉眼演示 | 当前渲染与参考一致；后续若透明度、焦点环或选中环回退，现有测试不会发现，属于回归风险而非现状差异 | 轻微 |
| 2 | 参考项把任意 `label` 属性显式透传到根节点；当前依赖 Vue 单根节点的隐式 fallthrough，公开文档未提 | `AvatarSwitcher.tsx:205-206`（`AvatarSwitcherItemProps` 继承 `ComponentProps<"label">`）、`216`（`...props`）、`225-233`（展开到 `<label>`） | `AvatarSwitcherItem.vue:52-56` 单根 `<label>`，未声明 `inheritAttrs:false`，`class`/`style`/`data-*`/`aria-*` 仍会自动落到 label；`docs/COMPONENTS.md:34-35` 只在清单里列了名字，没有 API 说明 | 运行时透传行为等价；只是使用方从文档看不出可以传 label 属性，不是视觉缺陷 | 无 |

##### 需浏览器确认
- 禁用项悬停的最终不透明度：参考同时挂了 `peer-hover:opacity-100` 和 `peer-hover:opacity-30`（`AvatarSwitcher.tsx:253-254`），最终谁胜出取决于 Tailwind 生成 CSS 的顺序；当前用显式规则固定为 0.3（`AvatarSwitcherItem.vue:115-118`），与源码意图一致但需在 Storybook 里量 `getComputedStyle(avatar).opacity` 确认参考的实际运行时值。
- 焦点环外观与裁切：参考 `outline-2 outline-offset-[7px] outline-focus`（`AvatarSwitcher.tsx:256`），当前 `2px solid var(--ef-focus)`、`outline-offset: 7px`（`AvatarSwitcherItem.vue:121-124`）；需在亮色、暗色、`data-theme="inverse"` 和高对比模式下确认环的颜色、圆角、是否被 12px 内边距的滚动容器裁掉（静态计算 6px 选中环 + 1px 间隔 + 2px 焦点环 = 9px < 12px，应不裁）。
- 键盘行为：当前依赖同 `name` 的原生 radio 组，静态看与参考一致；需实际确认 Tab 只停一次、方向键换人、禁用项被跳过，以及 `focus-visible` 是否落在头像上而不是透明 input 上（当前把环画在 `input:focus-visible + .ef-avatar` 上）。
- 首字与图标 fallback 的基线：参考 `lg` 头像的 `text-lg` 在本仓库主题里是 20px（`theme.css:323`），当前 `--ef-text-lg: 1.25rem`（`_tokens.scss:288`）；`xl` 同为 32px（`theme.css:327` / `_tokens.scss:290`）。数值一致，但需截图确认中文字形、`line-height: 1` 和 50% 图标在 32/56/80px 圆内的视觉居中。
- 触屏/粗指针：项本身没有额外扩大点击区，32px 的 `sm` 头像就是点击区（参考同样如此）；需确认与父级翻页钮的 40px 伪元素热区并排时没有误触。

##### 复核
- 已检查的变体/状态：
  - 选中 / 未选中：`data-current` 与 `data-selected` 同时由 `checked` 派生（参考 `AvatarSwitcher.tsx:222, 227, 249`；当前 `AvatarSwitcherItem.vue:46, 54, 73`）。
  - 悬停：未选中 0.6 → 1（参考 `peer-hover:opacity-100`，`AvatarSwitcher.tsx:253`；当前 `.ef-avatar-switcher-item:hover`，`AvatarSwitcherItem.vue:113`）。
  - 禁用 / 禁用+选中：参考 0.3 且 hover 仍 0.3（`AvatarSwitcher.tsx:254`）；当前 `[data-disabled]` 0.3，且后置规则压过选中/悬停（`AvatarSwitcherItem.vue:114-118`）。
  - 焦点：2px、offset 7px；当前额外在高对比模式显式用 `Highlight`（`AvatarSwitcherItem.vue:121-130`），参考靠系统色覆盖（`AvatarSwitcher.tsx:256`），效果等价。
  - 四档尺寸：`sm/md/lg/xl` = 32/40/56/80px（参考 `Avatar.tsx:25-30`；当前 `Avatar.vue:109-112`），项从切换器上下文取 `size`（参考 `AvatarSwitcher.tsx:248`；当前 `AvatarSwitcherItem.vue:48, 72`）。
  - 无图/图未加载/加载失败：项把 `label` 传给 `name`、`alt=""` 让头像成为装饰（参考 `AvatarSwitcher.tsx:245-248`；当前 `AvatarSwitcherItem.vue:69, 71`），fallback 由 `Avatar.vue` 的 `initialsOf` 与 `Image` 预加载处理（`Avatar.vue:48-72`）。
  - 图标 fallback：默认插槽原样传给 `Avatar`（参考 `AvatarSwitcher.tsx:258-260`；当前 `AvatarSwitcherItem.vue:75`），图标 50% 尺寸、`line-height: 1`（参考 `Avatar.tsx:89-91`；当前 `Avatar.vue:129-141`）；独立 `Avatar.demo.vue:45-50` 已演示 Lock，项只是转发，参考的切换器故事也没有在项里放图标。
  - 横排/竖排、滚动：项本身无方向逻辑，`flex-shrink: 0` 与圆角、占位由父级滚动容器控制（参考 `AvatarSwitcher.tsx:229-230`；当前 `AvatarSwitcherItem.vue:82-85`）。
- 非差距说明：
  - 结构：两边都是 `<label>` 包 `<input type="radio">`（先）再包 `<span>` 头像（后）；input 绝对定位铺满、`appearance:none`、`border-radius:9999px`、`outline:none`、`cursor:inherit`（参考 `AvatarSwitcher.tsx:234-243`；当前 `AvatarSwitcherItem.vue:57-66, 92-104`）。
  - 选中环：2px `surface` 间隔 + 3px `action` + 1px `ink`（即 2px 间隙 + 3px 行动色 + 1px 墨线，共 6px）；参考 `Avatar.tsx:39-40`，当前 `Avatar.vue:114-120`，完全一致。
  - 字体与字号：参考 `text-xs/sm/lg/2xl` 经本仓库主题覆盖为 12/14/20/32px（`theme.css:317-327`），当前 `--ef-text-xs/sm/lg/2xl` 为 12/14/20/32px（`_tokens.scss:285-290`），首字没有字号差。
  - 动效：只过渡 `opacity`，200ms、`ease`（参考 `AvatarSwitcher.tsx:251` + `theme.css:361,366`；当前 `AvatarSwitcherItem.vue:110` + `_tokens.scss:309,313`）；没有位移、缩放或关键帧。
  - ARIA：radio 的 `aria-label` 取 `label`（参考 `AvatarSwitcher.tsx:240`；当前 `AvatarSwitcherItem.vue:64`）；头像 `alt=""` → `aria-hidden="true"`、无 `role="img"`（参考 `Avatar.tsx:66-74`；当前 `Avatar.vue:69-83`），读屏只读到一个以名字命名的 radio；单选组的名称和 `aria-orientation` 在父级，不在项上。
  - 属性透传：当前单根 label 的 fallthrough 与参考 `{...props}` 等价；`class`/`style` 都会落到 label，不会落到内部头像。
  - `data-disabled`：参考用条件类名表达禁用光标（`AvatarSwitcher.tsx:230`），当前多一个 `data-disabled` 钩子（`AvatarSwitcherItem.vue:55, 88, 115-118`）；只是内部样式选择器，DOM 多一个属性，无可见影响。
  - 独立 demo/test：项目自己的 `scripts/audit.mjs` 明确允许“子组件可由父组件覆盖”，所以 `AvatarSwitcherItem` 没有独立 `*.demo.vue` / `*.test.ts` 本身不算参考差距；参考也没有单独的 Item 故事，只在 AvatarSwitcher 故事与 `Avatar.test.tsx` 里用。
- 未覆盖：
  - 未启动开发服务、未做浏览器截图或像素测量；以上浏览器项均为静态对照，未实测。
  - 未验证真实读屏（NVDA/VoiceOver）对 `radiogroup > label > input` + 装饰头像的播报顺序。
  - 未验证表单提交的选中值（当前测试只断言 radio 共用 `name`，参考测试断言了 `FormData`，`Avatar.test.tsx:215-224`）。
  - 未验证 RTL：参考没有 RTL 专用样式，当前也没有，预计一致但未截图。


</details>

<a id="audit-display-carousel"></a>

### display / Carousel

- 总体：**轻微**
- 差距：0 严重 / 3 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/Carousel.md`

<details>
<summary>展开 Carousel 的完整审计</summary>

#### Carousel

##### 结论
- 参考对应：`packages/ui/src/components/carousel/Carousel.tsx`（`CarouselSlide` 同文件）、`snap-track.ts`、`components/dash-indicator/DashIndicator.tsx`；故事 `apps/docs/stories/Carousel.stories.tsx`；浏览器检查 `apps/docs/browser-checks/carousel.check.ts`；设计规格 `docs/design/components/card.md:170-219`。
- 总体差距：轻微。默认可视与交互高度一致；另有两项条件性中等：SSR/首帧 ARIA、启用自动播放时的行为。
- 一句话：图标、40px 圆钮、12px 压角、比例、短横动效、翻页/键盘/滚动同步和 ARIA 骨架都对齐；差异集中在说明行高、初始/SSR 幻灯片标签、受控重复事件、动态重排、短横复用，以及参考明确不做的自动播放。

##### 差距

| # | 类别 | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|------|----------|----------|--------------|--------|
| 1 | 排版 | 说明文字行高偏紧；根节点 `1.2` 也会压到幻灯片内文字 | `Carousel.tsx:204` 正文用 `text-sm`；`theme.css:319-320` 定义 `--text-sm: 0.875rem`、`--text-sm--line-height: 1.4`；`card.md:187` 正文规格为 `text-sm`。`Carousel.tsx:135` 根节点未设行高，幻灯片内文字继承页面默认 `1.5` | `Carousel.vue:444` 根节点 `line-height: 1.2`；`Carousel.vue:546-549` 说明只设 `font-size: var(--ef-text-sm)` 和颜色，继承 `1.2`。期望 14px × 1.4 = 19.6px，当前 14px × 1.2 = 16.8px | 两行说明每行少约 2.8px，说明块比参考紧；直接放在幻灯片里的 `text-sm` 链接也偏紧（当前演示 `.scene__link` 未设行高，`Carousel.demo.vue:197-208`；参考故事链接 `Carousel.stories.tsx:128` 用 `text-sm`） | 轻微 |
| 2 | 交互 / 受控 | 同值 `setIndex` 仍触发 `update:index` | `hooks/useControllableState.ts:20-24` 用 `Object.is(next, current)` 判断，值没变直接返回，不调 `onChange` | `composables/useControllableState.ts:38-41` 无同值判断，总是 `onChange`；Carousel 在边界键（第一张按 `Home`/`←`）和滚动停稳回调里会再次 `setIndex`（`Carousel.vue:169-177`、`182-187`、`200-212`） | 父组件的 `update:index` 监听器收到多余事件；若监听器有副作用会重复执行；`v-model` 视觉不变 | 轻微 |
| 3 | ARIA / SSR | 首帧与 SSR 输出中，幻灯片标签是“第 0 张，共 0 张”，且所有幻灯片都是 `inert` | `Carousel.tsx:126-127` 同步计算 `place`；`Carousel.tsx:240-245` 由 context 的 `position`/`count` 同步给出 `aria-label` 和 `inert` | `Carousel.vue:106` 的 `slides` 初始为空；`CarouselSlide.vue:48-57` 从登记表推导 `position`/`count`，`CarouselSlide.vue:59-66` 只在 `onMounted` 登记。挂载前 `position = -1`、`count = 0`，`current` 恒为 false | 客户端挂载后的下一次渲染会修正；SSR、无 JS 或 hydration 前，所有幻灯片对读屏不可见且标签错误 | 中等（SSR/无 JS）；客户端轻微 |
| 4 | 切换 / ARIA | 动态重排幻灯片时，内部顺序不重算 | `Carousel.tsx:78-81` 每次渲染从 `Children.toArray` 取得顺序；`Carousel.tsx:154-161` 按数组位置发 context | `Carousel.vue:105-126` 只在 `register`/`unregister` 时排序；`CarouselSlide.vue:59-66` 只在挂载时登记。keyed `v-for` 纯重排只移动 DOM，不触发登记 | 排序或过滤后，标题、说明、`aria-label`、`inert` 可能对到错误的视觉幻灯片，滚动下标也会错位 | 中等（仅动态重排） |
| 5 | 结构 / 维护 | 短横指示器重复实现，没有复用共享 `DashIndicator` | `Carousel.tsx:14,194` 直接使用 `DashIndicator`；`DashIndicator.tsx:24-49` 统一负责角色、名称、越界夹紧与样式 | `Carousel.vue:406-419`、`510-532` 手写短横与样式；项目已有 `navigation/DashIndicator.vue:66-101`，但 Carousel 未使用。当前视觉值与参考一致（1rem/2rem、2px、4px 间距、300ms ease） | 当前无可见差异；以后改短横令牌、高对比或夹紧逻辑时，两处会漂移 | 轻微 |
| 6 | 动效 / 交互 | 增加了参考明确不做的自动播放，且没有内置暂停钮 | `Carousel.tsx:60-61` 注明“不自动播放”；`docs/design/components/card.md:192` 规则为“不自动播放。自己动的内容要配暂停钮，读屏会被它不停打断” | `Carousel.vue:25-28`、`219-264`、`343` 新增 `autoplay`/`autoplayInterval`；`Carousel.demo.vue:133-155` 以 2500ms 演示开启。仅在悬停、聚焦、页面隐藏或减少动态效果时暂停，没有可见暂停按钮 | 默认关闭，正常用法不受影响；启用后说明区被定时翻动，触摸和读屏用户没有明确暂停入口，违反参考规则 | 中等（仅启用时） |

##### 已对齐（抽查）

| 项 | 参考 | 当前 | 结论 |
|----|------|------|------|
| 图标 | `icons/ChevronLeft.tsx`、`ChevronRight.tsx` 的路径与 24 格、2px 线、平头/尖角；`aria-hidden` | `icons/ChevronLeft.ts`、`ChevronRight.ts` 路径一致；`create-icon.ts:31-46` 同样 24 格、2px、butt/miter、`aria-hidden` | 一致 |
| 翻页钮 | `IconButton` `floating`，40px，20px 图标，8px 间距，离媒体左/下各 12px，白底 + 8px 环境阴影 | `IconButton.vue:81,90-99,111-119` 的 `floating`/`md`/阴影；`Carousel.vue:478-485` 的 `0.75rem` 定位与 `0.5rem` 间距 | 一致 |
| 比例 / 骨架 | 轨道 `aspect-video` 等五档，幻灯片 `size-full`、`snap-start`、`overflow-clip` | `Carousel.vue:472-476` 五档 `aspect-ratio`；`CarouselSlide.vue:84-98` 100% 宽高、`snap-start`、`overflow: clip`、子元素铺满裁切 | 一致 |
| 动效 | 短横宽/色 `300ms ease`；轨道原生平滑滚动；设计规格要求减少动态效果时直接换 | `Carousel.vue:518-532` 同样的 `width`/`background-color` 过渡；`Carousel.vue:150-165` 正常 `smooth`、减少动态效果 `auto` | 一致（减少动态效果一项当前比参考源码更完整） |
| 切换 / 交互 | 到头禁用、`loop` 首尾相接、滚动停稳 120ms 反推下标、宽度变化重对齐、末尾焦点交给轨道、`←`/`→`/`Home`/`End` | `Carousel.vue:182-217`、`169-178`、`330-341`、`189-197` 与 `snap-track.ts:3-73` 逻辑一致 | 一致 |
| ARIA 骨架 | 整体 `group` + “轮播”；每张 `group` + “幻灯片” + “第 n 张，共 m 张”；不在眼前 `inert`；说明区 `aria-live="polite"` + 隐藏位置句；可见计数/短横 `aria-hidden`；短横 `role="img"` | `Carousel.vue:356-365`、`404-435`；`CarouselSlide.vue:70-78`；`Carousel.vue:315-317` | 一致（初始/SSR 见差距 3） |

##### 需浏览器确认
- 两行中文说明在亮/暗主题下的实际版式差；计算值已确认，需截图看整体节奏。
- 翻到最后一张后点击翻页钮，焦点交给轨道时 `:focus-visible` 外环是否出现（逻辑与参考一致，未跑浏览器检查）。
- 轨道 `overflow-y: hidden`（`Carousel.vue:459`）对比参考 `overflow-x-auto` 的纵向自动滚动：幻灯片内链接/浮层的焦点环是否被裁。
- 强制色模式下短横与 `floating` 翻页钮的实际呈现（CSS 已写，需系统强制色验证）。
- 320px 窄屏或 200% 缩放下计数不折行、短横收窄且不溢出（参考检查 `carousel.check.ts:203-241`；当前样式静态一致）。
- 自动播放开启后的读屏打断和触摸暂停；参考没有该能力，只能实测当前实现。

##### 复核
- 已检查的变体/状态：Playground（5 张、`loop=false`、16/9）、Indicator + loop、Wide 21/9、Controlled（`index=1`，外部跳 0/末张）、WithLinks（3 张）、自动播放演示；首张/末张禁用，`←`/`→`/`Home`/`End`，滚动停稳 120ms，`ResizeObserver` 重对齐，末尾焦点交接，`inert`，`aria-live`，强制色 CSS，亮/暗/反色令牌。
- 未覆盖：真实浏览器截图与滚动惯性；读屏软件实测；RTL；直接放在 `CarouselSlide` 下的链接（当前 demo 把链接放进 `.scene`，没有复现参考故事的直接子元素结构）；SSR 运行时渲染（仅静态推导）。
- 额外限制（无参考对应）：`src/web.ts:48-61` 把每个组件注册成独立 Vue app 的自定义元素，`CarouselSlide` 依赖 `provide/inject` 拿父上下文；原生 `<ef-carousel>` + `<ef-carousel-slide>` 组合预计拿不到 context。参考仓库没有原生入口，此项不计入上表差距。
- 证据文件：`Carousel.vue`、`CarouselSlide.vue`、`IconButton.vue`、`navigation/DashIndicator.vue`、`composables/useControllableState.ts`、`icons/ChevronLeft.ts`、`icons/ChevronRight.ts`；参考 `Carousel.tsx`、`snap-track.ts`、`DashIndicator.tsx`、`Carousel.stories.tsx`、`carousel.check.ts`、`docs/design/components/card.md`、`packages/ui/src/styles/theme.css`。


</details>

<a id="audit-display-carouselslide"></a>

### display / CarouselSlide

- 总体：**中等**
- 差距：0 严重 / 1 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/CarouselSlide.md`

<details>
<summary>展开 CarouselSlide 的完整审计</summary>

#### CarouselSlide

##### 结论
- 参考对应：`packages/ui/src/components/carousel/Carousel.tsx` 内联的 `CarouselSlide`（214–254），没有独立参考文件；`Carousel.tsx:154-161` 的 SlideContext、`apps/docs/stories/Carousel.stories.tsx`、`apps/docs/browser-checks/carousel.check.ts` 与 `packages/ui/src/styles/theme.css` 作为上下文。
- 总体差距：轻微（1 个中等：keyed 重排后记录顺序不更新；其余为描述行高、首帧 ARIA、属性覆盖、类型面与条件命名槽位的边缘差异）。
- 一句话：幻灯片的结构、尺寸、媒体裁切、`inert`、角色与位置标签主链路已对齐；动态重排、描述排版和首帧标签仍有偏差。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | keyed 重排（组件不卸载）后，幻灯片记录顺序不更新，`position` / `current` / `aria-label` 与实际 DOM 顺序脱节 | `Carousel.tsx:154-161` 每次渲染都按当前 `slides.map` 的数组下标生成 `position`，`Carousel.tsx:126-127` 的当前标题也按同一顺序取；React 重排即重算 | `Carousel.vue:106-130` 的 `slides` 数组只在 `register()` 的 `nextTick` 里调用 `sortSlides()`，没有 `onUpdated`、DOM 顺序监听或重排触发；`CarouselSlide.vue:48-57` 的 `position` 用该数组 `findIndex`，`current` 与 `label` 都依赖它 | 对轮播做排序/换位时，轨道上看到的第 N 张与 caption、`aria-label`、`inert` 认为的第 N 张可能不是同一张：可见的那张可能仍是 `inert`，屏幕阅读器读到旧标题。新增/删除会触发重排并恢复，纯换位不会 | 中等 |
| 2 | 说明文字行高偏紧 | `Carousel.tsx:203-205` 用 `text-sm`；`theme.css:319-320` 定义 `--text-sm: 0.875rem`、`--text-sm--line-height: 1.4`，即 14px / 1.4 = 19.6px | `Carousel.vue:443-449` 在根节点统一 `line-height: 1.2`；`Carousel.vue:546-549` 的 `.ef-carousel__description` 只设 `font-size` 与颜色，继承 1.2，即 14px / 1.2 = 16.8px | 多行说明更挤，段落纵向节奏与参考不一致；标题 20px × 1.2 两边一致，问题只在 `description` | 轻微 |
| 3 | 挂载/SSR 前 `aria-label` 为“第 0 张，共 0 张” | `Carousel.tsx:238-244` 的 `aria-label` 直接用 provider 的 `position + 1` 和 `count`，从首次渲染起就是有效值；provider 在 `154-158` 即已给出顺序 | `CarouselSlide.vue:48-57` 首次渲染时 `position = -1`、`count = 0`，`Math.max(position + 1, 0)` 得到 0；记录要到 `onMounted`（59-62）才注册进父级 | 正常客户端挂载会在首帧绘制前修正；SSR、禁用 JS 或未挂载快照会暴露“第 0 张，共 0 张”，并且所有幻灯片都是 `inert`。属于无 JS/SSR 场景的可访问性问题 | 轻微 |
| 4 | 幻灯片固定的 `role` / `aria-roledescription` / `aria-label` / `inert` / `data-current` 可被调用方同名属性覆盖 | `Carousel.tsx:238-249` 先展开 `{...props}`，再写固定语义属性；调用方传入的 `aria-label`、`role`、`inert` 都会被固定值覆盖，参考刻意锁死 | `CarouselSlide.vue:69-78` 固定绑定这些属性，但没有 `inheritAttrs: false`；Vue 会把根节点 fallthrough attrs 合并到根 vnode 之后（`runtime-core` 的 `mergeProps` 后者覆盖前者），调用方的 `role`、`aria-label`、`inert`、`data-current` 会赢 | 调用方若同时传这些属性，幻灯片可能变成别的 role、失去“第 N 张”标签，或当前/非当前状态被外部 `inert` 反转；参考不允许这种破坏 | 轻微 |
| 5 | 类型面比参考窄：未声明 `div` 属性，`title` / `description` 只接受字符串 | `Carousel.tsx:214-221` 的 `CarouselSlideProps` 继承 `ComponentProps<"div">`（仅去掉 `title`），`title` / `description` 为 `ReactNode`，`children` 必填 | `CarouselSlide.vue:1-7` 只声明 `title?: string`、`description?: string`。运行时 `class` / `style` / `id` / `aria-*` / `data-*` / 事件监听仍会 fallthrough；但类型声明没有覆盖这些 div 属性，富内容标题只能走 `#title` / `#description` 槽位 | TS 使用方得不到 `id`、`aria-*`、`data-*`、`on*` 等 div 属性的补全与校验；需要富文本标题时参考可直接传节点，当前要改用槽位（Vue 惯用，但 API 不等价） | 轻微 |
| 6 | 挂载后条件性增删 `#title` / `#description` 命名槽位不会反映到幻灯片记录 | `Carousel.tsx:198-207` 每次渲染直接读取当前子元素的 `props.title` / `props.description`，ReactNode 可随父级状态增删 | `CarouselSlide.vue:42-45` 在 `setup` 时按当时是否存在把 `titleSlot` / `descriptionSlot` 固化成函数或 `undefined`；Vue 后续更新只改实例的 `slots` 对象，不会回写 `record`。因此后来出现的命名槽不会显示，移除后的旧槽函数仍留在记录里 | 条件性标题/说明可能不出现或残留旧内容；静态 `title` / `description` prop 不受影响。建议挂载后切换槽位做运行时确认 | 轻微 |

##### 需浏览器确认
- 参考 `Carousel.stories.tsx:114-135` 的“幻灯片里有链接”把 `<a>` 直接作为 `CarouselSlide` 子元素，并用 `size-auto!` 抵消 `*:size-full`；当前 `Carousel.demo.vue:112-130` 把链接包在 `.scene` 里。静态规则两边都是“直接子元素 100% 宽高”，但直接子元素链接的点击区/溢出表现需截图或 DOM 测量确认。
- 第 1 条（keyed 重排）虽然静态链路明确，建议用可排序的临时演示在浏览器里核对：可见幻灯片、caption、`data-current`、`inert` 是否同步。
- 第 6 条建议在挂载后条件性增删命名槽位，确认标题/说明实际是否出现或残留。
- 第 3 条建议做一次 SSR/HTML 快照或禁用 JS 的首屏检查，确认“第 0 张，共 0 张”的实际暴露范围。
- 未做亮/暗/反色与 900px 以下窄屏截图；尺寸规则静态一致，但仍需浏览器复核媒体裁切、圆角/溢出与触控滑动。

##### 复核
- 已检查的变体/状态：参考 `Playground`、`Indicator`、`Wide`、`Controlled`、`WithLinks`；当前 `Carousel.demo.vue` 的默认、进度短横、21/9、受控、幻灯片内链接、自动播放。逐项静态核对了当前/非当前、`inert`、`data-current`、`role="group"`、`aria-roledescription="幻灯片"`、`aria-label`、媒体 `100%` 铺满、`object-fit: cover`、`overflow: clip`、`scroll-snap-align: start`、`flex: 0 0 100%`。
- 已对齐（无差距）：幻灯片根尺寸与参考 `size-full shrink-0 snap-start overflow-clip` 等价；媒体子元素 `*:size-full *:object-cover` 与当前 `> :deep(*)` 的 100%/cover 等价；`data-current` 空字符串写法一致；非当前幻灯片用原生 `inert` 移除出 Tab 顺序与可访问性树，与参考一致；幻灯片自身没有图标或独立进场动画，参考也没有（翻页图标、短横与滚动动效属于 Carousel，不在本组件）。
- 未覆盖：当前没有独立的 `CarouselSlide.demo.vue` / `CarouselSlide.test.ts`，只有父级 `Carousel.test.ts:76-86` 覆盖静态顺序下的 `inert`，没有覆盖幻灯片 `role` / `aria-label` / `data-current`、keyed 重排、SSR、条件命名槽位、直接子元素链接；也未启动服务或截图。
- 本次只读审计，未修改当前项目、参考仓库或任何源码。


</details>

<a id="audit-display-datarow"></a>

### display / DataRow

- 总体：**中等**
- 差距：0 严重 / 0 中等 / 0 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/DataRow.md`

<details>
<summary>展开 DataRow 的完整审计</summary>

#### DataRow

##### 结论
- 参考对应：`packages/ui/src/components/data-row`（`DataRow.tsx`、`DataRow.test.tsx`）、`apps/docs/stories/DataRow.stories.tsx`、`apps/docs/browser-checks/datarow.check.ts`。参考里 `DataRow` 与 `DataRowList` 在同一目录/同一文件；本报告以 `DataRow` 为主，`DataRowList` 作为父级上下文。当前对应 `src/components/display/DataRow.vue` 和 `DataRowList.vue`。
- 总体差距：**中等**。静态视觉（尺寸、间距、颜色、字体、列对齐、收列逻辑）与参考基本 1:1，ARIA 结构也一致；主要缺口是走势图的入场动效，以及原生自定义元素的事件契约。
- 一句话：这行数据带看起来已经对齐，唯一一眼能看出不同的是走势图不会“擦入”；另外 `favorite-change` 只是回调 prop，不是真正 emit 的事件。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 走势图缺少参考的 600ms 擦入动效（进入视口才出现） | `DataRow.tsx:253-263` 走势单元格内用 `Sparkline`，默认 `animate=true`；`Sparkline.tsx:103-128` 进入视口前 `clip-path: inset(0 100% 0 0)`，进入后 `animate-wipe-in`，`--wipe-bleed:4px`；`theme.css:369` `--duration-slower: 600ms`，`theme.css:413` `--animate-wipe-in: ef-wipe-in 300ms ease-out both`，`theme.css:600-610` keyframes | `DataRow.vue:59-82` 自己算 `seriesPath`；`DataRow.vue:128-141` 直接渲染静态 `<svg>`；`DataRow.vue:223-241` 只有尺寸和填充色，没有 IntersectionObserver、`clip-path` 或 animation。现成 `Sparkline.vue:105-124` 有 observer、`Sparkline.vue:176-197` 有同一套 wipe，但 DataRow 没有复用 | 图表首帧直接出现，没有从左擦出的 600ms 入场；首屏下方的图表也不会等到进入视口才出现 | 中 |
| 2 | 走势 SVG 缺少参考的 `data-tone` / `data-variant` / `focusable="false"` | `Sparkline.tsx:109-117` 输出 `focusable="false"`、`data-variant`、`data-tone`；`DataRow.test.tsx:97-101` 用 `svg[data-tone]` 断言 danger | `DataRow.vue:129-135` 只有 `class`、`viewBox`、`preserveAspectRatio`、`aria-hidden`；danger/info 只落在 path 的 `is-danger`/`is-info` class（`DataRow.vue:136-139`） | 画面不变；按参考契约写 `[data-tone]` 样式或测试时失效；旧浏览器里 SVG 可能进入焦点序列（参考显式关闭） | 低 |
| 3 | 类目色条缺少 `data-category` 属性 | `DataRow.tsx:218-224` 色条带 `data-category`；`DataRow.test.tsx:104-112` 用 `[data-category]` 查找 | `DataRow.vue:94-98` 只有 `class="ef-data-row__category"`；当前测试 `DataRow.test.ts:104-115` 也只查 class | 视觉不变；按参考契约写 CSS、测试或埋点时找不到色条 | 低 |
| 4 | 收藏切换只有 `onFavoriteChange` 回调 prop，没有 emit 的 `favorite-change` 事件 | 参考是 React 回调 `onFavoriteChange`（`DataRow.tsx:146-148` 类型，`DataRow.tsx:229-233` 点击） | `DataRow.vue:30-33` 把 `onFavoriteChange` 声明成 prop，`DataRow.vue:101-108` 直接调用；没有 `defineEmits`。`DataRow.demo.vue:50` 写的 `@favorite-change` 实际是 Vue 把监听器落到同名 prop 上 | Vue 里能用；原生 `<ef-data-row>` 用户用 `addEventListener("favorite-change")` 收不到，模板里的 `$event` 也没有公开事件类型；与 `src/web.ts:16` 的“emit -> CustomEvent”约定不一致 | 中 |
| 5 | 表头列名只接受字符串/数字，不能放节点/图标 | `DataRow.tsx:13-22` 的 `DataRowColumns` 全部是 `ReactNode` | `DataRowList.vue:4-13` 的 `name`/`trend`/`value`/`reference` 限 `string` / `number`；`DataRowList.vue:64-88` 表头只渲染 `{{ columns.* }}`，没有表头 slot | 参考可在列头放图标或富文本；当前只能纯文字，富表头要改组件 | 低 |
| 6 | 画布行高固定 1.25，参考未覆盖（继承页面默认） | `DataRow.tsx:216` 的行没有设置 line-height；`DataRowList` 只加 `text-ink`（`DataRow.tsx:102`），没有设置行高；参考的 Tailwind preflight 页面默认 1.5 | `DataRowList.vue:97` `.ef-data-rows { line-height: 1.25 }` | 内置单行内容垂直居中，静态下几乎无差；自定义多行 `#name` / `#value` 会比参考更紧 | 低（需多行截图确认） |

##### 修复路径注意：复用现成 Sparkline 前还要校准缓动
- **缓动不同**：参考 `theme.css:413` 的 wipe 是 `ease-out`（再用 `--duration-slower` 覆盖为 600ms）；当前 `Sparkline.vue:183` 用 `var(--ef-ease-standard)`，`_tokens.scss:309` 该令牌是 `ease`。直接复用会让擦入的加速曲线偏平。
- **减少动态效果已有全局兜底**：当前 `_tokens.scss:464-475` 与参考 `theme.css:705-717` 一样，在 `prefers-reduced-motion: reduce` 下把动画压到 `0.01ms !important`；`Sparkline.vue:251-255` 的局部规则是额外的 pending 处理。复用 Sparkline 不会破坏当前项目的 reduced-motion 行为。

##### 需浏览器确认
- 走势面积的 75% 透明度最终色：参考是 Tailwind 的 `fill-data/75`（`Sparkline.tsx:72-77`），当前是 `color-mix(in srgb, ...)`（`DataRow.vue:235-241`）；混色空间可能带来轻微色差，静态无法确认，需截图/取色。
- 行高 1.25 对多行 `#name` / `#value` 的实际影响：内置单行内容无差，富内容需截图。
- 24rem / 32rem 临界点换列时的像素级对齐：收列逻辑与参考一致（`DataRowList.vue:154-176` 对 `DataRow.tsx:44-56`），但 subgrid、列缝和表头短竖线仍需实机截图确认。
- 亮色/暗色/反色下画布与行带边线的最终对比：令牌值一致（深色行 `#141414` 底、`#383838` 边），仍需截图确认没有主题合成差异。

##### 复核
- 已检查的变体/状态：Playground（钢材/线缆/滤芯）、Tones（neutral/info/accent/danger）、StaticMark（静态收藏、无走势列）、Narrow（36/32/20/16rem 演示宽度，对应参考 36/28/20/16rem）；收藏的未收藏/已收藏/静态标记/可切换四种状态；有走势/无走势、有参考值/无参考值；亮色/暗色/反色令牌作用域；forced-colors 降级；键盘 Space/Enter、焦点环和 36px 点击区（静态核对）。
- 已对齐、确认不是缺口的项：行高 44px、表头 24px、画布 12px 内边距、6px 行缝、16px 列缝、1px 边框、表头胶囊圆角、4px 类目条、16px 收藏圆点、32px 走势高度、值列右对齐/tech 字体/700 字重/tabular、参考值 secondary 色、四种 tone 色值、表头列名右侧对齐和短竖线、收列阈值、`role=table/row/columnheader/rowheader/cell`、`aria-label`、`aria-pressed`、静态收藏的 `sr-only`“（已收藏）”、装饰元素 `aria-hidden`。
- 当前额外提供 `#name` / `#value` / `#reference` 插槽，并对 tone 值额外做了 forced-colors 的 `CanvasText` 降级（`DataRow.vue:274-282`）；这些是增强，不作为差距。
- 双方都没有图标；唯一图形是类目色条、收藏圆点和走势面积，已按参考对齐。
- 演示层差异：参考 story 的 Tones/StaticMark 继承 `max-w-xl`（36rem），当前 demo 用 `.medium` 32rem；Narrow 参考用 28rem，当前用 32rem。断点状态一致（外宽 32rem 时内容宽约 30.5rem，走势仍收起），只是演示容器宽度与参考 story 不完全相同，不影响组件。
- 测试覆盖差距：当前单测未覆盖键盘 Space/Enter、36px 点击区、亮/暗行带亮度、边框与底色不同、长名称截断、`className` 透传到画布、无收藏时的无圆点。参考 `datarow.check.ts:39-145` 覆盖对齐、收列、长名称、键盘/点击区和主题亮度；`DataRow.test.tsx:72-82` 覆盖 `className` 透传，`DataRow.test.tsx:168-176` 覆盖无收藏。建议补当前项目的 browser-check 或单测。
- 未覆盖：没有运行浏览器/Storybook/服务，没有截图取色，没有跑原生自定义元素运行时；以上“需浏览器确认”项未实测。
- 只读审计，未修改当前项目、参考仓库或任何源码。


</details>

<a id="audit-display-datarowlist"></a>

### display / DataRowList

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/DataRowList.md`

<details>
<summary>展开 DataRowList 的完整审计</summary>

#### DataRowList

##### 结论

- 参考对应：`packages/ui/src/components/data-row/DataRow.tsx` 的 `DataRowList`（L86–134，列模板 L44–66、HeaderCell L65–80）；故事 `apps/docs/stories/DataRow.stories.tsx`（L91–165）；浏览器检查 `apps/docs/browser-checks/datarow.check.ts`（L39–92）。
- 总体差距：轻微。
- 一句话：默认渲染的结构、尺寸、配色、列对齐、24rem/32rem 收列和 ARIA 已与参考静态一致；剩余差距集中在列头富内容 API、自动化覆盖和 class 定制能力。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 列头内容只接受纯文本，不能像参考那样传任意节点（图标、彩色单位、多段富文本） | `DataRow.tsx` L13–22 `DataRowColumns` 的列名是 `ReactNode`；L68–80 `HeaderCell` 直接渲染 `children` | `DataRowList.vue` L4–13 列名类型为 `string \| number`；L65–87 只做文本插值，没有列头插槽 | 库使用方无法在列头放图标或组合内容，只能 `v-html` 或改源码；参考可直接传节点 | 轻微（API） |
| 2 | 没有列对齐、断点收列和画布属性转发的自动断言 | `datarow.check.ts` L39–72 比较每行可见单元格的左右边界并验证 448px/320px 列头；L74–91 验证 16rem 长名称截断；`DataRow.test.tsx` L72–82 验证 `className`/`data-testid` 落在画布 | `DataRow.test.ts` L24–58 只断言列头数量/文本和单元格是否存在；没有 `getBoundingClientRect`、没有读取 computed `display`、没有 `class`/`data-testid` 断言 | subgrid 列错位、24/32rem 断点失效或画布属性丢失时，单位测试仍然全绿 | 轻微（验证） |
| 3 | 使用方传入的 class 不能覆盖画布自带的 padding / 背景 | `DataRow.tsx` L100–107 用 `cn(bandCanvas, className)`；`lib/cn.ts` L8–37 使用 tailwind-merge，后写的 `p-*`/`bg-*` 会覆盖默认值；`DataRow.test.tsx` L72–82 明确测 `className` | `DataRowList.vue` L96–102 的 `.ef-data-rows` 被 scoped 编译成 `.ef-data-rows[data-v-*]`（0,2,0）；使用方 `p-0`/`bg-*`（0,1,0）无法覆盖，只有 `max-width` 这类无冲突 class 生效 | 想通过 `class="p-0 bg-transparent"` 定制画布无效，只能再包一层容器或加 `!important`（项目规范禁止） | 轻微（定制） |

##### 维度核对

- 图标：参考的列表列头只有文本，没有图标；当前也没有。无差距。
- 排版：列头 12px/1.25、值列与参考值列右对齐、名称与列头 `truncate`、列头短竖线 1px × 12px；当前逐项一致。画布对行内容的 `line-height` 是唯一静态差异（当前 1.25，参考行继承 1.5），见“需浏览器确认”。
- 尺寸：画布内边距 12px、行缝 6px、列头最小高 24px、行最小高 44px、收列阈值 24rem/32rem；当前与参考一致。
- 动效：参考的列表没有过渡、关键帧或进出场；当前没有。无差距。
- 切换：列表本身没有切换；收藏按钮在 `DataRow` 内，当前 `DataRow` 的 `aria-pressed`、空格/回车和 36px 命中区已有实现，本组件不重复计。
- 交互/键盘：列表容器没有可聚焦元素或键盘行为；当前相同。
- ARIA：参考是 `role=table` + `aria-label` + `role=row` / `role=columnheader`，当前相同；数据行由 `DataRow` 提供 `role=rowheader` / `role=cell`。

##### 需浏览器确认

- 24rem（384px）与 32rem（512px）边界：列头数量、列宽和每条数据行的 `[role=rowheader]/[role=cell]` 左右边界是否与列头逐像素对齐；静态 CSS 的阈值与模板与参考一致，但未跑浏览器。查询按容器内容盒计算：演示 `.medium` 的 max-width 32rem 扣掉左右 12px 后内容盒 30.5rem，预期落在“收走势、留参考”一档，不做浏览器确认无法证明实际列数。
- 列头胶囊：1.5rem 高、9999px 圆角、左 1rem / 右 0.75rem 内边距，以及 1px × 0.75rem 短竖线是否落在 1rem 列缝中央；亮色 `#b3b3b3`、暗色 `#626262` 的可见度。
- 排版继承：当前画布 L97 设 `line-height: 1.25`，参考画布不设、行内容继承页面 1.5（只有列头 `text-xs` 在参考里是 1.25）。单行截断且垂直居中时预计无可见差异，需截图确认基线。
- 暗色主题：画布 `#000000`、列头 `#282828`、正文 `--ef-ink` 与短竖线的实际对比；参考 browser-check 只测数据行带，不测列头。
- 16rem 容器下长名称截断为省略号，且当前值不被挤出画布。

##### 复核

- 已检查的变体/状态：四列（名称/走势/当前/参考）、无走势、无参考、两者都无、24rem 与 32rem 收列、16rem 长名称、亮/暗令牌映射、`role=table/row/columnheader`、`aria-label`、列头截断与右对齐、列头短竖线。演示宽度 `.wide` 36rem / `.medium` 32rem / `.small` 20rem / `.tiny` 16rem 分别覆盖四列、三列、两列、长名称四态（按内容盒计算）。参考与当前都没有图标、没有进出场动效、列表本身没有切换或键盘交互；收藏切换属于 `DataRow`，本报告不重复计。
- 未覆盖：未启动演示站或浏览器截图；参考 browser-check 依赖 Storybook story id（`控件-datarow-数据行带--playground/narrow`），当前项目无法直接执行；未做 RTL、页面缩放和高对比模式截图。
- 备注：`datarow.check.ts` L126–145 的深色行带/边线测试属于 `DataRow`，L147–177 的选中反转属于 `List` 的 band 变体，均不计入本组件的容器差距。当前 `DataRowList` 没有独立的 `.demo.vue` / `.test.ts`，由 `DataRow.demo.vue` 与 `DataRow.test.ts` 覆盖（项目 `scripts/audit.mjs` L43–44 允许父级覆盖，仅提示）。


</details>

<a id="audit-display-imageviewer"></a>

### display / ImageViewer

- 总体：**中等**
- 差距：0 严重 / 4 中等 / 6 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/ImageViewer.md`

<details>
<summary>展开 ImageViewer 的完整审计</summary>

#### ImageViewer

##### 结论
- 参考对应：`packages/ui/src/components/image-viewer/ImageViewer.tsx`（含同文件内的 `Stage` / `Slide` / `ImageViewerItem`）、`apps/docs/stories/ImageViewer.stories.tsx`、`apps/docs/browser-checks/imageviewer.check.ts`，以及 `viewfinder`、`icon-button`、`dialog/overlay-style` 和 `styles/theme.css`。
- 总体差距：中等（4 个中等：scoped 布局、关闭淡出、取景角落位、动态重排；其余为动效状态、高对比、行高与检查口径的轻微差异）。
- 一句话：结构、尺寸、图标、键盘/焦点、ARIA 命名与滚动切换主链路已逐项对齐；主要差在多根组件下父级 scoped 样式失效、关闭没有淡出、取景角先满长再重画，以及注册式顺序带来的重排问题。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 演示/使用方的 scoped `class` 命不中缩略图列表，参考里由 `className` 控制布局的能力在 Vue 侧失效 | `ImageViewer.stories.tsx:99-112` 的 `OwnLayout` 把 `flex max-w-md gap-1 *:w-16` 直接给列表；`ImageViewer.tsx:127-135` 把 `className` 合并到 `<ul>` | `ImageViewer.vue:98` 关闭 attrs 继承，`:300-310` 的 `<ul>` 与 `:312-427` 的 `DialogRoot` 构成 fragment；attrs 里的 `class` 确实到了 `<ul>`，但父组件的 scopeId 只沿单一根节点下传，`<ul>` 上没有 `data-v-demo`。`ImageViewer.demo.vue:188-192` 的 `.viewer/.single/.narrow/.own` 全是 scoped 选择器 | 演示站的默认、单张、比例、受控几组 `max-width` 失效，单张会铺满容器；“自己排缩略图”仍是 7rem 网格而不是 4rem 横排。使用方在 `<style scoped>` 里给列表写尺寸也不生效，只能改用全局样式 | 中等 |
| 2 | 关闭没有淡出，整层瞬间消失 | `ImageViewer.tsx:261-265` 的 Popup 用 `transition-opacity duration-fast ease-standard` + `data-ending-style:opacity-0` | `ImageViewer.vue:444-456` 只有 `animation: ef-fade-in ...`（入场），没有 `data-state` / leave 动画；`reka-ui` 的 Presence 在关闭时读到同一个 `animation-name`，判定没有离场动画并立即卸载（`node_modules/reka-ui/dist/Presence/usePresence.js:60-78`） | Esc、关闭钮、点空处关闭时没有参考的 200ms 淡出，观感更硬 | 中等 |
| 3 | 取景角在打开时先以满长出现，再缩回重画；落位时长与缓动也不对 | `ImageViewer.tsx:284-288` 用 `Viewfinder size="md" animate`；`Viewfinder.tsx:66-70` 加 `after:animate-bracket-in`，`theme.css:411` 定义 `200ms ease-out both` | `ImageViewer.vue:509-524` 内联画取景角，`:521-523` 用 `animation: ef-bracket-in 300ms ease 200ms`，没有 `both`。fill-mode 默认 `none`：200ms 延迟期间保持自然满长，延迟结束才跳到 0 再画 300ms | 打开时四角先完整出现，约 200ms 后突然缩掉再长回来；总落位 500ms，参考 400ms，节奏明显不同 | 中等 |
| 4 | 缩略图顺序由注册顺序决定，动态重排后幻灯片、名称、位置标签与实际 DOM 脱节 | `ImageViewer.tsx:98-101` 每次渲染从 `Children.toArray(children)` 取序列，`:136-149` 按下标发 position；重排即重算 | `ImageViewer.vue:124-130` 只在 setup 时 `push`，没有按 DOM 重排；`ImageViewerItem.vue:86-90` 用 `items.indexOf(handle)` 算位置，`:99-108` 的按钮名和 `aria-label` 都依赖它 | 对缩略图排序/换位时，点视觉上的第 N 张可能打开另一张；幻灯片顺序、`第 N 张，共 M 张`、读屏名称都停在旧顺序。新增/删除会恢复，纯换位不会 | 中等 |
| 5 | 重新打开时图片不再淡入 | `ImageViewer.tsx:187-189` 的 Stage 只在打开时挂载，`Slide` 的 `loaded` 是组件内 `useState(false)`（`:370-373`），关闭即销毁，重开重新走 200ms 淡入 | `ImageViewer.vue:272-275` 的 `loaded` 放在 ImageViewer 层，关闭时只重置 `placed` / ResizeObserver（`:224-232`），不清 `loaded`；重开时 `data-loaded` 已经是真 | 第二次打开同一组图，图片直接出现，没有参考的淡入；首次打开一致 | 轻微 |
| 6 | 翻页钮缺颜色过渡与强制色边框 | 参考翻页钮用 `IconButton variant="floating"`（`ImageViewer.tsx:314-331`）；`IconButton.tsx:31-38` 定义白圆底/阴影，`:89-103` 带 `transition-colors duration-fast ease-standard` 和 `forced-colors:border` / 禁用描边 | `ImageViewer.vue:587-615` 自写 `.ef-image-viewer__nav-button`：尺寸、白色、阴影、hover/active/disabled 颜色都对，但没有颜色过渡，也没有 forced-colors 边框 | 悬停/按下时底色瞬间跳变而不是 200ms 过渡；强制色模式下翻页钮的边界和禁用态更弱 | 轻微 |
| 7 | 缩略图悬停线用 `transform`，参考检查读的是 `scale` | `ImageViewer.tsx:461-464` 用 `scale-x-0` / `group-hover:scale-x-100`；`imageviewer.check.ts:336-347` 明确 `parseFloat(getComputedStyle(mark).scale)` | `ImageViewerItem.vue:171-186` 用 `transform: scaleX(0)` / `scaleX(1)` | 视觉一样；参考浏览器检查里 `scale` 会是 `none`，`waitEqual(line, 0)` 得到 NaN 而失败 | 轻微 |
| 8 | 取景角没有按参考在强制色/打印时隐藏 | `Viewfinder.tsx:62-70` 的装饰层带 `decor`；`packages/ui/src/lib/decor.ts:5-6` 是 `forced-colors:hidden print:hidden` | `ImageViewer.vue:350` 的 `span.ef-image-viewer__frame` 只有 `aria-hidden`；`:509-524` 没有 forced-colors / print 规则 | 强制色或打印时参考不画四角，当前仍可能画出装饰线；实际可见度受系统强制色影响，需截图 | 轻微 |
| 9 | 标题、说明、计数的行高与参考字阶不一致 | `theme.css:319-322`：`text-sm` 14px/1.4，`text-base` 16px/1.6；`ImageViewer.tsx:342-349` 标题 `text-base`、说明 `text-sm`，计数 `text-sm`（`:274`） | 当前 `_reset.scss:16` 全局 `line-height:1.5`；`ImageViewer.vue:470-475` 计数、`:625-629` 标题、`:631-637` 说明都只设字号/颜色/字重，继承 1.5 | 标题比参考紧 0.1，说明和计数比参考松 0.1；14px 说明每行约 21px vs 19.6px，多行说明和页脚高度略有出入 | 轻微 |
| 10 | 对话框多了一段 `aria-describedby` 的“第 x 张，共 y 张” | `ImageViewer.tsx:267-282` 只有 `Dialog.Title`，没有 Description；位置只在说明区的 `aria-live` 里播（`:334-340`） | `ImageViewer.vue:323-328` 额外渲染 `DialogDescription`；reka 的 `DialogContentImpl.js:98` 会把它接到 `aria-describedby` | 打开时读屏会先读名称，再读“第 1 张，共 5 张”；参考只在翻页时播报位置。不是功能缺陷，但播报内容不等价 | 轻微 |

##### 需浏览器确认
- 第 1 条：演示站实际宽度与“自己排缩略图”的 4rem 横排是否确实失效；使用方在 `<style scoped>` 下给列表写 `max-width` / `display:flex` 时也应实测。静态判断来自 Vue fragment 不继承父 scopeId，仍需截图或 DOM 类名核对。
- 第 2、3、5 条：录屏确认关闭无淡出、打开时取景角先满长再重画、第二次打开图片是否直接出现。静态 CSS 已能解释，但节奏观感需要看实际帧。
- 320px 窄屏：参考 `imageviewer.check.ts:350-384` 要求页面不横向滚动、按钮/说明都在视口内、图片完整；当前没有对应检查。静态规则与参考一致，仍需截图或 DOM 测量页脚换行、图片边界和 `scrollWidth`。
- 强制色与打印：翻页钮的边界/禁用态、取景角是否可见。参考明确隐藏取景角，当前没有处理；实际受系统强制色影响。
- 亮/暗主题：舞台 `#141414`、标题带 `#1f1f1f`、深色局部主题下的黄焦点环；静态令牌一致，仍需截图确认没有父级主题泄漏。
- 动态重排：用可排序的临时列表核对点缩略图后打开的图片、`data-current`、`第 N 张，共 M 张` 是否同步。第 4 条的注册顺序机制在 SSR / 禁用 JS 的首屏还可能让无标题项的总数按注册进度递增，需要 HTML 快照确认。
- 行高：第 9 条的差异很小，需并排截图确认多行说明与页脚高度的可见程度。

##### 复核
- 已检查的变体/状态：默认、只有一张、1/1 与 16/9 比例、自己排缩略图、另给小图且无标题、首尾相接、受控、窄容器；打开/关闭、首张/末张、翻页钮禁用、方向键/Home/End、循环、触控滑动、焦点陷阱与关闭后回到当前缩略图、`inert`、只渲染当前 ±1、图片 load/error 淡入、标题/说明显示条件、亮暗主题下的深色舞台、ARIA 命名与播报。
- 已对齐（无差距）：缩略图网格 `7rem / 8px`、默认 4/3 与四档比例、6px 圆角、`surface-muted` 底、`object-fit: cover`；标题带 56px 高/16px 内边距/斜纹/底边线；关闭钮 40px、右 4px、24px 叉、悬停转 90°；翻页钮 40px 白圆/阴影/20px 箭头/禁用色；页脚 16px 内边距、24px/12px 间距、说明区 12rem 基准与 6rem 最大高；舞台深色底与层级；`role="group"`、`aria-roledescription="幻灯片"`、`aria-label`、`aria-live`、`aria-haspopup="dialog"`、关闭/上一张/下一张名称；图标 24 网格/2px 线宽；滚动吸附、平滑翻页、120ms 停稳判定、ResizeObserver 重新对位。
- 未覆盖：像素级截图、强制色/打印实机、SSR 与禁用 JS 首屏、原生 Web Components 入口、动态重排运行时、iOS 惯性滚动与地址栏高度。
- 本次只读审计，未修改当前项目、参考仓库或任何源码，未启动服务。


</details>

<a id="audit-display-imagevieweritem"></a>

### display / ImageViewerItem

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 7 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/ImageViewerItem.md`

<details>
<summary>展开 ImageViewerItem 的完整审计</summary>

#### ImageViewerItem

##### 结论
- 参考对应：`packages/ui/src/components/image-viewer/ImageViewer.tsx` 内的 `ImageViewerItem`（404–467）；父级 `ImageViewer`（50–171、188–356）提供 context；故事 `apps/docs/stories/ImageViewer.stories.tsx`；浏览器检查 `apps/docs/browser-checks/imageviewer.check.ts` 与设计说明 `docs/design/components/card.md:221-276` 作为上下文。
- 总体差距：轻微（核心视觉与 ARIA 结构基本对齐；无产品级严重/中等阻断，但参考浏览器检查有 1 处属性不兼容，另有 keyed 重排与动态槽位的边缘行为差异）。
- 一句话：缩略图的网格、112px 最小宽、8px 间距、6px 圆角、`surface-muted` 底、四档比例、`cover` 裁切、4px 悬停线、2px 焦点环和按钮语义都与参考一致；差异集中在光标、悬停线的 CSS 属性、keyed 重排顺序、数字标题命名、类型面和 API/动态槽位。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 缩略图按钮是手型光标，参考是默认箭头 | `ImageViewer.tsx:452-457` 的按钮类没有 `cursor-*`；参考的弹窗关闭钮 `dialog/overlay-style.ts:17-24` 同样没有；`apps/docs/.storybook/preview.css` 与 `apps/site/src/site.css` 也没有全局按钮指针；Tailwind v4 preflight 的 button 规则只重置字体/背景/appearance，不设指针 | `ImageViewerItem.vue:144-154`，`cursor: pointer` 在 153 行 | 悬停缩略图时当前显示手型，参考显示箭头。点击、焦点、悬停线不受影响；若项目已有“可点控件用手型”的约定，可保留并回写参考 | 轻微 |
| 2 | 悬停线用 `transform: scaleX()`，参考用 CSS `scale` 属性；参考浏览器检查读 `getComputedStyle(...).scale`，当前会读到 `none` | `ImageViewer.tsx:461-464` 用 `scale-x-0` / `scale-x-100` + `transition-transform`；`imageviewer.check.ts:336-347` 明确按 `scale` 读 0/1 | `ImageViewerItem.vue:171-186`：`transform: scaleX(0)`、`transition: transform ...`，`:hover` / `:focus-visible` 改 `scaleX(1)` | 视觉上的 4px 线、左端充出、300ms `ease` 与参考一致；但参考的浏览器检查会失败（`scale` 为 `none`），悬停动效无法按参考脚本验收。可改 `scale: 0 1` / `1 1` 并过渡 `scale`，或让检查同时接受 `transform` | 轻微（验收阻断） |
| 3 | keyed 重排或前插后，缩略图的登记顺序不跟 DOM 顺序，位置编号、计数和翻页/滑动顺序会错位 | `ImageViewer.tsx:98-101` 每次渲染用 `Children.toArray` 生成 items，`136-150` 按当前子元素顺序发 position | `ImageViewer.vue:124-129` 在 `register()` 时把 handle push 到数组尾部；`ImageViewerItem.vue:89` 用 `indexOf` 得 position；`ImageViewer.vue:358-364` 按 items 数组渲染轨道 | 静态 v-for 正常；对同一批 keyed 项做排序、前插或条件增删后，视觉第 1 张可能显示“第 3 张，共 3 张”，左右翻页/滑动跨到不相邻的图，读屏位置名也错。所点图片本身仍会打开，关闭焦点仍回到所点缩略图 | 轻微（条件触发） |
| 4 | 数字标题 / 0 标题的可访问名称和显示与参考不同 | `ImageViewer.tsx:436-442` 只有 `typeof title === "string"` 才用标题，否则回退“第 n 张，共 m 张”；`341-349` 标题只在 truthy 时渲染 | `ImageViewerItem.vue:99-108` 对任意非空 string/number 都用标题；`ImageViewer.vue:137-141` 的 `hasTitle` 接受 0 | `title=3` 时读屏读“查看大图：3”，参考读“查看大图：第 n 张，共 m 张”；`title=0` 时当前大图层显示“0”，参考不显示。数字标题是当前扩展，若保留需确认文案。另：`title=""` 当前回退位置名，参考会得到只有“查看大图：”的名字，当前更稳 | 轻微 |
| 5 | 类型面比参考窄：未声明 `<li>` 属性，`title` / `description` 只收 string/number | `ImageViewer.tsx:404-418` 的 props 继承 `ComponentProps<"li">`（只去掉 title / aria-label），title / description 为 ReactNode | `ImageViewerItem.vue:2-13` 只声明 title、description、src、alt、aria-label；运行期的 class、id、style、data-*、其它 aria-*、事件仍会 fallthrough 到根 `<li>`，但类型里没有 | TS 使用方失去 `id`、`style`、`data-*`、`aria-*`、`on*` 的补全与校验；富文本标题/说明必须改用 `#title` / `#description` 槽，参考可直接传节点 | 轻微 |
| 6 | `thumbnail` 从参考的 prop 变成当前命名槽，缺少同名 prop | `ImageViewer.tsx:412-413` 声明 `thumbnail?: ReactNode`，`459` 用 `thumbnail ?? children` | `ImageViewerItem.vue:130-132` 只读 `#thumbnail` 槽；`ImageViewer.demo.vue:113-115` 也用槽 | 能力等价（Vue 惯用槽位）；但从参考 JSX 直译 `:thumbnail="..."` 时，属性会落到根 `<li>` 上而不是替换小图，缩略图仍用大图/默认内容。文档应明确此差异 | 轻微（迁移/非视觉） |
| 7 | 挂载后增删 `#title` / `#description` 槽不会更新大图层记录 | `ImageViewer.tsx:341-350` 每次渲染读取 `current?.title` / `current?.description`，可随父级状态变化 | `ImageViewerItem.vue:80-81` 在 setup 时把 `slots.title` / `slots.description` 固化成 `titleSlot` / `descriptionSlot`；`ImageViewer.vue:137-147` 只看这个快照 | 普通 `title` / `description` prop 更新正常；挂载后再条件性加/删富文本标题或说明时，新槽不出现，移除后的旧槽可能残留。建议用动态插槽演示复核 | 轻微 |

##### 需浏览器确认
- 四档比例（16/9、4/3、1/1、3/4）在真实浏览器中的缩略图尺寸、112px 最小列宽、8px 间距、6px 圆角裁切与 `object-fit: cover` 是否有 1px 缝；建议截亮/暗主题与 320px 窄屏。需浏览器截图确认。
- 悬停/键盘聚焦时 4px `action` 线是否完全贴底、在圆角处裁切是否正确；强制色彩模式下当前 `ImageViewerItem.vue:188-190` 把线映射为 `Highlight`，参考没有单独规则，需确认高对比模式的实际可见性。需浏览器截图确认。
- 2px 焦点环 + 2px offset 在自定义 flex 布局、滚动容器或窄容器中是否被裁切。需浏览器截图确认。
- “自己排缩略图”演示在 320–336px 下：当前 `ImageViewer.demo.vue:191-192` 把 `li` 固定为 `flex: 0 0 auto; width: 4rem`，参考 `ImageViewer.stories.tsx:107` 的 `*:w-16` 允许收缩；当前演示可能横向溢出，组件默认网格不受影响。需浏览器截图确认。
- 第 3 条 keyed 重排与第 7 条动态插槽虽可静态推断，建议用可排序/可切换标题的临时演示在浏览器中核对编号、轨道顺序、读屏名称和标题实际呈现。
- 原生自定义元素用法：`src/web.ts:48-61` 为每个 `<ef-*>` 建独立 Vue app，`ImageViewerItem.vue:49-52` 的 provide/inject 无法跨 app；静态看 `<ef-image-viewer-item>` 会抛“要直接放在 ImageViewer 里面”。参考没有原生入口，本次未纳入，若库承诺原生组合用法需单独验证。

##### 复核
- 已检查的变体/状态：参考 `Playground`、`Single`、`Ratios`、`OwnLayout`、`Thumbnails`、`Loop`、`Controlled`、`Narrow`；当前 `ImageViewer.demo.vue` 对应八个 section。逐项静态核对了默认、悬停、`:focus-visible`、`aria-label` 自动/显式、`aria-haspopup="dialog"`、`li > button` 语义、四档 `data-ratio`、`object-fit: cover`、6px 圆角、`surface-muted` 底、4px 线的几何/颜色/时长、2px 焦点环。
- 已对齐（无差距）：`ul` 的 `repeat(auto-fill, minmax(7rem, 1fr))` 与 0.5rem 间距、`li` 的 `min-width: 0`、按钮 `width: 100%`、`overflow: clip`、`border-radius: var(--ef-radius-md)`（6px）、`background: var(--ef-surface-muted)`、`img/svg/video` 100% 尺寸、`img/video` 的 `object-fit: cover`（当前对 svg 也写了 cover，内联 svg 无替换内容，无视觉差）、四档比例值、悬停线 4px `action`、左端 origin、300ms `ease`、`pointer-events: none`、焦点环 2px/2px、默认 `viewLabel="查看大图"` 与位置回退文案，均与参考对应值一致。本组件双方都没有图标，也没有独立的进出场动画；打开大图层与翻页动效属于父级 `ImageViewer`。
- 当前没有独立的 `ImageViewerItem.demo.vue` / `ImageViewerItem.test.ts`；`scripts/audit.mjs:43-44` 对子组件只提示“可由父级覆盖”。父级 `ImageViewer.test.ts:94-121` 覆盖了名称回退与显式 `aria-label`，`248-276` 覆盖 `#thumbnail` 槽，`298-307` 只断言 `data-ratio` 属性；没有覆盖悬停线、四档实际渲染比例或 keyed 重排。参考 `imageviewer.check.ts:324-348` 恰好覆盖了比例和线的 `scale`。
- 演示层还有两处细微差异，不影响组件本身：`ImageViewer.demo.vue:122,149` 的 Loop / Controlled 使用 36rem 容器，参考 `ImageViewer.stories.tsx:136,162` 是 28rem；以及上面提到的 OwnLayout 固定宽度。
- 当前新增了 `src` / `alt` 便捷 props（`ImageViewerItem.vue:2-13,57-62`），参考要求把 `<img>` 作为 children；两者都支持缩略图与大图分离，属于能力扩展，不计差距。
- 未覆盖：未启动服务或截图；未在真实浏览器验证悬停线、焦点环裁切、强制色彩、320px 演示溢出、keyed 重排和动态插槽；未验证原生自定义元素入口。SSR/无 JS 首屏的名称回退也未做快照（items 在子组件 setup 中逐个登记，首项理论上可能先读到较小的 total；客户端挂载通常会在同一轮微任务内修正）。
- 本次只读审计，未修改当前项目、参考仓库或任何源码。


</details>

<a id="audit-display-itemgrid"></a>

### display / ItemGrid

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 8 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/ItemGrid.md`

<details>
<summary>展开 ItemGrid 的完整审计</summary>

#### ItemGrid

##### 结论
- 参考对应：`packages/ui/src/components/item-slot/ItemGrid.tsx` 的 `ItemGrid`（11–207 行）；集成上下文 `ItemSlot.tsx`；故事 `apps/docs/stories/ItemSlot.stories.tsx` 的 `Grid` / `Selectable` 与 `DepotPage.stories.tsx`；浏览器检查 `apps/docs/browser-checks/itemgrid.check.ts`；角括号/动效见 `theme.css`、`utilities.css`、`lib/cn.ts`。
- 总体差距：轻微。
- 一句话：网格布局、漫游 tabindex、方向键/Home/End、禁用过滤和 ARIA 的核心逻辑与参考等价，没有发现默认使用下的可见功能差异；剩余差距集中在公开 API 的 div 属性/ref、演示同步、测试钩子与覆盖，以及 ItemSlot 侧的选中动效。

ItemGrid 自身不画图标、颜色、圆角或文字；这些都由 `ItemSlot` 提供。选中角括号的几何（2px 线宽、12px 臂长、向外 4px、`--ef-ink`）与参考一致，只有动画时长/缓动不同（见 #5）。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 公开 props 面比参考窄：参考接受任意 `<div>` 属性，当前只声明两个事件 | `ItemGrid.tsx:11` `export type ItemGridProps = ComponentProps<"div">`；`:197` 把 `{...props}` 展开到根 div；测试用 `aria-label`（`ItemGrid.test.tsx:73`） | `ItemGrid.vue:101-106` 只声明 `onKeydown`、`onFocus`；`src/types/props.ts:122` 的 `ItemGridProps` 由组件 `$props` 生成。单根节点且未设 `inheritAttrs: false`（`ItemGrid.vue:197-207`），所以 `aria-label`、`class`、`style`、`data-*` 在运行时仍会透传 | 运行时属性照常落到根 div；但 TS 的 `ItemGridProps` 不包含 `id`、`style`、`data-*`、`aria-*`、`onClick` 等 div 属性，对象式传参/IDE 补全缺失，和参考的 API 面不一致 | 轻微 |
| 2 | 没有把根 DOM 通过 `ref` 转发给使用方 | `ItemGrid.tsx:198` `ref={mergeRefs(ref, forwardedRef)}` | `ItemGrid.vue:121` 只有内部 `gridRef`，`:199` 模板 ref；没有 `defineExpose` | 在 `<ItemGrid ref="...">` 上拿到的是组件实例，不是参考里的 div 节点；要测量、滚动或直接聚焦根节点得再绕 `$el`，参考可以直接拿 DOM | 轻微 |
| 3 | 演示容器更宽，且缺少参考 story 的键盘提示行 | `ItemSlot.stories.tsx:138` `max-w-md`；`:163-172` 的 Kbd 行（← ↑ ↓ → 移动、Enter 选中、`// selected`）；`DepotPage.stories.tsx:327-335` 也有同样提示 | `ItemGrid.demo.vue:64` `.demo { max-width: 34rem; }`；`:58` 只有 `// {{ selected }}`，没有 Kbd 提示行 | 桌面宽度下参考是 5 列（28rem = 448px；4.5rem 格 + 0.5rem 间距），当前是 6 列（34rem = 544px），换行位置和方向键演示的落点不同；键盘用法在演示里不可发现 | 轻微（仅演示） |
| 4 | 用 `class` 覆盖默认列数/间距时，scoped 选择器会压过单个消费方类 | `ItemGrid.tsx:114` 明说“用 `className` 改”；`:201-204` `cn(...)`；`lib/cn.ts:8-37` 用 tailwind-merge，后传的冲突类会替换基础类 | `ItemGrid.vue:210-216` 的 `.ef-item-grid` 是 scoped，编译为 `.ef-item-grid[data-v-*]`（特异性 0,2,0）；消费方 `.my-grid`（0,1,0）无法覆盖 `grid-template-columns` / `gap` / `padding` | 按参考习惯写 `class="..."` 改网格列数或间距时默认值不让位，只能改用内联 `style` 或更高特异性选择器；默认外观不受影响 | 轻微 |
| 5 | 选中角括号的动画时长与缓动和参考不同（差异在 ItemSlot 实现，ItemGrid 的选中流程会直接呈现） | `ItemSlot.tsx:278` `selected && "corner-brackets after:animate-bracket-in"`；`theme.css:411` `--animate-bracket-in: ef-bracket-in 200ms ease-out both` | `ItemSlot.vue:247-253`；`:251` 使用 `var(--ef-duration-base)`（300ms，`_tokens.scss:314`）和 `var(--ef-ease-standard)`（`ease`，`_tokens.scss:309`）；关键帧 `_tokens.scss:411` 与参考相同 | 选中时角括号用 300ms `ease` 展开，参考是 200ms `ease-out`；慢 100ms 且末端减速更弱，点击/回车选中的手感略钝。若 ItemSlot 报告已列同一项，本条只作 ItemGrid 选中流程的关联证据 | 轻微 |
| 6 | 参考 browser-check 依赖的 `.sr-only` 类在当前格子 DOM 中不存在 | `itemgrid.check.ts:18-22`、`:46-51` 用 `element.querySelector(".sr-only")?.textContent` 取格子名称；焦点移动断言全部靠这个名称 | `ItemSlot.vue:205` 的读屏 span 类名是 `ef-item-slot__spoken`；`:418` 只 `@include sr-only` 给样式，不添加 `.sr-only` 类；全局样式里也没有 `.sr-only` 类（只有 mixin） | 读屏文本本身仍然存在且正确；但把参考 `itemgrid.check.ts` 原样套到当前实现时，每个格子的 `name` 都是空串，Tab/方向键/选中断言会全部超时。属于检查钩子兼容性，不是用户可见缺陷 | 轻微 |
| 7 | 单元测试没有锁住参考的完整键盘生命周期 | `ItemGrid.test.tsx:119-139` 测 Tab 一次进入、再按离开、Shift+Tab 回到选中格；`:182-188` 测停靠格被移除后的回退；`itemgrid.check.ts:146-172` 测焦点环和 Enter 选中；`:174-190` 测 320px 下的重排 | `ItemGrid.test.ts:104-162` 只覆盖分组名、初始/选中停靠、方向键与 Home/Ctrl+End、禁用格跳过、静态格没有 `data-slot-control`；没有 Tab 键实际顺序、停靠格移除、Enter 切换、计算焦点环、窄屏重排 | 实现看起来具备这些行为（MutationObserver 重建停靠点、实时 `getBoundingClientRect` 算行列），但没有测试锁；以后改 tabindex 生命周期、禁用同步或网格断点时会静默回归 | 轻微 |
| 8 | 演示图标不是参考 story 的 32px 资源图标，而是渐变球 | `ItemSlot.stories.tsx:141-160` 用 `OreIcon` / `FuelIcon` / `CrateIcon`，`size={32}`；`:186-195` 的 4:5 变体用 40 | `ItemGrid.demo.vue:43,54` 插入 `<span class="gem">`；`:77-87` 宽高 66%、圆形渐变 | 演示里看不到参考的线性资源图标，无法用演示核对 32px 图标在 72px 格子里的内边距/占比；整体视觉密度也不同 | 轻微（仅演示） |

##### 已对齐、不计差距的项
- 网格默认值：`repeat(auto-fill, minmax(4.5rem, 1fr))`、`gap: 0.5rem`、`padding: 0.25rem`。参考 `ItemGrid.tsx:202`；当前 `ItemGrid.vue:210-216`。
- 漫游 tabindex：优先当前焦点格，其次已有 `tabindex="0"`，再次 `aria-pressed="true"` / `aria-current`，最后第一格；`MutationObserver` 只监听子节点与 `disabled` / `aria-disabled`；`focusin` 时把停靠点跟到聚焦格。参考 `ItemGrid.tsx:124-166`；当前 `ItemGrid.vue:124-168`。
- 方向键算法：左右同排不折行，上下到相邻行水平最近格，`Home` / `End` 到行首行尾，`Ctrl+Home` / `Ctrl+End` 到首尾格；行顶边 2px 容差；走到边缘仍然 `preventDefault` 防页面滚动。参考 `ItemGrid.tsx:29-108,168-192`；当前 `ItemGrid.vue:5-84,170-194`；测试 `ItemGrid.test.ts:20-55`。
- 键盘修饰键：`alt` / `meta` / `shift` 直接放行；`ctrl` 只配 `Home` / `End`。两边一致（参考 `ItemGrid.tsx:171-174`；当前 `ItemGrid.vue:173-176`）。
- ARIA：根是 `role="group"`，分组名由使用方 `aria-label` 提供；格子按钮用 `aria-pressed`，链接用 `aria-current`，静态格不带 `data-slot-control`。参考 `ItemGrid.tsx:195-205`、`ItemSlot.tsx:234-267`；当前 `ItemGrid.vue:197-207`、`ItemSlot.vue:144-153`。
- 禁用/不可用过滤：`[data-slot-control]:not(:disabled):not([aria-disabled="true"])`。参考 `ItemGrid.tsx:15-18`；当前 `ItemGrid.vue:108-111`。
- 焦点环：2px 实线 `--ef-focus`、外偏 2px；选中格再让到 6px，避开角括号。参考 `ItemSlot.tsx:127-135`、`lib/focus-ring.ts`；当前 `_mixins.scss:11-16`、`ItemSlot.vue:234-241`。
- 角括号几何：2px 线宽、12px 臂长、向外 4px、`--ef-ink`。参考 `utilities.css:128-148`；当前 `_mixins.scss:119-139`。
- `nextSlotIndex` 是公开导出（参考 `ItemGrid.tsx:40`；当前 `ItemGrid.vue:16`、`src/components/index.ts:158`）。

##### 需浏览器确认
- 320px 宽时列数减少后，`↓` 是否仍落在同一列。参考检查 `itemgrid.check.ts:174-190`；当前按实时 `getBoundingClientRect` 算位置（`ItemGrid.vue:184-188`），静态看应通过，但 jsdom 测试用的是模拟三列，没有真实重排。
- 演示站桌面宽度下 6 列与参考 5 列的换行差异；需要截图对照，尤其是“密封货箱”“校准核心”等行的位置变化。
- 选中角括号 300ms `ease` 与参考 200ms `ease-out` 的观感差异；建议录屏或逐帧对比，不要只凭代码判断。
- 选中格的 6px 焦点环与 4px 角括号是否互相遮挡，或在父容器 `overflow: clip` 下被裁切；亮色、暗色、反色各看一遍。
- 原生 `<ef-item-grid aria-label="物资"><ef-item-slot …>` 在 light DOM 下的 Tab 停靠和方向键是否与 Vue 入口一致。静态上 `web.ts:55` 明确 `shadowRoot: false`，`querySelectorAll` 能跨元素找到 `data-slot-control`，但仍需浏览器验证。
- 屏幕阅读器是否按预期读出分组名（“物资”）和每格完整名称（如“合金锭，数量 128，稀有度 2”）；静态 ARIA 与隐藏文本已对齐，未在真实读屏器验证。
- 用 `class` 覆盖列数/间距时，浏览器里单个消费方类是否确实无法压过 scoped 默认值；这是 #4 的运行时确认项。

##### 复核
- 已检查的变体/状态：ItemGrid 默认网格、选中格初始停靠、无选中时首格停靠、方向键四向、`Home` / `End`、`Ctrl+Home` / `Ctrl+End`、禁用格跳过、静态格不参与、`unavailable + disabled` 格、未获得格、链接/按钮格、选中 `aria-pressed` / `aria-current`、焦点环、角括号、`class`/`aria-label` 透传、原生自定义元素入口。
- 已对照：参考 `ItemGrid.tsx`、`ItemSlot.tsx`、两份测试、`ItemSlot.stories.tsx` 的 `Playground`/`States`/`Selectable`/`Grid`/`Portrait`、`DepotPage.stories.tsx` 的仓库矩阵、`itemgrid.check.ts`、`theme.css`、`utilities.css`、`lib/cn.ts`；当前 `ItemGrid.vue`、`ItemSlot.vue`、demo、test、`_tokens.scss`、`_mixins.scss`、`src/types/props.ts`、`src/components/index.ts`、`src/web.ts`、`docs/COMPONENTS.md`。
- 未覆盖：没有启动演示站或 Storybook，没有真实截图、录屏、屏幕阅读器和窄屏实机；没有跑参考 browser-check；没有验证异步增删格子、全部格子禁用、动态切换 selected、SSR/水合、多个 ItemGrid 嵌套；ItemGrid 的参考里没有拖拽或排序交互。


</details>

<a id="audit-display-itemslot"></a>

### display / ItemSlot

- 总体：**中等**
- 差距：0 严重 / 2 中等 / 6 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/ItemSlot.md`

<details>
<summary>展开 ItemSlot 的完整审计</summary>

#### ItemSlot

##### 结论

- 参考对应：`packages/ui/src/components/item-slot/ItemSlot.tsx`、同目录 `ItemGrid.tsx`（矩阵上下文）、`apps/docs/stories/ItemSlot.stories.tsx`、设计文档 `docs/design/components/card.md:285-362`、`docs/design/foundations/motion.md:121-131`；参考侧没有 `ItemSlot` 的 browser-check（清单 `checks` 为空，仓库里只有 `itemgrid.check.ts`）。
- 总体差距：中等
- 一句话：尺寸、图标、稀有度渐变、四角状态、键盘可达形态和 ARIA 基本逐项对齐；真正会改变行为的是 `as` 只换了标签却没把 `to` 等路由 props 传给链接组件，以及选中角括号用了 300ms/ease 而不是参考的 200ms/ease-out；其余是边界数据、高对比/打印清理和测试覆盖。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | `as` 路由链接只换标签，不把路由组件自己的 props（`to` 等）传给面层 | `ItemSlot.tsx:43` 的 `render?: LinkRender` 接收一个自带 props 的 React 元素；`LinkElement.tsx:6` 定义 `LinkRender = ReactElement<Record<string, unknown>>`，`:18-24` 用 `useRender` 把控件算出的属性合并到该元素，元素自己写的 `to` 保留；`ItemSlot.test.tsx:150-162` 直接用 `<RouterLink to="/items/alloy" />` 断言最终 `href="/app/items/alloy"` 和 `data-slot-control` | `ItemSlot.vue:58-59` 的注释明确说 `as` 是“路由库的链接组件”，但类型只接受 `as?: string \| Component`；面层只显式接收固定的一组属性（`href/target/rel/type/disabled/role/aria-*/data-slot-control`，`ItemSlot.vue:137-154`），没有 `v-bind="$attrs"` 或等价的 props 分流；组件是单根 `<div class="ef-item-slot">`（`ItemSlot.vue:131-136`），未声明的 `to` 会按 Vue 单根透传落到外层 div，而不是面层的 `RouterLink`。`ItemSlot.test.ts:46-66` 只测了原生 `href`，没有测 `as` | 按 `as` 注释所承诺的路由组件用法写 `<ItemSlot :as="RouterLink" to="/item/1">` 时，`RouterLink` 收不到必填的 `to`，只有外层 div 拿到它；链接无法按路由跳转，开发模式下还会出现缺失 prop 的警告。参考的 `render` 形态是可直接工作的 | 中等 |
| 2 | 选中角括号的动效时长与缓动不对 | `theme.css:411` `--animate-bracket-in: ef-bracket-in 200ms ease-out both`；`ItemSlot.tsx:278` 用 `after:animate-bracket-in`；`motion.md:131` 明确写“八段短线各自从角的顶点伸到满长，200ms；消失是直接消失” | `ItemSlot.vue:251` `animation: ef-bracket-in var(--ef-duration-base) var(--ef-ease-standard)`；令牌 `_tokens.scss:309` `--ef-ease-standard: ease`，`:313-314` `--ef-duration-fast: 200ms`、`--ef-duration-base: 300ms`，所以实际是 **300ms ease** | 每次选中物品格，四角括号都会比参考慢 100ms，而且中段加速、尾段不收；参考是更短、更直接落位的 ease-out。这是组件唯一的选中进场动效，观感差异稳定可见 | 中等 |
| 3 | 稀有度渐变与第 4 档斜纹没有做高对比/打印清理 | `ItemSlot.tsx:144` 的稀有度层和 `:155-156` 的斜纹层都合并了 `decor`；`lib/decor.ts:5-6` 的 `decor` 含 `forced-colors:hidden print:hidden`，连同 `pointer-events-none select-none` | `ItemSlot.vue:255-261`、`:293-306` 只写了 `pointer-events: none`，没有 `forced-colors:hidden` / `print:hidden` / `select-none` | `forced-colors: active` 下参考会把渐变、斜纹整个去掉，当前仍可能把彩色背景图压在图标和数量后面；打印时参考不输出这两层，当前会带上。背景图在强制色模式下的实际绘制需浏览器确认，但缺失的清理类是静态事实 | 轻微 |
| 4 | 禁用链接没有 `not-allowed` 光标 | `ItemSlot.tsx:133` 的 `disabled && "cursor-not-allowed"` 写在通用 `faceClass` 上，链接形态也会命中 | `ItemSlot.vue:243` 只写了 `&[disabled] { cursor: not-allowed; }`；禁用链接只有 `aria-disabled="true"`（`ItemSlot.vue:150`），没有 `disabled` 属性，选择器不命中 | 禁用按钮有禁用光标；禁用链接没有，鼠标移上去仍显示普通箭头，和参考的状态提示不一致，用户不容易看出它已被禁用 | 轻微 |
| 5 | 图标层强制 `pointer-events: none`，参考没有 | `ItemSlot.tsx:161-170` 的图标容器只有 `absolute inset-0 flex items-center justify-center p-3` 和 `aria-hidden`，没有 `pointer-events-none`；子元素可接收指针事件 | `ItemSlot.vue:308-316` 的 `.ef-item-slot__icon` 加了 `pointer-events: none` | 整格点击仍会冒泡到面层，但图标里的 `<img>` 不能再被原生拖拽，图标内的任何可交互子元素也完全收不到指针事件；参考允许这些子元素接收事件。若“整格只有一个可点击元素”是刻意收紧，这算设计取舍，但和参考行为不同 | 轻微 |
| 6 | `count` / `unavailable` 的 null、false 边界比参考宽 | `ItemSlot.tsx:103-106`：`hasCount = count !== undefined && count !== null && count !== false`；`isUnavailable = unavailable !== false && unavailable !== null` | `ItemSlot.vue:90-99`：`hasCount` 只排除 `undefined`（或看 `count` 插槽），`isUnavailable` 只排除 `false` | 可空数据绑定到 `:unavailable="null"` 时会错误压上遮罩并读作“不可用”；`count=null` 会留下一个空数量节点，`count=false` 会渲染出文字“false”。类型签名虽然不允许，但 Vue 运行时和 JSON 可空字段会走到这里 | 轻微 |
| 7 | 不可用遮罩的内容模型收窄，行高也不完全一致 | `ItemSlot.tsx:37` `unavailable?: boolean \| ReactNode`，`:105-106` 支持任意节点；`theme.css:317-318` 的 `text-xs` 带 `line-height: 1.25` | `ItemSlot.vue:53` 只接受 `boolean \| string`，没有 `unavailable` 插槽；`.ef-item-slot__unavailable`（`ItemSlot.vue:400-411`）没有设行高，继承 `_reset.scss:16` 的 1.5 | 参考可以在遮罩里放图标或自定义节点，当前只能放字符串；长文案在窄格里换行时，当前行距比参考松 20%，遮罩里的小黑底块会更高 | 轻微 |
| 8 | 测试没有锁住关键视觉/ARIA 结果，也没有覆盖路由链接形态 | 参考 `ItemSlot.test.tsx:35-56` 断言 `corner-brackets`、`after:animate-bracket-in`、选中焦点环 `outline-offset-[6px]`；`:76-82` 断言数量/NEW 对读屏隐藏；`:105-117` 断言 `unavailable` 为 true 时读“不可用”；`:133-140` 断言禁用按钮点不动；`:150-162` 断言 `render` 路由链接的 href 和 `data-slot-control` | 当前 `ItemSlot.test.ts:68-86` 只检查状态结构，没有断角括号类/动效、焦点环偏移；`:98-106` 只测 `unavailable="售罄"`，没有测 `unavailable` 布尔形态；没有禁用按钮测试；没有 `as` 路由组件测试；数量/NEW 的 `aria-hidden` 也没有断言 | 以后改坏角括号动效、禁用行为或 `as` 透传时测试不会失败；第 1 条的路由链接缺口正是当前测试覆盖不到的形态 | 轻微 |

##### 需浏览器确认

- `forced-colors: active` 下稀有度渐变和第 4 档斜纹是否真的仍被绘制，以及是否压住数量/图标的对比度；静态已确认当前缺 `decor` 的隐藏类，实际背景图处理需强制色模式截图。
- 按钮形态的 UA `border-radius`：参考通过 Tailwind preflight 把 `button` 的圆角归零，当前 `_reset.scss:63-72` 只重置字体/内边距/背景，没有圆角；本机 Chromium 计算值是 `0px`，但 Safari/Firefox 是否会出现 2px 圆角、进而和链接/静态格的直角不一致，需跨浏览器确认。
- 角括号 300ms/ease 与 200ms/ease-out 的实际观感差异（静态令牌已确认不同，这里只确认严重度是否需要上调）。
- 不可用文字在 72px 格子、长中文文案下换行时的行高和黑底块高度。
- 暗色主题第 3 档（金）渐变最浓处与右下数量的实际对比度；两边令牌一致，但参考文档 `card.md:335` 自己标注了 4.1:1 的边缘情况。
- 演示站的几何占位图标 `.gem` 是图标内容区的 60%（`ItemSlot.demo.vue:145-152`，72px 格里约 28.8px），参考故事给的是 `32px` / 竖版 `40px`（`ItemSlot.stories.tsx:26,43,70,188,191,194`）；比较截图时不要把“演示图标略小”误判成组件图标布局差异。

##### 复核

- 已检查的变体/状态：静态 `div`、按钮、链接、禁用链接、禁用按钮；默认/选中/锁定/未获得/新获得/已装备/售罄/不可用；`rarity` 1–4（含第 4 档斜纹和 4 个菱形）；`ratio` `1/1` 与 `4/5`；`count` 0/数字/字符串；`badge` 文本；`newLabel` 默认/自定义/插槽；`count`/`badge` 插槽；`label` 覆盖读屏句；`as` 自定义组件；亮色/暗色/反转令牌；`forced-colors` 与打印样式；悬停、焦点环、选中焦点偏移。
- 几何核对：图标容器 `0.75rem` 内边距、准星 `50%` 且上限 `2rem`、锁 `14px`、数量 `0.875rem/行高 1/等宽`、菱形 `0.25rem`、角括号 `2px` 线宽/`12px` 臂长/`4px` 外扩、`1px` 边框、`40%` 渐变高度、`55%` 稀有度混色、`30%` 斜纹透明度——均与参考一致。
- 图标核对：`src/icons/Crosshair.ts`、`src/icons/Lock.ts` 的 24 格路径与参考 `icons/Crosshair.tsx`、`icons/Lock.tsx` 完全相同；`create-icon.ts:34-44` 的 2px 描边、平头端点、尖角也与参考一致。
- ARIA 核对：按钮 `aria-pressed`、链接 `aria-current="true"`、禁用链接 `role="link"` + `aria-disabled="true"`、静态格无控件标记、`data-slot-control`、视觉数量/NEW/角标/图标/遮罩全部 `aria-hidden`、读屏句拼接顺序——均与参考一致；未发现 ARIA 缺口。
- 未覆盖：真实浏览器像素截图、真实读屏、Safari/Firefox 的按钮 UA 样式、RTL、打印预览、原生 Web Component 入口的插槽时序；`ItemGrid` 的方向键漫游属于 `ItemGrid` 条目，本次只在 `ItemSlot` 的 `data-slot-control` 契约上核对。
- 演示站注记（不计入组件差距）：当前 `ItemSlot.demo.vue` 有稀有度、状态、单选、4:5 四段，但没有参考 `Grid` 故事里的 `ItemGrid` 方向键矩阵、`Kbd` 提示和“过期试剂”禁用格；演示站的 `.gem` 占位图标是内容区 60%（72px 格里约 28.8px），与参考故事的 32px 不完全同尺寸。


</details>

<a id="audit-display-kbd"></a>

### display / Kbd

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 7 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/Kbd.md`

<details>
<summary>展开 Kbd 的完整审计</summary>

#### Kbd

##### 结论

- 参考对应：`packages/ui/src/components/kbd/Kbd.tsx`、`apps/docs/stories/Kbd.stories.tsx`、`Kbd.test.tsx`；参考侧没有 `browser-checks/kbd.check.ts`。当前实现为 `src/components/display/Kbd.vue`。
- 总体差距：轻微
- 一句话：键帽本体（`<kbd>` 语义、20/24px 两档、反转底色、字号/字重/内边距、`nowrap`、flex 居中）基本逐项对齐；剩余差异集中在行高、公开类型、演示覆盖和测试，不影响默认单行视觉。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 行高比参考松 | `Kbd.tsx:27` 使用 `leading-none`，即 `line-height: 1`；`theme.css:317-318` 的 `text-xs` 默认行高虽是 1.25，但被 `leading-none` 覆盖。 | `Kbd.vue:35` 写死 `line-height: 1.25`，sm/md 两档共用。 | 键帽高度固定且 flex 居中，单行文字的半行距会被抵消；静态换算下 sm 的基线位置与参考相同，默认视觉几乎无差。只有多行 slot（显式 `<br>`）或替换字体度量不同时，当前会明显更松。 | 轻微 |
| 2 | 没有导出 `KbdSize`，公开 Props 类型也不含原生 `<kbd>` 属性 | `Kbd.tsx:4` `export type KbdSize = "sm" \| "md"`；`kbd/index.ts:1` 再导出；`Kbd.tsx:6` 的 `KbdProps` 继承 `ComponentProps<"kbd">`，因此 `title`、`aria-*`、`data-*`、`class` 都在类型面上。项目手册 `docs/GUIDE.md:29` 也要求公开类型写在文件顶部并 `export type`。 | `Kbd.vue:13` 把 `"sm" \| "md"` 内联在 `defineProps` 里，没有导出 `KbdSize`；`src/types/props.ts:125` 只有 `KbdProps = InstanceType<typeof Kbd>["$props"]`。Vue 模板仍可通过 fallthrough 把 `title`/`aria-*` 落到根 `<kbd>`（`docs/GUIDE.md:31`），但 TSX 或严格类型消费方拿不到这些原生属性的补全。 | 使用方无法 `import type { KbdSize }`；在 TSX/手写渲染函数里给键帽加 `title`、`aria-label` 时类型不完整。默认模板用法和运行时行为不受影响。 | 轻微 |
| 3 | 演示没有覆盖参考的全部尺寸与嵌入场景 | `Kbd.stories.tsx:18-36` 并排展示 sm/md 下的 `F`、`Esc`、`Ctrl`、`Space`；`:50-65` 展示 `Button` 旁的 md 键帽，以及 `ListRow` 的 `M`/`B`/`Esc` 行尾用法。 | `Kbd.demo.vue:10-17` 只有 `Ctrl+K` 和 md 的 `Enter`、`Shift+Tab`，没有单独的单字母/宽键对照，也没有 Button/ListRow 场景。 | 演示站无法暴露“单字母是正方形、宽键按内容加宽”的规则；`min-width`、`size` 或内边距改动时，视觉回归不容易被发现。组件本身无差异。 | 轻微 |
| 4 | 组合键演示的加号没有对读屏隐藏 | `Kbd.stories.tsx:43` 的加号是 `<span aria-hidden="true">+</span>`，只让两个 `<kbd>` 被读出。 | `Kbd.demo.vue:11` 是裸 `<span>+</span>`，没有 `aria-hidden`。 | 读屏会多读一个装饰性“加号/plus”；信息仍可理解，但与参考的无障碍处理不一致。 | 轻微 |
| 5 | 组合键演示的周边排版与参考不一致 | `Kbd.stories.tsx:41` 用 `gap-1.5 text-sm text-ink-secondary`，`:45` 在说明文字前加 `ml-1.5`；即 6px 间距、14px 次级字色。 | `Kbd.demo.vue:23` 的 `.row` 用 `gap: 0.5rem`（8px），`Kbd.demo.vue:12` 的说明文字仍是默认 `ink` 色。 | 演示页的间距和字色比参考更松、更抢眼；只影响文档观感，不影响组件默认输出。 | 轻微 |
| 6 | 调用方 class 难以覆盖尺寸/排版 | `Kbd.tsx:25-30` 通过 `cn` 合并类名；`lib/cn.ts:35-37` 使用 `tailwind-merge`，调用方传入的 `h-6`、`text-lg`、`bg-*` 等会移除同名冲突的内建类。 | `Kbd.vue:24` 是 scoped SCSS，`:39-40` 的尺寸规则编译后为 `.ef-kbd--sm[data-v-…]`/`.ef-kbd--md[data-v-…]`，特异性 0,2,0；普通工具类如 `.h-6`、`.text-lg` 是 0,1,0，压不过组件规则。 | 按参考习惯用普通 utility class 改键帽高度/字号不会生效，只能改用内联 `style` 或更高特异性选择器。默认视觉不受影响，属于使用方定制能力的差距。 | 轻微 |
| 7 | 测试没有锁住默认尺寸与原生属性透传 | `Kbd.test.tsx:11-17` 分别断言默认 sm 的 `h-5`/`min-w-5` 和 md 的 `h-6`/`min-w-6`；`:19-28` 断言调用方 `className` 和 `title` 落到 `<kbd>` 上。 | `Kbd.test.ts:5-13` 只断言渲染为 `KBD`、带 `ef-kbd--md` 类，没有断言 sm 默认值，也没有断言 `title`/`aria-*`/`class` 的透传。 | 组件本身对齐，但后续改动默认尺寸、最小宽度或 fallthrough 时测试不会失败，回归风险较高。 | 轻微 |

###### 已对齐、不计差距的项

- 语义元素：参考 `Kbd.tsx:23` 与当前 `Kbd.vue:21` 都渲染原生 `<kbd>`，没有额外 `role`；参考和当前都没有图标、角标或装饰元素。
- 尺寸：参考 `Kbd.tsx:11-14` 的 `h-5 min-w-5 px-1 text-xs`、`h-6 min-w-6 px-1.5 text-sm`；当前 `Kbd.vue:39-40` 的 `height/min-width: 1.25rem`、`padding-inline: 0.25rem`、`font-size: var(--ef-text-xs)` 与 md 的 `1.5rem`/`0.375rem`/`--ef-text-sm` 数值一致。
- 排版：`inline-flex`、`shrink-0`、`items-center`、`justify-center`、`whitespace-nowrap` 在两边一一对应；当前 `font-weight: 500` 对应参考 `font-medium`。
- 字体：参考 `font-tech` 的 `theme.css:306-307` 是 Space Grotesk + `tnum`；当前 `Kbd.vue:32-34` 用 `--ef-font-tech` 并显式 `font-feature-settings: "tnum" 1`，等价。
- 颜色：参考 `bg-surface-inverse`/`text-ink-inverse`（`theme.css:32,39`，暗色 `:115,121`）；当前 `Kbd.vue:30-31` 用 `--ef-surface-inverse`/`--ef-ink-inverse`，`_tokens.scss:29,36,113,119` 的亮/暗值与参考相同（亮色 `#191919`/`#ffffff`，暗色 `#fafafa`/`#191919`）。
- 形状：参考和当前都没有圆角、边框或阴影，符合“白色小方块键帽”的设计文档 `docs/design/elements/hud-overlays.md:145-163`。
- 动效/切换/交互：参考 `Kbd.tsx` 没有 transition、animation、hover/active/focus/disabled 状态、键盘事件或点击行为；当前 `Kbd.vue` 同样没有，因此这些项目不存在差距。
- 无障碍：`<kbd>` 本身可被读屏识别；参考故事只把装饰加号设为 `aria-hidden`，当前组件根元素没有多余的 ARIA 属性，这一点与参考一致。

##### 需浏览器确认

- 单字母键帽在 20px/24px 两档下是否严格呈正方形：静态数值是 `min-width` 等于高度、padding 含在 border-box 内；实际还取决于 Space Grotesk 或中文回退字体的字形宽度，需截图或量取。
- `Ctrl`、`Esc`、`Space` 等宽键在 sm/md 下的实际宽度与左右留白；`min-width` 与 `padding-inline` 的组合在真实字体下是否符合参考故事的疏密。
- `line-height: 1.25` 与参考 `line-height: 1` 在真实浏览器里的基线/垂直居中差异；静态计算认为单行无差，建议用像素截图确认。
- 亮色、暗色和反转主题块内的键帽对比度；当前令牌值与参考相同，但实际背景可能受父级 `data-theme`/反转类影响。
- 中文、emoji、显式多行或超长文本作为 slot 时，`white-space: nowrap` 是否溢出；参考同样不换行，但参考行高更紧。
- 原生自定义元素 `<ef-kbd size="md">` 的实际尺寸、插槽时序以及 `title`/`aria-*` 的透传；静态上 `size` 是已声明 prop，其余属性走 Vue fallthrough，仍建议在浏览器里实测。
- 演示站窄屏（900px 以下）下，`Kbd` 与说明文字、ListRow、Button 的组合是否挤压或换行；本次只做了静态审阅。

##### 复核

- 已检查的变体/状态：默认 sm、md；单字母和宽键；组合键；与 Button/ListRow 并排；亮色/暗色/反转令牌；调用方 `class`/`style`/`title`/`aria-*` 透传；Web Component 的 `size` 属性；空 slot 与多行 slot 的样式路径。
- 无差距项：`<kbd>` 语义、两档高度/最小宽度/内边距、字体族/字重/`tnum`、反转底色与文字色、`nowrap`、flex 居中、无圆角/边框/阴影、无图标/动效/切换/交互状态。
- 未覆盖：Storybook 的 `size` 交互控件（Vue 演示站没有等价控件）；真实浏览器像素截图和录屏；屏幕阅读器实际朗读；RTL、打印样式、`forced-colors`；原生自定义元素的真实挂载与属性同步；参考侧没有 `Kbd` 的 browser-check，无法做自动像素对照。


</details>

<a id="audit-display-list"></a>

### display / List

- 总体：**轻微**
- 差距：1 严重 / 0 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/List.md`

<details>
<summary>展开 List 的完整审计</summary>

#### List

参考根：`C:/Users/Kernyr/AppData/Local/Temp/opencode/reference-endfield`
当前根：`C:/Users/Kernyr/Projects/endfield-ui`

##### 结论

- 参考对应：`packages/ui/src/components/list/List.tsx` 的 `List` 容器（`ListRow` 由独立条目审计）；故事 `apps/docs/stories/List.stories.tsx`；设计说明 `docs/design/components/card.md` 的“列表行”（364–400 行）；参考没有 `list.check.ts`，但通用检查 `narrow.check.ts:58` 和 `docs.check.ts:49` 覆盖了 `控件-list-列表行--band` / `--docs`。
- 总体差距：轻微（Vue 入口）；原生 Web Components 入口另有一处严重回归。
- 一句话：`plain` / `band` 的画布、12px 内边距、6px 行缝、1px 分隔线、颜色令牌、`data-variant`、`<ul>` 语义和运行时属性透传都与参考一致；Vue 侧只剩分隔线选择器边界和 `ListProps` 类型面两个小差异，原生入口则因为每个 `ListRow` 被包在 `<ef-list-row>` 宿主里，默认 `plain` 的所有分隔线都会消失，`<ul>` 的直接子元素也不再是 `<li>`。

##### 分类速览

| 类别 | 本组件结论 |
|---|---|
| 图标 | `List` 容器本身没有图标；行首的日期块/图标由 `ListRow` 的 `start` 提供，属于 `ListRow` 条目。 |
| 排版 | 容器只设 `color: var(--ef-ink)`，对应参考的 `text-ink`；没有字号、行高、字重覆盖，子行继承，二者一致。 |
| 尺寸 | `band` 画布 `p-3` = 12px、`gap-1.5` = 6px；`plain` 不加内边距；参考 `band-style.ts:9,12` 与当前 `List.vue:61-67` 数值一致。 |
| 动效 | 容器没有 transition / animation / keyframes；参考 `List.tsx:28-45` 也没有。行内颜色过渡、焦点环归 `ListRow`。 |
| 切换 | `variant` 是纯响应式上下文：当前 `provide(computed)`（`List.vue:36-39`），参考 Context Provider（`List.tsx:24-31`）；切换时 `ul` 的 class / `data-variant` 与子行状态都更新。 |
| 交互 | `<ul>` 自身没有点击、键盘或焦点行为；整行可点由 `ListRow` 渲染成按钮/链接，不在本条目。 |
| ARIA | 两边都用原生 `<ul>` / `<li>`，容器不写额外 role；`aria-label` 运行时可通过 Vue attr fallthrough 落到 `<ul>`（`List.demo.vue:42,101` 已用）。类型面缺原生属性，见差距 #3。 |

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 原生 Web Components 入口下，默认 `plain` 列表的所有行间分隔线消失，`<ul>` 的直接子元素变成自定义元素宿主 | 参考的 `ul` 直接子元素就是 `ListRow` 渲染的 `<li>`（`List.tsx:32-41`），`divide-y divide-line`（`List.tsx:39`）作用在它们之间；故事 `List.stories.tsx:28-38` 的默认列表靠这条线分格 | `src/web.ts:54-56` 用 `defineCustomElement(component, { shadowRoot: false })` 注册；按当前 Vue 版本的 light-DOM 行为，`<ef-list-row>` 宿主是 `<ul>` 的直接子元素，`<li class="ef-list-row">` 在宿主内部（`ListRow.vue:92`）。而分隔线选择器是 `.ef-list--plain > :deep(li + li)`（`List.vue:56`），只匹配 `<ul>` 的 `li` 兄弟，永远匹配不到宿主内部的 `li` | Vue 入口正常；原生入口中每行之间没有 1px 分隔线，列表变成无分格的连续行。`<ul>` 的内容模型也不再是 `li` 直接子项，读屏是否仍把每行识别成 `listitem` 需实测确认 | 严重（仅原生入口） |
| 2 | Vue 入口的 `plain` 分隔线只覆盖 `li` 兄弟，且画在后一行的 `border-top`；参考覆盖所有直接子元素、画在前一行的 `border-bottom` | `List.tsx:39` 的 `divide-y` 在 Tailwind 4.3.3 下生成 `:where(& > :not(:last-child))` 的 `border-bottom`，所有直接子元素中除最后一个外都有线；选择器在 `:where` 里，特异性为 0 | `List.vue:56-58` 只写 `> :deep(li + li) { border-top: 1px solid var(--ef-line) }`，非 `li` 直接子元素不画线；选择器编译后是 `.ef-list--plain[data-v-…] > li + li`，特异性约 0,2,2 | 常规 `ListRow` 列表视觉一致；第一个 `li` 被 `hidden` / `display:none` 时，第二个可见行会在列表顶部多出一条线（参考把线画在隐藏的第一行下边，不会带出来）；混用原生非 `li` 子元素时参考有线、当前没有；行级 `border-*` 工具类也更难覆盖当前分隔线 | 轻微 |
| 3 | `ListProps` 没有包含原生 `<ul>` 属性 | `List.tsx:16-22` 定义 `ListProps = ComponentProps<"ul"> & { variant?: ListVariant }`，包含 `aria-label`、`role`、`id`、`class`、`style`、`data-*`、事件等全部 `<ul>` 属性 | `List.vue:25-34` 只声明 `variant`；`types/props.ts:126` 的 `ListProps` 来自 `InstanceType<typeof List>["$props"]`，生成的 `dist/components/display/List.d.ts:7-20` 也只有 `variant`。运行时单根节点仍会自动透传 `aria-label` / `class`/`data-*`（`List.demo.vue:42,101`） | 默认视觉和运行时无障碍不变；TypeScript 包装组件、类型化 API 文档或直接使用 `ListProps` 的消费方，无法类型安全地给列表加 `aria-label`、`id`、`role`、`class` 等原生属性，需要手写交叉类型或断言 | 轻微 |
| 4 | 容器视觉与原生入口没有测试/浏览器检查锁住 | 参考 `List.test.tsx:20-36` 断言 `band` 列表有 `bg-surface-sunken`、`gap-1.5`、没有 `divide-y`，每行有 `data-theme` 和 `bg-surface` / `border-line`；`:64-75` 断言默认列表有 `divide-y`；通用 `narrow.check.ts:58` 在 320px 宽度检查 `控件-list-列表行--band` 不横向溢出，`docs.check.ts:49` 检查整页无弹窗/报错 | `List.test.ts:65-78` 只断言 `data-variant`、行 `data-theme`、`data-selected`；`:17-28` 的默认列表只断言 `data-variant="plain"`，没有断言 12px / 6px / 背景 / 分隔线，也没有原生入口用例；当前项目没有对应的 List browser-check | 当前实现本身与参考对齐，但后续改 `.ef-list--band` 的 padding/gap/背景或分隔线选择器时测试不会失败；原生入口的分隔线回归同样没有保护 | 轻微（验证缺口） |

##### 已对齐、无需改动的点

- 根结构与 API：两边都是 `<ul>` + 默认插槽，`variant` 默认 `plain`，`data-variant` 同步输出（`List.vue:43-45` ↔ `List.tsx:32-41`）。
- `band` 画布：`display:flex`、`flex-direction:column`、`gap:0.375rem`、`padding:0.75rem`、`background:var(--ef-surface-sunken)`（`List.vue:61-67` ↔ `List.tsx:37-39`、`band-style.ts:9,12`）。
- `plain` 常规分隔线：1px `--ef-line`，位置在行与行之间；正常 `ListRow` 列表与参考视觉等价（`List.vue:56-58` ↔ `List.tsx:39`）。
- 颜色：亮色 `--ef-surface-sunken #f2f2f2`、`--ef-line #d9d9d9`、`--ef-ink #191919`；暗色 `#000000`、`#383838`、`#fafafa`。参考 `theme.css:30,35,42,111,117,123` 与当前 `_tokens.scss:27,32,39,111,115,121` 一致。
- 状态切换：从 `plain` 切到 `band` 时，当前 `provide` 的 computed ref 更新，`ListRow` 的 `band` / `data-theme` 跟着重算（`List.vue:36-39`、`ListRow.vue:59-60`）；参考 Context 同样重渲染。`List.test.ts:65-78` 已覆盖基本切换结果。
- 运行时属性透传：当前组件单根节点，无 `inheritAttrs:false`，`class`、`aria-label`、`data-*` 等会自动落到 `<ul>`；参考通过 `{...props}` 和 `className` 合并（`List.tsx:32-41`），运行时等价。
- 故事/演示覆盖：参考 8 个故事（Static、Selection、Links、Compact、Narrow、Completed、Band、BandStates）在 `List.demo.vue:29-139` 都有对应段落；`max-w-md` 28rem 与当前 `.narrow` 28rem、`w-52` 13rem 与 `.narrow-box` 13rem 一致。
- 容器级图标、字号、行高、字重、动画、键盘、焦点、点击、切换动画：参考与当前都没有；这些维度由 `ListRow` 负责，本条目不重复判定。

##### 需浏览器确认

- 原生入口：确认 `<ef-list>` 的 `<ul>` 直接子元素确实是 `<ef-list-row>` 宿主、默认 `plain` 列表没有分隔线；同时用读屏确认 `<ul>` 的 listitem 数量与角色是否仍正确。静态 DOM 结构已能解释分隔线丢失，但实际浏览器树需实测。
- 原生 `band`：画布的 flex / gap 作用在宿主上，行内 band 样式是否通过 VueElement 的父级 context 继承仍需实测；重点看选中行是否整行反转、行间 6px 缝隙是否稳定。
- Vue 入口隐藏首行：第一个 `li` 加 `hidden` 时，第二行顶部是否多出一条 1px 线；静态 CSS 推导为会多线，需截图或读 computed style 确认。
- 320px 窄屏的 `band` 画布：参考 `narrow.check.ts:58` 有自动检查；当前没有，需确认 12px 画布内边距 + 16px 行内边距 + 行尾数值不会横向溢出，文字截断符合预期。
- 亮色 / 暗色 / `data-theme="inverse"` 三种主题下的画布、行带边框和选中行反转的实际像素；令牌值已静态对齐，但未截图。
- `background` 在 `band` 上是 shorthand，参考只设 `background-color`；若要给画布叠加背景图/纹理，当前 shorthand 会先重置 `background-image`，需确认是否影响定制场景。

##### 复核

- 已检查的变体/状态：`plain` 默认列表、`band` 行带、静态行、可选中的行、链接/禁用、紧凑行高、完成态、窄容器截断、动态切换 `plain` ↔ `band`、亮/暗/反色令牌、`aria-label` / `class` 透传、原生 Web Components 注册路径。
- 已检查的参考文件：`packages/ui/src/components/list/List.tsx`、`band-style.ts`、`index.ts`、`List.test.tsx`；`apps/docs/stories/List.stories.tsx`；`apps/docs/browser-checks/narrow.check.ts:46-141`、`docs.check.ts:1-71`；`docs/design/components/card.md:364-400`；`packages/ui/src/styles/theme.css`。
- 已检查的当前文件：`src/components/display/List.vue`、`ListRow.vue`（仅用于确认容器与行的交界）、`List.demo.vue`、`List.test.ts`、`src/web.ts`、`src/types/props.ts`、`src/styles/_tokens.scss`、`dist/components/display/List.d.ts`、`dist/styles.css`。
- 未覆盖：未启动开发服务/构建，未做浏览器截图、像素测量、读屏或原生自定义元素实机；`ListRow` 的 selected / hover / focus / completed / 链接与按钮行为由独立的 `ListRow.md` 负责；参考没有专门的 `list.check.ts`，只有通用 docs/narrow 检查。


</details>

<a id="audit-display-listrow"></a>

### display / ListRow

- 总体：**中等**
- 差距：0 严重 / 2 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/ListRow.md`

<details>
<summary>展开 ListRow 的完整审计</summary>

#### ListRow

##### 结论
- 参考对应：`packages/ui/src/components/list/List.tsx` 的 `ListRow`（90–231 行），行带样式在 `list/band-style.ts`（9–18 行）；用法见 `apps/docs/stories/List.stories.tsx`（28–182 行）。清单未列独立 check，但行带的实际断言出现在 `apps/docs/browser-checks/datarow.check.ts`（147–178 行），窄屏清单也包含该故事（`narrow.check.ts:58`）。
- 总体差距：中等
- 一句话：结构、尺寸、间距、颜色、截断、选中/禁用/完成/行带状态基本对齐；主要偏差是所有按钮行无条件输出 `aria-pressed`、完成态描边词没有复用 `GhostText` 的排版与装饰规则、行高覆盖字阶、过渡只动背景色，以及 `as` 路由链接不转发 `to`。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 未声明 `selected` 的普通按钮行也被读成“切换按钮”：所有按钮行都输出 `aria-pressed` | `List.tsx:94` 的 `selected` 没有默认值，未传时为 `undefined`；`List.tsx:205-209` 只在按钮分支写 `aria-pressed={selected}`，React 对 `undefined` 不输出属性；`List.test.tsx:117-129` 明确断言无 `selected` 的按钮没有 `aria-pressed`，`:131-149` 只有显式传 `selected={false}` 才得到 `"false"` | `ListRow.vue:50-55` 把 `selected` 默认成 `false`；`:118` 写成 `:aria-pressed="tag === 'button' ? selected : undefined"`，所以每个 `button` 行都会得到 `"false"` 或 `"true"`；当前 `List.test.ts:30-39` 只测了 `selected: true` 的情况 | 读屏会把“锁定”“移动到…”“销毁”这类动作行念成“切换按钮，未按下”，用户会误以为点击后还会保持按下状态；行带的选中仍能通过 `aria-pressed=true` 找到，但语义范围被放大了 | 中等 |
| 2 | 完成态 `DONE` 词是自写 CSS，没有沿用 `GhostText` 的排版约定：缺 `letter-spacing` 与 `wdth 125` | `List.tsx:154-164` 用 `GhostText variant="outline"`，并由 `completedWordSize` 给 `text-lg` / `text-xl`；`GhostText.tsx:39-45` 的基础类含 `font-display text-ghost ...`；`theme.css:303-304` 给 display 字体声明 `font-variation-settings: "wdth" 125`，`theme.css:337-339` 给 `text-ghost` 声明 `letter-spacing: -0.04em`；当前项目的 `GhostText.vue:51-53` 也显式写了这两条 | `ListRow.vue:266-280` 直接写 `font-family: var(--ef-font-display)`、`font-weight: 800`、`line-height: 1`、`-webkit-text-stroke`，没有 `letter-spacing`，也没有 `font-variation-settings`；字号 `text-lg` / `text-xl` 与参考一致（`ListRow.vue:279-280` 对 `theme.css:323、325`） | 描边词的字距和字宽与 `GhostText` 不一致。默认 Google Fonts 的 Archivo face 本身是 expanded（`fonts.css:11`），肉眼可能接近；但项目自托管可变 Archivo 或其他回退字体时，当前词会明显更窄，`DONE` 与行尾数值的距离也会变 | 轻微 |
| 3 | 描边词缺少装饰层保护：可被选中、不会被打印/强制色隐藏 | `GhostText.tsx:39-45` 无条件加 `decor`；`lib/decor.ts:5-6` 是 `pointer-events-none select-none forced-colors:hidden print:hidden`；`utilities.css:168-172` 才是描边画法 | `ListRow.vue:266-284` 只加了 `aria-hidden`，没有 `pointer-events`、`user-select`、`forced-colors`、`print` 的隐藏；项目内已有的 `GhostText.vue:87-90` 已实现强制色/打印隐藏，但 ListRow 没有复用它；`ListRow.vue:301-305` 的强制色规则只给选中行补 2px 边框，没有处理描边词 | 用户可以拖选这个纯装饰词；打印或高对比模式下可能留下透明填充、只有描边的残影，而参考会把这层装饰整个去掉。当前强制色下选中行还多出 2px 边框，和参考的无边框表现不同 | 轻微 |
| 4 | 整行 `line-height: 1.4` 覆盖了字阶：标题偏紧、说明偏松 | `List.tsx:139` 标题没有行高类，继承 Tailwind preflight 的 `1.5`；`List.tsx:143-152` 说明用 `text-xs`，`theme.css:317-318` 定义其行高 `1.25`；行尾 `text-sm` 为 `1.4`（`theme.css:319-320`） | `ListRow.vue:166-169` 在 `li` 上统一写 `line-height: 1.4`；标题 `:245-252` 与说明 `:254-263` 都没有再声明行高，说明因此是 12px × 1.4 = 16.8px；行尾 `:286-297` 也继承 1.4，碰巧与参考的 `text-sm` 一致 | 标题单行盒高 22.4px（参考 24px），说明单行盒高 16.8px（参考 15px）；两者同时出现时总高约 59.2px vs 59.0px，行高几乎抵消，但标题与说明的基线间距、文字盒上下留白不一致，和同库其它组件的字阶节奏也对不上。单行行高仍由 40/48px 的 `min-height` 兜住，不改变行高 | 轻微 |
| 5 | 过渡只写了 `background-color`，完成态的文字颜色变化是硬切 | `List.tsx:123-131` 在可交互行上用 `transition-colors duration-(--duration-fast) ease-standard`，覆盖 `color` / `background-color` / `border-color` 等；`theme.css:361、366` 为 `ease` / `200ms` | `ListRow.vue:203-205` 只写 `transition: background-color var(--ef-duration-fast) var(--ef-ease-standard)`；`:188` 的完成态颜色落在控件自身，标题继承该颜色 | 悬停和选中背景仍有 200ms 过渡；但可交互行切换为完成态时，标题颜色从墨色直接跳到次级灰，参考会淡入 200ms。行尾和说明有各自的显式颜色，本来也不在控件过渡里，两边一样是硬切 | 轻微 |
| 6 | `as` 不能直接承接路由库链接组件：只传 `href`，`to` 等属性落在外层 `<li>` 上 | `List.tsx:68-69` 的 `render` 接 React 元素；`List.tsx:184-199` 经 `LinkElement` 把类名、`href`、`target`、`rel`、`role`、`aria-*`、`onClick` 合并到该元素；`LinkElement.tsx:18-24` 明确“其余属性以那个元素自己写的为准”；`List.test.tsx:219-232` 用 `RouterLink to="/records/7"` 验证真实链接 | `ListRow.vue:43` 注释承诺“路由库的链接组件”，`:67-72` 用 `as` 计算标签；但 `:99-119` 只给内部控件绑定 `class`、`href`、`target`、`rel`、`type`、`disabled`、`role`、`aria-*`、`@click`，没有把 `to` 传进去；组件单根是 `<li>`（`:92`），Vue 会把未声明的 `to` 自动透传到 `li`，不会到 `as` 组件 | 直接写 `<ListRow as="RouterLink" to="/x">` 时 `RouterLink` 收不到 `to`，行不会导航；调用方必须先包一层只认 `href` 的适配组件。`aria-current`、选中样式仍会落在内部组件上，但导航目标缺失 | 中等 |

##### 需浏览器确认
- 描边词的最终宽度：分别在 Archivo 正常加载、字体未加载回退、自托管非 expanded 可变字体三种情况下，量 `DONE` 在 `text-lg` / `text-xl` 的包围盒；静态只能确认当前缺 `letter-spacing` / `wdth 125` 声明，无法确认默认字体文件把差异掩盖了多少。
- 24rem 容器断点前后词的显示/隐藏：参考 `@sm:block` 与当前 `@container (min-width: 24rem)` 理论一致（`List.tsx:159` 对 `ListRow.vue:282-284`），但需在 23.9rem / 24.1rem 宽度截图确认没有一帧跳动。
- 行高差异的肉眼可见度：按 16px 标题、12px 说明计算，两边总高只差约 0.2px；需在 100% / 125% / 150% 缩放下量标题与说明的基线和行盒，确认是否值得修。
- 强制色模式：当前描边词是否仍以 `-webkit-text-stroke` 残影出现，选中行的 2px Highlight 边框是否造成 2px 的内容位移；参考会在 `forced-colors` 下隐藏整个描边词。
- 打印预览：参考 `print:hidden` 会去掉 `DONE` 词，当前会打印；需确认纸张上是否出现空心字。
- 完成态颜色过渡：在可交互行上点选/取消完成，录 200ms 慢放，确认参考的标题颜色渐隐与当前硬切的差别。
- `as` + 真实 `vue-router`：当前项目未依赖 `vue-router`；需在空项目里挂一个 `RouterLink`，确认 `to` 确实落在 `li`、内部链接没有 `href`。这属于集成行为，不是静态样式能完全证明的。
- 行带亮度与点击换行：参考 `datarow.check.ts:147-178` 断言选中行按钮亮度 >240、未选中 <60，并断言点击第四行后只有它 `aria-pressed=true`；当前令牌值与参考一致，但仍需截图/量值确认在当前 demo 的 `data-theme` 作用域下同样成立。

##### 复核
- 已检查的变体/状态：
  - `List.stories.tsx` 的 8 个故事：静态行、可选中的行、链接与禁用、紧凑行高、窄容器截断、完成态、深色行带选中反转、深色行带链接/禁用/完成/紧凑；当前 `List.demo.vue` 的 8 个 section 一一对应。
  - 两种尺寸 `sm` / `md`：`min-h-10` / `min-h-12`、`py-2` / `py-2.5` 与当前 `2.5rem` / `3rem`、`0.5rem` / `0.625rem` 一致（`List.tsx:75-78` 对 `ListRow.vue:185-186`）。
  - 三种行形态：静态 `div`、链接 `a`、按钮 `button`（`List.tsx:183-216` 对 `ListRow.vue:67-72、99-160`）；禁用链接去掉 `href`、保留 `role="link"` 与 `aria-disabled` 的行为一致（`List.tsx:188-195` 对 `ListRow.vue:110-116`）。
  - 选中：普通列表的 `surface-muted` 底 + 4px 黄色左缘条 + 标题 700；行带里整行 `data-theme="light"` / `"dark"` 反转（`List.tsx:120-122、218-229` 对 `ListRow.vue:190-201、95、251`）。
  - 完成：整行 `text-ink-secondary`、标题后 `sr-only` 的“（已完成）”、行尾前的 `aria-hidden` 描边词、`completedWord=null` 去掉描边词（`List.tsx:117-118、139-165` 对 `ListRow.vue:128、140-147、188、266-284`）。
  - 禁用：`cursor-not-allowed`、`text-ink-disabled`、按钮原生 `disabled`、链接 `aria-disabled`（`List.tsx:132、205-207` 对 `ListRow.vue:213-216、114-116`）。
  - 窄容器截断：标题与说明都是单行 ellipsis，`min-width: 0` + `flex: 1`（`List.tsx:138-152` 对 `ListRow.vue:240-263`）。
  - 行尾：`font-tech`、`text-sm`、等宽数字、选中/禁用变色（`List.tsx:166-179` 对 `ListRow.vue:286-297`）。
  - 行带容器：`surface-sunken` 画布、12px 内边距、6px 缝、每行 1px `line` 边框（`band-style.ts:9-18` 对 `List.vue:60-67`、`ListRow.vue:218-231`）。
  - 颜色令牌：亮/暗两套 `surface`、`surface-sunken`、`surface-muted`、`surface-raised`、`ink-secondary`、`ink-disabled`、`line` 与参考 `theme.css` 数值一致；`action` 黄色、`focus` 颜色也一致。
  - 动效令牌：`--ef-duration-fast: 200ms`、`--ef-ease-standard: ease` 与参考 `theme.css:361、366` 一致；焦点环 2px / 内偏移 2px 与 `focusRingInset` 一致（`ListRow.vue:203-206` 对 `focus-ring.ts:6-7`）。
  - 测试覆盖：当前 `List.test.ts` 有 6 个用例，参考 `List.test.tsx` 有 12 个；当前缺少“无 `selected` 的按钮不应有 `aria-pressed`”“自定义 `completedWord`”“禁用链接点击不触发”“`as`/`render` 路由链接”四类断言，其中第一类会直接暴露差距 1。
- 非差距说明：
  - `start` / `end` / `description`：参考是 `ReactNode`，当前是 `string | number` + `#start` / `#end` / `#description` 插槽，Vue 侧用插槽表达富节点；故事里的 `Tag`、`Kbd`、`Spinner` 等用法等价。
  - `completedWord`：参考是 `ReactNode`，当前是 `string | null`；参考故事和测试只用了字符串与 `null`，默认效果等价，富内容需要另加插槽，未计入差距。
  - 属性透传：当前单根 `<li>`，`class` / `style` / `data-*` / `aria-*` 会落到 `li`，与参考 `List.tsx:223` 的 `{...props}` 等价；只有 `to` 这类要传给内部链接组件的属性例外（差距 6）。
  - 图标、圆角、关键帧：参考和当前都没有图标约定、没有圆角、没有进出场关键帧；`start` 只是通用插槽容器，`gap-3` / `px-4` 完全一致，因此不单列。
  - 独立的 `ListRow.demo.vue` / `ListRow.test.ts`：当前没有，但父级 `List.demo.vue` 覆盖全部 8 个故事，`List.test.ts` 覆盖主要行为；参考同样只在 `List` 故事和测试里使用 `ListRow`，不构成视觉差距，只会触发 `scripts/audit.mjs` 的非阻断提示。
- 未覆盖：未启动开发服务、未做浏览器截图或像素测量；未在真实 `vue-router` / 自托管字体 / 强制色 / 打印环境下运行；未验证原生 `<ef-list-row>` 跨自定义元素继承 `List` 注入的行为（当前 `web.ts` 每个元素独立 Vue app，组合组件本就不在原生入口保证范围内）。


</details>

<a id="audit-display-mediacard"></a>

### display / MediaCard

- 总体：**中等**
- 差距：0 严重 / 0 中等 / 0 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/MediaCard.md`

<details>
<summary>展开 MediaCard 的完整审计</summary>

#### MediaCard

##### 结论

- 参考对应：`reference-endfield/packages/ui/src/components/media-card/MediaCard.tsx`（含 `index.ts`、`MediaCard.test.tsx`）；Story：`apps/docs/stories/MediaCard.stories.tsx`。参考没有 MediaCard 专用 `browser-checks/mediacard.check.ts`，但 `apps/docs/browser-checks/playbutton.check.ts:69-103` 直接检查了 MediaCard video 的记号位置、尺寸、点击命中和链接数量；`narrow.check.ts:95` 与 `docs.check.ts:33` 把 MediaCard 页面纳入窄屏/文档页回归。
- 总体差距：中等（默认视觉部分为轻微）。
- 一句话：默认链接、静态、带类型标签、video、四档比例下的 DOM 语义、尺寸、间距、圆角、图标、悬停线、焦点环和 ARIA 与参考基本逐项一致；真实差距集中在 `as` 路由链接组件的属性透传、slot 驱动的微标行响应性、`null` 判定，以及 `font-tech` 缺少 tabular 数字；前两项为中等，其余为轻微/信息。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 自定义链接组件只收到 `href/target/rel`，路由库必需的 `to` 等属性会落在 `<article>` 上 | `MediaCard.tsx:30` 定义 `render?: LinkRender`；`:123-132` 用 `LinkElement render={render}` 把链接组件的自有属性合并到最终元素；`MediaCard.test.tsx:121-133` 用 `<RouterLink to="/news/1" />` 验证最终链接是 `/app/news/1` | `MediaCard.vue:50` 的 `as?: string 或 Component` 在 `:65` 变成 `linkTag`，`:105-110` 只向它传 `href/target/rel`。MediaCard 没有 `inheritAttrs: false` + `v-bind="$attrs"` 到链接，`:to="…"` 会按 Vue 默认落在根 `<article>`，而不是 `RouterLink` | 文档说 `as` 可用于路由库链接，但 `<MediaCard :as="RouterLink" :to="…">` 无法生成正确的路由链接：`RouterLink` 缺少 `to`，整卡可能没有可用的 `href`，点击/键盘导航失效。普通 `href="/x"` 或 `as="a"` + `href` 不受影响 | 中 |
| 2 | 微标行是否存在由 setup 时读取 `slots` 的 computed 决定，slot 后到或条件切换后可能不更新 | `MediaCard.tsx:65-67` 直接由 `category`/`date` 的当前 prop 计算 `hasMeta`；`:107-120` 每次渲染按 prop 判断是否输出 `<p>` | `MediaCard.vue:67-74` 的 `hasTag/hasCategory/hasDate/hasMeta` 都读 `useSlots()`；`:94` 用 `v-if="hasTag 或 hasMeta"` 控制整行。Vue 的 `slots` 不是响应式代理，computed 只读 slot 时没有可失效的依赖；原生 `<ef-media-card>` 的 light-DOM 子节点若在组件挂载后才到，setup 时读到的就是空 slots | 纯 prop 用法正常。当整行的存在只依赖 slot（例如只给 `#tag`，category/date 都未给）时，条件切换或原生 `<ef-media-card>` 的 slot 晚到会让微标行整行缺失；slot 后来被移除时，computed 也可能仍为 true，留下旧的空行，直到重新挂载。若已有 category/date 的 prop，`hasMeta` 仍为 true，行本身不会消失，但 slot 内容是否出现仍受 slot 时序影响。该模式正撞上 `AGENTS.md` 对原生自定义元素“插槽会晚到”的警告 | 中 |
| 3 | 微标行的 `font-tech` 没有带 tabular 数字 | `MediaCard.tsx:112` 给类目/日期 span 加 `font-tech`；`styles/theme.css:306-307` 的 `--font-tech` 同时定义 `--font-tech--font-feature-settings: "tnum" 1`，Tailwind 的 `font-tech` 会输出 `font-feature-settings` | `MediaCard.vue:195-197` 的 `.ef-media-card__meta-tech` 只有 `font-family: var(--ef-font-tech)`；当前 token `_tokens.scss:279` 也只定义字体族，编译后的 `.ef-media-card__meta-tech` 没有 `font-feature-settings` 或 `font-variant-numeric` | `// 新闻 2026.10.08` 这类日期使用比例数字；不同数字组合的日期宽度会变化，参考用等宽数字让一排卡片的微标行更整齐。多数用户只会觉得日期略“松”，需浏览器截图确认差异大小 | 低 |
| 4 | `category`/`date` 为 `null` 时被当作“存在” | `MediaCard.tsx:65-66`：`hasCategory = category !== undefined && category !== null`，`hasDate` 同样排除 `null` | `MediaCard.vue:68-73` 只判断 `!== undefined`；`:99` 的双全角空格分隔符由 `hasCategory && hasDate` 决定 | `category=null` 且没有 tag/date 时，当前会输出一个只有装饰性 `// ` 的空微标 `<p>`；`category=null`、`date` 有值时，当前还会插入本不该出现的全角分隔空格；只有 tag、category/date 都为 `null` 时，当前也会多出一个空的 `// ` tech span。参考在同样输入下不输出空行/分隔符/空 tech span | 低 |
| 5 | 公开的 Props 类型没有并入 `<article>` 属性 | `MediaCard.tsx:9`：`MediaCardProps = Omit<ComponentProps<"article">, "title"> & { … }`，`aria-*`、`data-*`、`id`、事件都在类型里 | `MediaCard.vue:29-57` 只声明卡片自有 prop；`src/types/props.ts:130` 的 `MediaCardProps` 来自 `InstanceType<typeof MediaCard>["$props"]`，不含任意 article 属性 | Vue 模板运行时仍会通过单根 attrs 透传 `aria-*`、`data-*`、`onClick` 等；但在 TSX / `h()` 中这些属性没有类型提示，ARIA 和测试钩子需要额外断言/强转。无直接视觉影响 | 信息 |
| 6 | 演示站没有复刻参考 Story 的容器断点 | `MediaCard.stories.tsx:63-78` 的比例墙是 `grid-cols-2 sm:grid-cols-4`；`:86-104` 的卡片组是 `@container` + `@md:grid-cols-3` | `MediaCard.demo.vue:104-105` 的 `.ratios/.cards` 分别固定 4/3 列，没有 `@container` 或窄屏降列 | 桌面宽度下与参考一致；320–640px 时参考比例墙降为 2 列、卡片组降为 1 列，当前演示站仍保持 4/3 列，卡片被压得很窄。只影响演示站，不影响组件本身 | 信息 |
| 7 | 单元测试覆盖少于参考 | `MediaCard.test.tsx:22-37` 断言 `target/rel`；`:59-62` 断言无微标行时不出现 `<p>`；`:90-114` 断言 video 链接的可访问名称与 `videoLabel`；`:121-133` 断言 RouterLink 渲染。`playbutton.check.ts:69-103` 还检查 video 记号的 8px 位置、32px 尺寸、点击命中和链接数量 | `MediaCard.test.ts:17-31` 只测 href、类目/日期文本和链接数量；`:34-38` 测静态无链接；`:40-45` 只测 video 的 `aria-hidden` 与 spoken 文本；`:59-64` 只测 `data-ratio`；`:66-71` 的 `as` 只测字符串 `"a"` | 运行时无直接差异；`target/rel`、video 可访问名称、无微标行、无播放记号、RouterLink/自定义组件路径、`null` 输入的变化不会被现有测试发现 | 信息 |

##### 逐项核对（已对齐）

| 维度 | 参考证据 | 当前证据 | 结果 |
|------|----------|----------|------|
| 根节点与标题语义 | `MediaCard.tsx:78-86` 渲染 `<article>`；`:63` 用 `h${level}`；`:59` 默认 `level=3` | `MediaCard.vue:78-82` 渲染 `<article>`；`:64` `headingTag`；`:58` 默认 `3`；`:104-115` 动态标题 | 一致；`level` 2–6 可用 |
| 整卡唯一链接 | `MediaCard.tsx:64` `isLink = href !== undefined 或 render !== undefined`；`:123-132` 只渲染一个链接 | `MediaCard.vue:63` `isLink`；`:104-115` 链接/`span` 二选一 | 一致；静态卡无 `<a>`，链接卡只有一个 `<a>` |
| 点击范围 | `MediaCard.tsx:129` 链接 `after:absolute after:inset-0`，`article` 为定位祖先 | `MediaCard.vue:206-217` 链接 `::after { position:absolute; inset:0 }`，`:124` `article` `position:relative` | 一致；伪元素铺满整卡 |
| 媒体区比例 | `MediaCard.tsx:35-40,87-93`：`aspect-video`、`aspect-4/3`、`aspect-square`、`aspect-3/4` | `MediaCard.vue:151-154`：`16/9`、`4/3`、`1/1`、`3/4` | 一致 |
| 媒体区外观 | `MediaCard.tsx:89-90`：`rounded-md bg-surface-muted`，`overflow-clip`；`theme.css:349` `--radius-md: 6px` | `MediaCard.vue:135-139`：`--ef-radius-md`（`_tokens.scss:299` = 6px）、`--ef-surface-muted`、`overflow: clip` | 一致 |
| 媒体内容铺满 | `MediaCard.tsx:90`：直接子 `img`/`svg`/`video` 全部 `size-full`，`img`/`video` 另加 `object-cover` | `MediaCard.vue:141-148`：`img/svg/video` 均 `width/height:100%`，均加 `object-fit: cover`；`display:block` 与 `_reset.scss:90-100` 一致 | 直接子媒体一致；对嵌套 SVG 的 `object-fit` 比参考多，见“需浏览器确认” |
| 播放记号几何 | `MediaCard.tsx:95-98`：默认 `PlayMark` + `absolute bottom-2 left-2`；`PlayButton.tsx:9-13` md=32px，图标 16px；`:20-21` 2px 圆角、`bg-action text-on-action` | `MediaCard.vue:88,157-162`：`size="md"`、`bottom/left .5rem`；`PlayMark.vue:46-51` 2rem/1rem；`:34-36` 2px 圆角、action/on-action | 一致；`playbutton.check.ts:94-101` 期望的 8/8/32 与当前值相同 |
| 播放记号语义/命中 | `MediaCard.tsx:69-76`：读屏文本加在标题前；`:95-98` 记号 `aria-hidden`、`pointer-events-none` | `MediaCard.vue:88,112`：`PlayMark` 自带 `aria-hidden`；`:161` `pointer-events:none`；`:219` spoken 文本 | 一致；记号不是按钮，点击穿透到链接 |
| 悬停/焦点强调线 | `MediaCard.tsx:99-105`：`h-1`、`bg-action`、`origin-left`、`scale-x-0`、300ms ease，`group-hover`/`group-has-focus-visible` 到 `scale-x-100` | `MediaCard.vue:164-179`：`height:.25rem`、`--ef-action`、`transform-origin:left`、`scaleX(0)`、`--ef-duration-base`（300ms）`--ef-ease-standard`（ease）；hover/`:has(link:focus-visible)` 到 1 | 视觉等价；当前用 `transform:scaleX()`，参考 Tailwind 用 `scale` 属性，动画观感相同 |
| 微标行布局 | `MediaCard.tsx:107-120`：`mt-3`、`min-h-5`、`flex-wrap`、`items-center`、`gap-x-2`、`gap-y-1`、`text-xs`（12px/1.25）、`text-ink-secondary`、`tag` 在前 | `MediaCard.vue:182-193`：`margin-top:.75rem`、`min-height:1.25rem`、`flex-wrap`、`align-items:center`、`column-gap:.5rem`、`row-gap:.25rem`、`font-size:var(--ef-text-xs)`、`line-height:1.25`、`--ef-ink-secondary` | 布局/尺寸/颜色一致；数字字体特性见差距 #3 |
| 标题排版 | `MediaCard.tsx:121`：`mt-1.5 text-base font-medium wrap-anywhere`；`theme.css:321-322` base 行高 1.6 | `MediaCard.vue:199-204`：`margin-top:.375rem`、`--ef-text-base`、`font-weight:500`、`overflow-wrap:anywhere`；`:123` 根 `line-height:1.6` | 一致；标题行高 1.6，字号 16px，字重 500 |
| 链接的视觉/焦点 | `MediaCard.tsx:129`：链接 `outline-none`，焦点环由 `focusRingWithin` 画在 `article`（`:83`）；`focus-ring.ts:10-12` 2px/2px `focus` | `MediaCard.vue:206-217`：链接 `outline:none`；`:131-133` `focus-ring-within`；`_mixins.scss:27-31` 2px/2px `--ef-focus` | 一致 |
| 静态卡 | `MediaCard.tsx:64,121-135`：无 `href/render` 时标题不是链接，不输出强调线 | `MediaCard.vue:63,91,104-115`：静态时 `span`，不输出 `__line` | 一致 |
| `target`/`rel` | `MediaCard.tsx:26-27,123-131` 透传到链接 | `MediaCard.vue:46-48,108-110` 仅在 `isLink` 时透传 | 一致（但当前测试未覆盖，见差距 #7） |
| 类型切换 | 无内部开关/选中态；`href`/`render`/`video` 是纯输入 | `MediaCard.vue` 同样无内部状态；`isLink`/`hasTag` 等为 computed | 一致 |
| 键盘 | 链接是原生 `<a>`（或路由库链接组件），Tab/Enter 由浏览器/组件处理 | `MediaCard.vue:105-115` 输出原生 `<a>` 或用户传入的链接组件，无自定义键盘拦截 | 一致 |
| 拖拽/切换 | MediaCard 无拖拽、无内部页签/开关 | 当前无对应逻辑 | 一致（不存在该能力） |
| 强制色模式 | 参考没有 MediaCard 专用 forced-colors 分支 | `MediaCard.vue:221-228` 给聚焦卡加 `Highlight` 轮廓、强调线改 `Highlight` | 当前是有意增强；高对比模式下比参考更清楚，不是缺口 |

##### 需浏览器确认

- **微标行日期宽度**：`font-feature-settings: "tnum" 1` 缺失是静态确定的，但实际字宽取决于 Space Grotesk / HarmonyOS Sans SC 的 fallback。需在 1x/2x 下对 `2026.10.08`、`2026.11.11`、`2026.01.01` 做截图或 `getComputedStyle` 对比，确认当前是否真的出现比例数字的宽度漂移。
- **嵌套 SVG 的 `object-fit`**：当前 `MediaCard.vue:141-148` 的 `:deep(svg)` 会给媒体槽内所有后代 SVG 加 `width/height:100%; object-fit:cover`；参考 `MediaCard.tsx:90` 只对直接子 `svg` 加 `size-full`，不设 `object-fit`。正常 `<img>`/`<video>` 不受影响；直接 `<svg>` 的宽高与参考一致，但当前多出的 `object-fit:cover` 是否造成裁切需确认。PlayMark 的 1rem 规则特异性更高，不会被 `100%` 覆盖；但用 `<picture>`、包装层或带非匹配比例的 SVG 占位图时，需浏览器确认是否被拉伸/裁切。
- **Tag sm 基线**：参考 Story 的微标行用 `<Tag size="sm">PV</Tag>`（`MediaCard.stories.tsx:40,51`），当前演示同样用 `Tag size="sm"`（`MediaCard.demo.vue:45`）。Tag 自身当前行高 1.4、参考 `leading-none`（见 Tag 报告）；在 20px 定高 + flex 居中下理论基线接近，但 12px 字号下仍需截图确认是否有 1px 级偏移。
- **原生 `<ef-media-card>` 的 slot 时序**：差距 #2 的运行时表现需要真实自定义元素页面验证：把 `category/date/tag` 作为 `slot` 子节点、在组件升级后插入，观察微标行是否出现；这次未启动服务，无法实机确认。
- **RouterLink 集成**：需在带 vue-router 的页面实际渲染 `<MediaCard :as="RouterLink" :to="…">`，检查最终 `<a>` 的 `href`、可访问名称、整卡点击区域；静态代码已显示 `to` 不会到达内层链接。
- **320/640px 演示站布局**：参考 Story 有 `grid-cols-2 sm:grid-cols-4` 和 `@container @md:grid-cols-3`；当前演示的 `ratios/cards` 固定 4/3 列（另有一个固定 2 列的 `pair` 布局，参考没有对应故事）。需在 320、500、640px 截图确认卡片是否过窄、标题换行是否可接受。参考 `narrow.check.ts:95` 只覆盖 video story，不覆盖整页演示布局。
- **悬停线/焦点环观感**：静态值（4px、action、300ms ease、2px/2px focus）与参考一致；参考没有 MediaCard 专用浏览器检查，需在亮色、暗色、`[data-theme="inverse"]` 和 forced-colors 下看一遍实际动画与轮廓。
- **长标题换行**：参考用 `wrap-anywhere`，当前用 `overflow-wrap:anywhere`；CJK/中英混排、超长无空格字符串在 200–320px 宽度下的断行位置需截图确认。

##### 复核

- 已检查的变体/状态：默认可点卡（`href` + category/date）、静态卡、带 `Tag size="sm"` 的卡、`video` 卡、`videoLabel` 覆盖、`level` 2–6、四档 `ratio`（16/9、4/3、1/1、3/4）、一组卡片、窄容器；`hover`、`focus-visible`、`forced-colors`、`target/rel`、`src/alt` 回退、`as="a"`、`null` 类目/日期。
- 已核对的实现：`article`/`h3` 结构、唯一链接、伪元素铺满点击区、focus ring、悬停线、播放记号位置/尺寸/图标路径、媒体区比例/圆角/底色/`object-fit`、微标行间距/高度/字号/颜色、标题字号/字重/行高/断行、亮暗和反色 token。
- 未覆盖：未启动开发服务器或浏览器，所有视觉判断均为源码/编译 CSS 静态对照；未运行参考的 Playwright 检查；未渲染 React 参考构建，Tailwind `font-tech`/`text-xs` 的生成顺序按源码和 `theme.css` 推断；未验证原生自定义元素构建产物、Vue Router 实机、屏幕阅读器、RTL、触摸设备和真实高对比模式。
- 备注：参考没有 MediaCard 专用 `browser-checks/mediacard.check.ts`；最接近的运行时基线是 `playbutton.check.ts:69-103` 的 video 检查（8px/8px/32px、命中链接、1 个链接、0 个按钮、可访问名称“视频：…”），当前静态实现与这些期望值一致。当前测试没有把该检查的断言全部搬到 Vue 测试中，见差距 #7。


</details>

<a id="audit-display-panel"></a>

### display / Panel

- 总体：**轻微**
- 差距：0 严重 / 1 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/Panel.md`

<details>
<summary>展开 Panel 的完整审计</summary>

#### Panel

##### 结论
- 参考对应：`reference-endfield/packages/ui/src/components/panel/Panel.tsx` 的 `Panel`（10–21 行），同文件 `PanelHeader`（38–72）、`PanelBody`（76–78）、`PanelRows`（83–85）、`PanelRow`（94–114）；Story `reference-endfield/apps/docs/stories/Panel.stories.tsx`；无 `panel` browser-check；设计说明 `reference-endfield/docs/design/components/card.md:21-49`。
- 总体差距：轻微
- 一句话：Panel 容器的底、1px 描边、直角、无阴影、内边距与参考逐项一致，默认 story 的主要观感几乎 1:1；缺口集中在 `PanelRows` 的 class 覆盖、`PanelRow`/演示正文行高、公开 Props 类型和演示覆盖，其中 class 覆盖在 Dialog/Drawer 组合场景是中等项。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | `PanelRows` / `PanelBody` 的内边距、`Panel` 的底色/描边无法被普通 class 覆盖；参考的 `className="px-0"` 在 Dialog/Drawer 里能去掉左右 16px | `Panel.tsx:84` 的 `PanelRows` 基础是 `px-4`；`Dialog.stories.tsx:154`、`Drawer.stories.tsx:29` 用 `<PanelRows className="px-0">`；`lib/cn.ts:8-36` 的 `cn()` 用 tailwind-merge，后写的 `px-0` 会替换 `px-4`。`Panel.tsx:14-18` 同样允许 `className` 覆盖容器底色/描边 | `PanelRows.vue:22-25` 把 `padding-inline: 1rem` 写在 scoped 样式里，产物选择器为 `.ef-panel-rows[data-v-31906439]`（0,2,0）；`PanelBody.vue:20-22`、`Panel.vue:39-48` 同理。用户 class（0,1,0）无法覆盖，当前 demo 也没有 `px-0` 用例 | 在 Dialog/Drawer 里复用时左右各多 16px（共 32px），`class="px-0"` 静默失效；只能用内联 style 或更高特异性选择器。仅组合/覆盖场景，默认 Panel story 不触发 | 中等（仅组合） |
| 2 | `PanelRow` 的标签/数值以及演示正文行高为 1.5，参考 `text-sm` 为 1.4 | `theme.css:319-320` 定义 `--text-sm: 0.875rem` 和 `--text-sm--line-height: 1.4`；`Panel.tsx:108-109` 的 `dt`/`dd` 都带 `text-sm`；`Panel.stories.tsx:64` 的正文也带 `text-sm` | `PanelRow.vue:50-53`、`:55-63` 只设 `font-size`，没有 `line-height`；`_reset.scss:15-16` 给 `html` 设 1.5，因此继承 21px；`Panel.demo.vue:111-114` 的 `.copy` 同样只有字号 | 单行文字盒 21px vs 19.6px；四行属性行累计高约多 5.6px，面板纵向节奏比参考松；演示正文行距也偏松。与 `PanelHeader.vue:72` 显式 1.4 的行高不一致 | 轻微 |
| 3 | 公开 Props 类型没有并入原生 `div` / `dl` 属性 | `Panel.tsx:4` `PanelProps = ComponentProps<"div"> & {...}`；`Panel.tsx:25` `PanelHeaderProps = Omit<ComponentProps<"div">, "title"> & {...}`；`Panel.tsx:87` `PanelRowProps = Omit<ComponentProps<"div">, "children"> & {...}` | `Panel.vue:19-25` 只声明 `bordered`；`PanelHeader.vue:26-34` 只声明 `variant`/`extra`/`level`；`PanelRow.vue:15-21` 只声明 `label`；`src/types/props.ts:131-135` 用 `InstanceType<...>["$props"]` 生成，类型里没有任意 `id` / `aria-*` / `data-*` / 事件 | SFC 模板运行时 attrs 仍会透传；TSX / `h()` 用户给 `Panel`、`PanelHeader` 传 `id`、`aria-*`、`data-*` 或事件时会类型报错，参考的 `PanelProps` 可直接通过 | 轻微 |
| 4 | 演示没有复刻参考标题带里的真实控件和浮层 | `Panel.stories.tsx:81-119` 的 BandControls 用 `Checkbox`、`Tag`、`Button`、`IconButton`、`DropdownMenu` 验证反转主题对嵌套控件、焦点环和浮层的传播 | `Panel.demo.vue:58-78` 用原生 `<input type="checkbox">`、手写 `.tag`、手写 `.link-button`，没有 `DropdownMenu` / `IconButton`；`Panel.demo.vue:40-55` 的 line 示例也用 `.tag` / `.plain-button` 代替真实组件 | 演示无法证明 `extra` 里的真实库控件、下拉浮层和焦点环在反色带中都取反色值；属于演示还原度问题，不是 Panel 组件缺陷 | 轻微（仅演示） |

##### 需浏览器确认
- `PanelRows class="px-0"` 的实际计算值：静态已确认 scoped 选择器特异性更高，仍需在真实页面量左右 padding，确认 32px 差值和内联 style 的修复效果。
- 行高差的肉眼可见度：按 14px 字号，1.4=19.6px、1.5=21px；需在 100% / 125% / 150% 缩放下量四行面板的总高和基线。
- 原生 Web Components 入口：`PanelHeader.vue:42-44` 用 `slots.extra !== undefined` 决定是否渲染 `__extra` 容器（`:64-66`）；`<ef-panel-header>` 的动态 slot 内容如果在挂载后才 append，可能不触发重算。需用 `document.createElement` 后 append 子节点的场景验证；普通静态 HTML（module 脚本延迟执行）预计正常。
- 窄屏 900px 以下：长标题 + 参考的四个 extra 控件（Checkbox/Tag/Button/IconButton）是否按预期截断、不互相挤压；当前 demo 只有三个简化控件，未覆盖。
- 长标签/长数值在窄面板中的换行与右对齐；参考和当前都没有 `min-width` / `truncate`，预计行为一致，但需截图。
- 高对比模式：当前 `PanelHeader.vue:125-132` 给 band 补了 1px 下边线和 `ButtonText` 竖条，参考没有这组规则；确认这条增强不会让 band 比参考多出一条可见分隔。
- 亮色、暗色、`data-theme="inverse"` 三种主题下的 band 底色、文字、tick 颜色和对比度；令牌值静态一致，需确认实际级联。

##### 复核
- 已检查的变体/状态：
  - `Panel` 的 `bordered=true` / `false`；band / line；`level` 2–6；`extra` 字符串与 `#extra` 插槽；`PanelRow` 的 `label` 与 `#label` 插槽；四行数据与最后一行去线。
  - 亮色、暗色、`data-theme="inverse"` 下的 `surface-raised` / `ink` / `line` / `accent-ink` 级联。
  - 尺寸：Panel 1px 描边、直角、无阴影；Header `px 16 / gap 12 / min-h 32(band) / 40(line) / 14px 500 / 1.4`，tick `4×16`、left 0、垂直居中，extra gap 8；Body padding 16；Rows px 16；Row gap 16、py 10、1px line、last none；dd 14px / 700 / tech / tabular / right。
  - ARIA / 语义：Panel 无额外 role（与参考一致）；Header 标题为 `h2`–`h6`、默认 `h3`，tick `aria-hidden="true"`，extra 在标题外；Rows 为 `dl`，Row 为 `div > dt/dd`。`Panel.test.ts` 与参考 `Panel.test.tsx` 的结构断言一一对应。
  - 图标 / 动效 / 切换 / 交互：Panel 没有图标（只有 4×16 的 tick）、没有动画/过渡、没有交互状态；band/line 是静态 class 切换，参考同样没有动画。无差距。
- 非差距说明：
  - `Panel` 根节点多出 `data-bordered`，`PanelHeader` 多出 `data-variant`；参考没有这两个属性，但当前没有 CSS/ARIA 依赖，属于内部钩子，不改变默认渲染。
  - `PanelHeader.extra` 参考是 `ReactNode`，当前是 `string` + `#extra` 插槽；`PanelRow.label` 参考是 `ReactNode`，当前是 `string` + `#label` 插槽。Vue 侧用插槽表达富节点，Story 用法等价；不是默认视觉差距。
  - `PanelRow.label` 当前可选、参考必填；漏传会得到空 `dt`，属调用方误用，不是默认渲染差异。
  - `Panel` 的 `className="p-2"` / `max-w-*` 在参考和当前都能生效（当前 `.ef-panel` 不设 padding/max-width）；真正冲突的是会覆盖内边距/底色的 class，已在第 1 项记录。
  - 参考没有 `panel` browser-check；当前也没有独立 Panel 浏览器检查，故以上视觉项均以源码、Story、设计文档和 CSS 产物为依据。
- 未覆盖：未启动开发服务、未做浏览器截图/像素测量；未验证 RTL、强制颜色模式、原生自定义元素、TSX 编译夹具；未在 900px 以下窄屏实测。


</details>

<a id="audit-display-panelbody"></a>

### display / PanelBody

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/PanelBody.md`

<details>
<summary>展开 PanelBody 的完整审计</summary>

#### PanelBody

##### 结论
- 参考对应：`packages/ui/src/components/panel/Panel.tsx` 的 `PanelBody`（第 74–78 行）；故事用法见 `apps/docs/stories/Panel.stories.tsx` 的 `Line`（第 64–72 行）与 `Borderless`（第 126–128 行）；无 `browser-checks/panel.check.ts`。
- 总体差距：轻微
- 一句话：默认渲染就是一个普通 `div` 加四周 1rem，结构与尺寸和参考一致；差距只在用户 `class` 覆盖内边距的能力、公开类型面和演示页正文行高，没有图标、动效、切换、交互或默认 ARIA 差异。

##### 逐项核对
| 维度 | 参考 | 当前 | 结论 |
|---|---|---|---|
| 结构 | `Panel.tsx:76-78` 直接渲染 `div` | `PanelBody.vue:13-16` 直接渲染 `div` | 一致 |
| 尺寸/内边距 | `Panel.tsx:77` 的 `p-4`；Tailwind v4 默认 `0.25rem × 4 = 1rem` | `PanelBody.vue:20-22` 的 `padding: 1rem`；构建产物 `.ef-panel-body[data-v-4784da0b]{padding:1rem}` | 一致 |
| 排版 | 组件不设字号、行高、颜色；故事在使用方加 `text-sm text-ink-secondary`（`Panel.stories.tsx:64,126`） | 组件同样不设；演示页 `.copy` 设了字号和颜色，但漏了行高 | 组件一致；演示页见差距 3 |
| 底色/边框/圆角/阴影 | 不设，由 `Panel` 提供 | 不设，由 `Panel` 提供 | 一致 |
| 图标 | 无 | 无 | 一致 |
| 动效 | 无 transition / animation | 无 transition / animation | 一致 |
| 切换/状态 | 无 selected / disabled / loading 等状态 | 无 | 一致 |
| 交互/键盘/焦点 | 纯静态容器，无事件、无 tabindex | 同左 | 一致 |
| ARIA | 普通 `div`，无默认 role；`...props` 可传 `aria-*` | 普通 `div`，无默认 role；运行时 attrs 可透传 | 运行时一致；类型面见差距 2 |
| 主题 | 透明，继承 `Panel` 的 ink / surface | 透明，继承 `Panel` 的 ink / surface | 一致（亮/暗/反色） |
| 空内容 | 空 `div` 仍保留 1rem 内边距 | 同左 | 一致 |
| 原生入口 | 参考无原生入口 | `<ef-panel-body>` 宿主默认 inline，内层 `div` 才有 padding；样式里没有宿主 display 规则 | 需浏览器确认（见下） |

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 用户 `class` 无法像参考那样覆盖默认内边距 | `Panel.tsx:77` 用 `cn("p-4", className)`；`cn` 内部是 tailwind-merge（`packages/ui/src/lib/cn.ts:35-36`），`p-0` / `py-0` 等冲突类会替换默认值 | `PanelBody.vue:20-22` 固定 scoped `.ef-panel-body { padding: 1rem }`；`dist/styles.css` 编译为 `.ef-panel-body[data-v-4784da0b]`，特异性 (0,2,0)。普通 `.tight` / `.p-0` 是 (0,1,0)，压不过；即使写 `.ef-panel-body.tight` 也只是 (0,2,0) 打平，取决于样式注入顺序 | 默认 16px 与参考一致；但使用方在已有内边距的弹窗、抽屉里放 `PanelBody` 并想清零时，单个 class 不生效，会多出 16px。可用内联 `style` 或更高特异性绕过。参考现有故事没有实际传 padding 覆盖，所以现有页面不触发，属 API 能力差异 | 轻微 |
| 2 | `PanelBodyProps` 没有展开任意 `<div>` 属性 | `Panel.tsx:74` 定义 `PanelBodyProps = ComponentProps<"div">`，包含 `id`、`role`、`aria-*`、`data-*`、`style`、事件监听器等全部 `div` 属性 | `PanelBody.vue` 没有 `defineProps`；`src/types/props.ts:132` 用 `InstanceType<typeof PanelBody>["$props"]`；构建产物 `dist/components/display/PanelBody.d.ts:7` 是 `DefineComponent<{}, ...>`，公开类型面为空 | 运行时 Vue 的 attr fallthrough 仍会把 `id`、`aria-*`、`data-*`、监听器挂到根 `div` 上；只有 TS/TSX 消费方无法用 `PanelBodyProps` 类型安全地写这些属性。不是浏览器可见的默认视觉差异 | 轻微 |
| 3 | 演示页正文行高比参考故事松 | `Panel.stories.tsx:64,126` 给正文 `text-sm`；`theme.css:319-320` 同时给出 `font-size: 0.875rem` 和 `line-height: 1.4`，Tailwind 的 `text-sm` 会同时输出两者 | `Panel.demo.vue:111-114` 的 `.copy` 只写 `font-size: var(--ef-text-sm)` 和 `color`，没有 `line-height`；`_reset.scss:15-19` 给 `html` 设了 1.5，正文继承 1.5 | 14px 字号下单行 21px，参考为 19.6px；两行说明文字累计约 2.8px 高差，面板看起来略松。`PanelBody` 本体不设排版，这属于演示页与参考 story 的偏差，不是组件 API 的默认差异 | 轻微（仅演示） |

##### 需浏览器确认
- 原生 Web Components 入口：`<ef-panel-body>` 经 `src/web.ts:52-60` 以 light DOM 注册（`src/components/index.ts:171`），宿主默认 `inline`，而 1rem padding 只写在内层 `.ef-panel-body`；`styles.css` 里没有 `ef-panel-body { display: block }`。在 `<ef-panel>` 里嵌套时是否出现额外行盒、相邻面板间距是否变化，以及宿主上的 `class`、`style` 是否作用到内层，需要在 web-demo 中截图确认。参考是直接 `div`，没有这一层宿主。
- `class` 覆盖内边距的真实结果：scoped 选择器与消费方 CSS 的注入顺序和特异性不同会得到不同结果；建议在消费项目里分别用 `.tight { padding: 0 }`、`.ef-panel-body.tight { padding: 0 }` 和内联 `style="padding:0"` 对比。
- 演示页正文行高：在 100% / 125% / 150% 缩放下比较 `.copy` 继承的 1.5 与参考故事 `text-sm` 的 1.4；目前两行文字预计差 2.8px。
- 亮色、暗色、`data-theme="inverse"` 与强制颜色模式：`PanelBody` 自身没有颜色和边框，理论上完全继承 `Panel`；需确认正文与 `border-t` 页脚在反色和强制颜色下的实际对比度。

##### 复核
- 已检查的变体/状态：
  - 参考 `Panel.stories.tsx` 的 `Line`（正文 + 页脚，64–72）与 `Borderless`（126–128）；`DepotPage.stories.tsx`（401–415、428–463）、`HazardStripe.stories.tsx`（46–55）、`Term.stories.tsx`（56–76）中的默认 `PanelBody` 用法。
  - 当前 `Panel.demo.vue` 的 line 正文/页脚（46–55）与 borderless（83）；`Panel.test.ts:58-65` 的 `bordered=false` 挂载。
  - 默认、空内容、亮/暗/反色（静态继承）、窄屏（组件没有响应式规则）、`class` / `style` / 原生 attrs 透传、原生自定义元素入口（静态检查）。
  - 图标、动效、切换、交互、键盘/焦点、ARIA：参考和当前都没有；`PanelBody` 是无角色、无事件的静态容器。
- 非差距说明：
  - 参考 `PanelBody` 没有独立 story/test/browser-check；当前也没有独立 `PanelBody.demo.vue` / `PanelBody.test.ts`，仅由父级 `Panel.demo.vue` 和 `Panel.test.ts` 间接覆盖。会触发 `scripts/audit.mjs:42-44` 的非阻断提示，但不是与参考的行为差距。
  - 参考 `p-4` 与当前 `padding: 1rem` 在 16px 根字号下同为 16px；`p-4` 跟随 Tailwind 的 `--spacing`，当前固定 rem。项目没有 spacing 令牌，所以默认值一致；只有使用方改写 `--spacing` 时才会分叉，不属于当前项目用法。
  - 参考无图标、动画、状态切换或事件；当前相同。默认没有 ARIA role，运行时 attrs 可透传；类型面差异已单列。
- 未覆盖：未启动开发服务或浏览器，未做截图/像素测量；参考没有 `panel.check.ts`；原生 Web Components 宿主布局与 `class` 覆盖后的实际像素表现留在“需浏览器确认”。


</details>

<a id="audit-display-panelheader"></a>

### display / PanelHeader

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/PanelHeader.md`

<details>
<summary>展开 PanelHeader 的完整审计</summary>

#### PanelHeader

##### 结论
- 参考对应：`packages/ui/src/components/panel/Panel.tsx` 中的 `PanelHeader`（23–72 行）；故事为 `apps/docs/stories/Panel.stories.tsx` 的 Band / Line / BandControls / Borderless。清单里没有对应的 browser-check。
- 总体差距：轻微
- 一句话：band/line 的主题、竖条、尺寸、排版和 ARIA 与参考逐项一致，没有图标或动效缺口；剩余差距集中在 `extra` 的 Vue API 表达、动态插槽响应，以及演示站没有复刻参考故事里的图标按钮、下拉菜单和真实控件尺寸。

##### 逐项核对
| 维度 | 参考证据 | 当前实现 | 结果 |
|---|---|---|---|
| 图标/记号 | 唯一的图形是 band 左端短竖条：`absolute top-1/2 left-0 h-4 w-1 -translate-y-1/2 bg-accent-ink`，`aria-hidden`（Panel.tsx:61–67） | band 才渲染 `.ef-panel-header__tick`，`aria-hidden="true"`，绝对定位 4×16px，`background: var(--ef-accent-ink)`（PanelHeader.vue:54–58、97–105） | 一致；line 两边都不渲染竖条 |
| 排版 | `gap-3 px-4 text-sm font-medium text-ink`；标题 `min-w-0 truncate`；extra `flex shrink-0 items-center gap-2`（Panel.tsx:54、68–69）；text-sm 行高 1.4（theme.css:319–320） | 根节点 `line-height: 1.4`、`font-size: var(--ef-text-sm)`、`font-weight: 500`、`padding-inline: 1rem`、`gap: 0.75rem`；标题 `min-width: 0` + 单行省略；extra 不收缩、间距 0.5rem（PanelHeader.vue:71–82、107–122） | 一致 |
| 尺寸 | band `min-h-8` = 32px；line `min-h-10` = 40px；竖条 `h-4 w-1` = 16×4px（Panel.tsx:56–57、65） | band `min-height: 2rem`；line `min-height: 2.5rem`；竖条 `width: 0.25rem; height: 1rem`（PanelHeader.vue:85–105） | 一致 |
| 圆角/阴影 | 直角、无阴影（Panel.tsx:53–58 的类里没有 rounded / shadow） | 没有圆角或阴影声明（PanelHeader.vue:71–105） | 一致 |
| 颜色/主题 | band 根节点 `data-theme="inverse"` + `bg-surface text-ink`；line 不带 `data-theme`；竖条 `bg-accent-ink`（Panel.tsx:51、56–57、65） | band 绑定 `data-theme="inverse"`，背景 `var(--ef-surface)`，文字 `var(--ef-ink)`；line 不绑定主题；竖条 `var(--ef-accent-ink)`（PanelHeader.vue:50、55、81、87、93、103） | 一致；两边令牌值相同，反色映射逻辑也相同（参考 theme.css:178–239，当前 _tokens.scss:174–225） |
| 动效 | Panel.tsx 整个文件没有 transition / animation / keyframes | PanelHeader.vue 也没有 transition / animation / keyframes | 一致；本来就没有进场、退场或主题切换动效 |
| 切换 | `variant` 决定 `data-theme`、竖条 `v-if`、`min-h-8` / `min-h-10` 和 line 的下边框（Panel.tsx:51、56–57、61–67） | `isBand` 同时驱动 `data-theme`、竖条 `v-if` 和 band/line 类；line 的下边框在样式中切换（PanelHeader.vue:40、50、55、85–94） | 一致；`level` 变化时 `h${level}` 会替换标题元素（Panel.tsx:46、68；PanelHeader.vue:41、60） |
| 交互 | 标题本身不可交互；反色带内的 Button / Checkbox / Tag / Dropdown 靠局部主题取 ink、surface、focus（theme.css:178–239；Panel.stories.tsx:77–120） | 标题本身不可交互；局部反色主题同样重映射 `--ef-ink` / `--ef-surface` / `--ef-focus`；Button、IconButton 用 `focus-ring` mixin 读 `--ef-focus`（_tokens.scss:174–225；_mixins.scss:10–16；Button.vue:199；IconButton.vue:74） | 一致；参考故事明确要求 Tab 验证反色带焦点环，当前令牌链路能支持 |
| ARIA | 默认 `h3`，`level` 支持 2–6；竖条 `aria-hidden="true"`；extra 在标题元素之外（Panel.tsx:34–35、46、64–69；Panel.test.tsx:24–57） | 默认 `level: 3`，`h${level}`；竖条 `aria-hidden="true"`；extra 是标题后的独立 `div`（PanelHeader.vue:5、32、41、56–58、60–67；Panel.test.ts:15–56） | 一致；标题的可访问名不会混入 extra 文本 |

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|---|---|---|---|---|
| 1 | `extra` 的入参类型/用法不同 | `extra?: ReactNode`（Panel.tsx:33），可直接传 `<Tag>`、`<Button>`、Checkbox 或多节点（Panel.stories.tsx:36、56–60、85–107、341–349） | `extra?: string`（PanelHeader.vue:29–30）；复杂内容必须改用 `#extra` 插槽（PanelHeader.vue:16–19、64–66） | 从 React 写法直接迁移时，`:extra="tagVNode"` 会类型不通过，运行时也可能把 VNode 对象插值成不可读文本；按当前文档使用插槽则视觉一致 | 轻微 |
| 2 | 动态增删 `#extra` 插槽时，包装层可能不响应 | 参考每次渲染都重新判断 `extra && ...`（Panel.tsx:69） | `hasExtra = computed(() => !!props.extra \|\| slots.extra !== undefined)`（PanelHeader.vue:42–44）；`slots` 对象不是响应式的，computed 实际只跟踪 `props.extra` | 运行时用 `v-if` 控制 `<template #extra>`（例如数据加载后才出现计数）时，extra 包装层可能不出现或不消失，直到 `extra` prop 改变或组件重建。静态代码可确定依赖缺失，运行时表现建议交互复核 | 轻微 |
| 3 | 演示站没有覆盖参考故事里的关键控件组合 | BandControls 的 extra 是 Checkbox + Tag + `Button variant="text"` + `IconButton`/`DropdownMenu`，图标按钮有 `aria-label="更多操作"`（Panel.stories.tsx:85–110，重点 95–106） | Panel.demo.vue:61–71 只有原生 checkbox、手写 tag、手写 link button；没有图标按钮、下拉菜单，也没有真实 Tag / Button 组件 | 演示站无法验证 icon-only 按钮的可访问名、浮层从反色带 Teleport 的行为、真实控件的焦点环；截图与参考故事不一致 | 轻微（演示/覆盖，不是组件本体） |
| 4 | 演示站手写控件与参考组件的视觉细节不一致 | 参考 Tag sm 为 `h-5 px-1.5 text-xs`，20px 高（Tag.tsx:27–30）；`Button variant="text"` 被 `h-auto` 覆盖后高约 23px（14px 字 + 上下 `py-1` + 1px 下边线，Button.tsx:180），并且默认带 `ArrowCorner` 图标、悬停时图标位移（Button.tsx:217–229） | 手写 `.tag` 约 18px 高（12px 字 + 2×2px padding + 2×1px border，Panel.demo.vue:125–130）；手写 `.link-button` 约 22px 高，只有下边线，没有箭头，也没有悬停位移（Panel.demo.vue:138–147） | 反色带里的 Tag 高度略紧，导出动作缺少参考的斜箭头与悬停反馈；演示页不能逐像素对照 | 轻微（演示站） |

##### 非缺口差异
- 当前根节点多一个 `data-variant` 属性（PanelHeader.vue:51）；参考没有（Panel.tsx:49–60）。只影响 DOM 查询和调试，不影响视觉。
- 当前增加了 `@media (forced-colors: active)`：给 band 补下边线，并把竖条改成 `ButtonText`（PanelHeader.vue:124–133）；参考没有这段。高对比模式下当前更可见，属于增强而不是回归。
- 当前新增 `#extra` 插槽（参考只有 prop）；这是 Vue 化扩展，不减少原有能力。

##### 需浏览器确认
- band / line 在亮色、暗色主题下的最终颜色、竖条位置和 1px 下边框与 Panel 外框的像素对齐（令牌值完全一致，但仍需截图确认）。
- 900px 以下窄屏时，长标题 + 宽 extra 的省略号、extra 不收缩和溢出边界。
- 反色带内 Checkbox / IconButton / Dropdown 的焦点环与浮层（参考故事明确要求用 Tab 走一遍；当前演示页没有这些控件）。
- 动态 `#extra` 的 `v-if` 显隐：静态代码显示 computed 依赖不足，需在实际交互中确认是否出现“extra 不出现/不消失”。
- Windows 强制高对比模式下的 band 下边线和竖条（当前新增，参考没有）。
- line 变体下边框与 Panel 边框在 1x / 2x DPR 下的视觉粗细是否一致。

##### 复核
- 已检查的变体/状态：band 默认、line、`level` 2–6 的代码路径、`extra` prop 与 `#extra` 插槽、band/line 的 `data-theme`、竖条的 `aria-hidden`、亮/暗令牌映射、forced-colors、Panel.test.ts、Panel.demo.vue，以及参考故事 Band / Line / BandControls / Borderless 和其他使用点（SettingsPage 340–352、ContentPage 381–383、ScrollArea 178–180）。
- 未覆盖：真实浏览器截图与像素对比（本次按规则只做静态审计）；`<ef-panel-header>` 自定义元素宿主布局；动态插槽的运行时验证；RTL（两边竖条都固定 `left`，属于共同行为，不是本组件差距）。


</details>

<a id="audit-display-panelrow"></a>

### display / PanelRow

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 1 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/PanelRow.md`

<details>
<summary>展开 PanelRow 的完整审计</summary>

#### PanelRow

##### 结论
- 参考对应：`packages/ui/src/components/panel/Panel.tsx` 的 `PanelRow`（87–114 行）；使用场景见 `apps/docs/stories/Panel.stories.tsx`（25–48、111–117）；无独立 `panel` browser-check；设计说明见 `docs/design/components/card.md`（47–49 行）。
- 总体差距：轻微
- 一句话：结构、对齐、间距、边框、颜色、字重、等宽数字、最后一行去线和 `dl/dt/dd` 语义都与参考一致；唯一可测的视觉差异是行高继承了全局 1.5，而参考的 `text-sm` 是 1.4。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 行高偏松：参考 `text-sm` 行高 1.4，当前只设字号，继承 `html` 的 1.5 | `Panel.tsx:104` 行容器、`Panel.tsx:108` `dt`、`Panel.tsx:109` `dd` 均带 `text-sm`；`theme.css:319-320` 定义 `--text-sm: 0.875rem`、`--text-sm--line-height: 1.4`；Tailwind 的 `text-sm` 同时输出字号和行高 | `PanelRow.vue:50-53`（`dt`）和 `PanelRow.vue:55-63`（`dd`）只写 `font-size: var(--ef-text-sm)`，未写 `line-height`；`_reset.scss:15-16` 给 `html` 设 `line-height: 1.5`，行高因此为 21px 而非 19.6px | 单行文本盒高 21px vs 19.6px；含 20px 纵向内边距和 1px 下边框时，非末行约 42px vs 40.6px，末行约 41px vs 39.6px。四行面板累计高约 5.6px，行距比参考略松，也和同组 `PanelHeader` 显式设置的 1.4 行高节奏不一致 | 轻微 |

##### 需浏览器确认
- 行高差的肉眼可见度：按 14px 字号计算，1.4 为 19.6px、1.5 为 21px；需在 100% / 125% / 150% 缩放下量实际行高与基线，确认多行面板的垂直节奏差异。
- 长标签或长数值在窄面板中的换行/溢出：参考与当前都没有 `min-width`、`truncate` 或 `overflow-wrap`，需截图确认两边行为一致（预计都会按自身内容撑开或换行）。
- 字体回退：Space Grotesk 未加载时 `dt/dd` 的基线、数字宽度；当前 `font-variant-numeric: tabular-nums` 与参考 `font-tech` 的 `font-feature-settings: "tnum" 1` 是否像素级一致。
- 亮色、暗色与 `data-theme="inverse"` 容器下的实际对比度与继承结果；令牌值静态一致，但需确认作用域。
- 真实 DOM 中最后一行 `border-bottom` 的移除（有空白文本节点、注释节点或条件渲染时）。
- 窄屏 900px 以下面板中标签与数值的挤压、换行和右对齐表现。

##### 复核
- 已检查的变体/状态：
  - `Panel.stories.tsx` 的 band 面板 4 行数据（采样点 / 已完成 / 平均深度 / 最近更新）与“标题带里的控件”中的同一组行。
  - `label` 属性、`#label` 插槽、默认插槽作为数值。
  - 最后一行去边框（`Panel.tsx:104` 的 `last:border-b-0` 对 `PanelRow.vue:46-48`）。
  - 亮/暗令牌：`#191919` / `#626262` / `#d9d9d9` 与暗色 `#fafafa` / `#b3b3b3` / `#383838` 均与参考 `theme.css` 一致。
  - 字体栈：`Space Grotesk, HarmonyOS Sans SC, sans-serif` 一致（`theme.css:306` 对 `_tokens.scss:279`）。
  - 尺寸：`gap-4` = 1rem、`py-2.5` = 0.625rem、`border-b` = 1px、`px-4`（PanelRows）= 1rem，均一致。
  - 语义：`dl > div > dt/dd`，无额外 ARIA 角色；父级测试 `Panel.test.ts:67-82` 覆盖 `dt`、`dd` 和 `closest("dl")`，与参考 `Panel.test.tsx:68-81` 对应。
- 非差距说明：
  - `label` API：参考为必填 `ReactNode`；当前为可选 `string` + `#label` 插槽。Vue 侧用插槽表达富节点，故事用法等价；遗漏 `label` 会留下空 `dt`，属调用方误用，不是默认视觉差异。
  - 等宽数字：参考由 `font-tech` 隐含 `font-feature-settings: "tnum" 1`，当前显式 `font-variant-numeric: tabular-nums`，数字对齐效果等价。
  - 属性透传：当前为单根节点，`class` / `style` / `data-*` / `aria-*` 由 Vue 自动落到 `.ef-panel-row`，与参考 `{...props}` 等价。
  - 独立 demo/test：当前没有 `PanelRow.demo.vue` / `PanelRow.test.ts`，但父级 `Panel.demo.vue` 覆盖 4 行场景、`Panel.test.ts:67-82` 覆盖语义；参考同样只在 `Panel` 故事和测试中使用 `PanelRow`，因此不构成参考差距，仅会触发 `scripts/audit.mjs:43-44` 的非阻断提示。
  - 图标、动效、切换、交互：参考与当前都没有图标、动画、状态切换或事件处理，是纯静态语义行；除原生 `dl/dt/dd` 外没有 ARIA 属性需要对齐。
- 未覆盖：未启动开发服务、未做浏览器截图/像素测量；没有独立 `panel` browser-check 可供对照。


</details>

<a id="audit-display-panelrows"></a>

### display / PanelRows

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 2 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/PanelRows.md`

<details>
<summary>展开 PanelRows 的完整审计</summary>

#### PanelRows

##### 结论
- 参考对应：`packages/ui/src/components/panel/Panel.tsx` 的 `PanelRows`（第 80–85 行）；故事 `apps/docs/stories/Panel.stories.tsx` 的 `Band` / `BandControls`（第 39–45、111–117 行）；无 `browser-checks/panel.check.ts`。
- 总体差距：轻微
- 一句话：默认结构、语义和 16px 内边距与参考一致；实质差异只有内边距无法像参考那样用 `className` 覆盖，另有 TS 属性类型面收窄。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | `className` 无法覆盖默认左右内边距 | `Panel.tsx:83-85` 用 `cn("px-4", className)`，`cn` 是 tailwind-merge（`packages/ui/src/lib/cn.ts:35-37`），冲突类以后者为准；`Drawer.stories.tsx:29` 与 `Dialog.stories.tsx:154` 都实际传了 `className="px-0"` | `PanelRows.vue:16-25` 只有固定 scoped `.ef-panel-rows { padding-inline: 1rem }`，没有 padding prop，也没有类名合并；构建产物选择器为 `.ef-panel-rows[data-v-31906439]`（`dist/styles.css`），特异性 (0,2,0)，高于普通 `.px-0` (0,1,0) | 默认放在面板里是 16px，和参考一致；但把 `PanelRows` 放进已经有内边距的抽屉/弹窗并想清零时，普通工具类压不过 scoped 规则，会多出 16px，标题带/正文与属性行对不齐。可用内联 `style` 绕过，但参考的常规 `className` 用法不成立 | 轻微 |
| 2 | `PanelRowsProps` 没有暴露任意 `<dl>` 属性 | `Panel.tsx:80` 定义 `PanelRowsProps = ComponentProps<"dl">`，包含 `id`、`aria-*`、`data-*`、事件监听器等全部 `<dl>` 属性 | `types/props.ts:135` 用 `InstanceType<typeof PanelRows>["$props"]`；组件本身未声明 props（`PanelRows.vue:1-13`），该类型只带 Vue 的公共属性（class/style 等），不含任意 `id` / `aria-*` / `data-*` / 原生监听器 | 运行时 Vue 的 attr fallthrough 仍会把 `id`、`aria-*`、`data-*` 等挂到 `<dl>` 上；只有 TSX/类型消费方会收到类型错误，无法类型安全地给这层 `<dl>` 加名称或测试标记。不是浏览器可见的默认视觉差异 | 轻微 |

##### 需浏览器确认
- 原生 Web Components 入口下，`PanelRows` 被注册为 `<ef-panel-rows>`（`src/web.ts:35-64`，`shadowRoot: false`），其内层才是 `<dl>`；若页面按推荐方式嵌套 `<ef-panel-row>`，`<dl>` 的直接子节点会是自定义元素宿主而不是参考中的 `<div>`。静态上不满足 `dl` 的内容模型，需在真实浏览器 + 读屏确认 `dt` / `dd` 的术语-定义分组是否仍被识别；参考结构是 `dl > div > dt/dd`（`Panel.tsx:100-111`）。
- 默认 16px 内边距的视觉落点已可由代码确定（参考 `px-4` = Tailwind spacing 4 = 1rem；当前 `padding-inline: 1rem`），无需截图即可判定一致；仅“覆盖为 0 后的对齐”建议在抽屉/弹窗场景截图复核。

##### 复核
- 已检查的变体/状态：`Band` 标题带下的 4 行属性（参考 `Panel.stories.tsx:25-47`；当前 `Panel.demo.vue:14-36`）、`BandControls` 标题带控件下的同一组行（参考 `Panel.stories.tsx:111-117`；当前 `Panel.demo.vue:72-76`）；默认 `<dl>` 语义、`dt`/`dd` 结构（参考 `Panel.test.tsx:68-81`；当前 `Panel.test.ts:67-82`）；左右 16px 内边距、上下 margin 归零、无图标、无动效、无切换、无交互、无独立 ARIA 角色。
- 未覆盖：`PanelRows` 没有独立 `.demo.vue` / `.test.ts`，视觉由父级 `Panel.demo.vue` 覆盖，语义由 `Panel.test.ts` 覆盖；参考同样没有独立的 `PanelRows` story/test（只有 `Panel.stories.tsx` 与 `Panel.test.tsx` 内的组合用例）。未启动浏览器，未做读屏实测；原生自定义元素语义和覆盖内边距后的像素对齐留在“需浏览器确认”。


</details>

<a id="audit-display-playbutton"></a>

### display / PlayButton

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 1 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/PlayButton.md`

<details>
<summary>展开 PlayButton 的完整审计</summary>

#### PlayButton

##### 结论

- 参考对应：`reference-endfield/packages/ui/src/components/play-button/PlayButton.tsx` 中的 `PlayButton`；同文件的 `PlayMark` 是兄弟组件（清单里另有 PlayMark 条目，本报告只审 PlayButton）。
- 总体差距：轻微。
- 一句话：几何、尺寸、颜色、sm 扩展点击区、焦点环、键盘行为与 ARIA 在静态对照下都与参考一致；真正的差异只有颜色过渡的覆盖范围，以及演示/测试层面的小偏差和高对比模式下的一处有意增强。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 过渡属性范围比参考窄 | `PlayButton.tsx:72` 用 `transition-colors duration-(--duration-fast) ease-standard`；Tailwind 的 `transition-colors` 覆盖 color、background-color、border-color、fill、stroke、text-decoration-color，时长 200ms（`theme.css:361,366`） | `PlayButton.vue:63` 只有 `transition: background-color var(--ef-duration-fast) var(--ef-ease-standard)`；三角靠 `currentColor`，其颜色不在过渡里 | 背景在禁用态切换时有 200ms 渐变，但三角颜色会瞬间跳到 `on-disabled`；参考是背景与颜色一起渐变。静态展示不可见，动态切换 disabled 时可察觉 | 轻微 |
| 2 | `aria-label` 为 `null` 时的回退行为不同 | `PlayButton.tsx:54` 的默认参数只在 `undefined` 时回退“播放”；`PlayButton.tsx:66` 把 `null` 原样传给 React，React 会移除该属性，按钮没有可访问名称 | `PlayButton.vue:33-36` 用 `?? "播放"`，`null` 也会回退成“播放” | 调用方用可空变量传 `null` 时，参考读作“按钮（无名称）”，当前读作“播放”。属于边缘 API 差异 | 信息 |
| 3 | 演示页 `Sizes` 的间距与参考故事不同 | `PlayButton.stories.tsx:24` 用 `gap-6`（24px）；`PlayButton.stories.tsx:26` 名称是 `播放（${size}）` | `PlayButton.demo.vue:77` 用 `gap: 1.25rem`（20px）；`PlayButton.demo.vue:17-19` 名称是“播放（小号/中号/大号）” | 只影响演示页，三档按钮之间少 4px；组件本身不受影响 | 信息 |
| 4 | 高对比模式多出 1px 边框 | 参考 `PlayButton.tsx:68-80` 没有 forced-colors 分支，只靠 `bg-action` / `text-on-action` | `PlayButton.vue:113-116` 在 `forced-colors: active` 时给按钮加 `1px solid ButtonText`，禁用时改 `GrayText` | Windows 高对比模式下当前会显示一圈按钮边界，参考不会。当前做法更易辨识，属于有意增强而非缺失 | 信息 |
| 5 | 单元测试覆盖少于参考的浏览器检查 | `playbutton.check.ts:8-33` 验证 Tab 聚焦、2px 实线焦点环、Enter 触发；`playbutton.check.ts:35-67` 验证 24/32/40、2px 圆角、行动黄、外扩 6px 命中、12px 不命中；`PlayButton.test.tsx:30-65` 还验证 svg 的 `aria-hidden` 和 `after:-inset-2` | `PlayButton.test.ts:9-38` 只覆盖默认名称、type、data-size、点击和禁用；没有键盘、焦点环、尺寸/圆角/颜色、扩展命中区断言；`PlayButton.test.ts:16` 只检查 svg 存在，没有检查 `aria-hidden` | 运行时无差异；后续改动缺少这些回归护栏 | 信息 |

##### 逐项核对（已对齐）

| 维度 | 参考证据 | 当前证据 | 结果 |
|------|----------|----------|------|
| 图标路径与画法 | `TriangleRight.tsx:4-6`：`M7 4l12 8-12 8z`，`fill="currentColor" stroke="none"` | `TriangleRight.ts:5` 完全相同的 path/fill/stroke | 一致 |
| 图标默认属性 | `createIcon.tsx:15-31`：24 viewBox、`aria-hidden="true"`、`focusable="false"` | `create-icon.ts:31-45`：同样 24 viewBox、`aria-hidden="true"`、`focusable="false"` | 一致 |
| 图标视觉尺寸 | `PlayButton.tsx:9-13`：sm/md/lg 的 svg 为 12/16/20px（方块 24/32/40px 的一半） | `PlayButton.vue:79,93,100`：0.75/1/1.25rem，同样等于方块的一半 | 一致 |
| 按钮盒尺寸 | `PlayButton.tsx:9-13`：`size-6` / `size-8` / `size-10` = 24/32/40px | `PlayButton.vue:75-101`：1.5/2/2.5rem = 24/32/40px | 一致 |
| 布局与居中 | `PlayButton.tsx:19-20`：`inline-flex shrink-0 items-center justify-center` | `PlayButton.vue:55-59`：`inline-flex flex-shrink:0 align-items:center justify-content:center` | 一致 |
| 圆角 | `theme.css:347` `--radius-xs: 2px`；`PlayButton.tsx:20` `rounded-xs` | `_tokens.scss:297` `--ef-radius-xs: 2px`；`PlayButton.vue:60` 使用该令牌 | 一致 |
| 颜色 | `PlayButton.tsx:20,77`：`bg-action text-on-action`；禁用 `bg-disabled text-on-disabled`；`theme.css:46-48,69-70` 与当前 `_tokens.scss:43-45,64-65` 数值相同 | `PlayButton.vue:61-62,70-71` 使用对应 `--ef-*` 令牌 | 一致（暗色主题下 action/on-action 也不变，符合“压在图上”的意图） |
| 基础排版 | 参考按钮内只有 svg，Tailwind preflight 清除按钮的 padding/margin/font；当前 `_reset.scss:63-72,90-99` 做同样清理并让 svg 为 block | `PlayButton.vue:41-48` 内只有三角；reset 等效 | 一致 |
| 悬停位移 | `PlayButton.tsx:82-88`：`transition-[translate]` 300ms ease-standard；`group-hover:translate-x-0.5` / `group-active:translate-x-0.5` = 2px | `PlayButton.vue:103-111`：`transition: translate` 300ms ease-standard；hover/active 均 `translate: 2px 0` | 一致 |
| 按下底色 | `PlayButton.tsx:78`：非禁用时 `active:bg-action-pressed` | `PlayButton.vue:66`：`:not(:disabled):active { background: var(--ef-action-pressed) }` | 一致 |
| sm 扩展点击区 | `PlayButton.tsx:74-75`：`after:-inset-2`（8px），24 + 16 = 40px；`playbutton.check.ts:55-65` 验证外 6px 命中、外 12px 不命中 | `PlayButton.vue:82-87`：`inset: -0.5rem`（8px），同样 40px；静态计算与检查期望相同 | 一致 |
| 焦点环 | `focus-ring.ts:2-3`：2px `focus` 色，offset 2px，仅 `focus-visible`；`playbutton.check.ts:13-20` 要求 solid + 2px | `_mixins.scss:10-16`：`outline: 2px solid var(--ef-focus); outline-offset: 2px`，仅 `:focus-visible` | 一致 |
| 键盘交互 | 原生 `<button>`；`playbutton.check.ts:8-33` 用 Tab 聚焦、Enter 触发 | `PlayButton.vue:39-49` 渲染原生 `<button>`，没有拦截键盘事件；Enter/Space 由浏览器原生触发 | 一致 |
| 默认可访问名称 | `PlayButton.tsx:54,66`：默认“播放”，可覆盖；`PlayButton.test.tsx:30-43` | `PlayButton.vue:33-36,44`：默认“播放”，可覆盖；`PlayButton.test.ts:10-29` | 一致 |
| 图标对读屏隐藏 | `createIcon.tsx:24-25` + `PlayButton.test.tsx:35` | `create-icon.ts:42-43` + `PlayButton.vue:47` 的图标实例 | 一致（当前测试未断言，见差距 #5） |
| 禁用态 | `PlayButton.tsx:64-78`：原生 `disabled`、`cursor-not-allowed`、`bg-disabled`、`text-on-disabled`，且三角不位移 | `PlayButton.vue:43,68-72,108-109`：原生 disabled、`not-allowed`、禁用色、`:not(:disabled)` 阻止位移 | 一致 |
| `type` 默认值 | `PlayButton.tsx:56,64`：默认 `button` | `PlayButton.vue:29,42`：默认 `button`，并允许 submit/reset | 一致 |
| 属性透传 | `PlayButton.tsx:59-63` 展开剩余 button props（class、onClick、data-* 等） | `PlayButton.vue:39-49` 单根 `<button>`，Vue 自动把 class/style/事件/其余 attrs 落到根按钮；`PlayButton.demo.vue:28-33` 的 `@click` 与 `class` 已验证可用 | 一致 |
| 变体覆盖 | `PlayButton.stories.tsx:21-31` 三档 + 禁用；`:33-56` 浅色封面 + 计数；`:58-70` 深色封面；`:72-87` PlayMark | `PlayButton.demo.vue:14-22` 三档 + 禁用；`:24-38` 浅色封面 + `role="status"` 计数；`:40-50` 深色封面；`:52-63` PlayMark | 覆盖一致（仅间距/文案差异见差距 #3） |

##### 需浏览器确认

- 悬停/按下时三角 2px 位移和 300ms ease 的实际观感；参考的浏览器检查只覆盖了焦点/尺寸，没有覆盖这段动效。
- 焦点环的 2px 宽度、2px offset 和颜色在浅色/深色封面上是否都清晰；静态代码与参考一致，但需实际 Tab 截图确认。
- sm 档扩展命中区在真实浏览器中的边界（外 6px 命中、外 12px 不命中）；当前只是按参考的 `inset: -8px` 静态推导。
- `forced-colors: active` 下当前多出的 1px `ButtonText` / `GrayText` 边框观感；参考没有这条规则。
- 三角在方块内的光学居中：path 的 x 范围是 7–19、中心在 13，而 viewBox 中心是 12，理论上有 1/24 的右偏；参考和当前使用同一 path，未发现差异，但需截图确认视觉上不偏。
- 原生自定义元素入口（`<ef-play-button aria-label="…" size="lg" disabled>`）的属性/禁用反射和读屏名称；本次未启动服务，未做自定义元素实机验证。
- 主题切换、`prefers-reduced-motion` 下的过渡表现；参考 `theme.css:705-717` 与当前 `_tokens.scss:464-475` 的全局减动效规则相同（0.01ms、延迟归零），但需实机确认 PlayButton 的 200ms/300ms 过渡都被正确覆盖。

##### 复核

- 已检查的变体/状态：sm/md/lg、默认 md、disabled、默认/具体 `aria-label`、`type="button"`、浅色封面、深色封面、PlayMark 上下文、hover/active/focus-visible/forced-colors 的 CSS、当前单元测试与参考 Story/browser-check。
- 未覆盖：未启动开发服务器或浏览器，所有视觉结论均为静态对照；未运行参考的 Playwright 检查；PlayMark 的独立 props/语义由单独的清单条目负责；未验证原生自定义元素构建产物、触摸设备、屏幕阅读器实机。
- 备注：当前 `PlayButton.vue:54-101` 与 `PlayMark.vue:29-58` 各写了一份相同的尺寸/颜色规则，参考在 `PlayButton.tsx:8-20` 共用 `boxSize` / `markBase` 常量。当前两份值目前完全一致，属实现组织差异，不构成视觉缺口；后续改尺寸或圆角时需要同时改两处。


</details>

<a id="audit-display-playmark"></a>

### display / PlayMark

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/PlayMark.md`

<details>
<summary>展开 PlayMark 的完整审计</summary>

#### PlayMark

##### 结论
- 参考对应：`reference-endfield/packages/ui/src/components/play-button/PlayButton.tsx` 的 `PlayMark`（L6-L41）；故事 `apps/docs/stories/PlayButton.stories.tsx` 的 `Mark`（L72-L87）；`apps/docs/browser-checks/playbutton.check.ts` 中与记号直接相关的 MediaCard 用例（L69-L102）；设计规格 `docs/design/components/card.md` L146-L160。
- 总体差距：轻微
- 一句话：三档尺寸、2px 圆角、行动黄底/墨色实心三角、读屏隐藏和“不可点”语义都与参考一致；差异只在类型面、className 覆盖能力、回归覆盖，以及 forced-colors 下多出的一条边框，常规亮/暗/反色主题没有用户可见的视觉或交互缺陷。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 对外 `PlayMarkProps` 没有覆盖 `<span>` 原生属性 | `PlayButton.tsx:22-24`：`Omit<ComponentProps<"span">, "children"> & { size?: PlayMarkSize }`；L31-L36 把 `{...props}` 透传到根 span | `src/types/props.ts:137` 由 `$props` 生成；`dist/components/display/PlayMark.d.ts:4-10` 只有 `size?: PlayMarkSize`。运行时 Vue fallthrough 仍会把 `id`、`title`、`class`、`style`、`data-*` 和事件落到根 span | TS 用户无法用导出的 `PlayMarkProps` 表达 span 属性或事件；参考可以。运行时渲染无差异 | 轻微 |
| 2 | `class` 不能像参考一样覆盖尺寸/颜色工具类 | `PlayButton.tsx:30-40` 用 `cn(markBase, boxSize[size], className)`；`lib/cn.ts:35-37` 是 tailwind-merge，`className="size-12"` 会替换冲突的 `size-8` | `PlayMark.vue:39-58` 的宽高由 `.ef-play-mark[data-size]` 的三条规则固定；底色/文字色在 L29-L37。外部单类选择器特异性（0,1,0）低于 `[data-size]` 规则（0,2,0）：同名 Tailwind 宽高工具类必定失效，底色工具类还取决于样式加载顺序 | 从参考迁移的一次性 `class` 改尺寸会静默失效；改色不稳定。当前应改 `size`、写内联样式或使用更高特异性的 CSS | 轻微 |
| 3 | forced-colors 下多一条 1px 边框 | `PlayButton.tsx:19-20` 的 `markBase` 没有 border；参考 `play-button` 源码和 `theme.css` 都没有为这个记号加 forced-colors 边框的规则 | `PlayMark.vue:60-62`：`@media (forced-colors: active) { .ef-play-mark { border: 1px solid ButtonText; } }` | Windows 高对比度下当前记号多一圈方形描边；参考只有系统色替换后的色块/三角。属于增强差异，不是功能缺陷 | 轻微 |
| 4 | Mark 的测试覆盖不足；项目完整性检查还提示缺少独立 demo/test | `PlayButton.test.tsx:6-28`（与 PlayButton 同一测试文件）覆盖 Mark 的默认 md、sm/lg、颜色、圆角和 aria-hidden；`PlayButton.stories.tsx:72-87` 同一故事文件里有 Mark 故事 | `PlayButton.test.ts:40-46` 只测 `size="sm"` 的 `aria-hidden`、`data-size` 和 svg 存在，未测 md/lg、24/32/40、2px 圆角和颜色；`PlayButton.demo.vue:52-63` 有 Mark 演示；无 `PlayMark.demo.vue` / `PlayMark.test.ts`，`node scripts/audit.mjs` 输出两条提示 | 共享演示仍能看到 Mark，但演示站没有独立命名的入口；md/lg/圆角/颜色缺少回归保护。静态核对当前源码一致，因此不是今日视觉缺陷 | 轻微（工程） |

##### 对齐明细
| 维度 | 参考 | 当前 | 结果 |
|------|------|------|------|
| 图标形状 | `TriangleRight` path `M7 4l12 8-12 8z`，实心、无描边（`icons/TriangleRight.tsx:3-7`） | 同一 path、同一 fill/stroke（`src/icons/TriangleRight.ts:5`） | 一致 |
| 图标默认属性 | 24 viewBox、fill none、stroke currentColor、2px、butt/miter、`aria-hidden`、`focusable=false`（`createIcon.tsx:15-28`） | 同一套属性（`src/icons/create-icon.ts:34-44`） | 一致 |
| 尺寸 | 24/32/40px，三角占一半：12/16/20px（`PlayButton.tsx:9-13`；`playbutton.check.ts:60-66`） | 1.5/2/2.5rem，三角 .75/1/1.25rem（`PlayMark.vue:39-58`），按 16px 根字号即 24/32/40、12/16/20 | 一致 |
| 圆角 | `rounded-xs` → `--radius-xs: 2px`（`PlayButton.tsx:20`；`theme.css:345-349`；`playbutton.check.ts:62`） | `var(--ef-radius-xs)` → `2px`（`PlayMark.vue:34`；`src/styles/_tokens.scss:297`） | 一致 |
| 颜色 | `bg-action` / `text-on-action`，亮/暗主题都是 `#fffa00` / `#191919`（`PlayButton.tsx:20`；`theme.css:46-48`、L126-L128） | `var(--ef-action)` / `var(--ef-on-action)`，亮/暗主题同为 `#fffa00` / `#191919`（`PlayMark.vue:35-36`；`_tokens.scss:43-45`、L124-L126） | 一致，且有意不随主题变 |
| 布局/排版 | `inline-flex shrink-0 items-center justify-center`（`PlayButton.tsx:19-20`） | `display: inline-flex`、`flex-shrink: 0`、水平/垂直居中（`PlayMark.vue:29-37`） | 一致；无文字排版 |
| 默认与切换 | 默认 `md`，`size` 三档，通过 `data-size` + 尺寸类即时切换，无过渡（`PlayButton.tsx:9-13`、L30-L36） | 默认 `md`，通过 `data-size` + CSS 即时切换，无过渡（`PlayMark.vue:18`、L22、L39-L58） | 一致；切换无动画 |
| 动效 | 记号没有 transition/animation/keyframes（`PlayButton.tsx:19-20`、L30-L41） | 记号没有 transition/animation/keyframes（`PlayMark.vue:29-58`） | 一致；无缓动可对齐 |
| 交互 | 是 `<span>`，不是按钮，无 `tabindex`/`role`；媒体卡里由父级加 `pointer-events-none`（`MediaCard.tsx:95-98`） | 是 `<span>`，无 `tabindex`/`role`；媒体卡里 `ef-media-card__play` 设 `pointer-events: none`（`MediaCard.vue:88`、L156-L162） | 一致；点击穿透依赖父级，符合参考 |
| ARIA | 根节点 `aria-hidden="true"`；内层 svg 也隐藏且不聚焦（`PlayButton.tsx:33`；`createIcon.tsx:24-25`） | 根节点 `aria-hidden="true"`；`create-icon` 默认给 svg `aria-hidden`/`focusable=false`（`PlayMark.vue:22`；`create-icon.ts:42-43`） | 一致 |
| 媒体卡落位 | 32px（md）、左下内缩 8px、不拦截点击；浏览器检查还要求 `links=1`、`buttons=0`（`playbutton.check.ts:69-102`） | `size="md"`；`bottom: .5rem; left: .5rem; pointer-events: none`（`MediaCard.vue:88`、L156-L162）；整卡仍只有标题链接 | 静态一致；实际点击命中需浏览器确认 |

##### 需浏览器确认
- 黄色块压在浅色图片上的边界清晰度，以及墨色三角在 12px（sm）下是否仍能一眼辨认。参考注释明确说黄块在浅色图上边界不清楚，靠三角识别（`PlayButton.tsx:15-17`；设计文档 `card.md:159`），当前实现相同，需用浅色封面截图确认观感。
- forced-colors（Windows 高对比度）下当前多出的 1px `ButtonText` 边框是否显得过重；参考没有这条边框，需截图对比。
- MediaCard 的 `:deep(img), :deep(svg), :deep(video)` 是后代选择器（`MediaCard.vue:141-148`），会命中 PlayMark 的三角；当前 `.ef-play-mark[data-size] svg` 特异性更高，构建后的 `dist/styles.css` 中三角预期为 16px，但仍建议在浏览器里确认实际计算尺寸，防止父级规则在后续重构中把三角拉成 100%。
- 暗色封面、反色主题和 320px 窄屏下，恒定的黄底/墨色三角是否仍符合视觉预期；参考的故事 `OnDarkCover` 和 `narrow.check.ts` 覆盖了这些场景，但未在本机启动 Storybook 截图。

##### 复核
- 已检查的变体/状态：`sm`/`md`/`lg` 与默认 `md`；亮色/暗色 token；反色主题；forced-colors；独立使用与 MediaCard `video` 场景；`aria-hidden`；`pointer-events`；运行时 `class`/`style`/`id`/`data-*` 透传；构建后 CSS 的尺寸规则与选择器特异性；演示与测试文件；`node scripts/audit.mjs`。
- 未覆盖：实际浏览器截图和 computed style（按要求未启动服务）；Web Components `<ef-play-mark>` 包装下的属性/事件透传；参考 Storybook 的运行时；真实 Windows 高对比度设备；消费者自定义 `--ef-action` / `--ef-radius-xs` 或额外 class 的视觉结果；打印/缩放。
- 备注：外部手动传 `data-size` 时，当前 Vue fallthrough 会覆盖模板里的 `data-size`（参考在 `{...props}` 之后写 `data-size`，不会被覆盖）；这是只有手动写 `data-size` 才会遇到的边界，不计入上表。演示页共享 PlayButton 的 `.row` 间距为 1.25rem（20px），参考 Mark 故事用 `gap-6`（24px），属演示页排版差异，不影响组件本体。


</details>

<a id="audit-display-rollingnumber"></a>

### display / RollingNumber

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/RollingNumber.md`

<details>
<summary>展开 RollingNumber 的完整审计</summary>

#### RollingNumber

##### 结论
- 参考对应：`packages/ui/src/components/rolling-number/RollingNumber.tsx`、`RollingNumber.test.tsx`、`apps/docs/stories/RollingNumber.stories.tsx`、`apps/docs/browser-checks/motion.check.ts:1414-1528`（清单未列，但确有此专项检查）、设计文档 `docs/design/components/data-display.md:192-210`。
- 总体差距：轻微
- 一句话：组件本体是逐行对齐的移植——0→终值、cubic ease-out、600ms、进视口只滚一次、终值占宽、读屏只读终值、打印与减少动态效果都一致；可见差距只在演示少了 DataRow 场景，另有根 ref、nowrap 与测试覆盖三项外围偏差。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 演示缺少“放进数据行带”的场景 | 故事 `RollingNumber.stories.tsx:79-109` 的 `InDataRow`：用 `DataRowList` 包两条 `DataRow`，`value={<RollingNumber value={1280} />}`，注释明确说“当前值是靠右排的，数字从右边往左长，位置由终值占着”。 | `RollingNumber.demo.vue:7-9` 只引了 `Button`、`RollingNumber`、`Stat`；`19-73` 只有 Playground、入场动画、小数/负数/百分比/千分位、不滚四节，没有 DataRow。 | 演示站看不到“右对齐 + 终值占宽 + 单位和增量签不动”这个最关键的集成场景；该场景的宽度回归没有可看样例。 | 轻微 |
| 2 | 根元素的 ref 不转发 | `RollingNumber.tsx:12` 继承 `ComponentProps<"span">`，`:64-65` 接收 `ref` 和 `...props`，`:110` 用 `mergeRefs` 把 ref 合到根 `<span>`；测试 `RollingNumber.test.tsx:155-171` 断言 ref 就是根元素，且 `className`/`data-testid` 也落在根上。 | `RollingNumber.vue:17-27` 只声明 `value` / `format` / `animate`，没有 `defineExpose` 或 `useAttrs`；模板根 `<span>` 在 `144-158`。Vue 的默认透传会让 `class`、`data-*`、`aria-*`、事件落到根上，但组件上的 `ref` 得到的是组件实例。 | 从 React 直译过来、通过 ref 量根节点宽度或聚焦根节点的代码不会拿到 `HTMLSpanElement`；Vue 里要改写成 `$el`。纯视觉无影响。 | 轻微 |
| 3 | 滚动层多了一条 `white-space: nowrap` | `RollingNumber.tsx:119` 的滚动层只有 `aria-hidden="true" className="absolute inset-0 print:hidden"`，没有 nowrap，溢出时会按容器宽度换行。 | `RollingNumber.vue:167-171` 的 `.ef-rolling-number__moving` 增加 `white-space: nowrap`。 | 默认 `en-US` 数字格式下，中间值（0→终值）不会比终值宽，两者完全一致；只有自定义 `format` 让中间串比终值更长（如带长单位/固定宽字符串）时，参考会在终值宽度内换行，当前会横向溢出。极端场景才有差别。 | 轻微 |
| 4 | 核心行为没有测试或浏览器检查兜底 | `RollingNumber.test.tsx:79-88` 用 `stubInView` 断言“没进视口停在 0，进了才滚”；`:90-97` 中途小数位；`:99-109` 每帧 `format`；`:111-119` 负数往下滚；`:140-146` 值变更不重滚；`:148-153` SSR；`:155-171` 属性/ref。`motion.check.ts:1414-1528` 还断言至少 3 帧、只增不减、滚动中根宽和整个 Stat 尺寸不变、滚完只剩终值、滚回不重播、减动态不滚。 | `RollingNumber.test.ts:30、61、78、126` 一律把 `IntersectionObserver` 设成 `undefined`，等于永远“已在视口”，没有测试进视口门控；没有 SSR 测试；`102-116` 只测 `animate=false` 时的小数和 format，没有滚动中的小数/format/负数方向；没有对应浏览器检查。 | 当前实现本身与参考一致，用户暂时看不到差异；但“进视口才滚、只滚一次、滚时宽度不变”这三条核心承诺没有自动化保护，回归会直接变成用户可见的错误。 | 轻微 |

补充：演示内容另有一处无害差异——参考 `Static` 继承 meta 的 `value: 1280`，当前 `RollingNumber.demo.vue:70` 用 96；只影响示例数字，不影响“不滚”的语义。

##### 需浏览器确认

- 滚动层与终值的逐字基线/字宽：两边结构同为 `absolute inset-0` 叠在透明的终值上，但真实字体（Space Grotesk 与中文回退）下是否完全重合，静态只能确认盒模型，需在 Stat 和裸用两种场景各截一帧。
- DataRow 右对齐场景：当前 demo 没有这个场景，无法截图；需先补 story，再确认数字从右往左长、单位与 `+6%` 增量签完全不动（参考 `motion.check.ts:1494-1501` 的断言口径）。
- 自定义 `format` 返回比终值更长的中间串时，当前 `nowrap` 的横向溢出与参考换行哪个可接受；默认数字格式不触发。
- 打印预览与系统“减少动态效果”运行中切换：静态已确认最终值可见、滚动层移除，但打印 PDF 与运行时切换的系统设置建议各实测一次（当前监听 `change`，逻辑上与参考一致）。

##### 复核

- 已检查的变体/状态：Playground 1280；入场动画与“重播”重挂；小数 42.5；负数 -320 / -3200；百分比 0.86；千分位 1280640；`animate=false`；进视口前、滚动中、滚完；值变更；减少动态效果；打印样式；SSR/注水；`class`/`data-*` 透传；原生 `<ef-rolling-number>` 入口。
- 无差距项：
  - 动画：`decelerate = 1-(1-p)^3`（参考 `RollingNumber.tsx:36`，当前 `RollingNumber.vue:40`）、600ms、逐帧 `toFixed`、只滚一次，完全一致；当前读取 `--ef-duration-slower`（`_tokens.scss:316`，600ms），对应参考 `--duration-slower`（`theme.css:369`，600ms），前缀改名是项目约定。
  - 宽度与排版：终值始终在流内占宽、滚动层绝对定位叠放（参考 `:115-122`，当前 `:151-157`），`display:inline-block` 只在滚动时加（参考 `:112`，当前 `:162-165`）；字体、字号、字重、行高、`tabular-nums` 都由所在容器给，参考故事 `:12-16` 的 `font-tech text-4xl font-medium tabular-nums` 与当前 demo `:97-104` 对齐；Stat 内部当前也有 `@include tabular`（`Stat.vue:107-115`、`_mixins.scss:164-167`）。
  - ARIA：终值不设 `aria-hidden`，滚动层 `aria-hidden="true"`，读屏只读终值；两边都没有 `aria-live`。`data-rolling` 的有无与值（`""`）一致。
  - 打印：终值 `opacity:1`、滚动层 `display:none`（参考 `:115、119`，当前 `:178-185`）。
  - 减少动态效果：不产生滚动层，直接终值（参考 `:82-85`、`useReducedMotion.ts:24-25`，当前 `:105-116`）。
  - 图标、颜色、圆角、阴影、尺寸 props：两边都没有，纯继承上下文；没有可差异项。
  - 切换/交互：组件没有可切换状态、键盘或指针交互，只有 `animate` 布尔开关；这部分无差异。
- 实现差异（无可见影响）：参考在 `!rolling` 时通过 `useInView({disabled:!rolling})` 不创建观察器（`:86-88`、`useInView.ts:21-23`），当前 `onMounted` 无条件 `observe`（`:118-134`），`animate=false`/减动态下多一个观察器；当前根元素恒有 `.ef-rolling-number` 类（`:144-147`），该类本身无样式；参考根 class 只在滚动时加 `relative inline-block`。
- 共同限制（与参考一致，不计差距）：滚动中框选/复制会同时拿到终值与滚动值两份文本；数值变化没有 live region 播报；没有焦点、悬停或键盘行为。
- 未覆盖：真实浏览器像素截图；Storybook args 控件（Vue 演示站没有等价控件）；DataRow 实际右对齐场景；RTL 与超长数字；原生 Web Component 入口里 `format` 函数属性的设置；运行时切换 `prefers-reduced-motion` 的浏览器实测；打印 PDF。


</details>

<a id="audit-display-schedule"></a>

### display / Schedule

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 6 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/Schedule.md`

<details>
<summary>展开 Schedule 的完整审计</summary>

#### Schedule

##### 结论
- 参考对应：`reference-endfield/packages/ui/src/components/schedule/Schedule.tsx`（`Schedule` 76-264、`ScheduleTrack` 266-329、`ScheduleItem` 331-461），故事 `apps/docs/stories/Schedule.stories.tsx`，浏览器检查 `apps/docs/browser-checks/schedule.check.ts`；当前 `src/components/display/Schedule.vue`（日期锚视觉还依赖 `Tag.vue`）。
- 总体差距：轻微
- 一句话：父组件的时间轴、日期锚、今日线、空档斜纹、横向滚动、冻结竖轨和 ARIA 与参考基本逐项一致；确认的可见差异只有打印时装饰层没有随参考一起隐藏，其余是演示、类型和测试覆盖的次要缺口。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 打印时仍保留空档斜纹和锚点引线 | `lib/decor.ts:1-6` 的装饰类含 `print:hidden`；`Schedule.tsx:164-171` 的空档和 `173-189` 的引线都用 `decor`；`248` 的今日线另加 `print:hidden` | `Schedule.vue:347-356` 只在 `forced-colors` 下隐藏空档和引线；`358-362` 的 `@media print` 只隐藏 `.ef-schedule__today`，`.ef-schedule__gap` / `.ef-schedule__guide` 没有打印规则 | 打印排期时，日期下方会多出整幅斜纹和从每个日期锚落下的虚线；参考打印输出只保留轴、竖轨和条目。开启“打印背景图”时墨色更重 | 轻微 |
| 2 | 演示的窄容器变体没有复刻参考的密度和轨道数 | `Schedule.stories.tsx:199-209` 的 `Narrow` 用 `max-w-sm`（24rem）包住完整 Playground；`71-72` 用默认 `dayWidth: 32`；`8-61` 是三条轨、七个条目 | `Schedule.demo.vue:133-148` 同样用 `max-width: 24rem`，但传了 `:day-width="40"`，且只放两条轨、三个条目，没有系统类条目 | 演示中可见天数更少、只有两层轨，无法对照参考在窄容器里的三轨、多行重叠和系统条目的滚动效果；组件本身仍可横向滚动 | 轻微 |
| 3 | 链接与换色故事少演示了自定义链接和参考的青色竖轨 | `Schedule.stories.tsx:154-197`：第一条轨用 `[--track-color:var(--color-region)] [--track-ink:var(--color-neutral-900)]`（`theme.css:277` 为 `#06a2a2`）；第二条条目用 `render={<RouterLink to="/survey/south" />}` | `Schedule.demo.vue:99-131`：第一条轨改用 `--ef-action`（黄色）和 `--ef-ink`；两个测绘条目都用 `href`，没有用 `as` 传路由链接组件；系统条目用 `href` | 演示看不到参考的青绿色竖轨，也看不到 `as` 自定义路由链接的实际渲染；复制演示的使用方可能不知道 `as` 这条路 | 轻微 |
| 4 | 演示的轨道图标语义与参考不同 | `Schedule.stories.tsx:8-10` 引入 `RouteIcon` / `CrateIcon` / `SlidersIcon`，并在 `10`、`33`、`47` 分别用于测绘、补给、系统轨；图标尺寸由 `Schedule.tsx:311` 锁成 1rem | `Schedule.demo.vue:9-11` 改用 `Crosshair` / `Menu` / `TriangleRight`，在 `24`、`36`、`41` 等位置使用；补给轨是一个向右的三角。尺寸仍为 1rem（`ScheduleTrack.vue:66-81`） | 补给轨的三角更像“播放/下一个”，不是参考的箱子语义；演示里竖轨图标的形状和识别度与参考不一致 | 轻微 |
| 5 | 浏览器检查里的滚动、冻结、主题和焦点行为没有对应测试 | `schedule.check.ts:117-154` 验证不溢出时无 `role`/`tabindex`、窄容器是带名称的可聚焦区域、内部滚动但页面不滚；`156-188` 验证滚过去后竖轨贴左、压在上层、底色不透明；`190-225` 验证链接条目焦点环为 2px 且点条目任何位置都命中链接；`227-246` 验证亮暗主题斜纹都在、系统类条目底色相同 | `Schedule.test.ts:232-245` 只断言 `role` / `aria-label` / `tabindex` / `data-overflowing`，没有断实际 `scrollWidth` 或页面不滚；`224-230` 只断言竖轨 `aria-hidden` 和文字；`207-222` 只断言链接 `href`；`166-177` 只断言条目变体和类型标签；没有 `position: sticky` 命中测试、主题斜纹 / 系统底色、焦点环或整卡点击 | 冻结竖轨错位、透明、页面被撑出横向滚动、暗色主题斜纹消失、焦点环缺失或只有名称可点等问题不会被现有测试发现。其中焦点环和整卡点击属于 `ScheduleItem`，但参考是在同一份排期浏览器检查里锁住的 | 轻微 |
| 6 | 公开 Props 类型没有并入 `div` 原生属性 | `Schedule.tsx:35-60` 用 `Omit<ComponentProps<"div">, "aria-label"> & {…}`，`id`、`data-*`、`aria-*`、事件等都在类型里 | `Schedule.vue:35-52` 只声明 `label` / `start` / `end` / `anchors` / `today` / `dayWidth` / `locale` / `describeRange`；Vue 运行时 attrs 仍能透传，但导出的 `ScheduleProps` 没有这些原生属性 | 普通 SFC 模板不受影响；TSX / `h()` 使用方传 `id`、`data-*`、`aria-*` 或事件时类型不如参考完整，需要额外断言或绕过 | 轻微 |

##### 需浏览器确认
- 窄容器（24rem）与 900px 窄屏：当前 `role="region"` 是否真的内部滚动、页面是否完全不出现横向滚动；两根竖轨滚动后是否都贴左、压在条目上且底色完全遮住滚过去的文字。
- 轴内文字的实际垂直位置：日期锚是 20px 高的 `Tag`，日号是 10px 数字，轴条高 2rem；核对 `10.01` 这类日期块压到下一格时是否遮住正确的日号，首尾日期锚是否被裁切。
- 亮色、暗色、反色三种主题：空档斜纹是否都可见、系统类条目底色是否在两个主题下完全一致、今日线 2px 黄色是否压在条目之上；当前换色演示用黄色行动色，参考用青色地区色，需对比实际色差。
- 强制色模式：空档/引线应整体消失，今日线应变成 `Highlight`，滚动区域焦点环仍可见。
- 打印预览：当前空档斜纹和锚点引线是否真的出现在纸面/PDF；参考会隐藏这两层，只保留轴、竖轨和条目。
- 键盘聚焦滚动区域时 2px 内嵌焦点环是否清晰；链接条目聚焦时 2px 焦点环是否画在整个条目上，点击条目右下角是否触发链接（当前测试只验证 `href`，未验证这两点）。
- 排版核对：参考日号来自 `Schedule.tsx:229-235` 的 `text-micro`（`theme.css:315-316`，行高 1），当前 `Schedule.vue:316-322` 只设字号、继承 1.5；日期块参考 `Tag.tsx:56` 的 `leading-none`，当前 `Tag.vue:55` 是 1.4。两者都在固定高度内居中，静态计算基线不变，需截图确认没有肉眼可见的上下偏移。

##### 复核
- 已检查的变体/状态：Playground、Anchors、AcrossMonths、Overlapping、LinksAndColor、Narrow；默认日期锚与自定义日期锚；今日在范围内、范围外、未传；跨月裁切；单日条目；整条在范围外；同轨重叠；亮/暗/反色/强制色/打印；正常宽度与 24rem 窄容器；溢出前后的 `role` / `tabindex` / `aria-label`；滚动测量阈值；空档、引线、今日线的层级；竖轨、轴、日期块、日号、条目区域的尺寸与间距。
- 已确认对齐：竖轨 3rem、每日最小宽度 32px、轴条 2rem、轴与轨之间的 4px 表面色缝、条目行高 3rem、轨道间距与顶部内边距 0.25rem、今日线 2px、引线 1px 虚线、网格 `minmax(dayWidth, 1fr)`、日期锚 `MM.DD` 文本、轴/装饰层的 `aria-hidden`、非溢出时内层 `role="group"`、溢出时外层 `role="region"` 且 `tabindex="0"`、2px 内嵌焦点环、`scrollWidth > clientWidth + 1` 的测量条件；父组件没有图标、过渡或关键帧，参考也没有，因此动效维度无差距。
- 未覆盖：真实浏览器像素对比、Storybook 运行、打印预览、读屏软件实际朗读、原生 Web Components 入口；`ScheduleTrack` 的图标/竖轨细节和 `ScheduleItem` 的名称字重、媒体、链接焦点等由各自组件的报告继续核对。


</details>

<a id="audit-display-scheduleitem"></a>

### display / ScheduleItem

- 总体：**中等**
- 差距：0 严重 / 2 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/ScheduleItem.md`

<details>
<summary>展开 ScheduleItem 的完整审计</summary>

#### ScheduleItem

##### 结论
- 参考对应：`packages/ui/src/components/schedule/Schedule.tsx:331-461` 的 `ScheduleItem`；故事 `apps/docs/stories/Schedule.stories.tsx:8-60`、`:153-197`；浏览器检查 `apps/docs/browser-checks/schedule.check.ts:100-115`、`:190-225`。当前实现：`src/components/display/ScheduleItem.vue`。
- 总体差距：中等。
- 一句话：条目骨架、位置/裁切、尺寸、颜色、媒体装饰、焦点环和 ARIA 基本对齐；系统类字重、长链接省略号、路由链接接入仍有可见差距，`type` 的插槽/空值判断还有两个边角。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | `system` 条目名称缺少 500 字重 | `Schedule.tsx:451`：`<span className="min-w-0 truncate font-medium">{name}</span>`；`font-medium` = 500。banner 标题也用了 `font-medium`（`Schedule.tsx:436`）。 | `ScheduleItem.vue:171-178` 的 system 规则只设置对齐、间距、底色、右内边距和字色；`:209-215` 的 `.ef-schedule-item__name` 没有 `font-weight`。只有 banner 的 `.ef-schedule-item__title` 在 `:206` 设了 500。 | 系统类条目的名称比参考更细，和 banner 标题的字重层级不一致；参考期望值 500，当前实际 400。 | 轻微 |
| 2 | 链接形态的长名称失去省略号 | `Schedule.tsx:436-437` 把名称放进 `truncate` 的 span；链接由 `LinkElement` 渲染（`:390-401`），没有改成块级；system 分支同样使用 `truncate`（`:451`）。 | `.ef-schedule-item__name`（`ScheduleItem.vue:209-215`）在父级做 `text-overflow: ellipsis`，但 `.ef-schedule-item__link`（`:218-228`）设了 `display: block`。父级的 ellipsis 不作用于块级子元素里的文本。 | 带 `href`/`as` 的长标题被直接裁断，不显示“…”；同样文本不带链接时能正常省略。banner 和 system 两种条目都受影响。 | 中等 |
| 3 | 路由链接只能通过 `as` 注入 `href`，不能保留组件自己的 `to` | `Schedule.tsx:353-354` 的 `render?: LinkRender`；`:390-401` 把 `render` 交给 `LinkElement`；`LinkElement.tsx:12-23` 说明类名和事件合并、其余属性以传入元素自己写的为准；故事 `Schedule.stories.tsx:176-182` 用 `render={<RouterLink to="/survey/south" />}`。 | `ScheduleItem.vue:34-35` 的 `as?: string` 或组件；`:76-77` 选择标签；`:97-105`、`:119-130` 只给组件传 `href`、`target`、`rel`。真实 `vue-router` 的 `RouterLink` 需要 `to`；当前测试 `Schedule.test.ts:207-222` 用的是自己写的、以 `href` 为 prop 的假 RouterLink，掩盖了这一点。 | 把条目接到真实路由库时 `to` 丢失，可能退化为普通锚点或没有目标；参考的 `render` 能保留传入元素自己的 props 和事件。 | 中等 |
| 4 | `#type` 纯文本插槽被隐藏 | `Schedule.tsx:439-443` 直接渲染 `{type}`，文本节点也能显示。 | `ScheduleItem.vue:111-113` 用 `<Tag><slot name="type">…</slot></Tag>`；`:236-238` 的 `:not(:has(> *))` 只统计元素子节点。`<template #type>限时</template>` 只产生文本节点，于是整块 `display: none`。 | 用插槽写类型标签时标签静默消失；用 `type` prop 时因为 fallback 是 `<span>`，正常。`media` 槽的纯文本内容同样会被 `:has(> *)` 判空。 | 轻微 |
| 5 | 空字符串或 `null` 的 `type` 留下空白标签 | `Schedule.tsx:439` 用 `{type && …}`，空值不渲染 Tag。 | `ScheduleItem.vue:112` 用 `v-if="type !== undefined"`；`""`/`null` 会渲染一个空 `<span>`，`:236-238` 看到元素子节点后保留 Tag，成为一个 20px 高的空描边块。 | 右上角出现空白小方块；参考没有这个块。 | 轻微 |
| 6 | 外部 `class` 不能覆盖内置 padding/背景 | `Schedule.tsx:413-424` 把 `className` 放在 `cn(…)` 最后；`lib/cn.ts:35-37` 用 tailwind-merge，冲突的工具类由外部覆盖。 | `ScheduleItem.vue:87` 只有静态 class；banner/system 的 padding 和背景在 scoped 规则 `:163-178`，编译后带 `[data-variant]` 和 scope 属性，特异性高于消费方单个 class。 | 消费方按参考习惯用工具类覆盖内边距/背景时不会生效，只能用内联 style 或更高特异性选择器；条目的局部换肤能力弱于参考。 | 轻微 |
| 7 | `onClick` 的落点不同 | `Schedule.tsx:355` 声明 `onClick`，`:396` 只把它传给链接元素；非链接条目不挂点击处理，处理器的 `currentTarget` 是链接。 | `ScheduleItem.vue` 没有声明 `onClick`；`@click` 作为未声明监听器落到根 `<li>`（`:81-88`），非链接条目也会触发，`currentTarget` 是 `<li>`。 | 给条目挂分析/选中处理器时，非链接条目的整块区域也会触发；依赖 `currentTarget` 判断链接的代码行为与参考不同。当前更宽松，但不是参考语义。 | 轻微 |

##### 已对齐（抽查）

| 项目 | 参考值 | 当前值 |
|------|--------|--------|
| banner 名称块高度 | `h-6` = 1.5rem（`Schedule.tsx:436`） | 1.5rem（`ScheduleItem.vue:199`） |
| 类型签尺寸 | `size="sm"`：1.25rem 高、0.375rem 横向内边距（`Tag.tsx` 的 `sizeClass.sm`） | 1.25rem、0.375rem（`Tag.vue:59`） |
| 类型签隐藏阈值 | `@max-[10rem]`（`Schedule.tsx:440`） | 同为 10rem；`@container (max-width: 10rem)`（`ScheduleItem.vue:258-262`），恰好 160px 的包含关系见下 |
| banner 内边距 / 间距 | `p-2` / `gap-2` = 0.5rem（`:420`） | 0.5rem / 0.5rem（`:163-169`） |
| system 内边距 / 间距 | `pr-2` / `gap-2`；无左内边距（`:422`） | 0.5rem / 0.5rem；无左内边距（`:171-178`） |
| 系统侧签 / 虚线 | `w-1.5`；`min-w-4 flex-1`（`:449`、`:454`） | 0.375rem；1rem + flex 1（`:240-251`） |
| 链接点击范围 | `after:absolute after:inset-0`（`:398`） | `::after` 绝对定位铺满（`:224-228`） |
| 焦点环 | 2px，offset -2，`outline-focus`（`:416`） | 2px，offset -2，`var(--ef-focus)`（`:152-155`） |
| 强制颜色边框 | 1px `CanvasText`（`:418`） | 1px `CanvasText`（`:158-160`） |
| 方位/裁切 | `gridColumn: from / to`，裁到范围内，范围外不画（`:379-386`） | 同一算法（`:51-69`） |
| 读屏日期 | `，10月3日至10月12日`（`:458`） | 同一格式（`:71-73`、`:135`） |
| 装饰属性 | media、侧签、虚线均 `aria-hidden`（`:429-431`、`:447-455`） | 同样 `aria-hidden`（`:91`、`:117`、`:131`） |
| 暗色/亮色 | 系统条目固定 `bg-control` / `text-on-control`（`:422`） | 同样使用不随主题翻转的 control 令牌（`_tokens.scss:52-55`、`:132-135`） |

##### 需浏览器确认
- **长链接标题的裁切形态**：静态 CSS 可判定父级 `text-overflow` 不作用于块级 `<a>` 内的文本，但仍建议在 `LinksAndColor` 故事里把标题临时改长，确认是否完全无“…”以及裁切是否切在字形中间。不修改组件源码。
- **`#type` 纯文本插槽 / `type=""`**：当前 demo 和测试都只用 `type` prop，没有覆盖槽位和空串；需要在临时演示页确认标签消失/空白块的实际表现。
- **真实 `vue-router` 的 `RouterLink`**：需要带路由的宿主项目验证 `to` 是否丢失；组件库 demo 没有 vue-router 依赖，本次不启动服务。
- **160px 容器边界**：参考 `@max-[10rem]` 的编译结果与当前 `max-width: 10rem` 在“恰好 160px”时可能一个包含、一个不包含；需在浏览器里把容器卡到 160px 看类型签是否显示。
- **暗色 / `forced-colors` 实际渲染**：令牌静态一致，但名称块、类型签、系统条目的实际对比度和系统色边框仍需截图确认；参考仓库没有随附该故事的截图。

##### 复核
- 已检查的变体/状态：banner 与 system；有/无 `media`；有/无 `type`；`href` 普通链接；`as` 组件链接；两端越界裁切；完全在范围外；单日条目；跨月；同轨重叠（父级网格）；亮色/暗色令牌；`forced-colors`；容器宽度 ≤10rem；`focus-visible` 焦点环；整块点击；键盘 Tab；media/侧签/虚线的 `aria-hidden`；读屏日期；variant 切换。
- 动效：参考与当前均无 `transition`、`animation` 或关键帧；条目出现/消失和 variant 切换都是瞬时替换，本项无差距。
- 图标：条目自身没有图标；`media` 是装饰层，`type` 是文本 Tag，均与参考一致（类目竖轨图标属于 `ScheduleTrack`，不在本条审计内）。
- 未覆盖：像素级截图对比；真实 vue-router 集成；不支持 `:has` / 容器查询的旧浏览器；打印和 RTL；消费方 class 覆盖的真实工程验证；现有测试未覆盖长链接、`#type` 槽位、空 `type` 和真实 RouterLink。


</details>

<a id="audit-display-scheduletrack"></a>

### display / ScheduleTrack

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 7 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/ScheduleTrack.md`

<details>
<summary>展开 ScheduleTrack 的完整审计</summary>

#### ScheduleTrack

##### 结论
- 参考对应：`reference-endfield/packages/ui/src/components/schedule/Schedule.tsx:266-329` 的 `ScheduleTrack`；故事 `apps/docs/stories/Schedule.stories.tsx:8-62`、`:153-197`；浏览器检查 `apps/docs/browser-checks/schedule.check.ts:156-188`；设计规格 `docs/design/components/data-display.md:390`、`:423`。当前实现：`src/components/display/ScheduleTrack.vue`。
- 总体差距：轻微。
- 一句话：竖轨的 48px 宽、4px 表面色缝、16px 图标、12px/500/0.05em 竖排标签、3rem 行高/4px 行距、sticky 冻结和 ARIA 都与参考逐项一致；实际差距集中在 class 换色被 scoped 特异性挡住、纯文本图标被 `:has(> *)` 判空、公开 API 面较窄，以及演示和测试覆盖。

##### 参考能力
- 结构：`<section aria-label>` 是一条以类目命名的区域，里面是 `<div aria-hidden>` 竖轨和 `<ul>` 列表；竖轨含 16px 图标和竖排标签。
- 尺寸：竖轨 `w-12` = 3rem，右侧 4px `--schedule-surface` 缝，上下 `py-2` = 0.5rem，图标与标签 `gap-2` = 0.5rem；列表 `min-h-12`、`auto-rows-[3rem]`、`gap-y-1`。
- 排版：标签 `text-xs`、`leading-none`、`font-medium`、`tracking-label`、`[writing-mode:vertical-rl]`。
- 交互：竖轨 `sticky left-0 z-3`，底色不透明；类目换色通过 `--track-color` / `--track-ink`。
- 动效/切换：没有 transition、animation 或状态切换；条目出现/消失是瞬时替换。
- 键盘/ARIA：竖轨本身不可聚焦；section 用 `label` 命名，竖轨 `aria-hidden`；横向滚动由父级 `Schedule` 处理。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 按参考写法用 class 换竖轨颜色不生效 | `Schedule.tsx:295-298` 把 `className` 放在 `cn("flex [--track-color:var(--ef-surface-inverse)] [--track-ink:var(--ef-ink-inverse)]", className)` 最后；故事 `Schedule.stories.tsx:163-167` 直接用 `className="[--track-color:var(--color-region)] [--track-ink:var(--color-neutral-900)]"`；设计规格 `data-display.md:423` 也要求这样换色 | `ScheduleTrack.vue:43-47` 把默认变量写在 `.ef-schedule-track` 上；构建后是 `dist/styles.css` 里的 `.ef-schedule-track[data-v-…]{--track-color:…;--track-ink:…}`（本次构建为 `data-v-b12f4558`），特异性 (0,2,0)。消费方单个 class / Tailwind 任意属性 (0,1,0) 会被它压住；当前演示用内联 `:style`（`Schedule.demo.vue:102-105`）绕开 | 按参考故事/设计文档迁移时，`class="[--track-color:…]"` 静默无效，竖轨仍是默认反转色；默认外观不受影响，内联 style 或更高特异性选择器仍可用 | 轻微 |
| 2 | 公开 API 面比参考窄：没有 `icon` prop，Props 也未并入 `section` 原生属性 | `Schedule.tsx:266-276`：`Omit<ComponentProps<"section">, "aria-label"> & { label: string; icon?: ReactNode }`；`:310-314` 直接渲染 `icon` | `ScheduleTrack.vue:12-15` 只声明 `label`；生成的 `dist/components/display/ScheduleTrack.d.ts:1-11` 只有 `label`、`icon` 插槽和默认插槽。运行时 `id` / `data-*` / `aria-*` / 事件仍靠 Vue fallthrough 落到 section；`icon` 作为未声明 prop 会变成一个无效的 `icon` 属性 | `<ScheduleTrack label="测绘" :icon="RouteIcon" />` 不会显示图标，只会在 section 上留下无意义的 `icon` 属性；TSX 使用者的 `id`、`data-*`、`aria-*`、事件不在 `ScheduleTrackProps` 里，原生自定义元素仍能靠 attribute 传入但没有类型提示。按本项目插槽约定写 `#icon` 时视觉等价 | 轻微 |
| 3 | 纯文本 / emoji 图标被 `:has(> *)` 判空隐藏 | `Schedule.tsx:310-314` 用 `{icon && …}`，`icon` 是 `ReactNode`，文本节点也能显示 | `ScheduleTrack.vue:30-32` 固定渲染图标容器，`:75-77` 用 `:not(:has(> *))` 收起；`*` 只匹配元素，不匹配文本节点。用 SSR 渲染 `icon: () => "★"` 时，容器里只有一个文本节点，选择器不会命中 | 用 `<template #icon>★</template>` 或 emoji 作图标时，图标被静默隐藏；SVG / 组件图标正常。和 `ScheduleItem` 的 `#type` 纯文本插槽属于同一类边角 | 轻微 |
| 4 | 演示的换色竖轨在暗色下对比度不足，且用了与参考不同的令牌 | 故事 `Schedule.stories.tsx:163-167` 用 `--color-region`（#06a2a2）配固定的 `--color-neutral-900`（#191919），亮/暗主题下对比度约 5.61:1；设计规格 `data-display.md:403,423` 说竖轨可换版本主题色、其余保持中性，并给出 className 换色写法 | `Schedule.demo.vue:102-105` 用 `--track-color:var(--ef-action)`（#fffa00）配 `--track-ink:var(--ef-ink)`；暗色下 `--ef-ink` 是 #fafafa，对比度约 1.06:1（亮色约 15.85:1）。`--ef-action` 是信号黄，暗色下和焦点色同值 | 暗色演示里竖轨的标签和图标几乎看不见；演示还教给使用者一个在暗色下失效的换色配方。组件默认反转色不受影响，属于演示还原问题 | 轻微 |
| 5 | 演示图标语义和线宽与参考不一致 | 故事 `Schedule.stories.tsx:10,33,47` 分别用 `RouteIcon`、`CrateIcon`、`SlidersIcon`；`_shared/ResourceIcons.tsx:15-18,67-75` 三个都是 24 格描边图标，Route / Sliders 默认 2px，Crate 的路径把 `strokeWidth` 调到 3 | `Schedule.demo.vue:24,36,41` 用 `Crosshair`、`TriangleRight`、`Menu`；`src/icons/TriangleRight.ts:5` 是 `fill="currentColor"` 的实心三角形，另外两个是 2px 描边。当前图标库里没有 Route / Crate / Sliders 对应资产 | “补给”竖轨的实心三角形比两侧描边图标更重；“系统”的三横更像菜单而不是参考的滑杆，类目语义被削弱。只影响演示，不影响组件 API | 轻微 |
| 6 | 测试没有覆盖竖轨冻结、不透明、层级和图标槽 | `Schedule.test.tsx:232-239` 断言竖轨 `aria-hidden`、包含 label、带 `sticky` / `left-0`；`:46-56` 用 `getByRole("region", { name: "活动" })` 验证区域；`schedule.check.ts:156-188` 在窄容器里实际滚动后检查 `pinned`、`onTop`、`opaque` | `Schedule.test.ts:224-230` 只检查 `aria-hidden` 和文本，用 `section[aria-label]` 而不是 `role=region`；测试里所有 `ScheduleTrack` 都没有传 `#icon`，也没有断言 `position: sticky`、`z-index`、背景不透明或图标在竖轨内 | 竖轨冻结、压在条目上、底色不透明这些核心行为，区域角色和图标槽路径，改坏了现有测试仍会通过；属于回归保护缺口 | 轻微 |
| 7 | 标签字距硬编码，没有接参考令牌 | `Schedule.tsx:315` 用 `tracking-label`；`theme.css:342` 定义 `--tracking-label: 0.05em` | `ScheduleTrack.vue:89` 直接写 `letter-spacing: 0.05em`；当前项目没有对应的字距令牌（`_mixins.scss:155-161` 只有整体 `label` mixin，字距也是硬编码） | 当前数值与参考相同，没有可见差异；参考调整 `--tracking-label` 时当前不会跟随，令牌层会漂移 | 轻微 |

##### 已对齐（抽查）

| 项目 | 参考值 | 当前值 |
|------|--------|--------|
| 竖轨宽度 | `RAIL = "w-12"` = 3rem（`Schedule.tsx:69`、`:307`） | `width: 3rem`（`ScheduleTrack.vue:54`） |
| 竖轨与条目的缝 | `border-r-4 border-(--schedule-surface)` = 4px（`:306`） | `border-right: 4px solid var(--schedule-surface)`（`:60`） |
| 冻结 / 层级 / 不透明底 | `sticky left-0 z-3 bg-(--track-color)`（`:304`） | `position: sticky; left: 0; z-index: 3; background: var(--track-color)`（`:50-64`） |
| 竖轨内边距 / 图标标签间距 | `py-2` / `gap-2` = 0.5rem（`:304`） | `padding-block: 0.5rem` / `gap: 0.5rem`（`:58`、`:62`） |
| 图标尺寸 | `size-4`，内部 svg 也是 1rem（`:311`） | 容器 1rem × 1rem，`:deep(svg)` 强制 1rem（`:68-81`） |
| 标签字号 / 字重 / 行高 | `text-xs` 0.75rem；`font-medium` 500；`leading-none` 1（`:315`；`theme.css:317`） | `var(--ef-text-xs)`；500；1（`:86-88`） |
| 标签字距 / 方向 | `tracking-label` 0.05em；`writing-mode: vertical-rl`（`:315`；`theme.css:342`） | 0.05em；`vertical-rl`（`:89-90`） |
| 列表最小高 / 行高 / 行距 | `min-h-12` 3rem；`auto-rows-[3rem]`；`gap-y-1` 0.25rem（`:321`） | 3rem；3rem；0.25rem（`:95-103`） |
| 列表列 | `repeat(var(--schedule-days),minmax(var(--schedule-day),1fr))`（`:66`） | 同一表达式（`:99-102`） |
| 列表自动摆放 | `grid-flow-row-dense`（`:321`） | `grid-auto-flow: row dense`（`:97`） |
| ARIA | section `aria-label`、竖轨 `aria-hidden`、列表项 `<li>`（`:292-326`） | 同一结构（`:27-38`） |
| 键盘 | 竖轨不可聚焦；只有父级横向溢出时滚动区才可聚焦（`Schedule.tsx:136-140`） | 竖轨无 tabindex；父级溢出逻辑在 `Schedule.vue:170-173` |
| 动效 / 切换 | 没有 transition、animation 或状态切换 | 同样没有 |
| 默认色 | `--ef-surface-inverse` / `--ef-ink-inverse`（`:296`） | 同一对令牌（`:44-45`） |

##### 需浏览器确认
- **暗色演示的换色竖轨**：按令牌计算对比度约 1.06:1，需在亮色、暗色、反色三种主题下截图确认标签和图标是否真的不可读。
- **class 换色**：静态特异性判断单个 class 会被 `.ef-schedule-track[data-v]` 压住；需在临时页面加一个 `.my-track { --track-color: … }`，用 computed style 确认竖轨背景是否仍为默认反转色。
- **纯文本图标**：静态 `:has(> *)` 不匹配文本节点；需用临时 `#icon` 放一个文字或 emoji，确认图标容器是否被 `display: none` 收起。
- **冻结竖轨**：当前 CSS 与参考一致，但 jsdom 量不到 sticky；需在窄容器里横向滚动后用 `elementFromPoint` 确认竖轨仍贴左、压在条目上且底色不透明，可复用参考 `schedule.check.ts:156-188` 的检查方式。
- **竖排标签的像素表现**：12px / 0.05em / 1rem 图标 / 0.5rem 间距的组合在 48px 宽的竖轨内是否水平完整，图标加标签的垂直排布是否会在单行轨里顶高整条轨，需截图确认。
- **高对比模式**：竖轨是 `aria-hidden` 装饰，名字由 section 提供；强制颜色下底色、图标和 4px 缝的实际表现需确认，参考也没有专门的 forced-colors 规则。

##### 复核
- 已检查的变体/状态：有图标 / 无图标；默认反转色 / 内联 style 换色；单行 / 多行（重叠）条目；列表 dense 自动摆放；竖轨 sticky/left/z-index/背景；亮色与暗色令牌；forced-colors；section 命名与竖轨 `aria-hidden`；键盘（竖轨不聚焦）；动效/切换（无）；class/style/attrs fallthrough；SSR 输出中的空图标槽与纯文本图标。
- 结构差异说明：参考用 `icon` prop，当前按本项目 Vue 约定用 `#icon` 插槽，使用插槽时视觉等价，因此把 prop 缺失归为 API 面差距，不归为视觉差距。参考的 `className` 换色在 Vue 里被当前 scoped 默认变量挡住，这是实际行为差距。
- 独立演示/测试：`ScheduleTrack` 没有独立 `.demo.vue` / `.test.ts`，由 `Schedule.demo.vue` / `Schedule.test.ts` 覆盖；`scripts/audit.mjs:43-44` 会给出“子组件可由父组件覆盖”的提示，不阻断。现有父级测试对竖轨的覆盖见差距 6。
- 未覆盖：真实浏览器截图与像素测量；消费方构建里的 class 换色；纯文本图标的实际显示；RTL 与打印；不支持 `:has` 的旧浏览器；原生自定义元素的具名插槽升级时序；`npm test` 与浏览器检查未在本次审计中运行。


</details>

<a id="audit-display-scrollarea"></a>

### display / ScrollArea

- 总体：**中等**
- 差距：0 严重 / 1 中等 / 8 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/ScrollArea.md`

<details>
<summary>展开 ScrollArea 的完整审计</summary>

#### ScrollArea

##### 结论
- 参考对应：`packages/ui/src/components/scroll-area/ScrollArea.tsx`；故事 `apps/docs/stories/ScrollArea.stories.tsx`；浏览器检查 `apps/docs/browser-checks/scrollarea.check.ts`；令牌 `packages/ui/src/styles/theme.css`。本组件没有图标，也没有自身文字排版，所谓“排版”只涉及滚动条几何与 12px 让位。
- 总体差距：中等。
- 一句话：12px 条 / 1px 轨 / 3px 滑块、溢出才出现、12px 让位、`region` + 名称 + Tab、内嵌焦点环、双向交角和亮暗颜色都对齐；默认纵向的滑块布局盒是 0 宽，3px 线画在滚动条左缘而不是轨中央（还压到内容 1.5px），另有 ARIA、最小滑块长度、横向滚轮、按下焦点、1px 溢出边界等低严重度差异。

##### 差距

| # | 类别 | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|------|----------|----------|--------------|--------|
| 1 | 布局 / 滚动条 | 纵向滑块没有横向尺寸，3px 线未落在 1px 轨中央 | `ScrollArea.tsx:36-41`：纵向 thumb 带 `w-full`，横向带 `h-full`；`ScrollArea.tsx:31-33` 轨线在条的正中；`scrollarea.check.ts:116` 量到条宽 12px，`:118-123` 量滑块长度与顶部对齐 | `ScrollArea.vue:230-239` 只给 thumb `position: relative`，`:241-253` 只画 3px 伪元素，没有 `inline-size` / `block-size`；reka `ScrollAreaThumb.js:63-66` 同时写 `width: var(--reka-scroll-area-thumb-width)` 与 `height: var(--reka-scroll-area-thumb-height)`，而纵向的 `ScrollAreaScrollbarY.js:32` 只定义高度变量，`width` 解析为 `auto`。用同样声明的 Chromium 探针量到纵向 thumb 为 `0×80`、`::before left:0`，横向 thumb 为 `80×12`。按 12px 条计算：伪元素落在条的 `-1.5..1.5px`，1px 轨在 `5.5..6.5px`，二者相差 4.5px | 默认纵向滚动条看起来是一条贴在 12px 条左缘的细线，和居中的 1px 轨错开约 4.5px；线的最左 1.5px 越过条边界压在内容区上。拖动仍由整条 bar 接管，功能不受影响，但默认纵向样式的滚动条明显不居中 | 中等 |
| 2 | ARIA | 滚动条与交角没有 `aria-hidden` | `scrollarea.check.ts:54-56` 用 `:scope > [aria-hidden][data-orientation]` 找滚动条；`:101-102`、`:115-117`、`:154-155` 都依赖这个属性；参考使用的 Base UI `ScrollAreaScrollbar` 内置 `aria-hidden: true` | `ScrollArea.vue:148-164` 只给 `<ScrollAreaScrollbar>` 加类名，没有 `aria-hidden`；reka `ScrollAreaScrollbarImpl.js:92-105` 的根元素也没有 `aria-hidden`，实际只有 `data-orientation` 和 `data-state` | 装饰性的 12px 滚动条 div 没有按参考标记为 `aria-hidden`；实际读屏通常不会朗读空的普通 div，但 DOM/ARIA 约定与参考不一致，依赖 `[aria-hidden]` 的检查或自定义样式也不会命中 | 轻微 |
| 3 | 尺寸 / 滑块 | 最小滑块长度 18px，参考是 16px | Base UI 1.9.0 `scroll-area/constants.js`：`MIN_THUMB_SIZE = 16`；viewport 里 `Math.max(MIN_THUMB_SIZE, maxNextHeight * ratioY)` | reka `ScrollArea/utils.js:11-15` 的 `getThumbSize` 用 `Math.max(thumbSize, 18)` | 内容极长、比例很小时，当前滑块比参考长 2px；常规日志长度下两者都高于最小值，看不出差别 | 轻微 |
| 4 | 交互 / 滚轮 | 横向滚动条上的滚轮轴与参考相反 | Base UI `ScrollAreaScrollbar` 的滚轮处理：`const delta = horizontal ? event.deltaX : event.deltaY`；横向条只吃横向滚轮 | reka `ScrollAreaScrollbarVisible.js:33-42` 在横向分支里也用 `event.deltaY` 改 `scrollLeft`，完全不看 `deltaX` | 指针停在横向条上时，普通竖向滚轮会把内容横向滚走（参考不动）；触控板的横向滑动反而没有反应。只在指针压在 12px 条上时出现 | 轻微 |
| 5 | 交互 / 焦点 | 鼠标按滚动条可能把焦点从输入框带走 | Base UI `ScrollAreaScrollbar` 的 `onMouseDown` 明确 `event.preventDefault()`，源码注释为“Native scrollbars don't move focus when pressed”；参考直接使用该 Scrollbar（`ScrollArea.tsx:49-52`） | reka `ScrollAreaScrollbarImpl.js:41-62` 只处理 `pointerdown`、`setPointerCapture` 和 `webkitUserSelect`，没有阻止 `mousedown` 默认行为 | 正在输入时拖/点滚动条，焦点可能从输入框移到 `body`；参考保持焦点不动。普通滚动阅读时不易察觉 | 轻微 |
| 6 | 边界 / 溢出 | 1px 溢出时“有滚动条”和“是 region / 让位”判断不一致 | Base UI `ScrollAreaViewport` 的 `getHiddenState` 用 `clientHeight >= scrollHeight`、`clientWidth >= scrollWidth`，没有容差；参考检查 `scrollarea.check.ts:216,226` 要求溢出时同时有 bar、12px margin、`region`、`tabIndex 0` | `ScrollArea.vue:81-82` 用 `scrollHeight > clientHeight + 1` / `scrollWidth > clientWidth + 1`；reka `ScrollAreaScrollbarAuto.js:23-25` 用严格的 `offsetHeight < scrollHeight` / `offsetWidth < scrollWidth` | 内容正好多出 1px 时，reka 已经显示滚动条，但当前不设 `role="region"`、`aria-label`、`tabindex="0"`，也不加 12px 让位：条会压住内容，键盘用户也无法 Tab 进这个区域 | 轻微 |
| 7 | 高对比 | 强制色模式下多画了 1px 轨线 | `ScrollArea.tsx:58-59` 只把 thumb 的 `::before` 换成 `CanvasText`，轨线仍用普通背景色（强制色下会被系统拿掉） | `ScrollArea.vue:265-271` 把 thumb 和 bar 的 `::before` 都换成 `CanvasText` | Windows 高对比模式下，参考只剩滑块可见；当前还会出现一条 1px 的轨线。属于外观差异，不影响操作 | 轻微 |
| 8 | API / 根元素 | 不能像参考那样把 `ref` 直接挂到外框 | `ScrollArea.tsx:21-23` 的 `ref?: Ref<HTMLDivElement>` 明确给外框；`:89` 把它交给 `<BaseScrollArea.Root ref={ref}>`；`ScrollArea.test.tsx:49-66` 断言 `ref.current` 有 `max-h-64`、`width:240px` | `ScrollArea.vue:120` 只 `defineExpose({ getViewport, measure })`，没有暴露根 DOM；Vue 模板 `ref` 拿到的是组件实例，不是外框 | 依赖“根元素 ref”的布局/测量代码需要改用 `$el` 或再包一层；`viewportRef` 仍然可用。对普通使用者影响很小 | 轻微 |
| 9 | API / 时序 | `viewportRef` 回调比参考晚一拍 | `ScrollArea.tsx:98` 把 `viewportRef` 直接交给 `BaseScrollArea.Viewport`，React 在提交阶段就设置 ref | `ScrollArea.vue:88-94` 在 `onMounted` 里先 `await nextTick()`，再 `getViewport()` 并调用 `props.viewportRef` | 父组件在自己的 `onMounted` 里同步读取时可能还是 `null`；`BackToTop` 通过 `watch(target)` 重新绑定（`BackToTop.vue:68-69`）所以不受影响，但“挂载即读取”的使用方会踩到 | 轻微 |

##### 已对齐（抽查）

| 项 | 参考 | 当前 | 结论 |
|----|------|------|------|
| 滚动条 / 轨 / 滑块线宽 | `ScrollArea.tsx:31-33` 的 `w-3`、`h-3`、`w-px`；`:38,40` 的 `w-[3px]`、`h-[3px]` | `ScrollArea.vue:208-228` 的 `0.75rem`、`1px`；`:241-253` 的 `3px` | 条 12px、轨 1px、线 3px 一致；纵向滑块的横向定位见差距 1 |
| 颜色 | `ScrollArea.tsx:31-33` 轨用 `bg-line`；`:55-57` 滑块 `bg-ink-secondary`，条悬停/按下滑块变 `bg-ink` | `ScrollArea.vue:204` 轨 `var(--ef-line)`；`:236` 滑块 `var(--ef-ink-secondary)`；`:255-258` 悬停/按下 `var(--ef-ink)` | 一致 |
| 颜色过渡 | `ScrollArea.tsx:56` 的 `duration-(--duration-fast)`、`ease-standard`；`theme.css:361,366` 为 `ease` / `200ms` | `ScrollArea.vue:237` 的 `var(--ef-duration-fast)` / `var(--ef-ease-standard)`；`_tokens.scss:309,313` 同为 `ease` / `200ms` | 一致 |
| 外框布局 | `ScrollArea.tsx:94` 的 `flex min-h-0 min-w-0 flex-col text-ink` | `ScrollArea.vue:171-177` 的 `display:flex; flex-direction:column; min-block-size:0; min-inline-size:0; color:var(--ef-ink)` | 一致 |
| 溢出才出现 | `ScrollArea.tsx:96-128`：不溢出时没有 bar、不设 region、`tabIndex=-1`；检查 `:209-228` | `ScrollArea.vue:64-69`、`:139-143`；reka `ScrollAreaScrollbarAuto` 按溢出挂载 bar | 一致 |
| 12px 让位 | `ScrollArea.tsx:112-113` 的 `data-has-overflow-y:mr-3` / `data-has-overflow-x:mb-3` | `ScrollArea.vue:188-194` 的 `margin-inline-end` / `margin-block-end: 0.75rem`，由同一组溢出状态驱动 | 一致（边界见差距 6） |
| 可聚焦区域 | `ScrollArea.tsx:115-127`：可滚时 `role="region"`、`aria-label`、`tabIndex=0`；`:109` 内嵌焦点环 | `ScrollArea.vue:139-141` 同一套判断；`:183` `focus-ring-inset`（2px / -2px，`_mixins.scss:19-24`） | 一致 |
| 轴锁定 | `ScrollArea.tsx:99-106`：纵向时 `overflowX:hidden`，横向时 `overflowY:hidden` | 只渲染允许方向的 `<ScrollAreaScrollbar>`；reka `ScrollAreaViewport.js:53-55` 未启用的轴设为 `hidden` | 效果一致 |
| 双向交角 | `ScrollArea.tsx:132-134`：两个方向各一条 bar，`orientation="both"` 时渲染 Corner | `ScrollArea.vue:148-164` 同结构；reka `ScrollAreaCornerImpl.js:29-42` 写入宽高并在右下角定位 | 一致；实际交角像素需截图确认 |
| `viewportRef` | `ScrollArea.tsx:16-17,98` 交出真正滚动的元素；测试 `:69-87` 验证 `onScroll`/`id` 也落在它上面 | `ScrollArea.vue:53-56,73-75,93,117` 把除 class/style 外的 attrs 和滚动元素都交给 viewport，卸载时回调 `null` | 元素与属性分流一致；时序差异见差距 9 |
| 系统滚动条 | 参考检查 `:111` 要求 `offsetWidth-clientWidth` / `offsetHeight-clientHeight` 为 0 | reka `ScrollAreaViewport.js:73` 注入 `scrollbar-width:none`、`::-webkit-scrollbar{display:none}` | 预期一致，需浏览器复查 |
| 高度上限 | 故事 `ScrollArea.stories.tsx:86-107`：`max-h-48` 时短内容跟内容矮，长内容顶到上限；检查 `:230-241` | 外框 flex column + viewport `flex:1 1 auto`、`min-block-size:0`（`ScrollArea.vue:171-184`） | 逻辑一致 |

##### 需浏览器确认
- 真实页面/亮暗主题/125% 或 150% 缩放下，纵向 3px 滑块与 1px 轨的实际像素偏移和压内容程度（静态布局与临时 Chromium 探针已确认布局盒 0 宽，但未在真实组件页截图）。
- 亮/暗两套令牌下，滑块静止 `ink-secondary` 与条悬停 `ink` 的实际对比（参考检查 `:293-320`；当前令牌已对上）。
- Tab 聚焦滚动区时的 2px `--ef-focus` 内嵌焦点环是否被父容器裁切。
- 双向模式下两条 bar 与右下交角是否严格不重叠（参考检查 `:271-291`）。
- Windows 强制色模式下，当前多出的 1px 轨线是否真的可见（CSS 已写，需系统强制色验证）。
- 内容刚好溢出 1px 时，滚动条是否出现但 region / 12px 让位缺失。
- 指针在横向条上时竖向滚轮、横向触控板滑动分别会怎样；以及按下滚动条是否抢走输入框焦点。
- RTL：当前用逻辑属性 `margin-inline-end`，参考用物理 `mr-3`；参考的 RTL 预期本身不明确，未列入差距。

##### 复核
- 已检查的变体/状态：纵向 Playground、`max-height` 短/长、横向、双向、窄容器、`viewportRef` 读回；亮/暗颜色令牌、悬停/按下滑块、内嵌焦点环、强制色规则；`npx vitest run src/components/display/ScrollArea.test.ts` 通过 3 条。
- 未覆盖：真实浏览器截图与滚动惯性；读屏软件实测；Safari/Firefox；SSR/hydration 首帧；高频内容更新（当前额外用 `MutationObserver` 监听 `childList/subtree/characterData`，`ScrollArea.vue:104-111`，参考主要依赖尺寸观察，未做抖动实测）；RTL。
- 演示/故事覆盖：参考故事还有“面板里的长列表”和“配合回到顶部”（`ScrollArea.stories.tsx:173-231`）；当前 `ScrollArea.demo.vue` 只做到“交出真正在滚的元素”的文字读回，没有把 `BackToTop` 真正串起来。`BackToTop.vue:68-69` 会 `watch(target)`，预计可用，但演示与单测都没覆盖这个组合。
- 测试覆盖：当前 `ScrollArea.test.ts` 只有 3 条，未覆盖“不溢出时没有 bar/不占 Tab”“横向时纵向锁死”“双向两条 bar + 交角”；参考对应 6 条（`ScrollArea.test.tsx:89-172`）另有 `scrollarea.check.ts` 浏览器检查，当前项目无对应 browser check。
- 结构说明（无用户可见影响）：参考用 `BaseScrollArea.Content`，带 `role="presentation"` 与 `min-width:fit-content`（`ScrollArea.tsx:130`，Base UI 1.9.0 源码）；当前由 reka 自动生成的内层包裹 div 承担同样角色，后者仅在横向启用时加 `min-width:fit-content`。常规纵向/横向内容下裁切与滚动测量一致。
- 证据文件：`src/components/display/ScrollArea.vue`、`ScrollArea.demo.vue`、`ScrollArea.test.ts`、`navigation/BackToTop.vue`、`styles/_mixins.scss`、`styles/_tokens.scss`；参考 `ScrollArea.tsx`、`ScrollArea.test.tsx`、`scrollarea.check.ts`、`ScrollArea.stories.tsx`、`theme.css`；reka-ui 2.12.0 的 `ScrollAreaViewport.js`、`ScrollAreaScrollbarY.js`、`ScrollAreaScrollbarVisible.js`、`ScrollAreaScrollbarImpl.js`、`ScrollAreaThumb.js`、`utils.js`；Base UI 1.9.0 的 `scroll-area/constants.js`、`scroll-area/viewport/ScrollAreaViewport.js`、`scroll-area/content/ScrollAreaContent.js`、`scroll-area/scrollbar/ScrollAreaScrollbar.js`。


</details>

<a id="audit-display-sparkline"></a>

### display / Sparkline

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/Sparkline.md`

<details>
<summary>展开 Sparkline 的完整审计</summary>

#### Sparkline

##### 结论

- 参考对应：`reference-endfield/packages/ui/src/components/sparkline/Sparkline.tsx`（React + Tailwind）；故事 `apps/docs/stories/Sparkline.stories.tsx`；设计说明 `docs/design/components/data-display.md:144-161`。清单未给独立 check，额外核对了 `browser-checks/motion.check.ts:1273-1352`、`browser-checks/forced-colors.check.ts:1456-1473`、`browser-checks/narrow.check.ts:493-499` 中与 Sparkline 相关的用例。
- 总体差距：轻微。
- 一句话：几何路径、四种色调、默认 32px 通宽、ARIA、进视口只播一次都与参考一致；真正的差异是擦入的缓动/终态、高对比模式下面积保留了 75% 透明度、宽度不能像参考那样用 class 覆盖，另有 `bar` 变体与演示排版两处额外偏离。
- 组件内没有图标、文字、圆角、边框或可交互控件；这些维度两边都是“不适用”，不是缺失。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 高对比模式下面积/柱形仍是 75% 透明，参考是实色 `CanvasText` | `Sparkline.tsx:72-76` 把面积的 75% 写在 `fill-data/75` 这个 fill 颜色类上，`:70` 在 forced-colors 下用 `fill-[CanvasText]` 整体替换 fill；`forced-colors.check.ts:1456-1473` 用精确像素检查要求面积实际画成 `CanvasText`（不是 75% 混合色） | `Sparkline.vue:200-204` 用独立的 `fill-opacity: 0.75`；`:241-249` 的 forced-colors 分支只改 `fill`，没有把透明度恢复成 1 | Windows 高对比模式下面积和柱形是 75% 的 `CanvasText` 混合色，不是参考的实色；按参考检查的取样方式，这个像素会对不上，图形的对比度也略低。默认亮/暗主题不受影响 | 轻微（仅 forced-colors） |
| 2 | 擦入动效的缓动、终态和关键帧复用与参考不一致 | `Sparkline.tsx:126` 用 `animate-wipe-in [animation-duration:var(--duration-slower)] [--wipe-bleed:4px]`；`theme.css:413` 定义 `ef-wipe-in 300ms ease-out both`，`:369` 的 `--duration-slower: 600ms` 把它覆盖成 600ms；`motion.check.ts:1318-1324` 断言动画名是 `ef-wipe-in`、时长 0.6s、延迟 0s，`:1330-1336` 断言结束后四边是 `inset(-4px …)` | `Sparkline.vue:181-184` 用自定义 `ef-sparkline-wipe var(--ef-duration-slower) var(--ef-ease-standard)`，没有 `both`；`:186-197` 又复制了一份关键帧。当前项目已有全局 `ef-wipe-in`（`_tokens.scss:432-440`），`CompletionBanner.vue:119` 正是用 `ef-wipe-in … var(--ef-ease-exit) both` | 600ms 的擦入时长、方向、0 延迟和 4px bleed 都一致；但参考是 `ease-out`，当前 `--ef-ease-standard` 是 `ease`（`_tokens.scss:309`），前段速度曲线更钝。没有 `both` 使动画结束后 computed `clip-path` 回到 `none` 而不是 `inset(-4px)`；肉眼几乎看不出，但和参考的浏览器断言、项目内另一处擦入动效不一致 | 轻微 |
| 3 | 宽度不能通过使用方的 class 覆盖，参考的 `className` 可以改尺寸 | `Sparkline.tsx:98,120-128` 把 `className` 交给 `cn()`（tailwind-merge）合并；`Sparkline.test.tsx:84-93` 用 `className="h-full"` 验证默认 `h-8` 被移除，同一机制也允许 `w-*` 覆盖 `w-full` | `Sparkline.vue:165-169` 的 `.ef-sparkline { width: 100% }` 编译成带 scoped 属性的选择器，优先级高于使用方单个 `.w-32`；只有高度用 `:where(.ef-sparkline)`（`:172-174`）降了优先级。`Sparkline.test.ts:91-99` 只断言 class 字符串存在，没有量 computed width | 使用方照参考写 `class="w-32"` 时，图仍然占满父容器；要改宽必须套一层盒子或写内联样式。默认用法（外层盒子给宽度）不受影响 | 轻微 |
| 4 | `animate=false` 时仍注册 IntersectionObserver，没有复用现成的 `useInView` | `Sparkline.tsx:103` 把 `disabled: !animate` 传给 `useInView`；`hooks/useInView.ts:21-28` 在 disabled 时直接 return，不创建观察器 | `Sparkline.vue:105-124` 的 `onMounted` 无条件创建观察器，只用 `pending` / `playing`（`:102-103`）控制视觉状态；项目已有带 `disabled` 的 `composables/useInView.ts:19-63`，但 Sparkline 没有使用 | 静态图、表格里大量 `:animate="false"` 的图仍各占一个观察器和一次回调；没有视觉差异。`animate` 从 false 切到 true 时，当前因为 inView 已经为 true 会立即补播，参考要等重新观察后的回调，启动时机略早 | 信息（性能/维护） |
| 5 | 多出参考没有的 `bar` 柱形变体 | `Sparkline.tsx:6` 的 `SparklineVariant` 只有 `"area" \| "line"`；`:130-143` 只有面积和折线两个分支；设计文档 `data-display.md:150` 也只定义这两种形状；故事 `Sparkline.stories.tsx:34-50` 只有 area/line 两列 | `Sparkline.vue:6` 增加 `"bar"`；`:46-56` 生成柱形路径；`:159` 渲染 `.ef-sparkline__bars`；演示页 `Sparkline.demo.vue:37,42,53` 增加第三列和入场示例；`Sparkline.test.ts:36-41,78-84` 为柱形加了断言 | 默认不触发，纯扩展；但 API、演示和测试都多了一套参考没有的图形语言。若这是产品确认过的扩展，应补设计说明和 forced-colors 检查；否则建议移除以免偏离参考 | 信息（偏离，不是缺失） |
| 6 | 演示页矩阵的宽度和标签排版与参考故事不同 | `Sparkline.stories.tsx:20-26` 的 meta decorator 把所有故事包在 `max-w-xs`（320px）里；`:34-50` 是 `auto 1fr 1fr` 三列，列头继承 `text-sm`（14px），只有 tone 名用 `font-tech` | `Sparkline.demo.vue:129-143` 用四列、`max-width: 40rem`（640px）；`.matrix__head` 和 `.matrix__tone` 都写 `font-family: var(--ef-font-tech)` 且 `font-size: var(--ef-text-xs)`（12px） | 演示页每张图更宽、标签更小且列头也变成技术字体，整体节奏比参考松；组件本身尺寸不受影响。柱形列是差距 5 的直接结果 | 信息（仅演示） |
| 7 | `ref` 的转发语义与参考不同 | `Sparkline.tsx:99,119` 用 `mergeRefs` 把父级 ref 直接合并到 `<svg>`；`Sparkline.test.tsx:123-134` 显式验证 `ref` 等于根 SVG | `Sparkline.vue:95` 只在组件内部用 `root` 引用 SVG，模板 `:128-130`；没有 `defineExpose`，父组件写 `ref` 拿到的是组件实例，要走 `$el` 才是 SVG | 依赖 ref 直接量尺寸、取 `getAnimations()` 或聚焦 SVG 的调用方，比参考多一步 `$el`；纯展示用法无影响 | 信息 |
| 8 | 单元测试没有覆盖参考测试/浏览器检查里的高对比、ref 和动画终态 | `Sparkline.test.tsx:64-76` 验证四种 tone 的 forced-colors 类；`:95-111` 验证 pending/playing 类和 `overflow-visible`；`:113-121` 验证 `animate=false`；`:123-134` 验证 ref；`motion.check.ts:1318-1336` 进一步验证 computed 动画名、时长和结束裁切 | `Sparkline.test.ts:101-132` 只验证 `--pending` / `--playing` 两个类；`:134-142` 只验证 `animate=false` 没有这两个类；没有 forced-colors、computed animation、reduced-motion 或 ref 断言；`:91-99` 的 class 覆盖也只检查字符串 | 改坏高对比透明度、缓动/终态或 ref 转发时，现有测试仍会通过；运行时没有差异，属于回归护栏缺口 | 信息（测试） |

##### 逐项核对（已对齐）

| 维度 | 参考证据 | 当前证据 | 结果 |
|------|----------|----------|------|
| 坐标系与路径 | `Sparkline.tsx:31-63`：100 × 100、坐标保留两位、横向均分、最低点下留四分之一、y 夹在 0–100 | `Sparkline.vue:15-58` 完全相同的算法；`Sparkline.test.ts:14-34` 与 `Sparkline.test.tsx:10-31` 的期望路径逐字相同 | 一致 |
| 面积闭合 | `Sparkline.tsx:62`：`${line}L100 100L0 100Z` | `Sparkline.vue:44`：同一字符串 | 一致 |
| 折线画法 | `Sparkline.tsx:134-141`：`1.5`、`miter`、`non-scaling-stroke`、`fill="none"` | `Sparkline.vue:150-158`：同样的 `stroke-width`、`stroke-linejoin`、`vector-effect`、`fill` | 一致 |
| 默认尺寸 | `Sparkline.tsx:122`：`block h-8 w-full overflow-visible` = 32px 高、通宽、线宽不裁 | `Sparkline.vue:165-174`：`display:block`、`width:100%`、`:where` 高度 2rem、`overflow:visible` | 一致（宽度覆盖能力见差距 3） |
| 横向拉伸 | `Sparkline.tsx:111`：`preserveAspectRatio="none"` | `Sparkline.vue:131`：同一值 | 一致 |
| 色调映射 | `Sparkline.tsx:72-84`：info→`data`、danger→`alert`、accent→`accent-ink`、neutral→`ink-secondary`；面积 75% | `Sparkline.vue:200-238`：同样的四组令牌与 0.75 填充 | 一致（高对比透明度见差距 1） |
| 令牌数值 | `theme.css:276,278`、`:36/118`、`:49/129` 与当前 `_tokens.scss:256,258,33/116,46/127` 数值相同 | 当前直接使用对应 `--ef-*` 令牌 | 一致 |
| 空数据/单点 | `Sparkline.tsx:45-46` 返回 `null`；`:130` 只渲染一个空 SVG | `Sparkline.vue:27` 返回 `null`；`:144` 的 `v-if` 只留空 SVG | 一致 |
| 等值/范围 | `Sparkline.tsx:47-57`：等值画中线，超出 min/max 被夹到边 | `Sparkline.vue:29-41`：同一算法；两边测试都用 `[0,100,50]`、`[0,50,200]`、`[7,7,7]` 验证同一条路径 | 一致 |
| ARIA 装饰态 | `Sparkline.tsx:112-115`：无 label 时 `aria-hidden="true"`、无 `role`，`focusable="false"` | `Sparkline.vue:132-135`：同样输出；`Sparkline.test.ts:45-51` 验证 | 一致 |
| ARIA 命名态 | `Sparkline.tsx:112-115`：有 label 时 `role="img"` + `aria-label`，无 `aria-hidden` | `Sparkline.vue:132-135`：同一分支；`Sparkline.test.ts:53-60` 验证 | 一致 |
| data 属性 | `Sparkline.tsx:116-117`：`data-variant`、`data-tone` | `Sparkline.vue:136-137`：同名同值 | 一致 |
| 进视口触发 | `Sparkline.tsx:103-111,119`：只观察一次，进入后断开；无 IntersectionObserver 时直接显示 | `Sparkline.vue:95-124`：threshold 0、进入后 `disconnect()`、无 Observer 时 `inView = true` | 一致（`animate=false` 的观察器差异见差距 4） |
| 入场时长/方向/bleed | `Sparkline.tsx:126` + `theme.css:369,600-610`：600ms、从左到右、`--wipe-bleed:4px` | `Sparkline.vue:181-196`：600ms、从 `inset(… 100% …)` 到四边 -4px | 一致（缓动/终态见差距 2） |
| 减少动态效果 | `theme.css:705-717`：全局把 animation 压到 0.01ms、延迟归零 | `_tokens.scss:464-475`：同样的全局规则；`Sparkline.vue:251-255` 另外在 pending 时直接解除裁切 | 基本一致；当前会提前露出全图（见复核备注） |
| 高对比颜色 | `Sparkline.tsx:70-71`：面积/折线都写 `CanvasText` | `Sparkline.vue:241-249`：同样改成 `CanvasText` | 颜色一致（面积透明度见差距 1） |
| 交互/键盘/焦点 | 参考 SVG 没有 tabindex、点击或键盘处理，只是一张图 | 当前 SVG 同样没有交互属性或监听 | 一致（不适用） |
| 组件内排版/图标 | 参考组件内只有 SVG path，没有图标、文本、内边距或圆角 | 当前模板同样只有 SVG 和 path | 一致（不适用） |

##### 需浏览器确认

- 高对比模式的面积像素：静态推断当前 75% `fill-opacity` 会把 `CanvasText` 混成灰，参考检查要求纯 `CanvasText`；建议在 Chromium 的 forced-colors 模拟下截图并取样面积右下角。
- 600ms 擦入的 `ease` 与 `ease-out` 实际观感差异；代码上曲线不同，但需要并排录屏确认肉眼是否明显。
- `class="w-32"` 在真实演示站上的 computed width：scoped 选择器优先级已经能解释结果，仍建议量一次，确认没有样式层级或构建产物差异。
- 亮色、暗色、反色三种主题下四种 tone 的实际观感；令牌数值与参考一致，但反色主题的 `accent-ink` / `ink-secondary` 需要实机看一眼。
- 减少动态效果时，当前在进入视口前已经显示全图，参考仍然裁到进视口瞬间才出现；确认这种差异是否可以接受（尤其是打印、整页截图和长页面首屏）。
- 演示页矩阵在 320px（参考）与 640px（当前）下的视觉节奏，以及 12px 技术字体标签与参考 14px 正文标签的差异。
- `bar` 变体如果保留，需要产品/设计确认它属于这套图形语言，并补一条高对比和窄屏的浏览器检查。

##### 复核

- 已检查的变体/状态：`area`、`line`、`bar`；`info`、`danger`、`accent`、`neutral`；默认范围、`min`/`max`、等值、空数组、单点；有/无 `label`；`animate` 开/关；有/无 IntersectionObserver；`prefers-reduced-motion`；`forced-colors`；使用方 `class` / `style` / `data-*` / 事件透传；`ref` 语义；演示页与参考故事的排版；当前单元测试和参考测试/浏览器检查。
- 未覆盖：没有启动开发服务器或浏览器，所有视觉结论都是静态对照；没有真实滚动、重播录屏、屏幕阅读器或高对比截图；没有验证打包后在外部 Vue 项目中的 class 覆盖、SSR/水合和原生自定义元素入口。
- 备注：当前 `Sparkline.vue:251-255` 在 reduced-motion 下提前解除 pending 裁切，参考没有这条组件级规则；两种做法的最终视觉都是“直接显示完整图”，只是当前在进入视口前就已经显示出来。若按参考严格对齐，可删掉这条规则，让全局 0.01ms 规则把动画瞬间走完。


</details>

<a id="audit-display-stat"></a>

### display / Stat

- 总体：**中等**
- 差距：0 严重 / 1 中等 / 6 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/Stat.md`

<details>
<summary>展开 Stat 的完整审计</summary>

#### Stat

##### 结论
- 参考对应：`packages/ui/src/components/stat/Stat.tsx`、`packages/ui/src/components/stat/index.ts`、`apps/docs/stories/Stat.stories.tsx`；参考侧没有 Stat 的 `browser-checks`。
- 总体差距：中等
- 一句话：视觉结构、尺寸、配色、ARIA、md/lg 与 up/down 切换几乎 1:1；主要问题是 `unit`/`delta` 插槽的存在性被 `computed` 缓存，动态切换和原生晚到插槽会失效，其余是下降增量行高、label 数字特性、null 处理、类型/测试/演示间距的细节差异。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | `unit` / `delta` 插槽存在性被缓存，动态或原生晚到插槽不生效 | 参考用纯 prop 判断：`Stat.tsx:39` 的 `hasDelta = delta !== undefined && delta !== null`，`:60-62` 的 unit 也同样判断，没有插槽分支。当前文件头 `Stat.vue:17` 承诺“槽位：label / value / unit / delta，优先于同名属性”；项目 `AGENTS.md:36-37` 明确要求不要用 `$slots` 控制布局，说明原生自定义元素插槽会晚到。 | `Stat.vue:41-46`：`hasUnit = computed(() => props.unit !== undefined || !!slots.unit)`，`hasDelta` 同理；`:61`、`:65` 用这两个值决定是否渲染 `<slot>`。`useSlots()` 返回的 slots 对象不是响应式依赖，`computed` 首次求值后会缓存；当父级从“无 slot”切到“有 slot”时，即使子组件因插槽变化重渲染，`hasUnit` 仍是 false。用相同模式的 Vue 3.5.47 运行时探针验证：父级 `v-if` 打开 `#unit` 后，子级仍只渲染 `<!---->`。 | 静态插槽（首次渲染就存在）和纯 prop 用法正常；`<template v-if="...">` 动态插入 `#unit`/`#delta` 时不会出现；原生 `<ef-stat>` 的 `slot="unit"`/`slot="delta"` 晚到时存在同样风险（需原生入口实测）。 | 中等 |
| 2 | 下降增量的行高比参考少 2.1px | `Stat.tsx:65-70` 使用 `text-sm`；`theme.css:319-320` 定义 `--text-sm--line-height: 1.4`，14px × 1.4 = 19.6px。 | `Stat.vue:81-87` 给根节点设了 `line-height: 1.25`；`Stat.vue:128-134` 的 `.ef-stat__delta-down` 只设 `font-size: var(--ef-text-sm)`，没有覆盖行高，14px × 1.25 = 17.5px。 | 同一行内仍与数字/单位按 baseline 对齐；只有窄容器把 `−2%` 挤到独立一行时，该行高度少 2.1px，垂直节奏比参考紧。 | 轻微 |
| 3 | label 内的数字没有 tabular/tnum | `theme.css:306-307` 的 `--font-tech--font-feature-settings: "tnum" 1` 让所有 `font-tech` 文本（含 `Stat.tsx:47` 的 label）使用等宽数字。 | `_tokens.scss:279` 的 `--ef-font-tech` 只定义字体栈；`Stat.vue:89-95` 的 label 没有 `@include tabular`，而 value `Stat.vue:107-115` 和 down delta `:128-134` 都有。 | 纯文字 label（`TOTAL`、`采样点`）无差异；含编号的 label（如 `SAMPLE 01`）数字宽度不等，多个 Stat 并排时编号不齐。 | 轻微 |
| 4 | `null` 的 `unit` / `delta` 被当作存在 | `Stat.tsx:39` 同时排除 `undefined` 和 `null`；`:60` 的 unit 也同时排除两者。 | `Stat.vue:41-46` 只判断 `!== undefined`（或插槽存在）；`Stat.vue:65-72` 因此仍会渲染。 | 可空数据绑定 `:delta="null"` 时出现一个 20px 高、左右带 padding 的空 gain 签；`:unit="null"` 只多一个零宽空 span，几乎不可见。 | 轻微 |
| 5 | `label` / `value` 非必填，根 `div` 属性未在类型上声明 | `Stat.tsx:8` 用 `ComponentProps<"div">` 扩展根元素属性；`:10`、`:12` 的 `label`、`value` 是必填。 | `Stat.vue:22-38` 只声明组件自有 props，`label?`、`value?` 可选；Vue 的 `inheritAttrs` 让 `class`/`style`/`id`/`aria-*` 运行时仍落到根节点。 | 当前无视觉差异；TypeScript 允许渲染空 Stat，IDE 也不会提示参考支持的那些 `div` 属性，API 契约比参考宽松。 | 轻微 |
| 6 | 测试没有锁住排版/尺寸结果 | `Stat.test.tsx:14-16` 断言 value 带 `font-tech`、`tabular-nums`；`:31-34` 断言 lg 带 `text-5xl`。 | `Stat.test.ts:22-28` 只断言 `.ef-stat__value` 类存在和 `data-size="md"`；`:50-55` 只断言 `data-size="lg"`，没有断言字体、等宽数字或 5xl。 | 当前渲染正确，但删掉字体/等宽/大字号 CSS 或改错字阶时测试仍会通过，回归无保护。 | 轻微 |
| 7 | 演示站换行行距比参考故事紧 | `Stat.stories.tsx:22`、`:33`、`:45` 使用 `gap-x-12 gap-y-8`，换行行距 2rem。 | `Stat.demo.vue:87-91` 使用 `gap: 0.75rem 3rem`，换行行距 0.75rem。 | 演示站窄屏换行时三组 Stat 更挤；组件本身不受影响。 | 轻微 |

##### 已对齐项

- 结构：都是 `div` 根 → label `<p>` → figure `<p>`；`//` 标记在 `Stat.tsx:47-49` 和 `Stat.vue:51-54` 都带 `aria-hidden="true"`，读屏顺序一致。
- 尺寸/间距：左边框 4px + 左内边距 1rem（`Stat.tsx:45` 对 `Stat.vue:84-85`）；figure 上边距 0.5rem、横向 gap 0.5rem、纵向 gap 0.25rem（`Stat.tsx:51` 对 `Stat.vue:101-103`）；根和 value 都有 `min-width: 0`，value 都允许 `overflow-wrap: anywhere`（`Stat.tsx:45,54` 对 `Stat.vue:83,108,113`）。
- 排版：value 为 3.25rem / 4.5rem、500 字重、行高 1、等宽数字；label 为 0.75rem、0.05em 字距；unit 为 0.875rem/1.4（`Stat.tsx:23-26,47,52-62` 对 `Stat.vue:89-125`、`theme.css:317,331-334,342`、`_tokens.scss:285-293`）。
- 颜色：亮色 ink `#191919`、ink-secondary `#626262`、danger `#de0909`，暗色 ink `#fafafa`、ink-secondary `#b3b3b3`、danger `#f74040`，以及 gain `#bce41d`、neutral-900 `#191919`，与参考 `theme.css:35-36,77,117-118,151,264,275` 一致（当前 `_tokens.scss:32-33,72,115-116,148,246,255`）。
- 状态切换：`size` 的 md/lg 通过 `data-size` + value 字号实现（`Stat.tsx:23-26,44` 对 `Stat.vue:50,117-119`）；`trend` 的 up 渲染 gain Tag、down 渲染 danger 文本且不带 Tag（`Stat.tsx:63-75` 对 `Stat.vue:65-72,128-134`）。
- 溢出：Narrow 故事 10rem 容器、虚线边框和长 label/value 都能按参考方式折行；静态布局属性一致。
- 图标/动效/交互：参考 Stat 本身没有图标、动效、可聚焦控件或键盘交互；当前同样没有。RollingNumber 的集成（`Stat.stories.tsx:41-57` 对 `Stat.demo.vue:37-55`）在减速曲线和 600ms 时长上与参考一致。

##### 需浏览器确认

- 10rem Narrow 场景下 `TOTAL OUTPUT` / `1,280,640` / `件` / `+6%` 的实际断行和总高度；静态上两边都能 `anywhere` 折行，但参考根节点不设 `line-height`（继承外层，默认 1.5），当前根节点固定 1.25，截图才能确认最终节奏。
- 窄容器里 `−2%` 换到独立行时的行高差（17.5px 对 19.6px）是否肉眼可见。
- gain 签内部文字的实际垂直位置：当前 Tag 用 `line-height: 1.4`，参考 Tag 用 `leading-none`；两边高度都是 1.25rem 且 flex 居中，静态推导基线一致，但需要 200% 截图确认像素级观感（Tag 本身的审计另算）。
- 亮色、暗色、反色以及 `forced-colors: active` 下墨线、danger、gain 的实际对比度和可见性；token 值已对齐，但未做真实渲染截图。

##### 复核

- 已检查的变体/状态：默认 Playground；增量 up/down/无 delta；md/lg；无 unit；RollingNumber 值插槽；10rem 窄容器；长 label/value；静态 `#label`/`#value`/`#unit`/`#delta` 插槽；动态 `#unit` 的从无到有；`:unit="null"`、`:delta="null"`；`data-size`、`data-trend`、`aria-hidden`；亮/暗/反色 token 映射；Tag 依赖；演示和测试覆盖。
- 无差距项：结构顺序、边框/内边距、figure 间距、value 字阶与等宽数字、unit 字号/行高、up/down 两种 delta、`//` 的读屏隐藏、md/lg 切换、Narrow 折行属性均与参考一致；参考和当前都没有图标、动效、键盘或焦点交互。
- 未覆盖：真实浏览器像素截图；无障碍树；`forced-colors`；RTL（两边都用物理 `border-left`，未验证镜像需求）；打印；Space Grotesk 实际加载/回退；原生 `<ef-stat>` 入口的插槽升级时序（静态分析有风险，需原生入口实测）；Storybook 的交互式 args 控件（Vue 演示站没有等价控件）。
- 参考侧没有 Stat 的 browser-check，无法做自动像素对照。


</details>

<a id="audit-display-tab"></a>

### display / Tab

- 总体：**中等**
- 差距：0 严重 / 2 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/Tab.md`

<details>
<summary>展开 Tab 的完整审计</summary>

#### Tab

##### 结论

- 参考对应：`packages/ui/src/components/tabs/Tabs.tsx` 里的 `Tab`（`Tabs.tsx:198-324`），上下文由 `Tabs` / `TabList` 提供；故事 `apps/docs/stories/Tabs.stories.tsx` 覆盖 block、capsule、capsule 宽窄不一、尺寸、溢出、受控、wedge；清单中 tabs 没有 browser-check。
- 总体差距：轻微（主路径几乎逐项一致；边界态有中等风险）
- 一句话：三种变体的尺寸、排版、颜色、箭头图标、焦点环和 200/300ms 动效都已对齐；剩余差异集中在“选中 + 禁用”的组合态和 Reka 的激活时序，正常点击路径用户基本看不出来。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 胶囊“选中 + 禁用”丢失选中底，文字落到透明底上 | `Tabs.tsx:226-243` 先判 `selected`，选中就取 `capsuleState.selected`；`chip/capsule-style.ts:24-29` 给 `bg-surface-inverse text-ink-inverse border-transparent`，禁用不会覆盖它 | `Tab.vue:230-234` 选中态给 `border-color: transparent`、`color: var(--ef-ink-inverse)`、`background: var(--ef-surface-inverse)`；但 `Tab.vue:236-239` 的 `:disabled` 在选中规则之后，把 `border-color` 改回 `var(--ef-line)`、背景改成 `transparent`；`Tab.vue:115-118` 的禁用字色又被 `Tab.vue:232` 的选中字色按同优先级、后出现的顺序盖掉。净效果是浅色文字 + 透明底 | 当 `defaultValue` / 受控值指向一个禁用页签，且胶囊滑动底未量到（SSR、隐藏容器、首帧）时，选中项可能像“白字消失”；参考在同样情况下仍画反色胶囊。有滑动底时会被 `TabList.vue:202-205` 遮住，问题不显现 | 中等（仅该边界态） |
| 2 | 格子变体“选中 + 禁用”文字变灰 | `Tabs.tsx:294-299` 的选中分支是 `bg-surface-muted text-ink`；`selected` 在 `disabled` 之前判断，选中的禁用项仍用墨色字 | `Tab.vue:155-157` 的选中规则只改背景，没有把字色拉回 `--ef-ink`；`Tab.vue:115-118` 的 `:disabled` 字色 `--ef-ink-disabled` 因此生效 | 选中的禁用格子页签比参考更淡，右侧箭头仍出现，但标题不像“当前项” | 轻微 |
| 3 | 真实鼠标在 `mousedown` 就切换，`click` 无法取消 | `Tabs.tsx:220-223` 在 `onClick` 里先调用使用方的 `onClick`，只有 `!event.defaultPrevented` 才 `context.select(value)`；`Tabs.tsx:210-224` 没有 mousedown 切换 | `Tab.vue:37-41` 只补 `event.detail === 0` 的 click；真实指针由 Reka 的 `TabsTrigger` 在 mousedown 切换（`node_modules/reka-ui/dist/Tabs/TabsTrigger.js:65-69`，左键且非 Ctrl），当前 `Tabs.vue:116-123` 没有改这一行为 | 按下页签后拖出再松手仍会切换；Ctrl + 点击被 Reka `preventDefault` 拦截（Cmd 点击不受此限）；使用方 `@click.prevent` 无法阻止切换；`click` 回调里读到的已经是新选中项；`new MouseEvent('click', { detail: 1 })` 这类合成点击不会切换 | 中等（交互语义） |
| 4 | 方向键 / Home / End 切换时不派发 `click` | `Tabs.tsx:108-142` 的 `TabList` 键盘处理在 `target.focus()` 后调用 `target.click()`（`Tabs.tsx:141`），所以键盘切换会走完整 click 链 | 当前 `TabList.vue:141-148` 使用 Reka `TabsList`；Reka 的漫游焦点在 item 获得焦点时直接切换（`TabsTrigger.js:73-76`），方向键路径不发 click | 依赖 click 的埋点、外部 `@click` 回调在方向键/Home/End 切换时不触发；`@click.prevent` 也无法拦截键盘切换 | 轻微 |
| 5 | 聚焦即切换；参考只在 click / 方向键时切换 | 参考 `Tabs.tsx:206-224` 没有 onFocus 切换，`Tabs.tsx:220-223` 负责 click；`Tabs.tsx:108-142` 负责方向键 | Reka `TabsRoot` 的 `activationMode` 默认 `automatic`（`node_modules/reka-ui/dist/Tabs/TabsRoot.js:30-34`），`TabsTrigger.js:73-76` 在 focus 且未选中时直接 `changeModelValue`；当前 `Tabs.vue:116-123` 未传 `activation-mode="manual"` | 脚本聚焦、辅助技术把焦点移到非选中页签时会顺带切换面板，参考只移动焦点；对读屏/自动化是行为差异 | 轻微 |

##### 已核对一致

| 项 | 参考证据 | 当前实现 | 结论 |
|---|---|---|---|
| 高度、内边距、字号 | block `sm: h-9 px-7 text-base` / `md: h-10 px-8 text-lg`（`Tabs.tsx:177-180`）；capsule `sm: h-7 px-3 text-xs` / `md: h-8 px-4 text-sm`（`chip/capsule-style.ts:11-14`）；wedge `sm: h-9 pl-5 pr-8` / `md: h-10 pl-6 pr-9`（`Tabs.tsx:192-196`） | `Tab.vue:143-153`、`214-224`、`267-279` 分别是 2.25/2.5rem 高、1.75/2rem 与 0.75/1rem 内边距、1.75/2rem 与 1.25/1.5rem 楔形内边距，字号取 `--ef-text-*`（`_tokens.scss:285-288`） | 一致 |
| 排版 | `inline-flex shrink-0 items-center justify-center leading-none font-medium whitespace-nowrap`（`Tabs.tsx:259-260`、`284-290`；`chip/capsule-style.ts:8-9`） | `Tab.vue:95-106`：`inline-flex`、`flex-shrink: 0`、居中、`line-height: 1`、字重 500、`white-space: nowrap` | 一致 |
| 格子分隔线 | 2px 宽、`top-1/6`、`h-2/3`、`bg-line`；首项、选中项自身、选中项后一项隐藏（`Tabs.tsx:290-299`） | `Tab.vue:127-141`：`width: 2px`、`top: 16.666%`、`height: 66.666%`、`var(--ef-line)`，同样隐藏三类 | 一致 |
| 格子“让位”与箭头 | 文字左移 `-10px/-12px`（`Tabs.tsx:182-185`），300ms `translate`；箭头块 20/24px，右距 6/8px，图标 10/12px（`Tabs.tsx:187-190`），300ms opacity，底色 `surface-raised`（`Tabs.tsx:303-321`） | `Tab.vue:163-173` 位移 -0.625/-0.75rem、`--ef-duration-base`；`Tab.vue:176-204` 箭头 1.25/1.5rem、右距 0.375/0.5rem、图标 10/12、`--ef-surface-raised`、300ms opacity | 一致 |
| 胶囊外观与滑动底 | `capsuleStyle` 共用；选中反色、未选中 `border-line-strong`、悬停 `ink/5`；指示块 200ms 滑 `translate/width/height/opacity`（`Tabs.tsx:226-251`、`lib/motion.ts:53-68`） | `Tab.vue:208-247` 的圆角、边框、悬停、选中、禁用；`TabList.vue:158-205` 的指示块变量与 200ms 过渡、选中胶囊让出底和轮廓 | 一致 |
| 楔形外观 | 右侧 10px 斜切，黄底 `action`、字色 `on-action`，悬停 `ink/5`，禁用 `ink-disabled`（`Tabs.tsx:254-281`） | `Tab.vue:251-300`：`@include wedge-r(10px)`、`--ef-action` / `--ef-on-action`、5% 悬停、禁用色；`TabList.vue:207-210` 的 2px 墨线 | 一致 |
| 焦点环 | 胶囊外环 2px、offset 2px；block/wedge 内环 2px、offset -2px；选中楔形用 `on-action`、offset -4px（`lib/focus-ring.ts:2-7`、`Tabs.tsx:266-272`） | `_mixins.scss:11-24`；`Tab.vue:208-209` 外环、`122-124`/`251-253` 内环、`297-300` 选中楔形 `outline-color: var(--ef-on-action)`、`outline-offset: -4px` | 一致 |
| 颜色 | 全部走 `--color-*` → `--ef-*`（`styles/theme.css:619-652`） | 全部走 `--ef-*`（`_tokens.scss:24-48`、`109-126`），没有 Tab 私有硬编码色 | 一致 |
| 动效时长与减弱动态 | `--duration-fast: 200ms`、`--duration-base: 300ms`、`ease`（`theme.css:361-367`）；减弱动态把时长压到 0.01ms（`theme.css:705-717`） | `_tokens.scss:309-314` 同为 200/300ms、`ease`；`_tokens.scss:463-475` 同样的 `prefers-reduced-motion` 规则 | 一致 |
| ARIA 与键盘主路径 | `role="tab"`、`aria-selected`、`aria-controls`、`tabIndex` 0/-1、disabled、tablist 的 `aria-orientation`（`Tabs.tsx:210-224`、`100-170`） | Reka `TabsTrigger` 提供 role/aria-selected/tabindex/disabled（`TabsTrigger.js:52-76`），当前显式 id / aria-controls 覆盖为 `idFor` 结果（`Tab.vue:55-68`、`Tabs.vue:93-106`）；测试验证了 id 配对与 0/-1（`Tabs.test.ts:64-89`） | 一致 |
| 故事覆盖的视觉组合 | block、capsule、capsule 宽窄/横向滚动、尺寸与禁用、溢出、受控、wedge（`Tabs.stories.tsx:27-213`） | `Tabs.demo.vue:28-157` 逐组复刻；`Tabs.test.ts:109-183` 覆盖点击、方向键、Home/End、禁用、受控 | 一致 |

##### 需浏览器确认

- 参考的启用态 `Tab` 没有写 `cursor`，当前 `Tab.vue:105` 显式 `cursor: pointer`；Tailwind v4 preflight 下参考实际是默认箭头还是指针，需要 Storybook 实拍光标确认。当前还写了 `user-select: none`（`Tab.vue:106`），参考未声明；这属于库级按钮约定，未计入上表。
- 高对比模式：参考选中胶囊保留 `forced-colors:border-[Highlight]`（`chip/capsule-style.ts:24-29`），当前 `TabList.vue:212-221` 在 `[data-indicator="on"]` 时把选中胶囊边框设为 `transparent`。理论上滑动块完全盖住这 1px，但需要强制颜色截图确认是否真有可见差异。
- 胶囊滑动底在字体加载、浏览器缩放、横向滚动和首帧下的位置/宽度：当前 `TabList.vue:52-114` 与参考 `useIndicator.ts:17-68` 算法一致，但清单里没有 tabs browser-check，无法静态确认实际观感。
- 选中 + 禁用胶囊在“指示块未量到 / 首帧”时的实际闪烁：CSS 静态推导会先出现透明底浅色字，建议录屏或截图确认首帧时长与是否可见。

##### 复核

- 已检查的变体/状态：block `sm`/`md` 的常态、hover、选中、禁用、键盘焦点；capsule `sm`/`md` 的常态、hover、选中、禁用、宽窄不一、横向滚动、滑动底 fallback；wedge `sm`/`md` 的常态、hover、选中、禁用、选中态焦点环；受控与非受控；方向键、Home/End、跳过禁用、首尾循环；id 特殊字符；高对比模式；减弱动态；参考故事全部七组。
- 未覆盖：参考没有 tabs 的 browser-check；`Tab` 没有独立 demo/test，当前由 `Tabs.demo.vue` 和 `Tabs.test.ts` 覆盖父级；`TabList` 的容器焦点/动态增删项、`TabPanel` 的隐藏内容保留属于各自条目，本报告只在 Tab 依赖处引用。
- 备注：Reka 的 `TabsList` 容器会额外获得 entry-focus 的 `tabindex`（`RovingFocusGroup.js:138`），参考的 tablist 没有；这属于 TabList 条目的差异，未计入 Tab 本体的差距表。


</details>

<a id="audit-display-table"></a>

### display / Table

- 总体：**中等**
- 差距：0 严重 / 1 中等 / 9 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/Table.md`

<details>
<summary>展开 Table 的完整审计</summary>

#### Table

##### 结论
- 参考对应：`reference-endfield/packages/ui/src/components/table/Table.tsx`（Table、TableHead、TableBody、TableRow、TableHeaderCell、TableCell、TableExpander）、`apps/docs/stories/Table.stories.tsx`、`apps/docs/browser-checks/table.check.ts`、`docs/design/components/data-display.md` 的「表格」。本次按参考的单文件 Table 家族审计；子组件的独立条目另有报告。
- 总体差距：中等
- 一句话：容器滚动与区域语义、band/muted 表头、32/36/44px 尺寸、排序三角、选中行、reveal、吸顶/冻结和 300/200ms 明细收放基本 1:1；主要差在 TableCell 的 scoped 样式挡住了参考文档里的类覆盖，另有 `ruled` 选择器渗进嵌套表、主行多一个 `aria-expanded`、未选行缺少 `aria-selected="false"`，以及几个组合态没有演示或断言。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | `TableCell` 的 `white-space` / padding 不能被普通类覆盖，参考的 `whitespace-normal` / `py-6` 逃生口失效 | `Table.tsx:558-564` 用 Tailwind `whitespace-nowrap`、`py-1`，与覆盖类是同一层；`Table.stories.tsx:357` 的 `className="py-6 whitespace-normal"` 能覆盖；`data-display.md:295` 明确让使用方加 `whitespace-normal` | `TableCell.vue:60-66` 的 scoped `.ef-table__cell` 直接写 `white-space: nowrap` 和 `padding-block: 0.25rem`，编译后是 `.ef-table__cell[data-v-*]`；`Table.demo.vue:674-676` 只能用同权重的 scoped `.demo-cell-wrap` 绕过；组件没有 `wrap` / padding 入口 | 按参考文档给长文字列加 `whitespace-normal`（或 Tailwind utility）时，普通类会被 scoped 规则压住，文字仍不折行、继续横向滚动；空状态单元格的 `py-6` 也不会把行撑高。演示里的换行只证明“同权重且后加载的 scoped class”可行，不能证明库外普通 class 可行 | 中等 |
| 2 | `ruled` 选择器匹配所有后代 `tr`，会误伤单元格里的嵌套表格 | `Table.tsx:185-188` 的 `[&>tr:nth-child(5n…)]` 只选 `tbody` 的直接子行；`data-display.md:345` 明确允许明细里放“一张小表” | `TableBody.vue:23-35` 用 `:deep(tr:nth-child(5n of :not([data-detail])))` 和 `:deep(tr… + tr[data-detail])`，没有 `>` 限制 | 在明细或任一单元格里嵌套 5 行以上的小表时，嵌套表每第 5 行会被染成 `line-strong`；若嵌套行恰好后面跟着 `data-detail`，还会被误设成透明。外层表格的 ruled 线因此不干净 | 轻微 |
| 3 | 主行多输出了一个 `aria-expanded` | `Table.tsx:274-286` 只给主行 `aria-selected`、`data-selected`、`data-expanded`；`aria-expanded` 只在 `TableExpander`（`Table.tsx:394`）上 | `TableRow.vue:231` 给 `<tr>` 加 `:aria-expanded="hasDetail ? open : undefined"`；`TableExpander.vue:63` 同时也有 `aria-expanded` | 读屏在展开行时可能先听到行“已展开”，再听到展开钮“已展开”；纯 `<table>` 的行不该承担 treegrid/grid 的展开语义。现有测试只断言 `data-expanded`（`Table.test.ts:233`），没有发现这个多余属性 | 轻微 |
| 4 | 未选中的行没有输出 `aria-selected="false"` | `Table.tsx:277` 直接 `aria-selected={selected}`；React 对显式 `false` 会渲染成 `aria-selected="false"`。`Table.stories.tsx:179` 的每一行都传 `selected={picked.has(row.id)}`，所以未选行带 `false`；`Table.test.tsx:212-222` 只断言了未传 `selected` 的行没有属性 | `TableRow.vue:53-65` 把 `selected` 默认成 `false`，`:230` 又写成 `:aria-selected="selected || undefined"`，显式传 `false` 也被删掉；`Table.demo.vue:274` 同样每行传 `:selected="picked.has(row.id)"` | 参考的未选行会告诉读屏“这一行可选中、当前未选”；当前未选行连 `aria-selected` 都没有，读屏无法区分“可选中但未选”和“不可选中的普通行”。选中行本身仍正确输出 `true` | 轻微 |
| 5 | 单独使用 `TableHead` 时没有默认的 band 反色主题 | `Table.tsx:39-45` 的 lazy context 默认 `headerVariant: "band"`；`Table.tsx:171` 在 band 时给 `<thead>` 加 `data-theme="inverse"` | `TableHead.vue:11-14` 的 `inject(TableContextKey)` 在 Table 外返回 `undefined`，`theme` 为 `undefined`；`TableHeaderCell.vue:34` 仍回退到 `band`，于是表头用页面 `surface` 墨字，不是反色带 | 把 `TableHead`、`TableRow`、`TableHeaderCell` 组合进自定义 `<table>`（或只复用表头）时，参考会得到反色带（亮色页墨底白字、暗色页近白底墨字），当前得到与页面同色的表头，标题带消失 | 轻微 |
| 6 | 行悬停底色没有按 `hover` 能力门控 | `Table.tsx:220-223` 的行悬停类 `hover:bg-ink/5`；Tailwind v4 的 `hover:` 只在 `@media (hover: hover)` 下生成。参考自己的 reveal 也明确按“有鼠标的设备”处理（`Table.tsx:578-580`，`data-display.md:307`） | `TableRow.vue:282-289` 直接写 `&:hover { background-color: color-mix(...) }`；`TableRow.vue:277-280` 的 reveal 已经用 `@media (hover: hover)` 门控，行底色没有 | 触屏/混合设备点一下行后，行会保留灰色悬停底，直到点别处；参考在无 hover 能力的设备上不给行底色。静态差异明确，具体是否“粘住”取决于浏览器，需触屏确认 | 轻微 |
| 7 | 参考的 StickyBoth、ExpandableSticky、ruled+expand 没有对应演示或断言 | `Table.stories.tsx:326-348`（StickyBoth）、`464-486`（ExpandableSticky）、`408-462`（ExpandAll + ruled）；`table.check.ts:281-331`（吸顶）、`333-364`（两者同开）、`484-528`（明细横向固定）、`530-603`（ruled + 展开） | `Table.demo.vue:519-548` 只有 muted+ruled+stickyHeader；`550-576` 只有 stickyFirstColumn 的窄表；`294-395` 的可展开表是通栏，不是窄容器；没有 ruled+expand 的组合。`Table.test.ts:47-305` 只覆盖语义、对齐、变体、排序、选中、展开和收起，没有溢出、`data-overflowing`、`role=region`/`tabindex`、吸顶几何、明细 sticky 或 ruled 断言 | “左上角格压住冻结列和吸顶行”“明细不随横向滚动”“第五行的加重线落在明细下”这些关键组合态没有回归保护；改 z-index、opacity、colSpan 或 sticky 宽度时测试不会报警，演示也看不到 | 轻微（验证） |
| 8 | 空状态演示没有复用 `EmptyState` | `Table.stories.tsx:350-369` 在通栏单元格里用 `EmptyState`（`bordered={false}`，标题、说明、清除筛选按钮），并给单元格 `py-6 whitespace-normal` | `Table.demo.vue:397-424` 用自定义 `.demo-empty`（`// NO RECORDS` 标记、标题、说明、Button）；样式在 `Table.demo.vue:692-719` | 文档里的空表示例与库里的 `EmptyState` 外观不一致；用户复制演示会得到一套手写空状态，而不是库组件。Table 行为本身不受影响 | 轻微（仅演示） |
| 9 | 演示的批次编号没有用参考的 `font-tech`，名称也不是链接 | `Table.stories.tsx:62`、`374` 的 rowHeader 单元格都带 `className="font-tech"`；`Table.stories.tsx:237-242` 的 `RichCells` 把名称写成带下划线和 focus ring 的链接 | `Table.demo.vue` 的所有 `TableCell row-header`（如 `242`、`324-327`、`492`）都是正文默认字体；`.demo-name`（`663-667`）只有 flex 和 gap，没有 font-tech；演示里也没有名称链接示例 | 演示里的 TR-xxxx 是正文字体，参考是 Space Grotesk 技术字；用户也看不到“整行不可点，把名称写成链接”的参考交互 | 轻微（仅演示） |
| 10 | 公开 Props 类型没有并入原生 `<table>` 属性 | `Table.tsx:59` 的 `TableProps = Omit<ComponentProps<"table">, "aria-label"> & {...}`，原生属性都在类型里 | `Table.vue:58-72` 只声明 `label`、`headerVariant`、`size`、`stickyFirstColumn`、`stickyHeader`、`ruled`；`src/types/props.ts:155` 用 `InstanceType<typeof Table>["$props"]` 生成，不含 `aria-busy`、`id`、`data-*` 等 | SFC 模板能透传，`Table.demo.vue:431` 的 `aria-busy` 运行时也生效；但在 TSX / `h()` 里像参考那样传原生表格属性会类型报错 | 轻微 |

##### 需浏览器确认
- StickyBoth 的左上角优先级，表头与首列是否都不透明；ExpandableSticky 滚到底时明细的 `left` 是否仍为 0、宽度是否等于容器可视宽（`table.check.ts:333-364`、`484-528`）。
- 触屏上点击行后的 hover 残留（第 6 条）；Tailwind 的 `hover:` 门控是否与当前裸 `:hover` 产生可见差异。
- 在真实消费项目里用普通 `.whitespace-normal`、Tailwind `whitespace-normal` 或 `py-6` 覆盖 `TableCell`（第 1 条）；同时确认当前 demo 的 `.demo-cell-wrap` 是否只因 scoped 样式加载顺序而生效。
- 嵌套小表时，外层 `ruled` 是否真的把内层每第 5 行染成强线（第 2 条），以及被误判为 `+ tr[data-detail]` 的条件。
- band 表头的 2px inset focus ring 与排序三角在亮色/暗色/反色主题下的对比度（`table.check.ts:76-105`）。
- 300ms 展开、200ms 收起在 `prefers-reduced-motion` 下的实际收尾；当前用 `readLeaveMs() + 20` 定时卸载（`TableRow.vue:136-150`），参考等元素上的动画结束（`usePresence.ts:33-56`）。
- 演示的空状态与真实 `EmptyState` 的视觉差。

##### 复核
- 已检查的变体/状态：Playground、Sortable、Selectable、RichCells、MutedHeader、Ruled、Sticky、StickyHeader、StickyBoth、Empty、Expandable、ExpandAll、ExpandableSticky；band/muted，sm/md，selected，reveal，sort 升序/降序/未排序，受控/非受控/默认展开，收起中再展开，明细通栏列数，横向/纵向溢出区域，inset 焦点环，`aria-sort` / `aria-selected` / `aria-expanded` / `aria-controls` / `inert`。
- 无差距项：原生 `<table>` 与 `scope`、表格名称、32px 表头、36/44px 行高、12/16px 单元格内边距、14px/1.4 排版、数字列 `font-tech` + tabular、band/muted 底色、选中行 `surface-muted` + 4px `action` 内阴影、hover `ink` 5%、行内操作 200ms 显隐、排序三角 8px 的路径/旋转/40% 不透明度/`accent-ink`、展开钮 24px + 40px 伪元素点击区、明细 `surface-sunken` 与 12/16px 内边距、300/200ms `ease`、最后一行无下边线、冻结首列右缘 `line` 色（参考 `border-line` 已把颜色给到右缘）、冻结/吸顶的 z-index、滚动容器仅在溢出时输出 `role="region"`/`aria-label`/`tabindex=0`、`data-overflowing` 仅横向、`--table-viewport`、class 给容器而其余属性给 `<table>`、`--table-surface`、`TriangleRight` 图标本身。实现差异：当前没有复制参考的 `group/table` 类名，而是用 `[data-overflowing]` 直接选择器达到同一冻结列右缘效果，无可见差距。
- 未覆盖：真实浏览器渲染、触屏、RTL、forced-colors 实际表现、真实消费项目的 Tailwind/scoped 级联、TSX 类型编译、明细内嵌套表格、TableHead 独立组合、读屏实际朗读顺序。


</details>

<a id="audit-display-tablebody"></a>

### display / TableBody

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/TableBody.md`

<details>
<summary>展开 TableBody 的完整审计</summary>

#### TableBody

参考根：`C:/Users/Kernyr/AppData/Local/Temp/opencode/reference-endfield`
当前根：`C:/Users/Kernyr/Projects/endfield-ui`

##### 结论

- 参考对应：`packages/ui/src/components/table/Table.tsx` 的 `TableBody`（178–198）与 `ruledLines`（180–188）；故事 `apps/docs/stories/Table.stories.tsx`（Ruled 275–288、Expandable 387–406、ExpandAll 408–462）；浏览器检查 `apps/docs/browser-checks/table.check.ts`（530–603）。
- 总体差距：轻微
- 一句话：结构、section 上下文、`5n of :not([data-detail])` 的计数方式、以及“第五条主行的重线画在明细下面”这三层逻辑都与参考同构；真正的差别在 CSS 选择器作用域、线色只经 `--row-border` 传给自家 `TableCell`，以及“第五条主行展开 + ruled”这一唯一组合状态没有演示与断言。

###### 分类速览

| 类别 | 本组件结论 |
|---|---|
| 图标 | 无本组件图标；表身内的展开三角在 `TableExpander`，8px、90° 旋转，与参考一致 |
| 排版 | 无本组件排版；沿用 `Table` 的 `--ef-text-sm` / `--ef-ink`，与参考 `text-sm text-ink` 一致 |
| 尺寸 | 无本组件尺寸；行高由 `TableCell` 的 36/44px 提供，与参考 `h-9/h-11` 一致 |
| 动效 | `TableBody` 自身无动效；明细 300ms 展开 / 200ms 收起由 `TableRow` 承担，时长与参考一致 |
| 切换 | 无本组件切换；展开状态由 `TableRow` / `TableExpander` 承担 |
| 交互 | `tbody` 无自身交互；行悬停、选中、展开均为子组件行为 |
| ARIA | 参考与当前都不在 `tbody` 上写 ARIA；`rowgroup` 为原生语义 |

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 五行加重线的选择器从“直接子行”放宽成了“所有后代行” | `Table.tsx:185-188` 两条规则均以 `&>tr:nth-child(...)` 开头，只命中 `tbody` 的直接子行 | `TableBody.vue:23-36` 用 `:deep(tr:nth-child(5n of :not([data-detail])))`，匹配 `tbody` 下任意深度的 `tr` | 明细或单元格里再嵌一张 ≥5 行的子表时，子表第 5 行会莫名多一条加重线；参考不会波及嵌套表 | 轻微 |
| 2 | 加重线只通过 CSS 变量 `--row-border` 传递，参考是直接给直接子格上 `border-line-strong` | `Table.tsx:185-188` 的 `>*]:border-line-strong` 直接改每个子元素的边框色 | `TableBody.vue:23-36` 只在行上设 `--row-border`；消费方只有 `TableCell.vue:64` 与 `TableRow.vue:319` | 同一 tbody 里混用原生 `<td>` 或自定义格子时，参考会给已有下边框的格子换成强调色，当前不会；五行线看上去缺一段 | 轻微 |
| 3 | “第五条主行展开 + ruled”的组合没有演示，也没有计算样式断言 | 故事 `Table.stories.tsx:408-462`（ExpandAll，12 行、第 5 行默认展开、ruled）；检查 `table.check.ts:530-603` 逐步断言主行第 5/10 条线、明细下重线、全部展开/收起 | `Table.demo.vue:519-548` 的 ruled 表只有 12 条普通行，没有明细；`Table.demo.vue:294-393` 的明细表没有传 `ruled`；`Table.test.ts:104-132` 只断言 `tbody` 有 `ef-table__body--ruled` 类，没有任何选择器命中或边框颜色断言 | 代码推演结果与参考一致，但最容易回归的三条规则交叉状态没人看得见；改选择器或改变量名时测试不会失败 | 轻微（验证缺口） |
| 4 | 当前“第 5 行有明细”用覆盖式三条规则，参考用互斥两条规则 | `Table.tsx:186-187`：第一条排除 `:has(+tr[data-detail])`，第二条单独给随后的明细行 | `TableBody.vue:23-25` 先给第 5 行强线；`29-32` 再对它覆盖成透明；`33-36` 给明细行强线 | 当前结果正确，但第 5 行的 `--row-border` 先写强色再写透明；未来若调整顺序或提高某条规则优先级，容易把透明覆盖弄丢 | 轻微（可维护性，无当前视觉差） |
| 5 | 没有独立 `TableBody.demo.vue` / `TableBody.test.ts` | 参考本身也没有独立文件，`Table.tsx` 内联导出，故不构成参考差距 | 目录下只有 `Table.demo.vue` 与 `Table.test.ts`；`scripts/audit.mjs:43-44` 对子组件只提示、允许父级覆盖 | 无直接用户可见影响；但第 3 条的展开 + ruled 状态正好落在“父级覆盖”没有覆盖到的空档 | 提示项 |

###### 已对齐、无需改动的点

- `provide(TableSectionKey, "body")`：`TableBody.vue:9` ↔ `Table.tsx:194`。`TableRow` 的注入默认值也是 `"body"`（`TableRow.vue:71`），两层行为一致。
- `ruled` 读取与开关：`TableBody.vue:11-12` 读 `Table` 上下文，`Table.vue:93-102` 提供响应式 `ruled`；参考 `Table.tsx:192` 直接读上下文。运行时切换都会重新计算。
- 计数语义：都使用 `5n of :not([data-detail])`，明细行 `data-detail` 不占主行序号（`TableBody.vue:24` / `Table.tsx:186`）。
- 第五条主行带明细：主行下边线透明、重线在明细行下面（`TableBody.vue:29-36` / `Table.tsx:186-187`、`Table.tsx:284`）。
- 最后一行不画线：`TableCell.vue:76-78`、`TableRow.vue:323-325` ↔ `Table.tsx:344`、`TableCell` 的 `[tr:last-child>&]:border-b-0`。两边一致，因此 ruled 表最后一行不会多一条悬空重线。
- 明细行的底色、通栏、吸顶左缘、内边距：`TableRow.vue:317-363` ↔ `Table.tsx:341-364`（`bg-surface-sunken`、`p-0`、`sticky left-0`、`w-[var(--table-viewport)]`、`px-4 py-3 text-sm whitespace-normal`）。当前换算为 12px/16px，与参考的 `py-3`/`px-4` 相同。
- 明细收放：`TableRow.vue:331-351` ↔ `Table.tsx:350-364` 与 `lib/motion.ts:24-38`；都是 1fr ↔ 0fr、只裁纵向、展开 300ms / 收起 200ms、`@starting-style` 只给后来出现的明细。
- `tbody` 属性透传：当前无 `inheritAttrs: false`、单根节点，`class` 与其余属性会落到 `<tbody>`；参考 `TableBody` 用 `cn(ruled && ruledLines, className)` 合并 `className`，结果等价。
- 无 ARIA 缺口：参考 `TableBody`（`Table.tsx:190-198`）不写任何 ARIA；当前 `TableBody.vue:15-19` 同样没有。`<tbody>` 的原生 `rowgroup` 语义保留。

##### 表身内、但不属于 TableBody 代码的差异

这些由 `TableRow` / `TableExpander` 输出，列在此处便于判断 TableBody 的实际呈现，修复应落到对应组件条目：

- `aria-expanded` 重复：参考只在展开钮上写 `aria-expanded`（`Table.tsx:394`）；当前除按钮（`TableExpander.vue:63`）外，还在主行 `<tr>` 上写了一份（`TableRow.vue:231`）。普通表格的 `row` 角色不支持该属性（只有 treegrid 行支持），可能产生重复的“已展开”播报。
- `aria-selected` 缺省值：参考对每个表身行都输出 `aria-selected={selected}`（`Table.tsx:277`），未选中时是字符串 `"false"`；当前 `TableRow.vue:230` 在未选中时输出 `undefined`。对读屏而言，参考会明确播报“未选中”，当前不播报；若产品需要“可选行”语义，两者不等价。
- 行边框色过渡：参考在 `<tr>` 上声明 `transition-colors`（`Table.tsx:281`），当前只过渡 `background-color`（`TableRow.vue:275`）。边框实际画在单元格上，是否真的产生过渡需浏览器确认；若参考的单元格确实有继承式过渡，当前第 5 行展开时重线切换会变成瞬变。
- 展开钮几何与动效已对齐：24px 按钮、伪元素扩到 40px 点击区、8px 三角、90° 旋转、200ms（`TableExpander.vue:79-121` ↔ `Table.tsx:400-416`）。

##### 需浏览器确认

- 第五条主行展开、第十二条同时存在时：主行第 5/10 条下边线应为透明，重线只出现在第 5/10 条明细下面（参考断言 `table.check.ts:567-601`）。静态推演当前规则应命中，但 `:has()`、`nth-child(... of ...)` 与 Vue scoped `:deep()` 组合后的实际 computed style 需截图/取值确认。
- 暗色主题下，`--ef-line-strong`（`#626262`）压在 `--ef-surface-sunken` 的明细底上是否还看得出“加重”；参考同令牌，但明细底色的组合需要实际截图。
- 嵌套表场景：在明细或单元格里放一张 ≥5 行的子表，确认子表第 5 行是否被外层 `tbody--ruled` 的选择器误伤（差距 #1）。
- 明细展开/收起瞬间，第 5 行与明细行的边框色是瞬变还是过渡；需要录屏或读 computed transition 值（差距见“不属于 TableBody 代码”第三条）。
- 读屏软件里，表身主行与展开钮是否重复播报 `expanded`（`aria-expanded` 同时存在于 `tr` 和 `button`）。
- 窄屏横向滚动时，明细行仍贴容器左缘且宽度等于可视宽度（参考 `table.check.ts:484-528`）；当前用同一个 `--table-viewport` 变量，但需要实际滚动确认。

##### 复核

- 已检查的变体/状态：`ruled` 关闭/打开；1–12 行；第 5 行收起/展开/正在收起；最后一行带明细；选中行与悬停行上的 ruled 线；`stickyFirstColumn` 下的明细行；嵌套表推演；浅色/暗色令牌对照。
- 已检查的参考文件：`Table.tsx`（TableBody、TableRow、DetailRow、TableCell、规则常量）、`Table.stories.tsx`（Playground、Ruled、Sticky、StickyHeader、Selectable、RichCells、Expandable、ExpandAll、ExpandableSticky）、`table.check.ts` 全篇、`Table.test.tsx:236-249`、`lib/motion.ts:17-38`。
- 已检查的当前文件：`TableBody.vue`、`Table.vue`、`TableRow.vue`、`TableCell.vue`、`TableHead.vue`、`TableHeaderCell.vue`、`TableExpander.vue`、`Table.demo.vue`、`Table.test.ts`、`_tokens.scss`。
- 未覆盖：未启动开发服务，未做浏览器截图/读屏实测；`TableBody` 无独立 demo/test（按 `scripts/audit.mjs` 属允许的父级覆盖，但第 3 条组合状态确实缺覆盖）。
- 结论边界：本报告不修改任何源码；第 1、2 条是 TableBody 自身代码差距，第 3 条是验证差距，第 4 条仅可维护性；行级 ARIA 与过渡归 `TableRow` 条目处理。


</details>

<a id="audit-display-tablecell"></a>

### display / TableCell

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/TableCell.md`

<details>
<summary>展开 TableCell 的完整审计</summary>

#### TableCell

##### 结论
- 参考对应：`packages/ui/src/components/table/Table.tsx` 的 `TableCell`（542-589）；故事 `apps/docs/stories/Table.stories.tsx`；检查 `apps/docs/browser-checks/table.check.ts`。清单没有独立的 TableCell 参考，按父级 Table 上下文审计。
- 总体差距：轻微
- 一句话：单元格的 36/44px 行高、12/16px 内边距、1px 下边线、数字等宽排版、冻结首列底色和 reveal 悬停/聚焦显隐与参考基本 1:1；剩余差距集中在演示排版、原生 `<td>` 属性类型与 `scope` 可覆写性、以及专项回归测试。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 演示站的批次行头没有使用技术字体，参考故事的 ID 列是 `font-tech` | `Table.stories.tsx:62`、`187`、`235`、`374` 都是 `<TableCell rowHeader className="font-tech">` | `Table.demo.vue:242`、`283`、`323`、`455`、`490`、`509`、`540`、`566` 全部写成 `<TableCell row-header>`，没有 `font-tech` 或等价 class；`TableCell.vue:103-105` 只设置 `font-weight: 500` | 演示站每张表的批次号都用正文字体，参考故事里 Space Grotesk 的等宽技术字形消失，ID 列的视觉签名和参考不一致。组件本身支持 class，属于演示对齐问题，不是 TableCell 渲染缺失 | 轻微 |
| 2 | 行内操作的演示用两个文字按钮，不是参考的紧凑图标按钮，无法验证 reveal 里的图标排布 | `Table.stories.tsx:254-260` 在 `reveal` 格里放两个 `IconButton size="sm"`（`aria-label` 为复制/打印链接）；`table.check.ts:107-131` 也是按 `td:last-child button` 验证隐藏/悬停/聚焦 | `Table.demo.vue:353-364` 放的是两个 `Button variant="text" size="sm"`（“明细”/“勾选”），并在 `659-661` 给操作列固定 `10rem` | 演示里的 reveal 区明显更宽、更少图标密度；无法看到参考那种 24-32px 图标按钮在单元格里的对齐、间距和裁切效果。`TableCell.vue:119-127` 的 reveal 容器本身仍是 `inline-flex; gap: 0.25rem`，与参考 `gap-1` 一致 | 轻微 |
| 3 | 原生 `<td>` 属性没有进入 prop 类型，`scope` 也不能被使用方覆写 | `Table.tsx:527` 用 `Omit<ComponentProps<"td">, "align">` 继承全部原生 td 属性；`Table.tsx:555-557` 先展开 `scope="row"` 再展开 `{...props}`，`scope` 可以被覆盖；`Table.test.tsx:45` 直接使用 `colSpan={2}` | `TableCell.vue:14-26` 只声明 `numeric` / `align` / `rowHeader` / `reveal` 四个自有 prop；`TableCell.vue:38-40` 用 `:scope="rowHeader ? 'row' : undefined"` 固定写出，Vue 的自动 attrs 透传不能覆盖显式绑定 | 普通 `colspan` / `rowspan` / `headers` / `abbr` 仍能透传到 DOM，但 TypeScript 和 IDE 没有参考那样的原生属性补全/检查；复杂表格需要 `scope="rowgroup"` 等语义时，当前写法无法覆盖，和参考 API 不一致 | 轻微 |
| 4 | `colSpan` 没有作为 prop 声明，TableRow 计算展开明细的列数时读不到它 | `Table.tsx:305-312` 的 `countCells` 读取 `child.props.colSpan`；`Table.test.tsx:45`、`298` 用 `colSpan={2}` 验证展开明细按 2 列通栏 | `TableCell.vue:14-26` 没有 `colSpan`；`TableRow.vue:103-107` 只读 `(node.props).colSpan`；`Table.demo.vue:411` 用的是小写 `colspan="5"`；`TableRow.vue:114-125` 只能在挂载后按 DOM 的 `colSpan` 修正 | 客户端通常在挂载后立即修正，普通交互看不到问题；SSR/水合或“首帧就展开且名称格跨列”的场景，明细行可能先按 1 列渲染，再跳到正确列数 | 轻微 |
| 5 | TableCell 的关键状态没有专项测试或当前项目的浏览器检查 | `Table.test.tsx:224-234` 锁 reveal 包装层的 `[@media(hover:hover)]:opacity-0`、`group-hover/row:opacity-100`、`group-focus-within/row:opacity-100`；`251-263` 锁冻结格的 `first:bg-(--row-bg)`；`354-373` 锁展开主行的 `border-b-transparent`；`table.check.ts:107-131` 用计算透明度验证隐藏/悬停/键盘聚焦；`160-198` 验证冻结格不透明、压在上层 | `Table.test.ts:73-75` 只验证 `rowHeader` 输出 `<th scope="row">`；`78-102` 只验证 `numeric` 类名；`128-131` 只验证 `ef-table__cell--sticky` 类名。`Table.test.ts` 全文没有 reveal、没有 `--row-bg` / 背景不透明、没有 `tbody td` 边框断言；项目也没有 `browser-checks` 脚本 | 当前静态 CSS 看起来正确，但后续改 TableRow/TableCell 时，参考已经锁住的“平时隐藏、悬停显示、键盘聚焦显示、冻结格不透明、展开行无下边线”会静默回归，且没有运行证据 | 轻微 |

##### 需浏览器确认

- reveal 的静止/悬停/键盘状态：在 `hover: hover` 设备上初始 `opacity: 0`，鼠标移到任意一行只显示该行，Tab 进入隐藏按钮时该行显示；触屏设备常显。参考 `table.check.ts:107-131`；当前对应 `TableCell.vue:120-127` + `TableRow.vue:274-294`，静态规则一致但未实跑。
- 冻结首列：320px 容器里横向滚 120px 后，首格是否仍贴左、背景是否不透明、是否压住第二列；选中行和悬停行的 `--row-bg` 是否与参考的 `--ef-surface-muted` / 5% 墨色混底一致。参考 `table.check.ts:133-202`；当前 `TableCell.vue:111-116` + `Table.vue:193-195`。
- 冻结首列右侧的分隔线：只在横向溢出时出现，纵向溢出时不应出现。参考 `Table.tsx:566-571` 的 `group-data-overflowing/table:first:border-r`；当前 `Table.vue:193-195` 也只在 `[data-overflowing]` 时加，但需看实际 1px 是否造成列宽跳动。
- 36/44px 实际行高、12px 水平内边距、首末格 16px、`border-collapse: separate` 下的 1px 下边线；亮/暗主题各看一遍。参考 `Table.tsx:522-525`、`427`；当前 `TableCell.vue:60-85`、`68-73`。
- 数字列的 Space Grotesk / `tnum` 实际字形：列宽、右对齐、千位/小数对齐是否与参考一致。参考 `Table.tsx:564` + `theme.css:306-307`；当前 `TableCell.vue:97-101`。
- 演示站补上 `font-tech` 后，批次 ID 的视觉宽度与参考故事的列宽是否一致；以及 reveal 改成参考的 `IconButton size="sm"` 后，图标垂直居中和 4px 间距是否成立。
- 真实浏览器里 `scope` 被使用方覆盖、`colSpan` / `rowSpan` 透传时的表格语义和无障碍树；静态代码只能确认当前默认 `rowHeader` 的 `scope="row"`，无法确认复杂表头场景。

##### 复核

- 已检查的变体/状态：`td` 与 `th[scope=row]`、`numeric` 默认右对齐、`align="start|center|end"`、`size="sm|md"`、`sticky` 首列（普通/选中/悬停）、`reveal` 静止/行悬停/行内聚焦/触屏常显、最后一行去掉下边线、`ruled` 第五行加重线与展开明细的边框交接、表头行不套用表身行为、`colspan` 透传、强制色模式（组件自身无额外规则）、亮/暗主题 token。
- 已确认对齐：行高 36/44px（`Table.tsx:522-525` / `TableCell.vue:60-85`）；水平内边距 12px、首末格 16px（`Table.tsx:427` / `TableCell.vue:62-73`）；下边线 1px `--ef-line`、最后一行 0（`Table.tsx:560` / `TableCell.vue:64,76-78`）；`numeric` 的 `font-tech` + `tabular-nums`（`Table.tsx:564` / `TableCell.vue:97-101`，当前还显式补了 `font-feature-settings: "tnum" 1`）；`rowHeader` 500 字重（`Table.tsx:565` / `TableCell.vue:103-105`）；冻结首列 `left:0; z-index:1` 和不透明底色（`Table.tsx:430,566-571` / `TableCell.vue:111-116`）；reveal 的 `inline-flex`、4px gap、`vertical-align:middle`、200ms `ease` 透明度过渡和 `hover:hover` 默认隐藏（`Table.tsx:575-584` / `TableCell.vue:119-127` + `TableRow.vue:274-294`）；默认 `th scope="row"` / `td` 无 scope（`Table.tsx:556` / `TableCell.vue:38-40`）；class/style/原生属性自动透传。
- 已核对但不列为差距：表格根 `line-height: 1.4`（`Table.vue:174`）与参考 `text-sm` 的 1.4286 相差约 0.4px（14px 字号），不构成可见排版差异；参考 `TableCell` 本身不含图标，图标差异只存在于演示故事。
- 不在本条目范围：行头前的 `TableExpander` 三角和列头排序三角分别属于 `TableExpander` / `TableHeaderCell`，TableCell 本身不渲染图标；本报告只在 reveal 演示中涉及图标按钮。
- 未覆盖：真实浏览器截图和像素对比、触屏设备、RTL、强制色渲染、SSR/水合首帧、`npm pack` 后的消费者验证；当前项目没有 Storybook 和 `browser-checks`，清单里的 `table.check.ts` 只能作为参考行为说明，无法直接在本项目运行。TableCell 没有独立 demo/test，父级 `Table.demo.vue` / `Table.test.ts` 只覆盖基础用法。


</details>

<a id="audit-display-tableexpander"></a>

### display / TableExpander

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/TableExpander.md`

<details>
<summary>展开 TableExpander 的完整审计</summary>

#### TableExpander

##### 结论
- 参考对应：`packages/ui/src/components/table/Table.tsx` 的 `TableExpander`（370–419 行）；故事 `apps/docs/stories/Table.stories.tsx`（371–385 行）；浏览器检查 `apps/docs/browser-checks/table.check.ts`（374–482 行）；设计规范 `docs/design/components/data-display.md`（329–339 行）。
- 总体差距：轻微
- 一句话：默认视觉与交互已经对齐——24px 方钮、8px 实心三角、40px 点击区、200ms 旋转、`aria-expanded` / `aria-controls` 和点击拦截都与参考一致；剩余差异集中在父行重复的 `aria-expanded`、鼠标指针、明细插槽的行上下文范围，以及 `class` 覆盖权重。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 父级 `<tr>` 多输出一份 `aria-expanded` | `Table.tsx` 274–286：主行只有 `aria-selected` 和 `data-expanded`，没有 `aria-expanded`；展开状态只由钮表达（394–395 行） | `TableRow.vue` 231 行：`:aria-expanded="hasDetail ? open : undefined"`；展开钮自身在 63 行也输出 `aria-expanded` | 表格行和钮各带一份展开状态，读屏在行/钮之间移动时可能重复播报“已展开/已收起”；行本身不可操作 | 轻微 |
| 2 | 行上下文的作用域包住了明细插槽 | `Table.tsx` 288–299：`RowContext.Provider` 只包主行 `<tr>`，`DetailRow` 在 Provider 外 | `TableRow.vue` 197 行在 setup 顶层 `provide`；明细行和 `#detail` 插槽（239–265 行）也在这个作用域内 | 在明细内容里放 `TableExpander` 时，当前会渲染并切换父行；参考中它拿不到行上下文，不会渲染。属于边界用法 | 轻微 |
| 3 | 鼠标指针是手型，参考未声明、Tailwind v4 默认箭头 | `Table.tsx` 400–408 的类名里没有 `cursor-*`；参考样式入口 `packages/ui/src/styles/index.css` 10 行引入 Tailwind v4，preflight 的按钮默认 `cursor: default` | `TableExpander.vue` 92 行：`cursor: pointer` | 悬停时指针形状不同；不影响点击、键盘或触屏操作 | 轻微 |
| 4 | `class` 覆盖尺寸/颜色受 scoped 权重限制 | `Table.tsx` 400–408 用 `cn(...)`；`lib/cn.ts` 35–37 用 `tailwind-merge`，后传的 `size-8` / `text-ink` 会替换基础工具类 | `TableExpander.vue` 60 行合并 `attrs.class`，但 75–121 行的 scoped 选择器 `.ef-table__expander[data-v-*]` 权重高于单个工具类 | 传 `class="size-8"`、`class="text-ink"` 等不能改变默认 24px 和颜色；`style` 可以覆盖。默认外观不受影响 | 轻微 |

##### 已对齐项
| 维度 | 参考 | 当前 | 结论 |
|------|------|------|------|
| 图标 | `Table.tsx` 410–416 用 `TriangleRight`，`size={8}`；路径见 `TriangleRight.tsx` 4–6 行：`M7 4l12 8-12 8z`，实心、无描边 | `TableExpander.vue` 67–71 行用同一图标、`:size="8"`；路径见 `TriangleRight.ts` 5 行，完全一致 | 一致 |
| 按钮尺寸 | `size-6`，即 24×24；`inline-flex`、`shrink-0`、居中、`align-middle`（400–405 行） | 80–92 行：`1.5rem` 宽高、`inline-flex`、`flex-shrink: 0`、居中、`vertical-align: middle` | 一致 |
| 点击区 | 伪元素 `after:-inset-2`（401–403 行），24px 外扩 8px 到 40px | 98–102 行：`::after { inset: -0.5rem; }`，外扩 8px 到 40px | 一致 |
| 颜色 | `text-ink-secondary`；悬停 `bg-ink/5` + `text-ink`（401、405 行） | 90 行 `--ef-ink-secondary`；104–107 行 `color-mix(in srgb, var(--ef-ink) 5%, transparent)` + `--ef-ink` | 一致，色值令牌相同 |
| 动效 | `transition-colors` + `duration-(--duration-fast)` + `ease-standard`；图标 `transition-transform`，展开 `rotate-90`（404、412–415 行） | 93–95 行按钮过渡 200ms/ease；115–120 行图标过渡 200ms/ease，展开 `rotate: 90deg` | 一致，令牌值均为 200ms / ease |
| 切换 | 先调用外部 `onClick`，再在未 `preventDefault` 时 `row.toggle()`（396–399 行） | 45–52 行同样的顺序和 `defaultPrevented` 判断 | 一致 |
| ARIA | 按钮 `aria-label` 默认“明细”，输出 `aria-expanded`；仅展开时输出 `aria-controls`；图标对读屏隐藏（394–395、410–416 行） | 62–71 行：同样的默认标签、`aria-expanded`、展开时才绑定 `aria-controls`，图标 `aria-hidden` | 一致 |
| 不可展开行 | 没有行上下文时返回 `null`（386–387 行） | 57 行 `v-if="row"`，没有上下文不渲染 | 一致 |
| 排版/间距 | 参考故事用 `span.flex items-center gap-2` 把钮和文字隔开 8px（374–378 行）；组件自身不加外边距 | 演示站 `.demo-name` 663–667 行同样用 `gap: 0.5rem`；组件自身不加外边距 | 一致（间距由使用方容器负责） |

##### 需浏览器确认
- 40px 点击区：`::after` 在冻结首列、滚动容器边缘、单元格边界附近是否会被裁切；参考检查只探了钮左侧 -6px 的点（`table.check.ts` 457–482 行），当前实现为静态样式，未做浏览器验证。
- 焦点环：24px 钮外 2px 环、2px 偏移（`TableExpander.vue` 96 行；参考 `focusRing` 为 2px / 2px），在 `<th>`、冻结首列、亮/暗主题下是否被裁切或与底色混在一起。
- 图标光学居中：8px 三角在 24px 方钮内、以及 `rotate: 90deg` 的旋转中心，需在亮/暗主题和 `prefers-reduced-motion` 下看一遍。
- 悬停叠色：按钮 `ink` 5% 叠在行悬停的 `ink` 5% 上时的实际观感；以及手型指针与参考箭头的差异是否保留。
- 键盘：原生 `<button>` 的 Enter/Space、收起后焦点仍留在钮上；当前测试只触发 `click`（`Table.test.ts` 195–305 行），参考浏览器检查覆盖了键盘（374–455 行）。
- `class` 覆盖：传 `size-8` / `text-ink` 等工具类时是否能按预期改变尺寸和颜色；静态判断会被 scoped 选择器权重压住。

##### 复核
- 已检查的变体/状态：默认收起、展开、悬停、`focus-visible`、禁用（当前额外支持）、不可展开行、受控/非受控、`aria-expanded` / `aria-controls`、外部 `onClick` 拦截、点击明细内部、图标 90° 旋转、亮/暗令牌、`prefers-reduced-motion`。
- 未覆盖：真实浏览器截图与计算样式、明细插槽里放展开钮的边界效果、RTL、强制颜色模式、SSR、原生 Web Components 包装、`ref` 转发。
- 备注：当前组件额外提供 `label` prop（`TableExpander.vue` 18–22 行），并额外定义禁用色/禁用指针（109–112 行）；参考只定义了 `aria-label`，没有单独的禁用视觉。这些属于额外能力，不计为缺陷。`TableRow.vue` 文件头示例 27 行没有像参考故事那样包 8px 间距容器，若照抄示例，文字会贴住按钮；演示站本身已按 8px 间距使用，属文档示例问题，不是组件运行时差距。


</details>

<a id="audit-display-tablehead"></a>

### display / TableHead

- 总体：**中等**
- 差距：0 严重 / 1 中等 / 2 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/TableHead.md`

<details>
<summary>展开 TableHead 的完整审计</summary>

#### TableHead

##### 结论
- 参考对应：`packages/ui/src/components/table/Table.tsx` 的 `TableHead`（161–176 行）及其配套 `TableHeaderCell`（445–520 行）；参考没有独立的 TableHead 文件。故事为 `apps/docs/stories/Table.stories.tsx` 的 Playground / Sortable / Selectable / MutedHeader / Sticky / StickyHeader / StickyBoth，浏览器检查为 `apps/docs/browser-checks/table.check.ts`（排序、键盘焦点、勾选、吸顶/冻结）。
- 总体差距：中等
- 一句话：`TableHead` 在 `Table` 内与参考一致（`<thead>`、band 反转主题、head 区段上下文、运行时属性透传）；真正的视觉缺口在表头排序格——首/末列的可排序 `th` 仍保留 1rem 单元格内边距，叠加按钮内边距后比参考多 16px，列名与表身错位，外侧一条点击/悬停/焦点区也失效。另有单独使用默认主题、props/ref 类型两处轻微差异。

##### 逐项核对
| 维度 | 参考证据 | 当前实现 | 结果 |
|---|---|---|---|
| 结构 | `TableHead` 包一层 `SectionContext.Provider value="head"`，根节点是原生 `<thead>`（Table.tsx:161–175） | `provide(TableSectionKey, "head")`，根节点是原生 `<thead>`（TableHead.vue:9、17–20） | 一致；都是结构包装器，没有额外 DOM |
| 主题切换 | band 时 `<thead data-theme="inverse">`，muted 时不输出；默认上下文 `headerVariant:"band"`（Table.tsx:39–45、165–171） | 按注入的 `headerVariant` 计算 `theme`，band 输出 `inverse`，muted 输出 `undefined`（TableHead.vue:11–14、18） | `Table` 内一致；单独使用时见差距 2 |
| 图标 | 排序三角 `TriangleRight`，`size={8}`，路径 `M7 4l12 8-12 8z`；未排序 `rotate-90`、升序 `-rotate-90`、降序 `rotate-90`（Table.tsx:504–512；TriangleRight.tsx:3–8） | 同一 `TriangleRight`、同一路径、`:size="8"`；基础 `rotate:90deg`，升序且非降序时 `-90deg`（TableHeaderCell.vue:77–81、183–208） | 一致；图标本身与方向映射相同 |
| 排版 | `h-8 font-medium whitespace-nowrap`；表格 `text-sm text-ink`，行高 1.4（Table.tsx:154、477；theme.css:319–320） | 表头 32px、`font-weight:500`、`white-space:nowrap`；表格 `font-size: var(--ef-text-sm)`、行高 1.4（TableHeaderCell.vue:97–103；Table.vue:174、188） | 字号 14px、字重 500、行高 1.4、不折行均一致 |
| 尺寸 | 表头 32px；按钮 32px；三角 8px；文字与三角间距 6px（Table.tsx:477、494、504–505） | 表头 `height:2rem`；按钮 `height:2rem`；间距 `0.375rem`；图标 8px（TableHeaderCell.vue:98、153、155、77–80） | 主体一致；首/末列可排序格的内边距例外，见差距 1 |
| 颜色/主题 | band：`bg-surface text-ink`；muted：`bg-surface-muted text-ink`；三角排序后 `text-accent-ink`（Table.tsx:439–443、508–511） | band：`var(--ef-surface)` / `var(--ef-ink)`；muted：`var(--ef-surface-muted)` / `var(--ef-ink)`；排序后 `var(--ef-accent-ink)`（TableHeaderCell.vue:119–127、195–198） | 一致；反转主题令牌链也相同（theme.css:178–239；_tokens.scss:174–225）。静态探针实测亮色 band 头为 `#191919` 底、白字 |
| 动效 | 三角 `transition-[opacity,rotate] duration-fast ease-standard`；未排序 opacity 40%，悬停/排序后 100%（Table.tsx:506–512） | `transition: opacity, rotate` 均用 `--ef-duration-fast` / `--ef-ease-standard`；基础 opacity 0.4，悬停/排序后 1（TableHeaderCell.vue:183–198） | 一致；200ms ease，无额外进出场动画 |
| 交互 | 可排序列名是铺满整格的 `<button>`，点击/Enter/Space 都走同一路径；点击后传“下一个方向”（Table.tsx:487–514、490–492） | 可排序列名是 `width:100%` 的按钮，点击 `emit('sort', nextDirection())`；`nextDirection` 同样在 ascending / descending 间切换（TableHeaderCell.vue:66–82、46–48） | 方向与键盘行为一致；首/末列按钮没有铺满整格，见差距 1 |
| ARIA | `th scope="col"`；`aria-sort` 只写在当前排序列；三角 `aria-hidden`（Table.tsx:472–475；Table.test.tsx:206–210） | `scope="col"`；`:aria-sort="sort ?? undefined"`；`TriangleRight` 输出 `aria-hidden="true"`（TableHeaderCell.vue:52–64；Table.test.ts:169–176） | 一致；未排序列不输出 `aria-sort`，排序按钮的可访问名是列名 |
| 表头行 | 表头里的 `<tr>` 只透传普通属性，不加 `aria-selected`、悬停、选中、展开行为（Table.tsx:264–269） | `TableRow` 在 `section === 'head'` 时只渲染 `<tr v-bind="rowAttrs" :class="ownClass">`（TableRow.vue:208–216） | 一致；表头行不会误带表身状态 |
| 属性/类型 | `TableHeadProps = ComponentProps<"thead">`，`<thead {...props}>` 透传原生属性（Table.tsx:161、168–173） | 运行时 attrs 自动 fallthrough 到 `<thead>`；但没有声明 props / expose，`TableHeadProps` 由实例 `$props` 推导（TableHead.vue:1–21；src/types/props.ts:159） | 运行时 class/style/data-* 可用；类型与 DOM ref 不等价，见差距 3 |

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|---|---|---|---|---|
| 1 | 可排序的首/末列表头多保留 1rem 单元格内边距 | `Table.tsx:427` `cellPadding = "px-3 first:pl-4 last:pr-4"`；`:480–481` 可排序时改用 `p-0`，把首/末内边距完全让给按钮；`:499` 按钮自己补 `pl-4` / `pr-4`。 | `TableHeaderCell.vue:105–110` 先给首/末 `th` 1rem；`:129–132` 的 `&--sortable { padding:0 }` 是单类选择器，权重低于前面的 `:first-child` / `:last-child` 复合选择器，首/末列的左/右 padding 没有被清掉；`:167–172` 按钮又补 1rem。静态探针：首列 `th` padding-left 16px、按钮左缘再 +16px、文字距格边 32px；末列右同理；中间列 `th` 为 0、文字距格边 12px。 | 首列排序表头“批次”比表身首列多缩进 16px；末列“载重（吨）”比表身数字列多内缩 16px。`th` 外侧 16px 是死区：不触发按钮悬停、不可点，键盘焦点环也只包住缩窄后的按钮，而不是整格。 | 中等 |
| 2 | 单独使用 `TableHead` 时没有 band 默认反转主题 | `Table.tsx:39–45` lazy context 默认 `headerVariant:"band"`；`:165–171` band 时输出 `data-theme="inverse"`。 | `TableHead.vue:11–14` `inject(TableContextKey)` 没有默认值；没有 `Table` 父级时 `table` 为 undefined，`theme` 也为 undefined，`<thead>` 不输出 `data-theme`。 | 边界用法：单独渲染 `TableHead`（或放进非 `Table` 容器）时，band 表头里的 Checkbox、焦点环、排序三角按页面主题而非反转带主题取色；在 `Table` 内不受影响。 | 轻微 |
| 3 | `thead` 原生属性与 DOM ref 的 API 不等价 | `Table.tsx:161` `TableHeadProps = ComponentProps<"thead">`；`:168–173` `<thead ... {...props}>` 把 `id`、`aria-*`、`style`、事件和 ref 落到 `thead`。 | `TableHead.vue:1–21` 没有 `defineProps` / `defineExpose`；运行时 Vue attrs 仍会 fallthrough 到 `thead`，但 `src/types/props.ts:159` 的 `TableHeadProps` 由实例 `$props` 推导，不能静态列出全部 thead 属性；组件 ref 拿到的是实例，不是 `<thead>` DOM。 | TypeScript/TSX 使用者不能按参考的 `TableHeadProps` 传原生属性；需要直接聚焦或测量表头 DOM 时，得先拿组件实例再取 `$el`。 | 轻微（API/类型） |

##### 关键实测
用 `dist/styles.css` 和与当前组件相同的 class 做本地静态探针（不启动开发服务器），亮色、`data-theme="inverse"`、`md`：

| 位置 | 当前 `th` padding | 当前按钮 padding | 文字/图标距格边 | 参考应为 |
|---|---:|---:|---:|---:|
| 首列左 | 16px | 16px | 32px | 16px |
| 中间列左 | 0 | 12px | 12px | 12px |
| 末列右 | 16px | 16px | 32px | 16px |

这组数值与上面的 CSS 权重分析一致：参考的首/末内边距只在按钮上出现一次，当前在 `th` 和按钮上各出现一次。

##### 非缺口差异
- 当前 `TableHeaderCell.vue:91–95` 在 `forced-colors: active` 下额外画一条 `CanvasText` 底边；参考没有。高对比模式下多一条分隔线，属于增强/差异，不是普通模式回归。
- 当前排序按钮显式 `cursor: pointer`（TableHeaderCell.vue:163）；参考依赖按钮默认光标。属于可用性增强。
- `TableHead` 运行时 attrs fallthrough 到 `<thead>`，与参考的 props spread 在 class/style/data-*/事件上等价；差异只在类型声明和 DOM ref（差距 3）。
- `TableHead` 本体没有独立图标、排版、尺寸、圆角、阴影或动效；这些全部由 `TableHeaderCell` 和表头行承担，因此没有“TableHead 自己的样式缺失”。

##### 需浏览器确认
- 在实际演示站亮/暗主题、`md`/`sm` 行高下，首/末列排序表头与表身首/末列的文字边缘是否正好差 16px；本次静态探针只复现了 CSS 组合。
- band 表头里的 Checkbox、焦点环和排序三角在真实组件树中的最终颜色与对比度；令牌链与参考一致，但仍建议按 `table.check.ts` 的排序/勾选用例走一遍。
- `stickyHeader` 与 `stickyFirstColumn` 同时开启时，左上角单元格的实际层级和滚动表现；选择器与参考相同，但需要真实滚动确认。
- 动态切换 `headerVariant`（band ↔ muted）时，`data-theme` 是否即时更新，以及表头内 Checkbox 的取色是否跟着切换。
- `forced-colors` 下当前额外表头底边是否符合预期。
- 单独使用 `TableHead` 的边界场景是否属于公开支持范围；若支持，差距 2 会从轻微升级为可见问题。

##### 复核
- 已检查的变体/状态：band 默认、muted、`sm`/`md`；排序未激活/升序/降序；`numeric` 默认右对齐、显式 `start`/`center`/`end`；可排序首列/中间列/末列；`stickyHeader`、`stickyFirstColumn`、两者同时；表头行不继承表身选中/展开状态；`data-theme` 输出；`scope` 与 `aria-sort`；属性 fallthrough；参考故事 Table.stories.tsx 的 Playground / Sortable / Selectable / MutedHeader / Sticky / StickyHeader / StickyBoth；参考检查 table.check.ts 的排序、键盘焦点、勾选、吸顶/冻结用例。
- 已核对当前测试：Table.test.ts:66–70（`data-theme`、`scope`）、122–126（muted 与 sticky 类）、149–176（排序方向、`aria-sort`、图标 aria-hidden）；这些测试没有覆盖首/末列的实际几何与点击区，所以差距 1 未被测试捕获。
- 未覆盖：真实浏览器截图与像素对比（本次只做了本地静态探针）、`<ef-table-head>` 自定义元素宿主、运行时键盘/点击验证、RTL（两边都把冻结列固定在 `left`，属于共同行为，不是本组件差距）。


</details>

<a id="audit-display-tableheadercell"></a>

### display / TableHeaderCell

- 总体：**中等**
- 差距：0 严重 / 0 中等 / 2 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/TableHeaderCell.md`

<details>
<summary>展开 TableHeaderCell 的完整审计</summary>

#### TableHeaderCell

##### 结论

- 参考对应：`reference-endfield/packages/ui/src/components/table/Table.tsx` 的 `TableHeaderCell`（445–520 行）；故事 `apps/docs/stories/Table.stories.tsx` 的 `Sortable`（87–140 行）；浏览器检查 `apps/docs/browser-checks/table.check.ts`（38–105 行）；规范 `docs/design/components/data-display.md`（292、300–304 行）。
- 总体差距：中等
- 一句话：结构、ARIA、排序方向、图标、动效和表头主题基本逐项对齐；主要缺口是首/末可排序列把单元格与按钮的内边距叠加成 32px，造成列名与数字错位、边缘 16px 不可点，另有排序能力非响应式和光标样式差异。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 首/末可排序列的内边距叠加，整格点击和焦点环不完整 | `Table.tsx:480-481`：能排序时 `th` 用 `p-0`，注释明确“整格都能点”；`Table.tsx:493-501`：按钮用 `px-3 [th:first-child>&]:pl-4 [th:last-child>&]:pr-4`，首/末的 16px 只加在按钮上 | `TableHeaderCell.vue:105-110` 给 `th` 加 `first-child:padding-left:1rem` / `last-child:padding-right:1rem`；`:129-132` 的 `--sortable { padding:0 }` 特异性低于 `:first-child`，清不掉这 16px；按钮在 `:166-172` 又加一次 1rem。编译后 `.ef-table__header-cell[data-v]:first-child`（0,3,0）高于 `.ef-table__header-cell--sortable[data-v]`（0,2,0），因此首/末格实际是 16px 单元格内边距 + 16px 按钮内边距 = 32px | 首列可排序的“批次”比表身 `TR-*` 文字右移 16px；末尾可排序的“载重（吨）”右缘比下方数字左移 16px，破坏数字列右缘对齐；首/末格最外侧 16px 点到的是 `th` 而不是按钮，不触发排序；键盘焦点环也从单元格边缘内缩 16px。`Table.demo.vue:211-237` 正好把首列和末列都设为可排序，演示站可直接看到 | 中 |
| 2 | “可排序”状态只在 setup 时判断一次，不随 `onSort` 的出现/移除更新 | `Table.tsx:487`：每次渲染都用 `onSort ? <button> : children` 判定，`onSort` 可动态增删 | `TableHeaderCell.vue:42-43`：`const sortable = !!instance?.vnode.props?.onSort`，只在 setup 执行一次，没有 `computed`/`watch` | 列的可排序状态由数据异步决定时，首次无 `@sort` 则之后加上也不出现按钮；已有按钮在监听器移除后仍保留，点击只会发出无人接收的 `sort`，表现与参考的表头不一致 | 轻 |
| 3 | 排序按钮光标是手型，参考是默认箭头 | `Table.tsx:488-501` 的按钮类没有 `cursor` 工具类；Tailwind v4.3.3 preflight 不给 `button` 设 `cursor:pointer`，参考仓库非 Game 样式中也没有全局按钮手型规则 | `TableHeaderCell.vue:163` 显式 `cursor: pointer`；当前项目的 `TableExpander.vue:92` 同样用了手型，属于本项目全家桶的一致选择 | 悬停可排序表头时光标形态与参考不同；不影响点击或键盘。若目标是严格像素/交互对齐，应改为默认箭头；若保留项目统一手型，可接受 | 轻微 |
| 4 | forced-colors 下多一条表头下边线（非缺陷差异） | `Table.tsx:460-519` 的 `TableHeaderCell` 没有 `forced-colors` 规则；参考样式目录中也没有表头专用的高对比边线 | `TableHeaderCell.vue:91-95` 在 `forced-colors: active` 时给每个表头格加 `border-bottom: 1px solid CanvasText` | 高对比模式下表头与表身之间多一条分隔线；参考没有。该线能补回被系统色抹掉的边界，属于可保留的无障碍增强，但严格对齐时是可见差异 | 轻微（建议保留） |

##### 需浏览器确认

- 首/末可排序列的 32px 与参考 16px 内边距、表身文字/数字对齐、16px 点击死区：静态选择器已能确定，仍建议在亮/暗两套主题下截图确认像素位置。
- band 表头在亮色页/暗色页下的排序三角颜色（`--ef-accent-ink` 在 inverse 主题中分别为黄/芥末色）和焦点环与带子底色的对比度：代码路径正确，需用浏览器计算样式复核。
- 32px 表头高、8px 三角、6px 间距、200ms `ease` 的 opacity/rotate 过渡：源码值齐全，需确认实际渲染尺寸和过渡是否被全局样式覆盖。
- forced-colors 模式下新增的表头下边线与相邻单元格是否形成连续 1px 线、是否让表头高度多 1px。
- 首/末可排序格在键盘聚焦时，内缩的焦点环是否仍完整可见、是否会被表格滚动容器裁切。

##### 复核

- 已检查的变体/状态：普通文字列、`numeric` 数字列、`align` 的 start/center/end、`sort` 为 null/ascending/descending、有/无 `onSort`、band/muted 表头、sticky 首列、sticky 表头、两者同开、亮色/暗色主题。
- 已对齐、未发现差距的项：
  - `th` 的 `scope="col"`、`aria-sort` 只在有 `sort` 时输出（当前 `TableHeaderCell.vue:52-65`；参考 `Table.tsx:471-485`）。
  - 排序按钮是原生 `type="button"`，Enter/Space 可触发；列名 + 8px 三角，三角 `aria-hidden="true"`（当前 `:66-82`；参考 `Table.tsx:487-514`；当前 `Table.test.ts:149-176` 覆盖点击和装饰性）。
  - 排序方向切换：升序再点变降序，其余变升序（当前 `:46-48`；参考 `Table.tsx:490-492`）。
  - 三角方向：未排/降序朝下，升序朝上；未排 40% 透明、悬停 100%，已排强调色（当前 `:183-208`；参考 `Table.tsx:504-513`）。
  - 三角尺寸/路径与参考相同：24 格、实心、8px，`TriangleRight.tsx` 的 path 一致。
  - 数字列三角在列名左侧（`flex-direction: row-reverse`），中间列 gap 6px、首末按钮内边距 16px 的逻辑与参考一致，只是被第 1 条的 `th` 内边距破坏。
  - band 表头通过 `TableHead.vue:12-18` 的 `data-theme="inverse"` 切换局部主题，与参考 `Table.tsx:163-175` 一致；焦点环、三角、复选框会跟随带子底色。
  - 动效令牌一致：`--ef-duration-fast: 200ms`、`--ef-ease-standard: ease`（当前 `_tokens.scss:309,313`；参考 `theme.css:361,366`）。
  - 粘性定位：`position: sticky` + 首列 `left:0; z-index:1`、表头 `top:0; z-index:1`、左上角 `z-index:2`，与参考 `stickyCell` / `stickyHead` / `stickyCorner` 一致。
- 未覆盖/待补：
  - 当前仓库没有 `browser-checks` 目录，排序的 Tab 焦点环、悬停透明度、旋转角度、`aria-sort` 只留在当前列这些行为没有浏览器级回归；参考由 `table.check.ts:38-105` 覆盖。
  - `node scripts/audit.mjs` 对 `TableHeaderCell` 只报两条提示：没有独立 demo、没有独立 test（由 `Table.demo.vue` / `Table.test.ts` 覆盖），不是阻断问题。
  - 未实测：真实浏览器截图、forced-colors 模式、RTL、触摸设备、非法 `sort` 值、运行时增删 `onSort` 的条件列。


</details>

<a id="audit-display-tablerow"></a>

### display / TableRow

- 总体：**中等**
- 差距：0 严重 / 2 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/TableRow.md`

<details>
<summary>展开 TableRow 的完整审计</summary>

#### TableRow

##### 结论
- 参考对应：`reference-endfield/packages/ui/src/components/table/Table.tsx` 的 `TableRow`（230-302）与 `DetailRow`（314-368）、`TableExpander`（370-419）；故事 `apps/docs/stories/Table.stories.tsx` 的 Expandable / ExpandAll / ExpandableSticky；浏览器检查 `apps/docs/browser-checks/table.check.ts`（374-528）；单测 `Table.test.tsx`（212-456）。
- 总体差距：中等（主路径对齐；选中行 + 冻结首列的悬停底色、`detail` 空值判定有实际可见问题）。
- 一句话：图标、24px 钮 / 40px 命中区、明细 0.75rem×1rem 排版、300ms 展开 / 200ms 收起、三角 90° 旋转、`aria-controls` 与 `inert` 收起都对齐；差异集中在选中行悬停的 `--row-bg`、`detail=null|false` 误判、`ref` 未透传以及多出的一层行级 ARIA。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 选中行 + `stickyFirstColumn` 悬停时，冻结的首格底色与整行不一致 | `Table.tsx:220-228`：`rowIdle` 才有 `hover` 与 `hover:[--row-bg:...]`；`rowSelected` 只有 `bg-surface-muted [--row-bg:var(--ef-surface-muted)]`；`Table.tsx:274-289` 按 `selected ? rowSelected : rowIdle` 二选一；故事 `Table.stories.tsx:291-308` 正是 selected 第 3 行 + 冻结首列 | `TableRow.vue:282-289` 的 `.ef-table__row:hover` 无论是否选中都把 `--row-bg` 改成 5% 墨混色；`TableRow.vue:298-309` 的 `.ef-table__row--selected:hover` 只重置了 `background`，没有重置 `--row-bg`；`TableCell.vue:111-116` 的冻结首格直接拿 `var(--row-bg)` 当不透明底 | 悬停选中行时，行身保持 `--ef-surface-muted`（亮 #e6e6e6 / 暗 #282828），冻结首格却变成 5% 墨混色（亮约 #f3f3f3 / 暗约 #202020），看起来像首格被单独提亮/压暗，和整行脱开 | 中等 |
| 2 | `detail` 为 `null` / `false` 时仍被当作“可展开” | `Table.tsx:250-252`：`detail !== undefined && detail !== null && detail !== false`，三者都排除；参考的 `DetailRow` 也只在 `detailPresence.mounted` 时渲染 | `TableRow.vue:82-84` 只判断 `props.detail !== undefined || !!slots.detail`，`null` / `false` 都会通过；`TableRow.vue:188-197` 随即提供非空行上下文，`TableExpander` 因而渲染，点开后在 `TableRow.vue:239-265` 生成一条空的明细行 | 常见写法 `:detail="row.remark"` 在 `remark` 为 `null` 时会多出一个能点的三角和一条空白明细；传 `false` 还会触发 Vue 的 prop 类型警告，但三角同样出现 | 中等 |
| 3 | 组件 `ref` 没有透传到 `<tr>` | `Table.tsx:276`：`ref={mergeRefs(rowRef, ref)}`，`Table.test.tsx:354-364` 明确断言 `ref.current === row`，其余属性也仍落在主行上 | `TableRow.vue:73` 的 `rowEl` 只服务内部测量，`TableRow.vue:220` 绑定后从未 `defineExpose`，也没有转发外部 ref；`<TableRow ref="row">` 拿到的是组件实例而不是 `HTMLTableRowElement` | 需要 `row.focus()`、`scrollIntoView()` 或按 DOM 量尺寸的使用方必须退回 `$el`，类型和参考不一致；从参考移植的 ref 测试会失败 | 轻微 |
| 4 | 主行上多输出一个 `aria-expanded` | `Table.tsx:274-287` 的 `<tr>` 只有 `aria-selected` / `data-selected` / `data-expanded`，没有 `aria-expanded`；展开状态只写在按钮上：`Table.tsx:394` `aria-expanded={row.expanded}` | `TableRow.vue:231` 额外输出 `:aria-expanded="hasDetail ? open : undefined"`，按钮上的 `aria-expanded` 在 `TableExpander.vue:63` 仍然保留 | 读屏在进入一行时可能先听到“行已展开/已折叠”，再到展开钮上听到同一状态；不是非法 ARIA（`row` 支持该属性），但比参考多一个状态源，容易重复播报 | 轻微 |
| 5 | `selected=false` 时无法输出 `aria-selected="false"` | `Table.tsx:277`：`aria-selected={selected}`。React 对显式 `false` 会渲染 `"false"`，只有 `undefined` 才省略；`Table.test.tsx:212-222` 也区分“未声明 selected”和“可选中但未选中” | `TableRow.vue:230` 用 `selected || undefined`，而 `selected` 又被 `withDefaults` 默认成 `false`，所以显式 `:selected="false"` 与“没传”都会省略属性 | 表格若用 `:selected="picked.has(id)"` 逐行绑定，读屏无法把未选中的行识别为“可选中、当前未选中”，只能在选中后才听到状态；与参考的 ARIA 语义不完全一致 | 轻微 |
| 6 | 行上下文的作用域比参考大：表头行和明细内容都能注入到 | `Table.tsx:264-270` 表头分支在 `RowContext.Provider` 之前提前返回；`Table.tsx:288` 的 Provider 只包住主行的 children，明细内容在 Provider 之外 | `TableRow.vue:188-197` 在 `setup` 里无条件 `provide`，早于 `TableRow.vue:210-216` 的表头分支；`TableRow.vue:239-265` 的明细行也在同一组件树里 | 在 `TableHead` 的行上误传 `detail` 时，表头格里的 `TableExpander` 会渲染并输出一个指向不存在明细的 `aria-controls`；在 `#detail` 内容里放展开钮也会切换外层行，而参考里它不会渲染 | 轻微 |
| 7 | 收放的等待机制与参考不同：固定 340ms 进入计时 + 依赖 `transitionend`，退场兜底读的是基础时长 | `usePresence.ts:33-56,84-97` 等元素上实际在跑的过渡/动画结束再卸载，没有动效就立即卸载；`motion.ts:24-38` 展开 300ms、收起由 `data-leaving` 切到 200ms | `TableRow.vue:88-92` 用 `enterTimer` / `leaveTimer`；`TableRow.vue:136-156` 的 `readLeaveMs()` 在 `is-leaving` 应用前读取，拿到的是 300ms 基础时长而不是 200ms 收起时长；`TableRow.vue:160-180` 依赖 200ms 时的 `transitionend` 提前收尾 | 正常浏览器里 `transitionend` 会在 200ms 卸载，兜底路径却要 320ms；如果过渡事件被隐藏元素/测试环境吞掉，收起后的明细会多保持约 120ms 的 `inert`。自定义动画或不是 transition 的收放也不会被等待 | 轻微 |

##### 需浏览器确认
- `stickyFirstColumn + selected + hover` 的亮/暗两套主题：确认冻结首格与行身的实际底色差（#1 的静态级联结论已明确，仍需截图留证）。
- 展开、收起、收到一半又点开：确认没有闪烁、没有明细高度跳变，尤其是 `transitionend` 与 320ms 兜底计时同时存在时的行为（#7）。
- 行级 `aria-expanded` 与按钮 `aria-expanded` 是否被读屏重复播报（#4），以及 `selected=false` 时是否缺少“可选中”提示（#5）——需要真实读屏，不是截图。
- `detail=null` 的条件绑定在真实数据里出现的频率（#2），需要业务页面确认是否值得在组件侧兜底。

##### 复核
- 已检查的变体/状态：表身普通/悬停/选中行、`stickyFirstColumn` 冻结首格、`reveal` 行内操作的悬停与 `focus-within`、展开/收起/`defaultExpanded`/受控 `expanded`、`#detail` 槽、表头行、不可展开行、收起中的 `inert`、收到一半重开、`ruled` 第 5 行与明细、明细通栏宽度与横向滚动吸附、Enter/Space 键盘路径、`aria-controls` 的添加与移除、图标路径/8px/90° 旋转、24px 钮/40px 伪元素命中区、亮暗主题令牌。
- 未覆盖：未启动演示站或浏览器截图，未用读屏器验证 ARIA 播报，未实测过渡帧时间；`TableRow` 没有独立 `.demo.vue` / `.test.ts`，行为由 `Table.demo.vue` 与 `Table.test.ts` 覆盖；本次为只读审计，未修改任何源码、未运行构建或测试。
- 明确对齐、不记为缺口：`TriangleRight` 的 path 与参考一致（`TriangleRight.tsx:4-7` / `TriangleRight.ts:5`）；展开钮 24px、伪元素外扩 8px 到 40px（`Table.tsx:400-403` / `TableExpander.vue:82-83,98-102`）；明细 `surface-sunken`、0.75rem/1rem、`text-sm`、`whitespace-normal`（`Table.tsx:342-360` / `TableRow.vue:317-321,359-363`）；展开 300ms / 收起 200ms 的 `grid-template-rows` 过渡（`motion.ts:24-38` / `TableRow.vue:331-351`）；`aria-controls` 只在展开时指向明细 id（`Table.tsx:394-395` / `TableExpander.vue:63-64`）。
- 当前额外实现，不构成参考缺口：高对比模式给选中行加 `outline`（`TableRow.vue:366-371`）；展开钮的 `disabled` 配色与 `cursor: pointer`（`TableExpander.vue:104-112`）。参考的 `detail` 是 ReactNode，当前是 `string` + `#detail` 槽，属于 Vue 侧的等价 API 形态，未计入差距。


</details>

<a id="audit-display-tablist"></a>

### display / TabList

- 总体：**中等**
- 差距：0 严重 / 2 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/TabList.md`

<details>
<summary>展开 TabList 的完整审计</summary>

#### TabList

##### 结论
- 参考对应：`packages/ui/src/components/tabs/Tabs.tsx` 的 `TabList`（L98–171）；故事 `apps/docs/stories/Tabs.stories.tsx` 的 Block、Capsule、CapsuleWide、Sizes、Overflow、Controlled、Wedge；tabs 没有 browser-check 文件。设计说明：`docs/design/components/navigation.md` L222–270、`docs/design/foundations/motion.md` L216。
- 总体差距：中等。
- 一句话：列表结构、胶囊间距与内边距、尺寸、颜色、楔形底线、滑动时长和键盘主路径都与参考对齐；差距集中在胶囊滑动底首次出现时的淡入、动态增删页签后不重新测量，以及 `ref`、键盘拦截、容器焦点这些 API 与 DOM 差异。

TabList 自身没有图标；block 的三角箭头在 `Tab.vue` L84–86，属于 Tab 的审计范围，本报告不计分。列表层只负责排列、滚动、测量和画滑动底。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 胶囊滑动底首次出现是 200ms 淡入，和选中胶囊的底色交接不同步 | `Tabs.tsx` L157–163 给列表加 `indicator`、`indicatorBox`、`after:z-0 after:rounded-full after:bg-surface-inverse`；`lib/motion.ts` L56 先 `after:hidden`，有 `data-indicator` 才 `after:block`；`useIndicator.ts` L59–67 第一次定位直接到位；`navigation.md` L265 明确“一开始选中的那一个是静止的” | `TabList.vue` L166–184 伪元素默认 `opacity: 0`，`data-indicator="on"` 时改为 1，且 transition 包含 opacity（L179–184）；`placeIndicator` 在首次定位时先加 `data-indicator-instant` 再删除（L98–113），然后才设 `data-indicator=on`（L113）；同一轮把选中胶囊自己的底和边线设为透明（L202–205），文字仍是 `--ef-ink-inverse`（`Tab.vue` L230–234） | 首次挂载、从 `display:none` 或零尺寸隐藏中恢复时，墨底会从透明淡入，而选中胶囊已经先让出底色；亮色主题下白字短暂落在白底上，暗色主题下深字短暂落在深底上，约 200ms 内对比不足。参考在首次挂载和隐藏恢复时是直接出现，不播这段淡入；从 `off` 到 `on` 的淡入两边一致 | 中等 |
| 2 | 页签子项动态增删或重排后不重新测量滑动底 | `useIndicator.ts` L91–115 每次渲染后都执行 `place`，L104–114 比较并重新挂载 ResizeObserver 的子元素；`navigation.md` L265 明确“前面多了一项……直接到位” | `TabList.vue` L118–121 只监听 `value` 和 `variant`；L123–133 只在 `onMounted` 观察一次 `node.children`，没有 `onUpdated`、没有子项数量 watch、没有重新 observe。新增、删除或重排页签后，如果列表和现有子项的尺寸不变（已有横向滚动时最常见），`placeIndicator` 根本不会被调用 | 动态插入分类、权限过滤、异步加载页签后，墨底可能仍停在旧页签下面，直到再次切换页签或改变栏宽才恢复；若新项插在选中项之前，错位会一直保留 | 中等 |
| 3 | 普通 `@keydown` 不能拦截方向键、Home、End；修饰键组合的行为也与参考不同 | `Tabs.tsx` L100、L108–110 先执行外部 `onKeyDown`，`event.defaultPrevented` 时直接返回；L121–141 的 switch 不检查修饰键，Shift、Ctrl、Alt 加方向键仍会移动；L220–223 页签自己的 `onClick` 先调用外部 handler，`defaultPrevented` 时跳过 `select` | 方向键由 Reka 挂在每个 trigger 的原生 keydown 上（`node_modules/reka-ui/dist/RovingFocus/useRovingFocusItem.js` L45–65），target 阶段先于 TabList 上冒泡的 `@keydown`；在 TabList 上写 `@keydown.prevent` 只能看到已经完成的焦点移动（除非用 capture）。同一文件 L54 在 `metaKey`、`ctrlKey`、`altKey`、`shiftKey` 时直接 return，所以 Shift 或 Ctrl 加方向键不移动，参考会移动 | 使用方想按参考的方式接管键盘（例如拦截横向键做页面级导航，或在 Shift 加方向键时扩展选择）做不到；参考的方向键是 focus 后 `target.click()`，页签自己的 `onClick` 若 `preventDefault` 还能拦住切换，当前 Reka 在 focus 时已经自动选中，click 拦截也来不及；修饰键组合的切换行为也和参考分叉。纯键盘用户走未加修饰键的主路径不受影响 | 轻微 |
| 4 | tablist 容器本身进入 Tab 序列，并带内联 `outline: none`；参考只有页签是停靠点 | `Tabs.tsx` L144–150 只给 div `role="tablist"`、`aria-orientation="horizontal"`、`onKeyDown` 和 class，没有 `tabindex`，也没有内联 style；`Tabs.test.tsx` L41–51 只断言页签的 tabindex | Reka `RovingFocusGroup.js` L138 给组根 `tabindex="0"`，L143 写 `style: { outline: "none" }`；`TabsList.js` L37–48 把这些合并到 `role="tablist"` 的 div。正常 Tab 进入时 `handleFocus`（`RovingFocusGroup.js` L79–99）会把焦点转到选中页签，所以主路径仍是一个停靠点；但点击胶囊列表的 4px 内边距会让容器自己获得焦点（mousedown 设 `isClickFocus`，focus 不重定向），此时方向键没有监听者，只会滚动列表（没有横向溢出时无反应）；键盘 Tab 进入和脚本聚焦会经过容器再被重定向到选中页签 | 点击胶囊内边距后焦点留在容器上，方向键不切页签，可能多一次 Tab 才回到页签；读屏也可能把 tablist 容器当成一个可聚焦对象。使用方若给列表写自定义 focus 样式，会被内联 `outline: none` 压掉。参考没有这个容器停靠点 | 轻微 |
| 5 | 公开的 ref 与类型不等价：ref 不直接指向 tablist 元素，也没有导出 div 属性类型 | `Tabs.tsx` L98–104、L147 用 `mergeRefs(listRef, ref)`，外部 `ref` 就是 `HTMLDivElement`；`tabs/index.ts` L1–10 导出 `TabListProps`（即 `ComponentProps<"div">`）；`Tabs.test.tsx` L296–303 断言 `ref.current === list` | `TabList.vue` L28 的内部 `listRoot` 是组件 ref，L142–146 绑在 `<TabsList>` 上；没有 `defineExpose`，也没有把外部 ref 合到 DOM。`dist/components/display/TabList.d.ts` L7 显示生成的 props 是空对象，没有 `TabListProps`。外部 `ref` 得到的是组件实例，需要经过 `$el` 才能拿 DOM | 从参考迁移的代码若用 `ref` 滚动页签栏、恢复焦点或调用 `scrollIntoView`，需要改写；TSX 和 IDE 没有 div 属性补全。运行时 attrs 仍会透传，ARIA 不受影响 | 轻微 |

##### 已对齐（无差距）

| 项目 | 参考值/证据 | 当前值/证据 |
|------|-------------|-------------|
| 结构 / ARIA | `Tabs.tsx` L144–150：`role="tablist"`、`aria-orientation="horizontal"`；`aria-label` 由使用方透传 | Reka `TabsList.js` L45–48 提供同样的 role 和 aria-orientation；`Tabs.test.ts` L71–73 验证 `aria-label` 落在 tablist 上 |
| 列表布局 | `Tabs.tsx` L152–153：`flex overflow-x-auto [scrollbar-width:thin]`，不换行 | `TabList.vue` L152–156：`display:flex`、`overflow-x:auto`、`scrollbar-width:thin`，flex 默认不换行 |
| capsule 间距 / 内边距 / 圆角 | `Tabs.tsx` L154–156：`gap-2 p-1`（8px 间距、4px 内边距）；L161 `after:rounded-full` | `TabList.vue` L159–164：`gap: 0.5rem`、`padding: 0.25rem`；L174 `border-radius: 999px` |
| 胶囊尺寸（列表高度来源） | `chip/capsule-style.ts` L11–14：`sm h-7 px-3 text-xs`，`md h-8 px-4 text-sm`；列表总高为 36px / 40px | `Tab.vue` L214–224：`sm` 1.75rem 高、0.75rem 内边距、`text-xs`；`md` 2rem 高、1rem 内边距、`text-sm`；加 4px 上下内边距后同为 36px / 40px。尺寸在 Tab 文件里，此处只核对列表总高 |
| 楔形底线 | `Tabs.tsx` L166：`border-b-2 border-ink` | `TabList.vue` L208–210：`border-bottom: 2px solid var(--ef-ink)`；L223–225 在高对比模式下改为 `ButtonText` |
| 滑动底颜色 / 层级 / 让位 | `Tabs.tsx` L157–163：墨底画在列表 `::after`，`after:z-0`、`bg-surface-inverse`；L235–239 选中胶囊在有指示时让出底色；L246–249 文字 `relative z-1` 压在墨底上 | `TabList.vue` L166–184：`z-index: 0`、`background: var(--ef-surface-inverse)`、`border-radius: 999px`；L202–205 有指示时选中胶囊边框和底色透明；`Tab.vue` L241–247 的胶囊文字 `position: relative`、`z-index: 1` |
| 换项动效 / 状态机 | `lib/motion.ts` L53–68：translate、width、height、opacity 一起过渡，200ms、`ease`；`useIndicator.ts` L49–67：只有换项才滑，第一次、同一项位移或改尺寸直接到位，没有当前项时原地淡出，`data-indicator-instant` 关闭过渡 | `TabList.vue` L92–113、L179–199：同样的 `--ef-duration-fast`、`--ef-ease-standard`；同样的 `data-indicator` 的 `on`、`off`、`instant` 三态；换项时宽度和位移一起过渡，不是缩放。首次淡入是上表第 1 条，不是这里的换项动效 |
| 测量公式 | `useIndicator.ts` L39–47：矩形差除以缩放，再减 `clientLeft` / `clientTop`，加 `scrollLeft` / `scrollTop`，保留两位小数 | `TabList.vue` L81–89：同一公式、同样的缩放修正和两位小数；`Tabs.test.ts` L232–277 验证了选中项切换后的 `--indicator-x` 与 `--indicator-w` |
| 键盘主路径 | `Tabs.tsx` L112–141：方向键左右循环、跳过禁用项、Home / End 到首尾 | Reka `RovingFocus/utils.js` L9–27 定义 Home / End / 方向键映射，`useRovingFocusItem.js` L45–65 执行循环和焦点移动；`Tabs.test.ts` L109–157 验证方向键、禁用项跳过和首尾跳转。当前还多支持 PageUp / PageDown，属于额外能力 |
| 禁用 / 无选中 / 量不到回退 | `useIndicator.ts` L23–37：量不到就清掉指示，没有当前项就标 `off`；各项照旧自己画选中态 | `TabList.vue` L45–50、L63–79 同样清理；L202–205 的让位只在 `data-indicator="on"` 时生效，量不到时选中的胶囊仍保留自己的墨底和边线 |
| 高对比模式 | `Tabs.tsx` L163：`forced-colors:after:bg-[Highlight]`；`capsule-style.ts` L24–36 选中胶囊用 Highlight / HighlightText；`Tabs.test.tsx` L264–294 覆盖 capsule 与 wedge | `TabList.vue` L212–226：滑动底和选中的胶囊改用 `Highlight`，楔形底线用 `ButtonText`；`Tab.vue` L303–355 覆盖选中胶囊、楔形、禁用项和焦点环。静态对齐 |
| 减少动态效果 | `styles/theme.css` L705–717：`prefers-reduced-motion: reduce` 下全部过渡和动画压到 0.01ms | `_tokens.scss` L464–475：同样的全局规则，滑动底会瞬移 |
| 故事覆盖 | `Tabs.stories.tsx` L27–50 Block、L52–96 Capsule 与 CapsuleWide、L98–127 Sizes、L129–145 Overflow、L147–169 Controlled、L177–213 Wedge；CapsuleWide 用 `max-w-sm`，Overflow 用 `max-w-md` | `Tabs.demo.vue` L28–156 覆盖同样的变体和状态；`.narrow` 24rem 对应 `max-w-sm`，`.medium` 28rem 对应 `max-w-md`，宽窄不一和 9 个页签横向滚动都有 |

##### 需浏览器确认

- 首次挂载胶囊 Tabs，以及从 `display:none` 恢复时，墨底是否真的以 200ms 淡入、选中文字在亮色和暗色主题下是否有可见的低对比窗口；这是本报告最主要的视觉待确认项。
- 在已有横向滚动的胶囊列表里，往选中项之前插入一个新页签（或删除、重排），墨底是否停在旧位置；静态上新增子项没有被 ResizeObserver 观察。
- 点击胶囊列表的 4px 内边距后，焦点是否落在 tablist 容器、方向键是否只滚动而不切换页签；静态上 Reka 的容器 tabindex 和 click-focus 路径会走到这里。
- 横向滚动后再切换页签，墨底是否仍贴着选中项；`scrollLeft` 已经算进 `--indicator-x`，但实际滚动容器和伪元素的裁剪关系需要看真实渲染。
- 胶囊焦点环（2px outline、2px offset）在列表上下边缘是否被 `overflow-x: auto` 裁掉；参考也有同样的 overflow，需并排对比。
- `forced-colors: active` 下墨底、楔形底线、选中胶囊和焦点环是否分别落到 Highlight / HighlightText / ButtonText；tabs 没有 browser-check，只能系统模拟。
- 真实字体（HarmonyOS Sans SC、Noto Sans SC）加载后胶囊宽度变化时，ResizeObserver 是否让墨底直接到位；以及 `prefers-reduced-motion` 下是否确实瞬移。

##### 复核

- 已检查的变体/状态：block、capsule、wedge；capsule 宽窄不一和横向滚动；md、sm；选中、未选中、禁用、无选中；受控 `v-model` 与非受控 `defaultValue`；方向键左右循环、Home / End、禁用项跳过；高对比模式、减少动态效果；隐藏容器和零尺寸回退；`scrollLeft` / 缩放修正；动态增删页签；`aria-label` 与 `class` 透传；外部 `ref` 和 `@keydown`。
- 当前 `Tabs.test.ts` 覆盖语义、键盘和胶囊测量（L63–277），但没有 reference 的 `ref`、block/wedge 无 `data-indicator`、forced-colors 断言（`Tabs.test.tsx` L296–322）；这些结论来自源码和依赖源码对照，不是测试通过。
- 未覆盖：真实浏览器截图和录屏；屏幕阅读器；触摸和指针悬停；RTL（当前 Reka 会按 RTL 翻转左右键，参考没有这层处理）；SSR / 水合首帧；真实字体度量和浏览器缩放；参考仓库和当前项目都没有改任何源码，也没有启动服务。


</details>

<a id="audit-display-tabpanel"></a>

### display / TabPanel

- 总体：**中等**
- 差距：0 严重 / 1 中等 / 2 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/TabPanel.md`

<details>
<summary>展开 TabPanel 的完整审计</summary>

#### TabPanel

##### 结论
- 参考对应：`packages/ui/src/components/tabs/Tabs.tsx` 的 `TabPanel`（326–360 行）；故事 `apps/docs/stories/Tabs.stories.tsx`；tabs 没有 browser-check 文件。
- 总体差距：中等。
- 一句话：语义、焦点和淡入触发条件基本对齐，但隐藏面板的内容没有按参考卸载，淡入缓动也有一档差异。

面板自身没有内建图标、排版、尺寸、圆角或颜色；参考 story 用 `border-t border-line p-4 text-sm text-ink-secondary`，当前 demo 用 `.panel` 给同样的边框、内边距和字色，这部分无差距。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 未选中的面板仍保留完整内容，参考只保留空的 hidden 容器 | `Tabs.tsx:349` `hidden={!selected}`；`Tabs.tsx:358` `{selected ? children : null}`；注释 `Tabs.tsx:330-333` 明确“隐藏的空容器” | `TabPanel.vue:33-42` 无条件渲染 `<slot />`；`Tabs.vue:118` 传 `:unmount-on-hide="false"`；Reka `TabsContent.vue:73` 在该值为 false 时始终渲染 slot；`TabPanel.vue:8` 的注释却写“隐藏的空容器” | 隐藏面板里的视频/音频会继续播放，计时器、轮询和 CSS 动画继续跑；表单状态在切换后保留，而参考会重置；多个面板同时存在会制造重复 id，可能让 `label for`、`getElementById` 命中隐藏面板；首次切到该面板时内部组件的挂载动画不会重播。使用方若用 CSS 覆盖了 `[hidden]` 的 `display`，所有面板内容会一起露出 | 中等 |
| 2 | 淡入缓动与填充模式不同 | `lib/motion.ts:41-42` 使用 `animate-fade-in` + `[animation-duration:var(--duration-fast)]`；`styles/theme.css:407` `--animate-fade-in: ef-fade-in 300ms ease-out both`，被 duration-fast 覆盖为 200ms；关键帧 `theme.css:524-531` 为 0→1 | `TabPanel.vue:54` `animation: ef-fade-in var(--ef-duration-fast) var(--ef-ease-standard)`；`_tokens.scss:309` `--ef-ease-standard: ease`，`_tokens.scss:313` `--ef-duration-fast: 200ms`；未写 fill-mode；关键帧 `_tokens.scss:391-394` 与参考相同 | 时长一致，但参考是 200ms `ease-out`、当前是 200ms `ease`；面板出现时参考更快减速、当前更线性，观感略钝。`both` 只在有延迟时明显，当前无延迟，影响很小 | 轻微 |
| 3 | 面板多出参考没有的 `data-selected` 属性 | `Tabs.tsx:343-357` 的 TabPanel 只输出 `role`、`id`、`aria-labelledby`、`hidden`、`tabIndex`，没有 `data-selected`；该属性只出现在 Tab 上（`Tabs.tsx:219`） | `TabPanel.vue:38` `:data-selected="selected ? '' : undefined"` | 默认无视觉差异；使用方若按 `[data-selected]` 写通用样式（原本只想命中页签），会误命中面板。DOM 契约与参考不一致 | 轻微 |

###### 已对齐、不计差距的项
- `role="tabpanel"`、`id`、`aria-labelledby`、`hidden`、`tabindex="0"`：参考 `Tabs.tsx:344-350`；当前由 Reka `TabsContent.vue:58-68` 提供，`id`/`aria-labelledby` 又由 `TabPanel.vue:35-36` 用同一套 `idFor` 覆盖，`Tabs.test.ts:71-78` 验证了 `aria-controls` 与 `aria-labelledby` 的对应。
- 焦点环：参考 `lib/focus-ring.ts:2-3` 是 2px `--ef-focus`、offset 2px；当前 `_mixins.scss:11-16` 相同，`TabPanel.vue:49` 引入。
- 初始选中的面板不淡入，切换过的才淡入：参考 `Tabs.tsx:354` + `Tabs.test.tsx:127-145`；当前 `TabPanel.vue:25-28`、`Tabs.vue:86-91` + `Tabs.test.ts:185-208`。
- 隐藏面板不带动画类：参考 `Tabs.test.tsx:143-144`；当前 `Tabs.test.ts:203-207`。
- 特殊字符值不会破坏 id 关联：参考 `Tabs.tsx:44-47`；当前 `Tabs.vue:93-97`，测试 `Tabs.test.ts:210-230`。

##### 需浏览器确认
- 200ms `ease` 与 200ms `ease-out` 的实际淡入观感差异很小，建议录屏或逐帧对比，不要只凭代码判断“看不出”。
- 隐藏面板内容保活的真实副作用（媒体是否继续播放、表单值是否保留、内部动画是否继续）需在浏览器里复核；代码路径已经确认内容保持挂载。
- 键盘从选中页签 Tab 进入面板时，焦点环是否被父容器裁切；静态上 `tabindex="0"` 和 2px 外环都存在，但实际落点取决于使用方布局。
- 若使用方 CSS 覆盖 `[hidden]` 的 `display`，当前隐藏面板的全部内容是否露出；参考只会露出空容器。

##### 复核
- 已检查的变体/状态：block、capsule、wedge；md/sm（面板本身不区分尺寸）；非受控 `defaultValue` 与受控 `v-model`；初始选中与切换后淡入；隐藏面板；禁用页签；带空格/斜杠的值；键盘焦点环；使用方传入的 `class`（story 的 `border-t`/`p-4` 与 demo 的 `.panel`）。
- 未覆盖：参考没有 tabs 的 browser-check；没有真实截图和录屏；没有屏幕阅读器验证；没有验证隐藏面板中媒体、计时器和重复 id 的真实页面行为；没有验证动态增删 TabPanel、`forceMount` 以及 SSR/水合场景。


</details>

<a id="audit-display-tabs"></a>

### display / Tabs

- 总体：**中等**
- 差距：0 严重 / 3 中等 / 6 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/Tabs.md`

<details>
<summary>展开 Tabs 的完整审计</summary>

#### Tabs

##### 结论
- 参考对应：`packages/ui/src/components/tabs/Tabs.tsx` 的 `Tabs` / `TabList` / `Tab` / `TabPanel`（1–361 行），故事 `apps/docs/stories/Tabs.stories.tsx`；manifest 未给独立 check，相关断言在 `apps/docs/browser-checks/motion.check.ts`（1765–1847、2653–2785）、`forced-colors.check.ts`（352–403）、`focus-ring.check.ts`（166–178）。
- 总体差距：中等
- 一句话：三种变体、两档尺寸、箭头、胶囊滑动底、楔形、焦点环和高对比模式基本对齐；差距集中在根组件重复发事件、隐藏面板内容保活、动态页签的指示块不重算，以及少量交互时序与 demo 细节。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 再次点击/键盘激活已选中的页签仍会发出 `update:modelValue` | `packages/ui/src/hooks/useControllableState.ts:20-23` 用 `Object.is(next, current)` 拦截同值；`tabs/Tabs.tsx:76-80` 的 `select` 全走它；`tabs/Tabs.test.tsx:66-71` 专门断言“再次点击当前页签不重复通知” | `src/components/display/Tabs.vue:122` 把 Reka 的 `@update:model-value` 直接接到 `setCurrent`；`src/composables/useControllableState.ts:38-41` 没有同值判断；`src/components/display/Tab.vue:37-41` 的守卫只覆盖 `detail === 0` 的 click。Reka 在 mousedown 和 Enter/Space 时先改值：`node_modules/reka-ui/dist/Tabs/TabsTrigger.js:65-72`；其 `useVModel` 非 passive 分支对同值也 emit：`node_modules/@vueuse/core/dist/index.js:7803-7809` | 父组件的 `update:modelValue` 监听器会被同一个值重复触发；埋点、请求、动画重播等副作用会多跑一次。参考明确不会 | 中等 |
| 2 | 未选中的面板仍保留完整内容，参考只保留空的 `hidden` 容器 | `tabs/Tabs.tsx:330-333` 注释明确“隐藏的空容器”；`349` `hidden={!selected}`；`358` `{selected ? children : null}` | `src/components/display/Tabs.vue:118` 传 `:unmount-on-hide="false"`；`src/components/display/TabPanel.vue:33-42` 无条件渲染 `<slot />`；Reka `node_modules/reka-ui/dist/Tabs/TabsContent.js:72` 在该值为 false 时始终渲染 slot。`TabPanel.vue:8` 的注释却写“隐藏的空容器” | 隐藏面板里的媒体、计时器、轮询和 JS 继续运行；表单状态在切换后保留，参考会重置；多个面板同时存在会制造重复 id；面板内部组件的挂载动画不会重播 | 中等 |
| 3 | 动态增删或重排页签时，胶囊的滑动底不会重新测量 | `tabs/Tabs.tsx:103-105` 用 `useIndicator` 监听选中项；`hooks/useIndicator.ts:91-115` 每次渲染后的 layout effect 都调用 `place`，并在 `104-114` 重新观察容器和当前全部直接子元素 | `src/components/display/TabList.vue:118-121` 只在 `value` / `variant` 变化时重算；`123-133` 在 mounted 时建立观察；`131-132` 只观察当时的 `node.children`。新增、删除、重排子页签没有 watch 或重新观察 | 在固定宽度的胶囊栏里新增/重排页签而当前值不变时，墨底停在旧位置/旧宽度，直到切换页签或容器尺寸变化；参考会直接到位 | 中等 |
| 4 | 切换触发时机不同：mousedown / 自动 focus 就切换，参考是 click 才切换 | `tabs/Tabs.tsx:220-223` 的 `onClick` 先调用外部 `onClick`，未被 `preventDefault` 才 `context.select(value)`；方向键处理器在 `139-141` 先 `focus()` 再 `click()` | `src/components/display/Tab.vue:37-41` 只补 `detail === 0` 的 click；真实鼠标由 Reka 在 mousedown 切换：`node_modules/reka-ui/dist/Tabs/TabsTrigger.js:65-68`；未选中项获得焦点时自动切换：同文件 `73-76` | 按下鼠标即切换，拖出后仍会切换；Ctrl/Cmd+点击不切换；程序化 focus 会切换；使用方的 `@click.prevent` 无法阻止切换。参考只在 click（键盘为 focus+click）时切换 | 轻微 |
| 5 | 选中且禁用的胶囊：禁用规则覆盖了选中反色底，白字落在透明底上 | `tabs/Tabs.tsx:230-243` 用 `selected ? ... : disabled ? ... : ...`，选中分支优先；`chip/capsule-style.ts:24-31` 的 selected 是 `border-transparent bg-surface-inverse text-ink-inverse` | `src/components/display/Tab.vue:230-234` 先写 `[data-selected]` 反色底，`:236-239` 后写 `:disabled` 的 `border-color: var(--ef-line); background: transparent`；两者特异性相同，后者在源码中更晚，背景和边框被覆盖，文字仍是 `--ef-ink-inverse` | 当 `defaultValue` 或受控值指向禁用胶囊时，白字落在透明/页面底上，几乎不可读；参考保持选中反色。正常点击无法选中禁用项，所以是边缘状态 | 轻微 |
| 6 | 面板淡入的缓动不同 | `packages/ui/src/lib/motion.ts:40-42` 用 `animate-fade-in` + `[animation-duration:var(--duration-fast)]`；`styles/theme.css:407` `--animate-fade-in: ef-fade-in 300ms ease-out both`，被覆盖为 200ms；`motion.check.ts:1790-1794` 只断言名称和 200ms | `src/components/display/TabPanel.vue:53-55` `animation: ef-fade-in var(--ef-duration-fast) var(--ef-ease-standard)`；`src/styles/_tokens.scss:309` `--ef-ease-standard: ease`，`313` 为 200ms；没有 fill-mode | 时长一致，但参考是 200ms `ease-out`、当前是 200ms `ease`；面板出现时参考更快减速，当前更线性，观感略钝。`both` 在无延迟时影响很小 | 轻微 |
| 7 | 高对比模式下 block 选中项多做了 `Highlight` 覆盖，和参考策略相反 | `tabs/Tabs.tsx:284-323` 的 block 分支没有任何 `forced-colors:` 类；`docs/design/components/navigation.md:286` 明确“格子式不用动——文字让位和箭头块在高对比模式下本来就看得出” | `src/components/display/Tab.vue:302-317` 给选中的 block 和箭头分别写 `Highlight` 底、`HighlightText` 字 | 强制色彩模式下，当前选中格子变成整块系统高亮色，参考保持页面底色、只靠文字让位和箭头区分。当前更醒目，但不是参考的视觉策略 | 轻微 |
| 8 | 页签栏本身多了一个 `tabindex="0"` 焦点停靠点 | `tabs/Tabs.tsx:144-169` 的 `TabList` 只有 `role="tablist"` 和 `aria-orientation`，没有 `tabindex`；只有选中的 `Tab` 是 0，其余 -1（`217`） | `src/components/display/TabList.vue:142-148` 渲染 Reka `TabsList`；`node_modules/reka-ui/dist/RovingFocus/RovingFocusGroup.js:137-143` 给组根设 `tabindex: 0` 并写内联 `outline: none`，`TabsList.js:37-48` 把它落到 `tablist` 上 | 键盘 Tab / Shift+Tab 可能多一个“页签栏”停靠点，而不是只在页签之间走；参考没有这个停靠点。实际焦点序列需浏览器确认 | 轻微 |
| 9 | demo 的面板样式和组间距没有逐 story 对齐 | `apps/docs/stories/Tabs.stories.tsx:43` block 面板 `border-t border-line p-4 text-sm text-ink-secondary`；`65/68/71` capsule 面板只有 `p-4 text-sm text-ink-secondary`，没有顶边；`194` wedge 面板只有 `pt-4`；`102` Sizes 组 `gap-8`；`181` Wedge 组 `gap-8` | `src/components/display/Tabs.demo.vue:42/58-60/140` 三处都用 `.panel`；`160-185` `.panel` 统一加 `border-top`、四边 `padding: 1rem`、`text-sm`、`ink-secondary`，`.panel--top` 只去掉边框；`192-197` `.stack` 间距 `1.5rem`；`165-168` section 间距 `0.75rem` | 演示站的 capsule 面板多一条参考没有的顶边；wedge 面板从参考的正文色/仅上内边距变成 14px 次级色 + 四边内边距；Sizes/Wedge 的组间距是 24px/12px，而不是参考的 32px | 轻微 |

###### 已对齐、不计差距的项
- 变体与尺寸：block / capsule / wedge；sm 36px、md 40px，block 的 `px-7/px-8`、`text-base/text-lg`，wedge 的 `pr-8/pl-5`、`pr-9/pl-6`，capsule 的 `h-7/h-8`、`px-3/px-4`、`text-xs/text-sm`，当前 `Tab.vue:143-279` 与参考 `Tabs.tsx:177-196`、`chip/capsule-style.ts:11-14` 数值一致。
- block 分隔线：2px、`top:1/6`、`height:2/3`、首项和激活项两侧隐藏；参考 `Tabs.tsx:291`，当前 `Tab.vue:126-141`。选中底 `surface-muted`、hover 墨色 5%、箭头块 `surface-raised`、文字左移 10/12px、箭头淡入 300ms 均一致（`Tabs.tsx:293-321` / `Tab.vue:155-204`）。
- capsule：1px 细边、选中反色、hover 墨色 5%、禁用 `line` 边、文字单独一层 `z-index:1`、栏上 `::after` 墨底、圆角、`gap:0.5rem`、`padding:0.25rem`、200ms translate/width/height/opacity 过渡一致（`Tabs.tsx:154-164, 226-251`、`capsule-style.ts:8-36` / `TabList.vue:158-205`、`Tab.vue:206-247`）。
- wedge：右侧 10px 斜切画在 `::before`、未选 hover 墨色 5%、选中 `action` 底 + `on-action` 字、栏底 2px `ink` 线、选中焦点环 `on-action` 且 offset -4px、强制色彩 `Highlight/HighlightText` 一致（`Tabs.tsx:254-282`、`focus-ring.check.ts:166-178` / `Tab.vue:249-300, 339-354`、`TabList.vue:207-210`）。
- 焦点环：外环 2px/offset 2px，内环 2px/offset -2px；block/wedge 用内环，capsule/panel 用外环。参考 `lib/focus-ring.ts:2-7`，当前 `_mixins.scss:11-24`，`Tab.vue:123/209/252`、`TabPanel.vue:49`。
- 动效触发：初始选中面板不淡入，切换过才淡入，切回去也重新淡入，隐藏面板不带动画类；参考 `Tabs.tsx:354`、`Tabs.test.tsx:127-145`，当前 `Tabs.vue:86-91`、`TabPanel.vue:25-28`、`Tabs.test.ts:185-208`。
- 键盘：方向键左右循环、跳过禁用、Home/End 到首尾、整组一个 Tab 停靠点（页签部分）；参考手写于 `Tabs.tsx:107-142`，当前由 Reka RovingFocus 提供，测试 `Tabs.test.ts:109-157` 验证。
- ARIA / ID：`role=tablist/tab/tabpanel`、`aria-selected`、`aria-controls`、`aria-labelledby`、`hidden`、选中 tab 的 `tabindex=0`、面板 `tabindex=0`；特殊字符值替换后再拼 ID。参考 `Tabs.tsx:44-47, 214-218, 343-350`，当前 `Tabs.vue:93-97`、`Tab.vue:61-64`、`TabPanel.vue:33-39`，测试 `Tabs.test.ts:64-80, 210-230`。
- 受控/非受控：受控时父组件不改值页签不动，外部改值后切换；参考 `Tabs.tsx:74-84`、`Tabs.test.tsx:108-125, 147-171`，当前 `Tabs.vue:74-84`、`Tabs.test.ts:169-183`。
- 无 loading 态：参考 Tabs 没有 loading，当前也没有；状态只有 rest / hover / selected / focus-visible / disabled。

##### 需浏览器确认
- 胶囊页签的 `position`：参考 `motion.check.ts:2691-2703` 明确断言 `tab` 为 `static`，当前 `.ef-tab` 统一 `position: relative`（`Tab.vue:95-113`）。静态上滑动底 `::after` 是 `z-index:0`，文字是 `z-index:1`，理论上层级仍正确；但参考检查会失败，滑动过程中是否出现任何轮廓/层级差异需截图或录屏确认。
- 页签栏的 `tabindex=0` 对真实 Tab / Shift+Tab 序列的影响：静态属性和 Reka 源码已确认存在，但实际浏览器焦点落点、是否多一次 Shift+Tab 才离开组件，需要键盘实测。
- 200ms `ease` 与 200ms `ease-out` 的面板淡入观感差异很小，建议录屏或逐帧对比，不要只凭代码判断“看不出”。
- 高对比模式：当前 block 选中项是实心 `Highlight`，参考设计明确保持页面底色；需要在 Windows 高对比或浏览器强制色彩下并排截图确认差异是否可接受。
- 动态增删/重排页签时胶囊墨底的实际错位：代码路径已经确认不会主动重算，建议在固定宽度的 capsule 栏里插入/移动页签复现，并确认错位持续到下一次切换。
- 选中且禁用的胶囊在当前实现里是白字透明底；若允许 `defaultValue` / 受控值指向禁用项，需要浏览器确认实际对比度和可读性。
- demo 的 capsule 顶边、wedge 面板字色/内边距、组间距建议与参考 story 并排截图核对。

##### 复核
- 已检查的变体/状态：block、capsule、wedge；sm、md；默认、hover、selected、focus-visible、disabled、选中且禁用、forced-colors；初始选中、切换后淡入、切回重播；非受控 `defaultValue` 与受控 `v-model`；横向滚动/溢出；胶囊指示块量得到/量不到/同一项改尺寸；block 箭头与文字让位；wedge 斜切与焦点环；键盘方向键/Home/End/循环/跳过禁用；ARIA 关联、特殊字符 ID；demo 六个 story 的面板与间距。
- 未覆盖：没有启动 dev server 或 Storybook，没有真实浏览器截图/录屏；没有屏幕阅读器验证；没有 SSR/水合场景；没有在浏览器里实际执行动态增删/重排页签；没有 Windows 高对比模式实机；Tab / TabList / TabPanel 的更深细节以各自报告为准。


</details>

<a id="audit-display-tag"></a>

### display / Tag

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/Tag.md`

<details>
<summary>展开 Tag 的完整审计</summary>

#### Tag

##### 结论
- 参考对应：`reference-endfield/packages/ui/src/components/tag/Tag.tsx`；Story：`apps/docs/stories/Tag.stories.tsx`；设计规范：`docs/design/components/data-display.md` 的「直角标签」（尺寸表 27–33 行、6px 红角 50 行、gain 87 行）。参考仓库没有 Tag 专用 `browser-checks/*.check.ts`。
- 总体差距：轻微
- 一句话：六种变体、两档尺寸、numeric、marked 在颜色、高度、内边距、字号、字重、2px 圆角和 6px 红角上与参考逐项一致；差异集中在 `line-height` 写成 1.4（参考 `leading-none`）、scoped CSS 阻断参考 Story 所使用的单类字体覆盖，以及演示/测试没有覆盖 gain 的 numeric 和 inverse+numeric+marked 组合。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 基础行高不是 `leading-none` | `packages/ui/src/components/tag/Tag.tsx:56`：基础类为 `inline-flex shrink-0 items-center font-medium leading-none whitespace-nowrap`，行高 1 | `src/components/display/Tag.vue:54-56`：`.ef-tag` 写 `line-height: 1.4`；编译产物 `dist/styles.css` 同样是 `.ef-tag[data-v-…]{line-height:1.4}` | 默认单行、定高、`items-center` 下两种行高的文字基线相同，肉眼看不出差别；当 slot 内出现 `<br>`、多行或带自身行高的子元素时，当前行距更松，参考更紧。 | 轻微 |
| 2 | 外部单类无法覆盖组件已声明的字体等属性 | `Tag.tsx:47,55-63`：`className` 与内部类合并；`apps/docs/stories/Tag.stories.tsx:40` 给 accent 的 `NEW` 额外加 `font-tech font-bold`，依赖外部类改变字重/字体 | `Tag.vue:21-38,50-60`：scoped 样式输出 `.ef-tag[data-v-…]{font-weight:500}` 和 `.ef-tag--md[data-v-…]{font-size:…}`；外部 `.font-bold` 等单类通常只有 0,1,0 特异性，压不过 0,2,0 的 scoped 规则 | 使用方按参考 Story 的写法给 Tag 加单个 `font-bold`（或 `text-*`、`bg-*`）时不会生效，accent NEW 仍保持 500 而不是 700；需要改用 `numeric`、内联 `style` 或更高特异性选择器。内建六种变体本身不受影响。 | 轻微 |
| 3 | 演示没有复刻 Story 的字体处理与组合 | `Tag.stories.tsx:40`：accent NEW 用 `font-tech font-bold`；`:91-109`：gain 示例为 `numeric` 的 md/sm；`:67-89`：日期块为 `variant="inverse" numeric marked`，旁边配 `// 新闻 2026.10.08` 微标行 | `src/components/display/Tag.demo.vue:13-18`：accent 与 gain 都未加 `numeric`；`:21-27`：numeric 与 marked 分开演示，只有 solid/outline，没有 inverse+numeric+marked 的日期块，也没有 gain+numeric+sm | 演示站上 accent NEW 和 gain 的 `+6%` 都是普通无衬线 500，而参考故事里是 `font-tech` 700；同时看不到日期块小红角与微标行的实际组合。组件能力存在，但演示还原度不足。 | 轻微 |
| 4 | 测试没有锁定 `data-marked` 与 numeric 字体 | `Tag.test.tsx:15-22` 断言 numeric 带 `font-tech`、`tabular-nums`；`:33-47` 断言 marked 从无 `data-marked` 到有 `data-marked`；`:6-13` 断言 `data-variant` | `src/components/display/Tag.test.ts:5-17` 只渲染一个全开组合，检查 `data-variant` 和四个类名；没有断言 `data-marked` 的有无、默认 variant/size，也没有断言 numeric 的字体类 | `data-marked` 丢失或误加、numeric 字体回退、默认值改错都不会被现有测试发现；无直接视觉影响，属于回归防护缺口。 | 轻微 |
| 5 | 公开 Props 类型没有并入 `<span>` 属性 | `Tag.tsx:8`：`TagProps = ComponentProps<"span"> & { variant…; size…; numeric…; marked… }`，`aria-*`、`data-*`、`id`、事件都在类型里 | `src/components/display/Tag.vue:21-31` 只声明四个 prop；`src/types/props.ts:165` 的 `TagProps` 来自 `InstanceType`，生成声明 `dist/components/display/Tag.d.ts:5-24` 只含这四个 prop，不含 span 的 ARIA/data 属性 | Vue 模板运行时仍会通过 attrs 透传 `aria-*`、`data-*`、事件；但在 TSX / `h()` 中类型提示不如参考完整，ARIA 与 data 属性的类型检查需要额外断言。无运行时视觉影响。 | 轻微 |

##### 需浏览器确认
- 在 sm/md 下分别对比中英文与数字标签的行高/基线：静态推导定高居中使 1 与 1.4 的基线相同，但 HarmonyOS Sans SC / Space Grotesk 的 fallback 是否带来 1px 级视觉差异，需要截图确认；重点看 slot 内 `<br>` 或多行内容。
- 用浏览器 DevTools 对比参考 Story 的 accent NEW（`font-tech font-bold`）与当前 Tag 加同类名后的 computed `font-weight`/`font-family`。当前侧已静态确认 500 规则胜出；参考侧 Tailwind 生成顺序需要在真实页面确认。
- 在亮色、暗色和 `[data-theme="inverse"]` 下逐一截图六种变体，确认 outline 的 border/surface 在反色带上的对比，以及 gain 固定 `neutral-900` 字色和 11.9:1 对比度；静态 token 值已对齐。
- 以 1x/2x 截图确认 solid 的 2px 圆角与 marked 的 6px 红角在 sm/md 上的像素对齐和裁切；设计规范写的是 6px。
- 用无障碍树确认 `marked` 仍不会被读出：参考与当前都只有一个视觉三角，没有 `aria-label`/`role`/隐藏文本；这是共同的限制，不是两边的对齐差距。

##### 复核
- 已检查的变体/状态：solid、outline、inverse、muted、accent、gain × sm/md；numeric；marked；`data-variant`；`data-marked` 有/无；默认 `variant=solid`、`size=md`；class/style/其他 attrs 透传；Web Component 布尔 prop 转换；亮/暗/inverse token 取值；TagPair 对 Tag 的 inverse/muted/accent 用法。
- 尺寸/排版：sm 20px 高、6px 水平内边距、12px 字号；md 28px 高、10px 内边距、14px 字号；字重 500；solid 2px 圆角；marked 6px `alert` 色三角。与 `Tag.tsx:27-30,60-61` 及 `data-display.md:27-33,50` 一致。
- 图标/动效/交互/ARIA：参考和当前都没有图标位、transition/keyframes、hover/active/focus/disabled、拖拽、切换或键盘逻辑；根节点都是无 role 的 `span`，标签文本就是可访问名称。图标、动效、切换、交互、ARIA 维度无差异。
- 未覆盖：参考没有 `tag.check.ts`，无浏览器基线；未渲染参考 React 构建，Tailwind 的 `text-xs` / `leading-none` 实际生成顺序只按源码类名推断；RTL、强制色模式、读屏实测未做。
- 参考设计资产 `docs/design/assets/components/tags.svg` 把日期块画成 26px 高，但参考代码 `Tag.tsx` 的 md 是 28px；本报告以组件源码和 Story 为准，不把资产差异算作组件差距。


</details>

<a id="audit-display-tagpair"></a>

### display / TagPair

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 2 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/TagPair.md`

<details>
<summary>展开 TagPair 的完整审计</summary>

#### TagPair

##### 结论
- 参考对应：`packages/ui/src/components/tag/TagPair.tsx`，两半由同目录 `Tag.tsx` 绘制；配套故事 `apps/docs/stories/Tag.stories.tsx` 的 `Pairs`（49–65 行），设计规格 `docs/design/components/data-display.md`（17–18、27–34、48 行）。
- 总体差距：轻微
- 一句话：默认纯文本用法下，布局、尺寸、间距、颜色和静态行为与参考一致；差距只在“名/值”不能放图标或富内容，以及根 `span` 的通用属性/ARIA 没有进入 props 类型。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 两半只接受纯文本，不能嵌入图标或富内容 | `TagPair.tsx:5-13` 的 `name: ReactNode; value: ReactNode`；`TagPair.tsx:26-31` 把两者作为 children 传给 `Tag`，`Tag.tsx:42-64` 再把 children 展开到 span | `TagPair.vue:12-19` 的 `name: string; value: string`；`:27-28` 用 `{{ name }}` / `{{ value }}` 插值，没有 name/value 插槽 | 要在“名/值”里放 16px 图标、图标+文字或局部强调片段时，只能放弃 TagPair 手写两个 `Tag`；默认纯文本不受影响 | 轻微 |
| 2 | 根 `span` 的通用属性、事件和 ARIA 未进入 props 类型 | `TagPair.tsx:5` 使用 `ComponentProps<"span">`；`:22-25` 把其余 props 展开到根 `span` | `TagPair.vue:12-19` 只声明 4 个 prop；单根节点且未关闭 inheritAttrs，运行时 Vue 会把未声明 attrs 透传到 `:26` 的 `span`；但 `dist/components/display/TagPair.d.ts:2-10` 只有这 4 个字段 | 运行时 `aria-label`、`id`、`data-*`、`@click` 仍能落到根节点；TS/模板类型层没有参考的 span 全属性契约，可能阻断无障碍标注、锚点和测试钩子 | 轻微 |

##### 维度核对
| 维度 | 参考 | 当前 | 结论 |
|------|------|------|------|
| 图标 | TagPair 的故事没有实际放图标，但 `ReactNode` 允许；图标规范把 16px 定为“标签内”尺寸（`docs/design/foundations/iconography.md:31-33`） | 两半只有文本插值，无图标位 | 能力差距见第 1 条，不是默认视觉差距 |
| 排版 | `Tag.tsx:56`：`font-medium leading-none whitespace-nowrap`；字号 `text-xs` / `text-sm` | `Tag.vue:54-56`：`font-weight: 500; line-height: 1.4; white-space: nowrap`；字号 12px / 14px（`_tokens.scss:285-286`） | 字重、字号、nowrap 一致；行高常量不同，列入截图确认 |
| 尺寸 | `Tag.tsx:27-30`：`sm` 高 20px、水平内边距 6px；`md` 高 28px、内边距 10px；规格同 `data-display.md:27-32` | `Tag.vue:59-60`：`1.25rem` / `0.375rem`；`1.75rem` / `0.625rem` | 一致 |
| 间距 | 两半紧贴无缝；多组之间由使用方留 8px（`data-display.md:34`；故事 `Tag.stories.tsx:53` 用 `gap-2`） | `.ef-tag-pair` 没有 gap；`TagPair.demo.vue:18` 组间 `gap: 0.5rem` | 一致 |
| 圆角 | 名值对两半都是直角；`rounded-xs` 只给 `solid`（`Tag.tsx:32-40`） | inverse / muted / accent 均未设圆角；`Tag.vue:72-83` | 一致 |
| 颜色与主题 | inverse 墨底白字、muted 浅灰底墨字、accent 黄底墨字；暗色主题整体反转（`Tag.tsx:32-40`；`data-display.md:17-18、48`） | `Tag.vue:72-83` 使用 `--ef-surface-inverse` / `--ef-surface-sunken` / `--ef-action`；亮暗令牌与参考 `theme.css:113-121` 数值一致（当前 `_tokens.scss:27-36、111-119`） | 静态令牌一致 |
| 动效 | 无 transition / animation | 无 transition / animation | 一致 |
| 切换/交互 | 无状态、无点击行为 | 无状态、无点击行为 | 一致 |
| 键盘/焦点 | 非交互元素，无焦点样式 | 非交互元素，无焦点样式 | 一致 |
| ARIA | 没有 `role`/`aria-*`；但 span 属性可透传 | 没有 `role`/`aria-*`；运行时透传，类型层未声明 | 见第 2 条；两边都没有分组语义，读屏按“名 值”顺序读 |

##### 需浏览器确认
- **行高与视觉居中**：参考 `Tag.tsx:56` 为 `leading-none`（1），当前 `Tag.vue:55` 为 1.4。两边都是固定 20/28px 高度加 `align-items: center`，单行 `nowrap` 下静态推导预计没有可测位移；仍建议在 sm/md、100%/125% 缩放、亮/暗主题下截图比对文字光学中心，不能仅凭静态样式断言。
- **两半接缝**：检查亮色、暗色、反色带内相邻背景之间是否有抗锯齿亮缝或 1px 错位；参考与当前都依赖两个相邻背景，需用截图确认。
- **长值溢出**：两边都是 `nowrap`；用窄 flex 容器验证长“值”是溢出而不是换行，确认是否与参考表现一致。

##### 复核
- 已检查的变体/状态：md 默认（inverse + muted）、`emphasis`（accent + muted）、sm；亮色/暗色/反色令牌；多组 8px 间距；无动效、无交互状态。
- 当前演示覆盖：`TagPair.demo.vue:10-13` 覆盖默认、强调、sm；与故事 `Tag.stories.tsx:49-65` 的 md/sm 两组对应。
- 静态确认：用 `vue/compiler-sfc` 编译当前模板，两个 `Tag` 之间没有空白文本节点，不存在额外的 flex 间隙。
- 测试覆盖：参考 `Tag.test.tsx:50-64` 断言默认 inverse/muted、名字强调和无 `gap-2`；当前 `TagPair.test.ts:5-14` 只断言了 emphasis，默认变体和“无缝”没有回归测试。
- 参考没有 Tag/TagPair 的 browser-check（`apps/docs/browser-checks` 下只有不相关的 `taginput.check.ts`），因此没有可对照的浏览器断言。
- 未覆盖：浏览器截图/视觉回归；`vue-tsc` 对任意 span 属性透传的类型检查；读屏实际朗读顺序；Web Components/自定义元素入口；RTL。以上未执行，不在本报告中猜测结论。


</details>

<a id="audit-display-term"></a>

### display / Term

- 总体：**中等**
- 差距：0 严重 / 1 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/Term.md`

<details>
<summary>展开 Term 的完整审计</summary>

#### Term

##### 结论
- 参考对应：`packages/ui/src/components/term/Term.tsx`、`apps/docs/stories/Term.stories.tsx`、设计文档 `docs/design/components/data-display.md`；参考侧没有 `browser-checks` 检查。
- 总体差距：中等
- 一句话：语义元素、五种色调、图标几何和读屏处理都与参考一致；当前额外给每个 Term 加了一条参考没有的虚线下划线，用法注释还把 Vue 的 `#icon` 插槽写成了 React 的 `icon` 属性。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 多出虚线下划线 | `Term.tsx:40` 只合并 `font-bold` 与 `toneClass[tone]`；`term/index.ts`、`theme.css`、`site.css` 里没有 Term 的下划线规则；设计文档 `data-display.md:442` 只要求“加粗或配图标”，`:444` 的组件说明也没有下划线。参考故事里无图标的 Term 与普通正文的差别只有字重和颜色。 | `Term.vue:30-34`：`text-decoration-line: underline`、`style: dotted`、`thickness: 1px`、`color: color-mix(in srgb, currentColor 60%, transparent)`、`underline-offset: 0.18em`；文件头 `Term.vue:14` 明确把它当作设计特征。 | 每一个 Term 词下面都会出现一条细虚线，正文观感比参考更“注释化”，容易和链接/拼写检查下划线混淆；参考的强调靠 700 字重、语义色（配图标时再加图标）。 | 中等 |
| 2 | 图标用法注释与真实 API 不一致 | `Term.tsx:13` 的 `icon?: ReactNode` 由组件消费；`Term.tsx:42-48` 在图标外统一包 `aria-hidden` 的 `inline-flex` 容器，并给 `0.2em` 右间距、`-0.125em` 垂直偏移、`1em` 尺寸；故事 `Term.stories.tsx:59-60`、`67-68` 用 `icon={<FuelIcon />}`。 | `Term.vue:12` 的用法示例写成 `<Term tone="warning" icon><FuelIcon /></Term>`，但实现只识别具名插槽 `#icon`（`Term.vue:22`）。照注释写时，`icon` 会作为空 HTML 属性落到 `<strong>` 上，图标进入默认插槽，绕过 `.ef-term__icon` 的 `0.2em` 间距、`1em` 尺寸和 `aria-hidden` 包装；`Term.demo.vue:28-30` 才是正确写法 `<template #icon>…</template>`。 | 用户复制组件头部的示例会得到按自身默认尺寸（项目图标为 24px）渲染的大图标、没有图标与文字间距，且图标不经过统一的读屏隐藏容器；Vue 端并不存在 `icon` prop，却在示例中出现。 | 轻微 |
| 3 | 调用方 class 无法覆盖 tone 颜色 | `Term.tsx:40` 用 `cn("font-bold", toneClass[tone], className)`；`lib/cn.ts:35-37` 是 `tailwind-merge`，后传入的 `text-*` 会覆盖前面的色调类，参考测试 `Term.test.tsx:10`、`:21-22` 也直接断言颜色类。 | `Term.vue:37-41` 用 `.ef-term[data-tone="…"]`（源码特异性 0,2,0，经 scoped 编译后还会再加一个属性）设置颜色；Vue 透传的调用方 class 通常只有 0,1,0，压不过 tone 选择器，只能改用内联 `style` 或更高特异性的选择器。 | 按参考习惯用 class 定制/覆盖某个 Term 的颜色时不生效；主题扩展方式与参考不一致。 | 轻微 |
| 4 | 测试没有锁住排版与颜色结果 | `Term.test.tsx:6-12` 断言 `STRONG`、`font-bold`、`text-accent-ink`、`data-tone="accent"`；`:14-23` 断言 `text-danger`、`text-info`；`:25-37` 断言图标父级 `aria-hidden`。 | `Term.test.ts:10-14` 只断言 `STRONG`、`data-tone`、文本；`:17-23` 只断言 `data-tone`；`:25-37` 只断言图标父级 `aria-hidden`。没有断言 700 字重、五种 tone 的最终颜色，也没有断言图标 `1em`/`0.2em` 几何。 | 当前实现本身对齐，但后续改动虚线下划线、色调映射或图标尺寸时测试不会失败，回归风险高。 | 轻微 |

##### 需浏览器确认

- 虚线下划线在 14px/16px 正文、亮色与暗色主题下的实际视觉重量，以及是否会和链接下划线混淆；静态已确认当前有、参考没有，严重度需截图判断。
- 图标在中文正文中的基线对齐：两边数值同为 `-0.125em`，但中文字体与参考故事使用的拉丁字体基线不同，需截图确认图标是否看起来偏高/偏低。
- `forced-colors: active` 下当前把所有 tone 强制成 `CanvasText`（`Term.vue:60-62`），参考没有这条规则；需在强制色模式确认是否接受语义色完全消失、只靠粗体区分。
- 空 `#icon` 插槽时 `.ef-term__icon:empty` 在真实 DOM（含原生自定义元素入口）里是否稳定隐藏；静态判断注释节点不影响 `:empty`，但项目说明提到原生插槽会晚到，需实测。

##### 复核

- 已检查的变体/状态：默认 `accent`、`info`/`success`/`warning`/`danger`、无图标、`#icon` 图标、段落内联、空图标槽、亮/暗主题令牌、反转主题令牌、`forced-colors`、调用方 `class`/`style` 透传。
- 无差距项：`<strong>` 语义、默认 `accent`、五种 tone 的颜色映射、图标 `aria-hidden`、图标 `1em`/`0.2em`/`-0.125em` 几何均与参考一致；参考和当前都没有动效、切换状态或键盘交互，这部分无差异。
- 颜色核对：亮色 `--ef-accent-ink`、`--ef-danger`、`--ef-success`、`--ef-warning`、`--ef-info` 与参考 `theme.css:49,77-80` 一致（当前 `_tokens.scss:46,72-75`）；暗色对应参考 `theme.css:129,151-154` 也一致（当前 `_tokens.scss:127,148-151`）。图标尺寸 `1em`、右间距 `0.2em`、垂直偏移 `-0.125em` 与 `Term.tsx:45` 一致。
- 未覆盖：Storybook 的交互式 args 控件（Vue 演示站没有等价控件）；真实浏览器像素截图；超长文本/RTL；打印样式；原生 Web Component 入口的实际插槽时序。
- 参考侧没有 Term 的 browser-check，无法做自动像素对照。


</details>

<a id="audit-display-timeline"></a>

### display / Timeline

- 总体：**轻微**
- 差距：1 严重 / 0 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/Timeline.md`

<details>
<summary>展开 Timeline 的完整审计</summary>

#### Timeline

##### 结论
- 参考对应：`packages/ui/src/components/timeline/Timeline.tsx`（`Timeline` + `TimelineItem`）、`apps/docs/stories/Timeline.stories.tsx`、`docs/design/components/data-display.md` 的“时间线”。参考没有 browser-check：`apps/docs/browser-checks/` 下没有 `timeline.check.ts`。
- 总体差距：轻微（Vue 入口）；原生 Web Components 入口另有一处严重回归。
- 一句话：11px 菱形节点、2px 竖轴、12px 栏间距、24px 条目下距、状态色、`aria-current="step"` 和装饰层隐藏都与参考一致；主要差在参考字阶的 `line-height` 只搬了 `font-size`，限高滚动替代 `ScrollArea` 时没有复刻其“仅溢出时可聚焦 + region 名称 + 12px 滚动条”，以及自定义元素包装让 `:last-child` 对所有条目都成立。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 标题行高是 1.4，参考继承页面的 1.5 | `Timeline.tsx:78` 的标题只有 `wrap-anywhere` 和颜色 / 字重类，没有 `text-*` 或行高覆盖；`styles/index.css:25-29` 的 `body` 只设底色和字色，行高来自 Tailwind preflight 的根级 1.5 | `Timeline.vue:58-61` 在 `.ef-timeline` 上强制 `line-height: 1.4`；`TimelineItem.vue:166-168` 的 `.ef-timeline__title` 没有自己的行高，继承 1.4 | 16px 标题每行 22.4px，参考 24px；三行标题矮 4.8px，长标题的密度和条目总高度都会略紧 | 轻微 |
| 2 | 轴线只复制了参考的字号，没有复制字号附带的行高，导致有日期时节点与日期错位 | `Timeline.tsx:61-64` 用 `text-xs` / `text-base` 切换轴线字号；`styles/theme.css:317-318` 的 `text-xs` 行高 1.25，`:321-322` 的 `text-base` 行高 1.6；`Timeline.tsx:66-68` 的节点框高是 `1lh` | `TimelineItem.vue:87-97` 只设 `font-size`（12px / 16px），行高仍继承 `Timeline.vue:58-61` 的 1.4；`TimelineItem.vue:100-107` 的节点框同样用 `1lh`；日期自己固定 1.25（`:158-160`） | 有日期时轴线行框 16.8px，参考 15px；节点中心比日期中心低约 0.9px。无日期时当前 22.4px，参考 25.6px；但当前节点框和标题的 22.4px 正好同高，参考自身标题 24px 反而会让节点低 0.8px，所以这一半不算视觉退步 | 轻微 |
| 3 | 限高滚动是 Timeline 内建，但没有复刻参考用 `ScrollArea` 时的溢出判定、ARIA 和滚动条 | `Timeline.tsx:4-9` 的 `Timeline` 本身没有限高 / 滚动；参考故事在限高场景外包 `ScrollArea`：`ListPage.stories.tsx:404-407`。`ScrollArea.tsx:119-126` 仅在真实溢出时给可视区 `role="region"` + `aria-label` + `tabIndex=0`，不溢出时 `tabIndex=-1`；`:26-40` 是 12px 抓取区、1px 轨道、3px 滑块，`:51-61` 还有 hover 变色和高对比模式 | `Timeline.vue:47-49` 只要传了 `maxHeight` 就给 `<ol>` 加 `tabindex="0"`，不判断是否真的溢出；`:73-89` 用 6px 滚动条、透明轨道、6px 宽的 `line-strong` 滑块，没有 `role="region"`；`Timeline.demo.vue:71-85` 用 `max-height=220` 演示 | 内容没超出时仍多一个 Tab 停靠点；读屏听到的是可聚焦的列表而不是有名称的滚动区域；滚动条比库里的 `ScrollArea` 更细，轨道和滑块的画法也不同 | 轻微（扩展） |
| 4 | 原生自定义元素入口下，`:last-child` 对每个条目都成立，所有竖轴都被隐藏、所有条目下距都归零 | 参考的 `li` 是 `<ol>` 的直接子元素（`Timeline.tsx:52-57`），最后一项用 `group-last/item:hidden` / `group-last/item:pb-0`（`Timeline.tsx:70,72`），作用域是“列表里的最后一个 li” | `src/web.ts:54-56` 用 `defineCustomElement(component, { shadowRoot: false })` 注册每个组件；原生 DOM 结构是 `<ef-timeline-item><li class="ef-timeline__item">…</li></ef-timeline-item>`，li 的父亲是自定义元素宿主，永远是宿主的最后一个（也是唯一一个）元素子节点。`TimelineItem.vue:144-146` 和 `:154-156` 的 `:last-child` 因此对每一项都匹配 | Vue 入口正常；原生入口中每个条目都不画轴、`padding-block-end` 都是 0，时间线变成没有连线、没有条目间距的一串文字。`<ol>` 的直接子元素还不是 `<li>`，列表语义也需读屏复核 | 严重（仅原生入口） |

##### 需浏览器确认
- 有日期条目：按计算值节点中心比日期中心低约 0.9px；截图确认这是否肉眼可见。
- 无日期条目：当前节点框 22.4px 与标题 22.4px 对齐；参考是 25.6px 节点框对 24px 标题。确认参考自身的 0.8px 偏移是否被接受，以及当前更紧的标题行高是否符合整体密度。
- 原生入口：确认 `<ef-timeline-item>` 是否真的包裹 `<li>`（按 `defineCustomElement` + light DOM 静态推断是），并截图确认所有轴消失、条目间距为 0；同时用读屏确认 `<ol>` 的列表项数量和 `listitem` 语义。
- `maxHeight` 两种状态：内容短于上限时是否仍出现 Tab 停靠点；内容超出时 6px 滚动条、内嵌焦点环和滚动边界在实际 Chrome / Firefox / Edge 中的观感。
- `danger` 状态在亮色、暗色、反色下的红菱形和红标题；参考没有这个状态，属于当前扩展。
- 长英文串标题的 `overflow-wrap: anywhere` 是否在所有宽度下都不撑破容器；说明区没有同样的断词规则，超长无空格串可能溢出（参考同样没有给说明区加）。
- 高对比模式：已过 / 危险节点是否变成 `CanvasText`，当前节点是否保留 `Highlight`，未到节点的 2px 描边是否仍可见，虚线轴是否变成实线。
- 亮色 / 暗色 / 反色三种主题下 `ink`、`ink-secondary`、`ink-tertiary`、`action`、`line-strong`、`danger` 的实际对比度。

##### 复核
- 已检查的变体/状态：`past` / `current` / `upcoming` / `danger`、有日期 / 无日期、有说明 / 无说明、长标题、`line="dashed"`、`maxHeight`、亮色 / 暗色 / 反色令牌、`forced-colors` 样式、`aria-label`、`aria-current="step"`、轴线 `aria-hidden`、Vue 与原生两种入口。
- 无差距项：节点 11px、`rotate 45deg`；节点框 16px 宽、`1lh` 高、最小 16px；竖轴 2px `line-strong`；条目间距 12px；正文下距 24px、最后一项 0（Vue 入口）；日期 12px `font-tech` / 1.25 / 等宽数字 / `ink-secondary`；说明 14px / 1.4 / 上距 4px / `ink-secondary`；标题 `overflow-wrap: anywhere`；已过 `ink` 实心、当前 `action` 底 + 1px `ink` 边、未到 2px `ink-tertiary` 空心；`<ol>` + `<li>`、当前项 `aria-current="step"`、节点与轴对读屏隐藏；没有图标、没有切换、没有进出场动效（参考也是静态列表）。
- 参考外扩展，不算缺口：`danger` 状态；`line="dashed"`；`maxHeight` 内建滚动；`#date` / `#title` 插槽；`title` 改为可选。扩展能力都有当前测试覆盖，但不属于参考行为。
- API 差异：参考 `date` / `title` 是 `ReactNode`，当前是 `string | number` + 同名插槽，富内容能力等价；参考的 `Timeline` 接受全部 `<ol>` 属性，当前靠 Vue `$attrs` 透传，`aria-label` 等属性在测试中已生效。参考每个标题显式 `text-ink`，当前靠 `.ef-timeline` 根继承；放进 `Timeline` 时计算值相同，单独使用 `TimelineItem` 时才可能跟随外部字色。
- 参考没有 `timeline.check.ts`，所以没有键盘、滚动、高对比模式的参考浏览器断言可对照；当前测试也没有覆盖 CSS 计算值和原生入口。
- 未覆盖：真实浏览器渲染、原生自定义元素入口、读屏软件、RTL、`maxHeight` 在内容刚好等于上限时的临界表现、`prefers-reduced-motion`（本组件没有动效，理论上无影响）。


</details>

<a id="audit-display-timelineitem"></a>

### display / TimelineItem

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 7 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/TimelineItem.md`

<details>
<summary>展开 TimelineItem 的完整审计</summary>

#### TimelineItem

##### 结论
- 参考对应：`C:/Users/Kernyr/AppData/Local/Temp/opencode/reference-endfield/packages/ui/src/components/timeline/Timeline.tsx` 中的 `TimelineItem`（41–84），父容器 `Timeline`（7–9）；故事 `apps/docs/stories/Timeline.stories.tsx`（23–35）；清单没有 timeline 的 browser-check。
- 总体差距：轻微
- 一句话：结构、节点尺寸与颜色、间距、状态和 ARIA 基本对齐；差距集中在标题/轴的行高体系（每项 1.6–3.2px 的垂直节奏差）、`date=null/false` 边界、标题颜色依赖父容器，以及高对比模式下当前节点的描边。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 标题行高被固定为 1.4；参考不固定，随宿主（站点正文 1.6，Storybook/Tailwind 基线 1.5） | `Timeline.tsx:72` body 与 `:78` 标题都没有行高类；`theme.css:321-322` `--text-base` 为 16px/1.6；`apps/site/src/site.css:41-44` 站点 body 行高 1.6 | `Timeline.vue:58-61` 在 `.ef-timeline` 上固定 `line-height: 1.4`；`TimelineItem.vue:68-70,166-168` 标题不覆盖行高 | 16px 标题行盒参考为 24–25.6px，当前为 22.4px；单行每项少 1.6–3.2px，长标题折行更紧，多项列表会累积成明显的节奏差，轴线也随之变短 | 轻微 |
| 2 | 节点轴没有跟日期/标题的行高同步：有日期时轴是 1.4，参考是 1.25；无日期时轴是 1.4，参考是 1.6 | `Timeline.tsx:63` 轴按 `hasDate` 使用 `text-xs` / `text-base`；`theme.css:317-322` 两者行高分别为 1.25 和 1.6；`:66` 节点框为 `h-[1lh] min-h-4` | `TimelineItem.vue:95-97` 只改字号、不设行高；`Timeline.vue:59` 的 1.4 继续继承；`TimelineItem.vue:100-107` 用 `1lh` 计算节点框 | 有日期时节点框为 16.8px（参考 16px），节点中心相对日期首行低约 0.9px（参考约 0.5px）；无日期时节点框为 22.4px（参考 25.6px），节点整体中心高约 1.6px。实际是否可见需截图确认 | 轻微 |
| 3 | `date=null` 或 `date=false` 时仍渲染空日期行，并把轴切到 `text-xs` | `Timeline.tsx:49` 明确排除 `undefined`、`null`、`false` | `TimelineItem.vue:40-42` 只判断 `date !== undefined`；`:65-67` 仍渲染空的 `.ef-timeline__date` | 参考不显示日期，节点按无日期对齐；当前多出 15px 空白日期行，节点框变为 16.8px，列表出现空档。属于边界用法 | 轻微 |
| 4 | 标题颜色依赖父容器，past/current 没有像参考那样显式设成 `text-ink` | `Timeline.tsx:35-39` `titleClass` 对 past/current 显式 `text-ink`，upcoming 显式 `text-ink-secondary` | `TimelineItem.vue:166-181` 只给 current 加粗、upcoming 次级色、danger 危险色；past/current 的颜色来自 `Timeline.vue:60` 的 `.ef-timeline { color: var(--ef-ink) }` | 在 `<Timeline>` 内正常；单独使用 `TimelineItem`、或把文字颜色放在条目/外层容器上时，当前标题会跟着变色，参考仍保持墨色；同一组件对四种状态的颜色控制不一致 | 轻微 |
| 5 | `title` 可选，缺失时仍输出一个空的标题行；参考的 `title` 是必填 | `Timeline.tsx:22` `title: ReactNode` 必填 | `TimelineItem.vue:14-15` `title?: string`；`:68-70` 无条件渲染 `.ef-timeline__title` | 参考在类型层阻止漏传标题；当前漏传时静默留下 22.4px 的空标题行（或由 `#title` 槽位补上）。用户会看到空白行 | 轻微 |
| 6 | Props 没有类型化透传 `<li>` 属性；参考直接继承 `ComponentProps<"li">` | `Timeline.tsx:13` `Omit<ComponentProps<"li">, "title">`，可传 `id`、`aria-*`、`data-*`、事件等 | `TimelineItem.vue:4-16` 只声明 `status/date/title`；运行时靠 Vue fallthrough 把属性落到根 `li`，但类型/文档没有覆盖 | 普通使用不受影响；TS 用户在传 `id`、自定义 `aria-*` 或事件时得不到参考那样的类型支持，ARIA 扩展也不在组件契约里 | 轻微 |
| 7 | 高对比模式下 current 节点的 1px 描边被改成与填充相同的 `Highlight`，参考只改背景，保留一圈系统描边 | `Timeline.tsx:27-33` current 为 `border border-ink bg-action forced-colors:bg-[Highlight]`，没有覆盖 `border-color`；测试 `Timeline.test.tsx:59-60` 只断言背景变成 `Highlight` | `TimelineItem.vue:190-202` 在 `forced-colors` 下把 current 节点同时设为 `border-color: Highlight` 和 `background: Highlight` | 高对比模式下参考是 Highlight 填充 + 系统色 1px 轮廓；当前描边与填充同色，菱形看起来更实、更大，少了轮廓。系统色映射需实际高对比模式确认 | 轻微 |

##### 需浏览器确认
- 标题行高 1.4 与参考宿主 1.5/1.6 的视觉差异，重点看长标题折行和 8–9 项列表的累计高度。
- 11px 菱形在 1x/2x DPR 下的抗锯齿与视觉大小；有日期时节点中心与日期首行约 0.9px 的偏差是否肉眼可见。
- 无日期时节点框 22.4px 与参考 25.6px 的垂直位置差。
- `forced-colors: active` 下 current 节点是否真的丢失 1px 轮廓；亮色、暗色、反色三套主题下的菱形和轴线对比。
- 末项轴线收尾是否在节点下方留缝；320px 窄屏下长标题的 `overflow-wrap: anywhere` 折行是否与参考一致。
- 参考没有 `danger` 状态，当前多出的红色菱形与 500 字重标题是否符合项目预期。

##### 复核
- 已检查的变体/状态：past / current / upcoming / danger；有日期 / 无日期；只有标题 / 标题+说明 / 长标题；首项 / 中间项 / 末项；亮色 / 暗色 / forced-colors 的令牌映射；ARIA；父 Timeline 的 solid / dashed / maxHeight 上下文。
- 已核对无差距：节点 11px、旋转 45°、节点框宽 1rem、轴 2px、条目间距 0.75rem、正文底部间距 1.5rem（末项 0）、日期 12px/1.25/次级色/等宽数字、说明 14px/1.4/次级色/上边距 0.25rem、标题 `overflow-wrap: anywhere`、末项隐藏轴、轴 `aria-hidden="true"`、current 的 `aria-current="step"`、current 标题 700、upcoming 标题次级色；两侧颜色令牌值一致（`ink #191919/#fafafa`、`action #fffa00`、`line-strong #b3b3b3/#626262`）。
- 无图标/动效/切换/交互差距：参考与当前都没有图标资源、没有 transition/animation、没有 hover/click/键盘行为；TimelineItem 是静态列表项。参考的菱形完全由 CSS 绘制，当前做法相同。
- 参考扩展差异：当前多 `danger` 状态；父级多 `line="dashed"` 与 `maxHeight` 内置滚动。参考用 `ScrollArea` 包裹时间线。这些是超集，不判为缺口。
- API 等价项：参考 `date: ReactNode`，当前 `string | number` + `#date` 槽位；参考 `children`，当前默认槽位；参考 `title`，当前 `title` + `#title` 槽位。能力等价，只是写法不同。
- 未覆盖：实际浏览器截图、RTL、200% 缩放、Windows 高对比模式实测、Storybook 文档页；清单没有 timeline browser-check，无法做参考/当前同屏像素对比。


</details>

<a id="audit-display-toc"></a>

### display / Toc

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/Toc.md`

<details>
<summary>展开 Toc 的完整审计</summary>

#### Toc

##### 结论
- 参考对应：`packages/ui/src/components/toc/Toc.tsx` 的 `Toc`（102–270 行）；故事 `apps/docs/stories/Toc.stories.tsx`；浏览器检查 `apps/docs/browser-checks/toc.check.ts`。`TocItem` 的独立差异不重复记在本报告里。
- 总体差距：轻微
- 一句话：尺寸、排版、引线/指示条、滚动监听、点击钉住、键盘焦点和 ARIA 基本 1:1；差异集中在整页演示参数、动态重排目录项时指示条不重算，以及标题/根元素 ref 的边缘行为。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 整页演示的 `offset`、`scroll-margin`、sticky 顶距三套数不一致 | `Toc.stories.tsx:233` 页头 `h-14`（56px）；`:245` 各节 `scroll-mt-20`（80px）；`:250-253` 目录 `offset={80}`、`sticky top-20`（80px）。`toc.check.ts:330-343` 明确断言目录顶边在 80px、点击后标题停在 80px（±2px） | `Toc.demo.vue:140` 用 `:offset="64"`；`:218` 标题 `scroll-margin-block-start: 5rem`（80px）；`:219-221` 目录 `top: 4.5rem`（72px）；`:193-204` 页头高 3.5rem（56px，与参考相同）。`offset`、sticky 顶距、`scroll-margin` 三者互不一致 | 点击一节后浏览器把标题停在 80px，但目录判定“到了”的线在 64px；钉住状态在用户第一次滚动后释放时，标题仍在判定线下方，高亮会退回上一节，直到再滚 16px。目录的 sticky 顶距比参考少 8px（72 vs 80）；演示的整页行为与 `toc.check.ts` 的 80/80 预期不一致 | 轻微（仅演示） |
| 2 | 目录项纯重排时，3px 指示条不会重新量位置 | `useIndicator.ts:90-115` 每次渲染后的 `useLayoutEffect` 都调用 `place()`；`:101-114` 还把容器和每个直接子元素都交给 ResizeObserver 盯着。参考 Toc 在 `Toc.tsx:116` 使用它 | `Toc.vue:173-183` 只在挂载、`version`、`target`、`offset` 变化时重新 `setupListeners()`；`:371-391` 只在 `active` / `version` 变化时 `placeIndicator()`。`version` 只由 `TocItem.vue:66-70` 的挂载、卸载和 `section` 变化递增；`Toc.vue:99-109` 的 scroll spy 只看 DOM 顺序。带 key 的纯顺序交换不会触发挂载/卸载，也不会改变元素尺寸，ResizeObserver 不一定会回调 | 运行时对目录项排序（例如筛选、按章节重排）时，文字和 `aria-current` 移到新位置，但粗条仍停在旧的高度；下一次滚动换节、窗口缩放或项增删才纠正。静态文档不受影响 | 轻微 |
| 3 | `title` 的“没有标题”判定和内容类型比参考窄 | `Toc.tsx:37` `title?: ReactNode`；`:233` `hasTitle = title !== undefined && title !== null && title !== false`；`:245-252` 用 `title` 的节点内容渲染。参考在 `title=null/false` 时落回默认名称“本页目录” | `Toc.vue:8` `title?: string`；`:402` 只判断 `props.title !== undefined`；`:428` 用文本插值渲染 `<p>`。`:425-426` 在 `hasTitle` 为真时不再给默认 `aria-label`，而 `aria-labelledby` 指向这个空 `<p>` | 绑定的标题数据暂时为 `null`（加载中很常见）时，会多渲染一个空的 `<p>` 和 8px 下边距，`aria-labelledby` 指向空节点，导航可能失去可访问名称；参考此时用“本页目录”。富文本标题（节点而非字符串）也无法按参考方式渲染 | 轻微 |
| 4 | 根 `<nav>` 没有像参考那样对外暴露 ref | `Toc.tsx:51-52` 的 `TocProps` 继承 `ComponentProps<"nav">`，`:237-243` 用 `mergeRefs(navRef, ref)` 把使用方的 ref 合到 `<nav>` 上；`Toc.test.tsx:507-514` 断言 `ref.current === nav` | `Toc.vue:69` 只有内部 `navRef`；`:421-434` 的 `<nav ref="navRef">` 未 `defineExpose`。Vue 模板里给 `<Toc ref="...">` 得到的是组件实例，不是 `<nav>` 元素（只能再取 `$el`） | 使用方若需要像参考那样直接测量、聚焦或滚动 `<nav>`，拿不到等价句柄；粘性布局、外部高亮联动等需要额外绕路。纯视觉无影响 | 轻微（API） |

###### 其他静态差异（低影响，不计主要视觉差距）
- **标题缺等宽数字特性**：参考 `theme.css:306-307` 的 `font-tech` 带 `--font-tech--font-feature-settings: "tnum" 1`；当前 `_tokens.scss:279` 只有字体族，`Toc.vue:447` 也没有 `font-feature-settings`。标题若含数字（如“第 12 章”），参考用等宽数字，当前是比例数字；当前示例“// 本页”没有数字，看不出差别。
- **无当前项时的过渡清单更宽**：参考 `lib/motion.ts:58-61` 在 `data-indicator=off` 时只保留 `opacity` 过渡；当前 `Toc.vue:481-486` 始终过渡 `translate/width/height/opacity`。常态不可见；只有在淡出的 200ms 内列表又发生重排/缩放时，当前可能一边淡出一边移动，参考只淡出。
- **`active-change` 触发时机早于 DOM 提交**：参考 `Toc.tsx:207-214` 用 `useEffect`，在提交之后才调用 `onActiveChange`；当前 `Toc.vue:395-400` 的 `watch(active)` 默认是 `pre` flush，在组件补丁前发出事件。监听器若在回调里同步读 `aria-current`，会读到上一项；常规状态栏/日志用法无可见差异。
- **根导航行高**：参考 `Toc.tsx:243` 的 `text-sm` 带 `--text-sm--line-height: 1.4`；当前 `Toc.vue:439` 给 `.ef-toc` 写 `line-height: 1.25`。标题和条目各自有 1.25 / 1.375 的行高，所以现有两种内容不受影响；只有使用方往 slot 里塞非 `TocItem` 的普通文本时才会不同。

##### 已对齐、不计差距的项
- **结构与语义**：`nav > p? + ul > li > a`，平的列表；参考 `Toc.tsx:235-268`，当前 `Toc.vue:421-434`、`TocItem.vue:73-87`。无图标、圆角、阴影、边框，双方都没有。
- **命名**：无标题默认 `aria-label="本页目录"`；有标题用 `aria-labelledby` 指向标题 `<p>`；自定义 `aria-label` 优先。参考 `Toc.tsx:239-242`，当前 `Toc.vue:403-405`、`:425-426`。当前用 `props.ariaLabel` 读取，Vue 会把 `"aria-label"` prop 键驼峰化为 `ariaLabel`（已用运行时小例验证），不是漏传。
- **排版与尺寸**：标题 12px / 1.25、下边距 8px、左内边距 16px；条目 14px / 1.375、上下各 8px、右内边距 8px、`overflow-wrap:anywhere`；三级缩进 16 / 28 / 40px。参考 `Toc.tsx:288-292`、`:330-339`，当前 `Toc.vue:444-450`、`TocItem.vue:92-115`；`toc.check.ts:254-260` 的 `padding` 序列完全对得上。
- **引线与指示条**：1px `--ef-line` 引线贯穿列表；当前项是列表 `::after` 上 3px 的 `--ef-ink` 粗条，`top:4px`、高度为当前项高度减 8px、随项滑动；列表整体量不到位置时当前项自己的 `::before` 兜底。参考 `Toc.tsx:258-264`、`TocItem.tsx:336-339`，当前 `Toc.vue:452-500`、`TocItem.vue:117-135`；与 `toc.check.ts:107-178` 的几何值一致。
- **动效**：指示条位移/尺寸/透明度 200ms `ease`；只在换了项时滑，首次到位、同一项换尺寸和从无到有都直接到。参考 `lib/motion.ts:53-62`、`useIndicator.ts:49-67`，当前 `Toc.vue:276-341`、`:481-499`；时长/缓动令牌与参考相同。
- **滚动监听**：最后一个顶边到达“上沿 + offset + 1px”的项为当前项；滚到底取最后一节；`target` 容器和整页两种模式都相对正确上沿计算。参考 `Toc.tsx:122-150`，当前 `Toc.vue:90-175`；额外的 IntersectionObserver 只做触发，判定仍以 `read()` 为准。
- **点击与键盘**：原生锚点保留地址栏、后退和 `scroll-mt`；点击后先钉住该项，150ms 无滚动算停下，用户再滚才让回位置判定；平滑滚动只借这一次，`prefers-reduced-motion` 时直接跳。参考 `Toc.tsx:54-93`、`:152-205`，当前 `Toc.vue:66-67`、`:185-274`，与 `toc.check.ts:180-232` 对齐。
- **焦点与高对比**：条目是原生链接，焦点环 2px solid、offset -2px；高对比模式下指示条改为 `Highlight`。参考 `lib/focus-ring.ts:6-7`、`Toc.tsx:263`、`:338`，当前 `_mixins.scss:19-24`、`Toc.vue:502-506`、`TocItem.vue:131-135`。
- **主题**：亮/暗/反色用的 ink / ink-secondary / line / focus 值与参考逐项相同（`theme.css` 35/36/42/117/118/123/214-219 与 `_tokens.scss` 32/33/39/115/116/121/200-206）。
- **自己有滚动条**：当前项滚出目录可视区时只调整目录自身 `scrollTop`（上下留 8px），不碰页面。参考 `Toc.tsx:216-230`，当前 `Toc.vue:343-356`；与 `toc.check.ts:263-303` 对齐。
- **长标题**：折行、不截断，`white-space: normal`、`text-overflow: clip`，不超出目录右边界；参考 `toc.check.ts:352-405`，当前由 `TocItem.vue:97-98` 保证。

##### 需浏览器确认
- 动态重排：静态上可以确认纯顺序交换不会触发 `notify`/`placeIndicator`；需要真实 DOM 移动确认 ResizeObserver 是否确实不回调（按规范不应回调，因为没有尺寸变化），并看粗条错位是否一眼可见。
- 整页演示：点击“队员”等节后，标题停在 80px、判定线在 64px，轻轻向上滚一下是否真的退回上一节高亮；同时看 sticky 目录 72px 与参考 80px 的观感差异。
- 标题 `null` 时的可访问名称：静态上会渲染空 `<p>`，且 `aria-labelledby` 指向这个空节点；需要屏幕阅读器/可访问性树确认是“无名称”还是浏览器做了兜底。
- 等宽数字：把标题改成“第 12 章”这类含数字的文本，比较参考的 tabular 数字与当前比例数字的宽度/跳动。
- 可见性差异极小的两条：无当前项淡出期间列表又重排的过渡，以及 `active-change` 在 DOM 提交前触发；建议用录屏/断点确认，不要仅凭读代码判定“看得见”。
- 整页演示窄屏：参考在 `max-sm` 隐藏目录列（`Toc.stories.tsx:249-253`），当前 demo 没有对应隐藏；在 640px 以下看正文和目录是否挤在一起。
- 亮/暗/反色、强制颜色模式下的引线、粗条和 2px inset 焦点环实际对比度。

##### 复核
- 已检查的变体/状态：容器内滚动、无标题（默认名称）、`level` 1/2/3、长标题折行、目录自身滚动、整页 + sticky + offset、初始无当前项、滚动切换、滚到底最后一节、点击钉住与释放、`Tab`/`Enter`、焦点环、自定义 `aria-label`、`class`/普通属性透传、亮/暗/反色、`prefers-reduced-motion`、高对比模式、空/单项/缺小节。
- 未覆盖：真实浏览器截图/录屏、屏幕阅读器、RTL（当前 `padding-inline-*` 与参考 `pl-*`/`pr-*` 在 RTL 下缩进侧不同，指示条仍是 `left: 0`，需单独看）、SSR/水合、动态重排与运行时增删项的实际播放、`TocItem` 的独立 API（`render`/`onClick.preventDefault` 等）。
- 当前单元测试覆盖了语义结构、层级、点击后 `aria-current`/事件、无标题默认名称和 IntersectionObserver 观察；没有覆盖粗条几何、平滑滚动还原、offset/底部判定、自定义 `aria-label` 和目录自身滚动。参考侧主要由 `toc.check.ts` 覆盖这些行为。


</details>

<a id="audit-display-tocitem"></a>

### display / TocItem

- 总体：**中等**
- 差距：0 严重 / 2 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/TocItem.md`

<details>
<summary>展开 TocItem 的完整审计</summary>

#### TocItem

##### 结论
- 参考对应：`packages/ui/src/components/toc/Toc.tsx` 中的 `TocItem`（L272-345）及其 `LinkElement`（L18-24）；故事 `apps/docs/stories/Toc.stories.tsx`；浏览器检查 `apps/docs/browser-checks/toc.check.ts`；设计说明 `docs/design/components/navigation.md` L484-523。
- 总体差距：中等
- 一句话：排版、尺寸、缩进、颜色、3px 当前项粗条、焦点环、强制色和 200ms 动效逐项对齐；差距集中在链接元素的交互扩展——点击不能拦截，`as` 不能把 `to` 等属性交给路由链接组件；另有脱离 `Toc` 的容错和验证覆盖的小差距。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 点击不能被外部拦截：没有 `onClick` prop，`pick()` 无条件执行 | `Toc.tsx` L281 定义 `onClick?: (event: MouseEvent<HTMLElement>) => void`；L325-328 先调用外部 handler，`event.defaultPrevented` 时跳过 `pick`。`Toc.test.tsx` L287-300 断言 `preventDefault()` 后没有任何当前项 | `TocItem.vue` L5-14 的 props 没有 `onClick`；L61-64 的 `onClick()` 直接 `context.pick(section)`；L82 把 `@click` 绑在 `<a>` 上。模板只有一个根 `<li>`（L74），用户写的 `<TocItem @click.prevent>` 会走 Vue 的 fallthrough 落到 `<li>`，冒泡阶段晚于 `<a>` 自己的 `pick`，无法阻止高亮 | 确认弹窗、路由守卫、埋点等场景取消跳转后，条目仍会被钉住并触发平滑滚动/高亮；例如 `@click.prevent` 只拦住了导航，没拦住“当前项” | 中等 |
| 2 | `as` 只是换标签，不能把路由链接组件自己的 `to`/地址交给它；`href` 被强制绑定 | `Toc.tsx` L279-282 的 `render?: LinkRender`；L317-328 由 `LinkElement` 把 class、`data-*`、`aria-current`、点击事件合并进调用方给的元素；`LinkElement.tsx` L18-24 明确“其余属性以那个元素自己写的为准”。`Toc.test.tsx` L406-428 用 `render={<a href="/routed" />}` + `section`，断言渲染元素自己的 `href` 保留 | `TocItem.vue` L13 用 `as`；L50 用 `section` 解耦 id；L54 `tag = as ?? "a"`；L75-83 只显式绑定 `:href`，没有把 `to` 或 `$attrs` 传给动态组件。`to` 不是声明的 prop，会落到根 `<li>`，不会进 `RouterLink` | 文档写“换成路由库的链接组件，例如 RouterLink”，实际 `:as="RouterLink"` 缺少必填的 `to`（`href` 也不是 RouterLink 的 `to`），路由目标传不进去；路由页内目录只能再包一层自定义组件才能用 | 中等 |
| 3 | 脱离 `Toc` 使用时直接抛错，参考使用惰性上下文的默认值 | `Toc.tsx` L30-33 `createLazyContext({ active: null, pick: () => {} })`；L314 直接 `useContext`，没有 Provider 时按默认值渲染成不会高亮的普通链接 | `TocItem.vue` L44-48：`if (!injected) throw new Error("TocItem 要直接放在 Toc 里面")` | 单测、Storybook、先渲染子项后挂父级的组合式用法会直接崩溃；参考只是不亮，不报错 | 轻微 |
| 4 | 颜色过渡只写 `color`，参考的 `transition-colors` 覆盖更多颜色属性 | `Toc.tsx` L331：`transition-colors duration-(--duration-fast) ease-standard`（color、background-color、border-color、text-decoration-color、fill、stroke） | `TocItem.vue` L100：`transition: color var(--ef-duration-fast) var(--ef-ease-standard)` | 当前样式下没有可见差异；以后若给项加背景、下划线或边框态，只有字色会过渡，其余会跳变 | 轻微 |
| 5 | 验证覆盖比参考少：没有独立 demo/test，也缺少点击拦截、路由链接、焦点环、强制色、长标题的断言 | `Toc.test.tsx` L287-300（点击拦截）、L406-428（render + section）、L176-189（强制色）；`toc.check.ts` L107-178（粗条/字重/高度）、L200-232（焦点环 2px/-2px）、L352-405（长标题折行不截断） | `Toc.test.ts` L27-59 只覆盖结构、基本点击和默认读屏名称；`Toc.demo.vue` 覆盖层级、长标题和目录自滚，但没有 `as`/点击拦截/焦点环/强制色的用例；`TocItem` 没有独立 `.demo.vue` / `.test.ts` | 上面两类交互回归不会被自动发现，发布前只能靠人工点 | 轻微 |

##### 已对齐（无差距）
| 项目 | 参考值/证据 | 当前值/证据 |
|------|-------------|-------------|
| 结构 / ARIA | `<li><a>`，当前项 `aria-current="location"`，`data-toc-section` / `data-level` 在链接上（`Toc.tsx` L317-324） | `<li><a>`，`aria-current="location"`，同样两个 data 属性（`TocItem.vue` L73-83）；`aria-current` 用 undefined 在非当前项移除 |
| 图标 | 没有图标，只有文字（`Toc.tsx` L341-343 的 children） | 没有图标，只有 `<slot />`（`TocItem.vue` L84） |
| 字号 / 行高 | `text-sm` 14px；`leading-snug` = 1.375（`Toc.tsx` L243、L330） | `--ef-text-sm` 0.875rem（`_tokens.scss` L286）；`line-height: 1.375`（`TocItem.vue` L97） |
| 上下 / 右内边距 | `py-2` 8px，`pr-2` 8px（`Toc.tsx` L330） | `padding-block: 0.5rem`，`padding-inline-end: 0.5rem`（`TocItem.vue` L95-96） |
| 单行高度 | 8 + 14×1.375 + 8 = 35.25px，设计文档写“约 36px”（`navigation.md` L491） | 同样为 35.25px（同上）；两侧公式一致，只是字体的实际行盒可能差零点几像素 |
| 层级缩进 | `pl-4` / `pl-7` / `pl-10` = 16 / 28 / 40px，每级多 12px（`Toc.tsx` L288-292） | 1rem / 1.75rem / 2.5rem = 16 / 28 / 40px（`TocItem.vue` L113-115） |
| 默认 / 悬停 / 当前字色 | `text-ink-secondary`；悬停 `text-ink`；当前 `text-ink`（`Toc.tsx` L338-339） | secondary；`:hover` ink；`[aria-current]` ink（`TocItem.vue` L99-109） |
| 当前项不加粗 | 注释明确“不加粗：加粗会让折行变掉”（`Toc.tsx` L336-338） | 样式没有 `font-weight`，只换色和画粗条（`TocItem.vue` L92-115） |
| 当前项粗条 | `inset-y-1` 上下各 4px、`left-0`、3px、`bg-ink`；列表量不到位置时由项自己画（`Toc.tsx` L338） | `inset-block: 0.25rem`、3px、`var(--ef-ink)`、`left: 0`（`TocItem.vue` L118-125） |
| 粗条让位 | 父级有 `data-indicator` 时项自己的粗条隐藏：`in-data-indicator:before:hidden`（`Toc.tsx` L338） | `.ef-toc__list[data-indicator] .ef-toc__link[aria-current]::before { display: none }`（`TocItem.vue` L127-129）；编译后确认选择器带当前组件 scope，能命中 |
| 强制色 | 项粗条与列表粗条都改用 `Highlight`（`Toc.tsx` L263、L338） | `@media (forced-colors: active)` 把项粗条改为 `Highlight`（`TocItem.vue` L131-135）；列表侧在 `Toc.vue` L502-506 |
| 焦点环 | 2px、`outline-offset: -2px`、`focus` 色（`focus-ring.ts` L6-7） | `focus-ring-inset` 同样是 2px solid `var(--ef-focus)`、-2px（`_mixins.scss` L19-24）；`toc.check.ts` L200-232 期望的正是这组值 |
| 长标题 | `wrap-anywhere`，正常折行，不截断（`Toc.tsx` L330；`toc.check.ts` L352-405） | `overflow-wrap: anywhere`，没有 `text-overflow` / `white-space` 限制（`TocItem.vue` L98） |
| 动效 | 200ms、`ease`（`theme.css` L361、L366） | `--ef-duration-fast: 200ms`、`--ef-ease-standard: ease`（`_tokens.scss` L309、L313）；字色过渡与 `Toc` 的粗条滑动同拍 |
| 主题色 | 亮色 ink `#191919` / secondary `#626262` / line `#d9d9d9`；暗色 `#fafafa` / `#b3b3b3` / `#383838`（`theme.css` L35-42、L117-123） | 同值（`_tokens.scss` L32-39、L115-121） |
| 切换 | 当前项变化时 `aria-current` 立刻改，粗条由列表的 200ms 过渡滑过去（`Toc.tsx` L232、L315；设计文档 L498） | `current` 由父级 `active` 计算并即时绑定；粗条在 `Toc.vue` L371-380 / L467-499 过渡 |

##### 需浏览器截图确认
- 键盘聚焦时，内嵌焦点环（2px / -2px）在折行项和多行列表里是否被 `overflow-auto` 裁掉；参考检查只量了计算值，没有截图。
- 实际字体（HarmonyOS Sans SC / Noto Sans SC）下 14px × 1.375 的行盒与 35.25px 行高是否与参考逐像素一致，特别是中文标点的行盒。
- 首次绘制、主题切换和“没有当前项→有当前项”时，项自己的粗条与列表 `::after` 粗条的交接是否出现双条、闪一下或缺一帧。
- 80px 窄宽下长标题的折行位置、右缘是否越界，`overflow-wrap: anywhere` 对中文/英文混排的实际断行。
- `forced-colors: active` 模拟下项粗条是否为系统 `Highlight`，以及字色是否仍有足够对比。
- 真实路由库（如 `vue-router` 的 `RouterLink`）下的运行结果；当前项目没有安装路由库，这一项只能静态判断，需要装一个最小示例实际点一次。

##### 复核
- 已检查的变体/状态：`level` 1/2/3；默认、悬停、当前项；非当前项粗条回退与列表粗条接管；`aria-current="location"`；`focus-visible`；`forced-colors`；长标题折行；亮/暗主题令牌；点击钉住；`href` 带转义 `#`；`section` 与 `href` 的优先级；`as` 传组件；脱离 `Toc` 的用法；`prefers-reduced-motion` 下的点击平滑滚动（由父级 `Toc.pick` 处理）。
- 未覆盖：浏览器实际截图；真实 `RouterLink` 运行时；触摸/指针悬停；`inverse` 主题嵌套下的颜色；目录自身滚动时项粗条随滚动位置的像素对齐。以上均未改动任何源码，也未启动服务。


</details>

<a id="audit-display-toolbar"></a>

### display / Toolbar

- 总体：**中等**
- 差距：1 严重 / 2 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/Toolbar.md`

<details>
<summary>展开 Toolbar 的完整审计</summary>

#### Toolbar

##### 结论
- 参考对应：`reference-endfield/packages/ui/src/components/toolbar/Toolbar.tsx`（Toolbar / ToolbarButton / ToolbarGroup / ToolbarSeparator / ToolbarToggle / ToolbarToggleGroup，1–414 行）、`apps/docs/stories/Toolbar.stories.tsx`、`apps/docs/browser-checks/toolbar.check.ts`；当前对应 `src/components/display/Toolbar*.vue` 六个文件。
- 总体差距：中等。
- 一句话：尺寸、间距、排版、方向键、Home / End、ARIA 骨架与参考基本对齐；真正的不对齐集中在“按下态的悬停被覆盖”“菜单打开态没有反转填充”“高对比模式下按下图标与焦点环细节”。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 按下开关钮 / 打开菜单的触发钮，悬停或按住时反转填充被 hover / active 覆盖 | `Toolbar.tsx:142-151`：hover 为 `bg-ink/5 text-ink`，`data-pressed` 与 `data-popup-open` 为 `bg-surface-inverse text-ink-inverse`；`toolbar.check.ts:165-172` 明确断言“悬停在按下的钮上：还是反转填充” | `ToolbarButton.vue:214-221` 的 hover / active 只排除 `[data-disabled]`，选择器比 `224-233` 的 `[data-pressed]` / `[data-popup-open]` 多一个 `:hover` 等伪类条件，优先级更高；实际悬停按下钮时背景变成 `color-mix(in srgb, var(--ef-ink) 5%, transparent)`、文字变成 `var(--ef-ink)`，图标因 `230-233` 仍是黄记号 | 按下态被“洗淡”：亮色主题下黄图标压在浅灰底上，暗色主题下深黄图标压在近黑底上；开关是否按下、菜单是否打开都变得难判断 | 严重 |
| 2 | 菜单打开时触发钮不会保持反转填充：当前只认 `data-popup-open`，但 Reka 只发 `data-state="open"` | `Toolbar.tsx:147-149` 与 `164-172`：`data-popup-open` 时底色 `--ef-surface-inverse`、文字 `--ef-ink-inverse`、图标 `--ef-accent-ink-inverse`；`toolbar.check.ts:221-245` 用回车打开菜单后断言触发钮背景等于 `--ef-surface-inverse` | `ToolbarButton.vue:223-233, 251-273` 只写 `[data-popup-open]`；项目 `DropdownMenu.vue:87-90` 直接使用 Reka `DropdownMenuTrigger`，而 `node_modules/reka-ui/dist/DropdownMenu/DropdownMenuTrigger.js:56` 只输出 `data-state`；在 `reka-ui/dist` 全量搜索 `popup-open` 无结果，项目也没有二次补属性。`Toolbar.demo.vue` 没有菜单示例 | 用菜单时，面板开着而触发钮看起来仍是普通状态，用户不知道面板属于哪一项；参考的这条 browser-check 会直接失败 | 中等 |
| 3 | 高对比模式（forced-colors）下，按下 / 禁用按下的图标颜色没有改成系统色 | `Toolbar.tsx:164-172`：按下图标 `forced-colors:...text-[HighlightText]`，禁用且按下 `...text-[Canvas]`；`152-158` 给按钮关掉系统改色 | `ToolbarButton.vue:255-268` 只给按钮本体设 `color: HighlightText` / `Canvas`，`forced-color-adjust: none` 会继承给图标；`230-233` 的图标仍是 `--ef-accent-ink-inverse`（亮色 `#fffa00`，暗色 `#6b5d00`），`247-249` 的禁用按下图标仍是 `--ef-on-disabled`（`#626262`），没有 HighlightText / Canvas 覆盖 | Windows 高对比模式下，按下的图标可能和 Highlight 底同色；禁用且按下的图标灰压在 GrayText 底上，基本不可见 | 中等 |
| 4 | 高对比模式下按下钮多出永久 1px 描边，键盘焦点环被压成 1px | `Toolbar.tsx:154-156` 只写 `forced-colors:data-pressed:outline-[Highlight]`（给焦点环指定颜色），宽度仍由 `focus-ring.ts:2-3` 的 2px `outline-2` 决定；没有给所有按下钮画常驻边框 | `ToolbarButton.vue:147` 引入 2px `focus-ring`；`255-262` 却给所有 `[data-pressed]` 写 `outline: 1px solid Highlight`，且该规则在文件后面、与 `:focus-visible` 优先级相同，聚焦的按下钮最终得到 1px 而不是 2px | 高对比模式下按下钮边缘多一圈 1px 线；键盘聚焦按下钮时焦点环比参考细一半，焦点不如参考醒目 | 轻微 |
| 5 | 工具栏 / 组 / 图标钮的 `aria-label` 在参考里是类型必填，当前只是注释里写“必填” | `Toolbar.tsx:26-32` 的 `"aria-label": string` 必填；`199-202` 规定无文字时必须给 `aria-label`；`338-343`、`379-384` 的组名也必填 | `Toolbar.vue:59-60` 的 `ariaLabel?: string`、`ToolbarButton.vue:30-45`（没有无文字时的名称约束）、`ToolbarToggleGroup.vue:48`、`ToolbarGroup.vue:21` 全部可选；没有 dev 警告或运行时兜底 | 使用方漏写时会出现没有名称的 toolbar / group / 方形图标钮，读屏只念“工具栏 / 组 / 按钮”，参考在编译期就能拦住 | 轻微 |
| 6 | 演示里没有参考的“和菜单、文字提示一起用”场景 | `Toolbar.stories.tsx:174-216` 的 WithOverlays：Tooltip 包图标钮、ToolbarButton 作为 DropdownMenu 触发钮，并验证菜单打开 / 关闭 | `Toolbar.demo.vue:1-20` 没有引入 Tooltip / DropdownMenu，`122-154` 只有开关组示例，之后直接进入禁用、竖排、链接；没有 overlay 组合 | 用户看不到 ToolbarButton 作为菜单 / 提示触发钮的用法；差距 2 因此长期不会被演示或测试暴露 | 轻微 |
| 7 | 演示页的切换结果不是 live region | `Toolbar.stories.tsx:162-164` 用 `role="status"` 输出“行高 / 图层 / 加重线”状态 | `Toolbar.demo.vue:153`、`273` 的 `.status` 只是普通 `<p>`，没有 `role="status"` / `aria-live` | 读屏用户在演示页切换开关后听不到结果；参考示例会播报 | 轻微 |
| 8 | 演示图标语义与参考不一致 | `Toolbar.stories.tsx:19-30` 使用 Print / Download / Link / Rows / DenseRows / Expand / Rule / Route / Beacon / Layers 等语义图标（45-56、82-89、109、140-150、254-263、274-280） | `Toolbar.demo.vue:59` 用 Upload 当“打印”，`81/99/165/180/196/262` 用 Check 当“导出”，`70/134/239` 用 ArrowRight 当“复制链接 / 路线”，`42/46/140` 用 Menu 当“标准 / 紧凑 / 等高线”；`src/icons` 里也没有 Print / Download / Link 等图标 | 演示里图标和动作对不上，用户需要读文字才能理解；不影响组件 API，但降低示例可信度 | 轻微 |

##### 需浏览器确认
- 悬停按下开关钮的最终计算样式：静态选择器已判定 hover 覆盖 pressed，仍需鼠标实测截图确认视觉强度（亮 / 暗 / 反色三套）。
- 真实 `DropdownMenu` 组合后的触发钮 DOM：确认没有其他层补 `data-popup-open`，以及菜单打开时是否只能靠 `data-state` 识别。
- `Tooltip` 包住 `ToolbarButton` 时的键盘聚焦 / 移出行为：当前演示未组合，需确认提示能出现并消失，并且钮仍在工具栏方向键序列里。
- Tab 进入工具栏、Tab 离开、Shift+Tab 返回的落点：Reka 在 toolbar 根节点也放了 `tabindex=0`，需确认用户实际只停一次并回到上次的钮。
- 焦点环 2px / offset 2 在带子边缘是否被裁切，`z-index: 1` 是否真的压住相邻钮。
- 描边带子与 40px Input 并排时底边是否对齐（静态计算是 40，但需看真实字体 / 行高下的视觉）。
- 窄容器换行后的行距、分隔线位置；竖排时按钮是否被拉伸到同宽、分隔线是否居中。
- Windows 高对比模式下的按下图标可见性、1px 常驻描边、焦点环粗细。
- 图标槽只有注释节点时，`:empty` 是否真的收掉空 span、不产生 6px 的 icon-text 间隙。
- 长文案 / 本地化后的按钮宽度、`white-space: nowrap` 与窄容器换行表现。

##### 复核
- 已检查的变体/状态：`sm` / `md`；`sunken` / `outline`；`horizontal` / `vertical`；默认工具栏；单独开关钮；单选开关组；`multiple` 开关组；组禁用；整条禁用；链接启用 / 禁用；纯图标 / 图标加文字；`focus-visible`；forced-colors；亮 / 暗 / 反色令牌。
- 已对照的参考文件：`packages/ui/src/components/toolbar/Toolbar.tsx`、`Toolbar.test.tsx`、`index.ts`、`apps/docs/stories/Toolbar.stories.tsx`、`apps/docs/browser-checks/toolbar.check.ts`、`packages/ui/src/lib/focus-ring.ts`、`packages/ui/src/styles/theme.css` 的 Toolbar 相关令牌。
- 已对照的当前文件：`Toolbar.vue`、`ToolbarButton.vue`、`ToolbarGroup.vue`、`ToolbarSeparator.vue`、`ToolbarToggle.vue`、`ToolbarToggleGroup.vue`、`Toolbar.demo.vue`、`Toolbar.test.ts`、`src/styles/_tokens.scss`、`_mixins.scss`、`_reset.scss`；以及 `node_modules/reka-ui` 的 Toolbar / ToggleGroup / RovingFocus / DropdownMenu 实现、项目 `DropdownMenu.vue` 与 `Tooltip.vue`。
- 未覆盖：未启动演示站或 Storybook，无截图；未在 Windows 高对比模式实机验证；未组合真实 Tooltip / DropdownMenu 跑交互；未测 RTL、触屏、SSR；未执行 `npm test` / `npm run typecheck`（本次只读，不运行服务）；未测超长文案、本地化、极窄容器；未测嵌套 `ToolbarGroup` 多层禁用；未测 `as` 路由链接组件。


</details>

<a id="audit-display-toolbarbutton"></a>

### display / ToolbarButton

- 总体：**中等**
- 差距：0 严重 / 0 中等 / 0 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/ToolbarButton.md`

<details>
<summary>展开 ToolbarButton 的完整审计</summary>

#### ToolbarButton

##### 结论
- 参考对应：`packages/ui/src/components/toolbar/Toolbar.tsx` 的 `ToolbarButton`（199–278 行）；故事 `apps/docs/stories/Toolbar.stories.tsx` 的 Playground / Sizes / WithOverlays / States / Links；浏览器检查 `apps/docs/browser-checks/toolbar.check.ts` 的菜单触发钮、禁用钮、尺寸、链接用例。`ToolbarToggle` 复用同一个按钮外观，故按下态一并核对。
- 总体差距：中等
- 一句话：常态的尺寸、排版、图标、悬停/按下/禁用、焦点环和点击热区与参考一致；菜单打开态在现有 DropdownMenu 组合下没有视觉反馈，强制高对比下多一圈线且图标色未接管，动态标签的方钮判定过宽。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 菜单触发钮打开时没有反转填充、图标不变黄 | `Toolbar.tsx:147-149` 用 `data-popup-open:bg-surface-inverse data-popup-open:text-ink-inverse`，`Toolbar.tsx:168` 用 `group-data-popup-open/item:text-accent-ink-inverse`；故事 `Toolbar.stories.tsx:190-204` 把 `ToolbarButton` 交给 `DropdownMenu` 当触发钮；`toolbar.check.ts:221-245` 断言菜单开着时触发钮底色等于 `--ef-surface-inverse`，Esc 关闭后恢复 | `ToolbarButton.vue:224-233` 只处理 `[data-popup-open]`；本库 `DropdownMenu.vue:88-90` 用 Reka 的 `DropdownMenuTrigger as-child`，该触发器写的是 `data-state="open"`（`node_modules/reka-ui/dist/DropdownMenu/DropdownMenuTrigger.js:56`），全库没有把 `data-state` 映射成 `data-popup-open`；`ToolbarButton.vue` 内也没有 `[data-state="open"]` 选择器 | 用 `<DropdownMenu><template #trigger><ToolbarButton>导出</ToolbarButton></template>` 组合时，菜单打开期间触发钮仍是透明底、次级字色，图标不变成黄记号；用户看不出这个菜单属于哪个钮，参考里这是明确的“保持按下”状态 | 中 |
| 2 | 强制高对比模式下每个按下钮都多出 1px 外框，聚焦按下钮的焦点环从 2px 缩到 1px | `Toolbar.tsx:154-158` 只在 `forced-colors` 下把按下态换成 `Highlight` 底、`HighlightText` 字，并给焦点环换颜色 `outline-[Highlight]`，没有新增可见外框；焦点环本身由 `lib/focus-ring.ts:1-3` 定义为 2px、offset 2px；`toolbar.check.ts:101-119` 要求键盘聚焦时 `outline: 2px solid` 且 `z-index: 1` | `ToolbarButton.vue:255-263` 给所有 `[data-pressed]` / `[data-popup-open]` 直接写 `outline: 1px solid Highlight`（未聚焦也画）；这段在 `@include focus-ring`（`:147`）之后、特异性相同，聚焦的按下钮会被改成 1px。`ToolbarButton.vue:264-268` 禁用按下钮再改成 `outline-color: GrayText` | Windows 高对比模式下，每个按下的开关钮周围多一个参考没有的 1px 方框；用键盘聚焦按下的钮时，焦点环比同排其他钮细一半，位置和存在感都不一致 | 中 |
| 3 | 强制高对比模式下按下/禁用按下钮的图标颜色没有被接管 | `Toolbar.tsx:165-172` 明确写 `forced-colors:group-data-pressed/item:text-[HighlightText]`、`forced-colors:group-data-disabled/item:group-data-pressed/item:text-[Canvas]`；对应的 `Toolbar.test.tsx:168-171` 也锁了这两个类 | `ToolbarButton.vue:230-233` 把按下图标设成 `--ef-accent-ink-inverse`，`:247-249` 把禁用按下图标设成 `--ef-on-disabled`；`@media (forced-colors: active)` 块 `:255-273` 只改按钮自身的 `color`，没有 `__icon` 的规则。按下钮此时带 `forced-color-adjust: none`（`:258`），该属性会继承到图标 `span`，图标保留主题强调色（亮色 `#fffa00`、暗色 `#6b5d00`）而不是参考的 `HighlightText`；禁用按下图标保留 `#626262` 而不是 `Canvas` | 高对比模式下文字已经是 `HighlightText` / `Canvas`，图标却仍是主题色；暗色主题的 `#6b5d00` 压在 `Highlight` 上对比度可能不足，参考在同样状态下图标与文字同色 | 中 |
| 4 | 动态隐藏文字后仍按“有文字”排版，方钮不会收缩 | `Toolbar.tsx:204-205` 的 `hasText` 把 `undefined` / `null` / `false` 当作没有文字；`:244` 用 `!hasText(children)` 决定方钮；参考里 `<ToolbarButton icon={…}>{show && "打印"}</ToolbarButton>` 在 `show=false` 时就是方钮 | `ToolbarButton.vue:62-64` 只看默认插槽是否存在，不看渲染结果；`<ToolbarButton><template #icon>…</template><span v-if="show">打印</span></ToolbarButton>` 即使 `show=false`，默认插槽仍存在，`hasText` 永远为真；只有手动传 `iconOnly`（`:41-42`）才能纠正 | 响应式收起文字、权限切换、窄屏只留图标等场景里，钮不会回到 28/36px 方钮：仍保留 sm 8px / md 10px 的横向留白，图标也仍是 16px 而不是 md 的 20px；视觉上像一个空了一条的宽钮 | 低 |
| 5 | 禁用链接的点击被 `stopImmediatePropagation` 拦到父级之外 | `Toolbar.tsx:259` 对禁用链接只做 `onClick={disabled ? (event) => event.preventDefault() : onClick}`；参考只取消默认跳转，事件仍会冒泡 | `ToolbarButton.vue:73-77` 的 `guardClick` 在禁用时同时 `preventDefault()` 和 `stopImmediatePropagation()`；`:95` 用 `@click.capture` 把它挂在链接根上，`:114` 同样挂在按钮上 | 禁用链接上的点击不再冒泡：外层负责收起浮层、埋点、统一提示的父级 click 监听收不到事件；与参考“只拦跳转”的交互契约不同。按钮分支参考由 Base UI 处理，静态无法完全对照，故本条只锁定链接 | 低 |
| 6 | `data-disabled` 的值与参考及本库其他工具栏件不一致 | `Toolbar.tsx:258` 链接分支明确写 `data-disabled={disabled ? "" : undefined}`；本库 `Toolbar.vue:100`、`ToolbarGroup.vue:45`、`ToolbarToggle.vue:87` 也都用空串 | `ToolbarButton.vue:93`（链接）和 `:112`（按钮）写的是 `data-disabled="true"` | 组件内部用的 `[data-disabled]` 仍然命中，所以本组件外观不受影响；但使用方按参考或本库其他工具栏件的约定写 `[data-disabled=""]` 的 CSS、测试选择器或自动化会漏掉这个钮 | 低 |
| 7 | 禁用链接的 `role="link"` 判定绑定在 `as` 上，而不是“是否真的是链接” | `Toolbar.tsx:256` 的条件是 `disabled && render === undefined`：只要不是 `render` 替换元素，禁用后仍补 `role="link"`；`:249-251` 的普通 `href` 分支和 `:252-258` 的禁用链接都覆盖到 | `ToolbarButton.vue:91` 的条件是 `isDisabled && as === undefined`；显式写 `:as="'a'"` 时 `as` 有值，禁用后 `<a>` 去掉 `href` 又没有 `role="link"` | 显式 `as="a"` 的禁用链接会失去链接语义，读屏按普通文本处理；普通 `href` 用法不受影响，路由组件用法与参考一致（参考 `render` 分支也不补 role） | 低 |
| 8 | 只有图标时缺少名称的编译期约束 | `Toolbar.tsx:199-202` 用判别联合把 `children?: undefined` 的分支强制要求 `aria-label: string`；`:227-229` 注释也写明只有图标必须有名称 | `ToolbarButton.vue:30-45` 的 props 里没有 `aria-label`，`iconOnly` 只是可选布尔；只有文件头 `:11-17` 的注释写了“必须另给 aria-label”，运行时不校验也不警告 | 使用方可以产出只有图标、没有可访问名称的方钮；读屏只会读出“按钮”。参考在 TypeScript 层直接阻止这种用法，当前只剩文档约束 | 低 |

##### 已对齐（不计差距）
- 尺寸：带子 32/40px、钮 28/36px、方钮 28/36px；参考 `Toolbar.tsx:126-129`、`toolbar.check.ts:318-348`，当前 `ToolbarButton.vue:156-164`、`Toolbar.vue:129-139`。
- 内边距与间距：文字钮 sm 8px / md 10px，图标与文字间距 6px；参考 `Toolbar.tsx:131-134,143`，当前 `ToolbarButton.vue:133,167-173`。
- 图标：有文字时 16px，只有图标时 sm 16px / md 20px；参考 `Toolbar.tsx:136-140,179`，当前 `ToolbarButton.vue:192-201`。
- 排版：`text-sm` / 500 / `line-height: 1` / 不换行 / 不可选中；参考 `Toolbar.tsx:144`，当前 `ToolbarButton.vue:136-140`、`_reset.scss:63-71`。
- 常态颜色与动效：透明底、`ink-secondary` 字；悬停 5% 墨底并转 `ink`，按下 10%；200ms `ease`；参考 `Toolbar.tsx:146,162`、`theme.css` 的 `--duration-fast: 200ms` / `--ease-standard: ease`，当前 `ToolbarButton.vue:142-147,214-221`。
- 按下态：`surface-inverse` 底、`ink-inverse` 字、图标 `accent-ink-inverse`；禁用按下用 `disabled` 底、`on-disabled` 字与图标；参考 `Toolbar.tsx:147-151,165-172`，当前 `ToolbarButton.vue:224-249`；文本/底色的强制高对比映射也一致（`Toolbar.tsx:154-158` 对 `ToolbarButton.vue:255-272`）。
- 禁用：保留 `aria-disabled="true"`、不用原生 `disabled`、仍在方向键序列里、`cursor: not-allowed`；参考 `Toolbar.test.tsx:124-140`、`toolbar.check.ts:283-316`，当前 `ToolbarButton.vue:54-59,111-114,236-240`。
- 焦点：2px `--ef-focus` 外环、offset 2px、聚焦时 `z-index: 1`；参考 `lib/focus-ring.ts:1-3`、`toolbar.check.ts:101-119`，当前 `_mixins.scss:7-13`、`ToolbarButton.vue:147-152`。
- 点击热区：md 四周各 2px 到 40×40，sm 横向 2px、纵向 6px 到 32×40；参考 `Toolbar.tsx:122-129`，当前 `ToolbarButton.vue:175-190`，数值逐项一致。
- 链接形态：`href` 渲染 `<a>`，禁用去掉地址并补 `aria-disabled`；参考 `Toolbar.tsx:247-264`、`toolbar.check.ts:396-420`，当前 `ToolbarButton.vue:85-102`（除第 7 条的 `as="a"` 边界）。

##### 需浏览器确认
- 菜单触发钮：静态链显示 Reka 只写 `data-state="open"`，但需要在实际 `DropdownMenu → #trigger → ToolbarButton` 组合里确认该属性确实落到 `<button>` 上，并确认打开期间没有反转填充；这是第 1 条的关键运行证据。
- 强制高对比：用 Edge/Chrome 的 `forced-colors: active` 模拟分别看亮/暗主题，确认按下钮的 1px 外框是否可见、聚焦按下钮是否真的只有 1px 焦点环、图标最终计算色是主题强调色还是被系统改写；第 2、3 条的像素结论以此为准。
- 按下钮上的鼠标左键按住：当前 `:active` 选择器带 `:not([data-disabled])`，特异性高于 `[data-pressed]`；需要对比参考在 mousedown 瞬间是否仍保持反转填充，确认当前是否会出现一瞬 10% 墨底。
- `__icon` 用 `:empty` 收空壳：需要确认图标插槽只有空白文本、注释节点，或原生自定义元素晚到插槽时，空 `span` 是否真的收起、是否仍占 6px gap。
- 亮/暗两套下的按下与悬停：参考浏览器检查覆盖了 light/dark；当前只核对了令牌值，需截图确认 `--ef-accent-ink-inverse` 的亮黄/暗橄榄在反色底上的实际观感一致。

##### 复核
- 已检查的变体/状态：默认、sm / md、只有图标、文字+图标、悬停、鼠标按下、`data-pressed` 按下、`data-popup-open` 菜单打开、禁用（单钮/组/整条）、禁用按下、普通链接、禁用链接、键盘焦点环、强制高对比、RTL 逻辑属性、40×40 / 32×40 热区。
- 未覆盖：`ToolbarButton` 没有独立的 `ToolbarButton.demo.vue` / `ToolbarButton.test.ts`，现有 `Toolbar.demo.vue:156-246` 与 `Toolbar.test.ts` 都没有参考故事 `Toolbar.stories.tsx:174-216` 的 DropdownMenu + Tooltip 组合；`toolbar.check.ts:221-281` 对应的菜单/提示运行检查在本地没有等价物。未跑实际浏览器截图，未验证暗色主题像素，未验证 Web Components 入口。
- API 形态差异（不计视觉差距）：参考用 `icon` prop + `render` 元素替换；当前用 `#icon` 具名插槽 + `as` 组件/标签。两者能表达同一组状态，但迁移时写法不同。


</details>

<a id="audit-display-toolbargroup"></a>

### display / ToolbarGroup

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/ToolbarGroup.md`

<details>
<summary>展开 ToolbarGroup 的完整审计</summary>

#### ToolbarGroup

##### 结论
- 参考对应：`packages/ui/src/components/toolbar/Toolbar.tsx` 的 `ToolbarGroupProps` / `ToolbarGroup`（379–392 行）与共享 `groupClass`（335–336 行）；Story `States` 的「禁用一组」（`apps/docs/stories/Toolbar.stories.tsx:229-236`）；单测（`Toolbar.test.tsx:366-377`）；`toolbar.check.ts` 覆盖整条工具栏、开关钮、菜单/提示、禁用钮、尺寸、竖排和链接，但没有 ToolbarGroup 专属断言。
- 总体差距：轻微
- 一句话：核心布局、尺寸间隙、竖排、`role="group"`、`data-orientation` / `data-disabled`、组禁用向按钮和开关钮的传播都与参考一致；只剩类型层强制命名、Props 类型导出、`className` 覆盖能力三处 API 级差异，外加一处「禁用组里的链接是否跟着禁用」的行为分歧（当前更严格）。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 禁用组里的链接行为与参考不同：当前跟着组一起禁用，参考不会 | `Toolbar.tsx:247-264` 的链接分支只使用组件自己的 `disabled`，没有读取 `ToolbarGroupContext`；`@base-ui/react@1.9.0` 的 `ToolbarLink` 也只读工具栏方向，不消费组禁用（版本见 `pnpm-lock.yaml:452`） | `ToolbarGroup.vue:34-37` 把组禁用注入给所有后代；`ToolbarButton.vue:54-59` 把 `groupDisabled` 并入链接的 `isDisabled`；`ToolbarButton.vue:85-95` 因此去掉 `href`、加 `aria-disabled` / `data-disabled` 并拦截点击 | 在 `<ToolbarGroup disabled>` 里放「去档案 / 帮助」这类链接：参考仍可聚焦、可点击；当前无 `href`、读屏报不可用、点击无效。若产品意图是「组禁用 = 全禁」，当前行为更正确，但和参考不一致 | 轻微（当前更严格，建议确认意图，不建议直接回退） |
| 2 | `aria-label` 没有类型级必填，可能渲染出没有名称的 group | `Toolbar.tsx:379-387` 把 `"aria-label": string` 设为必填；`Toolbar.test.tsx:366-377` 按名称查询该 group | `ToolbarGroup.vue:20-27` 声明为可选 `ariaLabel?: string`，只在注释里写「必填」；`ToolbarGroup.vue:30-32` 才从 attrs 回退补值 | 调用方漏传时，`role="group"` 没有可访问名称，读屏只报「组」；参考在 TypeScript 编译期就会拦住这种用法 | 轻微 |
| 3 | 没有导出 `ToolbarGroupProps` 公共类型 | `toolbar/index.ts:9` 导出 `ToolbarGroupProps`；`Toolbar.tsx:379-387` 定义该类型 | `src/components/index.ts:240` 只有 `export type * from "./display/ToolbarGroup.vue"`；SFC 内联 props 不会生成可导入类型，`dist/components/display/ToolbarGroup.d.ts:1-6` 只有内部 `__VLS_Props` | TS 使用方无法像参考那样 `import type { ToolbarGroupProps }` 做二次封装、转发 props 或生成文档；运行时渲染不受影响 | 轻微 |
| 4 | 消费方用 `className` 覆盖组布局的能力弱于参考 | `Toolbar.tsx:391` 用 `cn(groupClass, className)`；`lib/cn.ts:35-37` 使用 tailwind-merge，后传入的 `gap-*` / `flex-*` 会替换冲突类 | `ToolbarGroup.vue:55` 为 scoped 样式；`ToolbarGroup.vue:56-59` 固定 `gap`，`61-68` 固定换行 / 对齐 / 列方向。编译后是 `.ef-toolbar-group[data-v-…]{gap:.125rem}`，特异性 0,2,0，普通 `.gap-4` 只有 0,1,0，覆盖不了 | 参考里 `class="gap-4"` 能把组间距改成 16px，当前仍是 2px；想改组布局只能用内联 style 或更高特异性的选择器 | 轻微 |

##### 需浏览器确认
- 组根观感：确认计算样式为 `display:flex`、`gap:2px`，横排 `flex-wrap:wrap`、`align-items:center`，竖排 `flex-direction:column`，且组本身没有背景、边框、内边距；静态源码与参考一致，但需排除全局 reset / 主题壳的影响。
- 禁用组观感：对照参考 Story `States` 的「禁用一组」和当前 `Toolbar.demo.vue:173-188` 同一段，截取按钮实际颜色（应为 `--ef-ink-disabled`）、`cursor:not-allowed`、悬停不出现底色、焦点环仍为 2px 且压过相邻钮。
- 禁用组里的开关钮：当前单测只断言按钮 `aria-disabled`（`Toolbar.test.ts:316-339`），没有断言点击和空格键被拦截；需在浏览器里实际点一次、按一次空格，确认 `aria-pressed` 不变。
- 禁用组里的链接：临时放一个 `ToolbarButton href` 进两边禁用组，确认参考仍可点击、当前没有 `href`（对应差距 1）。
- 高对比模式：组本身没有描边，分隔线在禁用组内应变 `GrayText`，按下的开关钮应使用 `Highlight`；需在 Edge/Chromium 的 forced-colors 模拟下截图。
- `className` 覆盖：两边传 `class="gap-4"`，确认参考计算间距 16px、当前 2px（对应差距 4）。
- 竖排与窄容器：参考浏览器检查只测了竖排工具栏的列对齐和上下方向键（`toolbar.check.ts:368-394`），组方向的 `data-orientation` 只在单测里断言（`Toolbar.test.tsx:354-357`），没有 ToolbarGroup 专属竖排断言；需确认组内按钮同列、分隔线转横线、窄容器里组内换行且不产生横向滚动条。
- 亮色 / 暗色 / `data-theme="inverse"` 下的实际继承色；令牌值静态一致，但组本身不设置颜色，需确认没有意外继承。

##### 复核
- 已检查的变体/状态：
  - 默认横排、`size="sm" | "md"` 的尺寸继承、`orientation="vertical"`。
  - `ToolbarGroup disabled` 的组根 `data-disabled`、子按钮 `aria-disabled`、链接与开关钮的禁用路径。
  - 整条 `Toolbar disabled` 时的组禁用（`ToolbarGroup.vue:34` 的 `toolbar.disabled` 合流）。
  - 组内放 `ToolbarButton`、`ToolbarToggle`、`ToolbarToggleGroup`、`ToolbarSeparator` 的结构；组本身不产生图标、字体、尺寸、动效或 Tab 停靠点。
  - 根 ARIA：`role="group"`、`aria-label`、`data-orientation`、`data-disabled`；参考 `Toolbar.test.tsx:366-377` 只覆盖角色和名称，Base UI Group 的 state 另输出 `data-orientation` / `data-disabled`（与当前 `ToolbarGroup.vue:41-49` 对齐）。
  - 非差距说明：
    - 几何：参考 `gap-0.5` = 0.125rem = 2px；横排 `flex-wrap` + `items-center`，竖排 `flex-col`，与当前 `ToolbarGroup.vue:56-68` 逐项相同。
    - 组没有自己的图标、排版、圆角、阴影、过渡或关键帧；参考 `groupClass` 和当前 scoped 样式都没有这些属性。图标 / 字号 / 28–36px 钮高来自 `ToolbarButton` / `ToolbarToggle`，属于它们的审计面。
    - 组不参与 roving tabindex；它只是语义容器，不增加 Tab 停靠点。参考浏览器检查（`toolbar.check.ts:57-99`）与当前测试（`Toolbar.test.ts:116-159`）都验证整条工具栏只有一个 Tab 停靠点。
    - 当前组在 `Toolbar` 外会回退为横排并正常渲染；参考的 Base UI Group 缺少工具栏上下文会抛错。当前更宽容，不影响合法用法。
    - 当前允许 `style` / 任意 `data-*` / `aria-*` 透传；参考显式 Omit 了 `style`，但其余 div 属性透传。当前是超集，不构成视觉差距。
    - 没有独立 `ToolbarGroup.demo.vue` / `ToolbarGroup.test.ts`：参考也没有独立 Story / test，均由父级 `Toolbar` 覆盖；只会触发 `scripts/audit.mjs:43-44` 的非阻断提示。
- 未覆盖：
  - 未启动开发服务，未做浏览器截图、像素测量或 forced-colors 模拟。
  - `toolbar.check.ts` 没有 ToolbarGroup 专属断言；组禁用下的链接和开关钮点击没有运行时测试。
  - 未验证 Teleport / 嵌套 ToolbarGroup 等边界；静态上嵌套内层组会像参考一样用自己的 `disabled` 覆盖外层注入。


</details>

<a id="audit-display-toolbarseparator"></a>

### display / ToolbarSeparator

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 2 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/ToolbarSeparator.md`

<details>
<summary>展开 ToolbarSeparator 的完整审计</summary>

#### ToolbarSeparator

##### 结论
- 参考对应：`packages/ui/src/components/toolbar/Toolbar.tsx:394-414` 的 `ToolbarSeparator`；故事 `apps/docs/stories/Toolbar.stories.tsx`（第 52、55、84、108、132、152、189、234、242、256、275、294 行）；browser-check `toolbar.check.ts` 没有分隔线的专项断言，ARIA 与强制色的行为证据在 `Toolbar.test.tsx:50-53`、`177-190`、`350-353`。
- 总体差距：轻微（仅公开 API 与演示覆盖的边缘差异；默认视觉、交互和 ARIA 无差异）。
- 一句话：方向翻转、1px 线宽、16px 长度、4px 间距、`line-strong` 颜色、`role="separator"` 与 `aria-orientation` 都和参考一致，故事中的实际效果没有可见差距。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 公开 API 面比参考窄：参考的 `ToolbarSeparatorProps` 是完整的 div 属性集，并把 props 与 children 透传给分隔元素；当前 SFC 没有声明 props，也没有默认插槽出口 | `Toolbar.tsx:394` 为 `Omit<ComponentProps<"div">, "style">`；`397-411` 把 `{...props}` 展开到 Base UI `Separator`，Base UI 的 `elementProps` 会进入最终渲染元素（含 `id`、`data-*`、`aria-*`、`className`、children） | `ToolbarSeparator.vue:1-36` 没有 `defineProps` / `<slot />`；`src/types/props.ts:174` 由 `InstanceType<...>["$props"]` 生成，只有 Vue 的 `VNodeProps` / `AllowedComponentProps`（`class`、`style`），没有 `id`、`data-*`、`aria-*` 等 div 属性面。运行时这些 attrs 仍由 Vue 透传到内层 div（`ToolbarSeparator.vue:28-34`） | 模板、`Toolbar.demo.vue` 和故事中的默认用法无影响；TSX/TS 消费者拿不到 `ToolbarSeparatorProps` 的 div 属性提示，给分隔线传子节点会被丢弃（参考会渲染）。属于边缘 API，不是默认视觉差距 | 轻微 |
| 2 | 演示站缺少参考 `WithOverlays`（菜单、文字提示）场景里的那一条分隔线 | `Toolbar.stories.tsx:189` 在“和菜单、文字提示一起用”的工具栏中放了一条 `ToolbarSeparator` | `Toolbar.demo.vue` 没有浮层/提示演示段；其余 12 个分隔线实例覆盖默认、两档尺寸、描边、开关组、禁用组、整条禁用、竖排、链接、窄容器（第 50、57、75、93、114、130、143、184、195、213、235、256 行） | 演示站读者看不到分隔线紧邻菜单触发钮、提示包裹钮时的排版；分隔线本身没有额外状态或样式分支，实际组件不受影响 | 轻微 |

##### 需浏览器确认
- 1px 发丝线在 100% / 125% / 150% 缩放下的实际粗细，以及亮色、暗色、`data-theme="inverse"` 下的对比度；静态色值一致（当前 `_tokens.scss:40` / `:122` 对参考 `theme.css:43` / `:124`）。
- 强制色模式下“整条禁用”和“`ToolbarGroup disabled`”两种祖先是否都把线变成 `GrayText`；当前选择器为 `[data-disabled] > .ef-toolbar-separator` 与 `[data-disabled] .ef-toolbar-separator`（`ToolbarSeparator.vue:66-68`），参考为 `in-data-disabled`（`Toolbar.tsx:407`）。
- 竖排工具栏中横线是否仍居中；窄容器换行时分隔线落在上一行还是下一行，需实际截图确认。静态 `align-self: center` 与参考 `self-center` 一致。
- RTL 下 `margin-inline` / `margin-block` 与参考物理 `mx-1` / `my-1` 的最终位置（两侧数值对称，预计无差异）。
- 消费方用 `class` / `style` 改线长时能否覆盖默认 16px；参考用 `cn` + tailwind-merge 可直接覆盖，当前 scoped 选择器 `.ef-toolbar-separator--vertical` 的特异性更高。

##### 复核
- 已检查的变体/状态：横向与竖向工具栏；`sm` / `md` 两档；`sunken` / `outline` 两种带子；整组禁用、整条禁用；链接形态；窄容器换行；亮色 / 暗色 / 反色令牌；`role="separator"` 与两种 `aria-orientation`。
- 已确认对齐：
  - 方向：参考在 `Toolbar.tsx:408-409` 用 `data-[orientation=vertical]` / `data-[orientation=horizontal]` 画线；当前 `ToolbarSeparator.vue:18-21` 把工具栏方向翻转后输出类名、`data-orientation` 和 `aria-orientation`（`:29-34`），与参考的翻转规则一致。
  - 尺寸/间距：参考竖线 `w-px h-4 mx-1`、横线 `h-px w-4 my-1`（`Toolbar.tsx:408-409`）；当前 `ToolbarSeparator.vue:45-49` 为 `1px × 1rem`、`margin-inline: 0.25rem`，`:51-55` 为 `1rem × 1px`、`margin-block: 0.25rem`。
  - 颜色：参考 `bg-line-strong`（`Toolbar.tsx:405`）映射到 `--color-line-strong` → `--ef-line-strong`（`theme.css:631`，亮色 `#b3b3b3`、暗色 `#626262`）；当前 `ToolbarSeparator.vue:42` 直接用 `var(--ef-line-strong)`，令牌值相同（`_tokens.scss:40`、`:122`）。
  - 高对比：参考普通状态 `ButtonText`、禁用祖先 `GrayText`（`Toolbar.tsx:407`）；当前 `ToolbarSeparator.vue:61-69` 相同。
  - 语义：参考 `BaseToolbar.Separator` 输出 `role="separator"` 和翻转后的 `aria-orientation`（`Toolbar.tsx:402`；`Toolbar.test.tsx:50-53` 期望横向工具栏里的分隔为 `vertical`，`:350-353` 期望竖排里的分隔为 `horizontal`）；当前 Reka 提供 `role="separator"`，模板显式补方向（`ToolbarSeparator.vue:26-34`），测试 `Toolbar.test.ts:88-90`、`:376-378` 锁了同样两种方向。
  - 交互/动效/图标/排版：参考与当前都没有可聚焦、事件、过渡、图标或文字；分隔线不在方向键/Home/End 的项集合里，均不适用。
- 非差距说明：
  - 独立 demo/test：当前没有 `ToolbarSeparator.demo.vue` / `.test.ts`，但父级 `Toolbar.demo.vue` 覆盖了横向、竖排、两档尺寸、描边、禁用组、整条禁用、链接和窄容器；`Toolbar.test.ts` 覆盖 role 与方向。参考同样没有独立故事/测试，分隔线嵌在 `Toolbar.stories.tsx` 和 `Toolbar.test.tsx` 中，因此不构成参考差距，只会触发 `scripts/audit.mjs:43-44` 的非阻断提示。
  - 参考在类型层省略 `style`（`Toolbar.tsx:394`），当前允许 `style` 透传；这是当前更宽，不是缺失。
  - 参考的 `decorative` 是 Base UI `Separator` 的能力，没有出现在 `ToolbarSeparatorProps` 的公开类型里；故事没有这条用法，不列为差距。
- 未覆盖：未启动开发服务、未做浏览器截图/像素测量；`toolbar.check.ts` 没有 separator 专项断言，强制色和发丝线只能静态推断。


</details>

<a id="audit-display-toolbartoggle"></a>

### display / ToolbarToggle

- 总体：**严重**
- 差距：1 严重 / 1 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/ToolbarToggle.md`

<details>
<summary>展开 ToolbarToggle 的完整审计</summary>

#### ToolbarToggle

##### 结论

- 参考对应：`packages/ui/src/components/toolbar/Toolbar.tsx` 的 `ToolbarToggle`（`:300-333`），同一组件族的 story `apps/docs/stories/Toolbar.stories.tsx` 的 `Toggles`（`:115-172`）和 browser-check `apps/docs/browser-checks/toolbar.check.ts`（`:121-219`、`:318-348`）。当前实现为 `src/components/display/ToolbarToggle.vue`，底层复用 `ToolbarButton.vue` 与 `ToolbarToggleGroup.vue`。
- 总体差距：严重
- 一句话：结构、尺寸、排版、图标、组切换、键盘与 ARIA 的主体已经对齐；但按下态在 hover / active 下被通用悬停规则覆盖，鼠标悬停或触摸点击后会像未按下，另外高对比模式的图标颜色没有跟随系统色。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 按下态在 hover / active 时丢失反转填充 | `Toolbar.tsx:146-148`：`hover:bg-ink/5 hover:text-ink active:bg-ink/10` 之后才是 `data-pressed:bg-surface-inverse data-pressed:text-ink-inverse`；`toolbar.check.ts:165-172` 明确断言悬停在按下项上时底色仍是 `--ef-surface-inverse` | `ToolbarButton.vue:214-221` 的 `.ef-toolbar-button:hover:not([data-disabled])` / `:active:not([data-disabled])` 编译后（含 scoped 属性）特异性为 0,4,0；`:223-228` 的 `.ef-toolbar-button[data-pressed]` 只有 0,3,0。悬停 / 按住时前者胜出，底色变为 ink 5% / 10%、文字变为 ink；`:230-233` 的图标色规则又单独保持 accent，形成浅底黄图标 | 按下的开关在鼠标悬停或触摸点击后看起来像未按下，状态反馈丢失；黄色图标落在浅灰底上对比度极低，几乎不可见。直接违反参考 browser-check 的断言 | 严重 |
| 2 | 高对比模式按下态图标不跟随系统色 | `Toolbar.tsx:164-172`：按下图标是 `group-data-pressed/item:text-accent-ink-inverse`，高对比覆盖为 `HighlightText`；禁用 + 按下覆盖为 `Canvas` | `ToolbarButton.vue:230-233` 的按下图标色在媒体查询外固定为 `--ef-accent-ink-inverse`；`:247-249` 禁用 + 按下固定为 `--ef-on-disabled`；`:255-273` 的 forced-colors 块只改按钮的 `color` / `background` / `outline`，没有覆盖 `.ef-toolbar-button__icon`。`:258` 的 `forced-color-adjust: none` 会继承到图标，浏览器不会替它换色 | Windows 高对比 / DevTools forced-colors 下，按下的图标仍是黄色（禁用 + 按下时是 #626262），落在系统 Highlight / GrayText 底色上不可读 | 中等 |
| 3 | 高对比模式多出一圈 1px 实线 | `Toolbar.tsx:154` 只写 `forced-colors:data-pressed:outline-[Highlight]`，即只声明 `outline-color`；参考没有给按下态常态画 outline，焦点环另由 `lib/focus-ring.ts:2-3` 提供 | `ToolbarButton.vue:255-262` 给所有按下项写 `outline: 1px solid Highlight`，未聚焦时也显示 | 高对比模式下按下项比参考多一圈 1px 高亮线；按钮间距只有 2px，密集工具栏里相邻项更拥挤 | 轻微 |
| 4 | 无障碍名称的必填约束缺失（Toggle 与 ToggleGroup） | `Toolbar.tsx:199-202` 用联合类型要求没有 children 时必须给 `aria-label`；`:338-343` 要求 `ToolbarToggleGroup` 的 `aria-label` 必填 | `ToolbarToggle.vue:24-35` 的 props 没有 `aria-label` 约束；`:16` 只在文件头注释里写“只有图标时必须有 aria-label”。`ToolbarToggleGroup.vue:46-65` 的 `ariaLabel` 同样可选，只从 attrs 兜底。类型与运行时都不报错 | 图标开关或开关组漏写名称时，屏幕阅读器只读出“开关按钮 / 组”，没有用途；现有 demo 都写了名称，所以样例不暴露 | 轻微 |
| 5 | 没有与参考 browser-check 对应的计算样式 / 尺寸断言 | `toolbar.check.ts:121-181` 逐项读取按下 / 未按下的 `background`、`color`、图标色并验证悬停；`:318-348` 验证 32/40 带子、28/36 按钮、图标 28/36 方形和点击区 | `Toolbar.test.ts:195-234` 只断言 `aria-pressed` / `data-pressed` 属性；`:236-297` 断言组切换；`:299-314` 只断言整条禁用后点击不改变状态。没有 computed style、hover、forced-colors、按钮 / 图标尺寸或点击区测试 | 默认外观仍对；但 #1 的按下态悬停回归、#2 的高对比图标问题不会被 CI 捕获，只能靠人工截图 | 轻微 |

###### 已对齐、不计差距的项

- 尺寸与点击区：参考 `Toolbar.tsx:126-129` 的 `sm h-7 min-w-7`、`md h-9 min-w-9`，点击区 `sm` 横 2px / 纵 6px、`md` 四周 2px；当前 `ToolbarButton.vue:155-190` 的 28/36px、`inset-block: -0.375rem` / `inset-inline: -0.125rem` 与 `inset: -0.125rem` 数值一致。带子 32/40px 由 `Toolbar.vue:129-139` 的 2px / 1px+1px 内边距得到。
- 排版：参考 `Toolbar.tsx:142-144` 的 14px、500、`leading-none`、`nowrap`、`select-none`、`text-ink-secondary`、6px gap；当前 `ToolbarButton.vue:127-147` 用 `--ef-text-sm`（14px，`_tokens.scss:286`）、500、`line-height: 1`、`white-space: nowrap`、`user-select: none`、`--ef-ink-secondary`、`gap: 0.375rem`，逐项对应。
- 图标：参考 `Toolbar.tsx:136-140,164-172` 图标只有 16/20px 两档，文字旁固定 16px，图标外有 flex 容器，按下变 `accent-ink-inverse`；当前 `ToolbarButton.vue:192-211` 的 16px / 20px、flex 容器和 `:empty` 收空壳，以及 `:230-233` 的按下色，逻辑一致。
- 颜色令牌：参考 `theme.css:32,39,51,69,70`（亮）与 `:115,121,131,144,145`（暗）的 `surface-inverse` / `ink-inverse` / `accent-ink-inverse` / `disabled` / `on-disabled` 数值，当前 `_tokens.scss:29,36,49,64,65` 与暗色段完全一致；未按下透明、悬停 ink 5%、active 10%、禁用 `ink-disabled` 也都对应。
- 动效：参考 `Toolbar.tsx:145` 的 `transition-colors` + `--duration-fast` + `--ease-standard`；当前 `ToolbarButton.vue:144-146` 对 `background-color` / `color` 用 200ms ease（`_tokens.scss:309,313`），时长和缓动相同。
- 切换：参考 `Toolbar.tsx:353-377` + `Toolbar.test.tsx:236-284` 的单选组换人、再点弹起、`multiple` 多选、受控值；当前 `ToolbarToggleGroup.vue:72-100` 与 `ToolbarToggle.vue:56-78` 行为一致，`Toolbar.test.ts:236-297` 已覆盖单选 / 多选 / 再点取消。
- ARIA 与键盘：参考 `toolbar.check.ts:57-99` 的整条一个 Tab 停靠点、方向键循环、Home / End，以及 `:283-316` 的禁用项仍可聚焦；当前 `Toolbar.test.ts:116-159` 与 `ToolbarButton.vue:104-120`（`aria-disabled`、不设原生 `disabled`）一致。`aria-pressed` / `data-pressed` 在 `ToolbarToggle.vue:85-87` 输出，`Toolbar.test.ts:195-212` 断言了两种状态。
- 禁用：参考 `Toolbar.test.tsx:124-140,286-298` 与 `toolbar.check.ts:283-316` 的透明底、灰字、按下 + 禁用用 `disabled` 底色、点击不触发；当前 `ToolbarButton.vue:236-249` 与 `Toolbar.test.ts:299-314` 对齐。
- 竖排与组语义：参考 `toolbar.check.ts:368-394`、`Toolbar.test.tsx:344-364` 的 `data-orientation`、组内上下键、分隔线横向；当前 `Toolbar.test.ts:369-390` 与 `ToolbarToggleGroup.vue:103-129` 对齐，`role="group"` + `aria-label` 由 Reka 根节点输出。
- 演示与测试载体：参考把 Toolbar 全家族放在一个 `Toolbar.stories.tsx` / `Toolbar.test.tsx`；当前同样由 `Toolbar.demo.vue`（`:122-154` 开关组、`:65-104` 两档、`:106-120` 描边、`:156-202` 禁用、`:204-226` 竖排）和 `Toolbar.test.ts` 覆盖，没有独立的 `ToolbarToggle.demo.vue` / `.test.ts`，与项目 `scripts/audit.mjs:41-45` 允许父级覆盖的约定一致。

##### 需浏览器确认

- 按下态悬停 / 按住的真实观感，以及触摸设备上 `:hover` 粘滞是否会让按下项长期显示成未按下（静态特异性已确定会覆盖，仍建议亮 / 暗各截一张）。（需浏览器截图确认）
- forced-colors 下按下图标的实际颜色和那圈 1px 额外 outline；建议用 Edge / Chrome 的 forced-colors 模拟或 Windows 高对比模式截图。（需浏览器截图确认）
- 禁用 `ToolbarToggleGroup` 的 roving focus：从 Base UI 源码看，组内禁用 Toggle 会被当作不可聚焦项；当前 `ToolbarButton.vue:104-120` 刻意保持可聚焦（`aria-disabled` + `tabindex`）。参考 browser-check 只测了禁用的 `ToolbarButton`，没有测禁用的 ToggleGroup，需实际操作确认差异是否成立。
- 图标只有 28/36px 方形时，不同 SVG 的 `viewBox` / 描边宽度是否让视觉尺寸看起来偏大或偏小；静态 CSS 尺寸一致，但真实图标需截图量取。（需浏览器截图确认）
- 亮 / 暗主题下按下态“黄记号 + 反色底”的对比度，特别是暗色 `--ef-accent-ink-inverse: #6b5d00` 落在 `--ef-surface-inverse: #fafafa` 上时的可读性。（需浏览器截图确认）
- 焦点环在工具栏首尾、换行处和相邻按钮上的裁切 / 覆盖情况；当前与参考都用 2px 外环 + `z-index: 1`，但真实容器 `overflow` 未静态验证。（需浏览器截图确认）

##### 复核

- 已检查的变体 / 状态：单独使用（非受控 / 受控 / `defaultPressed`）、组内单选、组内 `multiple`、受控组值、禁用单项、禁用组、整条禁用、文字 + 图标、纯图标、两档 `sm` / `md`、横排 / 竖排、悬停 / active / 按下 / 禁用 / 键盘焦点、forced-colors 规则、亮 / 暗令牌、ARIA (`aria-pressed` / `aria-disabled` / `role=group` / `aria-label`)、键盘 Space / Enter / 方向键 / Home / End / Tab。
- 无差距项：按下反转底色与文字色、图标黄记号、未按下次级墨色、6px 图标文字间距、8 / 10px 横向内边距、28 / 36px 高与最小宽、32 / 40px 点击区、200ms ease 过渡、2px focus ring、禁用仍可聚焦、单选可全部弹起、`multiple` 多选、组内 `value` 与 `defaultValue`、整条一个 Tab 停靠点、方向键循环与 Home / End。
- 未覆盖：真实浏览器像素截图与录屏、forced-colors 真机、触摸设备粘滞 hover、屏幕阅读器实际朗读、RTL、`prefers-reduced-motion`、原生自定义元素入口；当前项目没有把参考的 `toolbar.check.ts` 移植成 browser-check，计算样式与尺寸只能靠人工复核。


</details>

<a id="audit-display-toolbartogglegroup"></a>

### display / ToolbarToggleGroup

- 总体：**中等**
- 差距：0 严重 / 0 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/display/ToolbarToggleGroup.md`

<details>
<summary>展开 ToolbarToggleGroup 的完整审计</summary>

#### ToolbarToggleGroup

##### 结论

- 参考对应：`reference-endfield/packages/ui/src/components/toolbar/Toolbar.tsx:338-377` 的 `ToolbarToggleGroup`（Base UI `ToggleGroup` 包在 `Toolbar` 里）；故事 `apps/docs/stories/Toolbar.stories.tsx:44-51,116-151,238-241,257-265`；浏览器检查 `apps/docs/browser-checks/toolbar.check.ts:57-99,121-219,283-316,368-394`。
- 总体差距：中等。
- 一句话：组的基本结构、2px 间距与两档尺寸、图标/文字排版、`role="group"` + `aria-pressed`、单选/多选/再按弹起、roving focus 和 Home/End 都与参考一致；实际偏差集中在按下钮被 hover/active 覆盖、强制高对比下图标与外框未接管、禁用组内钮仍可聚焦，以及独立使用和 `aria-label` 约束。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 已按下的开关钮在悬停/按下时丢失反转填充 | `Toolbar.tsx:146-149`：同一组状态类里，普通 hover 是 `bg-ink/5`、active 是 `bg-ink/10`，另有 `data-pressed:bg-surface-inverse data-pressed:text-ink-inverse` 决定按下态；`toolbar.check.ts:165-172` 明确断言鼠标移到已按下的“路线”上，背景仍是 `--ef-surface-inverse`，并分别测亮/暗两套 | `ToolbarButton.vue:214-217` 的 `.ef-toolbar-button:hover:not([data-disabled])` 特异性为 `(0,3,0)`；`:219-221` 的 active 同为 `(0,3,0)`；`:224-228` 的 `[data-pressed]` 只有 `(0,2,0)`。后者即使写在后面也盖不过 hover/active，于是按下钮悬停时变成 5% 墨底 + `ink` 字，图标却仍由 `:230-233` 保持黄记号 | 用户把鼠标移到自己刚选中的“标准/紧凑/路线”上时，选中底和反白字消失，只剩一层浅灰底，图标与文字也不同步；参考的 browser-check 会直接失败。按下不松手时同样会闪成 10% 墨底 | 中 |
| 2 | 强制高对比模式下，组内已按下钮的图标没有改成 `HighlightText` / `Canvas` | `Toolbar.tsx:165-172` 的 `itemIcon` 明确写了 `forced-colors:group-data-pressed/item:text-[HighlightText]` 和 `forced-colors:group-data-disabled/item:group-data-pressed/item:text-[Canvas]`；`Toolbar.test.tsx:168-171` 锁住了这两个类 | `ToolbarButton.vue:230-233` 把按下图标设为 `--ef-accent-ink-inverse`，`:247-249` 把禁用按下图标设为 `--ef-on-disabled`；`:255-273` 的 `@media (forced-colors: active)` 只改按钮自身 `color`，没有 `__icon` 规则。按下按钮又带了 `forced-color-adjust: none`（`:257-258`），该属性会继承到图标 `span`，图标保留亮色 `#fffa00` / 暗色 `#6b5d00` | Windows 高对比模式下，文字已经是 `HighlightText` / `Canvas`，选中态的图标却还是主题黄或橄榄色；暗色主题的 `#6b5d00` 压在 `Highlight` 上对比度可能不足。组内任何按下开关钮都会受影响 | 中 |
| 3 | 强制高对比模式下，按下钮多出参考没有的 1px 外框，聚焦时焦点环从 2px 缩到 1px | `Toolbar.tsx:154-158` 只给按下态换 `Highlight` 底、`HighlightText` 字，并只写 `outline-[Highlight]`（只改颜色，不新增宽度/样式）；焦点环由 `lib/focus-ring.ts:1-3` 定义为 2px、offset 2px；`toolbar.check.ts:101-119` 要求键盘聚焦时 `outline-style: solid`、`outline-width: 2px`、`z-index: 1` | `ToolbarButton.vue:255-263` 在 forced-colors 下直接写 `outline: 1px solid Highlight`，未聚焦也画；这条与 `:147` 的 `@include focus-ring` 特异性相同且写在后面，聚焦的按下钮会被改成 1px。`:264-268` 再把禁用按下钮的 `outline-color` 改成 `GrayText` | 高对比模式下每个选中的开关钮周围都有 1px 方框，和同排未选中钮的边界不一致；用键盘聚焦选中钮时，焦点环比参考细一半，视觉上像“没有焦点” | 中 |
| 4 | 禁用组内的开关钮仍是 `aria-disabled` 且可聚焦，参考交给 Base UI 后是原生 `disabled`，会被工具栏的 roving focus 跳过 | `Toolbar.tsx:338-376` 把 `disabled`、`multiple`、`orientation` 全部传给 `BaseToggleGroup`；Base UI 1.9.0（`packages/ui/package.json` 的 `@base-ui/react: ^1.9.0`，`pnpm-lock.yaml:452`）的 Toggle 在组内禁用时是原生 `disabled`，工具栏的 Composite 会把它从方向键序列里剔除。`toolbar.check.ts:283-306` 另测了单独禁用钮“仍然走得到”，说明参考的按钮与组内开关钮行为不同 | `ToolbarToggleGroup.vue:78` 只算 `props.disabled || toolbar.disabled`，`:95-100` 只通过自定义 context 通知子件，`:104-110` 没有把 `disabled` 传给 `RekaToolbarToggleGroup`；`ToolbarToggle.vue:63-68` 把 `isDisabled` 交给 `ToolbarButton`，后者只用 `aria-disabled` / `data-disabled`，不设原生 `disabled`（`ToolbarButton.vue:109-121`），点击由 `:72-77` 的 guard 拦截 | 整组禁用或整条工具栏禁用时，键盘用户仍能 Tab/方向键落到组内每个开关钮；参考只保留“可聚焦但标记不可用”的普通按钮，组内开关钮则被跳过。读屏的可用状态都在，但焦点路径长度和参考不同；对“禁用组里还有几个开关”的键盘用户可感知 | 中 |
| 5 | `ToolbarToggleGroup` 不能脱离 `Toolbar` 独立渲染，参考可以 | `Toolbar.tsx:354-377` 的 `BaseToggleGroup` 在没有 Toolbar 上下文时会走 Base UI 的 `CompositeRoot` 分支，仍保有 roving focus、Home/End 和组语义，组件本身不要求父级 `Toolbar` | `ToolbarToggleGroup.vue:104` 直接渲染 `RekaToolbarToggleGroup`；该组件 `node_modules/reka-ui/src/Toolbar/ToolbarToggleGroup.vue:20` 调用 `injectToolbarRootContext()`，Reka 的 `createRekaContext` 无 fallback 时会抛错。`Toolbar.vue:24-29` 又声明子件可以脱离 Toolbar，使用方按这个约定单独放组时会直接运行时报错 | 只在 Toolbar 内使用不受影响；一旦在侧栏、独立面板或测试里单独挂 `ToolbarToggleGroup`，当前会抛出缺少 ToolbarRoot 上下文的错误，参考正常渲染。属于使用边界的真实差异 | 轻微 |
| 6 | 组名的编译期约束缺失 | `Toolbar.tsx:338-344` 把 `"aria-label"` 定义为必填 `string`；`Toolbar.test.tsx:44-49` 用 `getByRole("group", { name: "行高" })` 验收 | `ToolbarToggleGroup.vue:46-50` 的 `ariaLabel?: string` 是可选；`:62-65` 允许从 `attrs["aria-label"]` 回退 | 使用方漏写名称时，当前会渲染一个没有可访问名称的 `role="group"`，读屏只能读出“组”；参考在 TypeScript 层就阻止这种用法 | 轻微 |
| 7 | 组根的状态属性/上下文不完整：外层 `ToolbarGroup` 禁用时组根不会得到 `data-disabled`，也没有 `multiple` 状态钩子 | `Toolbar.tsx:366-373` 把 `multiple`、`disabled` 传给 Base UI；Base UI 的 ToggleGroup 会把 `toolbarGroupContext.disabled` 并入组状态，因此组根会带出相应的 `data-disabled` / `multiple` 状态（DOM 状态完整） | `ToolbarToggleGroup.vue:78` 没有注入 `TOOLBAR_GROUP_DISABLED`，只看自己的 `props.disabled` 和 `toolbar.disabled`；`:95-110` 也没有把 `multiple` / `disabled` 绑定到 Reka 根。外层 `ToolbarGroup disabled` 时，子钮仍会因 `ToolbarButton.vue:49-59` 变灰，但组根缺少 `data-disabled`，且根上不会出现 `data-multiple` | 默认视觉不受影响；使用方按参考写 `[data-disabled]`、`[data-multiple]` 自定义样式/测试时会漏掉当前组根。组内子钮的禁用外观仍由 ToolbarButton 兜住，所以这是状态钩子和上下文层面的偏差 | 轻微 |
| 8 | 测试/故事覆盖未覆盖关键回归点 | `toolbar.check.ts:121-219` 覆盖按下态悬停、单选/多选、空格/回车和 Home/End；`:283-316` 覆盖禁用；`:368-394` 覆盖竖排开关组 | 当前 `Toolbar.test.ts:116-159,236-297,369-390` 覆盖 roving、单选/多选和竖排，但没有按下态 hover/active、禁用组键盘、强制高对比、独立渲染的断言；`Toolbar.demo.vue` 也没有对应浏览器检查 | 运行时不一定出错，但上述 #1-#5 的回归不会被现有测试拦住；演示页“标准/紧凑”都用了 `Menu` 图标（`Toolbar.demo.vue:42-48`），参考用 `RowsIcon` / `DenseRowsIcon`（`Toolbar.stories.tsx:45-50`），只影响演示观感 | 信息 |

##### 逐项核对（已对齐）

| 维度 | 参考证据 | 当前证据 | 结果 |
|------|----------|----------|------|
| 组容器布局与间距 | `Toolbar.tsx:335-336`：`flex gap-0.5`，横向 `flex-wrap items-center`，纵向 `flex-col` | `ToolbarToggleGroup.vue:117-129`：`display:flex; gap:0.125rem`，横向 `flex-wrap:wrap; align-items:center`，纵向 `flex-direction:column` | 一致（0.125rem = 2px） |
| 方向继承 | `Toolbar.tsx:363-374` 从 Toolbar context 取 `orientation` 交给 Base ToggleGroup；`Toolbar.test.tsx:344-357` 验收 `data-orientation="vertical"` | `ToolbarToggleGroup.vue:107-110` 用 `toolbar.orientation` 生成方向类；Reka 根同时写入 `data-orientation`，`Toolbar.test.ts:369-390` 验收 | 一致 |
| 组语义与名称 | `Toolbar.tsx:338-375`：`role="group"` + `aria-label`，内含按钮 | `ToolbarToggleGroup.vue:104-114` 由 Reka `ToggleGroupRoot` 输出 `role="group"`，`aria-label` 由 `:105` 绑定；`Toolbar.test.ts:84-86` 验收 | 结构一致（名称必填约束见差距 #6） |
| 钮尺寸 | `Toolbar.tsx:126-129`：sm `h-7 min-w-7`、md `h-9 min-w-9`；`toolbar.check.ts:318-348` 要求钮 28/36px | `ToolbarButton.vue:155-164`：1.75rem / 2.25rem，等值 | 一致 |
| 文字钮内边距 | `Toolbar.tsx:131-134`：sm `px-2`、md `px-2.5` | `ToolbarButton.vue:167-173`：0.5rem / 0.625rem | 一致 |
| 图标与文字间距、排版 | `Toolbar.tsx:142-145,179`：`gap-1.5`、`text-sm`、`leading-none`、`font-medium`；有字时 svg 16px | `ToolbarButton.vue:133,136-140,192-201`：gap 6px、0.875rem、`line-height:1`、500、有字时 16px | 一致 |
| 只有图标时 | `Toolbar.tsx:136-140,179`：sm 16px、md 20px；方钮无水平内边距 | `ToolbarButton.vue:192-201` 与 `ToolbarToggle.vue:82-95` 的 `icon-only` 分支：sm 16px、md 20px，无水平内边距 | 一致 |
| 常态/悬停/active 颜色 | `Toolbar.tsx:146,150-151`：透明底、`ink-secondary`；hover 5% `ink`、active 10%；禁用 `ink-disabled` | `ToolbarButton.vue:142-147,214-221,236-240`：同一组令牌与比例 | 一致（按下态的 hover/active 见差距 #1） |
| 按下态正常视觉 | `Toolbar.tsx:147-149,165-172`：`surface-inverse` 底、`ink-inverse` 字、`accent-ink-inverse` 图标；禁用按下为 `disabled` 底、`on-disabled` 字/图标 | `ToolbarButton.vue:224-233,242-249`：同一组令牌 | 一致（强制高对比见 #2/#3） |
| 过渡时长与缓动 | `Toolbar.tsx:145`：`duration-(--duration-fast) ease-standard`；`styles/theme.css:361,366`：`ease`、200ms | `ToolbarButton.vue:144-147`：`var(--ef-duration-fast)` / `var(--ef-ease-standard)`；`_tokens.scss:309,313`：`ease`、200ms | 一致 |
| 焦点环 | `focus-ring.ts:1-3`：2px、offset 2px、仅 `focus-visible`；`toolbar.check.ts:101-119`：2px solid + `z-index:1` | `_mixins.scss:10-16` 同一画法；`ToolbarButton.vue:147-152` 聚焦时 `z-index:1` | 一致（强制高对比按下态除外，见 #3） |
| 整条一个 Tab 停靠点、方向键往返 | `Toolbar.tsx:82-98` 自补 Home/End；`toolbar.check.ts:57-99` 验收 Tab 一次、←/→ 绕回、Home/End、Shift+Tab 回上次 | `Toolbar.vue:93-108` 由 Reka `ToolbarRoot` 实现 roving；`Toolbar.test.ts:116-159` 验收一个 tab stop、方向键与 Home/End | 一致 |
| 单选组换人、再按弹起 | `Toolbar.tsx:338-376` 交给 Base ToggleGroup；`toolbar.check.ts:183-199` 验收“紧凑”按下后“标准”弹起、再按一次为空 | `ToolbarToggleGroup.vue:80-93` 的 `toggle()`；`Toolbar.test.ts:236-271` 验收 | 一致 |
| `multiple` 多选 | `toolbar.check.ts:201-219`、`Toolbar.test.tsx:255-269` 验收多个同时按下 | `ToolbarToggleGroup.vue:83-89` 与 `Toolbar.test.ts:273-297` 验收 | 一致 |
| 键盘激活 | 参考 `toolbar.check.ts:201-219` 用空格/回车切换 | `ToolbarToggle.vue:82-95` 渲染原生按钮，`@click="toggle"`；浏览器原生 Space/Enter 触发 click | 静态一致（当前测试未覆盖） |
| 竖排与窄容器 | `Toolbar.stories.tsx:249-301`；`toolbar.check.ts:368-394` 验收一列、上下键、End；组横向 `flex-wrap` | `Toolbar.demo.vue:204-271`；`Toolbar.test.ts:369-390`；`ToolbarToggleGroup.vue:122-129` | 一致 |
| 高对比普通态 | `Toolbar.tsx:154-158` 按下底/字、`:158` 禁用字色；组钮复用按钮外观 | `ToolbarButton.vue:255-273` 按下/禁用普通颜色规则 | 底色/文字一致；图标和外框见 #2/#3 |

##### 需浏览器确认

- 差距 #1 的实际观感：需要亮/暗两套截图，把鼠标停在已按下的“标准/路线”上，确认背景确实从 `--ef-surface-inverse` 掉到 5% 墨底、文字从 `ink-inverse` 变为 `ink`；静态特异性已足以判定，但这是最容易被截图验收的一条。
- 差距 #2/#3 的高对比实机结果：用 Edge/Chrome 的 `forced-colors: active` 模拟，确认选中图标的最终计算色、1px 外框是否可见、键盘聚焦选中钮时焦点环实际是 2px 还是 1px。
- 差距 #4 的键盘路径：实机 Tab/方向键进入禁用组，确认当前是否真的停在每个 `aria-disabled` 开关钮上；参考的 Base UI 原生禁用项应当被跳过。读屏的“不可用”播报也需实机确认。
- Reka `ToolbarRoot` 会在根上放 `tabindex="0"`，再在 `focus` 时把焦点转给当前项；需要确认 Tab 进入/离开和 Shift+Tab 回到上次停靠点时，不会出现额外的空焦点站（现有单测只验了按钮的 tabIndex，没有验工具栏根）。
- 竖排组和窄容器换行后的实际间距、焦点环是否被容器裁切；`sm` 档 28px 钮的 40px 外扩热区是否与参考一致。
- 独立使用 `ToolbarToggleGroup` 的运行时错误和参考的独立渲染效果；本次只做了静态源码判断，未启动服务或运行浏览器。
- 原生自定义元素入口（`<ef-toolbar-toggle-group>`）的插槽/属性转发、`aria-label` 和组状态；本次未验证构建产物。

##### 复核

- 已检查的变体/状态：默认单组（文字+图标）、`multiple` 图标组、`outline` 组、`sm`/`md`、竖排组、窄容器换行、组禁用、整条工具栏禁用、受控/非受控、单选/多选/再按弹起、键盘 roving/Home/End、hover/active/focus-visible/forced-colors 的 CSS、当前测试与参考 Story/browser-check。
- 已核对文件：`reference-endfield/packages/ui/src/components/toolbar/Toolbar.tsx`、`Toolbar.test.tsx`、`apps/docs/stories/Toolbar.stories.tsx`、`apps/docs/browser-checks/toolbar.check.ts`、`apps/docs/design/components/button.md:172-229`；当前 `ToolbarToggleGroup.vue`、`ToolbarToggle.vue`、`ToolbarButton.vue`、`Toolbar.vue`、`Toolbar.test.ts`、`Toolbar.demo.vue`、`_tokens.scss`、`_mixins.scss`。
- 未覆盖：未启动开发服务器或浏览器，所有视觉结论均为静态 CSS/DOM 对照；未运行参考的 Playwright 检查，未验证真实屏幕阅读器、RTL、触摸设备、Web Components 构建产物、暗色主题像素。
- 备注：参考用 `value` / `defaultValue` / `onValueChange`，当前用 `v-model` / `defaultValue` / `update:modelValue`，语义等价，不计为视觉差距；当前演示页两个密度开关都用 `Menu` 图标，参考用 `RowsIcon` / `DenseRowsIcon`，属演示层文案/图标差异。
- 共享件边界：组内开关钮复用 `ToolbarButton`，其菜单触发钮、链接、`data-disabled` 值、动态隐藏文字后的方钮判定等共享差距由 `ToolbarButton` 的独立报告记录；本报告只额外列出会直接改变组状态观感的按下态 hover 与强制高对比问题。


</details>

<a id="audit-navigation-backtotop"></a>

### navigation / BackToTop

- 总体：**中等**
- 差距：1 严重 / 0 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/navigation/BackToTop.md`

<details>
<summary>展开 BackToTop 的完整审计</summary>

#### BackToTop

##### 结论

- 参考对应：`packages/ui/src/components/back-to-top/BackToTop.tsx`（L1–124，尺寸映射 L31–34，滚动/点击/焦点 L64–98，渲染 L100–123）；滚动 hooks `packages/ui/src/hooks/useScrollPosition.ts`（L24–54）；故事 `apps/docs/stories/BackToTop.stories.tsx`（L49–115）；浏览器检查 `apps/docs/browser-checks/backtotop.check.ts`（L24–272）。
- 总体差距：中等（组件运行时基本一致；演示/文档的“容器内定位”有一处严重问题）。
- 一句话：图标、尺寸、颜色、阴影、动效、焦点归还和 ARIA 与参考几乎逐项一致；主要缺口是容器内示例照搬了参考站的 Tailwind 工具类、而当前库没有这些类，按钮实际固定到视口；另有 `threshold`/尺寸变化不重算、`sticky` 演示缺失和浏览器校验缺口。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | “在滚动容器里”的示例与用法注释照搬 Tailwind 定位类，但当前库没有 `.absolute/.right-3/.bottom-3`，容器内按钮实际仍是 `fixed` | 参考故事 `BackToTop.stories.tsx` L53–63：外框 `relative w-80 border border-line`，按钮 `className="absolute right-3 bottom-3"`；文档 `navigation.md` L547 也要求 `className` 改成 `absolute right-3 bottom-3`；`backtotop.check.ts` L215–249 断言容器内 computed `position:absolute`、距外框右/下 13px（含 1px 边线） | `BackToTop.demo.vue` L38–43、L57–63 写了同样的 `class="absolute right-3 bottom-3"`，L45 还写“class 把位置改成 absolute”；组件自身 `BackToTop.vue` L137–142 用 `:where(.ef-back-to-top){ position:fixed; right/bottom:calc(1rem + env(safe-area-inset-*)) }`；`src/styles/utilities.scss` L12–207 只有母题类，无布局工具类；`package.json` L79–97 没有 Tailwind；`BackToTop.vue` L26 的用法示例也照搬这组类 | 演示站两个容器按钮会出现在视口右下角，而不是 `.frame-wrap` 内部；滚动多个容器或整页后，几个按钮钉在同一坐标互相覆盖，容器内那个可能点不到；使用方照注释复制也不生效。按参考 browser-check 的 13/13 口径会失败 | 严重（演示/文档） |
| 2 | `threshold` 运行时变化不会立即重算可见状态 | `BackToTop.tsx` L74–78 的 `useCallback` 依赖 `threshold`；`useScrollPosition.ts` L24–54 的 effect 依赖 `read`，阈值一变就重新 `measure()` | `BackToTop.vue` L47–53 只在 scroll 事件里 `measure()`；L61–70 只 `watch(() => props.target, bind)`，没有 watch `threshold` | 例如把 `threshold` 从 400 改成 100、当前只滚了 150px：参考会立刻显示按钮，当前要等下一次滚动才更新；反向调高阈值时按钮也会多留一会儿 | 轻微 |
| 3 | 缺少 `resize` 与 `ResizeObserver` 的重新测量 | `useScrollPosition.ts` L40–47：监听 `window.resize`，并在支持时用 `ResizeObserver` 观察目标容器（整页时是 `document.body`） | `BackToTop.vue` L61–66 只绑定 scroll；L68–70 只在 mounted 和 `target` 变化时 bind；没有 resize/RO | 视口或容器尺寸、内容高度变化时，浏览器可能钳制 `scrollTop` 而不派发 scroll；此时按钮的显示状态可能停在旧值，直到用户再滚一下。参考在尺寸变化后会主动重算 | 轻微（条件触发） |
| 4 | 演示缺少 `sticky` 变体 | 参考故事 `BackToTop.stories.tsx` L98–115 的 `Sticky`：`className="sticky bottom-4 self-end"`，用于祖先有 `transform`/`filter`/容器查询、`fixed` 不再相对视口的场景；文档 `navigation.md` L546–548 明确给出这条用法 | 当前 `BackToTop.demo.vue` L24–74 只有“容器里 / 小一档 / 整页”三种；`BackToTop.vue` L26–30 的注释只提 absolute；组件本身允许用 class 改成 sticky（`:where` 让位），但没有演示或说明 | 使用方看不到参考故事明确覆盖的第三种官方摆法；遇到 transform 祖先时不知道要改用 sticky。当前 demo 若照写 `sticky`，也会遇到和 #1 一样的“库内没有该工具类”问题 | 轻微（演示/文档） |
| 5 | 导出的 `BackToTopProps` 不含原生 `<button>` 属性 | `BackToTop.tsx` L17–29：`Omit<ComponentProps<"button">, "children" \| "aria-label">`，因此 `disabled`、`form`、`name`、`value`、`tabIndex` 等都在类型里 | `BackToTop.vue` L7–17 只声明 `ariaLabel/target/threshold/size/type` 六个 prop；运行时未声明属性仍可通过 Vue fallthrough 落到根按钮，但导出的 Props 类型看不到 | Vue 模板里通常还能写，但 TypeScript 使用方导入 `BackToTopProps` 时无法类型安全地传 `disabled`、`form` 等原生按钮属性，和参考的 API 面不一致 | 轻微（API） |
| 6 | 没有等价的浏览器视觉/交互校验 | `backtotop.check.ts` L24–53 验证隐藏/出现/不可聚焦，L55–70 验证 48×48 与 16px 边距，L72–137 验证点击回顶、焦点归还、焦点环和下一次 Tab，L140–172 验证减少动态效果时的滚动方式，L174–213 验证亮/暗 hover 信号黄，L215–272 验证容器内 absolute 与 13px 偏移 | `BackToTop.test.ts` L31–131 只断言 `data-visible`、`scrollTo` 参数、目标容器滚动和临时 `tabindex`；没有 computed `visibility/opacity`、尺寸、位置、图标、焦点环、hover 颜色或容器定位断言 | 本次演示里容器按钮实际是 fixed 这种问题，现有单测不会发现；视觉回归只能靠人工看 | 轻微（验证） |

##### 需浏览器确认

- 整页态：48×48、距视口右/下各 16px、`z-index: 100`、安全区偏移。静态值与参考一致（`BackToTop.vue` L137–142、L180–198；参考 `BackToTop.tsx` L109、L31–34），但当前没有 browser-check，需截图/量测确认。
- 颜色与焦点：亮/暗主题下默认 `surface-inverse/ink-inverse`、hover `action/on-action`、active `action-pressed`、`focus-visible` 2px 环 + 2px offset。令牌映射一致（当前 `_tokens.scss` L25–45、L106–126；参考 `theme.css` L622–652），仍需在两种主题下各截一张 hover/active/focus 图。
- 图标：`M4 12h15M13 5l7 7-7 7`、24 格、2px 线、平头/尖角、`-90deg`、sm 20px / md 24px 显示。路径与尺寸静态一致（`ArrowRight.ts` L4–5；`BackToTop.vue` L190–203；参考 `ArrowRight.tsx` L3–6、`BackToTop.tsx` L31–34、L121），需确认实际渲染的箭头朝上且视觉居中。
- 容器态：修掉 #1 后，按钮应相对 `.frame-wrap` 右/下 13px（1px 边线 + 12px），且不随页面滚动移动；当前静态判定为 fixed，需修后截图并量 `getBoundingClientRect()`。
- 直角：参考设计规范写“直角方块”（`docs/design/components/navigation.md` L531），参考 Tailwind preflight 显式 `border-radius: 0`；当前 `BackToTop.vue` 没有写 `border-radius`。Chromium 探针计算值为 `0px`，但 Safari/Firefox 的 UA 按钮圆角未验证，需跨浏览器截图。
- 高对比模式：当前 L205–209 额外加 `1px solid ButtonText` 边框，参考没有这条规则；需确认这是项目有意增强，还是应该去掉以保持逐像素一致。
- 动态阈值/尺寸变化：静态差异已确认（#2、#3），实际触发场景（改 threshold、旋转屏幕、内容晚到）需浏览器复现，确认按钮是否迟一拍。
- `sticky`：当前没有演示；补演示后需确认祖先带 `transform`/`filter` 时按钮贴住视口下沿，并在栏末停住。

##### 复核

- 已检查的变体/状态：整页默认、滚动容器、`size="sm"`、`threshold=120/400`、隐藏/出现、hover/active、亮/暗令牌、`prefers-reduced-motion`、点击回顶、焦点交给 `body`/容器、键盘 Tab/Enter、`aria-label`、图标旋转与尺寸、`fixed` 位置、`z-index`、安全区、forced-colors。
- 静态一致的项：按钮元素/`type="button"`、默认 `aria-label="回到顶部"`、隐藏时 `visibility:hidden;opacity:0`、显示时 `visible/opacity:1`、四属性 200ms ease 过渡、48/40 尺寸、24/20 图标、`-90deg`、`surface-inverse`/`ink-inverse`/`action`/`action-pressed` 映射、`shadow-md`、`--z-float:100`、焦点环 2px/2px、点击后 `scrollTo({top:0,behavior:smooth|instant})`、临时 `tabindex`/`outline` 清理。
- 未覆盖：未启动演示站、未跑 Storybook、未截组件截图（只对按钮基础样式做了 Chromium 静态探针确认 `border-radius:0`）；未跑当前单测；未覆盖 RTL、Safari/Firefox、真实 `ResizeObserver`、动态 `threshold`、`sticky` 场景。
- 其他差异（不计入主表）：当前 demo 的滚动框宽 22rem（`BackToTop.demo.vue` L88），参考故事 `w-80` 即 20rem（`BackToTop.stories.tsx` L53）；当前 demo 给滚动框加了 `tabindex="0"`（L29、L51），参考故事没有，因此 demo 走的是“容器本来就能聚焦”的分支，未展示临时 `tabindex` 清理；当前 forced-colors 多 1px 边框；参考用 `cn`/tailwind-merge 允许 `className` 覆盖更多工具类，当前只有 position 通过 `:where` 让位，背景/尺寸等单类覆盖需要更高特异性。这些都不影响默认页面态的核心视觉。


</details>

<a id="audit-navigation-breadcrumb"></a>

### navigation / Breadcrumb

- 总体：**中等**
- 差距：0 严重 / 1 中等 / 2 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/navigation/Breadcrumb.md`

<details>
<summary>展开 Breadcrumb 的完整审计</summary>

#### Breadcrumb

##### 结论
- 参考对应：`packages/ui/src/components/breadcrumb/Breadcrumb.tsx`（`Breadcrumb` 与 `BreadcrumbItem` 同文件）、`apps/docs/stories/Breadcrumb.stories.tsx`（Basic / Collapsed / Narrow）；没有 breadcrumb 专属 `browser-checks/*.check.ts`。
- 总体差距：中等
- 一句话：双斜杠、14px 字号、8px 间距、折叠阈值、展开后焦点、当前项和 ARIA 基本逐项对齐；主要差在参考的 `render` 自定义链接组件能力，当前 `as` 只把 `href` 传给内部元素，路由库拿不到 `to` 等自身 props；另有 14px 文本行高 1.4 与 1.5 的排版差和窄容器演示缺口。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 自定义链接组件拿不到自己的 props，`as` 只透传 `href` | `Breadcrumb.tsx:112` 暴露 `render?: LinkRender`；`:134-147` 用 `<LinkElement render={render} href={href}>` 渲染；`LinkElement.tsx:18-24` 把算好的类名、状态属性和事件合并到调用方元素；`Breadcrumb.test.tsx:70-82` 用 `<RouterLink to="/archive" />` 断言最终链接 `href=/app/archive` 且 `text-ink-secondary` 类仍在 | `BreadcrumbItem.vue:9` 只有 `as?: string \| Component`，`:39-43` 用它决定标签，`:54-59` 模板只给动态组件传 `:href`、`:class`、`:aria-current`；组件未设置 `inheritAttrs: false`，也没有 `useAttrs`/`v-bind` 到内部链接，`to`、`replace` 等属性会落在根 `<li>` 上。`:20-21` 的用法注释却直接写了 `:as="RouterLink" href="/archive"` | 按文档把 `RouterLink` 传给 `as` 时，RouterLink 收不到 `to`，要么不跳转/告警，要么退化成字面量 `href` 导致整页刷新；无法使用路由对象、`replace` 或自定义链接组件的其它 props | 中等 |
| 2 | 14px 文本行高从参考的 1.4 变成 1.5 | `Breadcrumb.tsx:94` 导航使用 `text-sm`；`theme.css:319-320` 定义 `--text-sm: 0.875rem`、`--text-sm--line-height: 1.4`，Tailwind 的 `text-sm` 同时输出这两项 | `Breadcrumb.vue:162` 只设了 `font-size: var(--ef-text-sm)`；`_tokens.scss:286` 也只有字号，没有行高令牌；`_reset.scss:15-17` 给 `html` 设 `line-height: 1.5`，导航没有覆盖，整条面包屑按 14 × 1.5 = 21px 行盒渲染，参考为 14 × 1.4 = 19.6px | 单行时容器比参考高约 1.4px；窄容器换行后每多一行再累计约 1.4px，放进 PageHeader、工具栏或与相邻 14px 文本并排时，基线和块高会轻微偏下/偏高 | 轻微 |
| 3 | 参考的窄容器换行故事在当前演示中没有对应样例 | `Breadcrumb.stories.tsx:38-50` 的 `Narrow` 用 `w-56 border border-dashed border-line-strong p-3` 包住四项面包屑，专门展示换行 | `Breadcrumb.demo.vue:10-52` 只有基本路径、纯文字项、折叠、暗色底四组；没有固定 224px 宽的窄容器样例，尽管组件 CSS 已在 `Breadcrumb.vue:170-177` 实现 `flex-wrap` 与 4px 行间距 | 组件本身能换行，但演示站看不到参考中的窄容器效果；维护者回归换行、分隔符断行位置时没有现成对照，使用者也不容易发现该能力 | 轻微 |

##### 需浏览器确认
- 折叠省略号的纵向对齐：参考省略号 `<li>` 用 `items-center`（`Breadcrumb.tsx:67`），当前复用 `.ef-breadcrumb__item` 的 `align-items: baseline`（`Breadcrumb.vue:180-185`）。两侧行盒等高时预计没有可见差异，但斜杠与 `…` 在不同字体回退下可能差 1px，需截图或量 `getBoundingClientRect().top`。
- 行高差的实际观感：计算值是 21px 对 19.6px，但需要实测 HarmonyOS Sans 与回退字体下导航、`//`、分隔符和第一项文字的实际块高及基线；重点看放在 `PageHeader` 的 `#breadcrumb` 槽里时是否与页头其它行距不齐。
- 窄容器换行位置：参考的 `w-56` 是含两侧 `p-3` 的 224px 盒子；当前 CSS 允许换行，但长路径下分隔符是否孤立在行首、`//` 是否留在第一行、最后一项是否被挤到单独一行，需要浏览器截图确认。
- 当前多出的强制色彩规则：`Breadcrumb.vue:203-211` 给根斜杠/分隔符改 `CanvasText`，并给展开钮补 `1px solid ButtonText` 边框；参考没有这层显式规则。需在 `forced-colors: active` 下确认不会出现参考没有的边框或对比度变化。
- 暗色与反色主题：两边的 `--ef-ink-*`、`--ef-focus` 令牌值一致（亮色 `#191919/#626262/#8a8a8a`，暗色 `#fafafa/#b3b3b3/#8a8a8a`），但实际叠在暗色底上的 hover/focus 观感仍需截图确认。

##### 复核
- 已检查的变体/状态：参考 Basic、Collapsed、Narrow 三组故事；当前演示的基本路径、纯文字项、折叠、暗色底；`maxItems` 未超/等于/小于项数、`maxItems < 2`、默认与自定义 `expandLabel`、默认与自定义 `aria-label`、空白文本/注释/`v-for` Fragment 的拍平、展开后焦点、当前项与带 `href` 的当前项、纯文字项、hover/focus、亮/暗/反色令牌、forced-colors 规则、窄容器换行 CSS、`as` 路由组件路径。
- 对齐确认：结构同为 `nav[aria-label=面包屑] > span[aria-hidden]// + ol > li`；字号 14px、导航 8px 间距、列表 8px 列间距/4px 行间距、项内 8px 间距一致；根斜杠和分隔符为 tertiary、链接为 secondary、当前项为 ink + 700；链接下划线偏移 4px；展开钮左右 4px 内边距；颜色过渡 200ms ease；焦点环 2px、偏移 2px；折叠规则为首项 + `…` + 最后 `maxItems-1` 项；展开后移除按钮并把焦点交给 `li:nth-child(2)` 内第一个链接/按钮；分隔符与根斜杠均为 `aria-hidden`，当前项为 `aria-current="page"`。两侧都没有展开/收起的布局动画，也没有图标资源，斜杠是纯文本。
- 当前行为与参考一致、不算差距的点：展开钮的 `aria-expanded` 在参考与当前都固定为 `false`，随后按钮被移除；两侧都只在 `maxItems >= 2` 且项数超出时折叠；两侧都保留首项和末段，不改变顺序。
- 未覆盖：真实浏览器截图与像素测量、真实读屏、vue-router 运行时、原生 Web Components 下的 `as` 用法；当前 `Breadcrumb.test.ts` 覆盖了导航地标、链接/当前项、分隔符 aria、折叠、展开焦点和 `expandLabel`，但没有覆盖 `as`/RouterLink 和窄容器换行；参考没有 breadcrumb 的 browser-check。


</details>

<a id="audit-navigation-breadcrumbitem"></a>

### navigation / BreadcrumbItem

- 总体：**中等**
- 差距：0 严重 / 1 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/navigation/BreadcrumbItem.md`

<details>
<summary>展开 BreadcrumbItem 的完整审计</summary>

#### BreadcrumbItem

##### 结论
- 参考对应：`reference-endfield/packages/ui/src/components/breadcrumb/Breadcrumb.tsx` 中导出的 `BreadcrumbItem`（L109–161）；故事 `apps/docs/stories/Breadcrumb.stories.tsx`；行为测试 `Breadcrumb.test.tsx`。参考没有独立的 BreadcrumbItem 文件，也没有 `browser-checks/breadcrumb.check.ts`。
- 总体差距：中等（仅路由链接形态）；视觉与语义基本逐项对齐，父级行高有 1.5 vs 1.4 的轻微排版差。
- 一句话：斜杠分隔、当前项、hover/focus、尺寸和颜色都已对齐；真正的缺口是 `as` 只把 `href` 传给自定义链接组件，RouterLink 的 `to` 无法传入，文档里的路由用法会退化。

##### 对齐核对（无差距）
| 核对项 | 参考证据 | 当前证据 | 结果 |
|---|---|---|---|
| 结构与 ARIA | `Breadcrumb.tsx` L99–103 `<ol>`，L23–31 分隔符 `aria-hidden`，L128–133 当前项 `<span aria-current="page">`，L155–159 `<li>` | `BreadcrumbItem.vue` L52–62 同为 `li > separator + content`，L53 `aria-hidden="true"`，L58 `aria-current="page"` | 一致 |
| 首项隐藏斜杠 | L27 `[li:first-child>&]:hidden` | L76–78 `.ef-breadcrumb__item:first-child > .ef-breadcrumb__separator { display:none }` | 一致 |
| 尺寸与间距 | L101 `gap-x-2 gap-y-1`，L155 `flex min-w-0 items-baseline gap-2` | `Breadcrumb.vue` L170–177 `column-gap:.5rem; row-gap:.25rem`，`BreadcrumbItem.vue` L68–73 `gap:.5rem; min-width:0; align-items:baseline` | 一致（0.5rem / 0.25rem） |
| 颜色与字重 | L26 `text-ink-tertiary`，L130 `font-bold text-ink`，L140 `text-ink-secondary`，L149 `text-ink-secondary` | L80–103 `--ef-ink-tertiary` / `--ef-ink` / `700` / `--ef-ink-secondary`；令牌值见 `_tokens.scss` L32–34 | 一致（参考 `theme.css` L624–626 与当前令牌同值） |
| 下划线、动效、焦点 | L140–142 `underline-offset-4 hover:text-ink hover:underline transition-colors duration-(--duration-fast) ease-standard` + `focusRing`；`focus-ring.ts` L2–3 `2px/2px focus-visible outline-focus`；`theme.css` L361/366 `ease/200ms` | L84–94 `text-underline-offset:.25rem`、hover 下划线、`color 200ms ease`，L88 `focus-ring` mixin 为 `2px solid var(--ef-focus); offset 2px; focus-visible` | 一致（4px ≈ 0.25rem，200ms） |
| 图标 | 参考无图标 | 当前无图标 | 一致 |

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 自定义链接组件拿不到自己的 props/事件（最典型是 RouterLink 的 `to`） | `Breadcrumb.tsx` L112–113 用 `render` 接收链接元素；L134–147 把生成的类名与 `LinkElement` 合并；测试 L70–82 `render={<RouterLink to="/archive" />}` 后断言 `href="/app/archive"` 且保留 `text-ink-secondary`；`LinkElement.tsx` L18–24 说明类名、事件会与 render 元素合并 | `BreadcrumbItem.vue` L9 只声明 `as?: string \| Component`；L51–62 根节点是 `<li>`，内层 `<component>` L54–59 仅绑定 `class`、`href`、`aria-current`，没有 `v-bind="$attrs"`，因此 `to`、`prefetch` 等会按 Vue 默认透传落到 `<li>` 而不是 RouterLink；L21 文档示例 `:as="RouterLink" href="/archive"` 无法提供 `to` | SPA 导航失效：RouterLink 没有 `to`，可能报错、解析到当前路由或退化为整页刷新；文档示例不能直接工作。自定义链接的事件/额外参数也无法传到真正的链接元素，只能再包一层组件 | 中等 |
| 2 | `li` 原生属性/事件没有进入组件类型 | L109 `Omit<ComponentProps<"li">, "children">`，允许 `id`、`class`、`style`、`data-*`、`aria-*`、`onClick` 等 | L5–12 只声明 `href`、`as`、`current` 三个 prop；运行时依赖 Vue 默认 attrs 透传到根 `<li>`，但 TypeScript 类型面没有这些属性 | 模板里大多能运行；使用 TSX、`h(BreadcrumbItem, …)` 或严格类型检查的消费者无法安全传 `id/class/data-*/aria-*/onClick`，需要 `as any` 或类型断言，和参考 API 面不一致 | 轻微 |
| 3 | 行高与参考不同（上下文差距，根因在父组件 Breadcrumb） | `Breadcrumb.tsx` L94 `text-sm`；`theme.css` L319–320 `--text-sm: 0.875rem` 且 `--text-sm--line-height: 1.4` | `Breadcrumb.vue` L162 只设 `font-size: var(--ef-text-sm)`，没有设行高；`BreadcrumbItem.vue` 自身也没有 `line-height`，继承 `_reset.scss` L16 的 `1.5` | 14px × 1.5 = 21px，参考 14px × 1.4 = 19.6px；每项高约多 1.4px，窄容器换行时行距更松，和参考更紧凑的 14px 标签节奏不同。BreadcrumbItem 自身两种实现都没写行高，此项应合并到 Breadcrumb 报告修复 | 轻微 |
| 4 | 路由/自定义链接形态没有测试或 demo 覆盖 | 参考测试 L70–82 专门覆盖 `render` + RouterLink；故事 L13–50 覆盖 basic/current/collapsed/narrow | `Breadcrumb.test.ts` L25–101 只覆盖 `href` 链接、当前项、折叠与焦点；`Breadcrumb.demo.vue` L14–50 没有 `:as` 用例，也没有窄容器换行用例 | 文档 L21 的路由用法即使失效也不会被现有测试发现；后续回归没有保护。属于验证覆盖缺口，不是额外视觉差异 | 轻微 |

##### 需浏览器确认
- 实际字体回退（HarmonyOS Sans SC / Noto Sans SC）下 14px 的 `/` 与中文基线、字重和斜杠左右留白，静态只能确认 0.5rem 间距与 baseline 对齐。
- 参考故事 `Narrow`（L38–50，`w-56` 容器）的换行表现：当前 demo 没有窄容器用例，需截图确认首项斜杠隐藏、换行后每行起始位置与参考一致。
- 暗色、反色带上 hover 下划线的粗细与对比度，以及 `underline-offset: 0.25rem` 的实际视觉位置。
- 换行链接上的 `focus-visible` 焦点环是否被相邻项或容器裁切。
- RouterLink 的运行时结果（报错 / 当前路由 / 整页刷新）静态无法判定；可确定的是 `to` 没有传入。
- 读屏实读：静态已确认 `aria-current="page"` 与分隔符 `aria-hidden`，未做屏幕阅读器验证。

##### 复核
- 已检查的变体/状态：带 `href` 的链接项、`current` 当前项、无 `href` 的纯文字项、`current` + `href`（`href` 被忽略）、首项分隔符隐藏、父级折叠/展开上下文、窄容器换行、暗色/反色令牌、forced-colors、hover、focus-visible、reduced-motion、`:as` 路由形态。
- 未覆盖：未启动服务，未做浏览器截图；参考目录没有 Breadcrumb 的 browser-check；未验证 RouterLink 运行时具体行为；未做读屏实读；未做 RTL；当前项目的原生 Web Components 入口未包含 BreadcrumbItem，属于入口范围而非本组件差异。


</details>

<a id="audit-navigation-dashindicator"></a>

### navigation / DashIndicator

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/navigation/DashIndicator.md`

<details>
<summary>展开 DashIndicator 的完整审计</summary>

#### DashIndicator

##### 结论
- 参考对应：`packages/ui/src/components/dash-indicator/DashIndicator.tsx`、`apps/docs/stories/DashIndicator.stories.tsx`、`docs/design/components/navigation.md`「进度短横」。
- 总体差距：轻微。
- 一句话：结构、16/32px 长度、4px 间距、颜色、300ms ease、越界夹取、`role="img"`、可换 `aria-label`、`aria-hidden` 透传和 forced-colors 都与参考一致；只剩高度单位、Carousel 未复用、属性覆盖三点轻量偏差。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 短横高度写死为 `2px`，不是 `0.125rem` | `DashIndicator.tsx:40` 用 `h-0.5`（Tailwind 默认 spacing `0.25rem` → `0.125rem`）；设计稿 `navigation.md:346` 写「16 × 2px」；同项目 `Carousel.vue:520` 自己那份短横也用 `0.125rem` | `DashIndicator.vue:77` 为 `height: 2px`；宽度却是 `1rem` / `2rem`（`DashIndicator.vue:76,87`） | 16px 根字号下完全一致；用户改根字号或按 rem 缩放时高度不跟，和自身宽度、项目其它短横不同步 | 轻微 |
| 2 | Carousel 没有复用 `DashIndicator`，维护了两份短横 | `carousel/Carousel.tsx:194` 直接渲染 `<DashIndicator count={count} index={index} />` | `Carousel.vue:406-419` 内联一套 dash 标记，`510-532` 一套样式，`555-561` 一套 forced-colors；高度用 `0.125rem` | 默认尺寸下两边看起来一样；修 `DashIndicator` 不会同步到 Carousel，且当前高度已经和组件本体不同，后续容易漂移 | 轻微（集成） |
| 3 | 外部不能覆盖 `role`，span 属性也没有进入导出的 Props 类型 | `DashIndicator.tsx:4-9` 的 props 继承 `ComponentProps<"span">`；`25-33` 先写 `role` / `aria-label`，再展开 `...props`，消费者可覆盖 `role` 与 `className` | `DashIndicator.vue:27` 设 `inheritAttrs: false`；`47-52` 先 `v-bind="attrs"` 再固定 `role="img"`；`5-10` 只声明 `count` / `index`；scoped 样式（`66-88`）特异性高于外部 utility class | 运行时 `title` / `data-*` 能透传；想改 `role`、或从外部改 `gap` / `width` 时无效。Story 和现有用法不触发 | 轻微（开发者可见） |

##### 需浏览器截图确认
- 亮色、`data-theme="dark"`、`data-theme="inverse"` 三种底色上短横的实际观感，以及当前根是否稳定为其余两根的两倍长。
- 窄容器（如 320px、900px 以下）里 `count=8` 时各根等比收窄、当前根仍为两倍长、不顶出容器。
- `index` 切换时宽度与背景色 300ms `ease` 过渡是否同步、无跳变。
- Windows 高对比模式下 `CanvasText` / `Highlight` 的实际呈现（静态只能确认声明存在）。
- 非 16px 根字号下，`DashIndicator` 的 2px 高度与 Carousel 内短横 0.125rem 的差异。

##### 复核
- 已检查的变体/状态：`count=3/5/8`，`index=0/2/7`，`index` 越界 `9/-2`，`count=0`；默认名称「第 N 项，共 M 项」、自定义 `aria-label`、`aria-hidden` 透传；`role="img"`；亮/暗/反色的 `line-strong`、`accent-ink` 令牌；300ms 过渡；forced-colors；演示站的「不同数量」与「配一对翻页钮」；当前 5 条测试；Carousel 内联短横。
- 未覆盖：参考没有 `browser-checks/*.check.ts`，无现成截图基准；未实际进入 Windows 高对比模式；未验证原生 `<ef-dash-indicator>` 下字符串属性转数字；未测试超大 `count`、`NaN`、非数字运行时输入。
- 备注：参考 Story 的 Playground 提供 `count` 1–12、`index` 0–11 的控件，当前演示站没有对应控件；当前演示额外加了 `role="status"` 的进度文字，参考 Story 没有，属于新增而非缺失。当前测试没有像参考 `DashIndicator.test.tsx:14-22` 那样断言 forced-colors 类名；实现本身已在 `DashIndicator.vue:93-101` 覆盖。


</details>

<a id="audit-navigation-navaction"></a>

### navigation / NavAction

- 总体：**中等**
- 差距：0 严重 / 2 中等 / 7 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/navigation/NavAction.md`

<details>
<summary>展开 NavAction 的完整审计</summary>

#### NavAction

##### 结论
- 参考对应：`packages/ui/src/components/nav-action/NavAction.tsx`；故事 `apps/docs/stories/NavAction.stories.tsx`；无 `browser-checks/nav-action.check.ts`。
- 总体差距：中等（组件本体接近逐项对齐；缺口集中在容器注入与收起侧轨的切换）。
- 一句话：三种摆法的尺寸、颜色、图标、圆角、焦点环和 ARIA 与参考一致；SideRail 没有注入 `stacked/block`，且当前注入值不支持收起时动态切换，另有行高、高对比模式、竖排截断策略等轻微微差。

##### 已对齐（证据，不是差距）
- 尺寸：inline `h-10 / px-4 / gap-2.5 / text-sm`，block `h-12 / w-full / gap-3 / text-base`，stacked `w-12 / min-h-24 / py-3 / gap-2`，参考 `NavAction.tsx:43-49`；当前 `NavAction.vue:148-174` 分别为 `2.5rem / 1rem / 0.625rem / sm`，`3rem / 100% / 0.75rem / base`，`3rem / 6rem / 0.75rem / 0.5rem`。
- 图标：参考 `TriangleRight` 路径 `M7 4l12 8-12 8z`，外层 `size-3`（`NavAction.tsx:89-91`，`icons/TriangleRight.tsx:6`）；当前同一路径（`icons/TriangleRight.ts:5`），`svg` 为 `0.75rem × 0.75rem`（`NavAction.vue:208-211`）。
- 颜色与圆角：`surface-inverse #191919/#fafafa`、`ink-inverse #ffffff/#191919`、`action #fffa00`、`action-pressed #eeea00`、`disabled #b3b3b3/#282828`、`radius-sm 4px`，参考 `theme.css:32/39/46-48/69-70/348` 与当前 `_tokens.scss:29/36/43-45/64-65/298` 完全一致；hover/active/disabled 选择器见 `NavAction.vue:178-197`。
- 动效：参考 `transition-colors duration-fast(200ms) ease-standard`（`NavAction.tsx:76`），当前 `background-color/color 200ms ease`（`NavAction.vue:138-140`）；减少动态效果的全局覆盖两边一致（参考 `theme.css:705-714`，当前 `_tokens.scss:464-474`）。
- 焦点：参考 2px `focus` 色、偏移 2px（`lib/focus-ring.ts:3`），当前 `_mixins.scss:11-16` 相同。
- 语义：图标与分隔线均 `aria-hidden`（参考 `NavAction.tsx:87-99`，当前 `NavAction.vue:108-113`）；禁用链接去掉 `href`、保留 `role="link"` 与 `aria-disabled="true"`（参考 `NavAction.tsx:117-125`，当前 `NavAction.vue:62-65/80-93`）；禁用按钮走原生 `disabled`。
- 等价映射：React `render` ↔ Vue `as`；React `icon` 节点 ↔ `#icon` 槽；`data-layout` 两边都有（`NavAction.tsx:124/138`，`NavAction.vue:105`）。当前额外开放 `type` prop（参考固定 `type="button"`），是超集，不构成视觉差距。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 收起侧轨没有把主行动块切成 `stacked` | `SideRail.tsx:142-149`：`p-3` 容器内用 `NavActionContext.Provider value={collapsed ? "stacked" : "block"}`；收起宽度 `w-16`（`SideRail.tsx:112`） | `SideRail.vue:43-44` 只 provide `sideRailKey`，`SideRail.vue:66-67` 的 `#action` 直接渲染插槽，没有 `navActionLayoutKey`；`NavAction.vue:53-54` 回退到 `inline` | 按 `SideRail.vue:21` 文档在 `#action` 放 `NavAction` 后，收起侧轨可用内容宽仅 `64 - 24 = 40px`，inline 形态约 100px 以上，会横向溢出并压到主内容；参考此时是 48px 竖块 | 中等 |
| 2 | 注入的 layout 不支持收起/展开时动态切换 | `SideRail.tsx:146` 的 context 值随 `collapsed` 变化，React 重新渲染后块从 block 变 stacked；`NavAction.tsx:69-70` 每次渲染读取 | `NavAction.vue:53` 用 `inject` 取到值后直接参与 `computed`（`NavAction.vue:54`），没有 `toValue/unref`；若容器按参考方式 provide 一个 `computed`，`layout` 会是 ref 对象，class 变成 `ef-nav-action--[object Object]` | 修正第 1 条时若使用响应式 provide，收起/展开的动作块不会正确变形；当前只能靠手动改 `layout` prop 或重新挂载 | 中等 |
| 3 | NavMenu 把 `block` 注入到整个菜单，范围比参考大 | `NavMenu.tsx:151-156` 只在 footer 容器内包 `NavActionContext.Provider value="block"` | `NavMenu.vue:85` 在 `setup` 顶层 `provide(navActionLayoutKey, "block")`，作用于列表、`#tools`、`#footer` 全部插槽 | 在菜单列表或工具带里放 `NavAction` 会被强制拉成通宽；参考只有底部主行动区通宽 | 轻微 |
| 4 | TopBar 没有显式把动作块定为 `inline` | `TopBar.tsx:44-48` 在 `#action` 外包 `NavActionContext.Provider value="inline"` | `TopBar.vue:30-31` 直接渲染 `#tools/#action`，没有 provider；默认值恰好是 inline，所以孤立使用时看不出差别 | 单独用无差异；若 TopBar 被放进别的 provider（或以后外层布局变化），动作块会继承错误摆法。当前 TopBar 文档示例也仍用 `Button` 而不是 `NavAction`（`TopBar.vue:9`） | 轻微 |
| 5 | 行高与参考字阶不一致 | `theme.css:319-322`：`--text-sm--line-height:1.4`，`--text-base--line-height:1.6`；`NavAction.tsx:44-45/48` 使用 `text-sm/text-base` | `NavAction.vue:148-174` 只设 `font-size`，没有 `line-height`；全局 `_reset.scss:16` 是 `1.5` | inline/block 的单行基线约低 0.7–0.8px；竖排标签的行盒宽度从 19.6px 变 21px，肉眼几乎不可辨，但像素级截图会差 | 轻微 |
| 6 | 高对比模式多出边框、分隔线更亮 | `NavAction.tsx` 全文件没有 `forced-colors` 分支；分隔线固定 `opacity-30`（`NavAction.tsx:96-99`） | `NavAction.vue:143-145` 在 forced-colors 给所有形态加 `1px solid ButtonText`；`NavAction.vue:241-251` 给禁用态加 `GrayText` 边框、把分隔线改成不透明 `ButtonText` | Windows 高对比模式下比参考多一圈 1px 外框，禁用态再多一圈灰框，分隔线明显更亮；边框参与 border-box，内容宽高会缩 2px | 轻微 |
| 7 | 竖排标签也被套用了单行截断 | `NavAction.tsx:101-106`：只有非 stacked 标签带 `min-w-0 truncate`；stacked 只带 `tracking-label` 与 `writing-mode` | `NavAction.vue:227-231` 对所有标签统一加 `min-width:0; overflow:hidden; text-overflow:ellipsis`，`NavAction.vue:234-237` 再叠加竖排 | 默认 `min-height` 会随文字增长，通常看不出；若外部给固定高度，竖排长文案会被省略号截断，参考则会继续向下长 | 轻微 |
| 8 | `as` 自定义链接 + 禁用时，点击拦截不能保证 | `LinkElement.tsx:18-24` 用 `useRender` 把 `onClick` 合并进被渲染元素；`NavAction.tsx:123` 禁用时挂 `preventDefault` | `NavAction.vue:92` 把 `onClick` 放进 `actionProps`，再 `v-bind` 到 `<component :is>`（`NavAction.vue:97-106`）；只有自定义链接组件转发 attrs 时监听才会落到根元素 | 使用不转发 attrs 的路由链接组件时，禁用态可能仍然跳转；普通 Vue 组件默认 `inheritAttrs` 可正常工作 | 轻微 |
| 9 | 演示站缺路由链接形态 | `NavAction.stories.tsx:51-60` 的 Elements 同时展示 button、`href` 链接、`render={<RouterLink/>}`、disabled | `NavAction.demo.vue:29-36` 只有按钮、`href`、禁用；`as` 只在 `NavAction.test.ts:72-80` 有行为测试 | 演示站看不到路由链接的实际排版和颜色，视觉验收覆盖不到该路径 | 轻微 |

##### 需浏览器确认
- 收起侧轨里按文档放 `NavAction` 的实际溢出宽度，以及是否盖住主内容（当前无 provider，静态推断为 inline）。
- `stacked` 长文案（超过 8 个汉字）在 48px 宽、96px 最小高下的换行/裁切表现；当前标签带 `overflow:hidden`，需看固定高度场景。
- 行高 1.4 vs 1.5 的基线差是否肉眼可见；建议对 inline/block 单行截图做像素比对。
- Windows 高对比模式下的 1px 外框、禁用灰框与分隔线亮度，需实际 `forced-colors: active` 截图。
- 缺失 HarmonyOS Sans SC 时的字体回退对竖排字距和块宽的影响。

##### 复核
- 已检查的变体/状态：`inline / block / stacked`；`button / href / as`；禁用按钮与禁用链接；hover / active / focus-visible；默认三角与 `#icon` 自定义图标；亮/暗主题令牌；减少动态效果；forced-colors；NavAction 在 SideRail / TopBar / NavMenu 中的容器契约；组件测试与演示覆盖。
- 测试缺口：`NavAction.test.ts:32-44` 只断言禁用链接的 `href/role/aria-disabled`，没有点击后不触发 `click` 的断言；`NavAction.test.ts:46-59` 只断言 class，未覆盖容器注入与收起时动态切换。
- 未覆盖：未启动 dev server，未做浏览器截图或 axe/读屏实测；未接真实 vue-router 链接；未验证 Web Components（light DOM）下的 `as` 与焦点行为；未测 RTL。


</details>

<a id="audit-navigation-navigator"></a>

### navigation / Navigator

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 7 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/navigation/Navigator.md`

<details>
<summary>展开 Navigator 的完整审计</summary>

#### Navigator

##### 结论

- 参考对应：`packages/ui/src/components/navigator/Navigator.tsx`、`index.ts`、`Navigator.test.tsx`，故事 `apps/docs/stories/Navigator.stories.tsx`，设计说明 `docs/design/components/navigation.md:320-338`；清单未提供 `browser-checks/navigator.check.ts`。当前实现为 `src/components/navigation/Navigator.vue`，依赖 `src/components/action/IconButton.vue`，演示与测试分别是 `Navigator.demo.vue`、`Navigator.test.ts`。
- 总体差距：轻微
- 一句话：胶囊本体、两端圆钮、图标、尺寸、颜色、切换、禁用/循环和 live region 基本逐项对齐；剩余差异是行高、`class` 覆盖能力、`items`/原生属性类型面、演示与测试覆盖，以及强制色下继承自 IconButton 的 2px 点击区差。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 行高没有跟随参考的字号工具类，名称与计数的行盒偏高/偏矮 | `Navigator.tsx:31-34` 的根节点带 `text-sm` / `text-base`，`Navigator.tsx:104` 的计数带 `text-xs`；`theme.css:317-322` 分别为 12px/1.25、14px/1.4、16px/1.6 | `Navigator.vue:161,168` 只写 `font-size`，`:185` 的计数也只写 `font-size`；`_tokens.scss:284-288` 只登记字号没有配套行高；`_reset.scss:15-16` 给 `html` 统一 `line-height: 1.5`，组件内没有任何覆盖 | 名称行盒：`md` 参考 25.6px、当前 24px；`sm` 参考 19.6px、当前 21px；计数参考 15px、当前 18px。因为中间区用 `align-items: baseline`，基线本身不动，但整块高度和垂直居中会差约 1px；如果使用方没有项目 reset，行高会随宿主变化，组件不再自洽。默认视觉下很细，属于静态可测的排版偏差 | 轻微 |
| 2 | 使用方传入的 `class` 不能像参考那样覆盖内建尺寸/布局 | `Navigator.tsx:83-87` 把 `boxSize[size]` 与 `className` 一起交给 `cn`；`lib/cn.ts:35-37` 用 `tailwind-merge`，冲突类以后者为准。故事 `Navigator.stories.tsx:68-77` 正是靠 `className="flex"` 把根节点撑满 14rem，才能演示长名称截断 | `Navigator.vue:148-169` 的 `.ef-navigator` / `.ef-navigator--sm` / `.ef-navigator--md` 是 scoped SCSS，编译后为 `.ef-navigator--md[data-v-…]`，特异性 0,2,0；普通 `.flex`、`.h-10`、`.text-lg` 只有 0,1,0，压不过。`Navigator.demo.vue:69-70` 只好写 `class="is-flex"`，并在 `:94` 自己定义 `display:flex; width:100%`，不是参考里普通 `class="flex"` 的用法 | 默认视觉不受影响；但按参考习惯用 utility class 改高度、间距、字号或让胶囊撑满窄容器时不生效，只能改用内联 `style` 或更高特异性选择器。属于定制能力差距 | 轻微 |
| 3 | `items` 只接受字符串，参考接受任意 ReactNode | `Navigator.tsx:15` 为 `items: ReactNode[]`；故事和 `ListPage.stories.tsx:361` 虽然都只传字符串，但类型面允许图标、富文本、嵌套元素 | `Navigator.vue:7` 为 `items: string[]`；`:126` 直接用 `{{ item }}` 插值。传入对象/节点时 Vue 会走 `toDisplayString`，得到 JSON 或 `[object Object]`，而不是渲染成节点 | 现有故事与设计文档都只要求“条目名称”，所以默认用法无差；一旦消费方想在名称里放图标或强调片段，当前组件无法表达，属于 API/扩展面的收窄 | 轻微 |
| 4 | 演示没有真正接上 `DashIndicator`，暗色组合也不是联动状态 | 故事 `Navigator.stories.tsx:38-66` 的 `Paired`：`Navigator` 与 `DashIndicator` 共用同一个 `index`，`:60-64` 再把同一组放进 `data-theme="dark"`；`DashIndicator.tsx:40` 的过渡是 `--duration-base` 300ms | `Navigator.demo.vue:29-64` 用手写的 `.dash` 代替 `DashIndicator`（`:39-46`、`:55-62`），样式在 `:95-103`，过渡用 `--ef-duration-fast` 200ms；暗色区 `:54` 用固定的 `:default-index="2"`，下方短横写死 `position === 2`，点击导航器不会联动。当前项目其实已有 `DashIndicator.vue`，其过渡为 `--ef-duration-base`（`DashIndicator.vue:80-82`） | 只影响演示站：文档读者看不到 Navigator 与 DashIndicator 的真实组合，也看不到暗色下翻页时短横同步；手绘短横的动效还比组件短 100ms。组件本身不渲染短横，生产行为不受影响 | 轻微 |
| 5 | 公开 Props 类型没有继承原生 `<div>` 属性，`aria-label`/`class`/`style`/`data-*` 只在运行时透传 | `Navigator.tsx:10-13` 的 `NavigatorProps` 继承 `ComponentProps<"div">`（仅剔掉 `children`/`onChange`），所以 `aria-label`、`title`、`data-*`、`class`、`style` 都在类型面上 | `Navigator.vue:5-20` 的 `NavigatorProps` 只有业务 prop；模板根节点没有显式声明这些原生属性，靠 Vue fallthrough 落到 `:94-98` 的 `<div role="group">`。运行时的 `aria-label` 已被测试确认（`Navigator.test.ts:21-26`） | 默认模板用法不受影响；TSX、手写 render 函数或严格类型消费方拿不到 `aria-label`、`title`、`data-*` 的补全，容易写出没有可访问名称的分组。属于类型面差距，不是运行时缺失 | 轻微 |
| 6 | 测试没有锁住两个圆钮的可访问名称 | `Navigator.test.tsx:9-12` 用 `getByRole("button", { name: "上一项" })` / `{ name: "下一项" }` 取按钮，每次交互都顺带验证 `aria-label` | `Navigator.test.ts:10-13` 只按 `.ef-navigator__prev` / `.ef-navigator__next` 类名取按钮；其余用例也沿用类选择器，没有断言按钮名称 | 当前 `Navigator.vue:103,135` 确实传了 `prevLabel`/`nextLabel`，但若以后改 `IconButton` 的 aria-label 透传，现有测试仍会全绿。属于回归保护差距 | 轻微 |
| 7 | `sm` 圆钮在强制色模式下点击区比参考少 2px（继承自 IconButton） | `IconButton.tsx:24-29`：`sm` 的 `::after` 默认 `-inset-1`，并额外写 `forced-colors:after:-inset-[5px]`，注释说明是为了抵掉 1px 系统边框；`IconButton.tsx:26` 的按钮视觉仍是 32px | `Navigator.vue:101,133` 在 `size="sm"` 时直接使用 `IconButton` 的 `sm`；`IconButton.vue:84-89` 的 `::after` 始终是 `inset: -0.25rem`，没有强制色补偿。强制色下按钮多出 1px 边框，绝对定位伪元素的包含块按 padding box 缩到 30px，再外扩 4px，实际约 38px | 只在强制色/高对比模式下可察觉：`sm` 胶囊两端的白色圆钮可点区域比参考少 2px，触屏或精细指针下更容易点空。普通主题下仍是 32px 视觉 + 40px 点击区，与参考一致 | 轻微 |

###### 已对齐、不计差距的项

- 结构：参考 `Navigator.tsx:79-134` 与当前 `Navigator.vue:94-142` 都是 `div[role=group]` → 前圆钮 → `aria-live` 中间区 → 后圆钮；当前额外在按钮内放了 `span.ef-navigator__sr`（`Navigator.vue:108,140`），但按钮已有 `aria-label`，按可访问名称计算不会重复朗读，属于冗余而非缺失。
- 尺寸：参考 `Navigator.tsx:31-39` 的 `sm` 40px 高 / 32px 按钮、`md` 56px 高 / 40px 按钮；当前 `Navigator.vue:157-169` 的 `height: 2.5rem/3.5rem` 与 `IconButton.vue:84-94` 的 `2rem/2.5rem` 对应一致。根节点 `gap`/`padding` 的 4px/4px、8px/8px 也一致。
- 中间区：参考 `Navigator.tsx:99-107` 的 `flex-1 min-w-0 items-baseline justify-center gap-2 px-2`；当前 `Navigator.vue:171-179` 的 `flex:1`、`align-items: baseline`、`justify-content:center`、`gap:0.5rem`、`padding-inline:0.5rem` 一一对应。
- 名称稳定宽度：参考 `Navigator.tsx:108-122` 把所有名称放进同一个 `grid`，当前 `Navigator.vue:118-128` 用 `display:grid` + `grid-area:1/1` 叠放；非当前项参考用 `invisible`，当前用 `visibility:hidden`（`:212-214`），都不会改变最宽名称定出的宽度。
- 截断：参考名称带 `truncate text-center`，当前 `Navigator.vue:204-210` 用 `overflow:hidden`、`text-overflow:ellipsis`、`white-space:nowrap`、`text-align:center`，行为一致。
- 计数排版：参考 `Navigator.tsx:104-106` 的 `font-tech text-xs font-bold text-accent-ink tabular-nums` 与当前 `Navigator.vue:181-188` 的 `font-family: var(--ef-font-tech)`、`font-size: var(--ef-text-xs)`、`font-weight:700`、`color: var(--ef-accent-ink)`、`@include tabular` 对齐；`theme.css:306-307` 的 `font-tech` 带 `tnum`，当前 mixin 同时写 `font-variant-numeric` 和 `font-feature-settings`。
- 颜色：参考根节点 `bg-surface-muted text-ink`、圆钮 `floating` 的 `bg-neutral-50 text-neutral-900 shadow-sm`；当前 `Navigator.vue:153-154` 与 `IconButton.vue:112-119` 使用对应令牌。亮色/暗色取值在 `theme.css:28-31,108-114` 与 `_tokens.scss:25-29,106-114` 相同。
- 状态：参考 `Navigator.tsx:93,129` 的 `disabled={single || (!loop && boundary)}` 与当前 `Navigator.vue:104,136` 完全一致；`loop` 的取模、越界 clamp、单项全禁用、受控/非受控切换路径也一致（参考 `Navigator.tsx:61-76`，当前 `Navigator.vue:53-78`）。
- ARIA：参考 `Navigator.tsx:79-80` 的 `role="group"`、`:99-102` 的 `aria-live="polite" aria-atomic="true"`、`:104-106` 的可见计数 `aria-hidden` + `sr-only` 完整句、`:92,128` 的按钮 `aria-label`；当前 `Navigator.vue:94-98,111-115,103,135` 逐项对应。计数与名称在同一个 polite 播报区，读屏听到“第 2 项，共 4 项”加名称，与参考测试 `Navigator.test.tsx:22-33` 的目标一致。
- 图标：参考 `ChevronLeft.tsx:3-6` / `ChevronRight.tsx:3-6` 的路径是 `M15 4l-8 8 8 8` / `M9 4l8 8-8 8`；当前 `src/icons/ChevronLeft.ts:5` / `ChevronRight.ts:5` 路径相同。两者都是 24 格、2px、`butt` 端点、`miter` 拐角（`createIcon.tsx:16-26` / `create-icon.ts:33-43`），并由 IconButton 的 `size-4` / `size-5`（参考 `IconButton.tsx:26-28`，当前 `IconButton.vue:84-94`）缩到 16/20px。
- 动效：参考圆钮只用 IconButton 的 `transition-colors duration-fast ease-standard`（`IconButton.tsx:93`），当前 `IconButton.vue:72-73` 是 background/color 的 200ms `--ef-ease-standard`；Navigator 本身两边都没有进出场、切换或布局动画。参考的 `transition-colors` 还含 border/fill/stroke，但普通状态没有边框、图标走 `currentColor`，在 Navigator 里没有可见差异；只有强制色边框出现时当前不会过渡。
- 高对比模式：当前 `Navigator.vue:217-222` 额外给整颗胶囊画了 1px `CanvasText` 内描边，参考没有这一条。这是当前多出的边界提示，不是缺失；按钮自身的 `forced-colors` 边框与参考 IconButton 对齐。是否显得过重留给浏览器确认。

##### 需浏览器确认

- 行高第 1 条的实际观感：`sm/md` 胶囊在 40/56px 高时，计数与名称的基线、整组垂直居中是否与参考差到肉眼可见；尤其是 Space Grotesk + 中文回退字体的组合。
- `class="flex"`、`h-*`、`text-*` 在真实消费方（有 Tailwind 或普通工具类）里是否确实压不过 scoped 规则；在 14rem 窄容器里，当前 `inline-flex` 是否仍能像参考的 `flex` 一样稳定触发省略号。
- 强制色模拟下 `sm` 圆钮的实际可点区域是 38px 还是 40px；根节点额外的 1px 内描边是否让胶囊显得比参考更重，或与两端圆钮的边框重叠。
- 原生 Web Components 入口 `<ef-navigator aria-label="…">`：Vue 自定义元素把 host 属性作为 props 传给内层组件时，`aria-label` 是否仍落在内层 `role="group"` 上；需要真实浏览器 + 读屏确认分组是否有名称。
- 读屏实际播报：切换时是否只读“第 N 项，共 M 项 + 当前名称”，不会把所有 `visibility:hidden` 的名称或按钮内冗余的 `sr-only` 文本重复读出。
- 亮色/暗色下的对比度：亮色 `accent-ink #6b5d00` 压在 `surface-muted #e6e6e6` 上、暗色 `#fffa00` 压在 `#282828` 上；白色圆钮在暗色胶囊上的阴影边缘是否符合参考。
- 键盘 `focus-visible` 的 2px 环 + 2px 间隔在 `sm` 32px 圆钮上是否被胶囊边缘或相邻元素遮挡；窄屏 900px 以下和 RTL 下名称截断是否正常。

##### 复核

- 已检查的变体/状态：`sm` / `md`；`loop` 开/关；受控 / 非受控；`defaultIndex` 正常/越界；单项与空列表逻辑；首尾禁用；hover / active / focus-visible / disabled；亮色/暗色令牌；高对比模式；窄容器截断；`DashIndicator` 组合演示；`aria-live` / `aria-atomic` / `aria-label` / `data-current`；图标路径与 24 格画法；圆钮 32/40px 与 SVG 16/20px。
- 已确认对齐：胶囊圆角与底色、两端 floating 圆钮、尺寸与内外间距、名称叠放定宽、省略号截断、计数 `font-tech` + 粗体 + tabular、`surface-muted`/`accent-ink`/`ink` 配色、200ms 圆钮过渡、边界禁用与循环、受控/非受控与越界 clamp、polite/atomic 播报、按钮可访问名称、Chevron 图标形状。
- 未覆盖：真实浏览器截图与像素对比、Storybook 运行、强制色/读屏实机、原生 `<ef-navigator>` 自定义元素、RTL/打印样式；参考侧没有 Navigator 的 browser-check，无法做自动像素对照。清单要求只读，本次未修改源码、未启动开发服务。


</details>

<a id="audit-navigation-navmenu"></a>

### navigation / NavMenu

- 总体：**中等**
- 差距：0 严重 / 2 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/navigation/NavMenu.md`

<details>
<summary>展开 NavMenu 的完整审计</summary>

#### NavMenu

##### 结论

- 参考对应：`packages/ui/src/components/nav-menu/NavMenu.tsx`（`NavMenu` 与 `NavMenuItem` 同文件；清单无独立 story / browser-check）。使用语境取自 `apps/docs/stories/TopBar.stories.tsx:60-105`、`apps/docs/stories/DispatchPage.stories.tsx:679-724` 和 `NavMenu.test.tsx`。
- 总体差距：中等。
- 一句话：容器、标题栏、栏目高度、图标/分隔线/箭头、当前态、逐项入场和焦点/ARIA 基本逐项对上；真正的缺口是浮层没有继承触发处的局部主题、背景没有锁滚动，另有镂空巨字降级和 NavAction 布局上下文两处小偏差。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 全屏菜单 Teleport 到 `body` 后，没有把触发处的局部主题/符号方案带过去 | `NavMenu.tsx:11,80,85-86`：`usePortalScope()` 把 `anchorRef` 给 Trigger、`portalRef` 给 Portal；`hooks/usePortalScope.ts:25-67` 每次挂载时从触发元素向上找最近的 `[data-theme]` / `[data-choice]`，把实际亮暗（含 `inverse` 换算）和 choice 抄到浮层容器上 | `NavMenu.vue:108-115` 只有 `DialogPortal` + `DialogContent`，没有 `usePortalScope`，也没有 `data-theme` / `data-choice`；项目里同一套做法见 `components/overlay/Dialog.vue:84-90,127-128` | 在暗色带、`data-theme="inverse"` 色带或 `data-choice="diamond"` 区域里打开菜单，整屏菜单会掉回页面根主题：暗处弹出亮菜单、反色带里颜色相反、菜单里的复选框/单选丢失菱形方案。演示站本身把同一演示渲染在亮/暗两个 `data-theme` 面板里（`playground/App.vue:158-170`），暗面板打开的菜单会明显是亮色 | 中等 |
| 2 | 打开时没有锁背景滚动 | `NavMenu.tsx:54-57` 明确写“打开时焦点移入并被限制在内、背景不可滚动”；`:84` 用 `BaseDialog.Root`（modal 默认），Base UI 会锁 body | `NavMenu.vue:108-115` 只用 `DialogContent`，没有 `DialogOverlay`。reka-ui 2.12 的 `DialogContentModal` 仅在 `overlayPresent` 为真时锁滚动（`node_modules/reka-ui/dist/Dialog/DialogContentModal.js:57-69`）；本组件没有 overlay，所以 `open` 时反而把 `scrollLocked` 置为 false | 菜单开着时滚轮停在 56px 标题栏或巨字留白上会带动背后的页面；Windows 上常见情况下页面滚动条仍留在菜单右侧，菜单不是真正的通栏全屏；iOS 上底部页面仍可能被拖动，关闭后落在另一个滚动位置 | 中等 |
| 3 | 镂空巨字缺少参考的装饰层降级：高对比模式、打印、禁止选中 | `GhostText.tsx:29-45` 统一挂 `decor`；`lib/decor.ts:5-6` 为 `pointer-events-none select-none forced-colors:hidden print:hidden`；描边画法见 `styles/utilities.css:168-172`，字号见 `styles/theme.css:337-339` | `NavMenu.vue:287-303` 自绘 `--ef-nav-menu__ghost`，只做了字号/描边/裁切，没有 `pointer-events-none`、`select-none`、打印隐藏；`:315-332` 在 `forced-colors` 下反而保留巨字并显式描成 `CanvasText` | 高对比模式下参考会把整行巨字去掉，当前仍画一个巨大的 `CanvasText` 描边词，可能压在底部行动区上方或抢走注意力；打印时会带出装饰字；鼠标还能选中这行不属于内容的词 | 轻微 |
| 4 | `NavAction` 的 `block` 布局上下文作用到整个菜单，而参考只作用到底部 footer | `NavMenu.tsx:127-131` 的 tools 在 Provider 之外；`:151-157` 才用 `NavActionContext.Provider value="block"` 包住 footer | `NavMenu.vue:85` 在组件根上 `provide(navActionLayoutKey, "block")`，作用域覆盖默认栏目、tools 和 footer | 如果在 `#tools` 或栏目区放一个没有显式 `layout` 的 `NavAction`，当前会渲染成 48px 高的通宽横条，参考仍是 40px 的 inline 横块；工具带会被撑高、按钮宽度也不对。常规只放 IconButton 时不受影响 | 轻微 |
| 5 | `title` 可省略，省略时对话框没有可访问名称 | `NavMenu.tsx:35` 的 `title` 是必填 `ReactNode`；`NavMenu.test.tsx:41` 用 `findByRole("dialog", { name: "菜单" })`，名称是测试入口 | `NavMenu.vue:12` 为 `title?: string`；`:120-127` 始终渲染 `DialogTitle`，没有标题时既没有可见文字也没有读屏兜底 | 使用方漏写 `title`（也不给 `#title`）时，TypeScript 不报错，运行时得到一个 `<h2>` 为空的对话框，读屏只读“对话框”而没有名称。正常写 `title` 的用法不受影响 | 轻微 |
| 6 | 关闭钮额外塞了一份 `sr-only` 文本，注释与实际 IconButton 行为不符 | `NavMenu.tsx:108-114` 只给 `IconButton aria-label={closeLabel}`，名称直接来自按钮的 `aria-label` | `NavMenu.vue:129-134` 在 IconButton 内加 `<span class="ef-nav-menu__close-label">`，注释称“IconButton 目前不会把 aria-label 画到按钮上”；实际 `IconButton.vue:50-57` 单根 `<button>`、未关 `inheritAttrs`，`aria-label` 会正常透传 | 无视觉影响。多出的隐藏文字平时被 `aria-label` 覆盖；一旦 IconButton 以后改成 `inheritAttrs: false`，这里靠隐藏文字继续出声，但单测 `NavMenu.test.ts:162-169` 断言的是 `textContent` 而不是可访问名称，测不出名称策略已经变了 | 轻微 |
| 7 | `current` 与 `disabled` 同时为真时，当前项仍是粗体（与 NavMenuItem 报告重叠，列出以保容器观感完整） | `NavMenu.tsx:226-243` 的类名先判 `disabled`，基础行是 `font-medium`（`:226`）；`font-bold` 只在 current 分支（`:233`），disabled 分支（`:229`）不带粗体 | `NavMenuItem.vue:192-195` 的 `.is-current` 固定 `font-weight: 700`；`:214-222` 的 `.is-disabled` 没有重置字重；模板 `:108-114` 可同时挂两个类 | “当前但禁用”的栏目显示为 700，参考为 500；状态层级看起来仍偏向“当前”。常规的单一 current / disabled 不受影响 | 轻微 |

##### 需浏览器确认

- **快速开关时的淡出接续**：参考用 `transition-opacity`（`NavMenu.tsx:92-94`），当前用 `@keyframes ef-nav-menu-in/out`（`NavMenu.vue:181-202`）。两者时长和缓动相同；但打开动画未走完就关闭时，关键帧动画可能从底值（不透明）重新起算，理论上会先闪到全不透明再淡出，参考的 transition 会从当前透明度接续。需实际快速点开/关闭录屏确认。
- **背景滚动与滚动条**：静态已确认当前没有锁 body（见差距 2），但 Windows 上滚动条是否留在菜单右侧、滚轮停在标题栏/巨字区是否真的带动页面、iOS 上是否穿透，需要实机确认；这决定该条是“中等”还是“轻微”。
- **暗色面板里的菜单配色**：演示站把同一份 `NavMenu` 渲染在亮/暗两个局部主题面板里（`playground/App.vue:158-170`）；点暗面板里的打开钮，确认 Teleport 到 body 的菜单是否仍是根主题的亮色。这是差距 1 最直接的实机证据，也顺带确认同一页两个实例各自独立开合。
- **高对比模式**：当前巨字保留（`NavMenu.vue:330-332`）且每个栏目有 1px `ButtonText` 边框（`NavMenuItem.vue:295-314`）；参考巨字被 `forced-colors:hidden` 去掉、栏目没有额外边框。实际 Windows 高对比下巨字是否变成实心块、边框是否让菜单显得过密，需截图。
- **窄屏与长标题**：320px 宽、品牌 + 长标题、`tools` 多个按钮换行、footer 两个 `NavAction` 时，标题截断和工具带高度需实测；参考与当前的尺寸类一致，预计无差异。
- **焦点归还**：参考单测明确验证 `Esc` 后焦点回到菜单钮（`NavMenu.test.tsx:80-93`）；当前代码走 reka-ui 的默认归还路径，但单测只验证受控 `update:open`（`NavMenu.test.ts:102-113`），没有断言焦点。需浏览器或补测确认。

##### 复核

- **已检查的变体/状态**：有/无 trigger、`open` / `defaultOpen` / 受控、`title` 与 `#title`、`brand`、`#tools`、`#footer`、`ghost`、当前项、禁用项、`current+disabled`、`closeOnClick`、链接/按钮/`as` 路由链接、`Esc`、关闭钮、点栏目关闭、首项自动聚焦、开/关层动效、栏目 100–350ms 错峰入场、`prefers-reduced-motion`、`forced-colors`、portal 主题、背景滚动。
- **关键尺寸/排版抽查一致**：标题栏 3.5rem / 横向 1rem / 间距 0.5rem / 下边线 1px（参考 `NavMenu.tsx:99`，当前 `NavMenu.vue:206-215`）；列表 1rem 内边距 + 0.25rem 间距（参考 `:123`，当前 `:253-258`）；栏目 3.5rem 高、1rem 横向内边距、0.75rem 间距、1rem/500 字（参考 `:226`，当前 `NavMenuItem.vue:164-174`）；图标盒 1.5rem、SVG 1.25rem、分隔线 1px×1.25rem、箭头 16px（参考 `:255-274`，当前 `:226-268`）；工具带 1rem 外边距、0.25rem 内边距/间距、`surface-muted`（参考 `:127-131`，当前 `:260-267`）；footer 1rem 内边距、0.5rem 间距（参考 `:151-157`，当前 `:305-311`）；巨字 `clamp(5rem, 10.4vw, 12.5rem)`、1.5px 描边、左 1rem、下移 25%（参考 `theme.css:337-339`、`GhostText.tsx:41`、`NavMenu.tsx:141-147`，当前 `NavMenu.vue:287-303`）。
- **状态/ARIA 抽查一致**：current 黄底 + 700 + 左缘 0.25rem 墨条 + `aria-current="page"`；禁用链接去 `href`、保留 `role="link"` + `aria-disabled="true"`；禁用按钮原生 `disabled`；图标/分隔线/箭头 `aria-hidden` 且颜色跟随状态（参考 `NavMenu.tsx:230-249,280-304`，当前 `NavMenuItem.vue:95-99,116-123,192-222,270-291`）。
- **动效抽查一致**：面板 200ms `ease`；栏目 `ef-shift-in` 300ms `ease-out both`，起点 `translateX(-8px)`，延迟 100/150/200/250/300/350ms，第 6 项起并齐（参考 `NavMenu.tsx:92-94,170-174`、`theme.css:412,588-593`，当前 `NavMenu.vue:181-202`、`NavMenuItem.vue:132-160`、`_tokens.scss:311-320,425-430`）。
- **未覆盖**：真实浏览器像素、主题、滚动、高对比、iOS；`NavMenuItem` 自身的附加属性落点、图标 API 形态和 demo 文案（已归 `reports/navigation/NavMenuItem.md`）；原生自定义元素包装下的晚到插槽时序；页面主题在菜单打开期间被切换的行为（两端都没有专门的动态同步逻辑）。


</details>

<a id="audit-navigation-navmenuitem"></a>

### navigation / NavMenuItem

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/navigation/NavMenuItem.md`

<details>
<summary>展开 NavMenuItem 的完整审计</summary>

#### NavMenuItem

##### 结论
- 参考对应：`packages/ui/src/components/nav-menu/NavMenu.tsx` 中的 `NavMenuItem`（199–307）。该组件没有独立 story / browser-check，语境取自 `TopBar.stories.tsx:60–104`、`DispatchPage.stories.tsx:710–719` 和 `NavMenu.test.tsx`。
- 总体差距：轻微。
- 一句话：默认视觉、尺寸、颜色状态、入场动效、焦点和 ARIA 基本逐项对齐；只剩 disabled+current 字重、附加属性落点、图标 API 形态和演示文案四处轻微差异，没有会破坏常规菜单观感的缺口。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | `current` 与 `disabled` 同时为真时，当前项仍然是粗体 | `NavMenu.tsx:226–243` 先判断 `disabled`：基础行是 `font-medium`（226），`font-bold` 只在 current 分支（233），disabled 分支（229）不含粗体。参考组件的状态优先级是 disabled > current | `NavMenuItem.vue:192–195` 的 `.is-current` 固定 `font-weight: 700`；`:214–222` 的 `.is-disabled` 没有重置字重；模板 `:108–114` 在 current 与 disabled 同时为真时同时挂两个类 | “当前但禁用”的栏目显示为 700，参考为 500；状态层级看起来仍偏向“当前”。常规的单一状态不受影响 | 轻微 |
| 2 | 额外属性挂载的元素不同：参考挂在 `<li>`，当前挂在可点的 `<a>/<button>` | `NavMenu.tsx:195–196` 的 Props 继承 `ComponentProps<"li">`，`:211` 解构，`:279` 把 `...props` 展开到 `<li>` | `NavMenuItem.vue:54–60` 只把 `class/style` 留在 `<li>`，其余 attrs 合并进 `controlProps`；`:104–107` 绑定到控件。`NavMenuItem.test.ts:60–69` 明确固定了这一行为 | `id`、`data-*`、`aria-*`、`tabindex` 等属性的落点与参考不同。依赖 `<li>` 的 CSS、测试或 ARIA 关系会失效；例如 `aria-describedby` 会从列表项移到按钮/链接 | 轻微 |
| 3 | 图标入口是 prop 还是 slot | `NavMenu.tsx:176–193` 定义 `icon?: ReactNode`，`:253–271` 用 `icon &&` 同时条件渲染图标盒和分隔线；`TopBar.stories.tsx:92–101` 使用 `icon={<Icon />}` | `NavMenuItem.vue:7–19` 的公开 Props 没有 `icon`，只有 `#icon` 槽（用法 `:34–36`，渲染 `:116–118`）；分隔线由 `:empty` 规则隐藏（`:248–255`） | 视觉能力等价，属于 Vue 化的 API 形态差异。但按参考写法直接传 `icon` 不会渲染图标，该属性会作为普通 attr 透传到控件；迁移时存在静默失效成本 | 轻微（非视觉） |
| 4 | 演示声称“不关菜单”，但没有配置 `closeOnClick` | `NavMenu.test.tsx:144–156` 明确用 `closeOnClick={false}` 验证；参考默认值见 `NavMenu.tsx:203` | `NavMenuItem.demo.vue:30` 文案为“切换语言（不关菜单）”，却没有传 `:close-on-click="false"`；当前默认值是 true（`NavMenuItem.vue:44–48`），关闭逻辑在 `:78`。demo 不在 `NavMenu` 内（注入默认空函数，`:52`），所以实际看不出问题 | 示例与真实菜单行为不符：把这段用法复制进 `NavMenu` 会关闭菜单，且没有演示到 `closeOnClick=false` 这一交互 | 轻微 |

##### 需浏览器确认
- **高对比模式（forced-colors）**：当前 `NavMenuItem.vue:295–313` 给每个控件加 1px `ButtonText` 边框，并把 current 映射为 `Highlight/HighlightText`；参考 `NavMenu.tsx` 没有 forced-colors 分支。差异在静态代码中确定存在，但实际 Windows 高对比下的视觉强弱需实机截图；这看起来是有意的可访问性增强，不一定是回归。
- **当前项焦点环**：参考 `NavMenu.tsx:235–238` 为 2px、offset -4px、`on-action` 色；当前 `NavMenuItem.vue:207–211` 覆盖 mixin 后数值一致。黄底上的实际可见度、以及暗色主题里与页面边缘的分离感，需浏览器截图确认。
- **独立使用时的行高**：参考项自带 `text-base`（行高 1.6，`theme.css:321–322`）；当前只设 `font-size`（`NavMenuItem.vue:173`），独立于 `NavMenu` 时继承 reset 的 1.5。因高度固定 3.5rem 且标签单行截断，预计无可见差异，仍建议在 demo 单独特写中确认。
- **重新打开菜单时入场是否重播**：当前依赖 reka-ui `DialogContent` 关闭时卸载，参考依赖 Base UI Dialog 的同样行为。代码层默认一致，但实际重播效果需浏览器点开/关闭确认。

##### 复核
- **已检查的变体/状态**：`href` 链接、无 `href` 按钮、`as` 路由链接组件、`current`、`disabled`、`current+disabled`、有/无 `#icon`、长标签截断、`target/rel`、`closeOnClick`、100–350ms 错峰入场、`focus-visible` 内环、forced-colors。
- **关键项抽查一致**：
  - 尺寸/排版：`h-14` 3.5rem、`px-4` 1rem、`gap-3` 0.75rem、`text-base` 1rem、`font-medium` 500（参考 `NavMenu.tsx:226`；当前 `NavMenuItem.vue:168–174`）。
  - 图标/箭头：图标盒 1.5rem、SVG 1.25rem、分隔线 1px × 1.25rem、箭头 16px 且不收缩（参考 `NavMenu.tsx:253–274`；当前 `:226–268`）。
  - 状态：current 黄底 + 700 + 左缘 0.25rem 墨条；disabled 用 sunken/disabled 墨色；图标、分隔线、箭头跟随状态（参考 `NavMenu.tsx:230–249`；当前 `:192–222, 270–291`）。
  - 动效：`ef-shift-in` 300ms ease-out both，起点 `translateX(-8px)`，延迟 100/150/200/250/300/350ms（参考 `NavMenu.tsx:170–174` 与 `theme.css:412, 588–593`；当前 `NavMenuItem.vue:132–160` 与 `_tokens.scss:311, 314, 320, 425–430`）。
  - 焦点/ARIA：普通项 2px / -2px 内环，current 项 -4px；`aria-current="page"`、禁用链接 `role="link"` + `aria-disabled="true"`、原生按钮 `disabled`、图标和分隔线 `aria-hidden`（参考 `NavMenu.tsx:235–238, 245–249, 280–304`；当前 `:180, 207–211, 95–99, 116–119`）。
- **未覆盖**：没有专门的 story 或 browser-check；当前单测未覆盖 `closeOnClick` 的真实关闭、动画延迟、焦点环（参考 `NavMenu.test.tsx:56–78, 80–93, 144–156` 有覆盖）；RTL（两端都硬编码 `left`/`text-align:left`）；真实高对比截图。


</details>

<a id="audit-navigation-pageheader"></a>

### navigation / PageHeader

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 9 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/navigation/PageHeader.md`

<details>
<summary>展开 PageHeader 的完整审计</summary>

#### PageHeader

##### 结论
- 参考对应：`packages/ui/src/components/page-header/PageHeader.tsx` 的 `PageHeader`（`PageHeaderBack` 在清单里是独立条目，本报告只核对页头给返回格预留的 40/48px 位置）；故事 `apps/docs/stories/PageHeader.stories.tsx`；浏览器检查 `apps/docs/browser-checks/pageheader.check.ts`，动效另见 `motion.check.ts:1180-1263`。
- 总体差距：轻微
- 一句话：尺寸、间距、颜色、容器查询、吸顶和入场节奏基本 1:1；实质差异只有微文字行/说明的行高、微文字行的等宽数字，以及 Vue 侧用字符串 props + 插槽替代 ReactNode props 的 API 形状，另有吸顶 `top` 的覆盖路径和演示覆盖不足。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | `meta` / `description` 没有锁行高，默认继承 1.5，比参考松 | `styles/theme.css:317-320`：`--text-xs--line-height: 1.25`、`--text-sm--line-height: 1.4`；`PageHeader.tsx:87` 用 `font-tech text-xs`，`:118` 用 `text-sm` | `PageHeader.vue:152-156` 的 `.ef-page-header__meta` 只设 `font-family` / `font-size` / `color`；`:198-202` 的 `.ef-page-header__description` 只设 `max-width` / `font-size` / `color`；`styles/_reset.scss:15-16` 全局 `line-height: 1.5`；构建产物 `.ef-page-header__meta[data-v-6ae44cb1]` 与 `.ef-page-header__description[data-v-6ae44cb1]` 都没有 `line-height` | 微文字行框高 18px，参考 15px；说明行框高 21px，参考 19.6px。单行说明时页头整体约高 4.4px，多行说明每行再多 1.4px，字距和纵向密度比参考松 | 轻微 |
| 2 | `font-tech` 少了 `tnum`，微文字里的数字不是等宽字形 | `styles/theme.css:306-307`：`--font-tech: "Space Grotesk", …` 且 `--font-tech--font-feature-settings: "tnum" 1`；`PageHeader.tsx:87` 使用 `font-tech`，Tailwind 的 font-family 工具类会带出该 feature setting | `styles/_tokens.scss:279` 只定义 `--ef-font-tech` 的字族；`PageHeader.vue:153` 只引用这个字族；组件内没有 `font-feature-settings`，也没有 `font-variant-numeric`；`dist/styles.css` 的 `.ef-page-header__meta` 同样只有 `font-family` | `// ARCHIVE　共 128 条`、日期等数字用比例字形；单行不明显，但数字变化时字宽会轻微跳动，和参考的等宽数字不一致 | 轻微 |
| 3 | ReactNode props 改成字符串 props + 插槽；`breadcrumb` 没有同名 prop | `PageHeader.tsx:7-33`：`title` / `meta` / `description` / `breadcrumb` / `back` / `actions` / `children` 都是 ReactNode；`PageHeader.stories.tsx:41-54` 直接传面包屑和按钮，`:131-150` 传 `Tabs`，`:152-176` 在标题里塞 `Tag`、在 children 里放 `Stat` | `PageHeader.vue:7-22` 只声明 `title` / `meta` / `description: string` 和布尔/层级 props；`breadcrumb` / `back` / `actions` / `children` 只能走 slot（`:92`、`:100`、`:110`、`:114`）；没有 `breadcrumb` prop | 用插槽可以做到同样的视觉；但按参考的 prop 写法移植时，`:breadcrumb` / `:actions` 会落成 header 上的普通 attribute，富文本标题必须改 `#title`；Vue TSX/声明式 API 和参考不一致，模板用户不受影响 | 轻微（API） |
| 4 | `meta=""` / `description=""` 仍算“有”，入场延迟和参考不同 | `PageHeader.tsx:68`：`const first = meta ? 1 : 0`；`:84` 是 `{meta && …}`；`:115` 是 `{description && …}`，空字符串既不渲染也不参与延迟 | `PageHeader.vue:57-59`：`hasMeta = meta !== undefined \|\| Boolean(slots.meta)`；`:95`、`:106` 总是渲染 `<p>`；`:67-78` 按 `hasMeta` 决定 `--delay-1/2`；空 `<p>` 由 `:empty` 隐藏（`:213-218`） | `meta=""` 时参考标题不延迟、说明 100ms；当前标题 100ms、说明 200ms。空的 `#meta` 插槽也会把标题推后 100ms。没有布局差异，只在空值/空插槽时有节奏差 | 轻微（边界） |
| 5 | `PageHeaderProps` 没有继承 `<header>` 的原生属性 | `PageHeader.tsx:7`：`Omit<ComponentProps<"header">, "title">`；`PageHeader.test.tsx:72-80` 验证 `id`、`className` 等属性落到 header 上 | `PageHeader.vue:7-22` 是自定义业务类型，没有 `HTMLAttributes` / `ComponentProps<"header">`；组件未设 `inheritAttrs: false`，运行时 Vue 的 attr fallthrough 仍会把 `id`、`aria-*`、`data-*` 挂到 `<header>` | 运行时 ARIA、id、data-* 都可用；但 TSX/类型消费方无法类型安全地给 header 加 `aria-label`、`id`，会报类型错误。默认视觉不受影响 | 轻微（类型） |
| 6 | 吸顶 `top` 不能像参考那样用普通 class 覆盖 | `PageHeader.tsx:26-27` 文档写明“上面还有吸顶的顶栏时用 className 改 top”；`:78` 默认 `sticky top-0`；`lib/cn.ts` 用 tailwind-merge，后传的 `top-14` 会替换 `top-0`；`PageHeader.test.tsx:72-80` 正是这样断言 | `PageHeader.vue:134-138` 在 scoped `.ef-page-header--sticky` 里写 `top: var(--ef-page-header-top, 0)`；`dist/styles.css` 的选择器是 `.ef-page-header--sticky[data-v-6ae44cb1]`，特异性 (0,2,0)，高于消费者普通 `.top-14` 的 (0,1,0)；只有内联 `style` 或设置 `--ef-page-header-top` 才能改 | 页头上方还有 56px 吸顶栏时，照参考写 `class="top-14"` 不生效，页头会贴到滚动容器顶部并被顶栏盖住；需要知道私有 CSS 变量或改用内联 style | 轻微 |
| 7 | 空槽位保留 DOM 壳，参考直接不渲染 | `PageHeader.tsx:84-92`、`:101-105`、`:127-134` 都是条件渲染；`PageHeader.test.tsx:55-59` 断言没有 `[data-actions]`、没有 `<p>` | `PageHeader.vue:95-110` 的 meta / description / back / actions 容器始终在 DOM；`:213-218` 用 `:empty { display: none }` 隐藏；`PageHeader.test.ts:65-71` 明确断言空壳还在，文件注释说明这是为了原生自定义元素晚到的插槽 | 默认视觉无差；但 DOM 里始终有 `.ef-page-header__meta/description/back/actions`，会影响 `:has()` / `:empty` / 测试查询。原生 Web Component 下这是有意取舍 | 轻微（有意差异） |
| 8 | 演示里的面包屑/页签是手写，统计和返回变体没有演示 | `PageHeader.stories.tsx:41-47` 用 `Breadcrumb`；`:131-150` 用 `Tabs/TabList/Tab`；`:152-176` 用 `Tag` + `Stat`；`:194-231` 演示按钮/链接/路由链接/禁用/带字返回；`:263-284` 的窄容器演示也带面包屑 | `PageHeader.demo.vue:7-9` 只 import Button / PageHeader / PageHeaderBack；`:24-32` 手写 `<nav class="crumbs">`；`:81-86` 手写 `role="tablist"` 按钮；没有 `WithStats` 的 Tag/Stat 行，也没有返回的多种形态；窄容器演示没有面包屑 | 演示站里页签的键盘行为（方向键、roving tabindex、`aria-controls`）和面包屑视觉不是库组件；统计行、返回变体无法在演示里看。PageHeader 本身只负责插槽，不影响组件默认视觉 | 轻微（仅演示） |
| 9 | 吸顶演示的滚动容器没有焦点环 | `PageHeader.stories.tsx:238-244` 的 scroller 带 `focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus` | `PageHeader.demo.vue:128` 只有 `tabindex="0" role="region" aria-label="正文"`；`:198` 的 `.frame` 没有 `:focus-visible` 样式 | 键盘 Tab 到滚动区时看不到焦点位置，参考演示有 2px outline | 轻微（仅演示） |

##### 需浏览器确认
- 行高差异在真实字体下的观感：静态值已确定（meta 15px vs 18px、说明 19.6px vs 21px），但页头总高度和多行说明的密度需要截图对比。
- `Space Grotesk` 在本机是否真的按默认比例字形渲染；`tnum` 缺失造成的数字宽度差需要实际渲染确认。
- 吸顶 `top` 的 class 覆盖：构建产物已确认 scoped 选择器 (0,2,0)，仍需在真实消费页面确认普通 `.top-14` 确实被压过、`--ef-page-header-top` / 内联 style 能正常生效。
- 原生 `<ef-page-header>` 的命名插槽晚到时，`:empty` 隐藏空壳和入场延迟是否仍按预期工作（light DOM、无 shadow root）。
- 窄容器 232px 下行动区折行、长标题折行、返回格与标题第一行/行动区按钮的像素对齐；静态 CSS 与参考一致，但需截图确认字体差异没有把标题挤成意外行数。
- 演示里的手写面包屑/页签与参考 `Breadcrumb` / `Tabs` 的视觉和键盘差异；吸顶演示的滚动容器焦点环。

##### 复核
- 已检查的变体/状态：默认；`meta` + `title` + `description`；`level` 1/2/3；`divider`；`sticky`；`animate` 开/关；无 `meta` 时从标题起；空槽位；宽容器与 28rem 以下的窄容器；长标题折行；返回格 40px（窄）/48px（宽）；行动区 40px/48px 和折行；`data-sticky` / `data-actions`；槽位顺序、`title` 插槽优先；forced-colors；`prefers-reduced-motion`；亮/暗/反色令牌映射；header/heading 原生语义。
- 无差距项：标题字号 2rem→2.5rem、行高 40px→48px、字重 700；`meta` 12px / `description` 14px 的字号；各层 16px 间距、行动区按钮间 8px、说明 65ch；分隔线 1px + 24px 下边距；吸顶实底、底线、`z-index: var(--ef-z-float)`、上下 16px；入场 300ms `ease-out`、左移 8px、0/100/200ms 三拍，返回格和行动区不参加，sticky / `animate=false` 不播；箭头 20px、路径 `M20 12H5M11 5l-7 7 7 7`、40px 方块、4px 圆角、`control` 底 + `neutral-700` 斜纹、hover `neutral-600`、active `control-pressed`、焦点环 2px（返回方块属 PageHeaderBack 条目，这里只核对预留格尺寸）。
- 未覆盖：真实浏览器渲染和截图；PageHeaderBack 的按钮/链接/路由链接/禁用/带字返回细节（清单中单独条目）；原生 Web Component 运行时；RTL；200% 缩放；Safari/Firefox 的 container query + sticky 组合；读屏实测；打印样式。


</details>

<a id="audit-navigation-pageheaderback"></a>

### navigation / PageHeaderBack

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/navigation/PageHeaderBack.md`

<details>
<summary>展开 PageHeaderBack 的完整审计</summary>

#### PageHeaderBack

##### 结论
- 参考对应：`packages/ui/src/components/page-header/PageHeader.tsx` 的 `PageHeaderBack`（`162-217`），父组件 `PageHeader`（`50-140`）；故事 `apps/docs/stories/PageHeader.stories.tsx` 的 `WithBack` / `Back` / `Narrow`（`62-79`、`194-231`、`263-285`）；浏览器检查 `apps/docs/browser-checks/pageheader.check.ts`（`56-162`）；规格 `docs/design/components/navigation.md`（`416-417`）。
- 总体差距：轻微（主路径视觉、交互、ARIA 已对齐；仅有 2 处实现差异和 1 处集成边界待确认）。
- 一句话：40px 深灰斜纹方块、4px 圆角、20px 左箭头、悬停/按下/禁用、2px 焦点环、按钮/链接/禁用语义都与参考一致；差距只在 `type` 可被覆盖、过渡属性范围，以及自定义链接根属性的合并方式。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | `type` 暴露给使用方，可渲染成 `submit` / `reset`；参考把 `type` 从按钮属性里剔除并固定为 `button` | `PageHeader.tsx:155-156`：`Omit<ComponentProps<"button">, keyof BackOwnProps \| "type" \| "children">`；`206-208`：`type="button"` 硬编码 | `PageHeaderBack.vue:17` 声明 `type?: "button" \| "submit" \| "reset"`；`36` 默认 `type: "button"`；`62-64` 仅在 `tag === "button"` 时透传 | 默认无影响；在 `<form>` 里显式传 `type="submit"` 时返回方块会提交表单，参考不会。类型层也不再提供“只能是 button”的护栏 | 轻微 |
| 2 | 过渡属性范围比参考窄：当前只过渡 `background-color` 和 `color`，参考的 `transition-colors` 还覆盖 `border-color`、`outline-color`、`text-decoration-color`、`fill`、`stroke` | `PageHeader.tsx:175`：`transition-colors duration-(--duration-fast) ease-standard`；`theme.css:365-369`：`--duration-fast: 200ms`、`--ease-standard: ease` | `PageHeaderBack.vue:100-102`：`transition: background-color var(--ef-duration-fast) var(--ef-ease-standard), color var(--ef-duration-fast) var(--ef-ease-standard)`；`_tokens.scss:309-313` 的 200ms / ease 与参考一致 | 内置的悬停/按下只改底色，肉眼无差别；键盘焦点环出现时，参考会从当前 `outline-color` 补间到 `focus` 色，当前是瞬间切换；使用方若在自己的 class 里改边框/描边，也不会有 200ms 过渡 | 轻微 |
| 3 | 自定义 `as` 链接的根类名、`data-page-header-back`、ARIA 和禁用样式依赖 Vue 的 attrs 透传；参考用 `LinkElement` 的 `useRender` 把 props 强制合并到实际渲染元素 | `PageHeader.tsx:185-202` 走 `LinkElement`；`link-element/LinkElement.tsx:18-24`：`useRender({ render, props: render ? defined(props) : props, ... })`，类名、状态属性、ARIA 和事件由控件算好再合并 | `PageHeaderBack.vue:77-85` 把 `class` / `data-page-header-back` 放在 `<component :is="tag">` 上；`60-74` 只把 `aria-label`、`href`、`role`、`aria-disabled` 等放进 `v-bind` | 常见路由链接组件（`inheritAttrs` 默认 true，或手动转发 attrs）会正常接收，默认无影响；若链接组件设了 `inheritAttrs: false` 且不展开 attrs，方块会丢掉 `ef-page-header-back` / `is-disabled` 样式、`aria-label` / `role` / `aria-disabled` 和 `data-page-header-back` 钩子 | 轻微（需按实际路由库确认） |

##### 对照矩阵（已确认一致）
| 项 | 参考 | 当前 | 结果 |
|---|---|---|---|
| 尺寸 / 圆角 | `PageHeader.tsx:174` `size-10`、`rounded-sm`；`theme.css:347-349` `--radius-sm: 4px` | `PageHeaderBack.vue:94-99` `2.5rem × 2.5rem`、`--ef-radius-sm`；`_tokens.scss:298` 4px | 40px 见方、4px 圆角，完全一致；浏览器检查 `pageheader.check.ts:61-65` 也要求 `[40, 40]` |
| 底色 / 斜纹 | `PageHeader.tsx:180` `hatch hatch-mid bg-control`；`utilities.css:13-26` 中档 `neutral-700`、1.5px、`--hatch-size: 6px` | `PageHeaderBack.vue:106-109` `--ef-control` + `@include hatch(var(--ef-neutral-700), 1.5px)`；`_mixins.scss:89-95`、`_tokens.scss:326` | `#383838` 底叠 `#484848` 1.5px / 6px 斜纹；亮暗主题都用同一个 `control`，不随主题翻转，和参考注释 `179-180` 一致 |
| 阴影 | `PageHeader.tsx:180` `shadow-xs`；`theme.css:354` `0 0 4px rgb(0 0 0 / 0.25)` | `PageHeaderBack.vue:108` `var(--ef-shadow-xs)`；`_tokens.scss:302` 同值 | 一致 |
| 图标 | `PageHeader.tsx:183` `<ArrowLeft size={20} />`；`icons/createIcon.tsx:15-26` 24 格、2px、平头、尖角、`aria-hidden`、`focusable=false` | `PageHeaderBack.vue:84` `<ArrowLeft :size="20" />`；`icons/ArrowLeft.ts:4-5` 同一 path；`icons/create-icon.ts:31-47` 同一套 SVG 属性 | 直箭头、20px、2px 线宽、平头端点、尖角；图形与参考同一 `M20 12H5M11 5l-7 7 7 7` |
| 悬停 | `PageHeader.tsx:180` `hover:bg-neutral-600`；`theme.css:260` `#626262` | `PageHeaderBack.vue:111-113` `--ef-neutral-600`；`_tokens.scss:242` `#626262` | 一致；浏览器检查 `pageheader.check.ts:113-131` 要求悬停换成 `neutral-600` |
| 按下 | `PageHeader.tsx:180` `active:bg-control-pressed`；`theme.css:55` `#282828` | `PageHeaderBack.vue:115-117` `--ef-control-pressed`；`_tokens.scss:54` `#282828` | 一致 |
| 禁用 | `PageHeader.tsx:177-180` 仅 `cursor-not-allowed bg-disabled text-on-disabled`，不带斜纹和阴影；`theme.css:69-70`、`144-145` | `PageHeaderBack.vue:120-126` 禁用底色、去斜纹、去阴影、`cursor: not-allowed`；`_tokens.scss:64-65`、`142-143` | 亮色 `#b3b3b3` 底 / `#626262` 字，暗色 `#282828` 底 / `#626262` 字；与参考一致 |
| 焦点 | `PageHeader.tsx:176` `focusRing`；`lib/focus-ring.ts:1-3` 2px `focus` 色、偏移 2px | `PageHeaderBack.vue:103` `@include focus-ring`；`_mixins.scss:10-16` | 2px 实线、外扩 2px，键盘聚焦才出现；参考浏览器检查 `133-147` 要求 `outline-style: solid`、`outline-width: 2px` |
| 过渡 | `PageHeader.tsx:175` 200ms `ease` | `PageHeaderBack.vue:100-102` 200ms `ease`；`_tokens.scss:309-313` | 时长与缓动一致；“属性范围”差异见上表第 2 条 |
| 主题切换 | `PageHeader.tsx:179-180` 注释明确“不随主题翻转”，仍用 `bg-control` | `PageHeaderBack.vue:105-109` 注释与取值同义，`--ef-control` 在亮暗主题都是 `#383838`（`_tokens.scss:52`、`132`） | 一致；暗色下仍是同一块深灰，浏览器检查 `125-130` 专门验证 |
| 交互：按钮 / 链接 | `PageHeader.tsx:185-202` 有 `href` 或 `render` 走链接；否则 `205-217` 按钮；默认 `type="button"`、`aria-label="返回"` | `PageHeaderBack.vue:41-44` `href` / `as` 判链接；`33-37` 默认 `ariaLabel="返回"`、`type="button"`；`84` 同一图标 | 默认按钮、传 `href` 或 `as` 即链接；`PageHeader.test.ts` 与 `PageHeaderBack.test.ts:34-51` 覆盖 |
| 交互：禁用链接 | `PageHeader.tsx:190-196` 去掉 `href`、`role="link"`、`aria-disabled="true"`、点击 `preventDefault` | `PageHeaderBack.vue:47-49` 禁用的 `href` 置空；`70-72` 加 `role` / `aria-disabled`；`51-57` `preventDefault` | 一致；普通 `href` 链接禁用后没有 `href`，不可 Tab 到，读屏仍读“不可用链接”，与参考测试 `192-197` 一致。自定义 `as` 若自身保留导航地址，仍可能被聚焦，但点击被拦截，和参考 `render` 的边界相同 |
| ARIA | `PageHeader.tsx:163` 默认 `"返回"`；`193` 链接也带名称；`icons/createIcon.tsx:24-25` 图标隐藏 | `PageHeaderBack.vue:33-37`、`60-74`；`create-icon.ts:42-43`；`PageHeaderBack.test.ts:75-78` | 可访问名称正确、SVG `aria-hidden="true"`；`data-page-header-back` 两处都有（参考 `197` / `212`，当前 `82`） |
| 父级排版 | `PageHeader.tsx:96-105` 返回格 `h-10`，`@md` 时 `h-12`，与标题组 `gap-4`；`pageheader.check.ts:61-80` 要求 40px、与标题第一行居中对齐、和标题间 16px | `PageHeader.vue:167-181` 返回格 2.5rem，`222-235` 容器 ≥28rem 时 3rem；`172` `gap: 1rem` | 40px 方块在 40/48px 的返回格内居中，与标题第一行对齐，间距 16px；与参考父级一致 |
| 高对比模式 | 参考 `PageHeaderBack` 无额外 forced-colors 规则 | `PageHeaderBack.vue:128-137` 额外加 1px `ButtonText` 边框，禁用改 `GrayText` | 当前是增强项，不是缺失；需浏览器确认实际观感 |

##### 需浏览器截图确认
- 40px 方块在宽容器（≥28rem，返回格 48px）和窄容器（返回格 40px）中，是否始终与标题第一行视觉居中；`pageheader.check.ts:61-80` 的静态断言本次未运行。
- 斜纹在 40px 方块内的实际密度、摩尔纹和 `#383838` / `#484848` 对比，亮色与暗色各看一眼；静态令牌已对上，但最终像素受缩放和渲染影响。
- `focus-visible` 的 2px 外环在页头的 16px 间距内是否被相邻标题或容器裁切；静态 `outline-offset: 2px` 与父级 `overflow` 均正常，仍需截图确认。
- 悬停 → `#626262`、按下 → `#282828` 的 200ms 过渡观感；以及暗色主题下返回方块保持 `#383838` 不翻色。
- 自定义 `as` 使用真实路由链接组件时，`ef-page-header-back`、`is-disabled`、`data-page-header-back` 是否实际落在最终 `<a>` 上；这取决于该组件的 `inheritAttrs` / attrs 转发策略。
- 强制色模式（Windows 高对比）下，额外加的 1px `ButtonText` 边框和 `GrayText` 禁用态是否与参考的“无边框”观感差异过大。

##### 复核
- 已检查的变体/状态：按钮、`href` 链接、`as` 路由链接、禁用按钮、禁用链接；默认与自定义 `aria-label`；rest / hover / active / disabled；亮色、暗色、forced-colors；键盘 Tab 顺序与 Enter；图标、尺寸、圆角、阴影、斜纹、过渡、焦点环；父组件中的 40/48px 返回格与 16px 间距；参考故事 `WithBack` / `Back` / `Narrow` 与浏览器检查 `pageheader.check.ts` 的返回方块部分。
- 已确认对齐：40px 见方、4px 圆角、`#383838` 底叠 `#484848` 1.5px 斜纹、白色 20px 左箭头、`#626262` 悬停、`#282828` 按下、禁用底色/字色与无斜纹无阴影、2px/2px 焦点环、默认名称“返回”、图标 `aria-hidden`、链接形态去 `href` + `role="link"` + `aria-disabled="true"`、按钮默认 `type="button"`、`data-page-header-back` 钩子、亮暗主题不翻色。以上均有参考与当前行号对应，见“对照矩阵”。
- 未覆盖：真实浏览器截图与像素对比、Storybook 运行、`npm pack` 后的消费者验证；真实 `vue-router` / 自定义链接组件的 attrs 行为；RTL（参考未定义）；触屏和指针精度；参考浏览器检查本次未启动服务执行。


</details>

<a id="audit-navigation-pagination"></a>

### navigation / Pagination

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/navigation/Pagination.md`

<details>
<summary>展开 Pagination 的完整审计</summary>

#### Pagination

##### 结论
- 参考对应：`packages/ui/src/components/pagination/Pagination.tsx`、`packages/ui/src/components/pagination/index.ts`、`apps/docs/stories/Pagination.stories.tsx`；参考没有 `apps/docs/browser-checks/pagination.check.ts`。
- 总体差距：轻微。
- 一句话：结构、48/56px 条高、40/48px 方钮、斜纹、字体层级、补零、边界禁用、跳页、受控和 ARIA 都与参考逐项对齐；剩余差异集中在输入框的边界清理、越界内部值归一化、字体宽度轴声明和根级 `class` 覆盖能力。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 跳页输入在“清理后与旧值相同”时不会回写 DOM，非数字字符可短暂残留 | `Pagination.tsx:97-99` 每次 `onChange` 都调用 `setDraft`，输入框 `value={draft ?? pad(current)}`（`Pagination.tsx:148-149`）由 React 受控回写，非数字会被立即抹掉；`Pagination.test.tsx:146-152` 要求只收数字 | `Pagination.vue:98` 用 `displayValue` computed，`107-111` 只改 `draft`，`164` 用 `:value` 单向绑定；当 sanitize 结果与旧 `draft` 相同，Vue 不触发重渲染，DOM 里的字符不会被纠正（同项目 `Stepper.vue:173-180` 为此手动执行 `event.target.value = displayValue.value`） | 当前显示 `7` 时再键入 `a`，框里会暂时出现 `7a`，直到失焦或回车才恢复；`commitDraft` 用 `parseInt` 仍按 7 跳页，所以不会跳到错误页，但“只收数字”的即时效果不如参考 | 轻微（交互） |
| 2 | 受控/非受控的内部页码越界时，提交“当前显示页”不会归一化，也不发事件 | `Pagination.tsx:72-79` 只夹取显示值，`Pagination.tsx:88` 的 `go` 仍调用 `setPage`；`hooks/useControllableState.ts:20-26` 只在下一个值与原始值相同才跳过 | `Pagination.vue:74-85` 先把 `inner` 夹成 `current`，`target === current.value` 就直接 return；原始 `inner` 可能仍是 99 或 0 | `defaultPage=99, pageCount=4` 显示 04；在跳页框输入 4 时内部值仍是 99。之后把 `pageCount` 扩到 200，页码会跳回 99；参考会稳定在 4。受控 `page=99` 时同理，父组件收不到 `change(4)` | 轻微（边缘） |
| 3 | 页码字体没有显式声明 Archivo 的宽度轴 | `theme.css:303-304` 定义 `--font-display--font-variation-settings: "wdth" 125`；`Pagination.tsx:137` 用 `font-display` 类，页码和输入框都会带上 125% 宽度轴 | `Pagination.vue:241` 只设 `font-family: var(--ef-font-display)`；`_tokens.scss:277` 只声明字体栈，没有对应的 variation 设置；当前项目 `NavMenu.vue:300`、`GhostText.vue:51` 使用 display 字体时都手动补了 `font-variation-settings: "wdth" 125` | 使用 Google Fonts 当前的 expanded 静态字重时可能看不出；一旦消费者自托管 Archivo 变量字体或使用默认 100 宽度的文件，`01 / 12` 会比参考窄约 20%，输入框按 `ch` 计算的宽度也会偏窄，横向节奏对不上 | 轻微（排版，环境相关） |
| 4 | 消费者不能用 `class` 覆盖条高、底色等根样式；导出的 Props 也不含 nav 属性 | `Pagination.tsx:16-19` 的 Props 继承 `ComponentProps<"nav">`；`Pagination.tsx:115-123` 先铺基础类，最后用 `cn` 合并 `className`，`className` 可覆盖 `h-12`、`bg-surface-muted` 等 | `Pagination.vue:52` 设 `inheritAttrs: false`，`134-139` 先 `v-bind="$attrs"` 再绑定写死的 `:class`；scoped 规则 `198-222` 编译后带 `[data-v]`，单个工具类无法覆盖；`PaginationProps`（`5-22`）只有业务 prop，没有 nav 属性 | 运行时 `id`、`data-*`、`aria-*` 能透传；想用 `class="h-16"` 或 `class="bg-..."` 定制条高/底色时无效。参考 Story 没有直接使用这个能力，普通用法不受影响 | 轻微（开发者可见） |

##### 需浏览器确认

- 默认 Google Fonts 环境下，Archivo 的 `font-stretch: expanded` 是否已经让当前页码达到 125% 宽度；换用自托管变量字体后再对比 `01 / 12` 的字宽、`ch` 输入框宽度和参考截图。
- 禁用态方钮在亮色、`data-theme="dark"`、反色三种底色上是否仍保持 `surface-raised` 底和 `shadow-sm`。当前 CSS 明确覆盖了 IconButton 的禁用底，参考则靠 `cn` 的 tailwind-merge 让 `bg-surface-raised` 替换 `bg-surface-sunken`，静态结论一致，但需要截图确认实际层级。
- 224px 窄容器（参考 Story `Pagination.stories.tsx:66-73` 的 `w-56`）下页码回落到 16px、`007 / 128` 与输入框 `calc(2ch + 0.75rem)` 是否完整放进条内；当前演示站没有这个 Story，静态值一致但没看到缩窄后的实际排版。
- Windows 强制颜色模式下，条外框 1px、方钮 1px 边框，以及输入框多出的完整边框与参考“只有下划线”的观感差异。
- 200ms 的方钮底色/字色过渡和输入框底线过渡，在快速翻页、按住不放、失焦跳页时是否有跳变；静态只确认了时长为 `--ef-duration-fast: 200ms`、缓动为 `--ef-ease-standard: ease`。

##### 复核

- 已检查的变体/状态：`md` / `lg`，48/56px 条高，40/48px 方钮，`pageCount=1/4/12/128`，第一页/中间页/末页/单页，受控与非受控，`page=99` 越界，`defaultPage=3/6/12/99`，`jump` 初始值、回车、失焦、Esc、空值、非数字、越界，`prevLabel` / `nextLabel` / `jumpLabel` / `pageLabel` 自定义，导航 `aria-label` 覆盖，亮/暗/反色令牌，forced-colors 声明，ChevronLeft/Right 路径，焦点环、hover、active、disabled。
- 图标与尺寸：两侧都是 `24` 格、`2px` 描边、平头端点、尖角拐角；`md` 方钮 2.5rem + 1.25rem 图标，`lg` 方钮 3rem + 1.5rem 图标，与参考 `IconButton.tsx:23-29` 的 `size-10` / `size-12` 一致；斜纹均为 6px 格、1.9px 线、墨色 5%。
- 动效与切换：参考没有页码切换动画；当前也没有。两边只有 `200ms ease` 的方钮颜色过渡和输入框底线过渡，属性一致。
- ARIA：参考按钮只靠 `aria-label`；当前在按钮内额外放了 `sr-only` 文案（`Pagination.vue:148-149,190`），但 `IconButton` 的 `aria-label` 会透传到原生 `<button>`，可访问名称不会重复，属于冗余 DOM，不影响读屏。`aria-live="polite"` 的完整句子、`aria-hidden` 的可见页码和总页数均与参考一致。
- 未覆盖：参考没有 Pagination 的 browser-check，也没有现成截图基准；未启动演示站或浏览器，所以没有做真实渲染、窄容器和非 16px 根字号验证；没有进入 Windows 高对比模式；没有验证自托管 Archivo 变量字体；没有验证原生 Web Components 入口下的 `pageLabel` 函数属性和 `size` 字符串属性。
- 备注：参考 Story 有 `Narrow`（`w-56`），当前 `Pagination.demo.vue` 没有对应演示，导致容器查询的 16px 档没有可看的默认示例；当前额外提供 `update:page` / `change` 双事件和 `v-model:page`，参考只有 `onPageChange`，属于 Vue 适配，不算缺口。


</details>

<a id="audit-navigation-siderail"></a>

### navigation / SideRail

- 总体：**中等**
- 差距：1 严重 / 1 中等 / 2 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/navigation/SideRail.md`

<details>
<summary>展开 SideRail 的完整审计</summary>

#### SideRail

##### 结论
- 参考对应：`packages/ui/src/components/side-rail/SideRail.tsx`（React + Tailwind），故事 `apps/docs/stories/SideRail.stories.tsx`；清单没有 SideRail 的 browser-check。`SideRailItem` / `SideRailGroup` / `SideRailSub` 另有独立条目，本报告只把子项当作容器的插槽内容核对。
- 总体差距：中等
- 一句话：宽高、粘性、滚动区、边线/阴影、五段顺序、224↔64px 宽度过渡和分组/页脚排版基本 1:1；主要缺主行动块的 `NavAction` 布局上下文、消费者 class 无法覆盖根尺寸/定位，以及 `aria-label` 的必填契约和可交互演示。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | `#action` 槽没有向 `NavAction` 提供展开/收起的布局上下文 | `SideRail.tsx:142-149` 用 `NavActionContext.Provider` 按 `collapsed` 传 `stacked` / `block`；`NavAction.tsx:43-49` 定义 `block = h-12 w-full`、`stacked = min-h-24 w-12 flex-col`；`NavAction.tsx:69-71` 读取继承值 | `SideRail.vue:66-68` 只是 `<div class="ef-side-rail__action"><slot name="action" /></div>`，没有 `provide(navActionLayoutKey, …)`；`NavAction.vue:52-54` 注入不到值，回退 `inline`；`NavAction.vue:149-154` 的 `inline` 是 40px 高、内容宽，`156-173` 的 `block` / `stacked` 实际无法从侧轨触发 | 文档示例（`SideRail.vue:21`）把 `NavAction` 放进 `#action` 时：展开态是 40px 的内联小条而不是 48px 通栏；收起态仍是横排内联条，会横向溢出 64px 轨道，而不是参考的 48px 宽、至少 96px 高竖排块。当前演示用 `Button` / `IconButton` 绕开了这个问题（`SideRail.demo.vue:75-77`、`128-130`） | 严重 |
| 2 | 根节点的尺寸/定位写死在 scoped 样式里，消费者传 class 无法覆盖 | `SideRail.tsx:108-114` 用 `cn(… "h-dvh" …, collapsed ? "w-16" : "w-56", className)` 合并类名；`SideRail.test.tsx:196-201` 专门断言 `className="h-full"` 后节点有 `h-full`、不再有 `h-dvh`（Tailwind 冲突类被合并） | `SideRail.vue:73-92` 在 scoped `.ef-side-rail` 上直接写 `width: 14rem`、`height: 100dvh`、`position: sticky` 等；Vue scoped 选择器（`.ef-side-rail[data-v-*]`）特异性高于消费者的普通 `.h-full`、`.relative`。演示因此改用内联样式 `style="height: 100%; position: relative"`（`SideRail.demo.vue:34`、`89`） | 使用方无法按参考故事那样用 `class="h-full"` 把侧轨装进定高容器，也无法用 class 改宽度/定位；只能知道内情后改用内联 style，组合性和文档示例都变差 | 中等 |
| 3 | `aria-label` 不是必填契约，公开类型也没有继承 `<nav>` 原生属性 | `SideRail.tsx:63-65` 明确写成 `Omit<ComponentProps<"nav">, "aria-label"> & { "aria-label": string }`，导航名称是类型必填；`SideRail.test.tsx:42-46` 用 `getByRole("navigation", { name: "主导航" })` 锁定具名地标 | `SideRail.vue:3-6` 的 `SideRailProps` 只有 `collapsed?: boolean`；`SideRail.vue:41` 的 `label` 是可选读取；`SideRail.vue:55` 只是把 `aria-label` 原样绑回。运行时靠 Vue attrs 透传，漏传时不会报错 | 读屏用户可能在导航地标列表里遇到一个没有名字的“navigation”；TypeScript 使用方也失去参考的编译期护栏，`id` / `aria-*` / 事件等原生属性没有进入组件类型契约 | 轻微 |
| 4 | 演示缺少参考故事里的可切换展开/收起和路由链接场景 | `SideRail.stories.tsx:148-177` 的 `Toggling` 用按钮切换 `collapsed`，带 `aria-expanded` 和箭头旋转；`298-331` 的 `WithRouter` 演示 `render` 路由链接 | `SideRail.demo.vue:28-139` 只并排展示一个展开态和一个静态收起态，没有切换按钮、没有 `aria-expanded` 反馈，也没有 `:as` 路由链接示例 | 文档读者看不到 300ms 宽度过渡、品牌 compact 切换和展开/收起工具栏的真实联动，也无法验证 `as` 用法。组件本身支持受控 `collapsed`，属于演示覆盖缺口 | 轻微 |

##### 需浏览器确认
- 把参考故事的 `NavAction` 放进当前 `#action` 槽：展开态实际是否为 40px 内联条、收起态是否真的横向溢出 64px 轨道；静态 CSS 已指向该结果，仍需截图/录屏确认盒模型和裁切。
- 用普通 class（而不是内联 style）覆盖根节点 `height` / `width` / `position` 时，scoped 选择器是否在所有消费构建里都压过消费者样式；需在演示站临时加 class 验证一次。
- 224px ↔ 64px 的 300ms 宽度过渡中，长栏目文字、`tools` 的换行和行动块是否出现短暂溢出或折行；当前 action 缺布局上下文可能放大这个现象。
- 参考的 `sticky` 在定高预览框中与当前演示的 `position: relative` workaround 是否有视觉差异（粘顶 vs 随框滚动）。
- 收起态栏目名从侧轨右侧浮出的进场观感属于 `SideRailItem` 的独立条目，本报告未重复判定；容器联动上只需确认浮层不被侧轨滚动区裁切。

##### 复核
- 已检查的变体/状态：展开 / 收起；有品牌 / 无品牌；工具组为空 / 多个；行动块；页脚；分组展开 / 收起；二级就地列表 / 收起菜单；当前项 / 禁用项；定高预览框；`forced-colors` 容器规则。
- 已确认对齐：容器结构（`nav > brand + ul + tools + action + footer`）、`sticky top-0` + `h-dvh` + `z-nav`、224px / 64px 两档宽度、右侧 1px `line` 边线、`shadow-rail`、中间滚动区的 `flex-1 min-h-0` + `overflow-y-auto` + `overscroll-contain` + 8px 纵向内边距、品牌区 64px 高与展开 20px / 收起居中的内边距、工具组 12px 内边距 + 4px 间距 + 收起纵排居中、行动块 12px 内边距 + 收起居中、页脚 12px 内边距 + 4px 间距 + 顶部边线 + 12px 次级色文字、300ms `ease` 宽度过渡、根 `data-collapsed` 钩子、`shrink-0`。
- 已确认对齐的容器语义：`nav` 上的 `aria-label` 透传、栏目容器为 `ul`、分组为有名称的子 `ul`、行动块与页脚顺序；参考的 `brand` / `tools` / `action` / `footer` React props 与当前同名 Vue 插槽能力等价，不判为缺口。
- 未覆盖：真实浏览器截图与像素对比、Storybook 运行、`npm pack` 后的消费者验证；清单没有 SideRail browser-check，无法做参考/当前同屏对比。`SideRailItem`、`SideRailGroup`、`SideRailSub`、`SideRailSubItem` 的图标、浮层动效、菜单键盘和行内排版由各自报告展开。


</details>

<a id="audit-navigation-siderailgroup"></a>

### navigation / SideRailGroup

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/navigation/SideRailGroup.md`

<details>
<summary>展开 SideRailGroup 的完整审计</summary>

#### SideRailGroup

##### 结论
- 参考对应：`reference-endfield/packages/ui/src/components/side-rail/SideRail.tsx:289-323`（`SideRailGroup` 没有独立文件，定义在父组件源码内）；Story：`apps/docs/stories/SideRail.stories.tsx:180-238` 的 `Groups` / `GroupsCollapsed`；设计规范：`docs/design/components/navigation.md:100`；没有独立的 browser-check。
- 总体差距：轻微
- 一句话：分组结构、子列表名称、8px 组间距、收起换短线、首组隐线、长文本截断都与参考逐项一致；差异集中在小标题缺参考 `text-xs` 的 1.25 行高和 `font-tech` 的 tnum，以及演示、测试、Props 类型的覆盖缺口。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 分组小标题行高偏高 3px | `SideRail.tsx:315` 用 `truncate px-5 pt-2 pb-1 font-tech text-xs text-ink-tertiary`；`packages/ui/src/styles/theme.css:317-318` 定义 `--text-xs: 0.75rem`、`--text-xs--line-height: 1.25`，即 12px 字号配 15px 行高 | `src/components/navigation/SideRailGroup.vue:65-73` 只设 `font-size: var(--ef-text-xs)`，没有设 `line-height`；行高继承 `src/styles/_reset.scss:15-17` 的 1.5，即 12px 字号配 18px 行高。按 `pt-2` 8px + `pb-1` 4px 计算，标题盒当前约 30px，参考约 27px | 每个分组标题高 3px，后续组内容随之下移；多个分组时纵向节奏比参考松。若宿主页面改动全局行高，偏差还会继续变化 | 轻微 |
| 2 | `font-tech` 字体的等宽数字特性缺失 | `packages/ui/src/styles/theme.css:306-307` 在 `--font-tech` 之外定义了 `--font-tech--font-feature-settings: "tnum" 1`；`SideRail.tsx:315` 使用的 `font-tech` 工具类会同时带上该特性 | `src/components/navigation/SideRailGroup.vue:69` 只设 `font-family: var(--ef-font-tech)`；`src/styles/_tokens.scss:279` 也没有 feature 设置，组件没有补 `font-variant-numeric` 或 `font-feature-settings` | 小标题含数字（如 `// 2025 归档`）时数字宽度与参考不同，truncate 的省略位置可能改变；纯文字标签无可见影响 | 轻微 |
| 3 | 演示没有覆盖连续分组和收起后的首组 | `apps/docs/stories/SideRail.stories.tsx:180-211` 的 `Groups` 在同一侧轨里放了「作业」「资料」两个连续分组；`:213-238` 的 `GroupsCollapsed` 以两个分组开头，能直接看到首组收起时不画短线 | `src/components/navigation/SideRail.demo.vue:57-68` 只在三个导航项之后放了一个分组；`:110-121` 的收起侧轨同样只有一个分组，而且不是首个子项 | 演示里看不到组与组之间的 8px 间距，也看不到收起时首组短线被隐藏；评审和复制演示代码时会漏掉这两个状态 | 轻微 |
| 4 | 测试没有断言分组列表的可访问名称和收起切换 | `packages/ui/src/components/side-rail/SideRail.test.tsx:163-194` 断言 `getByRole("list", { name: "作业" })`、`// 作业` 带 `aria-hidden`，并在收起后断言标题消失、列表仍以「作业」命名 | `src/components/navigation/SideRail.test.ts:163-173` 只断言展开时 `// 作业` 的文本和 `aria-hidden`，查询的是二级列表 `ul[aria-label="档案"]`；没有断言分组 `ul` 的名称是「作业」，也没有切到收起态检查标题移除 | 分组 ARIA 名称或收起时标题残留的回归不会被现有测试发现；读屏名称出错时用户可见 | 轻微 |
| 5 | 公开 Props 类型没有并入 `li` 属性 | `SideRail.tsx:289-294` 使用 `Omit<ComponentProps<"li">, "children"> & { label: string; children: ReactNode }`，`id`、`data-*`、`aria-*`、事件等都在类型里 | `src/components/navigation/SideRailGroup.vue:1-7` 的 `SideRailGroupProps` 只声明 `label`；基于 `li` 的其他属性没有进入类型。Vue 的运行时 attrs 透传仍然可用 | 运行时不受影响；在 TSX 或 `h()` 中传 `id`、`data-*`、`aria-*` 时类型提示不完整，普通 SFC 模板使用不受阻 | 轻微 |

##### 需浏览器确认
- 在 224px 展开侧轨中对比 `// 作业` 的实际标题盒高度和基线：静态计算是当前 30px、参考 27px，需截图确认这 3px 在真实字体回退下的观感。
- 用含数字的标签（如 `// 2025 归档`）对比 tnum 开启与关闭时的数字宽度、省略号位置和截断点。
- 在 64px 收起侧轨中确认：首组短线被隐藏、第二组短线出现，且 0.5rem 组间距与展开态一致。当前选择器逻辑与参考一致，但仍需浏览器截图确认实际渲染。
- 在亮色、暗色、反色主题下确认 `--ef-ink-tertiary` 与 `--ef-line-strong` 的实际对比度；两侧使用同名令牌，静态值一致。
- 使用读屏或无障碍树确认：可见标题被隐藏后，分组仅以 `ul[aria-label]` 的名字被读出，且不会重复朗读 `// 作业`。

##### 复核
- 已检查的变体/状态：展开态小标题、收起态短线、首组隐线、非首组 8px 间距、长文本 `truncate`、`aria-hidden` 标题、`ul[aria-label]`、亮/暗/反色令牌定义、强制颜色模式。
- 无组级图标、动效、展开收起、键盘漫游、焦点管理或点击交互；该组件只是静态分组，参考也没有这些行为，这个维度无差距。
- 未覆盖：真实浏览器截图、读屏软件实际朗读、独立参考文件（参考仓库把 `SideRailGroup` 写在 `SideRail.tsx` 内）、RTL、极长标签的像素级截断、空分组。


</details>

<a id="audit-navigation-siderailitem"></a>

### navigation / SideRailItem

- 总体：**中等**
- 差距：0 严重 / 3 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/navigation/SideRailItem.md`

<details>
<summary>展开 SideRailItem 的完整审计</summary>

#### SideRailItem

##### 结论

- 参考对应：`reference-endfield/packages/ui/src/components/side-rail/SideRail.tsx` 中的 `railItemClass`、`RailIcon`、`SideRailItem`；故事 `apps/docs/stories/SideRail.stories.tsx`；设计说明 `docs/design/components/navigation.md`。参考没有独立的 `SideRailItem.tsx`。
- 总体差距：中等
- 一句话：尺寸、图标位、排版、当前/禁用状态和 ARIA 基本逐项对齐；主要缺口在收起浮层的打开态底色、裁切动效、点击穿透，以及 `as` 路由链接的 props 到不了控件。

已对齐的基线：项高 48px、24px 图标位内 20px 图标、12px 图标与文字间距、左右内边距 20/16px、当前条 4×20px、字号 14px/字重 500、颜色过渡 200ms、内嵌 2px 焦点环；`aria-current="page"`、禁用链接的 `role="link"` + `aria-disabled`、图标和浮层的 `aria-hidden`、收起时的 sr-only 名称都与参考一致。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 路由链接变体和额外 props 到不了真正的控件 | `SideRail.tsx:179-180` 用 `render?: LinkRender` 接收一个已经配置好的链接元素；`SideRail.stories.tsx:312-327` 直接传 `render={<RouterLink to="/overview" />}` | `SideRailItem.vue:13-14` 只有 `as?: string \| Component`，`:26` 的示例是 `:as="RouterLink" href="/archive"`；组件根节点是 `<li>`（`:83`），链接相关属性只显式转发 `href/target/rel`（`:90-103`），没有 `inheritAttrs: false` + `v-bind="$attrs"`，无法像参考那样把 `to` 等 props 交给内部链接 | `RouterLink` 的 `to` 会落到 `<li>` 上，实际 `<a>` 没有目标；按文档示例使用 RouterLink 会得到错误链接或运行时错误，自定义链接组件的 props 也会丢失 | 中等 |
| 2 | 收起浮层打开时，触发项不保持 `surface-muted` / `ink` | `SideRail.tsx:44` 写 `data-popup-open:bg-surface-muted data-popup-open:text-ink`；`docs/design/components/navigation.md:94` 要求触发项与浮层“两块连成一条” | `SideRailItem.vue:170-173` 的选择器是 `.ef-rail-item[data-state="open"]`；本仓库 reka-ui 的 Tooltip 状态值是 `instant-open` / `delayed-open` / `closed`（`TooltipRoot.js:75-78`），永远不等于 `open`。`:164-167` 的 hover 只覆盖指针操作 | 收起侧轨用键盘 Tab 聚焦到一项时，右侧浮层有灰色底，触发项仍是透明/次要色，视觉上断开；参考测试 `SideRail.test.tsx:112-131` 正是键盘路径 | 中等 |
| 3 | 收起浮层没有参考的 clip-path 进出场动效 | `SideRail.tsx:270-275` 同时写 `data-starting-style` 和 `data-ending-style` 的 `clip-path: inset(0 100% 0 0)`，200ms `ease-exit`；`navigation.md:94` 明确“裁切过渡，不是淡入” | `SideRailItem.vue:243-249` 只有默认 `inset(0)`、transition 和 `[data-state="closed"]` 目标，没有打开起点规则；浮层关闭由 reka-ui Presence 卸载，`:122` 的 `v-if` 只在展开/禁用时整体移除浮层；Presence 只在存在 CSS animation 时保留退场节点，transition 不算（`usePresence.js:60-64`） | 浮层瞬间出现/消失，缺少“从侧轨一侧向右拉开”的标志性动效；当前 CSS 里的 closed 目标基本不会产生可见帧 | 中等 |
| 4 | 浮层 wrapper 可能挡住点击 | `SideRail.tsx:266` 在 positioner 上写 `pointer-events-none`；`navigation.md:96` 明确“也不挡点击” | `SideRailItem.vue:242` 只给内容本身写 `pointer-events: none`；reka-ui 的 `div[data-reka-popper-content-wrapper]` 没有 `pointer-events: none`（`PopperContent.js:272-289`），并从内容复制 z-index（`:253`），wrapper 仍是一个可命中的透明矩形 | 浮层打开时，48px 高的标签条范围内可能截获点击，挡住右侧页面控件；实际穿透效果需浏览器确认 | 轻微 |
| 5 | `icon` 只在注释里要求，公开类型不是必填 | `SideRail.tsx:167-169` 的 `icon: ReactNode` 是必填；`navigation.md:99` 写“icon（必填——收起时只剩它）” | `SideRailItem.vue:5-17` 的公开类型没有 icon 字段；`:29-30` 只有“图标必填”的注释，没有 TypeScript 或运行时约束 | 使用方漏传图标时，收起态会出现空白 64px 行，只能靠悬停/聚焦浮层辨别；参考会在编译期阻止 | 轻微 |
| 6 | 演示与测试没有覆盖参考故事里的禁用项、路由链接和收起浮层 | `SideRail.stories.tsx:85-87` 有禁用项、`:299-331` 有路由链接、`:141-146` 有收起形态；参考 `SideRail.test.tsx:112-131` 有键盘浮层断言 | `SideRail.demo.vue:43-55` 只有 href/current/end，`:97-108` 同样没有 disabled 或 `as`；`SideRail.test.ts` 没有浮层或路由断言（只在 `:237-253` 测了按钮 click） | 演示站无法直接看到禁用项与路由形态，浮层状态、动效和 props 透传的回归不会在测试中暴露 | 轻微 |

##### 需浏览器确认

- 浮层 wrapper 的实际点击穿透：静态已确认 wrapper 没有 `pointer-events: none`，但实际页面点击是否被截获、影响范围多大，需要浏览器实测。
- 指针离开触发项后的关闭时机：参考 `closeDelay={0}`；当前 reka-ui 默认允许 hoverable content，并带 grace area，指针移入浮层或中间空隙时可能继续停留，需实测退场时间。
- clip-path 动效是否完全无帧：静态推断没有进场起点，退场又被 Presence 立即卸载；建议用 DevTools 或录屏确认开场/收场是否有任何可见过渡。
- RouterLink 的真实运行结果：当前项目未安装 `vue-router`，无法本地跑真实 RouterLink；需在真实路由项目验证 `to` 丢失后的报错或错误 href。
- 暗色、强制色彩和长标签：参考没有 browser-check，需要截图确认浮层宽度、当前条、焦点环和长标签截断。
- 触摸设备：收起态依赖 hover/focus 浮出文字，触屏没有 hover；参考同样如此，但需在真机确认点击后的行为。
- RTL、reduced motion：参考未覆盖，当前也未声明相关处理。

##### 复核

- 已检查的变体/状态：展开默认、`current`、禁用链接/按钮、`end` 插槽、收起态 sr-only 名称与 `end` 隐藏、hover、键盘 focus、浮层打开、链接/按钮/`as` 三种标签形态、SideRailGroup/SideRailSub 上下文、暗色 token、forced-colors、ARIA。
- 未覆盖：真实浏览器视觉与点击、触摸、RTL、`prefers-reduced-motion`、真实 RouterLink、长标签、窄屏。
- 参考 browser-check：没有 SideRail 相关文件；本次只读静态审计，未启动服务、未修改代码。
- ARIA 备注：当前 disabled `<button>` 比参考多一个冗余的 `aria-disabled="true"`，语义重复但不改变读屏结果，未单列为差距。
- 排版备注：当前行高 1.4（约 19.6px）与 Tailwind `text-sm` 的 20px 只差 0.4px，在 48px 行内不可见，未计为差距。


</details>

<a id="audit-navigation-siderailsub"></a>

### navigation / SideRailSub

- 总体：**中等**
- 差距：0 严重 / 2 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/navigation/SideRailSub.md`

<details>
<summary>展开 SideRailSub 的完整审计</summary>

#### SideRailSub

##### 结论
- 参考对应：`packages/ui/src/components/side-rail/SideRailSub.tsx`，行样式取自 `SideRail.tsx` 的 `railItemClass` / `RailIcon`，收起菜单复用 `dropdown-menu/menu-style.ts`；故事 `apps/docs/stories/SideRail.stories.tsx` 的 `SubTree` / `SubTreeCollapsed`；测试 `SideRail.test.tsx` 的 `SideRailSub` 组。清单中没有独立 browser-check。
- 总体差距：中等
- 一句话：布局、图标、引线、当前条和 ARIA 基本对齐；主要差在收起态菜单——触发项没有“菜单开着”的连体底色，菜单进场动效缺失且退场方向与参考相反，另有菜单状态残留、主题作用域和行高差异。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 收起态菜单打开时，触发项没有保持“打开”底色和墨色文字 | `SideRail.tsx:43-44` 的 `railItemClass` 含 `data-popup-open:bg-surface-muted data-popup-open:text-ink`，注释明确说触发项和浮出的菜单要“两块连成一条”；收起触发项见 `SideRailSub.tsx:96-109` | `SideRailSub.vue:197-203` 的触发按钮只有 `ef-rail-item` 和当前项 class；样式 `SideRailSub.vue:282-285` 只有 `:hover`，没有 `[data-state="open"]` 或 `data-popup-open` 规则（同文件 `SideRailItem.vue:170-173` 有这条规则，但 scoped 样式不会作用到本组件） | 指针从触发项移进菜单，或键盘打开菜单后，触发项立即失去底色/墨色；菜单像一块孤立的浮层，键盘打开时也没有“已展开”的视觉反馈 | 中等 |
| 2 | 收起菜单没有进场动效；退场反而横向位移、收缩顶部细条 | `menu-style.ts:24-34`：进场淡入 200ms + 从触发侧位移 4px 300ms，退场只淡出；`motion.ts:1-15` 也明确“位移只写在 `data-starting-style` 上，退场不走位移”；细条在 `data-starting-style` 时 `scale-x-0` | `SideRailSub.vue:382-383` 只声明过渡，`410-417` 只在 `[data-state="closed"]` 写 `opacity:0; translate:-4px 0` 和细条 `scaleX(0)`；菜单内容到 open 才挂载（`211-228`），没有 starting 样式，所以进场不会播放过渡 | 菜单是“突然出现”，关闭时却向左滑 4px 并让黄色细条缩回；与参考的“滑入、淡出、细条展开”方向相反，也和项目 `DropdownMenu` 的动效语言不一致 | 中等 |
| 3 | 收起菜单的开关状态在侧轨展开再收起后会残留 | 参考收起分支把状态放在 `BaseMenu.Root` 内部（`SideRailSub.tsx:92-136`），侧轨展开时整个分支卸载，状态随之销毁 | `SideRailSub.vue:148` 的 `menuOpen` 挂在组件顶层，`190-229` 的收起分支只是 `v-if`，`:open="menuOpen"`（`192`）没有在 `collapsed` 变化时复位 | 菜单开着时把侧轨展开、再收起，二级菜单会在没有悬停/点击的情况下自己弹出；状态和用户当前操作不一致 | 轻微 |
| 4 | 弹出菜单没有继承局部主题/反色作用域 | 参考 `SideRailSub.tsx:70` 使用 `usePortalScope()`，`110-133` 把 `portalRef` 交给 Portal；`usePortalScope.ts:14-65` 会把触发元素最近的 `data-theme` / `data-choice` 抄到 body 下的浮层容器 | `SideRailSub.vue:211-228` 直接 `DropdownMenuPortal` 到 body，没有 `data-theme` / `data-choice` 的复制 | 侧轨位于 `data-theme="inverse"` 或局部暗色容器时，弹出菜单会退回页面根主题：面板底色、文字、边线跟侧轨不一致 | 轻微 |
| 5 | 父项/子项/菜单组标题的行高沿用全局 1.5，参考是 1.4 / 1.25 | `theme.css:317-320`：`--text-xs--line-height:1.25`（12px→15px）、`--text-sm--line-height:1.4`（14px→19.6px）；父项和子项都用 `text-sm`（`SideRailSub.tsx:35`、`259`），菜单组标题用 `text-xs`（`menuGroupLabel`，`menu-style.ts:68`） | `SideRailSub.vue:261-280` 的父项、`SideRailSubItem.vue:144-162` 的子项都没有设 `line-height`，继承 `_reset.scss:15-16` 的 1.5（14px→21px）；菜单组标题 `SideRailSub.vue:419-423` 也没设，12px→18px | 父项与普通 `SideRailItem`（`SideRailItem.vue:143` 明确设了 1.4）基线略有差异；菜单组标题块高 30px 对参考 27px，多出 3px，第一项整体下移 | 轻微 |
| 6 | “当前项在二级里”时，首次展开是挂载后才发生，不是首帧就打开 | `SideRailSub.tsx:79-83` 的 `defaultValue: defaultOpen ?? containsCurrent`，首帧就是展开的，不触发额外进场 | `SideRailSub.vue:122-130` 默认值固定为 `false`，`132-138` 在 `onMounted` 里才 `setOpen(true)`；`defaultOpen` 为空且当前项在内部时，首帧仍是收着 | 默认展开的二级在页面加载时多一次 0→高度的展开过渡（首帧可能短暂看到收起）；SSR 下 `onMounted` 不执行，当前项会一直藏着 | 轻微 |

##### 需浏览器确认
- `SideRailSub.vue:369-423` 的菜单外壳用的是 scoped class，未加入 `src/styles/_overlay-roots.scss` 的全局浮层名单；需要确认传送到 body 后 `.ef-side-rail-sub__menu[data-v-…]` 的边框、底色、阴影、内边距仍完整命中。若未命中，这会从“轻微”升级为严重。
- `SideRailSub.vue:165-170` 的 120ms pointerleave 定时关闭没有判断焦点是否在菜单内：鼠标点开菜单后把指针移开，焦点可能仍在菜单项上但菜单已关闭；参考由 Base UI 的 hover/close 逻辑处理，需实际对比。
- 收起菜单在空间不足翻到左侧时，当前退场位移仍固定为 `-4px`（`SideRailSub.vue:410-413`），方向会朝侧轨而不是触发侧；参考按 `data-side` 计算（`motion.ts:8-15`）。需浏览器确认翻边场景。
- 首次默认展开的视觉闪烁与 SSR 表现，需要截图/真实页面确认。
- 键盘操作：参考测试覆盖 Enter 打开菜单、焦点落到第一项、Esc 关闭后焦点回父项（`SideRail.test.tsx:369-384`）；当前测试只覆盖点击打开（`SideRail.test.ts:210-235`），需浏览器确认 Reka 的实际焦点行为。

##### 复核
- 已检查的变体/状态：展开态默认开/关、当前项在内部、当前项后来导航进来、受控 `open` 语义；收起态菜单关闭/打开/当前项在内部、菜单项 link/button/disabled/current/end；父项 hover/current/contains-current；箭头旋转；焦点环；强制色彩模式；引线 32px、当前条 31px/3px、行高 48/40、图标位 24/20、TriangleRight 8。
- 未覆盖：真实指针/键盘操作、Portal 后 scoped 样式、菜单翻边、局部 `data-theme="inverse"`、SSR、截图对比；未修改任何源码，未启动服务。


</details>

<a id="audit-navigation-siderailsubitem"></a>

### navigation / SideRailSubItem

- 总体：**严重**
- 差距：2 严重 / 3 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/navigation/SideRailSubItem.md`

<details>
<summary>展开 SideRailSubItem 的完整审计</summary>

#### SideRailSubItem

##### 结论

- 参考对应：`reference-endfield/packages/ui/src/components/side-rail/SideRailSub.tsx` 中的 `SideRailSubItem`（183–303 行），共用 `SideRail.tsx` 的 `railItemClass`，菜单态共用 `dropdown-menu/menu-style.ts`；故事 `SideRail.stories.tsx`；实际布局断言在 `apps/docs/browser-checks/shell.check.ts`（421–457 行）。
- 总体差距：**严重**。
- 一句话：展开态把整行样式同时挂在 `<li>` 和控件上，子项文字比父项多缩进 56px、当前粗条离开引线、悬停/焦点区域只剩半行；收起菜单态又忽略 `as` 路由链接。ARIA 主体对齐，尺寸/动效令牌基本一致。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 展开态整行样式重复落到 `<li>` 和可点控件，缩进翻倍 | 参考只给控件加了 `pl-14`（56px），`<li>` 无布局类：`SideRailSub.tsx:257-271`、`274`；浏览器检查要求子项文字左缘等于父项文字左缘：`shell.check.ts:440-456` | 外层 `<li>` 已带 `ef-side-rail-subitem`（`SideRailSubItem.vue:119`），内层控件又带同一类（`:56-62`、`:122`）；该类含 `display:flex; height:2.5rem; padding-left:3.5rem; padding-right:1rem`（`:144-162`）。父项文字 x=20+24+12=56px，子项文字 x=56+56=112px | 二级文字比父项向右多出 56px，树层级看起来断开；控件内容宽只剩 152px（参考 224px），长名称更早被省略 | 严重 |
| 2 | 当前项的 3px 粗条不在引线上 | 参考粗条 `left-[31px]` 贴着二级引线（引线 `left-8`=32px）：`SideRailSub.tsx:173`、`269-270` | 粗条 `left:1.9375rem` 是相对“已左移 56px 的控件”定位（`SideRailSubItem.vue:175-183` + `:151`），绝对位置约 56+31=87px；二级引线仍在 32px（`SideRailSub.vue:357-365`） | 当前项粗条浮在文字区中间，与竖向引线错开约 55px，不再表示“这一段是当前页” | 严重 |
| 3 | 悬停/键盘焦点的可交互底色只覆盖内层控件，不覆盖整行 | 参考 `hover:bg-surface-muted` 加在整行控件上，控件 `w-full`：`SideRailSub.tsx:259-267`；无额外内层缩进 | 悬停背景与 inset 焦点环都只作用于内层 152px 控件（`SideRailSubItem.vue:144-167`）；外层 `<li>` 的 56px 左留白保持透明 | 鼠标经过时左侧 56px 空白不亮，背景像一块缩进的色块；键盘焦点环也不贴整行边缘 | 中等 |
| 4 | 收起菜单态完全忽略 `as`（路由库链接组件） | 参考菜单项用 `BaseMenu.LinkItem render={render}`，自定义链接在菜单里同样生效：`SideRailSub.tsx:232-244` | 菜单分支只有 `<a>` / `<button>`（`SideRailSubItem.vue:83-116`）；`tag`、`isLink` 只在展开列表分支使用（`:49-52`、`:120-136`） | 收起侧轨时，Vue Router 等链接组件退化成普通 `<a>`；没有真实 `href` 时点击无导航，失去路由语义（如无刷新跳转、外链行为） | 中等 |
| 5 | 展开态自定义链接属性落在 `<li>` 上，没交给链接控件 | 参考 `LinkElement` 把 `render` 元素自带属性（如 `to`）合并到真正渲染的链接上：`SideRailSub.tsx:275-289`、`LinkElement.tsx:18-24` | 展开分支 `v-bind="$attrs"` 在整个 `<li>` 上（`SideRailSubItem.vue:119`）；控件只显式接收 `href/target/rel`（`:123-125`） | `:as="RouterLink" to="/x"` 时 `to` 留在 `<li>` 上，RouterLink 收不到目标地址，链接可能变成空地址或报错 | 中等 |
| 6 | `current` 与 `disabled` 同时为真时，当前样式被压掉 | 参考展开态粗条写在 disabled 三元之外，禁用+当前仍有粗条：`SideRailSub.tsx:262-270`；菜单态 `current ? menuItemCurrent.plain` 不看 disabled：`:227-231`、`menu-style.ts:61-66` | 展开态 `--current` 类条件是 `props.current && !props.disabled`（`SideRailSubItem.vue:59`）；菜单态 `is-current` 同样排除了 disabled（`:67`） | 页面被禁用但仍标记为当前时，展开态少了粗条和加粗，菜单态少了当前底色与左竖条，位置提示消失（`aria-current` 仍在） | 轻微 |
| 7 | 行高与参考不一致 | 参考 `text-sm` 带 `--text-sm--line-height: 1.4`：`theme.css:319-320` | 当前只设 `font-size: var(--ef-text-sm)`（`SideRailSubItem.vue:156`、`:215`），行高继承全局 `1.5`（`_reset.scss:15-16`） | 14px 文字的行盒约 21px，参考 19.6px；固定行高内垂直视觉略有差异，紧凑界面更明显 | 轻微 |
| 8 | 演示没有覆盖展开态当前子项和“切换当前页” | 参考故事用 `page` 状态和 `sub()` 切换当前项，展开态有当前子项与行尾 Badge：`SideRail.stories.tsx:244-296` | 当前演示展开态三个子项都没有 `current`（`SideRail.demo.vue:62-67`）；`current` ref 从不更新（`:23`），收起菜单点击也只改 hash（`:115-120`） | 演示里看不到当前子项的正确样子，也看不出切换时粗条/加粗如何移动；第 1、2、6 条问题不会被演示暴露 | 轻微 |
| 9 | 测试未覆盖子项按钮形态、路由形态和布局对齐 | 参考测试覆盖行尾补充、禁用、按钮、`render`：`SideRail.test.tsx:311-339`；浏览器检查覆盖父/子文字对齐：`shell.check.ts:421-457` | 当前 `SideRail.test.ts` 只把子项作为普通链接挂载（`:70-96`），没有子项按钮、`as`、`end`、父/子文字对齐断言 | 路由/按钮形态和缩进回归不会被测试拦住 | 轻微 |

##### 已确认对齐、无需改动的部分

- 展开态基础尺寸：`h-10` 对 `2.5rem`，`gap-3` 对 `0.75rem`，`pr-4` 对 `1rem`，`text-sm` 对 14px（尺寸本身一致，问题在重复应用，见第 1 条）。
- 菜单态尺寸：`min-h-9` 对 `2.25rem`，`px-3/py-1.5` 对 `0.375rem/0.75rem`，`gap-2` 对 `0.5rem`，文本截断方式一致。
- 菜单当前项：浅灰底、500 字重、左缘 3px 墨条；非当前项只加 5% 墨色高亮底；强制高对比下切到 `Highlight`。
- 交互与 ARIA：`aria-current="page"`、禁用链接去 `href` 但保留 `role="link"` + `aria-disabled`、按钮原生 `disabled`、菜单项走 reka 的 `menuitem`/焦点管理，均与参考一致。
- 动效：展开项 200ms `ease` 的颜色/背景过渡与参考 `duration-fast` + `ease-standard` 一致；子项本身没有参考之外的进出场动画。

##### 需浏览器确认

- 展开态截图确认：子项文字左缘应为 56px（当前静态推导 112px）、当前粗条应在 31–34px（当前推导 87px）、悬停底色应覆盖整行 224px（当前推导仅 152px）；长名称截断位置一并看。
- 收起菜单态：reka 的 `DropdownMenuItem` 对禁用 `<a>` 的焦点跳过、点击关闭、Esc 返回触发项，需实机复核；参考的 `closeOnClick` 是显式声明，当前依赖 reka 默认行为。
- 实际路由库（Vue Router）下 `as` 传 `to` 时的最终 DOM 与导航行为，需用真实版本确认第 4、5 条的影响范围。
- 行高 1.5/1.4 在固定行高里的视觉差异很小，截图对比确认是否值得改。

##### 复核

- 已检查的变体/状态：展开列表中的链接、按钮、`current`、`disabled`、`end`、悬停、焦点环、强制高对比；收起菜单中的链接、按钮、当前项、禁用项、分组标题上下文；父项展开/收起时子项的挂载与卸载；尺寸/颜色/动效令牌。
- 未覆盖：真实浏览器渲染与像素测量、真实路由库集成、菜单面板的进场/退场（父组件 `SideRailSub` 负责）、触摸设备与高对比模式实机、窄屏布局。


</details>

<a id="audit-navigation-step"></a>

### navigation / Step

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/navigation/Step.md`

<details>
<summary>展开 Step 的完整审计</summary>

#### Step

##### 结论
- 参考对应：`packages/ui/src/components/steps/Steps.tsx` 中的 `Step`（与 `Steps` 同一文件），故事 `apps/docs/stories/Steps.stories.tsx`，浏览器检查 `apps/docs/browser-checks/steps.check.ts`。
- 总体差距：轻微
- 一句话：结构、节点/连线、尺寸、状态切换、焦点与 ARIA 基本逐行对齐；只剩说明行高、invalid+current 字重、交互态属性落点和动态序号四处边缘差异。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 说明文字行高比参考高 3px（18px vs 15px） | `styles/theme.css:317-318`：`--text-xs: 0.75rem`，`--text-xs--line-height: 1.25`；`Steps.tsx:320` 说明用 `text-xs`，即 12px/15px | `Step.vue:399-403` 的 `.ef-step__description` 只设 `font-size: var(--ef-text-xs)`，未设行高；继承 `_reset.scss:15-16` 的 `line-height: 1.5`，即 18px | 多行说明更松，整条步骤条比参考高约 3px/行 | 轻微 |
| 2 | invalid + current 时序号被额外加粗 | `Steps.tsx:176-183`：只有 `nodeClass.current` 含 `font-bold`；`Steps.tsx:262` 的 `invalid` 分支直接替换掉整个 `nodeClass[status]`，因此 invalid 的当前步不带粗体 | `Step.vue:267-272` `.is-current` 设 `font-weight: 700`；`Step.vue:280-284` `.is-invalid` 只覆盖边框、背景、颜色，没有重置字重 | “当前步骤同时有误”时序号比参考粗一档，视觉重心偏重 | 轻微 |
| 3 | 可点击 Step 的透传属性落在标题控件上，而不是 `<li>` | `Steps.tsx:239-250`：其余 props 全部展开在 `<li>`；`Steps.tsx:300-317` 标题链接/按钮只接收 `href`、`target`、`rel`、`onClick` 和算好的 class | `Step.vue:80-90`：interactive 时 `rootAttrs` 置空、`hitAttrs` 接管全部 attrs；`Step.vue:130-139` `<li>` 不接收；`Step.vue:171-181` 全部绑到标题 `<a>/<button>` | 给 Step 传 `id`、`data-*`、`aria-describedby` 时目标元素从步骤项变成标题控件；锚点定位、外部 CSS 选择器、ARIA 关联对象与参考不同 | 轻微 |
| 4 | 动态插入/重排步骤时，序号和状态按挂载顺序而不是 DOM 顺序 | `Steps.tsx:113-141`：每次渲染用 `Children.map` 的当前顺序生成 `index`/`status` | `Steps.vue:87-99`：注册表按组件挂载顺序 `push`，`Step.vue:58` 的 `index` 取数组下标；带 key 的 `v-for` 重排或中途插入不会重新挂载旧组件 | 动态步骤列表（如向导中插入/调整步骤）会出现“第 03 项显示 04”或状态与位置不符 | 轻微（动态场景） |
| 5 | 自定义 `as` 元素被无条件标成链接语义 | `link-element/LinkElement.tsx:18-24`：只合并 href/target/rel/onClick/class，语义由 render 元素自身决定 | `Step.vue:93-103`：`isLink && hitTag !== "a"` 时强制 `role="link"`；若 `as` 解析成 button，同一元素还会带 `type="button"` | 用非链接组件作 `as` 时读屏会把它读成链接，语义被改写 | 轻微（边缘用法） |

##### 需浏览器确认
- invalid + current 节点的粗体差异（700 vs 参考的常规字重）在 24px 节点里是否肉眼可辨。
- 说明文字 18px/15px 行高在窄屏、多行文案下的密度和换行差异。
- 状态切换时节点换色与连线填充的中间帧：当前用 `transform: scale()` + `transition: transform`（`Step.vue:297-312`），参考用 CSS `scale` 属性 `transition-[scale]`（`Steps.tsx:280-287`），需确认实际观感一致。
- 自定义 `as` 链接的焦点环是否确实落在整步 `<li>` 上（`:has()` + 组件根节点 class 透传）。
- 28rem 容器边界处横排/竖排切换的瞬间是否有布局跳动。

##### 复核
- 已检查的变体/状态：横排 md、sm、竖排、窄容器自动回退、current 0/2/4（全完成）、invalid 落在 done/current/upcoming、href/onClick/自定义 as、hover 下划线、键盘焦点环、连线填充与最后一步隐藏、`statusLabels`、forced-colors 分支、节点尺寸 24/20px 与图标 14/12px、8px 间距、2px 线宽、`aria-current="step"`、sr-only 状态文案、`data-invalid`。
- 图标与参考完全一致：`Check` 路径 `M4 12l6 6L20 6`、`StatusDanger` 路径 `M12 2.5l9.5 9.5-9.5 9.5L2.5 12zM12 7v6M12 15v2`，均为 24 格、2px、平头端点（`icons/Check.ts:4-5`、`icons/StatusDanger.ts:4-5` 对 `icons/Check.tsx:4-7`、`icons/StatusDanger.tsx:4-7`）。
- 未覆盖：真实浏览器截图与像素比对（按任务约束未启动服务）；RTL 布局；`prefers-reduced-motion`（参考同样未处理）；forced-colors 的实际系统配色；SSR/水合场景。


</details>

<a id="audit-navigation-steps"></a>

### navigation / Steps

- 总体：**轻微**
- 差距：0 严重 / 1 中等 / 6 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/navigation/Steps.md`

<details>
<summary>展开 Steps 的完整审计</summary>

#### Steps

##### 结论
- 参考对应：`packages/ui/src/components/steps/Steps.tsx`（`Steps` 与 `Step` 同文件）、`apps/docs/stories/Steps.stories.tsx`、`apps/docs/browser-checks/steps.check.ts`、`docs/design/components/navigation.md#步骤条`。
- 总体差距：轻微（静态视觉几乎逐项对齐；动态增删/重排步骤时有一处中等功能缺口）。
- 一句话：横/竖排、节点、连线、尺寸、状态切换、焦点环与读屏文案都对得上，剩下的是说明行高、高对比模式下 invalid 节点、动态步骤顺序和几处 DOM/ARIA 边缘差异。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 步骤动态插入或重排后，序号/状态仍按组件挂载顺序计算，和 DOM 顺序不一致 | `Steps.tsx:113-141`：每次渲染用 `Children.toArray(children)` 的当前顺序生成 `index`/`status` | `Steps.vue:87-99`：注册表只在 setup 时 `push` 身份，`Step.vue:54-58` 用数组下标；带 key 的 `v-for` 重排、或在前方插入新步骤时旧组件不会重新 setup，数组顺序保持挂载时的旧顺序 | 向导里前置插入一步会出现“DOM 第一个是 04、其余是 01/02/03”；重排后 `aria-current` 也可能落在错误项上。静态步骤列表不受影响 | 中等（动态场景） |
| 2 | 说明文字行高比参考高 3px（18px vs 15px） | `styles/theme.css:317-318`：`--text-xs: 0.75rem`、`--text-xs--line-height: 1.25`；`Steps.tsx:320` 说明用 `text-xs`，即 12px/15px | `Step.vue:399-403` 的 `.ef-step__description` 只设 `font-size: var(--ef-text-xs)`，未设 `line-height`；继承 `_reset.scss:15-16` 的 `line-height: 1.5`，即 18px | 多行说明更松，整条步骤条每行高约 3px，竖排下连线长度也跟着变长 | 轻微 |
| 3 | `forced-colors` 下 invalid 的已完成/当前节点被状态规则覆盖成实心块，参考保持空心框 | `Steps.tsx:175-183` 与 `262`：`invalid` 直接替换整个 `nodeClass[status]`，不带任何 `forced-colors:` 类；`Steps.test.tsx:68-93` 明确要求“未到和有误的照旧是空心框” | `Step.vue:279-284` 的 `.is-invalid` 只在普通模式覆盖背景/边框；`Step.vue:416-427` 的 forced-colors 规则按 `.is-done`/`.is-current` 选择器命中，且位于文件更后面、同特异性，invalid 仍带这两个类，因此 done 变 `CanvasText` 实心、current 变 `Highlight` 实心 | Windows 高对比模式下，有误步骤失去“空心框”的形状区分，只剩警示图标；参考的高对比三形状规则被破坏 | 轻微 |
| 4 | 已完成节点多出 1px 透明边框，参考是 0 边框 | `Steps.tsx:175-183`：done 的 `nodeClass` 没有 `border`；`steps.check.ts:185-189` 断言 done 节点 `border: "0px"` | `Step.vue:229` 给所有节点 `border: 1px solid transparent`；done 分支 `Step.vue:262-265` 只设背景和颜色，未清掉边框 | 正常和暗色下不可见；参考的 browser-check 会因 `borderTopWidth` 从 0px 变 1px 失败，节点内容盒也少 1px（图标仍居中） | 轻微（仅校验/量测） |
| 5 | 可点击 Step 的透传属性落在标题控件上，而不是 `<li>` | `Steps.tsx:239-250`：其余 props 全部展开到 `<li>`；`Steps.tsx:300-317` 标题链接/按钮只接 `href`、`target`、`rel`、`onClick` 和算好的 class | `Step.vue:80-90` 在 interactive 时把 `rootAttrs` 置空、`hitAttrs` 接管全部 attrs；`Step.vue:129-139` 的 `<li>` 不接收，`Step.vue:171-181` 的 `<a>/<button>` 接收 | 给 Step 传 `id`、`data-*`、`aria-describedby` 时，目标元素随是否可点击而改变；锚点定位、外部 CSS 选择器、ARIA 关联对象与参考不同 | 轻微 |
| 6 | 自定义 `as` 元素被无条件标成链接语义 | `link-element/LinkElement.tsx:18-24`：只合并 href/target/rel/onClick/class，语义由 render 元素自身决定；`Steps.tsx:300-317` 不额外写 role | `Step.vue:69-78` 把 `as` 一律算作 `isLink`；`Step.vue:93-103` 在 `isLink && hitTag !== "a"` 时强制 `role="link"`，若 `as="button"` 还会同时带 `type="button"` | 用按钮或自定义组件作 `as` 时，读屏把它读成链接，原生按钮语义被 role 覆盖 | 轻微（边缘用法） |
| 7 | 非交互标题被包在 `<span>` 里，参考直接渲染标题节点 | `Steps.tsx:232-237` 与 `300-317`：非链接/按钮分支直接输出 `heading` 片段到标题容器 | `Step.vue:171-181`：所有分支都经过 `<span class="ef-step__hit">`；非交互时 `hitTag` 为 `span` | 纯文字标题无差异；`#title` 插槽放 `<div>`、列表等块级内容时，span 内嵌块级元素属于无效 HTML，布局和语义可能异常 | 轻微（仅插槽） |

##### 需浏览器确认
- 28rem 容器边界处横排/竖排切换的瞬间是否有布局跳动；当前用容器查询，理论值与参考一致。
- 连线填充中间帧：当前用 `transform: scale()` + `transition: transform`（`Step.vue:297-312`），参考用 CSS `scale` 属性 + `transition-[scale]`（`Steps.tsx:280-287`），需确认实际观感与线宽中间帧一致。
- Windows forced-colors 的实际系统配色下，invalid 的 done/current 节点第 3 条差距的具体形状与对比度。
- 说明文字 15px/18px 行高在窄屏、多行文案下的密度差异，以及竖排时对连线长度的影响。
- 暗色/反色带下已完成节点的芥末色勾、当前节点的近白描边、焦点环是否被容器边缘裁切。
- sm 尺寸下标题首行与 20px 节点中线在不同字体回退下是否仍对齐。
- 动态步骤重排第 1 条需在真实 Vue 更新中复现确认（静态已确认 setup 不会因 keyed 重排而重跑）。

##### 复核
- 已检查的变体/状态：横排 md、sm；竖排；窄容器自动回退；`current` 0/1/2/4（全完成、无当前步）；invalid 落在 done/current/upcoming；`href`、`as`、`onClick`；`statusLabels`；hover 下划线；键盘焦点环；连线填充与最后一步隐藏；`aria-current="step"`；sr-only 状态文案；`data-invalid`；forced-colors 分支；暗色/反色令牌；减少动态效果。
- 已核对为一致：节点 24/20px、图标 14/12px、线宽 2px、节点与线间距 8px、标题/说明字号与字重、标题 24/20px 行高、状态色（`surface-inverse`/`action`/`line-strong`/`danger`）、容器查询 28rem、节点换色 200ms、连线 300ms ease-out、焦点环 2px + 2px offset、`ol`/`li` 语义、图标路径与 24 格 2px 平头描边、全局 reduced-motion。
- 未列为差距：invalid 时节点内容换成 `StatusDanger` 图标，`is-current` 的 `font-weight: 700` 不会影响图标，字重差异无可见结果。
- 未覆盖：真实浏览器截图与像素比对（按任务约束未启动服务）；RTL；SSR/水合；原生自定义元素用法；动态步骤重排的运行时复现。


</details>

<a id="audit-navigation-topbar"></a>

### navigation / TopBar

- 总体：**中等**
- 差距：0 严重 / 0 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/navigation/TopBar.md`

<details>
<summary>展开 TopBar 的完整审计</summary>

#### TopBar

##### 结论
- 参考对应：`packages/ui/src/components/top-bar/TopBar.tsx`（第 1–52 行）、`TopBar.test.tsx`（第 1–62 行）、`apps/docs/stories/TopBar.stories.tsx`（第 1–179 行）；清单里没有 `browser-checks/topbar.check.ts`，参考仓库也没有对应检查。当前对应 `src/components/navigation/TopBar.vue`、`TopBar.test.ts`、`TopBar.demo.vue`。
- 总体差距：中等
- 一句话：顶栏骨架、56px 高度、吸顶、层级、16px 内边距、8px 间距、实底/边线/阴影都与参考逐项一致；差距集中在可覆盖的 class、`action` 的 inline 布局上下文、`menu` 槽的 DOM，以及文档/演示仍用 Button + 手写菜单，没有按参考的 NavAction + NavMenu 组合。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | `className` 只能合并，不能覆盖内建 `sticky` / `display` 等 | `TopBar.tsx:35-39` 用 `cn("sticky top-0 z-(--z-nav) flex h-14 ... px-4 ...", className)`；`lib/cn.ts:35-37` 的 `cn` 是 tailwind-merge；`TopBar.test.tsx:51-61` 断言 `className="static"` 后根元素不含 `sticky`；`apps/site/src/Shell.tsx:224-225` 实际用 `className="print:hidden lg:hidden"` 控制顶栏显示 | `TopBar.vue:23` 是单根 `<header>`，`TopBar.vue:38-52` 的 scoped `.ef-top-bar` 固定了 `position: sticky`、`display: flex`、`height: 3.5rem`、`padding-inline: 1rem`；`TopBar.test.ts:68-71` 只断言外部 class 合并成功。构建产物 `dist/styles.css` 的规则是 `.ef-top-bar[data-v-8a56b18d]`，特异性 (0,2,0)，普通 `.static` / `.hidden` / `.lg:hidden` 只有 (0,1,0) | 用类名取消吸顶、在宽屏隐藏顶栏、改高度或内边距都不生效，只能内联 `style` 或写更高特异性。参考站点靠 `lg:hidden` 在桌面隐藏顶栏；当前同样写法仍会留下 56px 的栏，窄屏/桌面布局切换会错 | 中 |
| 2 | `action` 槽没有建立 NavAction 的 `inline` 上下文 | `TopBar.tsx:31` 取 `NavActionContext`，`TopBar.tsx:44-48` 用 `Provider value="inline"` 只包住 action；`TopBar.test.tsx:43-49` 断言里面的 NavAction 是 `data-layout="inline"`；`NavAction.tsx:43-44,69-70` 的 inline 是 40px 高，未显式传 layout 时读取上下文 | `TopBar.vue:31` 直接 `<slot name="action" />`，没有 import 或 `provide(navActionLayoutKey, "inline")`；`NavAction.vue:53-54` 只做 `inject`，没有上下文时才回退到 inline。`NavMenu.vue:85` 会给后代 provide `block` | 单独使用仍是 40px inline；一旦 TopBar 处在提供 `block` / `stacked` 的祖先里（例如菜单底部等组合场景），主行动会变成 48px 通宽或 96px 竖块，撑破 56px 顶栏。参考测试保证的 inline 契约丢失 | 轻微 |
| 3 | `menu` 槽多包一层 div，四个格子始终输出空 wrapper | `TopBar.tsx:41-49` 只有传了 `brand` / `tools` / `action` 才渲染 wrapper，`menu` 直接以 `{menu}` 作为 header 子节点 | `TopBar.vue:24-32` 的 brand/main/tools/action/menu 五格始终渲染；`TopBar.vue:60-65` 用 `:empty { display: none }` 收空；`TopBar.vue:79-84` 把 menu 再包进 `.ef-top-bar__menu` flex 容器 | 菜单钮不再是 header 的直系 flex 子项，按 `header > *` 写选择器或依赖直系子元素定位会错位；`action` / `menu` 槽里放多个元素时，参考会按 header 的 8px gap 排开，当前 wrapper 内部没有 gap，会贴在一起。用 class 隐藏菜单按钮时，空 wrapper 仍作为 0 宽 flex 项占一个 8px 的 gap，右侧比参考多一段空白；`:empty` 对含空白文本的槽也不生效 | 轻微 |
| 4 | 文档/演示的主行动用 Button，演示还把 size 降到 sm（32px）；参考是 NavAction inline（40px） | `TopBar.tsx:10-12` 写明 action 放一个 `NavAction`；`TopBar.stories.tsx:132-137` 实际放 `<NavAction href="#console">控制台</NavAction>`；`NavAction.tsx:43-44` 的 inline 高 40px，`85-111` 是三角 + 30% 分隔线 + 文字，悬停转信号黄 | `TopBar.vue:6-10` 的用法示例写 `<Button variant="action">`（默认 md 40px，形态仍不同）；`TopBar.demo.vue:36-38` 用 `<Button variant="action" size="sm">控制台</Button>`；`Button.vue:207` 的 sm 高 2rem = 32px，`Button.vue:275-280` 是黄色 action 变体，没有 NavAction 的三角和竖分隔线。`NavAction.vue:149-154` 已有 40px inline 实现，但文档和演示都没有采用 | 文档示例里的 CTA 高度虽同为 40px，但视觉从黑底白字带三角的 NavAction 变成黄色按钮带右侧窄带；演示里更矮到 32px。照文档复制会得到不同形态的主行动块，顶栏看起来比参考“轻” | 中 |
| 5 | 演示用 `Teleport` + 手写 HTML 模拟全屏菜单，没有用真实 `NavMenu` | `TopBar.stories.tsx:60-105` 的 SiteMenu 用 NavMenu（trigger/title/brand/ghost/tools/footer + NavMenuItem），`142-158` 点栏目后更新 `current` 并在页面输出 `role="status"`，`167-179` 有默认打开；`NavMenu.tsx:84-99` 打开时把焦点送到第一个栏目，`99-115` 是与顶栏等高的 bar + 关闭钮，`166-174` 栏目逐条入场，`225-242` 当前项黄底/左缘竖条/粗体 | `TopBar.demo.vue:58-82` 注释写明是“演示遮罩”，用 `div role="dialog" aria-modal="true"` 加普通 `<a>` 列表；没有焦点陷阱、Esc 关闭、打开自动聚焦、关闭后焦点回菜单钮；`is-current` 硬编码在 `position === 1`（`TopBar.demo.vue:70-73`），点任何栏目只关闭菜单，不更新当前项。`TopBar.demo.vue:114-137` 的 mock item 只有 56px 高和 `is-current` 的黄底粗体，没有真实菜单的 4px 左缘条、图标/分隔线/箭头、tools、ghost、入场动画 | 键盘打开演示菜单后焦点仍留在背后的菜单钮，Tab 会跑到被遮住的页面；Esc 不关闭，关闭后也不回焦。点栏目后当前项不变化，也没有参考的 `role="status"` 反馈。读屏只看到一个没有焦点管理的 `aria-modal` 容器。参考 story 的“菜单打开的样子”在当前演示里无法验证 | 中（演示/文档） |
| 6 | 演示里的品牌链接没有使用统一焦点环 | `TopBar.stories.tsx:38-43` 给 brand 的 `<a>` 加了 `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus` | `TopBar.demo.vue:25-29` 的 brand 链接只有 `.brand` 的文字样式（`TopBar.demo.vue:102-109`），没有 focus-visible 规则；`_reset.scss:58-61` 只去掉链接颜色和下划线，不提供焦点环 | 键盘聚焦品牌链接时只剩浏览器默认 outline，粗细、偏移和颜色与库里的 `--ef-focus` 不一致；参考 story 的品牌链接有 2px 偏移的焦点环 | 轻微（演示） |

##### 需浏览器确认
- 吸顶栏在滚动内容上的实际叠压，以及 `--ef-shadow-lg` / `--ef-line` / `--ef-surface` 在亮色、暗色、反色三种主题下的观感。令牌值与参考一致（参考 `theme.css:357`，当前 `_tokens.scss:305`），但最终叠压和对比度需截图确认。
- `.static` / `.hidden` / `.lg:hidden` 覆盖 scoped CSS 后的 computed style。静态上可由 `.ef-top-bar[data-v-8a56b18d]` 的 (0,2,0) 特异性判定普通工具类会输，仍建议在真实消费页面确认 Tailwind layer 或构建顺序没有改变结果。
- 演示品牌链接的浏览器默认焦点环与参考 `outline-focus` 焦点环的具体差异，需要键盘截图对比。
- 手写 mock 菜单的键盘路径（打开后的焦点位置、Tab 是否被限制、Esc、关闭后的回焦）静态上已判定缺失，需浏览器和读屏确认实际表现。
- 原生 `<ef-top-bar>` 入口（`src/web.ts:52-60`，`shadowRoot: false`）下，晚到或带空白的 light DOM slot 是否会让 `:empty` 失效，从而多出格子间距；需要在原生页面确认。

##### 复核
- 已检查的变体/状态：参考 `Playground`（无菜单）、`WithMenu`（品牌 + 主行动 + NavMenu）、`MenuOpen`（defaultOpen）；当前“基本顶栏”“只有标志与标题”“打开 mock 菜单”和滚动 frame。逐项核对了 56px 高度、sticky top-0、`--ef-z-nav` 200、实底 `--ef-surface`、1px `--ef-line` 底边、`--ef-shadow-lg`、`padding-inline: 1rem`、header gap 0.5rem、tools gap 0.25rem、主区 `flex: 1; min-width: 0`、品牌 `min-width: 0`、40px IconButton、forced-colors 边线；这些均与参考一致。
- 已对照 `NavAction` 的 40px inline 规格和 `NavMenu` 的 block 上下文、焦点管理、入场动画，以及 `TopBar.test.ts` 的类名合并/空槽断言和 `dist/styles.css` 的 scoped 选择器。
- 未覆盖：没有启动浏览器或服务，没有截图、读屏和真实 Web Components 运行时验证，因此暗色/反色实拍、菜单逐条入场、焦点陷阱和 `:empty` 的原生 slot 时序都没有实测。当前演示没有接真实 `NavMenu`，所以参考 story 的 MenuOpen 视觉和键盘路径在当前项目里没有等价验证；参考也没有 `topbar.check.ts`。
- 补充：TopBar 自身没有图标、字号排版、动画或切换状态，这些都来自槽内容，参考同样如此，不作为组件差距。组件层面的 `<header>` banner 语义与参考一致；但当前演示的两个 TopBar 都放在 `<section>` 内，页面不会产生 banner 地标，这属于演示覆盖问题，不是 TopBar 源码问题。


</details>

<a id="audit-motif-brackettitle"></a>

### motif / BracketTitle

- 总体：**严重**
- 差距：1 严重 / 1 中等 / 2 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/motif/BracketTitle.md`

<details>
<summary>展开 BracketTitle 的完整审计</summary>

#### BracketTitle

##### 结论
- 参考对应：`packages/ui/src/components/bracket-title/BracketTitle.tsx`（实现）、`apps/docs/stories/BracketTitle.stories.tsx`（字号 / 入场 / 伴饰 / 窄容器）、`packages/ui/src/styles/theme.css`（`text-4xl`、`animate-fade-in` 令牌）。清单 `checks` 为空，参考仓库没有 bracket-title 的 browser-check。
- 总体差距：严重。
- 一句话：结构、括号 0.4em 间距、300ms + 100ms 错峰淡入和 ARIA 隐藏都是忠实移植；但默认字号 / 字重被本库 `h1–h6` 重置以零特异性 `:where` 覆盖，默认标题实测只有 16px / 400，且 `animate` 从关动态切到开会让标题永久透明。

对齐项（无差距）：三段时间（括号 / 名称 / 括号）均为行内 `<span>`，右括号会跟随名称最后一字；括号 `0.4em` 左右外边距、`overflow-wrap: anywhere`、`--ef-ink-tertiary` + 500 字重、`--ef-fade-in` 300ms `ease-out` + 名称 100ms 延迟、进入视口一次后 disconnect、`prefers-reduced-motion` 全局归零，均与参考一致。无图标、无键盘交互；两个括号均 `aria-hidden="true"`，名称位于原生 `h1–h6` 内，ARIA 结构与参考测试的预期一致（参考 `BracketTitle.test.tsx:11-27`，当前 `BracketTitle.vue:67-78`）。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 默认字号 / 字重被全局 `h1–h6` 重置覆盖：`:where()` 零特异性导致组件默认值输给元素选择器 | `BracketTitle.tsx:43` 根节点用 `text-4xl font-bold`（工具类 specificity 0,1,0）；`theme.css:331-332` 定义 `--text-4xl: 3.25rem`、行高 1；即使有 preflight 的 `h1–h6 { font-size: inherit; font-weight: inherit }`（0,0,1），工具类仍能覆盖 | `BracketTitle.vue:85-92` 把 `font-size: var(--ef-text-4xl)`、`font-weight: 700` 放进 `:where(.ef-bracket-title)`（specificity 0）；`_reset.scss:30-39` 的 `h1,h2,h3,h4,h5,h6 { font-size: inherit; font-weight: inherit }`（0,0,1）胜出。编译产物 `dist/styles.css` 同样是 `:where(.ef-bracket-title[data-v-…])`。本机 Edge headless 对 `dist/styles.css` + 组件 DOM 实测：默认 h3 为 **16px / 400 / line-height 16px**，第二档 inline `font-size: 2rem` 时字重仍为 **400**；括号 class 仍为 500（`BracketTitle.vue:95-98`） | 默认标题只有正文大小、常规字重，名称比括号还细；所有按标准方式引入 `styles.css` 的默认用法都受影响，演示页“默认 4xl”尤其明显 | 严重 |
| 2 | `animate` 从 `false` 动态切到 `true` 后不再建立 `IntersectionObserver`，标题永久透明 | `BracketTitle.tsx:30-36` 把 `disabled: !animate` 交给 `useInView`；`useInView.ts:21-41` 的 effect 以 `disabled` 为依赖，关闭→开启时会重新 observe，元素进入视口后置 `inView` | `BracketTitle.vue:36-51` 只在 `onMounted` 检查一次 `props.animate`，为 false 时直接 return，没有 `watch`；`pending`（56-57）随 prop 变为 true，`is-pending`（60-63、110-112）给出 `opacity: 0`，但没有观察者再置 `inView`。反向 true→false 时旧 observer 也不会像参考那样清理 | 父组件或控制面板把 `animate` 从关到开后，标题一直不可见，只能靠 `:key` 重挂载恢复；动态切换动画开关的用法不可用 | 中等 |
| 3 | 非默认字号的行高固定为 1，没有跟参考字阶配对 | `BracketTitle.stories.tsx:29-31` 用 `text-3xl` / `text-2xl` / `text-lg`；`theme.css:323-330` 对应行高 1 / 1.1 / 1.2（`text-lg` 为 1.25rem / 1.2） | `BracketTitle.vue:89` 根节点固定 `line-height: 1`；`BracketTitle.demo.vue:21-23` 只用 inline `font-size` 改大小，不携带行高 | 换行的 2xl 标题比参考紧约 9%，lg 紧约 17%；多行名称和窄容器下更明显 | 轻微 |
| 4 | 字号演示的 lg 档小于参考与本库令牌 | `BracketTitle.stories.tsx:31` 使用 `text-lg`；`theme.css:323` 为 1.25rem | `BracketTitle.demo.vue:23` 行内写 1.125rem；本库令牌 `_tokens.scss:288` 是 1.25rem | 演示中的“行内 lg”显示 18px 而不是 20px，与文档和令牌不一致（仅演示页） | 轻微 |

##### 需浏览器确认
- 默认标题在亮 / 暗主题下的实际像素截图：静态级联与 headless 计算值已确认 16px / 400，但仍需人工看一眼整体比例和括号视觉重量。
- 2xl / lg 多行标题的换行位置、右括号落点，以及 `line-height` 差异在窄容器中的实际观感。
- 真实滚动中的入场：括号先到、名称晚 100ms、只播一次；建议录屏确认，代码层面的 duration / delay / keyframes 已对齐。
- 屏幕阅读器实际播报的可访问名称（应为“北区仓储站”，不含括号）、以及 forced-colors / 高对比模式下三级墨色括号是否仍可辨。

##### 复核
- 已检查的变体 / 状态：默认 `h3`；`level` 1–6；字号 4xl / 3xl / 2xl / lg；`animate` 开 / 关；`IntersectionObserver` 缺失；`key` 重挂载重播；窄容器换行；亮 / 暗令牌；`prefers-reduced-motion`；两个括号的 `aria-hidden`；DOM 顺序与 `0.4em` 边距。
- 测试覆盖差异：参考 test 断言可访问名称不含括号（`BracketTitle.test.tsx:11-15`）和括号 class（26），当前 test 只断言文本 / `aria-hidden` 数量（`BracketTitle.test.ts:14-23`），未锁定可访问名称或计算样式；#1 这类级联回归不会被现有测试发现。
- 演示脚手架差异（仅演示页，不影响组件）：伴饰标题写死 3rem（`BracketTitle.demo.vue:39`），参考用默认 4xl 3.25rem（`BracketTitle.stories.tsx:58`）；伴饰说明段落没有参考的 `mt-4` 1rem 间距（参考 63，当前 `BracketTitle.demo.vue:44-46`）。
- 未覆盖：真实浏览器截图与屏幕阅读器实测；forced-colors / 高对比；RTL（两边距是物理 `margin-left/right`，与参考一致但未实测）；原生 Web Component 入口；动态切换 `animate` 的运行时验证（仅静态分析）；`npm pack` 后在空项目安装验证。


</details>

<a id="audit-motif-cornerbrackets"></a>

### motif / CornerBrackets

- 总体：**中等**
- 差距：0 严重 / 0 中等 / 2 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/motif/CornerBrackets.md`

<details>
<summary>展开 CornerBrackets 的完整审计</summary>

#### CornerBrackets

##### 结论
- 参考对应：`packages/ui/src/components/corner-brackets/CornerBrackets.tsx`（26–42 行）；画法与变量 `packages/ui/src/styles/utilities.css`（128–148 行）；动效令牌与关键帧 `packages/ui/src/styles/theme.css`（411、569–581 行）；故事 `apps/docs/stories/CornerBrackets.stories.tsx`（17–64 行）；动效基准 `apps/docs/browser-checks/motion.check.ts`（454–508 行，借 ItemSlot 验证同一个 `ef-bracket-in`）；设计说明 `docs/design/elements/brackets-and-markers.md`（41–75 行）。
- 总体差距：轻微（组件本体）；同母题共享工具类另有一处中等。
- 一句话：默认渲染与参考逐项一致——八段 2px L 形、12/16px 臂长、外扩 4px、ink 色、200ms ease-out 只入场、隐藏即无伪元素；差异集中在强制色降级、共享 `.corner-brackets` 工具类、演示页的 Playground/文字细节，以及 rem 与 px 的条件性换算。

##### 差距

###### 组件本体
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 强制色模式多出一圈 outline | `CornerBrackets.tsx:36-41` 只加 `relative corner-brackets after:animate-bracket-in`；`utilities.css:128-148` 只有 `::after` 背景，没有 `forced-colors` 分支；`brackets-and-markers.md:50` 明确“用背景渐变画，不占用 outline（焦点环要另外画）” | `CornerBrackets.vue:68-74` 在 `@media (forced-colors: active)` 给 `[data-visible]` 加 `outline: 2px solid Highlight; outline-offset: 4px`；`dist/styles.css` 已输出该规则 | Windows 高对比模式下当前在四周 4px 处多一圈 2px 系统高亮矩形；参考的括号背景很可能随背景图一起被系统抹掉。子元素同时聚焦时（demo 焦点环 6px），会出现选中框 + 焦点环两圈 | 轻微（偏离；可能是无障碍增强，需产品确认） |
| 2 | 臂长用 rem 而非固定 px | `CornerBrackets.tsx:13-16` 明确 `[--bracket-arm:12px]` / `[--bracket-arm:16px]`；`utilities.css:132` 默认 `--bracket-arm, 12px` | `CornerBrackets.vue:53-57` 用 `0.75rem` / `1rem`。按默认 16px 根字号等于 12/16px；用户把默认字号改成 20px 时会变成 15/20px | 默认无差；只在根字号被放大时臂长比参考长 25%。这是项目“尺寸用 rem”约定的结果，非默认视觉退化 | 轻微（条件性） |

###### 同母题共享样式（不改变 `<CornerBrackets>` 根 DOM）
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| U1 | 公开 `.corner-brackets` 工具类强设 `position: relative` | `utilities.css:128-148` 的 `@utility corner-brackets` 不设 `position`；`brackets-and-markers.md:68` 明确“工具类不替它设 position：宿主本来是绝对定位的时候会被改掉” | `src/styles/utilities.scss:112-114` `.corner-brackets { position: relative; }`；`dist/styles.css` 同样输出。组件本体走 `_mixins.scss:119-139`，不受这一条影响 | 直接用公开工具类的项目若宿主是 `position: absolute/fixed`，会被改成 `relative`，定位与包含块随之改变；`<CornerBrackets>` 用户不受影响 | 中等（仅工具类用户） |
| U2 | 公开工具类没有等价的入场动画入口 | `utilities.css:125` 提示“要它出现时‘落位’，再加 `after:animate-bracket-in`”；`theme.css:411` 提供 `--animate-bracket-in: ef-bracket-in 200ms ease-out both` | `src/styles/utilities.scss:110-134` 只画静态括号，没有 `.animate-bracket-in` / `after:` 工具类；全仓检索 `animate-bracket-in` 无结果。组件本身在 `CornerBrackets.vue:63-65` 硬编码了动画 | 只用公开 `.corner-brackets` 类的纯 CSS 用户无法像参考 Tailwind 用户那样加一个类就得到 200ms 入场；`<CornerBrackets>` 用户不受影响 | 轻微（仅工具类用户） |

###### 演示页与参考故事
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| D1 | 缺 Playground 的 96px inline-block 场景 | `CornerBrackets.stories.tsx:17-25`：外层 `className="inline-block"`，内层 `size-24`（96px）、`text-sm`、`text-ink-secondary`、文字“条目” | `CornerBrackets.demo.vue:15-49` 只有两档臂长（64/112px，带标签）和 8 格矩阵；没有 96px 内联块文字块 | 演示站少一个“组件作为 inline-block 宿主 + 文本内容”的回归样本；不影响组件默认渲染 | 轻微（演示覆盖） |
| D2 | 矩阵数字没有显式等宽，行高也比参考故事松 | `CornerBrackets.stories.tsx:51` 按钮带 `font-tech text-sm`；`theme.css:306-307` 的 `--font-tech` 带 `font-feature-settings: "tnum" 1`；`theme.css:319-320` 的 `text-sm` 行高是 1.4 | `CornerBrackets.demo.vue:92-93` 只写 `font-family: var(--ef-font-tech)` 和 `font-size: var(--ef-text-sm)`；没有 `font-variant-numeric: tabular-nums` / `font-feature-settings: "tnum" 1`，也没写 `line-height`，继承 `_reset.scss:15-16` 的 1.5；项目里已有 `_mixins.scss:164-166` 的 `tabular` mixin 但 demo 未用 | 参考显式开启等宽数字，当前没有；实际数字宽度是否不同取决于 Space Grotesk 默认字形。行盒 21px vs 19.6px，垂直居中时基线可能差约 0.7px。仅演示页，组件本身不承载文字 | 轻微（演示覆盖） |

##### 非差距说明
- 尺寸/颜色/线宽/偏移：`--bracket-arm` 12/16px、`--bracket-width` 2px、`--bracket-offset` 4px、`--bracket-color` 默认 `var(--ef-ink)`，与参考 `utilities.css:130-132` 一致；亮/暗/反色下的 `--ef-ink` 值也与参考 `theme.css` 对应。
- 动效：当前 `CornerBrackets.vue:63-65` 使用 `--ef-duration-fast`（200ms）和 `--ef-ease-exit`（ease-out），与参考 `theme.css:411` 的 `200ms ease-out both` 等价；当前 `_tokens.scss:411-423` 的 `ef-bracket-in` 八层顺序与参考 `theme.css:569-581` 完全一致；`prefers-reduced-motion` 下两边都把动画压到 0.01ms（`_tokens.scss:464-475` 对 `theme.css:705-717`）。
- 切换：`visible` 只控制 `[data-visible]`；隐藏时当前不生成 `::after`，参考同时移除 `corner-brackets` 类，都是直接消失、没有退场动画；true → false → true 会重新播放，和参考一致。
- 交互：组件没有内部事件；demo 用原生 `button` 的 click 切换，键盘 Enter/Space 走原生按钮行为；伪元素 `pointer-events: none`，不挡点击，与参考一致。
- ARIA：参考组件本身不加 ARIA；当前也不加。demo 的 `aria-pressed` 与参考故事 `CornerBrackets.stories.tsx:49` 相同。参考用 `ComponentProps<"div">` 把 `aria-*`、`role`、事件写进类型，当前按 `docs/GUIDE.md:31` 依赖 Vue fallthrough：运行时等价，只有显式消费 `CornerBracketsProps`（`src/types/props.ts:106`）时缺这些原生属性的类型；ARIA 本来应写在子按钮上，因此不列为视觉/运行时差距。
- 类名与 DOM：当前用 `ef-corner-brackets` / `ef-corner-brackets--sm|md` 和 `data-size`（`CornerBrackets.vue:31-41`），参考用 `corner-brackets` + `[--bracket-arm:…]` 且没有 `data-size`。这是项目命名约定，默认渲染无差；额外 `data-size` 只是多一个样式钩子，也会被测试断言（`CornerBrackets.test.ts:18、39`），不构成视觉差距。
- 属性透传边界：参考在 `{...props}` 之后写 `data-visible`，组件值优先；当前模板先写 `data-visible`，Vue fallthrough 后合并，显式给组件传 `data-visible` 会覆盖组件值。正常调用应使用 `visible` prop，故不计入正常差距，仅作为边界行为记录。
- 默认 `visible = true`：参考 `CornerBrackets.tsx:27` 与当前 `CornerBrackets.vue:28` 相同；这与项目 `docs/GUIDE.md:27` 的一般布尔默认值约定不同，但属于参考语义，不列为差距。
- 演示尺寸：参考 `Sizes` 的 `size-16`（64px）/`size-28`（112px）、`gap-8`（32px）、`p-2`（8px），与当前 `.tile` 4rem/7rem、`.row` gap 2rem/padding .5rem 一一对应；矩阵的 4 列 64px、8px 间距、8px 内边距、初始选中第 3 格、标签 01–08 也与参考故事一致。
- 图标：组件和故事都没有图标。
- 测试：参考测试（`CornerBrackets.test.tsx:6-33`）断言文本、类名、`data-visible`、`after:animate-bracket-in` 类和两档臂长；当前测试（`CornerBrackets.test.ts:10-40`）覆盖同样的默认/隐藏/两档状态，但把类名断言换成 `ef-corner-brackets--*` 与 `data-size`，没有等价的动画规则断言，动画回归依赖静态检查/浏览器。参考也没有 CornerBrackets 专属 browser-check，`motion.check.ts` 的角括号用例走的是 ItemSlot。

##### 需浏览器确认
- 真实浏览器里 `::after` 的 `animationName`、`animationDuration`、`animationTimingFunction` 和起止 `background-size`（左上一横一竖应为 `0px 2px` → `12px 2px`、`2px 0px` → `2px 12px`，盒子始终 `-4px`），分别验证初始 `visible=true` 和 false → true。
- 强制色模式：参考是否真的让括号完全消失；当前 outline 与 6px 焦点环叠加后的实际观感，以及 2px Highlight 在相邻格 8px 间距下是否互相挤压。
- 用户把浏览器默认字号设为 20px/24px 时，当前 0.75rem/1rem 臂长（15/20px、18/24px）与参考固定 12/16px 的差异；浏览器缩放会同时缩放 px 与 rem，不能用缩放验证这一点。
- 演示页 96px inline-block 文字块补上后的基线；矩阵单元格 `text-sm` 1.4 行高与当前 1.5 行高在垂直居中时的实际基线差异；以及参考显式 `tnum` 与当前未显式开启时的数字宽度差。
- 参考按钮类没有 `cursor-pointer`，当前 demo `.cell` 显式写了 `cursor: pointer`；参考 Tailwind preflight 是否把 `button` 设为 pointer 需在浏览器里看实际光标，静态源码无法确认。
- 亮/暗/反色主题下默认 ink 括号在 `surface-raised` 上的对比度，以及 `--bracket-color` 覆盖是否按预期生效。
- 窄屏 900px 以下 4×64px 矩阵的溢出/换行行为；参考与当前都没有响应式折行规则。
- 直接把 `.corner-brackets` 工具类加在 `absolute`/`fixed` 宿主上时，当前 `position: relative` 的实际计算值与布局偏移。
- 原生 `<ef-corner-brackets>` 入口下 `visible` 的布尔属性与 prop 映射（默认 true；HTML 属性写法与 `element.visible = false` 的差异），本次未启动 Web Components 运行时验证。

##### 复核
- 已检查的变体/状态：参考故事 Playground（96px 文字块）、Sizes（64/112px）、Selection（8 格单选）；当前 demo 的 Sizes、Selection；`visible` true/false、初始挂载、false → true 重播、选中格切换、`size` sm/md、键盘焦点环、亮/暗/反色令牌、`prefers-reduced-motion`、`forced-colors`、`class/style/aria` 透传、共享 `.corner-brackets` 工具类与 `_mixins.scss`、构建后的 `dist/styles.css`。
- 未覆盖：未启动开发服务，未做浏览器截图/像素测量；未在真实 Windows 高对比模式、真实根字号修改、真实 `ef-corner-brackets` 自定义元素下验证；没有 CornerBrackets 专属 browser-check 可对照。


</details>

<a id="audit-motif-ghosttext"></a>

### motif / GhostText

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 7 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/motif/GhostText.md`

<details>
<summary>展开 GhostText 的完整审计</summary>

#### GhostText

##### 结论
- 参考对应：`packages/ui/src/components/ghost-text/GhostText.tsx` + `apps/docs/stories/GhostText.stories.tsx`（manifest 未提供 browser-check）
- 总体差距：轻微
- 一句话：三种画法、默认字号/字重/字距/颜色、装饰层隐藏与 ARIA 默认值已静态 1:1；未发现默认渲染缺口，剩余差异集中在覆盖契约、令牌化、类型导出和演示页字号。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | `aria-hidden="true"` 不是硬约束，可被使用方透传覆盖 | `GhostText.tsx:35-38` 先展开 `{...props}`，再写死 `aria-hidden="true"`，即使传入 `aria-hidden={false}` 也会被覆盖 | `GhostText.vue:37-41` 在模板里写 `aria-hidden="true"`，但单根节点默认走 Vue fallthrough；用 `createSSRApp` 实测 `<GhostText aria-hidden="false">` 输出 `<span aria-hidden="false">` | 包装组件批量透传 `$attrs` 或 ARIA 时，装饰巨字可能重新暴露给读屏；默认用法仍正确 | 轻微 |
| 2 | 基础排版与装饰全部放进零特异性 `:where`，可被宿主元素选择器覆盖 | `GhostText.tsx:40-44` 的 `block`、`text-ghost`、`pointer-events-none`、`select-none` 都是类级工具类；`decor.ts:5-6` 同样以类形式提供 | `GhostText.vue:47-59` 的 `display` / `font-*` / `line-height` / `pointer-events` / `user-select` 都在 `:where(.ef-ghost-text)` 内；`@vue/compiler-sfc` 编译结果为 `:where(.ef-ghost-text[data-v])`，特异性为 0 | 宿主若有 `span { font-size: …; user-select: text; pointer-events: auto }`（特异性 0,0,1），会覆盖当前全部基础值；参考的类级规则不会。极端全局样式下巨字会变字号、可被选中或拦住点击 | 轻微 |
| 3 | 变体样式特异性高于使用方 class，`solid` 颜色与 `hatch` 透明度无法用普通工具类覆盖 | `GhostText.tsx:39-44` 把 `className` 放在最后，`cn.ts:8-37` 用 tailwind-merge 合并；`GhostText.test.tsx:33-41` 证实 `className="text-6xl"` 会移除默认 `text-ghost`，同理传 `text-white` 会替换 `solid` 的 `text-ink` | `GhostText.vue:63-85` 的变体编译为 `.ef-ghost-text--solid[data-v]` / `--hatch[data-v]`，特异性 0,2,0；使用方 `.text-white` / `.opacity-100` 只有 0,1,0 | 定制巨字颜色或斜纹透明度时，class 写法无效，只能改用行内 `style` 或更强选择器；参考可直接用 class 覆盖。默认值不受影响 | 轻微 |
| 4 | 巨字字号、行高、字距与 Display 宽度轴未进入令牌 | `theme.css:337-341` 定义 `--text-ghost: clamp(5rem, 10.4vw, 12.5rem)`、行高 1、字距 -0.04em、`--tracking-ghost`；`theme.css:303-304` 把 `"wdth" 125` 放在 `--font-display--font-variation-settings` | `GhostText.vue:50-54` 直接硬编码 `clamp(5rem, 10.4vw, 12.5rem)`、`line-height: 1`、`letter-spacing: -0.04em`、`font-variation-settings: "wdth" 125`；`_tokens.scss:283-294` 的字阶止于 `--ef-text-6xl`，没有 ghost 档，也没有 Display 宽度轴令牌 | 默认像素完全一致；但无法通过主题统一重调巨字字号/字宽，参考的主题令牌覆盖能力缺失 | 轻微 |
| 5 | 斜纹步长的主题变量名与参考不同 | `theme.css:382` 为 `--hatch-size: 6px`；`utilities.css:156-166` 的斜纹用 `calc(var(--hatch-size) * 0.7071)` | `_tokens.scss:326` 为 `--ef-hatch-size: 6px`；`GhostText.vue:65-69` 使用 `--ef-hatch-size`，默认值同为 6px | 默认观感一致；从参考迁移样式、在宿主设置 `--hatch-size` 时当前不会响应，只能改 `--ef-hatch-size`。属于命名迁移差异 | 轻微 |
| 6 | 演示页字号偏离 story，默认响应式巨字没有被展示 | `GhostText.stories.tsx:33-39` 三种画法用 `text-6xl` = 6rem（`theme.css:335`）；`GhostText.stories.tsx:48-49` 的 BehindSection 不覆写字号，使用默认 clamp，1440px 宽时约 149.76px | `GhostText.demo.vue:15-19` 三种画法固定 `3.5rem`；`GhostText.demo.vue:25-29` 的 BehindSection 固定 `6rem` | 演示站里的巨字明显小于参考 story；默认 `clamp` 的随视口变化在演示页完全看不到。仅影响演示，不影响组件消费 | 轻微 |
| 7 | 未导出与参考同名的 `GhostTextProps` 类型 | `packages/ui/src/components/ghost-text/index.ts:1-5` 导出 `GhostText`、`GhostTextProps`、`GhostTextVariant` | `GhostText.vue:1-4` 只导出 `GhostTextVariant`；`src/components/index.ts:289-290` 用 `export type *` 转发已有类型，没有完整 Props 别名 | TypeScript 使用者无法引用同名完整 Props 类型；运行时无影响 | 轻微 |

###### 非缺口差异

- 字号覆盖机制不同但结果等价：参考靠 tailwind-merge 删除默认 `text-ghost`（`cn.ts:8-37`、`GhostText.test.tsx:33-41`）；当前靠 `:where` 零特异性让任意字号 class 胜出（`GhostText.vue:47-50`，编译结果已验证）。两者都能换字号。
- 当前在 `utilities.scss:138-154` 另有一份全局 `.ghost-hatch` / `.ghost-outline`，与组件内 `GhostText.vue:63-80` 数值逐项相同（0.75px、6px × 0.7071、1.5px、ink 22%、opacity 0.6）；是重复定义，存在后续漂移风险，但当前没有视觉差。
- 当前演示页给 BehindSection 加了 `border` 和 `--ef-surface-raised` 背景（`GhostText.demo.vue:56-57`），参考 story 没有；纯演示包装差异。
- 两者都不处理图标、动效、键盘或切换动画：GhostText 是纯静态装饰文本，没有可交互状态；`variant` 切换只换 class 与 `data-variant`，这一点参考与当前一致。

##### 已对齐的核对项

| 项目 | 参考 | 当前 |
|------|------|------|
| 根元素与语义 | `<span>`（`GhostText.tsx:35`） | `<span>`（`GhostText.vue:37`） |
| 默认画法 | `hatch`（`GhostText.tsx:30`） | `hatch`（`GhostText.vue:30`） |
| 变体枚举 | `hatch` / `outline` / `solid`（`GhostText.tsx:5`） | 同名（`GhostText.vue:3`） |
| 默认字号 | `clamp(5rem, 10.4vw, 12.5rem)`（`theme.css:337`） | 同值（`GhostText.vue:50`） |
| 行高 / 字距 | 1 / -0.04em（`theme.css:338-339`） | 1 / -0.04em（`GhostText.vue:53-54`） |
| 字体 / 字重 / 宽度轴 | Display 字体、800、`"wdth" 125`（`theme.css:303-304`；`GhostText.tsx:41`） | `--ef-font-display`、800、`"wdth" 125`（`GhostText.vue:49-52`） |
| 排版 | `block`、`uppercase`、`whitespace-nowrap`（`GhostText.tsx:41`） | `display:block`、`text-transform:uppercase`、`white-space:nowrap`（`GhostText.vue:48,55-56`） |
| 斜纹 hatch | `-45deg`、0.75px 线、`calc(6px * 0.7071)` 步长、`--ghost-ink` 回落 `--ef-ink`、`background-clip:text`、`opacity:.6`（`utilities.css:156-166`） | 逐项同值（`GhostText.vue:63-73`） |
| 描边 outline | 1.5px、`--ghost-ink` 回落 ink 22%（`utilities.css:168-172`） | 逐项同值（`GhostText.vue:76-80`） |
| 实心 solid | `text-ink` → `--ef-ink`（`theme.css:624`） | `color: var(--ef-ink)`（`GhostText.vue:84`） |
| 主题墨色 | `#191919` / `#fafafa`（`theme.css:35,117`） | 同值（`_tokens.scss:32,115`） |
| 装饰层保护 | `pointer-events-none select-none forced-colors:hidden print:hidden`（`decor.ts:5-6`） | `pointer-events:none`、`user-select:none`、`@media (forced-colors: active), print { display:none }`（`GhostText.vue:57-58,88-90`） |
| ARIA / 变体钩子 | `aria-hidden="true"`、`data-variant`（`GhostText.tsx:37-38`） | 默认同值（`GhostText.vue:39-40`）；`aria-hidden` 可被透传覆盖见差距 1 |
| 演示容器几何 | `min-h-72`、`overflow-clip`、`px-2 py-6`、`-right-6 -bottom-5`（`GhostText.stories.tsx:48-49`） | `18rem`、`overflow:clip`、`1.5rem 0.5rem`、`-1.5rem/-1.25rem`（`GhostText.demo.vue:25-29,51-55`） |
| 动效 | 无 | 无 |
| 交互 | 无（不可点、不可选） | 无（`pointer-events:none`、`user-select:none`） |

##### 需浏览器截图确认

- `hatch` 的 0.75px 斜纹与 `background-clip:text` 在 Chromium/Edge 下的抗锯齿、缩放 125%/200% 时是否与参考一致；静态数值相同，但亚像素线宽需真机确认。
- 组件默认 `clamp(5rem, 10.4vw, 12.5rem)` 在 1440 / 1024 / 390px 视口下的实际字高；演示页把字号写死，截图无法验证默认响应式值。
- 深色与反色主题下 `hatch`（ink 0.6）和 `outline`（ink 22%）在 `--ef-surface` / `--ef-surface-raised` 上的实际对比度。
- `forced-colors: active` 与打印预览下是否整层消失；静态规则与参考一致，仍需浏览器模拟确认。
- 差距 2、3 的级联结论建议在真实宿主页里用 computed style 复核：全局 `span` 规则能否覆盖基础样式，以及 `class="text-white"` / `class="opacity-100"` 对变体的实际效果。
- Archivo 未加载时的回退字体下，`"wdth" 125` 失效后的字宽与截断位置是否仍可接受；参考与当前依赖同一字体栈，但本机字体环境影响明显。

##### 复核

- 已检查的变体/状态：`hatch` / `outline` / `solid` 三种画法、默认值、`variant` 热切换、`data-variant`、默认/自定义字号、字体族与宽度轴、字重、行高、字距、大小写、换行、三套颜色与 `--ghost-ink` 回落、装饰层指针/选择、`forced-colors`、打印隐藏、`aria-hidden`、class/style 透传、演示页与 story 的尺寸/容器几何、测试覆盖。
- 未覆盖：真实浏览器截图与打印输出、Safari/Firefox 的 `background-clip:text` 表现、Web Component 入口下 `aria-hidden`/class 的透传路径、宿主应用实际 CSS 顺序下的级联结果、无 browser-check 文件可对照。


</details>

<a id="audit-motif-hatch"></a>

### motif / Hatch

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 6 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/motif/Hatch.md`

<details>
<summary>展开 Hatch 的完整审计</summary>

#### Hatch

##### 结论
- 参考对应：`packages/ui/src/components/hatch/Hatch.tsx`（React + Tailwind）、`apps/docs/stories/Hatch.stories.tsx`、`Hatch.test.tsx`；清单没有 Hatch 专属 browser-check，最近的只有 `narrow.check.ts:501-508` 对文档页 190px 宽工具条文字的检查。设计依据见 `docs/design/elements/stripes-and-strips.md:9-42,52,62`。
- 总体差距：轻微
- 一句话：`-45°` 斜纹、6px 方格（周期 `6 × 0.7071`）、三档线宽与颜色、透明底、`aria-hidden`、`data-density`、`pointer-events` / `user-select`、强制色与打印隐藏都与参考一致；组件本身没有图标、文字排版、尺寸默认值、动效、切换或键盘状态，剩余差距集中在类名 / CSS 变量契约、类型面和少数边界行为。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 根类名没有沿用参考的公开工具类 | `Hatch.tsx:16-20` 映射为 `bold -> hatch`、`mid -> hatch hatch-mid`、`fine -> hatch hatch-fine`；`Hatch.tsx:32` 把它拼进根 class；参考测试 `Hatch.test.tsx:10,17-24` 也断言这些类名。当前项目已在 `src/styles/utilities.scss:14-31` 定义了同名 `.hatch` / `.hatch-mid` / `.hatch-fine`。 | `Hatch.vue:29` 输出 `ef-hatch` 加 `ef-hatch--{density}`；`Hatch.vue:38-58` 另写一套 scoped 规则，根元素没有 `hatch` / `hatch-mid` / `hatch-fine`。 | 按参考或项目工具类文档写 `.hatch-mid`、`.hatch-fine` 覆写时，Hatch 组件不会命中；以 `.hatch` 为钩子的外部 CSS 也匹配不到组件。即使加自定义 class，scoped `.ef-hatch[data-v-…]` 的特异性也高于普通单类，背景图 / 条纹覆写不生效。默认斜纹视觉仍然正确。 | 轻微 |
| 2 | 斜纹格距的 CSS 变量名与参考不同 | `theme.css:382` 定义 `--hatch-size: 6px`，`utilities.css:18` 的 `hatch` 使用它；设计文档 `stripes-and-strips.md:32` 也把 `--hatch-size` 当作公开令牌。 | `Hatch.vue:43` 读取 `--ef-hatch-size`；当前 `_tokens.scss:326` 定义 `--ef-hatch-size: 6px`。 | 照参考文档在容器上写 `--hatch-size: 8px` 不会改变当前 Hatch 的格距；项目内部使用 `--ef-` 前缀时仍一致。 | 轻微 |
| 3 | 导出的 `HatchProps` 丢掉 div 的其余属性 | `Hatch.tsx:7` 定义为 `Omit<ComponentProps<"div">, "children"> & { density?: HatchDensity }`，`hatch/index.ts:1` 导出该类型。 | `src/types/props.ts:117` 用 `InstanceType<typeof Hatch>["$props"]`，而 `Hatch.vue:21-27` 只声明了 `density`，所以当前 `HatchProps` 实际只有 `{ density?: HatchDensity }`。 | 运行时 `class` / `style` / `data-*` / 事件仍能通过 Vue attrs 透传；TypeScript 用户用 `HatchProps` 包装组件或传 `class`、`style` 时会报错，失去参考的完整 div 类型。 | 轻微 |
| 4 | `aria-hidden` 与 `data-density` 可被调用方透传属性覆盖 | `Hatch.tsx:29` 先展开 `{...props}`，`Hatch.tsx:30-32` 再硬编码 `aria-hidden="true"`、`data-density` 和 `className`；调用方无法改这两项。 | `Hatch.vue:33` 的 `aria-hidden` / `data-density` 是模板属性；Vue 单根组件会通过 `cloneVNode(root, fallthroughAttrs)` 合并 `$attrs`（`node_modules/@vue/runtime-core/dist/runtime-core.esm-bundler.js:4910`），`mergeProps` 中后传入的属性覆盖先前的（同文件 `8393-8416`）。 | 正常使用无影响；若包装层 `v-bind="$attrs"` 带了 `aria-hidden="false"` 或冲突的 `data-density`，装饰节点会重新进入辅助技术树，或属性与实际 density 不一致。 | 轻微（边界） |
| 5 | 空值 / 非法 `density` 的回退与参考相反 | `Hatch.tsx:16-20` 的映射表对未知值取不到类名，`Hatch.tsx:32` 的 `cn` 会忽略 `undefined`，根元素没有 `hatch`，因此不画斜纹；只有 `density` 未传（`undefined`）时 `Hatch.tsx:26` 的默认值才回到 `bold`。 | `Hatch.vue:29` 总会输出 `ef-hatch`；`density=""` 或非法值得到 `ef-hatch--`，而 `Hatch.vue:38-44` 的基础规则不依赖 modifier，仍然画 bold 斜纹。 | 原生入口或无类型调用里，`<Hatch density />` 或错误值会意外显示粗斜纹；参考对应情况是不显示纹理。 | 轻微（边界） |
| 6 | 测试没有锁住参考的装饰类与隐藏行为 | `Hatch.test.tsx:7-10` 断言 `aria-hidden`、`hatch`、`pointer-events-none`；`Hatch.test.tsx:13-25` 断言三档修饰类。 | `Hatch.test.ts:8-28` 只断言 `ef-hatch`、`ef-hatch--*`、`data-density` 和 class 透传；没有断言 `pointer-events: none`、`user-select: none`、强制色 / 打印隐藏。 | 当前实现本身正确；后续若把点击穿透、选中或打印隐藏改坏，测试不会失败，属于回归护栏缺口。 | 轻微 |

##### 需浏览器确认
- 1 倍屏上的摩尔纹与亮度不均：参考设计文档 `stripes-and-strips.md:52` 明确提示 6px 斜纹在 1x 屏可能不稳定，需在亮色 / 暗色实拍确认；静态 CSS 两边相同，但渲染设备会放大差异。
- 暗色与 `data-theme="inverse"` 下三档的实际对比：`mid` 固定为 `#484848`，`bold` / `fine` 跟随 `--ef-ink`；需确认压在 `--ef-control` `#383838` 和暗色表面上的可见度是否与参考故事一致。
- `fine` 档在 `border: 1px solid var(--ef-line)` 的格子上，1x 屏是否仍能看出是斜纹而不是纯灰块。
- `forced-colors: active` 和打印预览下是否完全不占空间：静态已确认 `display: none`，但仍需在浏览器确认没有残留高度或打印分页影响。
- 工具条压到 190px 时“已选 3 项”是否保持一行：参考 `narrow.check.ts:501-508` 专门检查这一点；当前 `Hatch.demo.vue:69` 已写 `white-space: nowrap`，但按钮换行仍可能改变实际结果。

##### 复核
- 已检查的变体 / 状态：`bold`（默认）、`mid`、`fine`；`undefined`、空字符串、非法 density；`class` / `style` / 任意 attrs 透传；亮色、暗色、`data-theme="inverse"`；`forced-colors`、打印；垫在工具条下面的绝对定位用法；190px 窄宽；演示与测试覆盖。
- 已确认对齐：`-45deg` 方向、6px 方格与 `0.7071` 周期、三档线宽 `1.9px` / `1.5px` / `0.75px`、三档颜色 `ink 5%` / `#484848` / `ink 60%`、透明底、无内建尺寸（宽高由调用方给）、`aria-hidden="true"`、`data-density`、`pointer-events: none`、`user-select: none`、强制色与打印隐藏；组件没有动效、切换、键盘或焦点行为。
- 演示对齐：`Hatch.demo.vue:12-38` 覆盖参考故事的“三档”与“工具条”两种用法，`h-12`（3rem）、`max-w-md`（28rem）、`bg-surface-muted`、`bg-control`、`border-line`、工具条 `padding: 0.5rem 0.75rem` / `gap: 0.5rem`、按钮 `size="sm"` 均与 `Hatch.stories.tsx:18-57` 对应；没有缺变体。
- 未覆盖：真实浏览器截图与像素对比、Storybook 交互式 args 控件、原生 Web Component 入口的空属性 / 插槽时序、`npm pack` 后在空项目中的消费者验证；参考侧没有 Hatch 专属 browser-check，无法做自动像素对照。


</details>

<a id="audit-motif-hazardstripe"></a>

### motif / HazardStripe

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/motif/HazardStripe.md`

<details>
<summary>展开 HazardStripe 的完整审计</summary>

#### HazardStripe

##### 结论
- 参考对应：`packages/ui/src/components/hazard-stripe/HazardStripe.tsx`（12–15 行两档高度，22–34 行组件，29–30 行 `aria-hidden`）；斜纹公式在 `src/styles/utilities.css`（38–45 行），装饰层契约在 `src/lib/decor.ts`（5–6 行）与 `packages/ui/README.md`（789 行）；故事在 `apps/docs/stories/HazardStripe.stories.tsx`（29–58 行）。清单中该条目的 `checks` 为空，没有独立 browser-check。
- 总体差距：轻微
- 一句话：条纹公式、黄黑颜色、两档高度、宽度和默认 `aria-hidden` 都与参考一致；缺口集中在纯装饰层的点击穿透/不可选中未实现、`aria-hidden` 可被调用方覆盖、`--hazard-size` 回落单位不一致，以及演示页危险区没有使用参考的 raised 面板。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 缺少装饰层的 `pointer-events: none` 与 `user-select: none`，条纹可能拦截点击和被选中 | `packages/ui/src/lib/decor.ts:5-6` 定义 `pointer-events-none select-none forced-colors:hidden print:hidden`；`HazardStripe.tsx:32` 把 `decor` 放进 `className`；`packages/ui/README.md:789` 明确所有母题“对读屏隐藏、不挡点击” | `HazardStripe.vue:35` 只有 `aria-hidden="true"`；`HazardStripe.vue:40-60` 的 `.ef-hazard-stripe` 没有 `pointer-events` / `user-select`；同目录 `Hatch.vue:45-46`、`Texture.vue:42-43` 都实现了这两条，说明当前组件漏配 | 正常文档流内无差；一旦把条纹绝对定位叠在按钮或面板边缘上，6px/12px 的整条会吃掉点击并参与文本选择，与参考“纯装饰、不挡操作”的契约相反 | 轻微 |
| 2 | `aria-hidden` 只保证默认值，调用方传入 `aria-hidden="false"` 会被透传并覆盖 | `HazardStripe.tsx:27-33` 先展开 `{...props}`，随后固定写 `aria-hidden="true"`，调用方无法关闭；`HazardStripe.test.tsx:9` 验证默认隐藏 | `HazardStripe.vue:35` 在模板上写 `aria-hidden="true"`，但 Vue 默认 attrs 透传会把同名属性合并到根节点；实测 `<HazardStripe aria-hidden="false" />` 的 SSR 输出为 `aria-hidden="false"`。当前测试 `HazardStripe.test.ts:11` 只覆盖默认 `true` | 消费方误传即可让一个空装饰 `div` 暴露给读屏，失去参考“始终对读屏隐藏”的保证；默认可访问性不受影响 | 轻微 |
| 3 | `--hazard-size` 的回落值从参考的固定 `12px` 变成 `0.75rem`，且组件另写了一份渐变而不是复用全局 `.hazard` | `packages/ui/src/styles/utilities.css:41-43` 使用 `var(--hazard-size, 12px)`；`docs/design/elements/stripes-and-strips.md:68,83` 明确“每条约 12px”、`sm` 6px / `md` 12px | `HazardStripe.vue:44-46` 使用 `var(--hazard-size, 0.75rem)` 和 `calc(var(--hazard-size, 0.75rem) * 2)`；`src/styles/utilities.scss:38-40` 的全局 `.hazard` 仍使用 `12px` | 在默认 16px 根字号下两边都是 12px，无差异；当浏览器默认字号或 `html` 字号改为 20px 时，当前条纹周期变为 15px，参考仍为 12px，条纹密度和相位不同。组件与全局 `.hazard` 也因此存在默认值漂移风险 | 轻微 |
| 4 | 演示页的危险操作区不是参考的 `Panel`，底色使用了页面色 `surface` 而不是 `surface-raised`，标题到说明的间距也偏大 | `apps/docs/stories/HazardStripe.stories.tsx:44-55` 使用 `Panel` + `PanelBody`；`Panel.tsx:15` 为 `bg-surface-raised text-ink`；`Panel.tsx:76-78` 为 `p-4`；说明文字 `mt-1`，按钮组 `mt-4` | `HazardStripe.demo.vue:23-32` 使用本地 `.danger` 容器；`HazardStripe.demo.vue:49` 设 `background: var(--ef-surface)`；`HazardStripe.demo.vue:50` 的 body 为 `gap: 0.5rem; padding: 1rem`，标题到说明的间距是 0.5rem | 亮色下演示危险区是 `#fff` 页面底、只靠 1px 边框分层，参考是 `#fafafa` 的 raised 面板；暗色下为 `#141414` 对 `#1f1f1f`。这会让演示页看起来比参考更“平”，但真实 `HazardStripe` 输出不受影响 | 轻微（仅演示） |

##### 需浏览器确认
- 条纹在元素左右端点和面板边角处的相位/接缝，以及 1×/1.25×/2× DPR 下 `-45deg` 斜纹的摩尔纹与抗锯齿表现；两边渐变公式一致，但仍需截图确认像素观感。
- 亮色、暗色和 `data-theme="inverse"` 下黄色 `#fffa00` 与黑色 `#191919` 的实际对比，尤其是暗色页面中黑条融入 `#141414` 背景后是否仍能读出条纹。
- 高对比模式（`forced-colors: active`）和打印预览中，当前合并媒体查询 `@media (forced-colors: active), print { display: none }` 是否与参考的 `forced-colors:hidden print:hidden` 表现一致。
- 将 `HazardStripe` 绝对定位覆盖在按钮或链接上时，当前组件是否确实拦截点击、参考是否保持点击穿透；CSS 静态检查已确定缺少 `pointer-events: none`，实际症状需浏览器 hit-test。
- 把根字号改成 20px 后，当前条纹周期 15px 与参考固定 12px 的肉眼差异；常规 16px 根字号下预计无差。

##### 复核
- 已检查的变体/状态：
  - 默认 `md`、`sm` 两档；`Sizes` 故事与 `HazardStripe.demo.vue` 的“两档条高”对应。
  - 独立窄条与 `DangerZone` 面板顶边；`HazardStripe.stories.tsx:41-58` 与 `HazardStripe.demo.vue:21-34` 对应。
  - `Playground` 故事（`HazardStripe.stories.tsx:29`）只是 Storybook 的默认参数入口；当前 demo 没有独立“Playground”区块，但默认 `md` 已由“两档条高”覆盖，不构成组件差异。
  - 渐变方向 `-45deg`、黄色 `--ef-signal` / `#fffa00`、黑色 `--ef-neutral-900` / `#191919`、`sm` = 6px、`md` = 12px、`width: 100%` 均与参考一致（`HazardStripe.vue:42-55` 对 `utilities.css:38-45`、`HazardStripe.tsx:12-15`）。
  - `aria-hidden="true"`、不可聚焦、无 `role`、无事件处理；参考与当前都是纯静态装饰层。
  - `forced-colors` / `print` 隐藏语义：当前 `HazardStripe.vue:57-60` 与参考 `decor.ts:5-6` 等价。
  - `size` 的默认值、切换和 `data-size` 输出；`HazardStripe.test.ts:8-23` 覆盖默认 `md` 和 `sm` 的类名切换。
  - 无图标、无文本排版、无动效/过渡、无开关或拖拽交互；这些维度两边都不存在，不需要对齐。
- 非差距说明：
  - 颜色和渐变完全一致：`HazardStripe.vue:44-46` 与 `utilities.css:39-43` 的 `repeating-linear-gradient(-45deg, var(--ef-signal) 0 12px, var(--ef-neutral-900) 12px 24px)` 等价（默认根字号下）。
  - `class` / `style` / `id` / `data-*`：当前是单根节点且未关闭 `inheritAttrs`，Vue 会自动透传，和参考 `{...props}` 的常规用法等价。例外是高度/背景这类与组件 scoped 规则冲突的属性，外部 utility 的权重低于 `.ef-hazard-stripe[data-v-*]`，覆盖不如参考自由；标准用法应使用 `size`，不建议依赖外部覆盖。
  - 额外属性：当前根节点多一个 `data-size`（`HazardStripe.vue:35`），参考没有；只是调试/样式钩子，无视觉和 ARIA 影响。
  - 组件测试：当前测试检查 `data-size` 和两档类名，参考测试检查 `hazard` / `h-3` / `w-full` / `h-1.5` 与 `aria-hidden`；覆盖重点不同，但默认行为和 `sm` 档都有覆盖。当前测试没有覆盖“装饰层不可点击”和 `aria-hidden` 被外部覆盖这两种情况。
- 未覆盖：未启动开发服务，未做浏览器截图、像素测量、真实读屏器和高对比/打印实测；该组件没有独立 browser-check，参考侧也没有可对照的 check 文件。


</details>

<a id="audit-motif-registrationstrip"></a>

### motif / RegistrationStrip

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 2 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/motif/RegistrationStrip.md`

<details>
<summary>展开 RegistrationStrip 的完整审计</summary>

#### RegistrationStrip

##### 结论
- 参考对应：`packages/ui/src/components/registration-strip/RegistrationStrip.tsx`；Storybook `apps/docs/stories/RegistrationStrip.stories.tsx`（Playground / Orientations / UnderName / BesideLabels）；无 `browser-checks`。
- 总体差距：**轻微**。
- 一句话：三段色、横竖尺寸、`rule` 灰线、颜色令牌、`data-orientation` 与 `aria-hidden` 均已对齐；组件本体只缺装饰层共用的 `pointer-events: none` / `user-select: none`，另有演示页排版与参考故事不一致。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 装饰条未禁用指针事件与文本选择 | `packages/ui/src/lib/decor.ts:5-6` 定义 `pointer-events-none select-none`；`RegistrationStrip.tsx:35` 把 `decor` 拼到根节点 | `src/components/motif/RegistrationStrip.vue:57-99` 只设置布局、尺寸、颜色和 `forced-colors/print` 隐藏；同目录 `Hatch.vue:45-46`、`Texture.vue:42-43`、`GhostText.vue:57-58` 都设置了这两条 | 色条被绝对定位、负边距或叠到可点击区域上时，3px 高的根节点会截获 hover/click；拖动选择时色条会进入选区（无文字，高亮很弱） | 轻微 |
| 2 | 演示页“标签组的末尾”间距与参考故事不同 | `RegistrationStrip.stories.tsx:47-52` 用 `gap-3`（0.75rem / 12px）连接标签组与竖条 | `RegistrationStrip.demo.vue:31-37` 复用 `.row`，同文件 `:52` 定义 `gap: 2.5rem`（40px） | 演示里竖条离标签过远，弱化了“贴在标签组末尾”的紧凑关系；库组件本身不受影响 | 轻微（仅演示） |
| 3 | 演示页“名称下方的分隔线”标题字号偏大 | `RegistrationStrip.stories.tsx:35` 使用 `text-3xl`（1.875rem / 30px） | `RegistrationStrip.demo.vue:23` 内联 `font-size: 2.5rem`（40px） | 演示页标题与色条的比例大于参考故事；`rule` 行为本身不受影响 | 提示（仅演示） |
| 4 | 未导出与参考同名的 Props 类型 | `RegistrationStrip.tsx:7-12` 导出 `RegistrationStripProps = Omit<ComponentProps<"div">, "children"> & { orientation; rule }`；`index.ts:1-5` 再导出 | `RegistrationStrip.vue:20-28` 使用匿名 `defineProps`，组件只导出 `RegistrationStripOrientation`（`:3`）；运行时 `class/style/id/data-*` 仍由 Vue `$attrs` 自动落到根节点 | TS 使用者无法导入 `RegistrationStripProps`；渲染和属性透传不受影响 | 提示 |

##### 需浏览器确认
- 色条叠在按钮或链接上时是否真的截获点击：静态可确定当前没有 `pointer-events: none`，但实际命中范围需浏览器 DevTools 的 hit-test 截图确认。
- 3px 色条在 125% / 150% 缩放和高 DPI 下的实际像素厚度与抗锯齿表现；参考与当前同为 `3px`，预期一致。
- 竖条与相邻标签组的基线/垂直对齐；参考与当前都使用 inline-flex 纵排，静态结构一致，最终像素位置需截图确认。

##### 复核
- 已检查的变体/状态：`horizontal` 默认态；`vertical`；`rule`；`vertical + rule`（参考与当前都忽略灰线）；`data-orientation`；`aria-hidden="true"`；`forced-colors: active` 与 `print` 隐藏；品红/青/黄三段颜色；横条每段 64px、高 3px；竖条每段 6 × 14px；`rule` 段 `flex: 1` + `min-width: 0`；根节点 `max-width: 100%`。
- 颜色核对：参考 `theme.css:293-295` 为 `#ec008c / #00aeef / #fff200`，当前 `src/styles/_tokens.scss:270-272` 数值相同；参考 `bg-line` 映射 `--color-line: var(--ef-line)`，当前灰线用 `var(--ef-line)`，语义一致。
- 结构与可访问性：参考根节点 `aria-hidden="true"` + `data-orientation`，当前一致；三段顺序品红→青→黄，一致；均为纯装饰、无图标、无动效、无切换、无键盘交互。
- 属性透传：参考通过 `...props` 接收任意 div 属性；当前 Vue 单根节点自动透传 `class/style/id/data-*`，运行时等价，仅类型面缺具名 Props 导出。
- 演示覆盖：参考四个故事（Playground、横竖条、名称下分隔线、标签组末尾）在当前 demo 中都有对应；演示页的间距/标题字号差异见上表第 2、3 条。
- 未覆盖：真实浏览器截图、打印预览、原生自定义元素 `<ef-registration-strip>` 的实际渲染；组件无焦点态和交互态，未做键盘测试。


</details>

<a id="audit-motif-sectiontitle"></a>

### motif / SectionTitle

- 总体：**中等**
- 差距：0 严重 / 1 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/motif/SectionTitle.md`

<details>
<summary>展开 SectionTitle 的完整审计</summary>

#### SectionTitle

##### 结论
- 参考对应：`packages/ui/src/components/section-title/SectionTitle.tsx`、`SectionTitle.test.tsx`、`hooks/useInView.ts`、`icons/ArrowCorner.tsx`、`styles/theme.css`、`apps/docs/stories/SectionTitle.stories.tsx`；参考侧没有 `browser-checks/sectiontitle.check.ts`（清单 `checks` 为空），`motion.check.ts` 也没有直接断言这个组件。
- 总体差距：中等
- 一句话：四种变体的 DOM 结构、箭头图标、尺寸/间距、字体档位、颜色、三段入场动效和 ARIA 基本逐项对齐；唯一功能性缺口是“非 standard / animate=false 启动后再启用”时观察器不会重建，标题可能永久停在 `opacity: 0`；其余是 meta 缺 `tnum`、空值仍渲染、ref/类型/演示覆盖等外围差异。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 从非 `standard` 或 `animate=false` 动态切到可入场状态后，观察器不会建立 | `SectionTitle.tsx:52-53` 用 `useInView({ disabled: !reveal })`；`useInView.ts:21-41` 的 effect 依赖 `disabled`/`inView`，禁用时清理、启用时重建观察器，且 `IntersectionObserver` 不存在时直接返回可见终态 | `SectionTitle.vue:68-71` 定义 `reveal`/`inView`；`:74-89` 只在组件 `onMounted` 且当次 `reveal` 为真时创建 observer，`:91` 只在卸载时断开；`:94-100` 用 `is-pending` 隐藏 meta/latin/title/slider/arrow。没有 `watch(reveal)`。若初始 `variant="plain"` 或 `:animate="false"`，之后改为 standard / animate=true，`inView` 永远为 false，标题保持 `opacity: 0`、滑块停在 `translateX(-100%)` | Storybook args 或运行时绑定切换变体/动画开关时，整块标题空白；默认静态挂载和默认 standard 不受影响 | 中等 |
| 2 | meta 顶部微文字没有 `tnum` 等宽数字 | `theme.css:306-307` 定义 `--font-tech--font-feature-settings: "tnum" 1`；`SectionTitle.tsx:147` meta 使用 `font-tech text-xs`，Tailwind v4 的字体工具会把该 feature setting 一并输出为 `font-feature-settings` | `SectionTitle.vue:296-302` 的 `.ef-section-title__meta` 只写 `font-family: var(--ef-font-tech)`，没有 `font-feature-settings`；项目里已有 `tabular` mixin（`_mixins.scss:163-167`），但这里未使用 | `// 第七勘探队　2026.10.08` 这类日期数字按比例宽度排版，与参考的等宽数字节奏不同；只在 Space Grotesk 实际带 `tnum` 字形时可见 | 轻微 |
| 3 | 空字符串或空插槽仍会生成空元素，参考按 truthy 跳过 | `SectionTitle.tsx:86`、`:92`、`:120`、`:126`、`:144`、`:178` 都是 `illustration &&`、`subtitle &&`、`latin &&`、`meta &&` 的条件渲染 | `SectionTitle.vue:61-66` 用 `!== undefined` 判断，`:126`/`:131`/`:150`/`:158`/`:168` 据此渲染。`meta=""` 会留下带 `margin: 0 0 0.5rem` 的空 `<p>`（`:296-302`）；`latin=""` 会占一个 flex 项并触发 `.5rem`/`.75rem` 的 gap；空 `#illustration` 插槽在 ≥24rem 时仍会显示一个 `display:block` 的空 wrapper，并产生 1rem/1.5rem 的 flex gap（`:217-228`、`:390-394`） | 传空字符串或“插槽存在但内容为空”时会多出 0.5rem–1.5rem 的空白；正常非空用法无差 | 轻微 |
| 4 | 组件 `ref` 不转发到根 `<header>` | `SectionTitle.tsx:48` 接收 `ref: forwardedRef`，`:55-59` 把调用方 ref 与内部 `inViewRef` 合并；`SectionTitle.test.tsx:59-71` 明确断言 ref 是 `HTMLElement` | `SectionTitle.vue:69` 只有内部 `header` ref，`:114` 绑定到 `<header>`；没有 `defineExpose` 或 ref 合并。Vue 里组件上的 `ref` 拿到的是组件实例，不是 header 元素 | 想量 header 尺寸、聚焦或给 header 挂观察器的父组件必须改写成 `$el`；与参考测试锁定的 API 不一致 | 轻微 |
| 5 | 公开 `SectionTitleProps` 没有并入原生 `<header>` 属性 | `SectionTitle.tsx:8` 是 `Omit<ComponentProps<"header">, "title"> & { ... }`，因此 `id`、`aria-*`、`data-*`、事件处理器都在类型面上 | `SectionTitle.vue:32-49` 只声明库内 props；`src/types/props.ts:147` 是 `SectionTitleProps = InstanceType<typeof SectionTitle>["$props"]`。模板 fallthrough 仍会把属性落到 header，但 TSX/严格类型消费方拿不到原生属性的补全 | 在 TSX 里给 header 加 `id`、`aria-label`、`data-*` 或事件时类型不完整；默认模板用法不受影响 | 轻微 |
| 6 | 演示没有参考的入场动画重播场景 | `SectionTitle.stories.tsx:38-56` 的 `Entrance` 用 `useState(run)` + `key={run}` 重挂，并配“重播”按钮和“滑块滑入 → 箭头转正 → 文字淡入，只播一次”的说明 | `SectionTitle.demo.vue:9-72` 覆盖 standard/plain/band/窄容器/side，没有重播按钮，也没有显式的 pending/playing 状态演示 | 演示站无法手动验证“只播一次/重播”和 0/100/200ms 顺序；组件本身可通过重挂触发 | 轻微 |

##### 已对齐、不计差距的项

- 语义与结构：四种变体都是 `<header>` 包真正的 `h1`–`h6`（默认 h2）；plain 的短竖条、band/side 的插图 wrapper、standard 的滑块与箭头都 `aria-hidden`；latin 默认 `aria-hidden="true"`，`latinHidden=false` 时移除。
- 图标：两边都是同一条 `ArrowCorner` path（`M5 5l14 14M19 7v12H7`），24 格、2px 描边、平头端点、尖角、`currentColor`、`aria-hidden`、`focusable="false"`；默认尺寸都是 20px（参考 `size={20}`，当前 `1.25rem`，16px 根字号下等价）。
- 尺寸/间距：滑块 6.5×2rem、箭头右内边距 0.375rem、plain 竖条 0.25×1.5rem、plain gap 0.75rem、standard meta 下边距 0.5rem、行 gap 0.5rem、标题上边距 0.25rem；band 的 4/6rem 最小高、1/1.5rem gap、1/2.5rem 水平内边距、20/24/28rem 容器断点；side 的基础 0.75/1rem、≥48rem 的 1.5/0.75rem 逻辑内边距、48rem 视口断点和 `vertical-rl`，全部与参考数值一致。
- 排版：plain 2rem/700/1.1，band 副题 1rem→1.25rem/300/1.25，band 主题 1.5→2→2.5rem/500/1.1→1，side 标题 0.875rem/500/1.4，side latin 2rem/500/1.1，standard latin 1.5rem/500/2rem，standard 标题 2rem/700/1.1；大小写、`wrap-anywhere`、`min-w-0`、`max-w-full` 都对得上。唯一排版差是上面的 meta `tnum`。
- 颜色：band/side accent 用 `--ef-action` + `--ef-on-action`，side muted 用 `--ef-surface-muted` + `--ef-ink`，滑块固定 `--ef-neutral-300` + `--ef-neutral-900`，meta 用 `--ef-ink-secondary`，与参考令牌值一致（亮/暗主题值相同）。
- 动效：滑块 `translateX(-100%) → 0`、箭头 `rotate(-45deg) → 0`、文字 `opacity 0 → 1`；都是 300ms ease-out + `both`，延迟 0/100/200ms；进入视口只播一次；全局 `prefers-reduced-motion` 规则把延迟归零并停在终态（参考 `theme.css:705-717`，当前 `_tokens.scss:464-475`）。
- 响应式：band 用自身宽度做容器查询，不是视口；side 是唯一使用视口断点的变体，正好对应参考 README 的约定（`components/README.md:144`）。
- 状态/交互：两边都没有 hover、focus、active、disabled、点击、键盘或可切换状态；SectionTitle 只是静态标题和一次性入场。

##### 需浏览器确认

- 入场三段的真实帧序、滑块裁剪、箭头转动和文字淡入是否与参考录屏一致；静态 CSS 数值已对上，但本次没有启动演示站。
- `side` 在 ≥48rem 的竖排效果：`writing-mode: vertical-rl` 下中文小标与英文大字的实际堆叠、色带宽度/高度、`align-self: stretch` 的拉伸结果；静态断点和逻辑内边距一致，真实字体度量仍需截图。
- band 在 320/384/448px 三个边界附近的换行、高度和插图出现时机；`Wetland Archive` / `Survey Division` 在真实字体下是否溢出或把色带撑高。
- meta 的 `tnum` 实际字形差：Space Grotesk 是否带等宽数字，以及日期在等宽/比例数字下的宽度差。
- 箭头 `size="1.25rem"` 在根字号不是 16px 时会随 rem 缩放，参考固定 20px；默认 16px 下已确认同为 20px，非默认根字号需要单独截图/决策。
- 亮色、暗色和反转主题块内的 band/side/slider 对比度；令牌值一致，但实际父级主题和反色类可能改变结果。
- 原生自定义元素入口的插槽时序与属性透传；本次只审了 Vue 组件。
- 参考侧没有 SectionTitle 的 browser-check，无法做自动像素对照。

##### 复核

- 已检查的变体/状态：standard（有/无 meta、有/无 latin、animate true/false、默认 h2 与 level=3）、plain、band（180/280/420px 窄容器、有/无插图、20/24/28rem 三档边界）、side（accent/muted、<48rem 横排、≥48rem 竖排、有/无插图）、入场 pending/playing/只播一次、减少动态效果、空字符串/空插槽、动态 variant/animate 切换、外部 class/attrs、组件 ref、亮/暗令牌。
- 实现差异（默认无可见影响）：当前根节点恒带 `data-variant`，参考没有；当前用 scoped SCSS（如 `.ef-section-title--band[data-v-…]` 特异性 0,2,0），参考用 utility + `cn`/tailwind-merge，调用方用普通 class 覆盖根背景/内边距/display 时需要更高特异性；当前箭头用 rem，参考固定 20px（16px 根字号下等价）。
- 未覆盖：真实浏览器截图/录屏、Storybook args 控件、屏幕阅读器实际朗读、原生 Web Component 入口、RTL/打印/`forced-colors`、运行时切换 `prefers-reduced-motion`；参考侧没有 SectionTitle 的 browser-check。


</details>

<a id="audit-motif-texture"></a>

### motif / Texture

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/motif/Texture.md`

<details>
<summary>展开 Texture 的完整审计</summary>

#### Texture

##### 结论
- 参考对应：`packages/ui/src/components/texture/Texture.tsx`，底纹样式来自 `packages/ui/src/styles/utilities.css` 的 `dot-grid` / `blueprint-grid` / `contour`。
- 总体差距：轻微。默认 16px 根字号下三种底纹的渲染值等价，没有默认可见的图标、排版、动效或切换差异。
- 一句话：当前实现是参考的 scoped 复刻，主要差距在 rem 单位漂移、样式类覆盖能力变弱、ARIA 保护属性可被透传覆盖，以及等高线 SVG 重复内联。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 三种底纹没有复用共享工具类，而是 scoped 复制；默认尺寸从参考的 px 改成了 rem | `Texture.tsx:16-20` 把 variant 映射为 `dot-grid` / `blueprint-grid` / `contour`；`utilities.css:180-188` 点阵默认 `1px`、`16px`，`191-197` 网格默认 `72px`，`205-216` 等高线 `30rem` | `Texture.vue:29` 使用 `ef-texture--dots/grid/contour`；`46-65` 在组件内重写底纹；`Texture.vue:53` 点半径 `.0625rem`、`55` 点距 `1rem`、`64` 网格 `4.5rem`。项目已有 `src/styles/utilities.scss:158-174` 的 px 版同名工具类，但组件未使用 | 默认 16px 根字号下像素值相同；根字号改为 20px 时，当前点距变 20px、网格变 90px，参考仍是 16px / 72px。另外全局 `.dot-grid` / `.blueprint-grid` 定制不会作用到组件，普通类也难以覆盖 scoped variant 背景 | 轻微 |
| 2 | `aria-hidden` 和 `data-variant` 不是强制值，Vue 根节点属性透传可以覆盖 | `Texture.tsx:33-36` 先展开 `...props`，随后强制写入 `aria-hidden="true"` 和 `data-variant={variant}`，调用方不能改掉 | `Texture.vue:33` 使用普通静态 `aria-hidden="true"` 和 `:data-variant="variant"`；Vue 会把 `$attrs` 合并到根节点，实测 `<Texture aria-hidden="false" data-variant="grid" />` 会输出 `aria-hidden="false"` 和 `data-variant="grid"` | 默认行为一致；若消费方误透传 `aria-hidden`，纯装饰空 div 会暴露给读屏。`data-variant` 被覆盖时会与实际的 `ef-texture--*` 类不一致，影响按属性写的自定义样式 | 轻微 |
| 3 | 等高线 SVG data URI 重复内联，没有像参考那样只声明一份自定义属性 | `utilities.css:210-215` 先声明 `--contour-image`，`-webkit-mask` 和 `mask` 只引用变量 | `Texture.vue:76-77` 在 `-webkit-mask` 和 `mask` 中各内联一份完整 SVG；`src/styles/utilities.scss:181-185` 全局 `.contour` 还有一份 | 默认视觉无差异；生成的 CSS 多出两份长 data URI，首包体积变大，后续改图也容易三处漂移 | 轻微 |
| 4 | 定位基准用零特异性 `:where()`，抗全局元素样式能力弱于参考；现有测试也没有验证实际 computed position | `Texture.tsx:37-42` 用 `absolute` 工具类，`cn`/tailwind-merge 负责让 `className` 中的 `relative` 取代 `absolute`；`Texture.test.tsx:31-36` 断言 `relative` 存在且 `absolute` 被移除 | `Texture.vue:39-40` 的 `:where(.ef-texture)` 特异性为 0，只有位置和 `inset`；`Texture.test.ts:27-34` 只断言 `class` / `style` 字符串，没有断言 `position` 的计算值 | 消费方的 `.relative` 可以正常覆盖；但任意 `div { position: ... }` 之类的元素级规则也能压过组件默认值，组件更容易被全局样式打散。测试通过不代表定位一定生效 | 轻微 |

##### 需浏览器截图确认
- 默认 16px 根字号下三种底纹的点径、点距、网格线宽和抗锯齿效果；CSS 数值等价，但没有像素级截图证明。
- 根字号改为 20px（或浏览器默认字号放大）后，当前点阵变稀、网格变大的实际幅度，与参考截图并排对照。
- `contour` 在 `--contour-size: 11rem`、`20rem` 和 `scaleX(-1)` 下的贴角位置、容器裁切、左上淡出方向。
- 深色主题下 `color-mix(in srgb, var(--ef-ink) 10% / 6% / 18%, transparent)` 的实际对比度与参考是否一致。
- `forced-colors: active` 和打印媒体下整个装饰层是否完全消失。
- 320px 窄屏下 `Variants` 是否横向溢出；参考的窄屏检查只覆盖 `母题-texture-底纹--variants`。

##### 复核
- 已检查：`dots` / `grid` / `contour` 三种 variant、默认值、`data-variant` 切换、垫在内容下方、空态背景、`--dot-gap` / `--dot-size` / `--grid-gap` / `--contour-size` 调参、等高线水平翻转、`pointer-events` / `user-select`、强制色彩与打印隐藏、亮暗主题颜色表达式、ARIA 默认值、class/style 透传。
- 未覆盖：没有启动浏览器做逐像素比较；参考 `browser-checks/docs.check.ts:50` 只检查文档页可打开，`narrow.check.ts:128` 只检查 320px 无横向溢出，两者都没有 Texture 的几何断言。
- 当前演示页的空状态是手写标题/说明（`Texture.demo.vue:56-64`），参考故事使用真实 `EmptyState`（`Texture.stories.tsx:70-83`）；这部分是组合演示差异，不是 Texture 本身的渲染差异。


</details>

<a id="audit-motif-tickring"></a>

### motif / TickRing

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/motif/TickRing.md`

<details>
<summary>展开 TickRing 的完整审计</summary>

#### TickRing

##### 结论
- 参考对应：`packages/ui/src/components/tick-ring/TickRing.tsx`；故事 `apps/docs/stories/TickRing.stories.tsx`；无 `browser-checks`。
- 总体差距：**轻微（仅演示层；组件本体无实质差距）**
- 一句话：SVG 几何、刻度算法、尺寸、旋转、装饰降级和 ARIA 与参考逐项一致；差异集中在演示用的主体图形、默认/Playground 状态，以及演示内文字的排版细节。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 演示主体不是参考的 `IsoCube` | `TickRing.stories.tsx:21,31,45` 使用 `IsoCube size={96/80}`；`_shared/IsoCube.tsx:4-18`：`viewBox="0 0 72 72"`、两摞方块、`fill="#ffffff"`、`stroke="#191919"`、`strokeLinejoin="miter"` | `TickRing.demo.vue:15-19,30-34`：自绘单立方体线框，`viewBox="0 0 100 100"`、`fill="none"`、`stroke="currentColor"`、80×80 | 演示站里的主体造型不同；参考演示在深色主题下仍是白面黑线，当前演示会跟随文字色。组件插槽本身不受影响 | 轻微 |
| 2 | 演示未覆盖默认态与 Playground 尺寸/刻度区间 | `TickRing.stories.tsx:8` 默认 `{ size:240, ticks:40, spin:false }`；`:9-12` 控件范围 `size 96–360 step 8`、`ticks 12–72 step 4`；`:18-24` 默认 240 环 + `IsoCube size={96}` | `TickRing.demo.vue:14-42` 只展示 200/40、128/24、200/40 spin、100% 空环，没有 240/40 默认态，也没有可调尺寸/刻度的演示 | 演示站无法预览默认规格和极小/极大尺寸、稀疏/密集刻度；组件默认值本身正确（`TickRing.vue:30`） | 轻微 |
| 3 | 演示中“03”的行高与参考不同 | `TickRing.stories.tsx:34` 用 `text-2xl`；`theme.css:327-328` 定义 `--text-2xl: 2rem` 且 `--text-2xl--line-height: 1.1` | `TickRing.demo.vue:60` 只设 `font-size: var(--ef-text-2xl)`，未设 `line-height`，继承 `_reset.scss:16` 的 `1.5` | 32px 字号的行盒约 48px vs 参考 35.2px；128px 环内的垂直留白不同，字形仍居中 | 轻微 |
| 4 | 演示说明文字宽度/行高与参考不同 | `TickRing.stories.tsx:47` 用 `max-w-prose`（65ch）与 `text-sm`；`theme.css:319-320` 定义 `--text-sm: 0.875rem`、`--text-sm--line-height: 1.4` | `TickRing.demo.vue:61` 用 `max-width: 34rem`、`font-size: var(--ef-text-sm)`，行高继承 `1.5` | “60 秒一圈……”的换行位置和行距与参考演示不同；纯演示文案，不影响组件 | 轻微 |

###### 已确认等价、不计为差距的实现差异
- **空插槽 DOM**：参考只在 `children !== undefined` 时渲染主体容器（`TickRing.tsx:74`）；当前始终渲染 `.ef-tick-ring__body`，再用 `:empty` 隐藏（`TickRing.vue:77-79,114`）。空态下无可见盒子，无 ARIA 影响。
- **属性透传**：参考显式展开任意 `div` props 并合并 `className/style`（`TickRing.tsx:35-42`）；当前依赖 Vue 单根节点 fallthrough，`class`、`style`、`data-*`、`aria-*` 和事件监听同样落到根节点，合并顺序也允许使用方覆盖 `width`。
- **颜色覆盖**：参考用 `text-ink` 工具类（`TickRing.tsx:38`），当前用零优先级的 `:where(.ef-tick-ring)`（`TickRing.vue:86-88`）；使用方类名/内联样式在两种实现里都能覆盖默认色。

##### 需浏览器确认
- 40 根刻度在 96px 最小尺寸下的实际密度、1.5/8.5 dash 的锯齿与断点；静态代码与参考一致，但抗锯齿结果需截图对比。
- 72 根刻度在 360px 下的间距是否仍清晰；`pathLength = ticks × 10` 的归一化在浏览器中的取整表现。
- `size="100%"` 放进 flex/grid 窄容器时，`inline-grid` + `aspect-ratio: 1` 的宽度/高度是否与参考完全一致。
- 60 秒旋转的实际观感、方向与帧率；代码均为 `rotate(1turn)` / 60s linear infinite，需实机确认。
- `forced-colors: active` 与打印预览下装饰层是否确实隐藏、主体是否保留。
- 深色主题下 0.35/0.5/0.55 三档描边透明度与参考截图的对比度是否一致（参考 `depot-dark.png` 可见该用法）。

##### 复核
- 已检查的变体/状态：默认 240/40；200/40 + 主体；128/24 + “03”；200/40 + `spin`；`size="100%"` 空环；空插槽；浅色/深色令牌；`prefers-reduced-motion`；`forced-colors`/打印；ARIA；任意属性透传。
- **尺寸**：默认 240、数字转 px、字符串原样透传、`aspect-ratio: 1`、`flex-shrink: 0`、`inline-grid` + `place-items: center`，与 `TickRing.tsx:24-42` 一致（当前 `TickRing.vue:21-43,90-95`）。
- **刻度/几何**：内环 `r=96 / opacity .35`，刻度环 `r=114 / stroke 8 / opacity .5 / pathLength=ticks×10 / dash 1.5 8.5`，双弧 `d="M120 6A114 114 0 0 1 218.7 63M81 227.1A114 114 0 0 1 25.5 183.7" / stroke 5 / opacity .55`，逐值一致（`TickRing.tsx:55-72` ↔ `TickRing.vue:58-75`）。
- **动效**：`ef-spin` 关键帧均为 `to { transform: rotate(1turn) }`（`theme.css:493-497` ↔ `_tokens.scss:373-375`）；60s linear infinite（`theme.css:403` ↔ `TickRing.vue:106-108`）；减少动态效果由全局规则统一压到 0.01ms/1 次（`theme.css:705-716` ↔ `_tokens.scss:464-474`）。
- **ARIA/交互**：SVG `aria-hidden="true"` + `focusable="false"`，装饰层 `pointer-events: none` / `user-select: none`，主体可读可交互；无状态切换、无键盘处理，与参考一致（`TickRing.tsx:43-54`、`decor.ts:5-6` ↔ `TickRing.vue:48-56,97-104`）。
- **测试覆盖**：参考额外断言根节点 `aspect-square`（`TickRing.test.tsx:19-23`）；当前测试只断言宽度（`TickRing.test.ts:16-22`）。实现本身有 `aspect-ratio: 1`，属测试覆盖差异，不影响用户可见效果。
- 未覆盖：Playground 的 range 控件（演示站无 Storybook 控件机制）；真实浏览器截图与高对比模式；60 秒动画的实际计时。


</details>

<a id="audit-motif-viewfinder"></a>

### motif / Viewfinder

- 总体：**轻微**
- 差距：0 严重 / 0 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/motif/Viewfinder.md`

<details>
<summary>展开 Viewfinder 的完整审计</summary>

#### Viewfinder

##### 结论
- 参考对应：`packages/ui/src/components/viewfinder/Viewfinder.tsx` + `apps/docs/stories/Viewfinder.stories.tsx`（无 browser-check）
- 总体差距：轻微
- 一句话：尺寸、排版、颜色、动效、遮罩与 ARIA 已实质 1:1；只剩打印隐藏、演示默认形态和类型导出三处表面差距。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 装饰层打印时未隐藏 | `packages/ui/src/lib/decor.ts:6` 的装饰类含 `print:hidden`；`Viewfinder.tsx:65`（括号）与 `Viewfinder.tsx:81`（准星）都带 `decor` | `Viewfinder.vue:117-134` 括号、`141-150` 准星只设 `pointer-events:none`；`168-174` 只处理 `forced-colors`，全文件无 `@media print`。项目其它 motif 组件同样没有打印规则 | 打印或导出 PDF 时四角括号和准星会留在纸上；参考在打印时整层消失 | 轻微 |
| 2 | 演示站缺默认形态 | `Viewfinder.stories.tsx:17-24` 的 Playground 用默认 `size="sm"`、无准星、无读数，只框住 16:9 画面 | `Viewfinder.demo.vue:11-27` 首个示例就是 `size="md"` + `crosshair` + 三条读数；没有“裸框架”示例，`sm` 只在带动画和读数的第三段出现（`Viewfinder.demo.vue:41-47`） | 演示站看不到组件最基础的静态取景角形态，默认值不易被直观确认 | 轻微 |
| 3 | 未导出 `ViewfinderProps` 类型 | `packages/ui/src/components/viewfinder/index.ts:1-6` 导出 `Viewfinder`, `ViewfinderProps`, `ViewfinderReadouts`, `ViewfinderSize` | `Viewfinder.vue:1-10` 只导出 `ViewfinderSize` / `ViewfinderCorner` / `ViewfinderReadouts`；`src/components/index.ts:304` 用 `export type *` 转发已有类型，没有完整 Props 别名 | TypeScript 使用者无法引用与参考同名的完整 Props 类型；运行时无影响 | 轻微 |

###### 非缺口差异
- 读数 API：参考 `Viewfinder.tsx:7-12` 的 `readouts` 接受 `ReactNode`；当前 `Viewfinder.vue:9` 仅 `string | number`，但额外提供 `readout-top-left` / `readout-top-right` / `readout-bottom-left` / `readout-bottom-right` 四个插槽（`Viewfinder.vue:83-102`），富内容能力已由插槽覆盖，且插槽优先于 prop（`Viewfinder.vue:54-56`）。
- 当前根节点多输出 `data-size`（`Viewfinder.vue:60`），参考无此属性；属于项目内一致的附加钩子，不影响视觉。
- 参考根节点透传全部 `div` 属性（`Viewfinder.tsx:60`）；当前单根节点依赖 Vue fallthrough，`data-theme`、`class`、`style`、`aria-*` 均可落到根元素，行为等价。

##### 已对齐的核对项
| 项目 | 参考 | 当前 |
|------|------|------|
| 取景角内缩 | `inset-3` = 12px（`Viewfinder.tsx:66`） | `inset: 0.75rem`（`Viewfinder.vue:119`） |
| 臂长 sm / md | 16px / 24px（`Viewfinder.tsx:32-35`） | `1rem` / `1.5rem`（`Viewfinder.vue:124,136-138`） |
| 线宽 / 偏移 / 颜色 | 1.5px / 0px / `currentColor`（`Viewfinder.tsx:66`） | 同名变量同值（`Viewfinder.vue:121-123`） |
| 八段 L 形画法 | `utilities.css:128-148` `corner-brackets` | `_mixins.scss:119-139` `corner-brackets`，八层背景顺序一致 |
| 准星 | 12px、stroke 1.5、`text-accent-ink`、居中（`Viewfinder.tsx:72-87`） | 0.75rem、stroke 1.5、`--ef-accent-ink`、`translate:-50% -50%`（`Viewfinder.vue:141-150`） |
| 读数排版 | `font-tech` / `text-xs` / `leading-none` / `text-ink-secondary` / `tabular-nums`（`Viewfinder.tsx:96`） | `--ef-font-tech` / `--ef-text-xs` / `line-height:1` / `--ef-ink-secondary` / `tabular-nums`（`Viewfinder.vue:153-161`） |
| 读数定位 | 四角 20px，右上/右下 `text-right`（`Viewfinder.tsx:37-42`） | 四角 1.25rem，右上/右下 `text-align:right`（`Viewfinder.vue:163-166`） |
| 读数 0 值 | `!== undefined` 才渲染（`Viewfinder.tsx:91`） | 同判据，测试覆盖 0（`Viewfinder.vue:53-56`、`.test.ts:28-39`） |
| 入场动效 | `ef-bracket-in 200ms ease-out both`，`--bracket-delay`（`theme.css:411,569-581`；`Viewfinder.tsx:69`） | 关键帧逐值相同（`_tokens.scss:411-423`），`--ef-duration-fast`=200ms、`--ef-ease-exit`=ease-out（`_tokens.scss:311-313`），延迟同变量（`Viewfinder.vue:130-133`） |
| 减少动态 | 全局 `prefers-reduced-motion` 归零（`theme.css:705-717`） | 全局同规则（`_tokens.scss:464-475`） |
| ARIA / 指针 | 装饰 `aria-hidden` + `pointer-events-none`，准星 `focusable=false`，读数可读（`Viewfinder.tsx:63-102`） | 相同（`Viewfinder.vue:64-102`） |
| 强制色 | 装饰 `forced-colors:hidden`（`decor.ts:6`） | `@media (forced-colors: active)` 隐藏括号与准星（`Viewfinder.vue:168-174`） |
| 深浅主题 | story 用 `data-theme="light"/"dark"`（`Viewfinder.stories.tsx:20,51`） | demo 同样用法；token 在 `[data-theme]` 下翻转（`_tokens.scss:21,106`） |

##### 需浏览器截图确认
- `animate` 八段落位的实际观感与 200ms ease-out 节奏（静态关键帧一致，但落位顺滑度需真机确认）。
- Space Grotesk 加载失败时的回退字体下，四角读数的字宽与右对齐是否仍稳。
- 深色画面下 `--ef-ink-secondary` 读数与 `--ef-accent-ink` 准星的实际对比度。
- 窄容器（约 240px 以下）四角读数是否与 12px 内缩的括号在视觉上相碰（参考固定 20px 偏移，理论上一致）。

##### 复核
- 已检查的变体/状态：`sm`/`md` 臂长、括号 12px 内缩与 1.5px 线宽、准星开/关、四角读数（含 0 值、slot 优先）、`animate` 开/关与延迟变量、深浅主题、`forced-colors`、`prefers-reduced-motion`、ARIA 与指针事件。
- 未覆盖：真实打印输出、Safari 对 `translate` 与 `forced-colors` 的表现、Web Component 入口下 `readouts` 对象属性的序列化路径、无 browser-check 可对照。


</details>

<a id="audit-game-animateddialog"></a>

### game / AnimatedDialog

- 总体：**中等**
- 差距：0 严重 / 4 中等 / 6 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/game/AnimatedDialog.md`

<details>
<summary>展开 AnimatedDialog 的完整审计</summary>

#### AnimatedDialog

##### 结论

- 参考对应：React `packages/ui/src/game/animated-dialog/AnimatedDialog.tsx`、`animated-dialog.css`、`AnimatedDialog.test.tsx`；另核对 `apps/docs/stories/game/AnimatedDialog.stories.tsx`、`apps/docs/browser-checks/game.check.ts`、`gamepage.check.ts` 和 `docs/design/game/dialog-and-select.md`。清单里 `story: null`、`checks: []`，但参考仓库实际存在这些 story / check 文件。
- 总体差距：**中等**。
- 一句话：视觉骨架、尺寸、配色、分段动效和关闭否决流程高度一致；主要缺口集中在**非模态 / 内嵌用法（initialFocus、finalFocus、尺寸随容器、aria-modal）**和**浮层作用域（data-choice / 外层主题）**，另有装饰字缩短与少量 API、ARIA、滚动条细节。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 非模态 / 内嵌时无法关闭自动聚焦，也没有 `finalFocus` | 参考公开 `initialFocus`、`finalFocus`（`AnimatedDialog.tsx:57-58`），并转交 Popup（`:207-208`）；默认取正文第一个控件，找不到时交还默认行为（`:105`、`lib/first-focusable.ts:18-20`）。设计文档明确 `modal={false}` + `initialFocus={false}` 用于嵌入（`dialog-and-select.md:33`）；实机风格示例的 `inline()` 同时传 `initialFocus:false`、`finalFocus:false`（`GameStylePage.stories.tsx:191-203`）；测试覆盖 `container` + `modal=false`（`AnimatedDialog.test.tsx:267-305`） | 当前公开 props 没有这两个字段（`AnimatedDialog.vue:8-35`）；`handleOpenAutoFocus` 无条件 `preventDefault`，然后聚焦正文第一个可聚焦元素，没有时聚焦正文 div（`:179-185`）；没有按 `modal` 分支，也没有 `finalFocus` 接线 | 把弹窗以 `modal=false` 摆进文档舞台 / 预览区时，一打开就抢走页面焦点，无法保持外部焦点；关闭后也不能指定焦点去向。普通模态用法不受影响 | 中等 |
| 2 | 触发处的 `data-choice` 和外层主题没有带进传送门 | 参考用 `usePortalScope()`（`AnimatedDialog.tsx:104`），`anchorRef` 给 Trigger（`:191`），`portalRef` 给 Portal（`:193`）；它把最近的 `data-theme` / `data-choice` 抄到 portal 容器（`hooks/usePortalScope.ts:25-68`）；测试断言 `popup.closest("[data-theme]")` 为 `dark`、`data-choice` 为 `diamond`（`AnimatedDialog.test.tsx:244-258`） | 当前 `AnimatedDialog.vue:66-76` 的 import 中没有作用域 composable；Trigger（`:195-197`）和 Portal（`:199`）都没有 ref；只在 content 上固定 `data-theme="light"`（`:274`），没有 `data-choice`。同库 `Dialog.vue:84-90`、`:127-128` 已经用 `useOverlayScope` 做同样的事，AnimatedDialog 没接 | 页面在祖先写 `data-choice="diamond"` 时，弹窗里的 Checkbox / Radio / Slider 仍是默认方格或圆点，参考会自动换成菱形；外层主题也不会进入 portal。参考测试明确覆盖了这条 | 中等 |
| 3 | `modal=false` 时仍硬编码 `aria-modal="true"` | 参考把 `modal` 交给 Base UI Root（`AnimatedDialog.tsx:189`）；Popup 只显式给 `aria-busy` 和标题 / 描述关联（`:204-215`），非模态由基础原语决定，不锁焦点和页面滚动（`dialog-and-select.md:33`）；测试验证非模态时外部可聚焦、无 inert / aria-hidden（`AnimatedDialog.test.tsx:267-305`） | 当前 `DialogContent` 无条件写 `aria-modal="true"`（`AnimatedDialog.vue:206`），`modal` 只传给 `DialogRoot`（`:191`）；当前测试还断言默认弹窗的 `aria-modal` 为 `true`（`AnimatedDialog.test.ts:39`） | 用 `container` + `modal=false` 嵌在页面预览区时，视觉和焦点是非模态，读屏却被告知“弹窗外全部不可交互”；辅助技术可能限制外部内容的浏览，和实际可点击的页面矛盾 | 中等 |
| 4 | 没有参考的 viewport 包装，尺寸和裁切不随容器 | 参考有 `.ef-animated-dialog-viewport`：`position:fixed; inset:0`、flex 居中、`overflow:hidden`（`animated-dialog.css:8-16`）；面板本身是 `position:relative`、`width:768px`、`max-width:100%`、`max-height:100%`（`:18-31`）。设计文档说“视口放不下时收窄”（`dialog-and-select.md:7`） | 当前面板直接 `position:fixed; top:50%; left:50%`，`translate:-50% -50%`，`width:48rem`，`max-width:calc(100vw - 2rem)`，`max-height:calc(100dvh - 2rem)`（`AnimatedDialog.vue:311-331`）；没有 viewport 元素 | 768px 及以下视口，参考会贴满可用宽度，当前固定留 16px 左右边距；嵌进 `container` 舞台时，当前按整个窗口而不是舞台计算最大宽高，面板可能伸出舞台，且没有 viewport 的 `overflow:hidden` 裁切。桌面默认尺寸看不出差异 | 中等 |
| 5 | 顶条品牌字缩短为 `ENDFIELD` | 参考 SVG 文本是 `//` + `ARKNIGHTS:ENDFIELD`（`AnimatedDialog.tsx:225-233`）；设计文档说明这两处字是游戏英文名（`dialog-and-select.md:35`），参考 NOTICE 也提示商标风险（`NOTICE.md:37`） | 当前同样是 `viewBox="0 0 120 10"`，但文本只有 `//` + `ENDFIELD`（`AnimatedDialog.vue:218-222`）；标题带右侧大字仍是 `ENDFIELD`（`:248`） | 顶条左侧文字明显更短，右侧留白更大。这是**有意的商标规避**，符合当前项目 NOTICE 的方向，不建议按参考回退；只作为视觉差异记录 | 轻微（有意） |
| 6 | 缺少 `classNames` 分槽 API | 参考定义 `backdrop`、`alert`、`contentContainer`、`header`、`title`、`footer`、`close`，每项支持字符串或 `(open)=>string`（`AnimatedDialog.tsx:23-31`），并逐一应用（`:198-214`、`:254-258`、`:273-276`、`:296-298`、`:316-318`）；设计文档明确说明（`dialog-and-select.md:25`） | 当前公开 props 只有基础字段（`AnimatedDialog.vue:8-35`），没有 `classNames`；只有 `$attrs` 落在 `DialogContent` 根上（`:203`） | 从参考迁移的消费者无法按原 API 给遮罩、标题带、页脚、关闭按钮分别加类；只能用全局 deep CSS，视觉定制和维护成本更高 | 轻微 |
| 7 | 正文没有可聚焦控件时，焦点落在正文 `div` 而不是 dialog 本身 | 参考 `firstFocusableIn` 找不到控件时返回 `true`（`lib/first-focusable.ts:18-20`），把初始焦点交还 Base UI 默认的 Popup；参考测试确认打开后焦点在正文 textbox（`AnimatedDialog.test.tsx:44-58`） | 当前找不到控件时显式聚焦 `.ef-animated-dialog__body`（`AnimatedDialog.vue:179-185`）；该 div 有 `tabindex="-1"`（`:275`）和 `outline:none`（`:543`） | 纯说明、没有表单控件的弹窗，读屏焦点落在无名 div 上，可能不播报 dialog 的标题和角色；键盘用户也看不到焦点位置。有控件时两者一致 | 轻微 |
| 8 | 没有 `description` 时仍渲染空的描述节点 | 参考只在 `description` 为真时渲染 `DialogDescription`（`AnimatedDialog.tsx:301-305`）；没有描述时不会留下空节点 | 当前 `v-else` 渲染一个空的 `DialogDescription.ef-animated-dialog__sr`（`AnimatedDialog.vue:276-283`）；reka 的 `DialogContent` 始终设置 `aria-describedby`（`node_modules/reka-ui/src/Dialog/DialogContentImpl.vue:106`） | 可访问树里多一个空的 `aria-describedby` 目标，通常不会读出内容，但属于语义噪声，和参考的 DOM / 可访问树不同 | 轻微 |
| 9 | 正文底色与滚动条和参考不同 | 参考正文 `background-color:#fff`（`animated-dialog.css:218`）；body 只设 `overflow-y:auto` 和 `overscroll-behavior:contain`（`:228-232`），没有自定义滚动条 | 当前 content 用 `--ef-game-paper-warm:#fefefe`（`AnimatedDialog.vue:529`；`_game.scss:24`）；body 额外 `@include game-scrollbar`（`:544`），滑块是近白色细轨（`_game.scss:95-115`） | 底色只差 1/255，肉眼几乎不可见；长正文时滚动条从系统默认变成白色细滑块，在白色正文上的可见度更低。若是全库一致的游戏化增强可保留，但与参考不一致 | 轻微 |
| 10 | 演示站缺少参考故事中的关键状态 | 参考故事覆盖表单、异步关闭、关闭否决 / 回调报错、长正文、`keepMounted`、`defaultOpen` 和原组件外观对照（`AnimatedDialog.stories.tsx:47-216`）；实机风格页还展示 `container` + `modal=false` 的内嵌舞台（`GameStylePage.stories.tsx:191-203`、`:302-312`） | 当前 demo 覆盖触发 / 图标、受控、表单、长正文、异步关闭（`AnimatedDialog.demo.vue:33-118`）；没有 `keepMounted`、否决 / 报错、`defaultOpen`、内嵌非模态舞台 | 演示站看不到关闭否决、保留挂载和内嵌非模态行为，视觉回归和手工验收时这些路径容易被漏掉 | 轻微 |

##### 需浏览器确认

- **窄屏尺寸**：在 360 / 768 / 800px 视口量面板实际宽度和外边距。参考在 768px 时贴满，当前静态计算为 736px；还要确认 `100dvh` 在移动端地址栏收起 / 展开时的最大高度差异。
- **内嵌舞台**：用 `container` 指向 480px 高的 `data-stage`，确认面板是否完整落在舞台内、是否居中、是否被舞台裁切。参考的 `gamepage.check.ts:86-93` 会断言“在舞台左右之内且居中”；当前按窗口计算最大尺寸，静态看会溢出。
- **非模态焦点**：`modal=false` + 当前默认 `handleOpenAutoFocus` 下，实际 `document.activeElement` 是否落在弹窗正文；参考用 `initialFocus={false}` 时会保持在 `document.body`（`gamepage.check.ts:95-105`、`AnimatedDialog.test.tsx:267-305`）。
- **非模态 ARIA**：用 NVDA / VoiceOver 或浏览器可访问树检查 `modal=false` 时 `aria-modal="true"` 是否让外部按钮不可浏览；这是当前与参考最可能产生读屏差异的一项。
- **分段动画**：静态 CSS 的时长、延迟、缓动与参考逐项一致；需在真实 Chromium 看退场是否完整等 200ms 延迟 + 100ms 缩放（总 300ms），确认 reka 的 Presence 不会提前卸载，且遮罩和参考一样立即消失。
- **顶条字体**：当前文本缩短后，`Outfit` 700 是否可用、顶条左右重心和留白是否仍接近参考；建议 1x / 2x 各截一张。
- **滚动条**：长正文在 Windows Edge / Chrome 下，白色滑块在 `#fefefe` 正文上的可见度，和参考系统默认滚动条对比。
- **无控件时的焦点**：打开一个只有说明文字的弹窗，确认焦点落点及读屏是否仍播报标题。

##### 复核

- 已检查的变体 / 状态：触发打开、`defaultOpen`、受控 `v-model:open`、`#trigger` / `#icon` / `#title` / `#description`、数字 / 字符串 `width` / `height`、长正文滚动、`dismissible` / `keyboardCloseable`、`onClose` / `onDismiss` 同步与异步否决、pending 锁与旧会话、`keepMounted`、`modal` / `container`、初始焦点、关闭后焦点、ARIA 关联、强制色、减少动态效果。
- 视觉逐项核对：默认宽 768px（48rem）、标题带 63px（3.9375rem）、图标区 79px（4.9375rem）、标题 32px（2rem）、关闭按钮 36px（2.25rem）、顶条 15px、分隔条 6px、三色条 240×4px、页脚 15px 均与参考一致；顶条 / 标题带 / 内容 / 页脚的颜色和焦点环也基本一致（正文底色除外）。进场 150ms、顶条 120ms、底条 120ms + 50ms、图标 200ms + 100ms、关闭按钮 200ms + 200ms、三色条 150ms + 100ms、分隔条 120ms + 200ms，退场 300ms 总时长和缓动均逐项一致。
- 参考 browser-check 的两项静态看满足：打开后焦点进入弹窗、Esc 关闭后回触发按钮（`game.check.ts:279-298`）；关闭按钮 `outline:2px solid #fff` + `box-shadow` 墨色内圈（`game.check.ts:300-327`，当前 `AnimatedDialog.vue:488-492`）。未实际运行浏览器。
- 参考测试覆盖但当前测试未覆盖：遮罩 / Esc 的 `onDismiss → onClose` 顺序、同步抛错 / 异步拒绝后的 pending 清理、同一轮事件去重、旧会话迟到结果、`dismissible` / `keyboardCloseable` 组合、`keepMounted` 再打开、主题 / `data-choice` 传递、`container` + `modal=false`、卸载后的迟到回调。当前测试只有 3 个场景（`AnimatedDialog.test.ts:21-82`）。
- 未覆盖：真实浏览器截图和像素测量、读屏实测、Web Components 封装下的插槽时序、Safari / Firefox 的焦点与滚动条差异、触屏、根字号不为 16px 时的 rem 尺寸、SSR。

> 清单元数据备注：`manifest.json` 把本组件的 `story` 写成 `null`、`checks` 写成空数组，但参考仓库实际存在 `apps/docs/stories/game/AnimatedDialog.stories.tsx`、`browser-checks/game.check.ts` 和 `gamepage.check.ts`；本报告按实际文件核对。


</details>

<a id="audit-game-banneralert"></a>

### game / BannerAlert

- 总体：**中等**
- 差距：1 严重 / 5 中等 / 8 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/game/BannerAlert.md`

<details>
<summary>展开 BannerAlert 的完整审计</summary>

#### BannerAlert

##### 结论

- 参考对应：React `packages/ui/src/game/banner-alert/BannerAlert.tsx`，共用 `AlertModal.tsx`、`useAlertActions.ts`、`useAlertGlitch.ts`、`AlertIcons.tsx`、`banner-alert.css`；视觉规范 `docs/design/game/confirmation-alerts.md`；Storybook `apps/docs/stories/game/BannerAlert.stories.tsx`。清单里 story/checks 为空，但参考仓库确有该 story，无 `browser-checks/*.check.ts`。
- 总体差距：**中等**。
- 一句话：结构、尺寸、按钮流程和 150/205ms 动效基本对齐；主要缺口是**非模态 ARIA、异步忙碌焦点、initialFocus/finalFocus/classNames/主题上下文**，以及**双按钮行溢出**和图标/底图的可见差异。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 异步忙碌时没有把焦点留在面板，也没有在否决后恢复动作按钮 | `AlertModal.tsx:106-130` 在 `busy` 时把落在 body / 禁用按钮上的焦点移入面板，忙碌结束且焦点仍在面板时恢复到 `lastFocus`；`onFocusCapture` 记录最后焦点节点（`AlertModal.tsx:172-181`）；`onKeyDownCapture` 在无可用控件时拦 Tab/Shift+Tab（`AlertModal.tsx:182-195`）；测试 `BannerAlert.test.tsx:202-220` 明确断言面板获焦、Tab 不回到背景、否决后确认键恢复焦点 | `BannerAlert.vue:120-126` 只有打开时一次 `handleOpenAutoFocus`；没有 `busy` 侦听、没有 lastFocus、没有忙碌结束恢复；按钮在 `BannerAlert.vue:192`、`205` 直接 `:disabled="busy"` | 点“确认”进入异步后，被聚焦的按钮被禁用，浏览器通常把焦点丢到 body；键盘用户失去焦点环，Tab 可能离开弹窗；`onConfirm` 返回 `false` 后也不会主动恢复到确认键。读屏用户尤其明显 | 严重 |
| 2 | `modal=false` 时仍硬编码 `aria-modal="true"` | `AlertModal.tsx:148-154` 把 `modal` 交给 Base UI；`AlertModal.tsx:197-199` 在 ARIA 上只显式给 `role="alertdialog"` 和 `aria-busy`，参考源码没有硬编码 `aria-modal`；`types.ts:47-51` 说明 `modal=false` 不锁焦点/滚动；`BannerAlert.test.tsx:312-341` 验证非模态时页面其余部分可聚焦、无 inert/aria-hidden；设计文档 `confirmation-alerts.md:57` 明确该嵌入用法 | `BannerAlert.vue:161-162`：`role="alertdialog"` + 固定 `aria-modal="true"`，不区分 `props.modal`；静态属性写在 `v-bind="$attrs"`（`:159`）之后，调用方也覆盖不了 | 用 `container` + `modal={false}` 嵌在页面预览区时，视觉/焦点是非模态，读屏却被宣告为模态，辅助技术会隐藏或忽略外部内容 | 中等 |
| 3 | 缺少 `initialFocus` / `finalFocus`，无法指定初始焦点或关闭后的焦点 | `types.ts:44-45` 暴露两个 prop；`AlertModal.tsx:200-201` 转交 Base UI，默认 `initialFocus ?? focusAction`；设计文档 `confirmation-alerts.md:51`、`:57` 明确可用 `initialFocus`/`finalFocus`，嵌入预览用 `initialFocus={false}`；测试 `BannerAlert.test.tsx:312-341` 使用该用法 | `BannerAlert.vue:5-36` 的公开 props 没有这两个字段；`BannerAlert.vue:120-126` 永远把焦点放到取消/确认按钮，不能关闭自动聚焦 | 正文是表单时不能先聚焦第一个输入框；`modal=false` 的嵌入预览仍会抢走页面焦点；关闭后也不能把焦点交给自定义目标 | 中等 |
| 4 | 缺少 `classNames`（backdrop/alert/content）和参考的遮罩类名 | `types.ts:13-18`、`:39` 定义 `classNames.backdrop/alert/content`，支持字符串或 `(open)=>string`；`AlertModal.tsx:162-166`、`:203-207` 应用 backdrop/alert，`BannerAlert.tsx:81-84` 应用 content；参考遮罩类名是 `.ef-banner-alert-backdrop`（`banner-alert.css:34`）；设计文档 `confirmation-alerts.md:25` 明确“classNames 可分别调整遮罩、面板和内容区” | `BannerAlert.vue:5-36` 没有 `classNames`；遮罩固定为 `.ef-banner-alert__backdrop`（`BannerAlert.vue:156`、`:220`），内容区/面板没有按 open 状态可覆盖的钩子 | 从参考迁移的消费者无法按原 API 定制遮罩、面板、内容区；按 `.ef-banner-alert-backdrop` 写的外部样式也不会命中 | 中等 |
| 5 | 没有把弹层强制为亮色主题，也没有把触发处的 `data-choice` 带进传送门 | `AlertModal.tsx:199` 在 Popup 上固定 `data-theme="light"`；`:87`、`:156` 用 `usePortalScope`，其 `data-choice` 复制逻辑在参考 `usePortalScope.ts:59-62`；设计文档 `confirmation-alerts.md:3` 说面板固定浅色、不随页面明暗反转；当前项目同类的 `AnimatedDialog.vue:274` 也在内容区写 `data-theme="light"` | `BannerAlert.vue:158-169` 的 `DialogContent` 没有 `data-theme`，也没有调用当前项目已有的 `src/composables/usePortalScope.ts`（其 `:52-55` 已实现 choice 复制）；模板里没有 `data-choice` | 暗色页面中，弹窗里放 Input/Checkbox/Radio 等主库控件时会按暗色主题取值，和白色卡片不协调；从 `data-choice="diamond"` 区域打开时，弹窗内的选择控件也拿不到菱形方案 | 中等 |
| 6 | 双按钮行比内容区宽 16px，右侧按钮贴住卡片边缘 | 参考 `.ef-rounded-button`（`rounded-button.css:2-20`）没有 `flex-shrink:0`，在 `.ef-banner-alert__actions` 的 `width:50%` + `gap:16px`（`banner-alert.css:114-129`）下会各缩 8px；当前 `RoundedButton.vue:190` 加了 `flex-shrink: 0`，`BannerAlert.vue:318-326` 的按钮行仍用 `width:50%` + `gap:1rem`，`:332-334` 的按钮宽度 50% | 默认 30em（480px）卡片：内容区 448px，两个按钮各 224px + 16px gap = 464px，溢出 16px；参考会缩到各 216px。390px 视口（卡片 358px）同样溢出 16px。右侧按钮因此没有 16px 外边距，焦点环的右缘还会被 `BannerAlert.vue:251` 的 `overflow:hidden` 裁掉 | 双按钮行左右不对称；右侧确认按钮贴边、焦点环缺一截；窄屏或放大字号时更明显 | 中等 |
| 7 | 按钮里的图标比参考小一圈 | 参考 `rounded-button.css:70-72` 主按钮图标 `font-size: 1.3em`（1.3em × 16px = 20.8px），`:79-81` 次按钮 `font-size: 1em`（16px）；图标圆片本身 1.3em（`rounded-button.css:54-68`） | 当前 `RoundedButton.vue:254-257` 主按钮 `svg { width:1em; height:1em }` = 16px；`:264-267` 次按钮 `0.9em` = 14.4px；圆片仍 1.3em（`:238-252`） | 勾/叉在圆形图标片里显得偏小、留白偏多；主按钮约小 4.8px，次按钮约小 1.6px。根因在 RoundedButton，但 BannerAlert 的两个按钮直接继承该尺寸 | 轻微 |
| 8 | “取消”的叉图标轮廓与参考不同 | 参考 `AlertIcons.tsx:21-29` 用 `viewBox="0 0 1024 1024"` 的**填充**叉形路径（`fill="currentColor"`，64px 圆角臂） | 当前 `alertIcons.ts:34-53` 用 `viewBox="0 0 24 24"`、`fill="none"`、`stroke-width="3"` 的两条描边对角线 | 叉号更细、端点/转折的视觉重量与参考不同；在小图标尺寸下尤其明显。需截图确认具体轮廓 | 轻微 |
| 9 | 没有 `description` 时仍渲染空的描述节点 | `AlertModal.tsx:212-216` 只在 `description` 为真时渲染 `DialogDescription`；无描述时不会留下空节点 | `BannerAlert.vue:170-171` 无条件渲染 `<DialogDescription class="ef-banner-alert__sr">{{ description }}</DialogDescription>` | 读屏的 `aria-describedby` 指向一个空节点；DOM/可访问树与参考不同，通常不会读出内容，但属于语义噪声 | 轻微 |
| 10 | 退出时正文/按钮的淡出没有承接闪动中的当前透明度 | 参考 `banner-alert.css:168-175` 的 `ef-banner-alert-content-exit` 从 `var(--ef-game-alert-exit-opacity, 1)` 开始；`useAlertGlitch.ts:48-55` 在清理时把当前 computed opacity 写进该变量 | `BannerAlert.vue:425-432` 的 `ef-banner-alert-content-exit` 固定 `from { opacity: 1 }`，没有读取/写入 `--ef-game-alert-exit-opacity` | 正常等闪动结束后关闭看不出差异；若在打开后的 205ms 闪动中途立即关闭，参考会从当前闪动帧继续淡出，当前会先跳回不透明再淡出，出现一帧跳变 | 轻微 |
| 11 | 内容区用了自定义白色滚动条，参考用系统默认滚动条 | 参考 `.ef-banner-alert__content`（`banner-alert.css:97-108`）只设 `overflow-y:auto` 和 `overscroll-behavior:contain`，没有滚动条样式 | `BannerAlert.vue:309` 对内容区 `@include game-scrollbar`；该 mixin（`_game.scss:94-115`）把滑块设成 `var(--ef-game-paper)`（近白），轨道透明 | 长正文时白色滑块落在白色卡片上，只靠 2px 阴影辨认，滚动 affordance 比参考的默认灰色滚动条弱 | 轻微 |
| 12 | 弹层外框用 fixed+translate，参考用 viewport+margin；且当前 popup 多 `overflow:hidden` | 参考 `banner-alert.css:1-22` 有 `.ef-alert-modal-viewport`（fixed inset 0、flex 居中、overflow hidden），popup 为 `position:relative`、`margin:1em`（`banner-alert.css:48`，≥768px 为 `0.5em`，`:176-181`），popup 本身不裁切（`:40-63`） | `BannerAlert.vue:229-252` 的 popup 直接 `position:fixed; top:50%; left:50%; translate:-50% -50%`，没有 viewport wrapper，没有 margin；`max-width` 在 `:240` / `:434-438` 与参考同值，但 `overflow:hidden`（`:251`）会裁掉子元素超出圆角框的部分 | 默认 30em 宽时视觉几乎一致；自定义 `width` 接近视口时两侧留白与参考不同；子元素焦点环、阴影或超出内容会被 popup 裁切，而参考不会 | 轻微 |
| 13 | 顶部横幅和右下底图是 CSS 占位，不是参考的官方图片 | 参考 `banner-alert.css:52-58` 用 `alert_bg.png` 作右下底图（`background-size:90% auto`），`:75-96` 用 `alert_banner_bg_left/right.png` 画 4.5em 横幅 | 当前 `BannerAlert.vue:255-269` 画斜纹 + 椭圆遮罩；`_game.scss:135-175` 用渐变/斜纹画左右横幅，并在右端加 `clip-path` 与黄色小方块；`NOTICE.md:7-9` 明确项目不包含官方图片，Game 纹理用原创 CSS 占位 | 横幅接缝、右下纹理范围、右端切角和黄色标记的形态会和参考不同。按项目规则（不复制官方图片）这是**有意偏离**，不算实现缺陷；但视觉对齐度需截图判断 | 轻微（有意） |
| 14 | 没有参考的图片替换变量和 `data-ef-game-images="off"` 开关 | 参考 `banner-alert.css:1-9` 定义 `--ef-game-alert-background`、`--ef-game-alert-banner-left/right` 及 `-default` 图片变量；`:204-223` 用 `[data-ef-game-images="off"]` 关掉底图和横幅 | 当前没有这些自定义属性；装饰全部硬编码在 `BannerAlert.vue:255-269` 与 `_game.scss:135-175`，也没有 images-off 分支 | 想替换成自有横幅/底图的使用方没有接口；因为当前本来就不用图片，off 开关意义有限，但迁移/定制 API 不齐 | 轻微 |

##### 需浏览器确认

- **双按钮行实际像素**：在 480px 卡片、390px 视口、放大字号三种情况下量按钮宽度、左右外边距、确认按钮焦点环是否被右缘裁切（静态计算为溢出 16px）。
- **图标视觉**：取消叉号的粗细/轮廓、勾号与图标圆片的比例；参考主按钮图标 20.8px、当前 16px，需截图对比。
- **装饰图占位**：顶部横幅左右接缝、右端切角/黄色标记、右下斜纹范围与 `alert_bg.png` 的对应关系；建议在 390px、768px、宽屏各截一张。
- **异步焦点**：真实 Chromium/Firefox/Safari 下点确认后焦点落到 body 还是面板，Tab/Shift+Tab 是否离开弹窗，`onConfirm` 返回 `false` 后焦点是否回到确认键。
- **暗色页面中的主题**：在 `data-theme="dark"` 页面打开 BannerAlert，正文放 Input/Checkbox/Radio，确认是否按亮色还是暗色取值；`data-choice="diamond"` 触发处打开时，弹窗内选择控件是否仍是菱形。
- **长正文滚动条**：白色滑块在白色卡片上的可见度，和参考默认滚动条的差异。
- **自定义宽度/非模态嵌入**：`width` 接近 100vw 时两侧留白；`container` + `modal=false` 时遮罩是否只盖住容器、外部内容是否真的可点；当前没有 `initialFocus={false}`，焦点会被抢走。
- **keepMounted**：关闭再打开后正文输入状态是否保留（当前 `:unmount-on-hide="!keepMounted"` 走 reka 的保留路径，静态看应保留，但未实测）。

##### 复核

- 已检查的变体/状态：默认、`hideCancel`、`showIcon=false`、`loading`、异步确认、`onConfirm` 否决、长正文 + 固定高度、受控/非受控、`dismissible` / `keyboardCloseable`、`modal` / `container` / `keepMounted` 的代码路径；进场 `scaleY(0)→1` 150ms、正文/按钮 205ms 闪动、退出 150ms + 70ms 延迟淡出、`prefers-reduced-motion`、`forced-colors`；`role="alertdialog"`、标题/描述、`aria-busy`、初始焦点取消/确认。
- 参考行为测试覆盖但当前未覆盖：标题/描述关联、取消后焦点回触发按钮、确认/取消/遮罩/Esc 的回调顺序、同步抛错/异步拒绝后的 busy 清理、动作与 onClose 的同步锁、loading 时初始焦点在面板、异步忙碌焦点、hideCancel + dismissible/keyboardCloseable 组合、旧会话迟到结果、卸载后回调、keepMounted 状态、container/modal=false。
- 未覆盖：真实浏览器截图与像素测量、读屏实测、Web Components 入口、Safari/Firefox 滚动条与焦点差异、触屏、`data-choice` 嵌套控件、自定义 `width` 边界值。


</details>

<a id="audit-game-endfieldsplashscreen"></a>

### game / EndfieldSplashScreen

- 总体：**中等**
- 差距：0 严重 / 0 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/game/EndfieldSplashScreen.md`

<details>
<summary>展开 EndfieldSplashScreen 的完整审计</summary>

#### EndfieldSplashScreen

##### 结论
- 参考对应：外层是 `packages/ui/src/game/splash-screen/EndfieldSplashScreen.tsx`（官方标志/底图/微标/三角标 + 默认文案）和 `splash-screen.css`；排法、尺寸、退场、焦点、ARIA 来自 `packages/ui/src/components/splash-screen/SplashScreen.tsx`。清单里的 story/check 指向核心的 `SplashScreen.stories.tsx` / `splashscreen.check.ts`，但 game 入口另有 `apps/docs/stories/game/EndfieldSplashScreen.stories.tsx`、`WithoutOfficialImages.stories.tsx` 和 `apps/docs/browser-checks/game.check.ts`，本报告一并采用。
- 当前 `src/components/game/EndfieldSplashScreen.vue` 是自包含实现，不组合核心 `SplashScreen`；默认标志/底图/微标/三角标按 `NOTICE.md:7-9` 换成原创几何与 CSS，不打包官方素材。
- 总体差距：中等（不含政策性的官方素材差异）。
- 一句话：1280×720 / 竖排的排法、标志盒、进度条、读数、2.4s 三段退场、焦点锁和 ARIA 基本对上；主要偏差是不确定进度的色块动效、额外的分段入场、代码重绘微标与 4u 容器不匹配、状态字用了 #666，以及 `#logo` / `#backdrop` 插槽没有铺满规则；官方四图与总开关是政策差异，不计为可修缺陷。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 不确定进度的色块走的是 1.4s `ease-in-out` 单向循环，参考是 1.2s `linear` 往返；每轮结束会瞬跳回起点 | `SplashScreen.tsx:295-298` 用 `animate-indeterminate-y`，竖排用 `animate-indeterminate`；`styles/theme.css:408-409` 两个动画都是 `1.2s linear infinite alternate`；关键帧 `:534-551` 是 0 → 150% | `EndfieldSplashScreen.vue:667` 写 `1.4s var(--ef-ease-emphasis) infinite`，没有 `alternate`；竖排 `:805` 只换名字；关键帧 `:833-849` 仍是 0 → 150%；`--ef-ease-emphasis` = `ease-in-out`（`_tokens.scss:310`） | 色块滑到 150% 后直接跳回 0，而不是原路返回；一程慢 0.2s，缓动也由匀速变成两端慢。这个动效在开屏页上是持续可见的 | 中 |
| 2 | 多了一段参考没有的分段入场：标志、微标组、进度条依次淡入并下移 8px | 核心 `SplashScreen.tsx:208-232` 根节点只有进度变量和退场 opacity 的 `transition`；`:238-328` 的子层没有任何进场动画类；`motion.check.ts:1686-1688` 明确“打开着的时候只有进度的两个变量在过渡”；`docs/design/foundations/motion.md:300-306` 只列充填/铺满/淡出三段 | `EndfieldSplashScreen.vue:417` 标志盒 `ef-game-splash-enter 500ms both`、`:428` 微标组延迟 100ms、`:437` 进度条延迟 200ms；关键帧 `:822-831` 从 `opacity:0` + `translate:0 8px` 起 | 首帧只有底图，标志和微标组依次淡入，进度条前 200ms 完全看不见；参考首帧就是最终排法。每次重新挂载都会重播 | 中 |
| 3 | 代码重绘的微标和固定 4u 容器不匹配：容器不能长高、没有 0.5u 间距，10px 微文字在窄横排会挤压/溢出；加号比官方图大约 30%，内容整体左移约 0.5u，文案源只有一行（没有参考的第二行） | 核心 `SplashScreen.tsx:76-106` 的 DefaultDecor：`min-height:4u`、`gap:0.5u`、caption `max(.75u, --text-micro)` / 0.05em；官方微标图盒 8.8125×4u（`splash-screen.css:42-48`），图内加号外框 13.776/141×8.8125u ≈ 0.86u，内容左边 8.489/141×8.8125u ≈ 0.53u，方点左边 ≈ 0.56u；官方图是“加号 + 两行微文字 + 两排方点”（`docs/design/game/splash-screen.md:25`）；关图降级把方点放在 0.5u（`splash-screen.css:107-119`） | `EndfieldSplashScreen.vue:530-536` 的 `.deco` 固定 `height:4u`；`:539-547` 的 `.deco-text` `inset:0`，无 `gap`、无 `min-height`；`:549-571` 加号 1.125u、固定 1px 描边；`:573-582` caption 文案源一行、10px 下限、0.08em；`:585-594` 方点左边 0；模板 `:292` 写死 `SIGNAL // FRONTIER`，没有换行。640×360 时 4u=16px，单行加号 4.5 + 文字 12 + 方点 4.5 = 21px 已超出；1280 时文字约 90px 宽、框只有 70.5px，按容器折行则两行、总高约 42px > 32px，不折则横向溢出 | 微标组在标准 1280 下文字就已超过框宽，折行或横向溢出，并与方点争 4u 高度；640 或更窄的横排更明显；加号偏大、整体偏左，文案从设计上的两行变一行。这是开屏页下半部分最容易看出的差异 | 中 |
| 4 | 状态字和双竖线记号的正常模式颜色是 `#666`，参考用 `ink-tertiary` | 核心 `SplashScreen.tsx:323` 状态字 `text-ink-tertiary`（暗色令牌 `#8a8a8a`）；`docs/design/components/feedback.md:223` 明确“状态字用 ink-tertiary（官网的 #666 压在近黑底上只有 3:1）” | `EndfieldSplashScreen.vue:719-727` `.ef-splash__status { color:#666 }`；`:735` 记号 `border-current` 继承 #666 | #666 在 #141414 上约 3.3:1，#8a8a8a 约 5.4:1。12px 状态字在低视力、强光或低质量屏上明显更难读 | 中 |
| 5 | `#logo` / `#backdrop` 插槽的内容没有铺满规则，和文档承诺的“换成自己的图”不符 | 核心 `SplashScreen.tsx:242-245` 给 backdrop 槽 `*:size-full`、`&>img:object-cover`；`:257` 给 logo 槽 `&>:is(img,svg):size-full`；当前只给 `logoSrc` / `backdropSrc` 的 `<img>` 写了尺寸 | `EndfieldSplashScreen.vue:495-500` 只有 `.ef-splash__backdrop-image`，`:521-526` 只有 `.ef-splash__logo-image`；没有针对插槽子元素的 `:deep()` 规则。全局 reset 只给 `img` 设 `max-width:100%;height:auto`，SVG 连这个都没有；模板 `:258-267`（backdrop）和 `:270-285`（logo）都直接放插槽 | 用 `#logo` 放一个没有写死尺寸的 SVG，会按内在尺寸（常见 300×150）溢出或缩得很小；`#backdrop` 放一张横图进竖排框，宽度 100% 后高度不够，下面露出默认渐变。参考的插槽统一 `size-full` + `object-cover` | 中 |
| 6 | `#backdrop` 不是“替换”默认底图，而是叠在它上面；默认渐变始终存在，16% 噪点也始终叠加 | 核心 `SplashScreen.tsx:239-249`：自定义 backdrop 外层只有模糊，没有默认背景，也没有伪元素噪点 | `EndfieldSplashScreen.vue:476-479` `.ef-splash__backdrop` 始终有 `background-image: var(--ef-game-splash-bg, pattern)`；`:485-493` 的 `::after` 无条件叠一层噪点（opacity 0.16、mix-blend-mode overlay）；模板 `:258-267` 的插槽只是子元素，不会清掉这层背景 | 自定义底图透明、加载中或比例不匹配时，会透出默认暗色渐变和噪点；`backdropSrc` 也会被噪点覆盖。参考的自定义底图是干净替换 | 中 |
| 7 | 竖排时把微文字整行隐藏了；参考 game 版仍显示官方微标图里的两行微文字 | `splash-screen.css:69-80` 竖排只隐藏 `.ef-splash-deco__mark`，`.ef-splash-deco__text`（官方图，含微文字）保留 | `EndfieldSplashScreen.vue:777-781` 在竖排同时 `display:none` 掉 `.ef-splash__deco-caption`；`:290-293` 的文本只有一个 span | 竖排少了参考里仍有的一行/两行微文字，微标组看起来只剩加号和方点 | 轻微 |
| 8 | 装饰层缺少参考 `decorLayer` 的 `pointer-events:none`、`select-none`、`print:hidden` | `lib/decor.ts:1-6` 定义了 `pointer-events-none select-none forced-colors:hidden print:hidden`；核心在 `SplashScreen.tsx:242,267,275` 给 backdrop、微标、分隔线都加了这个类 | `EndfieldSplashScreen.vue:880-916` 只做了 `forced-colors`；文件里只有 `.is-passive`（`:386`）和噪点伪元素（`:492`）有 `pointer-events:none`，装饰层本身没有 `pointer-events:none` / `user-select:none`，也没有 `@media print`。`.ef-splash__backdrop`、`.ef-splash__deco`、`.ef-splash__divider` 都没有 | 正常浏览时微文字可以被选中、底图可以被拖动；打印时会带出底图、噪点、微标和分隔线。参考把这些都当纯装饰处理 | 轻微 |
| 9 | 主题化/总开关能力不齐：没有 `--ef-game-splash-deco`、`--ef-game-splash-mark`，也没有 `data-ef-game-images="off"`；自定义插槽用的是 `--ef-game-splash-unit` 而不是参考的 `--ef-splash-unit` | `splash-screen.css:50-66` 用 `--ef-game-splash-deco` / `--ef-game-splash-mark` 替换微标和三角标；`:94-142` 的 `data-ef-game-images="off"` 会隐藏底图/标志并把微标退回代码画的方点和三角标；`docs/design/game/splash-screen.md:55-72` 列了五个变量和总开关；核心 `SplashScreen.tsx:238` 暴露 `--ef-splash-unit` 给插槽内容 | 当前只支持 `--ef-game-splash-bg`（`:476-479`）、`--ef-game-splash-bg-portrait`（`:756-759`）、`--ef-game-splash-logo`（`:514-518`）；微标/三角标是写死的 `span` + `clip-path`（`:539-619`），没有变量、插槽或总开关。默认 logo 遮罩和噪点都是 `data:` URI，`data-ef-game-images="off"` 也不会清掉它们 | 不能换微标/三角标；按参考习惯写 `data-ef-game-images="off"` 不会得到“无图”状态；自定义 logo/底图里写 `var(--ef-splash-unit)` 不会跟着开屏页缩放 | 轻微 |
| 10 | 退场兜底计时器写死 1.4s / 2.4s，不跟实际 opacity 过渡时长走 | 参考用 `hooks/usePresence.ts:33-56` 的 `afterMotion()` 读 `getAnimations()`，`:59-63` 注释明确“不另抄一份时长”；`motion.check.ts:1745-1747` 只要求卸载不早于 2350ms，时点由真实过渡决定 | `EndfieldSplashScreen.vue:173-175` 写死 `setTimeout(reveal, 1400)` 和 `setTimeout(finish, 2400)`；默认令牌下正好对上，但用户改 `--ef-duration-slower` / `--ef-duration-slow` 或覆盖 opacity 过渡后，兜底会截断淡出 | 默认看不出；慢设备、后台标签页或自定义时长下可能提前放开页面/卸载，淡出没走完 | 轻微 |
| 11 | `tagline` / `status` 只接受字符串，没有插槽；参考 game 版继承核心的 `ReactNode` | `EndfieldSplashScreen.tsx:3-6` 只 Omit 了 `backdrop` / `caption` / `decor`，`tagline`、`status` 仍来自核心 `SplashScreen.tsx:21-32` 的 `ReactNode` | `EndfieldSplashScreen.vue:10-20`、`:56-75` 两个 prop 都是 `string`；模板 `:300`、`:328-331` 直接文本插值；没有 `#tagline` / `#status` 插槽 | 不能放 `<span>`、图标或强制换行；参考可以用任意节点 | 轻微 |

##### 逐项核对（未发现差距的部分）

| 核对项 | 参考值 / 实现 | 当前值 / 实现 | 结果 |
|---|---|---|---|
| 根节点主题、层级、固定/绝对定位 | 核心 `SplashScreen.tsx:208-232`：`bg-surface text-ink`、`data-theme="dark"`、`fullscreen ? fixed inset-0 z-(--z-loader) : absolute inset-0` | `EndfieldSplashScreen.vue:244-255`、`:350-387`：`data-theme="dark"`、`data-fullscreen`、`--ef-z-loader`、同两套定位 | 一致 |
| 缩放单位与字号下限 | 核心 `:238`：`--ef-splash-unit:0.625cqw`，竖排 `1.4815cqw`；`--_status:max(unit,--text-xs)`、`--_tagline:max(unit*1.5,--text-xs)` | `EndfieldSplashScreen.vue:391-403`：`--ef-game-splash-unit` 同两个值，`--ef-game-splash-status-size` / `tagline-size` 同公式；`--ef-text-xs` = 0.75rem | 一致（变量名不同，见 #9） |
| 横排进度条 | 核心 `:286-301`：贴左缘 1.25u 宽、通高，填充 `height:progress%` | `EndfieldSplashScreen.vue:431-438`、`:645-652`：同宽高、同填充方向 | 一致 |
| 竖排进度条 | 核心 `:293`：底部 `17.75u+(status-unit)*1.25+(tagline-1.5u)*1.35`，宽 82.4074%、高 2.5u | `EndfieldSplashScreen.vue:783-792`：`14.475u+status*1.25+tagline*1.35`，与原式代数等价；同宽高 | 一致 |
| 读数、数字、百分号、状态字位置 | 核心 `:303-327`：读数左 3.125u、底边在条末端上 1.625u；数字 4.375u、`%` 3.25u；状态字上边 -0.5u、行高 1.25 | `EndfieldSplashScreen.vue:671-736`：同左距/底距/字号/行高；数字用 counter，竖排同位置 | 一致（颜色见 #4） |
| 标志盒 | 核心 `:256-260`：左 64.4531%、上 `min(27.625u,100%-44.25u)`、16.5×16.75u；竖排中心上 50u、19.3125×20.9375u、水平居中 | `EndfieldSplashScreen.vue:405-418`、`:762-768`：同百分比、同尺寸、同 `min()`、同 `translate(-50%,-50%)` | 一致 |
| 默认标志的几何 | 官方 `splash_logo.svg` 214×233；`splash-screen.css:31-39` 宽 100%、`aspect-ratio:214/233`、比盒高、居中；`game.check.ts:172-187` 量宽度/比例/更高/中心 | 当前 `EndfieldSplashScreen.vue:508-519` 宽 100%、`aspect-ratio:214/233`、`flex:none`、居中；默认遮罩是原创形状但比例相同 | 几何一致；形状按政策替换 |
| 微标盒与三角标位置 | `splash-screen.css:42-66`：8.8125×4u、`margin-left:-0.5u`；三角标 1.4375×1.3125u、top 1.5u、left -2.875u | `EndfieldSplashScreen.vue:530-536`、`:596-619`：同盒尺寸/负边距/三角标位置和尺寸；`clip-path` 与参考关图降级同比例 | 一致（盒内排版见 #3） |
| 分隔线与标语 | 核心 `:262-284`：分隔线 70u×2px、上 1.25u、下 1u、左 -21.625u、白 10% 两头渐隐；标语 1.5u / 1.35 / wrap-anywhere | `EndfieldSplashScreen.vue:621-641`：同尺寸/边距/渐变；同字号/行高/`overflow-wrap:anywhere` | 一致 |
| 底图模糊 | 核心 `:239-249`：`blur((100-progress)*0.08px)`、子层 `size-full`、`img object-cover` | `EndfieldSplashScreen.vue:442-445`、`:495-500`：同 blur 公式；`backdropSrc` 图同 cover | 一致（插槽/噪点见 #5/#6） |
| 三段退场默认节奏 | 核心 `:51-54,331-337`：进度 0.5s、铺满 0.6s `cubic-bezier(1,0,0.7,1)` 延迟 0.5s、1.4s 起淡出 1s，总 2.4s | `EndfieldSplashScreen.vue:359-383`、`:740-746`：500ms/600ms/1400ms/1000ms、同曲线 | 一致（兜底见 #10） |
| 整页锁定与焦点 | 核心 `:174-200`：锁 `documentElement.overflow`、聚焦根、拦 Tab；开始淡出才放开、还原焦点；非整页不碰页面 | `EndfieldSplashScreen.vue:198-229`：同锁根、`nextTick` 聚焦、Tab 拦截；`blocking` 放开时点同参考；`:385-387` 淡出中 `pointer-events:none` | 一致（焦点归还未测试，见“需浏览器确认”） |
| ARIA | 核心 `:286-293`：`role=progressbar`、`aria-label`、min 0 / max 100、确定时 `aria-valuenow`；读数 aria-hidden；底图/微标 aria-hidden | `EndfieldSplashScreen.vue:304-321`：同角色/名称/min/max/valuenow；读数、底图、微标、分隔线均 aria-hidden；默认标志 `role=img` + `aria-label` | 一致 |
| 减少动态效果 / 强制颜色 | 核心 `:293,335` + `theme.css:705-717`；`lib/decor.ts:1-6` | `EndfieldSplashScreen.vue:860-916`：不确定块停在 75%、cover 不播；强制色下轨道 CanvasText 线、填充 Highlight、装饰隐藏、logo CanvasText | 一致（打印见 #8） |
| 故事/演示 | `apps/docs/stories/game/EndfieldSplashScreen.stories.tsx:46-104`：Playground、Portrait、Start(value 4)、Reveal；`WithoutOfficialImages.stories.tsx:49-150`：总开关关图 | `EndfieldSplashScreen.demo.vue:46-110`：完整序列、静态横排、竖排、不确定、自定义标志；缺 Start 的专门一项、缺关图示例；标题写“自己的标志与底图”但只传了 `logoSrc`，没有传 `backdropSrc` | 部分覆盖，见“复核” |

##### 有意差异（政策，不计为可修缺陷）

- **官方四图与默认外观**：参考默认是 `splash_logo.svg`、`splash_bg.jpg` / `splash_bg_portrait.jpg`、`splash_deco.svg`、`splash_triangles.svg`，标志读屏名是“明日方舟：终末地”（`EndfieldSplashScreen.tsx:15-36`、`docs/design/game/splash-screen.md:18-32,53`）。当前按 `NOTICE.md:7-9` 与 `EndfieldSplashScreen.vue:43-44` 使用原创几何遮罩、CSS 渐变/噪点、代码画的微标和三角标，默认读屏名是 `SIGNAL FRONTIER`。这是有意的素材替换，不应为了对齐而加入官方图；本报告只比较替换稿的排法、比例、动效和 ARIA。
- **`game.check.ts` 的图片契约不适用**：`game.check.ts:130-195` 要求底图/标志/微标/三角标四处都有 `url()` 图、竖排底图换图、默认标志 214/233；`game.check.ts:197-248` 要求 `data-ef-game-images="off"` 后样式里一个 `url()` 都不剩。当前底图/微标/三角标是 CSS 画法（没有 `url()`），竖排默认同一张 CSS 底图；`data-ef-game-images` 未实现，且默认 logo 遮罩/噪点仍是 `data:` URI。按这条检查会失败，但这是政策差异，不是应补官方素材的代码缺陷；如果在本项目里跑参考检查，应把这三项标为不适用。
- **可访问名称**：当前默认原创标志读“SIGNAL FRONTIER”，参考默认读“明日方舟：终末地”。这是素材政策的直接结果；使用方若通过 `logoSrc` 放自己的标志，应同时传 `logoAlt`。
- **`deco` / `caption` 属性**：参考 game 版明确 Omit 了 `backdrop`、`caption`、`decor`（`EndfieldSplashScreen.tsx:3-6`）；当前同样没有这三个 prop，不作为差距。

##### 需浏览器确认

- **微标在标准宽度下的实际折行/挤压**：静态算 1280 时 4u=32px、加号 9 + 两行文字约 24 + 方点 9 = 42px；640 时 4u=16px、单行已 21px。需要用 1280×720、640×360、800×450 截图确认文字实际行数、是否压到方点或越过 `bottom:100%` 的边界。
- **不确定色块的动效**：按 1.2s/1.4s、linear/ease-in-out、alternate/单向并排录屏，确认“瞬跳回起点”的观感。
- **分段入场**：按 0 / 100 / 200 / 500ms 截帧，确认标志、微标、进度条的淡入和 8px 位移；这是差距 #2 的视觉验收点。
- **状态字对比度**：在 #141414 底上实测 #666 与 #8a8a8a 的对比度/观感；参考文档只给了 3:1 的结论。
- **插槽内容**：用 `#logo` 放 214×233 SVG、用 `#backdrop` 放 16:9 图进竖排框，确认是否铺满、是否露出默认渐变和噪点。
- **自定义底图**：用 `backdropSrc` 和 `--ef-game-splash-bg` 各放一张图，确认 16% 噪点和默认渐变是否可见。
- **打印**：打印预览下确认底图、噪点、微标、分隔线是否出现在纸上；当前没有 `@media print`。
- **焦点归还与外部卸载**：默认 1.4s 放开、2.4s 卸载、焦点回到打开按钮；当前测试只覆盖了“无过渡环境”的立即卸载，未覆盖外部直接卸载时的 watch `onCleanup`。
- **强制颜色与减少动态**：`CanvasText` 轨道、`Highlight` 填充、装饰隐藏、减少动态下不确定块停在 75% 的首帧跳动。
- **官方素材检查**：`game.check.ts:130-248` 的四处图片/竖排换图/总开关在本项目中不适用，需按政策标记为 N/A，不应作为验收失败。

##### 复核

- 已检查的变体/状态：横排 1280×720、640×360、1280×960、1720×720；竖排 375×812、296×640；值 0 / 4 / 24 / 33.6 / 51 / 64 / 100 / 140 / -5；不确定进度；`open` 初始 true/false、退场途中重新打开；`fullscreen` true/false；默认标志 / `logoSrc` / `#logo` 插槽；默认底图 / `backdropSrc` / `#backdrop` 插槽；默认与自定义标语、状态字；ARIA 五属性；`forced-colors`、`prefers-reduced-motion`、`print` 静态规则；参考 game 故事与核心故事的全部变体。
- 未覆盖：真实浏览器像素截图、录屏、读屏播报；当前项目没有 `EndfieldSplashScreen` 的浏览器检查；`data-ef-game-images="off"` 未实现，无法复跑参考的关图检查；demo 的“自己的标志与底图”没有真的传 `backdropSrc`，也没有 Start(value=4) 的独立屏幕；官方 Logo / 底图 / 微标 / 三角标按 `NOTICE.md` 不打包，不比较素材本身。
- 边界说明：参考 game 版的 `tagline`、`status` 继承核心的 `ReactNode`；当前只收 `string`，需要富文本时只能改组件或外层替换。当前插槽内容使用 `--ef-game-splash-unit`，参考核心用 `--ef-splash-unit`，按参考文档写的自定义 logo/底图不会自动缩放。当前装饰/底图仍有硬编码色（`#626262`、`#666`、`#fffa00`、`rgb(255 255 255 / 10%)`、背景渐变），其中状态字 #666 已单列为差距 #4；其余属于原创重绘稿，未逐条计为视觉差距，但和项目“颜色只用 `var(--ef-*)`”的规则不一致。


</details>

<a id="audit-game-fullwidthalert"></a>

### game / FullWidthAlert

- 总体：**严重**
- 差距：1 严重 / 8 中等 / 3 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/game/FullWidthAlert.md`

<details>
<summary>展开 FullWidthAlert 的完整审计</summary>

#### FullWidthAlert

##### 结论
- 参考对应：`packages/ui/src/game/full-width-alert/FullWidthAlert.tsx`、`full-width-alert.css`；依赖 `game/banner-alert/AlertModal.tsx`、`types.ts`、`game/rounded-button/RoundedButton.tsx`、`rounded-button.css`、`AlertIcons.tsx`。参考故事 `apps/docs/stories/game/FullWidthAlert.stories.tsx`；无 browser-check。清单里 `story` 为 null，但参考仓库实际存在该故事，已按故事核查。
- 总体差距：中等（含一处严重的“长正文滚动区 ARIA/键盘入口”缺陷）。
- 一句话：面板布局、按钮尺寸、进出场参数和动作流程基本对齐；主要差在长正文滚动区测量、滚动条、busy 焦点、亮色主题隔离、图标尺寸与品牌装饰。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 长正文滚动区的 ARIA/键盘入口在 trigger 打开后不生效 | 参考 `FullWidthAlert.tsx:48-71` 用 `BaseScrollArea.Viewport` 的 `state.hasOverflowY` 决定 `role="region"`、`aria-label="内容"`、`tabIndex=0/-1`；`FullWidthAlert.test.tsx:88-104` 对 `height=320` 明确断言 region 与 `tabindex="0"`。 | 当前 `FullWidthAlert.vue:95、208` 的 `viewport` ref 只在 `onMounted`（149-155）测量并挂 `ResizeObserver`；`161-165` 只在 `height` 变化时重测。`DialogContent` 默认关闭时卸载（`:unmount-on-hide="!keepMounted"`，169-173），所以用 `#trigger` 打开时 `viewport` 在 `onMounted` 时还不存在，之后也不会再测量；即使先 `defaultOpen` 过，关闭后旧节点卸载，重开的新节点也不会重新 observe，`scrollable` 可能沿用旧值。demo 的长正文正是 trigger 打开（`FullWidthAlert.demo.vue:86-93`）。 | 滚动区仍能鼠标滚动，但不带 `role=region`、`aria-label=内容`、`tabindex=0`；键盘用户只能依赖浏览器对可滚动容器的默认聚焦行为（各浏览器不一致），读屏也拿不到“内容”区域语义。`defaultOpen` 或 `keepMounted` 时才可能正常。 | 严重 |
| 2 | 缺少参考的 `data-theme="light"` 隔离 | 参考 `AlertModal.tsx:197-207` 在 popup 上固定 `data-theme="light"`；`full-width-alert.css:37-38` 面板是浅底深字。 | 当前 `FullWidthAlert.vue:182-193` 的 `DialogContent` 没有 `data-theme`；`281-305` 只 `@include game-palette`，只定义 `--ef-game-*`，不覆盖主库 `--ef-*`。项目内同类浅色内容 `AnimatedDialog.vue:274` 明确加了 `data-theme="light"`。 | 暗色/反色页面里，插槽中的主库控件会按深色令牌取色，落在 `#fefefe` 面板上对比度不足。 | 中等 |
| 3 | 滚动条不是参考的自定义细轨，也没有显隐动效 | 参考 `full-width-alert.css:169-206`：有溢出时出现 12px 列，默认 `opacity:0`，hover/scroll/focus 时 300ms 淡入；3px `rgb(0 0 0 / 20%)` 轨道、5px `#fcfefe` 拇指、`grab/grabbing` 光标。 | 当前 `FullWidthAlert.vue:436-443` 用原生 `overflow-y:auto` + `_game.scss:94-115`：WebKit 槽 12px、拇指带 4px 透明边框 => 可见 4px；轨道透明，溢出时通常常驻，无淡入和抓取光标。`scrollbar-width:thin` 与 `::-webkit-scrollbar` 同时存在，Edge 下实际槽宽需确认。 | 长正文时滚动条更细、常亮、无轨道，和参考的游戏细轨观感不一致。 | 中等 |
| 4 | busy 时没有参考的焦点兜底、恢复和 Tab 守卫 | 参考 `AlertModal.tsx:106-130`：busy 时若焦点在 body 或已禁用元素上，转焦到 popup，结束 busy 恢复上次焦点；`182-195`：busy 且无 tabbable 时拦截 Tab 并聚焦 popup。 | 当前 `FullWidthAlert.vue:117-123` 只在打开时聚焦取消/确认；模板 `168-193` 没有 `onFocusCapture`/`onKeyDownCapture`，`useAlertActions.ts:56-85` 只维护 pending，不处理焦点。 | 点击确认/取消后按钮立即禁用，焦点可能落到 body；异步回调返回 false 后不会回到面板，键盘用户失去位置；busy 时 Tab 没有显式守卫。 | 中等 |
| 5 | `aria-modal` 固定 true，忽略 `modal=false` | 参考 `AlertModal.tsx:148-154` 把 `modal` 传给 BaseDialog.Root，`197-198` 只设 role/aria-busy，源码没有硬编码 `aria-modal`；模态行为交给 Base UI 的焦点管理器。 | 当前 `FullWidthAlert.vue:186` 无条件 `aria-modal="true"`，同时 `:modal="modal"`（169-174）允许 false；props `20、84` 暴露 `modal`。 | 默认 modal 下语义更明确，但非模态用法（参考支持 `modal={false}`）仍被读屏宣告为模态，ARIA 语义与行为矛盾。 | 中等 |
| 6 | 按钮图标小于参考 | 参考 `rounded-button.css:54-81`：圆片 1.3em；primary 的 `svg{font-size:1.3em}` 使图标约 1.3em 填满圆片；default 为 1em。 | 当前 `RoundedButton.vue:238-267`：圆片 1.3em；primary `svg{width:1em;height:1em}`，default `0.9em`。 | 确认按钮的勾/叉约小 23%，取消按钮约小 10%，圆片内留白更大，主按钮视觉重量偏轻。 | 中等 |
| 7 | 左下标志底图和横幅纹理被原创占位替换，且无图片变量/关闭开关 | 参考 `full-width-alert.css:69-125` 通过 `--ef-game-alert-logo`、`--ef-game-alert-banner-left/right` 使用 PNG；`288-309` 支持 `data-ef-game-images="off"`；`banner-alert.css:1-9` 声明默认资源。 | 当前 `FullWidthAlert.vue:368-388` 用等高线+斜纹画底部，`405-421` 用斜纹/渐变+`clip-path` 画横幅；注释 `44-46` 说明为原创占位；全仓无 `data-ef-game-images` 匹配。 | 缺少参考左下角的品牌标志和金属横幅端头；没有参考的 `--ef-game-alert-*` 换图变量和 `data-ef-game-images` 开关，只能自定义 CSS 覆盖。属项目 NOTICE 的有意取舍，但视觉不等价。 | 中等（有意） |
| 8 | `classNames` 分层样式钩子缺失，内部类名也不兼容参考选择器 | 参考 `types.ts:13-18` 定义 backdrop/alert/content，`66-71` 的 `alertSlotClass` 支持按 open 返回类名；`AlertModal.tsx:161-207` 分别应用；`FullWidthAlert.tsx:43-46` 给 content 加 `classNames.content`。 | 当前 `FullWidthAlert.vue:5-27` 无 `classNames`；模板 `182-193` 只有 `v-bind="$attrs"` 落在 DialogContent，backdrop/content 无独立钩子。内部类名用 `ef-full-width-alert__content` 等，参考是 `ef-full-width-alert-content`。 | 从参考迁移时无法分别定制遮罩、面板、正文，也不能按 open 切类名；参考的内部 `ef-full-width-alert-content`、`-actions`、`-button` 等选择器不命中。 | 中等 |
| 9 | `initialFocus` / `finalFocus` 缺失 | 参考 `types.ts:44-45` 暴露两个 prop；`AlertModal.tsx:200-201` 传给 Base UI Popup；默认 `focusAction`（93-96）在取消/确认间选择，按钮不可用时回退 popup。 | 当前 props `5-27` 无这两个 prop；`117-123` 固定聚焦取消/确认，按钮 disabled 时直接 return，没有自定义/回退入口。 | 无法把初始焦点放到自定义元素，也不能指定关闭后的返回焦点；初始 loading 等场景只能依赖 Reka 默认行为。 | 中等 |
| 10 | 正文缺少 `overflow-x:hidden` | 参考 `FullWidthAlert.tsx:49-58` 给 viewport 设 `overflowX:"hidden"`；`full-width-alert.css:148-158`。 | 当前 `FullWidthAlert.vue:436-443` 只有 `overflow-y:auto`。 | 插槽里出现过宽内容时会出现横向滚动/裁切不一致。 | 轻微 |
| 11 | 未传 description 仍渲染空描述节点 | 参考 `AlertModal.tsx:212-216` 只在有 `description` 时渲染 `BaseDialog.Description`。 | 当前 `FullWidthAlert.vue:195` 始终渲染 `<DialogDescription>`。 | 空内容也会成为 `aria-describedby` 目标，读屏可能读到空描述；DOM 多一个空节点。 | 轻微 |
| 12 | `title` / `description` 只接受字符串 | 参考 `types.ts:28-29` 为 `ReactNode`。 | 当前 `FullWidthAlert.vue:6-7` 为 `string`；BannerAlert 同样（项目统一约定）。 | 无法在标题/描述里放图标、强调或链接；迁移时富文本内容需要改写。 | 轻微 |

##### 需浏览器确认
- 叉号图标：参考 `AlertIcons.tsx:21-29` 是 1024 viewBox 的填充路径；当前 `alertIcons.ts:34-54` 是 24 viewBox、3px 描边。两者实现不同，1x/2x 下的轮廓、端头和视觉重量需截图确认。
- 品牌装饰：当前原创等高线/斜纹与参考 PNG 的实际密度、明度、横幅端头差异，需在 1440px 与 900px 宽度截图对照。
- 滚动条：`scrollbar-width:thin` 与 `::-webkit-scrollbar` 在 Edge/Windows 的优先级、实际槽宽/拇指宽需实测。
- busy 焦点：点击确认后焦点最终落点、Tab 是否可能逃出面板，需在 Edge 实测；代码层已确认没有参考的补偿逻辑。
- 暗色主题：插槽放入主库控件（如 Panel、Button）后，在 dark/inverse 下的对比度需截图确认。
- 动效：100ms 从右向左 `scaleX` + 50ms 遮罩，与参考 `transition` 的首帧和结束帧是否一致，需录屏或连续截图确认；静态参数已对齐。

##### 复核
- 已检查的变体/状态：基本、hideCancel、showIcon=false、loading、异步确认/否决、受控 `v-model:open`、`defaultOpen`/trigger 打开、`height:auto`/320px、长正文、`dismissible`/`keyboardCloseable`、`keepMounted`、`modal`/`container`、减少动态效果、强制色彩、亮/暗/反色主题代码路径。
- 已确认一致的部分：面板尺寸与最大高度、顶部三色条尺寸与配色、横幅 40em×3em 位置、按钮 26em/25em 与 32px/16px 间距、按钮探出下沿 2em、遮罩 50% 黑、进出场 100ms/50ms 的静态参数、hideCancel 初始焦点、showIcon=false 时 loading 不显示图标、异步返回 false 保持打开、`onClose` 顺序与 `useAlertActions` 生命周期。
- 未覆盖：真实浏览器截图/录屏、读屏软件实测、RTL、200% 缩放、移动端软键盘、官方 PNG 资源（当前未使用）、`data-ef-game-images="off"`（当前未实现）。
- 现有测试：`FullWidthAlert.test.ts` 只覆盖 alertdialog、hideCancel、onCancel；未覆盖 trigger 打开后的滚动区 ARIA、初始焦点、busy 焦点、description 条件渲染。参考 `FullWidthAlert.test.tsx` 覆盖了 hideCancel 初始焦点、showIcon=false loading、固定高度 region。
- 尺寸约定说明：当前按项目规范使用 rem；参考固定 16px/112px。16px 根字号下尺寸一致，根字号变化时当前会整体缩放。这是项目约定，未列为差距。


</details>

<a id="audit-game-itemcard"></a>

### game / ItemCard

- 总体：**严重**
- 差距：2 严重 / 5 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/game/ItemCard.md`

<details>
<summary>展开 ItemCard 的完整审计</summary>

#### ItemCard

##### 结论
- 参考对应：`packages/ui/src/game/item-card/ItemCard.tsx`、`item-card.css`、`ItemCard.test.tsx`；manifest 未列 story/check，但实际存在 `apps/docs/stories/game/ItemCard.stories.tsx`，无 `itemcard` browser-check。
- 总体差距：严重（视觉素材层面，受本库 NOTICE 素材边界限制）；交互/ARIA 基本对齐良好。
- 一句话：按钮/链接/禁用/选中/键盘/读屏语义已经对齐，最大差距是参考的六套底纹与六档稀有度底边图片被 CSS 渐变和 3px 色线替代，另有选择/链接卡定位、焦点环颜色与变量契约偏差。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 三种底纹的官方纹理与亮/暗/反转三套资源未对齐 | `item-card.css:10-37` 在 `:root`/`[data-theme=light|dark]` 声明 6 个 `--ef-game-itemcard-(x-)bg-*-default: url(...)`，`:74-93` 按 kind 取图；资源为 `assets/items_background(.dark).webp`、`weapons_background(.dark).webp`、`enemies_background(.dark).webp` | `ItemCard.vue:330-397` 用 `radial-gradient + repeating-linear-gradient + linear-gradient` 自绘，kind 色写死为 `#8fb7b1 / #b79a7c / #b0847d`（`:288-290`）；没有 per-theme 资源切换 | 卡片从“游戏纹理底”变成近似色渐变；物品/武器/敌人三种底纹的质感与明暗层次丢失，暗色/反转下尤其明显。属于本库 `NOTICE.md:7-8` 明示不携带官方素材的替代实现，不是可静态修复的样式遗漏 | 严重 |
| 2 | 稀有度 1–6 的底边装饰图被 3px 色线替代 | `item-card.css:154-194` 每档引用独立 `icon_card_rarity_N_bottom_edge.webp`，并支持 `--ef-game-itemcard-edge-N` 覆盖；只有 `[data-ef-game-images="off"]` 时才退回 `:343-425` 的 3px `linear-gradient` 色带 | `ItemCard.vue:463-475` 始终只画 3px 色带；`_rarity.scss:11-18` 提供六档纯色，无图片、无 `edge-N` 变量 | 当前底边等价于参考的“关闭官方图片”模式（背景另见第 3 条光晕）；普通模式下参考的整条纹理底边、渐变和层次全部缺失，六档稀有度的主要视觉信号变弱 | 严重 |
| 3 | 稀有度卡底部多出参考没有的色晕 | `item-card.css:67-93` 的 `.ef-item-card-background` 只有底色 + 整张背景图，没有任何 `box-shadow`；`:143-194` 只处理底边 | `ItemCard.vue:337-340` 对 `[data-rarity]` 追加 `box-shadow: inset 0 -2.5rem 2rem -2rem color-mix(in srgb, var(--ef-game-item-rarity) 38%, transparent)` | 每张有稀有度的卡底部 2.5rem 被染色，和参考的干净背景不同；叠在现有的 3px 色带上会放大“整块发色”的观感 | 中等 |
| 4 | 选择卡/链接卡的水平定位与参考相反 | 参考外层 `.ef-item-card-action` / `.ef-item-card-link` 没有 `margin-inline`（`item-card.css:240-253`、`:274-280`），宽度 `fit-content`，在常规流和 flex 行里左对齐；`margin-inline:auto` 只在内部 `.ef-item-card` 上（`:39-44`），但外层已收缩到同宽，实际不产生居中 | 当前把 `.ef-item-card` 直接放在按钮/链接根上（`ItemCard.vue:190-198`），根同时吃到 `margin-inline:auto`（`:295-297`）；`data-variant="inventory"` 也继承该根（`:302-307`） | 当前选择卡和链接卡会在容器中自居中；放进 flex 行时 auto margin 还会吸收剩余空间，卡片不再像参考那样从行首排列，混排整行/网格时位置不同 | 中等 |
| 5 | 选择/链接外层没有 `fit-content`，长禁用原因/长库存名被卡片宽度截断 | 参考按钮 `width: fit-content; max-width: 100%`（`item-card.css:240-245`），链接同（`:274-277`）；内层卡固定 112/96px，但外层可被长文本撑宽 | 当前根固定 `width: 7rem`（`ItemCard.vue:295`），库存 6rem（`:306`）；没有 `fit-content`，禁用原因（`:271-273`）和库存 caption（`:263-269`）只能按 112/96px 换行 | 参考里较长的 `disabledReason` 会把外框撑宽、保持单行/少换行；当前会在 112px（库存 96px）内换行，卡片高度和文字断行与参考不同 | 中等 |
| 6 | 参考公开的 `--ef-game-itemcard-*` 变量契约缺失 | `item-card.css`：背景覆盖 `--ef-game-itemcard-bg-item/weapon/enemy`（`:76-92`）、底边 `--ef-game-itemcard-edge-1..6`（`:154-194`）、`--ef-game-itemcard-ink`（`:204`、`:234`）、`--ef-game-itemcard-count-color`（`:219-224`）、`--ef-game-itemcard-count-size`（`:223`）、`--ef-game-itemcard-accent`（`:256-257`、`:285`）、`--ef-game-itemcard-muted`（`:269`） | 当前只暴露 `--ef-game-item-ink`、`--ef-game-item-muted`、`--ef-game-item-accent`（`ItemCard.vue:285-287`）；背景、边、数量字号/颜色全部写死（`:288-290`、`:463-475`、`:485`、`:499-503`、`:534`、`:565`） | 从参考迁移过来的主题覆盖（替换底纹、稀有度底边、数量色/字号）全部失效；使用方无法在不改组件源码的情况下复刻游戏内配色，也无法按主题换图 | 中等 |
| 7 | 亮色主题的键盘焦点环颜色不同 | `item-card.css:285`：`outline: 2px solid var(--ef-game-itemcard-accent, var(--ef-focus, #373537))`；未设置组件变量时亮色取 `--ef-focus: #191919`、暗色取 `#fffa00`（参考 `styles/theme.css:73`、`:147`） | `ItemCard.vue:562-567` 使用 `var(--ef-game-item-accent)`，其默认是 `var(--ef-accent-ink)`（`:287`）→ 亮色 `#6b5d00`、暗色 `#fffa00`（`_tokens.scss:46`、`:127`） | 亮色下参考是近黑 `#191919` 焦点环，当前是橄榄黄 `#6b5d00`；选中描边两者一致，但纯键盘浏览时焦点轮廓颜色和对比感受不同 | 中等 |
| 8 | 空字符串 `href` 被当成链接 | `ItemCard.tsx:190` 用 `if (href)` 判断，`href=""` 为假，走纯 `div` 分支（`:200`） | `ItemCard.vue:163-170` 用 `props.href !== undefined` 判断，`href=""` 会渲染 `<a href="">`（`:200`） | 传空串时参考是静态卡，当前是可聚焦、可点击并会跳转/刷新当前页的链接；空数据场景多出一个 Tab 停靠点 | 轻微 |
| 9 | 角标容器无条件渲染 | `ItemCard.tsx:126`：`badges ? <div className="ef-item-card-badges">{badges}</div> : null` | `ItemCard.vue:234-236` 无条件输出 `<div class="ef-item-card-badges"><slot name="badges" /></div>` | 无角标时多一个空的绝对定位盒子；目前不影响像素，但会改变 SSR/静态 HTML，并可能影响使用方基于 `:empty` 的样式或 DOM 断言 | 轻微 |
| 10 | 空字符串 `itemId` 的 tooltip 标记被丢弃 | 参考直接把 `itemId` 传给 `data-item-tooltip-id`（`ItemCard.tsx:155-157`、`:196`），空串会保留该属性 | `ItemCard.vue:207` 用 `tooltipId || undefined`，空串被转成不渲染 | 极端数据（`itemId=""`）下参考仍有 `data-item-tooltip-id` 节点，当前没有；依赖属性存在性做悬停层扫描时会漏掉 | 轻微 |
| 11 | 选择动作类型名与自定义链接适配方式不同 | 参考导出 `ItemCardSelectionAction`、`ItemCardLinkProps`、`ItemCardLinkRenderer`，链接走 `renderLink`，显式收到 `href`、`children`、`className`、`aria-label`、`data-item-tooltip-id`（`ItemCard.tsx:13-29`、`:190-199`） | 当前类型叫 `ItemCardAction`（`ItemCard.vue:15-21`），链接走 `as` 组件并依赖属性透传（`:34`、`:162-170`）；自定义 `as` 若 `inheritAttrs: false` 且不手动转发，会丢失 `ef-item-card-link`、`aria-label`、tooltip 属性 | 视觉与默认行为等价，但类型迁移需改名；自定义路由链接组件适配时，参考的显式 props 契约更稳，当前可能丢 class/ARIA/数据属性 | 轻微 |

##### 需浏览器确认
- 三种底纹在 `light / dark / inverse` 下的实际观感：当前 CSS 渐变与参考 6 张 webp 的色相、颗粒、明暗差；必须截图对比，不能只凭 CSS 推断。
- 稀有度 1–6 的实际底边高度与纹理：参考整条 webp 的可见高度/透明度未知，当前固定 3px；需要截图或量取资源尺寸确认差距倍数。
- `ItemCard.vue:337-340` 的稀有度底部光晕强度，在亮/暗/反转及六档颜色下的可感知程度。
- 亮色焦点环 `#6b5d00` 与参考 `#191919` 的实际对比度，以及强制颜色模式下的可见性。
- 选择卡/链接卡在 flex 行、grid 单元格和普通块容器中的实际水平位置；`margin-inline:auto` 的吸收空间行为需在真实布局里复核。
- 长 `disabledReason`、长库存名称在 112/96px 限制下的断行与卡片高度，和参考 `fit-content` 外层的差异。
- 80px 窄卡长名称的 `clamp(9px, 100cqw / em, 14px)` 实际落地值；静态公式一致，但要看容器查询在目标浏览器中的结果。
- 角标 4px 内缩、2px 间距与卡面/名称条的遮挡关系；样式值一致，像素结果需截图。

##### 复核
- 已检查的变体/状态：`kind` = item / weapon / enemy / ""；`variant` = banner / inventory；`rarity` = 0 / 1–6 / NaN / Infinity / `iconShowRarity=false`；`count` = 0 / 正数；`showName` true/false；`action` selected / disabled / disabledReason；`href`；`itemId`；badges / name / count / fallback / image 插槽；亮/暗/反转主题。
- ARIA/交互已核对：选择卡为原生 `button type="button"`，`aria-label` 拼接禁用原因，`aria-pressed` 跟随 `selected`，`disabled` 原生阻止点击；链接 `aria-label` 与原始 URL；主图 `alt=name`；禁用原因可见文本；Enter/Space 走原生按钮；hover `brightness(1.1)`、链接 150ms filter、`prefers-reduced-motion`、`forced-colors` 均与参考一致。
- 图标合成已核对：`layers` 以 `EMPTY_ITEM_ICON_LAYERS` 为底、`icon` 覆盖、`imageUrl` 最终覆盖 `iconUrl`，与参考 `ItemCard.tsx:100-104` 一致；`loading="lazy"`、`alt=name`、默认 NO IMAGE 回退与参考 `ItemIcon.tsx:11`、`:64-71` 一致。
- 卡面内部尺寸/排版已核对：112px/96px 对应 7rem/6rem（16px 基准）、6px 圆角、4px/4px/12px 内边距、12px/6px/6px 名称条内边距、14px/17.5px 名称、14px 数量、12px/15px caption、2px 数量下移，均与参考一致；项目使用 rem 属项目规范（外层定位差异见第 4、5 条）。
- 未覆盖：未启动开发服务器，未做浏览器截图/像素对比；未在原生自定义元素入口实测 `#image` 插槽晚到行为；未使用官方素材复现参考纹理（本库 NOTICE 禁止携带）；未运行测试套件。


</details>

<a id="audit-game-itemhovercard"></a>

### game / ItemHoverCard

- 总体：**中等**
- 差距：2 严重 / 5 中等 / 6 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/game/ItemHoverCard.md`

<details>
<summary>展开 ItemHoverCard 的完整审计</summary>

#### ItemHoverCard

##### 结论
- 参考对应：`packages/ui/src/game/item-hover-card/ItemHoverCard.tsx`、`events.ts`、`item-hover-card.css`；实际参考故事 `apps/docs/stories/game/ItemHoverCard.stories.tsx`；浏览器检查 `apps/docs/browser-checks/game.check.ts:378-410`、`gamepage.check.ts:180-205`。清单把 story / checks 标成 `null`，但参考仓库里存在，已按实际文件审计。
- 总体差距：中等。
- 一句话：触发盒、默认参数、面板尺寸和卡片排版基本对齐；主要差距在悬停计时、关闭时的焦点归还、面板内 ARIA 同步和键盘事件优先级，视觉层则只剩官方素材替代与少量定位/焦点环需浏览器确认。
- ItemHoverCard 本体只渲染一个触发 span，绝大多数行为落在共享的 `ItemHoverCardLayer.vue`，所以下列行为差距也会影响 `ItemHoverCardLayer` 条目。

###### 参考能力基线
- 触发：`display:inline-block; max-width:100%; vertical-align:top` 的 span；React 版另有 `triggerProps` 透传。
- 打开：鼠标停留 180ms；聚焦立即（0ms）；移出 160ms 关闭；触摸不触发；默认只在 `(min-width:768px) and (hover:hover) and (pointer:fine)` 下启用。
- 面板：`side="right" align="start"`，间距 8；默认宽 320；固定定位；碰撞边界为视口、padding 8；`side:flip` + `align:shift`；容器为最近的 dialog，否则 body。
- 尺寸：面板最大宽 `100vw - 16px`，最大高 `100dvh - 16px`，自身滚动，`overscroll-behavior:contain`、细滚动条、透明底；z-index 300。
- 键盘：聚焦即开；↓ 进入面板第一个可聚焦项；Esc 关闭并把焦点还给真正触发面板的子元素；面板没有可聚焦项时 Tab 先关闭，避免焦点掉到 body；Tab 顺序由 Base UI 的接力占位维护。
- ARIA：面板 `role="dialog"` + `aria-label`；触发元素（有聚焦子元素时是那个子元素，否则是宿主 span）获得 `aria-controls / aria-expanded / aria-haspopup="dialog"`，关闭时恢复原值。
- 关闭条件：指针离开宿主和面板、焦点离开、页面滚动、窗口 resize、宿主滚出视口、宿主被移除/禁用/inert、宿主 id 解析失败或变化。
- 动效：面板无进出场动画；卡片内详情链接 hover 与获取行背景 150ms；reduced-motion 下关闭。

###### 已对齐（核对过，不作为差距）
- 触发 span 四条 CSS 与参考一致：`item-hover-card.css:1-5` ↔ `ItemHoverCard.vue:99-105`。
- 默认值完全一致：`disabled=false / disableOnMobile=true / openDelay=180 / closeDelay=160 / gap=8 / width=320`：`ItemHoverCard.tsx:47-61` ↔ `ItemHoverCardLayer.vue:74-81`。
- 精细指针门槛字符串一致，窄屏关闭逻辑一致：`ItemHoverCard.tsx:104-106` ↔ `ItemHoverCardLayer.vue:489-491`。
- 面板盒子基本逐条一致：最大宽 `100vw-1rem`、最大高 `100dvh-1rem`、`overflow-y:auto`、`overscroll-behavior:contain`、`scrollbar-width:thin`、透明底、`text-align:left`、z-index 300：`item-hover-card.css:7-28` ↔ `ItemHoverCardLayer.vue:111-114, 620-645`。
- 卡片内部尺寸/字号/稀有度色/图标位置基本是参考像素值的 rem 等价：例如标题 48px、正文 256px、主图 176px、获取行 36px、标题 20px、获取标题 18px、行 16px：`item-tooltip-card.css:58-299` ↔ `ItemTooltipCard.vue:308-580`。详情链接方框箭头与双箭头路径也一致：`icons.tsx:20-34`、`item-tooltip-card.css:375-394` ↔ `ItemTooltipCard.vue:225-237, 369-388`。
- 面板本身没有进出场动画，参考和当前都没有关键帧或过渡；卡片内 150ms 链接过渡与 reduced-motion 处理一致：`item-tooltip-card.css:97,253,312-316` ↔ `ItemTooltipCard.vue:357,533,594-598`。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 焦点进入面板后，ARIA 从真正触发的子元素被移到不可聚焦的 wrapper span | `ItemHoverCard.tsx:210-235` 只给 `anchor.host` 绑 `focusin` 同步；面板 Portal 在宿主外，面板内聚焦不会重定向；有聚焦子元素时优先写子元素 | `ItemHoverCardLayer.vue:195-209` 的 `syncAria` 在 activeElement 不在宿主内时改选宿主；`:374-378` 面板 focusin 主动调用 `syncAria` | 键盘聚焦某个子元素后再按 ↓ 进入面板，原按钮上的 `aria-expanded / aria-controls` 会被移除并挂到 span；读屏不再把“已展开”关联到正在操作的按钮 | 严重 |
| 2 | 关闭后的焦点归还策略不完整：错子元素、禁用元素、无回退链 | `events.ts:127-135` 记录实际聚焦的 `focusedTrigger`；`:143-170` 优先还给可用的 focusedTrigger，再找 active 中第一个可用项 / active 自身 / 最近 dialog；`ItemHoverCard.test.tsx:95-105,317-332` | `ItemHoverCardLayer.vue:279,288-297` 用 `ariaTarget ?? host`，取 `target` 或第一个 `a/button/[tabindex]`，不检查 disabled/inert/hidden；没有 dialog 回退 | 多子元素触发时 Esc 回到第一个子元素而不是进入面板前的那个；聚焦按钮在面板打开期间被禁用时 `.focus()` 无效，焦点掉到 body；弹窗内的回退也缺失 | 严重 |
| 3 | 指针在宿主子元素之间移动会重置打开计时 | `events.ts:62-70`：同一宿主、待开、延迟 >0 时直接 return，不重新计时 | `ItemHoverCardLayer.vue:239-255` 只在“同一宿主且已打开”时提前返回；其余路径 `:251` clearTimers、`:258` 重新 setTimeout | 在 ItemCard 的图标、标题、角标之间移动会不断重新等 180ms，卡片可能迟迟不出现；参考从首次进入宿主就开始计时 | 中等 |
| 4 | 160ms 关闭延迟内重新进入宿主不会取消关闭 | `events.ts:53-61` `open()` 先 clearTimeout(closeTimer)；`:94-101` 计算 leave；`:114-120` pointerover 调 open | `ItemHoverCardLayer.vue:223-231` 关闭计时器只复查焦点；`:244-249` 同宿主已打开分支直接 return，未 `cancelClose`；`:349-357` 宿主 pointerover 只调 `scheduleOpen` | 鼠标快速移出再移回触发元素，卡片仍在 160ms 后关闭，随后再移动才重开，形成误关闭 | 中等 |
| 5 | 文档捕获阶段的 ↓/Esc 抢在宿主内控件之前处理，不检查 `defaultPrevented` | `ItemHoverCard.tsx:236-237` 首先 `if (event.defaultPrevented) return`；`:256` keydown 监听在 `anchor.host` 冒泡阶段 | `ItemHoverCardLayer.vue:301-326` 没有 `defaultPrevented` 检查；`:450` 以 capture 绑在 document | 触发元素内含输入框、组合框或菜单时，按 ↓ / Esc 会被悬浮卡截走，内部控件无法先处理 | 中等 |
| 6 | 数据解析变空或宿主失效时关闭面板不归还焦点（共享层/异常数据场景） | `ItemHoverCard.tsx:180-189` 宿主 id 变化/失效时 `dismiss(true)`；`events.ts:143-170` | `ItemHoverCardLayer.vue:421-435` 解析为空时 `close()`；`:546-555` 同样 `close()`；`close` 默认 `restoreFocus=false`（`:277`） | 焦点在面板链接上时物品数据被清空，面板卸载后焦点掉到 `<body>`；参考会回到触发元素 | 中等 |
| 7 | `rootRef` 语义与参考不同，空/晚挂载根的范围不受限（仅直接使用 Layer；ItemHoverCard 已省略 rootRef） | `ItemHoverCard.tsx:85-90,121-126` 用 `rootRef.current`，为 null 时不接受任何宿主；`ItemHoverCard.test.tsx:236-262,285-315` 覆盖晚挂载和同 ref 换根 | `ItemHoverCardLayer.vue:95` 取 `rootRef ?? root` 元素；`:150-153` 根为空时 `inScope` 返回 true（全文档）；`:22-23` 类型是元素不是 ref 对象；`:510-517` 始终监听 document | 根节点尚未挂载时，页面上任何 `data-item-tooltip-id` 都可能触发本层；按参考传 Vue ref 对象会因 `.contains` 不存在而失败；同 ref 换根依赖父级重渲染 | 中等 |
| 8 | 打开延迟期间页面滚动不会取消待开任务 | `events.ts:76` 一进入宿主就 `watch()`；`:140-142` 非面板滚动立即 `close()`；`:211` 监听 window scroll | `ItemHoverCardLayer.vue:397-399` 只在 `open.value` 时关闭；`:448` 滚动监听在面板打开后才注册 | 悬停后 180ms 内滚动页面，卡片仍会弹出；参考会取消 | 轻微 |
| 9 | 面板 Tab 顺序与可聚焦元素恢复策略不同 | `ItemHoverCard.tsx:236-254` 无焦点项时先 `flushSync(close)`，Base UI 用接力占位把面板排进 Tab 顺序；`ItemHoverCard.test.tsx:53-76`；`gamepage.check.ts:192-204` | `ItemHoverCardLayer.vue:324-325` 只在无焦点项时 `close()`；`:339-345` 只把 `a[href],button` 的 `tabindex=-1` 改回 0；reka 会把所有 tabbable 置 -1（`reka-ui/dist/HoverCard/HoverCardContentImpl.js:152-157`）；面板 Portal 到 body 末尾（`:591-604`） | 有链接时 Tab 的落点与参考的接力顺序不同；自定义 `[tabindex="0"]` 元素不会被恢复，可能无法 Tab 到达；实际落点需浏览器确认 | 轻微 |
| 10 | `style` 作用层与覆盖顺序不同 | `ItemHoverCard.tsx:304-306` positioner style 为 `{ width, ...style }`（style 可覆盖 width）；`:314` className 挂 Popup | `ItemHoverCardLayer.vue:111-114` 为 `[props.style, { width }]`（width 最后，覆盖 style.width）；`:600-603` className/style 都挂 HoverCardContent，而面板样式在内部 `.ef-item-hover-panel`（`:629-640`） | `:style="{width:'400px'}"` 被默认 320 覆盖；自定义 max-height/overflow/定位样式打在错误的层，难以按参考方式覆盖面板 | 轻微 |
| 11 | 没有 `triggerProps`；触发 span 无法单独设内联样式 | `ItemHoverCard.tsx:324-355` 把 `triggerProps` 展开到 span，className 与 `ef-item-hover-trigger` 合并 | `ItemHoverCard.vue:37-58,72-96` 无 `triggerProps`；`class/id/aria` 等靠 Vue fallthrough 落到 span，但声明过的 `style` prop 被转给卡片 | 从 React API 迁移或想只给触发元素设内联样式时没有入口；其他原生属性基本可用 | 轻微 |
| 12 | 挂载时不发初始 `openChange(false, null)` | `ItemHoverCard.tsx:163-165` 的 effect 在挂载时也会执行一次 | `ItemHoverCardLayer.vue:557-570` watcher 非 immediate，首次只在状态变化时 emit | 依赖回调初始化“已关闭”状态的消费者收不到首次事件 | 轻微 |
| 13 | 面板内“获取途径”无图标时的回退图标不同（委派 ItemTooltipCard） | `item-tooltip-card/icons.tsx:1-18` 带圆环/钥匙的 package-open 图标 | `ItemTooltipCard.vue:198-210` 简单箱子线框 | 默认故事第三条“冒险探索获取”等无图标行显示不同图形；该差距归属 ItemTooltipCard 审计 | 轻微 |

###### 有意例外（不算代码缺陷）
- 参考默认使用官方纹理 `header.webp / detail.png / link.webp`（`item-tooltip-card.css:84-139`）；当前按项目约束改成 CSS 斜线/光斑/渐隐/细网和方框箭头（`ItemTooltipCard.vue:334-388`）。两者不是像素级一致，但复制官方素材被项目 `AGENTS.md` / `NOTICE.md` 禁止，只能作为授权素材的验收差异保留。
- 参考尺寸写 px；当前按项目规范写 rem，按 16px 根字号等价。页面根字号不是 16px 时，当前卡片和面板会整体缩放，参考保持像素尺寸；这是项目规范差异，不作为本次缺陷。

##### 需浏览器确认
- Tab 落点：触发元素里有获取链接时，按 Tab 是否应进入面板、以及无链接时是否落到页面下一个控件；当前把 reka 置为 `-1` 的项恢复为 0，面板又在 body 末尾，和参考的接力占位不是同一种顺序。
- 窄屏：默认宽 320，参考把 `max-width:calc(100vw - 16px)` 放在 positioner 上；reka 的外层 wrapper 有 `min-width:max-content`（`PopperContent.js:272-289`），当前 `max-width` 在内容层（`ItemHoverCardLayer.vue:620-626`）。在 320/360px 视口下确认是否出现横向溢出。
- 边缘定位：参考是 `side:flip + align:shift`；reka 默认先 shift 再 flip，且 `sticky:"partial"`（`PopperContent.js:23-29,187-198`）。在视口右侧/底部确认面板是翻边还是贴边，是否和参考落点一致。
- 面板焦点环：参考在 Popup 上有 `:focus-visible` 2px 黄色 outline（`item-hover-card.css:25-28`）；当前同样规则写在内层 `role="dialog"` div 上，但该 div 不可聚焦，且外层内容有 `outline:none`（`ItemHoverCardLayer.vue:620-626,642-645`）。确认点击面板空白或键盘聚焦时是否还能看到焦点环。
- CSS 纹理与官方素材的视觉接受度：标题斜线光斑、正文渐隐细网、详情入口方框箭头是否被验收方接受；这属于上面的有意例外。
- 鼠标“移出再快速移回”以及“在卡片子元素间移动”的实际手感：静态逻辑已确认计时器会重置/不取消关闭，浏览器里可复核是否出现闪断或延迟。

##### 复核
- 已检查的变体/状态：单个触发按钮、ItemCard 触发、`disabled`、`disableOnMobile=false`、240px 窄面板、单个/多个子元素、面板有链接/无链接、鼠标悬停 180ms、聚焦打开、↓ 进链接、Esc 关闭、`openChange`、`root` 范围、dialog 内 Portal、`resolveItem` 为空、同一宿主换 id、`cardProps`、`className/style`、触摸门槛。
- 已对照的样式：触发盒、面板最大宽/高与滚动、z-index、默认宽高/延迟/间距、卡片标题/正文/图标/稀有度/获取行/详情链接/双箭头/回退图标的尺寸与颜色、150ms 过渡、reduced-motion、forced-colors。
- 未覆盖：真实浏览器截图和像素测量、真实读屏软件、触屏设备、嵌套 dialog 的运行时行为、`RouterLink` 等自定义 `linkAs`、Windows 高对比模式实机；拖拽不适用（本组件无拖拽交互）。
- 当前演示与测试缺口：`ItemHoverCard.demo.vue` 没有参考故事的稀有度网格、dialog 内预览、NoData 变体；`ItemHoverCard.test.ts` 只有 3 个用例，未测多子元素 Esc 归位、Tab 无焦点项、外部点击、面板打开时禁用触发、晚挂载 root；共享层测试也没有覆盖重新进入宿主取消关闭、滚动取消待开、ARIA 进入面板后的归属。参考侧对应有 14 个组件用例 + 8 个事件用例，回归保护明显更完整。
- 本次审计只读，未启动 dev server / Storybook，未修改项目文件。


</details>

<a id="audit-game-itemhovercardlayer"></a>

### game / ItemHoverCardLayer

- 总体：**中等**
- 差距：0 严重 / 6 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/game/ItemHoverCardLayer.md`

<details>
<summary>展开 ItemHoverCardLayer 的完整审计</summary>

#### ItemHoverCardLayer

##### 结论
- 参考对应：`packages/ui/src/game/item-hover-card/ItemHoverCard.tsx`（Layer + ItemHoverPanel）、`events.ts`、`item-hover-card.css`、`ItemHoverCard.test.tsx`、`events.test.ts`；manifest 的 story/check 为 null，但实际存在 `apps/docs/stories/game/ItemHoverCard.stories.tsx`、`apps/docs/browser-checks/game.check.ts:378-411`、`apps/docs/browser-checks/gamepage.check.ts:179-205`。
- 总体差距：中等。面板的定位、尺寸、滚动、配色和基础键盘语义已对齐；主要问题在 180ms 待开 / 160ms 待关的计时竞态、子元素禁用后的关闭与焦点回收、旧宿主 ARIA 清理，以及 `className`/宽度覆盖契约。
- 一句话：视觉外壳基本一致，但“移出后还会弹”“回到宿主反而收起”“禁用子元素不关”和 ARIA 残留会让悬浮卡在真实操作里显得不跟手。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 进入 180ms 内移出宿主，卡片仍会打开（闪卡） | `events.ts:94-101` 的 `leave()` 先 `cancel()`（同时清 open/close timer）再排 160ms 关闭；`events.ts:121-126` 的 pointerout 走 `leave()` | `ItemHoverCardLayer.vue:359-372` 的 pointerout 只调用 `scheduleClose()`；`:223-231` 的 `scheduleClose` 只清 `closeTimer`，`:258-274` 的 `openTimer` 继续，180ms 后仍会打开 | 鼠标快速掠过物品、180ms 内移到空白处时，会弹出约 80–160ms 的卡片再消失；参考完全不会弹 | 中等 |
| 2 | 从面板跨 8px 间隙回到宿主，待关不取消 | `events.ts:53-69` 的 `open()` 先 `win.clearTimeout(closeTimer)`，再判断同宿主已显示；`:114-120` 的 pointerover 每次都走 `open()` | `ItemHoverCardLayer.vue:239-249` 同宿主且已打开时直接 return，没有 `cancelClose()`；`:349-357` 只有指针在面板内才 cancel；`:223-231` 160ms 后照常 close，且 `:228` 的收尾检查只看 `document.activeElement`，不看指针 | 从详情卡移回触发元素（中间要经过 8px 间隙）时，指针已经回到物品上，卡片却仍会收起；参考保持打开 | 中等 |
| 3 | 在宿主内跨子元素会反复重置 180ms | `events.ts:70`：同宿主、已有 `openTimer` 且 `delay > 0` 时直接 return，保留原截止时间 | `ItemHoverCardLayer.vue:251` 每次 `scheduleOpen` 都先 `clearTimers()`，`:258` 重新起 180ms；pointerover 会因子元素冒泡反复触发 `:349-357` | 从图标移到标题再移到按钮，每跨一个子元素就重新计时，打开明显慢于参考；快速划过时可能始终不开 | 轻微 |
| 4 | 待开阶段的页面滚动 / 窗口 resize 不取消打开 | `events.ts:76` 在待开时就 `watch()`；`:196-213` 挂 scroll/resize；`:140-142` 页面滚动 `close()`；`:212` resize 直接 close | `ItemHoverCardLayer.vue:467-470` 只在 `open=true` 后 `startObservers()`；`:397-399` 的 `onScroll`、`:453-455` 的 resize 都在打开后才生效 | 悬停 180ms 内滚动页面/滚动容器或改窗口大小，参考取消待开，当前仍在移动后的锚点旁弹出 | 轻微 |
| 5 | 只检查宿主自身，不跟踪实际指针/焦点目标；子元素禁用或移除不关闭 | `events.ts:44-52` 的 `hostOf(node)` 会检查 `node.closest("[inert],[aria-disabled='true'],:disabled")`；`:180-190` mutation 用 `hostOf(activeTarget)`；`:143-170` `dismiss(true)` 会把焦点还给可用子元素 | `ItemHoverCardLayer.vue:156-160` 的 `hostAvailable(host)` 只看宿主自身/祖先；`:421-435` 观察器不保存 activeTarget；`:277-298` 关闭只按 `ariaTarget` 还焦点 | 悬停/焦点在某子按钮时把它 disabled、设 inert 或从 DOM 移除（宿主仍在），面板保持打开；参考立即关闭并把焦点交给下一个可用子元素，当前可能把焦点丢到 body | 中等 |
| 6 | 键盘监听在 document 捕获层，且不检查 `defaultPrevented` | `ItemHoverCard.tsx:236-255` 监听在 `anchor.host` 的冒泡阶段，`:237` 首行 `if (event.defaultPrevented) return;` | `ItemHoverCardLayer.vue:450` 用 `document.addEventListener("keydown", onHostKeydown, true)`；`:301-326` 没有 `defaultPrevented` 判断；`:307-311` Esc 立即 `preventDefault()` 并 `stopPropagation()` | ItemHoverCard 子内容里的组合框/菜单/输入框处理方向键或 Esc 时，事件先被本层截走：Esc 只关悬浮卡，子控件收不到；ArrowDown 被改成聚焦详情卡第一个链接 | 中等 |
| 7 | 切换宿主 / 新宿主解析为空时，旧宿主 ARIA 不清理 | `ItemHoverCard.tsx:210-263` ARIA 写在面板的 layout effect，卸载 cleanup `:258-262` 恢复；切宿主时 `open()` 的 `select(null)` `:77` 会卸载面板并触发恢复 | `ItemHoverCardLayer.vue:195-219` ARIA 写在 layer 上；`:251-256` 切到新宿主只把 `open=false`，不调用 `close()`/`restoreAria()`；若新宿主解析为空，之后没有 open 来搬 ARIA | A→B 的 180ms 空档里 A 仍带 `aria-expanded="true"` 和指向已卸载面板的 `aria-controls`；悬停到无数据宿主时，A 的错误状态可能长期保留 | 中等 |
| 8 | `className` 落点错误；`width` 与 `style.width` 优先级相反；缺 positioner 类名 | `ItemHoverCard.tsx:304-305` 的 Positioner `style={{ width, ...style }}`（style 覆盖 width）；`:314` 的 `className` 加在 Popup（`.ef-item-hover-panel`）上 | `ItemHoverCardLayer.vue:111-114` 用 `[style, { width }]`（width 覆盖 style）；`:600-602` 的 className/style 都落在 `HoverCardContent` 包装 `.ef-item-hover-content` 上；`:605-614` 面板没有 className；`:620-626` 没有 `.ef-item-hover-positioner` | 传 `className` 想改面板的 max-height/overflow/background 不生效（落在 wrapper）；同时传 `style.width` 与 `width` 时取错值；依赖 `.ef-item-hover-positioner` 的外部样式失效 | 中等 |
| 9 | 每个监听层都绑全局 document，并忽略 `root.ownerDocument` | `ItemHoverCard.tsx:83-89` 先取 `rootRef/root/document` 作为 delegateRoot；`events.ts:14` 用 `root.ownerDocument`，`:178-179` 在对应 document 上挂事件 | `ItemHoverCardLayer.vue:510-517` 所有层都挂 document 级 pointer/focus；`:436` 用全局 document 观察 mutation；`:448-449` 用全局 window；`:150-153` 事后用 `inScope` 过滤 | 页面上多个 ItemHoverCard 时，任何指针/焦点移动都会跑遍所有层；`root` 属于 iframe 等另一 document 时当前监听不到 | 轻微 |
| 10 | 演示与测试缺少时序、弹窗、禁用子元素、Tab 等覆盖 | story `ItemHoverCard.stories.tsx:46-110,150` 覆盖 Default / Rarities / InDialog / Disabled / NoData / NarrowKeyboard / Preview；`game.check.ts:378-411` 测 focus→↓→Esc，`gamepage.check.ts:179-205` 测无链接时 Tab 正常离开 | demo `ItemHoverCardLayer.demo.vue:41-76` 只有网格和无数据；test `ItemHoverCardLayer.test.ts:56-117` 只有 focus/↓/Esc、空解析、disabled | 弹窗内定位、180/160ms 时序、指针往返、滚动/resize、子元素禁用、ARIA 恢复、Tab 回退都没有回归覆盖，后续改动最容易坏在这些点上 | 轻微 |
| 11 | 获取途径回退图标不同（面板内容，跨组件） | `icons.tsx:1-18` 的 `ObtainFallbackIcon` 是打开箱体 + 右下放大镜（`circle 18.5,16.5 r2.5` 与手柄 `20.27 18.27 22 20`） | `ItemTooltipCard.vue:199-211` 是闭合箱体 + 顶部十字，没有放大镜 | 没有 `iconUrl` 的获取途径行，参考显示“搜索/探索”语义图标，当前显示普通箱子；同一详情卡内可见。该项属 ItemTooltipCard，但出现在本层渲染的面板里 | 轻微 |

##### 需浏览器确认
- 第一次打开时的 Tab 顺序：`restorePanelTabStops` 在 `nextTick`（`ItemHoverCardLayer.vue:268-271`、`:472-479`）里把 reka 设成 `tabindex=-1` 的链接改回 0，但 `HoverCardContent` 是 `defineAsyncComponent`（`reka-ui/src/HoverCard/HoverCardContent.vue:5-8`），首次挂载可能晚于这次恢复；随后 `HoverCardContentImpl.vue:64-70` 才设 -1。需实测“首次打开后 ↓ 到第一个链接，再按 Tab 是否能到第二个获取链接”，重复打开是否不同。
- 面板里没有可聚焦项时按 Tab：参考用 `flushSync(close)`（`ItemHoverCard.tsx:241-249`）确保在浏览器移动焦点前收掉面板；当前只调用异步 `close()`（`ItemHoverCardLayer.vue:324-325`）。需实测焦点是否落到页面下一个元素，而不是 body 或面板残影。
- 面板焦点环：`.ef-item-hover-panel:focus-visible`（`item-hover-card.css:25-28` / `ItemHoverCardLayer.vue:642-645`）在内层面板无 `tabindex` 时是否还有机会出现；参考 Base UI Popup 是否会给面板可聚焦容器。若要保留这条规则，需确认是否该给内层加 `tabindex="-1"`。
- 视口右/下边缘与弹窗内定位：静态配置一致（`side="right"`、`align="start"`、`sideOffset=8`、`collisionPadding=8`、`collisionBoundary=[]`，参考 `ItemHoverCard.tsx:295-305`，当前 `ItemHoverCardLayer.vue:594-599`），但翻转/位移后的实际落点、8px 间距和弹窗裁剪仍需截图确认。
- 计时竞态的复现：进入后约 100ms 移到空白处、面板→间隙→宿主、待开时滚动/缩放，确认第 1、2、4 条的真实闪卡/意外收起。
- 进出场动效：参考 `item-hover-card.css` 与当前 scoped CSS 都没有 keyframes/transition；需确认没有主题级 `[data-state]` 过渡作用到 reka/Base UI 的浮层，实际是“瞬间出现/消失”。
- 面板滚动与外观：`max-height: calc(100dvh - 16px)`、`scrollbar-width: thin`、`overscroll-behavior: contain`、透明底（`item-hover-card.css:12-23` / `ItemHoverCardLayer.vue:629-640`）在 Chromium/Edge、窄屏 240px 和弹窗内是否一致；详情卡本身固定浅灰，暗色/反色页面下不会翻转。
- 面板内容：官方标题/正文纹理和 `link.webp` 按本库 NOTICE 用 CSS/SVG 替代，属有意替换，不计为本层差距；回退图标（第 11 条）和 320/240px 下的文字断行、图标右上叠放需截图确认。

##### 复核
- 已检查的变体/状态：鼠标悬停开/关、聚焦立即开、`openDelay`/`closeDelay` 默认 180/160、`disabled`、`disableOnMobile` 媒体门槛、触摸忽略、`root`/`rootRef` 范围、`openChange` 发出值、320/240 宽度、`gap=8`、右侧起排、面板限高与滚动、弹窗 portal、点击外部、Esc、↓、Tab、焦点归还、ARIA 三属性写入与恢复。
- 已对齐（不是差距）：面板 `side=right`/`align=start`/`sideOffset=8`/`collisionPadding=8`/`collisionBoundary=[]`/fixed 定位、`z-index: var(--ef-z-overlay, 300)`、`max-width: calc(100vw - 1rem)`、`max-height: calc(100dvh - 1rem)`、`overflow-y:auto`、`overscroll-behavior:contain`、`scrollbar-width:thin`、透明底、左对齐、`role="dialog"` + `aria-label`、`aria-controls/expanded/haspopup="dialog"`、保存并恢复宿主原有 ARIA、面板挂到最近的 dialog、打开时焦点不抢走、无进出场动画。
- 面板内容尺寸/排版：`ItemTooltipCard.vue` 的 48px 标题带、20px 标题、256px 主图区、160px hero、176px 图标、14px 正文、18px/24px 获取标题、36px/16px/20px 获取行、2px 圆角与双层阴影，数值与参考 `item-tooltip-card.css` 一致（项目按 rem 换算）；未在本报告重复审计卡片自身。
- 未覆盖：未启动服务、未做浏览器截图/像素对比、未用真实指针验证计时、未用读屏验证 ARIA 残留、未测 iframe/Shadow DOM、未测原生自定义元素入口、未运行测试套件。审计期间未修改任何源码。


</details>

<a id="audit-game-itemicon"></a>

### game / ItemIcon

- 总体：**中等**
- 差距：1 严重 / 2 中等 / 4 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/game/ItemIcon.md`

<details>
<summary>展开 ItemIcon 的完整审计</summary>

#### ItemIcon

##### 结论
- 参考对应：`packages/ui/src/game/item-icon/ItemIcon.tsx`、`item-icon.css`、`helpers.ts`、`types.ts`、`index.ts`；story 在 `apps/docs/stories/game/ItemIcon.stories.tsx`（清单里 story 标为 `null`，但文件实际存在，已核对）；无 browser-check。使用方上下文：`item-card/ItemCard.tsx:108-124`、`item-tooltip-card/ItemTooltipCard.tsx:60-70,95-102`。
- 总体差距：中等
- 一句话：默认五层合成、两种变换、回退和 alt 策略基本逐条一致；主要缺口集中在 `#image` 适配器路径（scoped CSS 让图层样式失效、槽内拿不到 fallback）和原生自定义元素的尺寸传递，另有空白 URL 与类型 API 的小差异。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | `#image` 槽内容拿到的图层类名没有样式，叠图布局失效 | 参考样式是全局类：`item-icon.css:7-19` 的 `.ef-composite-item-icon__layer` / `__art` / `__overlay` 不带作用域；`ItemIcon.tsx:49-53` 把同一 `className` 交给 `renderImage` | 当前是 `<style scoped lang="scss">`（`ItemIcon.vue:345-371`），槽里传的 `class-name`（`ItemIcon.vue:219-226,241-250,270-279,297-306,322-330`）编成 `.ef-composite-item-icon__layer[data-v-85263df4]`（`dist/styles.css`）。Vue 默认不把子组件的 scoped 样式加到父级传入的 slot 内容上，且项目没有 `:slotted` 规则 | 适配器渲染的 `<img class="...">` 丢失 `position:absolute; inset:0; width/height:100%; object-fit:contain`，覆盖层也丢失 `mix-blend-mode:screen`。五层图片变成普通文档流堆叠，固定尺寸容器里会被根节点的 `overflow:hidden` 裁切，完全不是分层图标 | 严重 |
| 2 | `#image` 槽拿不到 `fallback`，主图在适配器里加载失败时组件无法回退 | `types.ts:15-22` 的 `ItemIconImageProps` 含 `fallback`；`ItemIcon.tsx:64-71` 只给 art 层传 `fallback`；测试 `ItemIcon.test.tsx:52-53` 明确断言适配器收到 `fallback` | `ItemIcon.vue:24-32` 的槽类型没有 `fallback`，反而多了 `role`；`ItemIcon.vue:241-250` 的 art 槽没有 `@error`，只有原生 `<img>` 分支有错误处理（`:260`）。开 `imageSlot` 后组件不再记录任何层的失败状态 | 使用懒加载/CDN 图片组件时，坏地址会一直显示破图或空白，`#fallback` 插槽不会出现；`ItemCard`/`ItemTooltipCard` 透传的 fallback 在这条路径上不可达 | 中等 |
| 3 | 主图为空时不调用 `#image`，适配器无法接管空态 | `ItemIcon.tsx:64-71` 无条件调用 art 层的 `renderLayer`，空 `src` 与 `fallback` 一起交给适配器 | `ItemIcon.vue:240` 用 `v-if="layerSrc.art && !hasFailed('art', ...)"`，空地址直接走 `v-else` 的 `#fallback`（`:263`），槽不会被调用 | 视觉上通常等价，但适配器无法渲染自己的空图占位、骨架或加载态；与参考的适配器契约不同 | 轻微 |
| 4 | 空白字符串没有被 trim，空白层仍会生成 `<img>` | `ItemIcon.tsx:14-15`：`if (!src.trim() \|\| failed)`，空白地址按缺失处理 | `ItemIcon.vue:217,240,268,295,322` 只做真值判断；`<img>` 仍会输出 `src="  "`（`:227,251,280,307,331`） | 空白主图会先出现破图再回退；空白装饰层会额外请求当前页面地址，产生瞬时破图/网络噪音；参考直接不渲染 | 轻微 |
| 5 | 原生自定义元素下 `class`/`style` 尺寸不落到根 `<span>` | story 直接在组件上给尺寸：`ItemIcon.stories.tsx:16` `style: { width: 128, height: 128 }`，`ItemCardsPreview.stories.tsx:170,182` 用 112；`ItemIcon.tsx:56` 把 `style` 放在根 span 上 | 当前根 span（`ItemIcon.vue:215`）没有尺寸；Vue 里 class/style 会 fallthrough 到根节点，但原生入口是 light DOM（`src/web.ts:14,54-55` `shadowRoot: false`），宿主 `<ef-item-icon>` 上的 class/style 不会进入内部 span。内部图层全部绝对定位（`ItemIcon.vue:354-361`），span 自身没有内容高度 | Vue 用法正常；原生用法 `<ef-item-icon style="width:128px;height:128px">` 内部仍是 0 高，图标不可见，必须额外写 `ef-item-icon > span` 或内部类名才能使用 | 中等 |
| 6 | `imageSlot` 必须显式开启，否则 `#image` 静默忽略 | `types.ts:26-33` 的 `renderImage` 是普通 prop；`ItemIcon.tsx:51` 只要传入就生效 | `ItemIcon.vue:144-147` 新增 `imageSlot`，默认 `false`；所有槽分支都用 `v-if="imageSlot"`（`:219,242,271,298,323`）。注释说明这是为了原生自定义元素插槽晚到 | 从参考迁移 `renderImage` 适配器时，若忘写 `image-slot`，自定义图片完全不渲染且无警告；原生场景的理由成立，但仍是容易踩的约定差异 | 轻微 |
| 7 | 公开类型/导出与参考不完全对齐 | `index.ts:1-16` 导出 `ItemIconProps`、`ItemIconImageProps`、`ItemIconImageRenderer`；`types.ts:15-33` 中槽参数 `className`/`loading` 可选且含 `fallback` | `src/game/index.ts:22-28` 用 `export type *` 从 SFC 导出，没有 `ItemIconImageRenderer`；`ItemIconProps` 只在包级 `src/types/props.ts:123`，不在 `/game` 入口；槽参数 `className`/`loading` 必填、增加 `role`、缺少 `fallback`（`ItemIcon.vue:24-32`） | TypeScript 迁移和类型标注需要改写；不影响运行时视觉 | 轻微 |

##### 需浏览器确认
- 用 `#image` 插槽渲染 5 层图，确认适配器图片是否如静态分析那样失去绝对定位、堆叠并被根节点裁切（截图对比参考）。
- 原生 `<ef-item-icon style="width:128px;height:128px">` 是否真的保持 0 高；需在真实页面确认 light DOM 下宿主尺寸不传递给内部 span。
- 仅含空白的 `iconUrl` / 装饰层 URL 是否触发当前页请求和瞬时破图；不同浏览器对 `src="  "` 的处理可能不同。
- `bigGem` + `overlay` 分支（只有覆盖层位移）在视觉上是否与参考一致；代码逻辑一致，但当前 demo 和参考 story 都没有这个组合，需截图确认。
- 默认五层合成在 112/128px 下的像素级对齐（占位图可复现，官方素材不可用）。

##### 复核
- 已检查的变体/状态：默认五层顺序与唯一 alt；`loading`/`decoding="async"`/`draggable="false"`；空主图、主图失败、装饰层失败、换地址恢复；同 URL 多层失败隔离；`formula`、`bigGem`（有/无 overlay）；瓶内内容 `80/180`；CSS 变量校准；helpers 常量与数据提取；`#image` 槽契约；根节点与图层 CSS；编译后的 scoped 选择器；原生入口的 light DOM 配置；ItemCard/ItemTooltipCard 的调用方式。
- 未覆盖：真实浏览器截图与像素差；原生 custom element 运行时；网络失败/空白 URL 的实际请求行为；与真实物品素材、悬停卡的联动效果。无 browser-check 文件可对照。


</details>

<a id="audit-game-itemtooltipcard"></a>

### game / ItemTooltipCard

- 总体：**中等**
- 差距：0 严重 / 3 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/game/ItemTooltipCard.md`

<details>
<summary>展开 ItemTooltipCard 的完整审计</summary>

#### ItemTooltipCard

##### 结论
- 参考对应：`packages/ui/src/game/item-tooltip-card/ItemTooltipCard.tsx`、`item-tooltip-card.css`、`types.ts`、`icons.tsx`、`ItemTooltipCard.test.tsx`；实际 story 为 `apps/docs/stories/game/ItemTooltipCard.stories.tsx`（manifest 未列），无专属 browser-check（`apps/docs/browser-checks/tooltip.check.ts` 是通用 Tooltip，不覆盖此卡）。
- 总体差距：中等
- 一句话：结构、排版尺寸、六档稀有度配色、文字/链接 ARIA 与 hover/focus 动效基本 1:1；主要差在三张官方装饰图被 CSS 自绘、来源回退图标形状不同，以及 `linkAs` 不能像参考 `renderLink` 那样适配路由和额外链接属性。纹理差距受本库 `NOTICE.md:7-8` 的素材边界约束，不是可静态补回的样式遗漏。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 标题带纹理与参考官方纹理不一致 | `item-tooltip-card.css:84-91` 用 `var(--ef-game-item-tooltip-header, url("./assets/header.webp")) center / 100% 100% no-repeat`，`opacity: .78`；`header.webp` 为 568×80（`docs/design/game/item-hover-cards.md:113`） | `ItemTooltipCard.vue:335-351` 用 `repeating-linear-gradient(112deg, rgb(255 255 255 / 7%) 0 1px, transparent 1px 5px)` 叠 `radial-gradient(70% 160% at 18% 0%, rgb(255 255 255 / 22%), transparent 62%)`；文件头 `:58-59` 明说官方纹理全部换成 CSS；没有 `--ef-game-item-tooltip-header` | 标题带从游戏里的浅色几何纹理变成自绘斜线 + 左上光斑，密度和提亮程度不同；320px 与 240px 宽、六档稀有度下都可见 | 中等 |
| 2 | 正文底图不是参考的九宫格 `detail.png` | `item-tooltip-card.css:126-139`：`inset: 60px 0 0`，`border-width: 126px 5px 0`，`border-image-source: var(--ef-game-item-tooltip-detail, url("./assets/detail.png"))`，`slice 222 8 14 8 fill`，`repeat stretch`，`filter: brightness(1.1)`；`detail.png` 为 64×252（`docs/design/game/item-hover-cards.md:115`） | `ItemTooltipCard.vue:401-416` 用 `linear-gradient(to bottom, transparent 0 2.5rem, #cdcdcb 7.875rem)` 叠 `repeating-linear-gradient(115deg, rgb(0 0 0 / 2.5%) 0 1px, transparent 1px .375rem)`；无 `border-image`、无 `brightness`、无 `--ef-game-item-tooltip-detail` | 正文下半部的浅灰九宫格底、5px 侧边和 126px 顶边层次被平渐变 + 细网替代；相对参考关图回退的 `linear-gradient(to bottom, transparent, #cdcdcb 126px)`，当前还多出前 40px 全透明停留，浅色区域起得更晚 | 中等 |
| 3 | 详情入口图标是自绘方框箭头，不是 `link.webp` | `item-tooltip-card.css:100-107`：32×32，`background: var(--ef-game-item-tooltip-link-icon, url("./assets/link.webp")) center / contain`；官方图标 84×84（`docs/design/game/item-hover-cards.md:114`）。参考只在 `[data-ef-game-images="off"]` 时退回 `:375-395` 的方框箭头；`:348-352` 在强制颜色下用 `ButtonText` + `mask` | `ItemTooltipCard.vue:370-388` 始终画 2px `currentColor` 边框 + 2px 圆角 + 10×10 旋转箭头；这与参考的关图回退一致，不是默认样式；无 `--ef-game-item-tooltip-link-icon`；强制颜色块 `:601-630` 没有 `detail-link-icon` 规则 | 右上角入口从官方链接徽记变成通用方框箭头；高对比模式下参考用 `ButtonText` 剪影，当前用边框和 `currentColor` | 轻微 |
| 4 | 缺少参考的纹理覆盖变量与 `data-ef-game-images` 开关契约 | `item-tooltip-card.css:87`、`:104`、`:131-134` 暴露 `--ef-game-item-tooltip-header/detail/link-icon`；`:359-404` 定义整类关闭官方图片的样式；`docs/design/game/item-hover-cards.md:90-117` 说明逐张替换和整类关闭 | `ItemTooltipCard.vue:258-269` 只声明内部颜色变量；`:335-351`、`:401-416`、`:370-388` 把纹理画法写死；全文件没有 `data-ef-game-images` 选择器，也没有上述三个图片变量（全仓 grep 无命中） | 参考允许逐张换图或整类关图；当前无法在不覆盖内部类名的情况下接入自己的纹理；在 `<html>` 上写 `data-ef-game-images="off"` 对此卡没有变化（因为它始终是 CSS 版） | 轻微 |
| 5 | 获取途径回退图标形状不同 | `icons.tsx:1-18` 是 Lucide 的 package-search：包含放大镜路径 `M12 22V12M20.27 18.27 22 20` 和圆 `cx=18.5 cy=16.5 r=2.5` | `ItemTooltipCard.vue:199-210` 是普通 package 箱子：`M21 8.5...`、`m3.3 7.2 8.7 5 8.7-5M12 22V12`，没有放大镜和圆 | 没有 `iconUrl` 的来源行显示普通箱子，参考显示带放大镜的箱子；20px 下差别小，但轮廓和“查找来源”的语义不同 | 轻微 |
| 6 | `linkAs` 不等价于参考 `renderLink`，直接传 RouterLink 不成立 | `types.ts:30-32` 定义链接渲染器，显式接收 `href`、`className`、`children`、`aria-label`；`ItemTooltipCard.tsx:37-48` 和 `:110-121` 用它渲染详情链接与来源链接；`index.ts:2-8` 还导出 `ItemTooltipLinkProps` / `ItemTooltipLinkRenderer` | `ItemTooltipCard.vue:35-36`、`:68-70` 只有 `linkAs`，类型是 `string` 或 `Component`；`:120-133`、`:184-188` 固定传 `href`/`class`/`aria-label` 和默认插槽；文件头 `:47` 示例 `link-as="RouterLink"`；没有导出链接渲染器类型 | RouterLink 需要 `to`，当前只给 `href`；SPA 中点击可能整页刷新或不跳目标，必须另写适配组件；也无法按单条来源加 `target`、`rel`、`onClick` 或分析埋点 | 中等 |
| 7 | `href=""` 的非链接来源行会渲染 `<div href="">` | `ItemTooltipCard.tsx:110-121`：只有 truthy `way.href` 才走 `renderLink`，否则是普通 `<div>`，不带 `href` | `ItemTooltipCard.vue:184-188` 的 `:is="way.href ? linkAs : 'div'"` 与 `:href="way.href"` 同时存在；`way.href === ""` 时渲染 `div` 但仍绑定空 `href` | 生成无效 HTML；`[href]` 选择器、DOM 断言或使用方样式可能把该行误当链接；对鼠标/键盘用户不可见（div 不可聚焦） | 轻微 |
| 8 | 演示/测试覆盖不足：空主图、`linkAs` 适配 | `apps/docs/stories/game/ItemTooltipCard.stories.tsx:123-126` 有 `MissingIcon`（`iconUrl: ""`）；`:139-146` 的 `CustomTextAndLink` 用 `renderLink` 加 `data-router="custom"`；`ItemTooltipCard.test.tsx:144-164` 验证空主图仍保留两条来源和两个回退图标 | `ItemTooltipCard.demo.vue:61-113` 没有空 `iconUrl` 用例；`:100-112` 只演示 `#text` 和 `#header-link-icon`，没有 `linkAs`；`ItemTooltipCard.test.ts:84-94` 只测来源缺图标时的回退，没有测主图为空或自定义链接 | 空主图时 `ItemIcon` 的空 span/回退行为没有本地用例；`linkAs` 的路由适配没有测试，第 6 条的偏差不易在回归中暴露；当前默认渲染本身与参考一致 | 轻微（仅覆盖） |

##### 需浏览器确认
- 标题纹理：当前斜线 + 光斑与 `header.webp`（568×80）的浅色几何纹理在 320px / 240px、六档稀有度下的实际观感；重点看标题带是否偏暗、斜线是否过密。
- 正文底图：当前渐变 + 细网与 `detail.png` 九宫格（64×252）的浅灰层次、底边圆角和文字对比度；240px 窄卡下尤其要看正文末段。
- 详情入口图标：32×32 方框箭头与 84×84 `link.webp` 的实际轮廓、hover 75% 透明度和白色 focus ring 在稀有度 1 灰底/5 黄底/6 橙底上的可见性。
- 强制颜色模式：当前没有参考 `:348-352` 的 `ButtonText` + `mask` 规则，需在 Windows 高对比度下看方框箭头是否仍清晰、是否与背景同色。
- 240px 窄容器：`min(11rem, 55cqw)` 的图标与 `max(3rem, calc(100cqw - min(11rem, 55cqw) - 1.75rem))` 的分类宽度是否真的不重叠；长分类名/长物品名换行后是否压到图标。
- 长标题、长来源名、多行来源列表：标题两行时右侧详情入口的垂直对齐；来源行 `min-height:36px` 加 `overflow-wrap:anywhere` 的实际换行与行高。
- `linkAs` 接真实 Vue Router：静态确认当前只传 `href` 不传 `to`；需用一个最小 RouterLink 适配页验证点击是否整页刷新或不跳目标。
- 空 `href` 来源行：需在浏览器确认 `div` 上是否真的出现 `href=""`，以及使用方基于 `[href]` 的样式/脚本是否误判。
- 字体：本机若无 HarmonyOS Sans，当前会落到 `--ef-font-sans`（Noto/Source Han/PingFang/雅黑），参考落到通用 `sans-serif`；需看中文字形和换行差异。该差异属项目字体 token 集成，未单列为缺口。

##### 复核
- 已检查的变体/状态：完整详情；稀有度 1–6；有/无用途与描述；有/无获取途径；只有 `noObtainWayHint`；链接来源与非链接来源；重复来源 id；主图有/无、底板/角标抑制；`iconOverlayUrl` / `iconContentUrl` / `iconTrans` 透传；240px 窄容器；`#text` 富文本、`#header-link-icon`、`#obtain-fallback`、`#image` 插槽；`obtainLabel` 自定义；`fontFamily`；`linkAs`；`href=""`；`prefers-reduced-motion`；`forced-colors`。
- 无差距项：根容器 2px 圆角、`#cdcdcb` / `#2e3234` / `#555651` 配色、阴影、`color-scheme: light`；标题 48px 最小高、8px/20px 内边距、12px 间距、20px/1.25 标题；主图 176×176、`top:-36px`、`right:8px`、投影；正文 256px 最小高、hero 160px、分类 16px/#aeb1aa/58%、80×40 记号、96×6 条码、4×48 三色条；正文 14px/1.375/6px gap/8px 20px 12px；获取标题 18px/24px/2px 顶边；来源行 36px 最小高/8px gap/8px 20px 内边距/1px 顶边/16px 20px 行高；来源图标 20×20、chevrons 20×20/3px 描边；提示 14px；六档稀有度色 `#9b9b9b / #abce42 / #26bbfd / #9452fa / #ffbb03 / #ff7100`；150ms hover/focus 过渡与 `prefers-reduced-motion`；`forced-colors` 的基础 Canvas 化；`ItemIcon` 抑制背景板/角标、保留覆盖/瓶内内容；`loading="eager"`；主图 `alt=name`，装饰层 `aria-hidden`；`article > h2`、`section[aria-label] > h3`、`ul/li`、详情链接 `aria-label=name`、非链接来源为 `div`。项目把 px 换成 rem（16px 基准）属项目规范，未计为差距。
- 未覆盖：未启动开发服务器，未做浏览器截图/像素对比；未运行测试套件；没有使用官方素材复现参考纹理（`NOTICE.md:7-8` 禁止携带）；未在真实 Vue Router 中执行 `linkAs`；未验证 `iconUrl` 为纯空白字符串时 `ItemIcon` 的行为（属 ItemIcon 自身，不在本卡范围）；未验证动态增加/移除 `#image` 插槽时 `imageSlot` 布尔值是否响应；未验证 RTL（参考同样没有 RTL 支持）。


</details>

<a id="audit-game-roundedbutton"></a>

### game / RoundedButton

- 总体：**中等**
- 差距：0 严重 / 0 中等 / 6 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/game/RoundedButton.md`

<details>
<summary>展开 RoundedButton 的完整审计</summary>

#### RoundedButton

##### 结论
- 参考对应：`packages/ui/src/game/rounded-button/RoundedButton.tsx`、`rounded-button.css`；故事 `apps/docs/stories/game/RoundedButton.stories.tsx`；相关浏览器检查 `apps/docs/browser-checks/game.check.ts`。清单里 `story` 为 `null`、`checks` 为空，但参考仓库实际存在故事文件，且 `game.check.ts` 覆盖了圆角按钮文档页与样式层行为。
- 总体差距：中等
- 一句话：结构、配色、悬停四帧、加载/禁用和原生表单行为基本对齐；主要缺口是暗色焦点环、图标光学尺寸、样式层/工具类覆盖，以及少量事件传播和 ARIA 边界。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 暗色主题焦点环颜色 | `rounded-button.css:43-47` 使用 `outline: 2px solid var(--ef-focus, #373537)`，`outline-offset: 3px`；`styles/theme.css:147` 在 `[data-theme="dark"]` 下把 `--ef-focus` 设为 `#fffa00` | `RoundedButton.vue:206` 调用 `game-focus-ring(3px)`；`_game.scss:56,68-73` 固定 `--ef-game-focus: #191919`，不随主题变化 | 暗色页面背景约 `#141414`，当前 `#191919` 焦点环对比度约 1.06:1，键盘用户几乎看不到焦点；参考在暗色下是亮黄环 | 中 |
| 2 | 样式层与使用方工具类覆盖 | `game/styles.css:12-16` 把全部 game CSS 导入 `layer(components)`；`game.check.ts:250-277` 断言基础重置不会清掉内边距、加 `.hidden` 后按钮必须隐藏（utilities 层胜出） | `RoundedButton.vue:182-338` 是 scoped、未分层的组件样式；`vite.config.ts:7-8` 直接把各组件样式抽成 `dist/styles.css`，全库没有 `@layer` | 使用方加 `.hidden`、宽度/圆角/间距工具类时，被 `.ef-rounded-button[data-v-...]` 的更高优先级压住；参考保证工具类可覆盖 | 中 |
| 3 | 图标在圆形底片里的光学尺寸 | `rounded-button.css:70-72` 只给 `svg` 设 `font-size: 1.3em`；`:79-81` default 变体设 `font-size: 1em`。故事里 `NextIcon` 用 `width="1em"`（`RoundedButton.stories.tsx:9-21`），`Check` 用 `size={16}`（`RoundedControls.stories.tsx:32`） | `RoundedButton.vue:254-257` 强制所有 `svg` 为 `width/height: 1em`；`:264-267` default 变体再缩到 `0.9em` | default 变体固定 16px 图标被缩成 14.4px（参考 16px）；1em 图标在主按钮里为 16px，参考按 1.3em 计算约 20.8px。圆片 20.8px 不变，当前图标留白更大、视觉更小，尤其 default 变体 | 中 |
| 4 | 加载/禁用时点击事件的传播 | `RoundedButton.tsx:125-131` 在 busy 时只 `event.preventDefault()`，事件继续冒泡，父级委托监听仍能收到 click | `RoundedButton.vue:127-134` 在 busy 时 `preventDefault()` 后再 `stopImmediatePropagation()` | 加载/禁用按钮被点击时，父级行、卡片或全局委托 click 处理器收不到事件；参考会收到。对“点击外部关闭”等组合交互有行为差异 | 轻微 |
| 5 | `aria-busy` / `aria-disabled` 与调用方透传值冲突 | `RoundedButton.tsx:115-116` 显式写成 `loading || props["aria-busy"] || undefined` / `loading || props["aria-disabled"] || undefined`，loading 优先 | `RoundedButton.vue:151-152` 只绑定 `loading || undefined`；`aria-*` 没声明为 prop，会走 Vue fallthrough。Vue 3 在根 vnode 之后合并 attrs（`@vue/runtime-core` 的 `cloneVNode`/`mergeProps`），后合并的调用方值会覆盖模板里的显式值 | 调用方同时传 `aria-busy="false"` 或 `aria-disabled="false"` 时，loading 中辅助技术会收到 false，与实际“忙碌、点击被拦截”不一致；不传冲突值则表现一致 | 轻微 |
| 6 | pointerenter 的 `defaultPrevented` 与处理顺序 | `RoundedButton.tsx:76-87` 在启动闪动前检查 `event.defaultPrevented`；`:132-139` 先调用调用方的 `onPointerEnter/onPointerLeave`，再执行闪动 | `RoundedButton.vue:93-99` 的 `canFlash` 没有检查 `defaultPrevented`；模板上的 `@pointerenter/@pointerleave`（`:157-158`）先于 fallthrough 的调用方监听执行 | 调用方想用 `pointerenter` 的 `preventDefault()` 抑制高亮闪动时，参考有效、当前无效；普通使用无差异 | 轻微 |
| 7 | 运行中切换“减少动态效果” | `RoundedButton.tsx:60-69` 订阅 `useReducedMotion`，disabled/loading/reducedMotion/variant 变化时取消正在播放的动画 | `RoundedButton.vue:97` 只在 pointer 事件发生时读取 `prefers-reduced-motion`；`:137-140` 的 watch 只含 disabled/loading/variant，未包含 reduced motion | 200ms 闪动播放期间把系统切到“减少动态效果”，当前不会立即取消；影响短且小 | 轻微 |
| 8 | 根节点与文字的 flex 收缩 | `rounded-button.css:2-20` 根按钮没有 `flex-shrink`；`:49-52` 文字只有 `flex: 1` 和居中，没有 `min-width` | `RoundedButton.vue:190` 根按钮 `flex-shrink: 0`；`:233` 文字 `min-width: 0` | 窄 flex 容器里当前按钮保持 7rem 不收缩，可能把整行撑破；参考按钮会按 flex 规则收缩，文字换行行为也不同 | 轻微 |
| 9 | 尺寸单位 px → rem | `rounded-button.css:7` `min-width: 112px`；`:14` `font-size: 16px` | `RoundedButton.vue:193` `min-width: 7rem`；`:200` `font-size: 1rem` | 根字号 16px 时数值完全一致；用户调大浏览器默认字号时当前按钮和文字一起放大，参考保持 112px/16px。符合本项目 rem 规范，属有意适配 | 无（有意） |
| 10 | 自定义类 API 与 CSS 钩子名称 | `RoundedButton.tsx:20-24,63-64,101-107,142-146` 提供 `classNames.button/text/icon`，且函数形式可按 `isPrimary` 返回不同类；CSS 钩子是 `.ef-rounded-button-text` / `.ef-rounded-button-icon`（`rounded-button.css:49,54`） | `RoundedButton.vue:160-178` 只有 `#icon` 插槽；类名改为 `.ef-rounded-button__text` / `.ef-rounded-button__icon`（`:169,162`）；没有 `classNames` prop | 从参考迁移的调用方无法按 primary/default 给文字或图标加不同类；外部覆盖样式时选择器也要改名。Vue 侧可用 class/slot 替代，但 API 不等价 | 轻微 |

##### 需浏览器确认
- 图标实际占圆片比例：分别用 `width="1em"` 的 SVG 和固定 `16px` 的 SVG，截取主按钮与 default 按钮，确认参考 20.8/16px 与当前 16/14.4px 的静态推断。当前 `:deep(svg)` 会覆盖图标自带 `width/height` 属性，需看真实图标是否被拉伸或变形。
- 暗色主题键盘焦点：Tab 到按钮后截图，确认参考亮黄环与当前墨色环在页面背景上的可见度差异。
- 悬停四帧闪动：录屏或分帧截取 enter/leave，确认 200ms、`ease-out`、四段色阶与静态 hover 的衔接；两版代码一致，但浏览器合成层可能带来观感差异。
- 窄容器布局：320px 宽、flex 行内放 2–3 个按钮，确认当前 `flex-shrink: 0` 是否溢出，以及参考收缩后的文字换行。
- 根字号改为 20px 时的尺寸和换行：确认当前 140px/20px 与参考 112px/16px 的差异。
- 工具类覆盖：给当前按钮加 `class="hidden"`、`w-full`、`rounded-none`，确认 scoped 非分层样式是否压过使用方 utilities。
- `loading` + `show-icon="false"`：确认视觉上只有文字、没有空图标位；两版代码一致，补一次截图即可。

##### 复核
- 已检查的变体/状态（静态读码）：primary/default；icon 左/右/隐藏；loading；disabled；loading+disabled；button/submit/reset；text 属性与默认插槽；原生属性透传；鼠标进入/离开闪动；触屏 pointer；减少动态效果；forced-colors；亮/暗主题焦点；表单提交与重置。
- 已对照：参考组件源码、CSS、故事、`game.check.ts` 的圆角按钮文档页与样式层检查、当前组件/demo/test、`_game.scss`、主题令牌与 Vue fallthrough 运行时实现。
- 未覆盖：真实浏览器截图与计算样式逐项比对；跨浏览器（Chromium/Firefox/WebKit）；原生 Web Component 封装下的插槽与样式；SSR；当前 demo 未展示的 `loading + showIcon=false` 组合；当前测试未覆盖键盘提交、焦点保持、`aria-*` 冲突和悬停动画的自动化断言。


</details>

<a id="audit-game-roundediconbutton"></a>

### game / RoundedIconButton

- 总体：**中等**
- 差距：2 严重 / 1 中等 / 7 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/game/RoundedIconButton.md`

<details>
<summary>展开 RoundedIconButton 的完整审计</summary>

#### RoundedIconButton

##### 结论
- 参考对应：`packages/ui/src/game/rounded-button/RoundedIconButton.tsx` + `rounded-button.css`；故事 `apps/docs/stories/game/RoundedControls.stories.tsx`、`RoundedButton.stories.tsx`；规范 `docs/design/game/rounded-controls.md`。清单里的 story/checks 为 null/空，参考仓库也没有针对这个按钮的 browser-check；`game.check.ts` 只覆盖 RoundedButton / RoundedSelect / Toggle / Switch。
- 总体差距：中等（核心外观、尺寸、悬停/按下、禁用、减少动效、强制色大多对齐；2 项可访问性问题严重，纹理是合规替代导致视觉不同）。
- 一句话：24px 圆形按钮的骨架和交互已经对上，但深色页焦点环几乎不可见，演示页用错 `ariaLabel` 让 5 个按钮失去可访问名，纹理与参考 PNG 不同且没有替换入口。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 演示页 5 个按钮的可访问名丢失；`aria-label` 没有类型约束 | `RoundedIconButton.tsx:4-7` 把 `"aria-label": string` 和 `children` 定为必填；`RoundedControls.stories.tsx:55/58/61`、`WithoutOfficialImages.stories.tsx:113/116` 全部用 `aria-label` | `RoundedIconButton.demo.vue:20/23/26/36/39` 写成 `ariaLabel`。Vue 3 对未声明的 camelCase attr 不做连字符转换；用 Vue 3.5 SSR 实测输出 `<button ... arialabel="上一页">`，不是 `aria-label`。`RoundedIconButton.test.ts:11` 用的才是正确写法；`src/types/props.ts:145` 由 `$props` 导出的类型只含 `disabled`/`type`，不含 `aria-label` | 读屏把这 5 个按钮读成“按钮”，没有名称；演示页是最容易被照抄的用法，错误会扩散。参考在 TS 层直接编译失败，当前没有任何提示 | 严重 |
| 2 | 深色主题下焦点环固定在近黑色 | `rounded-button.css:43-47`：`outline: 2px solid var(--ef-focus, #373537)`；`styles/theme.css:73` 亮色 `--ef-focus: #191919`，`:147` 暗色 `--ef-focus: #fffa00` | `RoundedIconButton.vue:75` 用 `@include game-focus-ring(3px)`；`_game.scss:68-73` 固定 `var(--ef-game-focus)`；`_game.scss:56` 定义 `--ef-game-focus: #191919`，页面主题改不到它（同一 mixin 也被 `RoundedButton.vue:206` 使用） | 亮色下与参考一致；暗色页（`#141414` 底）上 #191919 的环对比度约 1.1:1，Tab 聚焦时几乎看不见。参考在暗色下是黄色环 | 严重 |
| 3 | 纹理从官方 75×75 PNG 换成 CSS 等高线，纹样不同 | `rounded-button.css:132-139`：`var(--ef-game-button-texture, url("./assets/pag-button-texture.png")) center / cover no-repeat`，`opacity: .4`；`rounded-controls.md:38` 明确是 75×75 PNG | `RoundedIconButton.vue:93-109`：两组 `repeating-radial-gradient(ellipse at 18% 22% / 78% 76%)`，周期 7px/9px，线条色 `rgb(60 60 60 / .16)` 和 `.1`，整层 `opacity: .4`；无 `background-size` / `background-position` | 合规替代（`NOTICE.md:7-9` 不允许官方图片），但蚀刻纹理的密度、走向、明暗都和参考不同；24px 下看起来更像等高线，不是原按钮的材质 | 中等 |
| 4 | 纹理没有公开的替换/关闭入口 | `rounded-button.css:133-137` 支持 `--ef-game-button-texture` 覆盖；`:240-247` 在 `[data-ef-game-images="off"]` 下隐藏纹理；`docs/design/game/README.md:109` 把这个变量列为公开 API | 全项目 grep 无 `--ef-game-button-texture`、无 `data-ef-game-images`；`RoundedIconButton.vue` 也没有纹理开关。想换图或关掉装饰只能改 scoped 内部类 `.ef-rounded-icon-button__texture` | 使用方拿到自己的授权纹理后无法按参考文档替换；也无法按参考的开关语义关掉这层装饰。与参考的公开样式 API 不兼容 | 轻微 |
| 5 | 尺寸和阴影随根字号缩放，不是固定 24px | `rounded-button.css:106-107,115`：`width/height: 24px`、`box-shadow: 0 0 10px` | `RoundedIconButton.vue:64-65,73`：`1.5rem` / `1.5rem`、`0 0 0.625rem` | 默认 16px 根字号完全一致；用户把浏览器默认字号调到 20px 时，按钮变 30px、阴影变 12.5px，参考保持 24px。属于项目 rem 规范的已知取舍，不是默认视觉差异 | 轻微 |
| 6 | 内容层压在边线之上，参考是边线压在内容之上 | `rounded-button.css:141-167`：border `z-index: 1`，content 只有 `position: relative`、无 z-index，DOM 顺序在 border 之后但层级低于 1，1.5px 外线和 1px 内线会盖住内容边缘 | `RoundedIconButton.vue:111-113` border `z-index: 1`；`:132-139` content `z-index: 2` | 16px 图标时两者都看不出差别；插槽换成接近 24px 的内容时，当前图标会盖住双边线，参考会让线压在图标边缘上 | 轻微 |
| 7 | 插槽不是必填，可以渲染空按钮 | `RoundedIconButton.tsx:4-7` `children: ReactNode` 必填，空按钮在 TS 层就过不了 | `RoundedIconButton.vue:20-30` 没有插槽必填声明；`:46-48` 无内容时仍渲染 `<span aria-hidden>` 空壳 | `<RoundedIconButton aria-label="x" />` 会得到一个只有底色和双边线的空圆，不会报错 | 轻微 |
| 8 | 行为测试没有覆盖装饰层点击、键盘和表单提交 | `RoundedButton.test.tsx:197-240`：点击 `.ef-rounded-icon-button-border` 仍触发按钮、Tab 后 Enter 触发、ref 指向原生按钮、`type="submit"` 能提交、disabled 点击无效 | `RoundedIconButton.test.ts:9-26`：只测 `aria-label` 透传、点击触发、disabled 不触发 | 当前行为靠原生 `<button>` 是对的，但装饰层 `pointer-events`、Enter/Space、`type=submit` 都没有回归保护；以后改模板容易静默破坏 | 轻微 |
| 9 | 演示覆盖少于参考故事 | `RoundedButton.stories.tsx:90-123` 有“24px 图标按钮与本地纹理”“鼠标与键盘操作”“原生提交与重置”；`RoundedControls.stories.tsx:54-64` 有默认和禁用三个一组 | `RoundedIconButton.demo.vue` 只有“基本”“禁用”两段；文件头注释写“键盘操作”但没有对应演示，也没有 `type="submit"` 和纹理关闭示例 | 演示页看不出键盘、提交和纹理开关行为；对齐检查缺一块可视证据 | 轻微 |
| 10 | 外部 CSS 改尺寸比参考困难 | `rounded-controls.md:34` 明确“CSS 可调整大小，焦点环保持可见”；参考根类没有 scoped 属性 | SFC scoped 把根类编译成 `.ef-rounded-icon-button[data-v-x]`（0,2,0）；使用方普通单类选择器（0,1,0）覆盖不了宽高，只能内联样式或 `:deep()` | 参考文档承诺的“CSS 可调整大小”在当前实现里不直观；普通类覆盖会失效 | 轻微 |

##### 需浏览器确认
- 纹理：在 24px、2x DPR、200% 缩放下对比参考 75×75 PNG，确认当前等高线的密度是否偏密、线条是否偏淡、圆形裁切边缘是否露底。
- 深色焦点：暗色主题下 Tab 到按钮，看 #191919 环叠在 10px 黑 30% 阴影和 `#141414` 页底上的实际可见性；亮色做对照。
- `appearance`：`_reset.scss:74-79` 给按钮设了 `appearance: button`，参考样式没有这一步；在 Safari / Chromium 上确认 24px 圆按钮是否出现原生高光、内阴影或尺寸偏差。
- 媒体查询边界：鼠标在 767px 与 768px 宽度下确认悬停黄色只在 ≥768px 且精确指针时出现；触屏模拟下确认不出现。
- 图标居中：16px ChevronLeft / ChevronRight / Plus 在 24px 圆内的光学居中，以及 1.5px 外线 + 1px 内线在 100% / 125% 缩放下的接缝。
- 强制色：`forced-colors: active` 下 1px `ButtonText` 边框与 2px outline 叠加后的形状；禁用态 `GrayText` 是否清楚。
- 插槽内容：放 24px 图标或短文字时，确认第 6 条的层叠差异是否真的可见。

##### 复核
- 已检查的变体/状态：默认、`hover`（≥768px + `hover:hover` + `pointer:fine`）、`active`、`:focus-visible`、`disabled`、`prefers-reduced-motion`、`forced-colors`、`type=button/submit/reset`、`aria-label` 透传、class/style 透传、16px 图标插槽、公开类型导出、demo、test。
- 切换语义：参考就是普通 `<button>`，没有 `aria-pressed`、没有选中片/开合状态；当前相同，未发现切换语义缺失。
- 排版与图标：没有文字排版；图标 16px、24 网格、2px 线宽、平头端点、尖角，`font: inherit`，flex 居中；与参考一致。
- 已对齐的项：24px 圆底 `#fafafa` / 字色 `#3c3c3c` / 阴影 `0 0 10px rgb(2 2 2 / 30%)`；外线 `1.5px #e6e6e6` + 内线 `1px #fff`；装饰层 `pointer-events: none`；禁用 `opacity: .5` + `not-allowed`；悬停 `#fffa00` / 按下 `#eeea00`；背景 `150ms ease`；减少动效关闭过渡；强制色隐藏纹理和双边线；`type` 默认 `button`；图标 `aria-hidden`；Chevron 路径、24 网格、2px 线宽与参考一致。
- 未覆盖：实际浏览器渲染（本次只读静态审计，未启动服务）、Safari/Firefox、触屏、RTL、SSR 水合、Web Components 包装层、纹理素材的授权替换流程。


</details>

<a id="audit-game-roundedselect"></a>

### game / RoundedSelect

- 总体：**中等**
- 差距：1 严重 / 6 中等 / 7 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/game/RoundedSelect.md`

<details>
<summary>展开 RoundedSelect 的完整审计</summary>

#### RoundedSelect

##### 结论

- 参考对应：`packages/ui/src/game/rounded-select/`（`RoundedSelect.tsx`、`rounded-select.css`、`RoundedSelect.test.tsx`）。清单里 story 为 `null`，实际参考 Storybook 是 `apps/docs/stories/game/RoundedSelect.stories.tsx`，浏览器检查在 `apps/docs/browser-checks/game.check.ts:329-353`。
- 总体差距：中等。
- 一句话：尺寸、灰阶、选项排版基本 1:1，但 hidden 当前值会丢标签/表单值，disabled+open 未守卫，镜像被卷进开合动画，滚动条与非模态 ARIA 仍是另一套实现。

##### 差距

| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | 当前值是 `hidden` 选项时，触发器丢标签，表单也丢值 | `RoundedSelect.tsx:99` Root 的 `items={options}` 保留全部项，`:180-182` 只过滤面板；`RoundedSelect.test.tsx:137-166` 明确断言触发器显示“保密地区”，且 `FormData` 里是 `hidden` | `RoundedSelect.vue:168-170` 的 `visibleOptions` 先删掉 hidden，`:290-347` 只渲染可见项；触发器用 `SelectValue`（`:227-230`），其标签只从已注册项取（reka `SelectValue.js:37-46`），hidden 项从未注册；`:270` 的 `currentLabel` 只供打开时的镜像使用 | 选中 hidden 值后，收起状态显示占位或空白，`name` 也不提交该值；打开时镜像又显示正确 label，前后不一致 | 严重 |
| 2 | `disabled` 与 `open` 同时为真时仍会展开；受控打开后无法关闭 | `RoundedSelect.tsx:90-91` `popupOpen = expanded && !disabled`，`:107` 只把这个值交给 Root；`:187` 还把根禁用传给每个 item；`RoundedSelect.test.tsx:190-207` 覆盖“打开后禁用会关闭” | `RoundedSelect.vue:158-163` 只在 `props.open === undefined` 时收起，且 watcher 不是 immediate；`:205-213` 仍把 `expanded` 原样作为 `open`；`:185-188` 在禁用时 `handleOpenChange` 直接 return；`:295` 选项只按 `option.disabled` 禁用 | `disabled` + `default-open`/受控 `open` 可以显示面板；Esc、点外部也无法把受控状态关掉；面板里的选项也没有全部按根禁用处理 | 中等 |
| 3 | 开合动画把镜像触发器一起压扁 | `RoundedSelect.tsx:150-161` 镜像和 Popup 是 Positioner 下的兄弟；`rounded-select.css:140-144` 只对 Popup 做 `scaleY(0)`；`:108-131` 的过渡也只作用于 Popup | `RoundedSelect.vue:261-287` 镜像放在 panel 内部；`:467-495` 对 panel 做 `scaleY(0 → 1)` | 每次开合 150ms 内，上半胶囊的文字和高度被纵向压缩、位置也会滑动；参考里镜像保持原尺寸，只有面板展开/收起 | 中等 |
| 4 | 滚动条是原生常显，不是参考的 12px 细轨 | `rounded-select.css:245-282`：宽 12px，默认 `opacity: 0`，hover/滚动/focus-within 时 300ms 淡入；轨道是 3px `rgb(0 0 0 / 20%)`，滑块 5px `#fcfefe`，`cursor: grab/grabbing`；`RoundedSelect.tsx:224-229` 用 ScrollArea 自绘 | `RoundedSelect.vue:548-555` 用 `game-scrollbar`；`_game.scss:95-115` 是 12px 原生滚动条，滑块可见宽度 4px（4px 透明边），没有淡入、轨道线、抓取光标 | 长列表滚动条常显，没有参考的细轨道和淡入；滑块更窄，动效也不同 | 中等 |
| 5 | 打开时点击触发器下半部不切换/关闭 | `rounded-select.css:83` Positioner `pointer-events: none`，`:92` 镜像 `none`，`:130` Popup `none`，只有 `:154` ScrollArea `auto`；点击会穿透到下方的真实触发器 | `RoundedSelect.vue:438-458` 的 panel 没有设置 `pointer-events`（默认 auto），`:518` 只把镜像设成 `none`；panel 的 22px 顶部 padding 正好盖住触发器下半部 | 点击可见胶囊的下半部会命中面板空白，没有反应；只有上半部能切换，交互热区不一致 | 中等 |
| 6 | 选项的可访问名丢掉 left/right 内容 | `RoundedSelect.tsx:202-216` left、ItemText、right 是同一层的兄弟；`RoundedSelect.test.tsx:249-253` 期望选项名是“当前 四号谷地 01” | `RoundedSelect.vue:298-330` 的 left/right 是 label 的兄弟；reka `SelectItem.js:166` 给选项设置 `aria-labelledby`，只指向 `SelectItemText`，名称只取 label（`:311-317`） | 读屏只读“四号谷地”，丢失“当前/待选”和“01”等状态、编号信息 | 中等 |
| 7 | 非模态语义没有对齐：外部内容被 aria-hidden，Tab 被拦截 | `RoundedSelect.tsx:106` 明确 `modal={false}`；Base UI 的非模态 Select 不把页面其他部分当作模态背景 | `RoundedSelect.vue:256-258` 只关了 body-lock 和 outside-pointer，仍走 reka：`SelectContentImpl.js:162` 无条件 `useHideOthers`，`:212` 对 Tab `preventDefault`，`:277` 用 FocusScope | 打开下拉时，读屏无法浏览页面其他区域；键盘 Tab 不能离开面板。参考的非模态行为相反 | 中等 |
| 8 | 浮层不继承局部的 `data-theme` / `data-choice` | `RoundedSelect.tsx:95` 用 `usePortalScope`，`:117` 把 `anchorRef` 给触发容器，`:141` 把 `portalRef` 给 Portal；`RoundedSelect.test.tsx:209-226` 断言亮/暗与 `data-choice` 被带进浮层 | `RoundedSelect.vue:249-351` 直接 `SelectPortal` 到 body；panel 只在 `:438-439` include `game-palette`，没有 `portalRef`、`data-theme` 或 `data-choice` | 在局部反色带、暗色区域或 `data-choice` 方案里，选项自定义 slot 内容按全局主题解析，符号变体也不生效 | 轻微 |
| 9 | 自定义 `#option-label` 时，镜像和触发器文案可能不一致 | `RoundedSelect.tsx:137` 与 `:150-161` 镜像复用同一份 `RoundedTriggerContent`，所以镜像始终等于触发器内容 | `RoundedSelect.vue:270` 镜像直接用 `currentLabel` 字符串；触发器用 `SelectValue`（`:227-230`），选项标签可由 `#option-label` 改写（`:311-317`） | 使用自定义选项标签时，打开后上半胶囊仍显示原始 `label`，与下方选项、触发器实际文字不一致 | 轻微 |
| 10 | 缺 `form` prop，无法关联外部表单 | `RoundedSelect.tsx:29` 声明 `form`，`:103` 传给 `BaseSelect.Root`；参考支持 `<RoundedSelect form="...">` 在 form 外提交 | `RoundedSelect.vue:17-30` 没有 `form`；`:205-213` 的 `SelectRoot` 也没有；reka 只有在 trigger 位于 `<form>` 内时才创建隐藏 select（`useFormControl.js:5-7`） | 传 `form` 只会落到触发按钮上，值不会进入那个表单 | 轻微 |
| 11 | 缺 per-part `classNames`、trigger ref，以及非字符串 placeholder | `RoundedSelect.tsx:40-46` 有 container/trigger/option/optionContainer/optionScrollArea；`:47` 有 trigger ref；`:122` 把 ref 转给 Trigger；`:27` placeholder 是 ReactNode | `RoundedSelect.vue:17-30` 没有 `classNames`、`ref`；`:114-117` 的 class/style 只到根容器；组件没有 `defineExpose`；`:21` placeholder 只允许 string | 不能分别给 trigger/option/popup 加类，也不能程序化聚焦触发器；富 placeholder 只能用默认文字 | 轻微 |
| 12 | 焦点环与错误环写死颜色，未跟随主题令牌 | `rounded-select.css:48` 用 `var(--ef-focus, #373537)`，`:54` 用 `var(--ef-danger, #bd3636)`；`styles/theme.css:73/77` 亮色是 `#191919` / `#de0909`，`:147/151` 暗色是 `#fffa00` / `#f74040` | `_game.scss:56-57` 固定 `--ef-game-focus: #191919`、`--ef-game-red: #bd3636`；`RoundedSelect.vue:407/413` 直接用这两个值 | 暗色主题焦点环不是参考的黄色；错误环在亮/暗主题都比参考更暗，状态提示色不一致 | 轻微 |
| 13 | 面板缺 `overflow: hidden` | `rounded-select.css:108-131` 的 Popup 有 `overflow: hidden`，由外框统一裁切 6px 圆角 | `RoundedSelect.vue:438-458` 的 panel 没有 `overflow`；`:544` 只给 viewport 单独写了底角圆角 | 原生滚动条、悬停底色在面板底角可能不按外框圆角裁切，出现直角边缘；需截图确认明显程度 | 轻微 |
| 14 | listbox 不在滚动视口上 | `RoundedSelect.tsx:174-178` 把 `BaseSelect.List role="listbox"` 直接 render 成 ScrollArea.Viewport；`RoundedSelect.test.tsx:225` 还断言 listbox 带 viewport 类 | `RoundedSelect.vue:250-261` 的 `SelectContent as-child` 让 panel 成为 reka 的 listbox；`:289` 的 SelectViewport 在 reka 里是 `role="presentation"` | 读屏看到的是“listbox 包着不可滚动区”，滚动容器和 listbox 不是同一元素；参考的 listbox 类选择器也无法直接复用 | 轻微 |

##### 需浏览器确认

- 开合 150ms 时镜像胶囊被压扁的实际观感（建议录屏，对比参考 `Open` story）。
- 点击可见胶囊下半部的命中结果；当前静态判断为 panel 拦截，需在 Chromium/Edge 点一次确认。
- 原生滚动条在 Chromium、Firefox 下的实际宽度、轨道和常显状态；参考是自绘 3px 轨道 + 5px 滑块。
- 面板底角是否出现滚动条/选项底色的直角溢出。
- 暗色主题下焦点环颜色、错误态 `#bd3636` 与参考 `#de0909/#f74040` 的视觉差异。
- 打开状态下 Tab 的去向，以及读屏是否能浏览浮层外的页面内容（NVDA/VoiceOver 至少各一轮）。

##### 复核

- 已检查的变体/状态：默认值、placeholder、禁用、错误态、`defaultOpen`/受控 `open`、上下翻转、长列表、窄容器、左右内容、`#option-label`、Field/表单提交、受控/非受控 value、hidden 当前值、打开中禁用、键盘打开/方向键/回车、Esc/点外部、portal 主题、forced-colors、prefers-reduced-motion。
- 当前测试只覆盖 3 项：打开渲染并过滤 hidden、点击可见选项、禁用项 `aria-disabled`；没有覆盖参考的 hidden 当前值/表单值、键盘焦点回归、Esc/点外部、禁用时关闭、portal 主题、left/right 可访问名。
- 当前 demo 覆盖基本、未选择、禁用、错误、左右内容、长列表、窄容器、Field；参考 story 额外有 `Open`（默认展开）和 `WithSlots` 的函数式左右内容，当前没有默认展开演示。
- 未覆盖：真实浏览器截图、读屏软件、触摸/笔输入、RTL、页面缩放、不同操作系统的原生滚动条差异，以及缺失的 `form`、`classNames`、trigger ref 在实际项目中的迁移验证。


</details>

<a id="audit-game-roundedswitch"></a>

### game / RoundedSwitch

- 总体：**中等**
- 差距：0 严重 / 3 中等 / 5 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/game/RoundedSwitch.md`

<details>
<summary>展开 RoundedSwitch 的完整审计</summary>

#### RoundedSwitch

##### 结论
- 参考对应：`reference-endfield/packages/ui/src/game/rounded-switch/RoundedSwitch.tsx`、`rounded-switch.css`、`RoundedSwitch.test.tsx`；manifest 标 `story: null`，但实仓存在 `apps/docs/stories/game/RoundedSwitch.stories.tsx`（Playground / Off / CustomText / LongText / Disabled / Controlled），已一并核对。没有 RoundedSwitch 专属 browser-check；`apps/docs/browser-checks/game.check.ts` 只做文档页通用检查，不覆盖本组件行为。
- 总体差距：中等
- 一句话：外观、尺寸、颜色、弹簧动画和基础单选键盘行为几乎逐值复刻；差距集中在“把它当表单控件用”的时候——Field 的标签/描述/错误/禁用/必填没有接上，禁用状态仍会提交值。

##### 已对齐（不计差距）
| 项 | 参考证据 | 当前证据 | 判定 |
|---|---|---|---|
| 图标 | `RoundedSwitch.tsx:84,93` 两槽只渲染 `onText` / `offText` 文本 | `RoundedSwitch.vue:123` 同样只渲染文本 | 两边都无图标，一致 |
| 排版 / 截断 | `rounded-switch.css:28-61`：`flex:1 1 0`、居中、`font:inherit`、`padding:4px 16px`、`min-width:0`、单行省略 | `RoundedSwitch.vue:170-207`：同布局、`padding:.25rem 1rem`、同省略三件套 | 默认根字号 16px 下逐值一致 |
| 尺寸 / 圆角 | `rounded-switch.css:1-27`：`width:100%`、`min-height:32px`、`border-radius:9999px`、片宽 `calc(50% + .5em)` | `RoundedSwitch.vue:138-168`：`width:100%`、`min-height:2rem`、同圆角、同片宽 | 默认 32px；当前用 rem，根字号变化时会跟随缩放（项目规范） |
| 颜色 | 轨道 `#5c5a5d`、片 `#edebec`、未选字 `#b3b1b4`、选中字 `#373537`、焦点 `#191919`（CSS:10,23,41,46,52） | 对应 `--ef-game-surface-track`、`--ef-game-surface`、`--ef-game-ink-faint`、`--ef-game-ink-soft`、`--ef-game-focus`；`_game.scss:18,22,28,31,56` | 逐色相同 |
| 切换 / 弹簧 | `RoundedSwitch.tsx:45-46` 位移目标；`spring-highlight.ts:3-4,7-16` 650ms、65 帧、刚度 300 / 阻尼 30 / 质量 1；CSS:26 `transition-property:none` | `RoundedSwitch.vue:60-63,157-168`；`useSpringHighlight.ts:17-55` 同公式、同帧数 | 静态公式与目标一致 |
| 焦点 / 强制色 | `rounded-switch.css:51-55,63-87`：2px 焦点环、offset 2、z-index 3；Highlight / HighlightText / GrayText | `RoundedSwitch.vue:196-238`：同参数、同 forced-colors 分支 | 一致 |
| 基础 ARIA / 键盘 | `RoundedSwitch.test.tsx:32-46`：方向键、Home/End、Space、Tab 只进入选中槽；`RoundedSwitch.tsx:49-69,77-94` radiogroup + radio + aria-checked + aria-required | `RoundedSwitch.vue:72-91,109-124`：同角色、roving tabindex、四方向键 + Home/End；Space 由原生 button 激活 | 基础语义与键位一致 |
| 受控 / 去重 | `useControllableState.ts:20-27` 值相同不通知；`RoundedSwitch.test.tsx:8-30,48-70` | `RoundedSwitch.vue:51-58,81-86` 先比较再 set | 点击当前项不重复通知，一致 |
| 减少动态 | `spring-highlight.ts:99-100,118-137` 直接落位并取消 WAAPI | `useSpringHighlight.ts:116,142-159` 同策略，额外监听偏好变化 | 一致 |

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|---|---|---|---|---|
| 1 | Field 的 label / help / error 没有接到开关 | `RoundedSwitch.tsx:37-39,51-55` 读取 `useFieldContext`，无 `aria-labelledby` 时回退到 `field.labelId`，并合并 `field.describedBy`、`field.invalid` | `RoundedSwitch.vue:95-100` 只设 `aria-label` / `aria-required`，没有读取 Field 上下文；项目已有 `useFieldControl`（`composables/useField.ts:48-60`），`Field.vue:65-74` 也提供了上下文，但本组件未使用 | `<Field label="自动同步"><RoundedSwitch /></Field>`（非 group）里 radiogroup 没有可访问名称；帮助文字和错误说明不会被读屏读出，错误态也不暴露 `aria-invalid`。手动传 `aria-describedby` 仍可透传，但 Field 不会自动接线 | 中等 |
| 2 | Field 的 disabled / required 没有继承 | `RoundedSwitch.tsx:38-39,60-61`：`disabledProp ?? field.disabled ?? false`，`requiredProp ?? field.required ?? false` | `RoundedSwitch.vue:37-44` 只给本地默认值 `false`，模板 `:disabled` / `:aria-required` 只读 props，没有 Field 回退 | 非 group 的 `<Field disabled>` 中开关仍可点击；`<Field required>` 不向读屏声明必填。group 模式虽有原生 `fieldset[disabled]` 兜住按钮，但根节点没有 `data-disabled`，与参考的上下文禁用不一致 | 中等 |
| 3 | 禁用且带 `name` 时仍然提交值 | `RoundedSwitch.test.tsx:72-94`（尤其 88-93）明确断言 disabled 后 `FormData` 为空；`docs/design/game/rounded-controls.md:70` 写明“禁用时不提交” | `RoundedSwitch.vue:126-131` 只要传了 `name` 就渲染 hidden input，且没有 `:disabled`；只有按钮在 116 行被禁用 | 禁用开关仍会把 `"true"` / `"false"` 提交给表单，服务端可能收到一个用户已无法更改的旧值。这是实际表单数据错误，不只是语义问题 | 中等 |
| 4 | 没有 `form` prop，无法关联外部表单 | `RoundedSwitch.tsx:18,59` 接收 `form` 并交给 Base UI RadioGroup | `RoundedSwitch.vue:3-17` 类型与模板均无 `form`；`126-131` 的 hidden input 没有 `form`；若把 `form` 传给组件，只会落到根 `div` 上，不能关联内部 input | 开关渲染在 `<form>` 外（弹窗、传送层、分栏布局）时无法加入指定表单 | 轻微 |
| 5 | `onText` / `offText` 只接受字符串，不能放图标或富文本 | `RoundedSwitch.tsx:15-16,84,93` 类型是 `ReactNode`，槽内可放图标、徽标或多段结构 | `RoundedSwitch.vue:6-9` 类型是 `string`，`66` 行组成 labels，`123` 行用文本插值 | 纯文字和长文字截断不受影响；想在字旁加图标、状态点或富文本时无法实现，只能改组件 | 轻微 |
| 6 | 组件 ref 不是 radiogroup DOM 节点 | `RoundedSwitch.test.tsx:48-55` 把 `ref` 指向 `role="radiogroup"` 的根 `div` | `RoundedSwitch.vue` 没有 `defineExpose` / ref 转发；Vue 模板 ref 拿到的是组件代理，需再取 `$el` | 迁移方用 ref 做 `focus()`、量尺寸或第三方浮层定位时会失效或需要改写 | 轻微 |
| 7 | 选项缺少 `data-rounded-option` 钩子 | `RoundedSwitch.tsx:81,90` 两个选项都带 `data-rounded-option=""`；`rounded-toggle/keyboard.ts:7` 也以它为选择器 | `RoundedSwitch.vue:109-124` 只有 `role="radio"`、class 和 `data-checked`，没有该标记 | 依赖参考 DOM 钩子的外部 CSS、测试或自动化选择器会失效；组件内部键盘逻辑不依赖它，所以功能不受影响 | 轻微 |
| 8 | 外部 `keydown` 拦截 Home/End 的时机晚于内部处理 | `RoundedSwitch.tsx:66-69` 先调用使用方的 `onKeyDown`，再执行 `roundedGroupBoundary`；`rounded-toggle/keyboard.ts:4` 看到 `defaultPrevented` 就退出 | `RoundedSwitch.vue:121` 每个按钮的 `@keydown` 先执行内部 `roundedGroupTarget`；使用方传给组件的 `onKeydown` 只能透传到根节点，冒泡时内部已处理并移动焦点 | 想在外层拦截 Home/End 做自定义快捷键时拦不住；普通键盘操作不受影响。方向键由 Base UI 内部处理，未列入本条 | 轻微 |

##### 需浏览器确认
- 弹簧手感：静态公式、650ms、65 帧、刚度/阻尼一致，但实际播放、快速连续点击时的中途接续需要录屏或肉眼确认。
- 长文字截断：参考故事容器 `max-w-50`（200px，`RoundedSwitch.stories.tsx:11`），当前 demo 用 `w-52`（13rem，208px，`RoundedSwitch.demo.vue:16,24,33,36`）。截图对比时需统一宽度，确认两槽省略号、焦点环不被裁切。
- `forced-colors: active` 下轨道、选中片、文字与焦点环的实际呈现（两边 CSS 静态相同，尚未跑浏览器）。
- Field 组合后的可访问名称和描述具体读法；静态已能确认当前缺少接线，但实际读屏顺序需 accessibility tree 验证。

##### 复核
- 已检查的变体/状态：默认 OFF、默认 ON、自定义文字、长文字（静态）、禁用、受控、`name` 提交、Field 组合、方向键/Home/End/Space/Tab、焦点环、强制色、减少动态、弹簧公式。
- 当前测试覆盖：`RoundedSwitch.test.ts:8-39` 只覆盖默认值、受控值、禁用点击；未覆盖键盘、Home/End、表单提交、Field、长文字。参考测试覆盖了这些项，差距已列在上表。
- 当前 demo：`RoundedSwitch.demo.vue:12-42` 有默认 OFF/ON、自定义文字、禁用、受控，但未展示参考 story 的长文字截断、`name` 表单提交和 Field 组合。
- 未覆盖：没有 RoundedSwitch 专属 browser-check；按要求未启动服务、未跑浏览器或表单提交；未检查真实屏幕阅读器。`scoped` 样式带来的外部覆盖权重差异属于项目统一策略，未计入组件差距。


</details>

<a id="audit-game-roundedtoggle"></a>

### game / RoundedToggle

- 总体：**中等**
- 差距：0 严重 / 0 中等 / 0 轻微
- 原始报告：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports/game/RoundedToggle.md`

<details>
<summary>展开 RoundedToggle 的完整审计</summary>

#### RoundedToggle

##### 结论
- 参考对应：`packages/ui/src/game/rounded-toggle/RoundedToggle.tsx`、`rounded-toggle.css`、`spring-highlight.ts`、`keyboard.ts`、`RoundedToggle.test.tsx`；故事 `apps/docs/stories/game/RoundedToggle.stories.tsx`；相关检查只有 `apps/docs/browser-checks/gamepage.check.ts:107-127`（点选后读 `[data-checked]` 文本），没有 RoundedToggle 专属 browser-check。
- 总体差距：中等
- 一句话：轨道、选中片、固定灰、32px 高度、等宽项、24px 图标圆片、聚焦环和 650ms 弹簧都已对齐；差距集中在 Field / 表单语义（label、describedby、invalid、disabled、required、name 提交）和一处图标默认色。

##### 差距
| # | 缺口 | 参考证据 | 当前实现 | 用户可见影响 | 严重度 |
|---|------|----------|----------|--------------|--------|
| 1 | Field 的 label / help / error 没有接到单选组上 | `RoundedToggle.tsx:46-48` 读取 `useFieldContext`；`64-69` 用 `field.labelId` 补 `aria-labelledby`、`field.describedBy` 补 `aria-describedby`、`field.invalid` 补 `aria-invalid`；`RoundedToggle.test.tsx:101-111` 在 `<Field label="显示方式">` 中按名称找到 radiogroup | `RoundedToggle.vue:53-57` 没有 `useFieldControl` / `useFieldContext`；`132-138` 根只有 `aria-label`、`aria-required`、`data-disabled`；`Field.vue:42,65-66,110` 生成的 `<label for=...>` 指向组件从未使用的 control id | 普通（非 group）Field 里，分组没有可访问名称；Field 的帮助/错误文字不会随焦点读出；错误态也不会作为 invalid 播报 | 中 |
| 2 | Field 的 disabled / required 没有继承，组级也缺少 `aria-disabled` | `RoundedToggle.tsx:47-48` 写 `disabledProp ?? field?.disabled`、`requiredProp ?? field?.required`；`73-74` 交给 RadioGroup；`RoundedToggle.test.tsx:101-113` 在 `<Field disabled>` 下断言组有 `aria-disabled="true"`，点击不通知 | `RoundedToggle.vue:53-57` 的 `withDefaults` 把 `disabled` / `required` 固定成 `false`，阻断继承；`136-137` 只按本地 props 写 `aria-required` / `data-disabled`；`154` 只逐个禁用按钮，根上没有 `aria-disabled` | 普通（非 group）Field 禁用时，分段选择仍可点击切换；Field 必填不进入组语义；读屏只能从每个 radio 的 disabled 推断整组禁用，组本身没有该状态。group Field 的 `<fieldset disabled>` 会原生禁用按钮，算部分兜底，但仍无组级 `aria-disabled` | 高 |
| 3 | `required` 不参与原生表单校验 | `RoundedToggle.test.tsx:120-127`：未选择时 `form.checkValidity()` 为 `false`，选中后才为 `true`；`RoundedToggle.tsx:71-74` 把 `name` / `required` 交给 RadioGroup | `RoundedToggle.vue:136` 只写 `aria-required`；`184` 的隐藏 input 没有 `required` | 必填的分段选择可以带着空值提交，浏览器不会拦截，也不会弹出原生校验提示 | 中 |
| 4 | 未选择时仍提交空字符串 | `RoundedToggle.test.tsx:124-125` 断言 `new FormData(form).getAll("view")` 为 `[]` | `RoundedToggle.vue:184` 只要传 `name` 就渲染隐藏 input，`:value="current ?? ''"` | 服务端收到 `view=`，与参考“没选就不提交这个字段”的语义不同 | 中 |
| 5 | 整组禁用时仍提交选中值 | `RoundedToggle.test.tsx:129-134` 禁用后 `FormData` 为空 | `RoundedToggle.vue:184` 的隐藏 input 没有 `:disabled="disabled"`；`137` 的 `data-disabled` 不影响表单 | 禁用字段的旧值仍进入提交载荷，后端会把已禁用的选择当成有效输入 | 高 |
| 6 | 没有 `form` 属性 | `RoundedToggle.tsx:26,72` 支持把控件关联到外部 form | `RoundedToggle.vue:13-24` 的 props 无 `form`；`184` 的隐藏 input 也没有 `form` | 在表单外渲染、用 form id 关联的用法不可用 | 轻 |
| 7 | 图标圆片强制纸白色，参考不设 `color`，由图标自身决定 | `rounded-toggle.css:69-78` 只给背景 `#373537`，没有 `color`；故事 `RoundedToggle.stories.tsx:39-47` 给 Crosshair 显式 `#edebec` | `RoundedToggle.vue:265-275` 额外写 `color: var(--ef-game-paper)`（`#fefcfc`） | 使用 `currentColor` 的图标从参考示例的 `#edebec` 变成 `#fefcfc`，也不再继承选项的未选中/选中字色 | 轻 |
| 8 | 演示只画选中项图标，缺少参考的关键变体 | 故事 `RoundedToggle.stories.tsx:39-47` 每个选项都画 Crosshair；`55-59` 空选项；`60-69` 长文字截断；`70-85` 受控值 | `RoundedToggle.demo.vue:27-32,56-58` 的 `#option-icon` 只在 `checked` 时画 Check，未选中项是空的深色圆片；demo 没有空选项、长文字、两项用例 | 演示站看不到常态图标，也看不到等宽截断；上面的图标色差因此被隐藏 | 轻 |
| 9 | 选项缺少 `data-rounded-option` | `RoundedToggle.tsx:112`；`keyboard.ts:6-8` 用 `[data-rounded-option]` 筛选可用项 | `RoundedToggle.vue:147-160` 没有该属性，键盘改用 `roundedGroupTarget` 的索引 | 依赖该选择器的外部样式或测试会失效；当前键盘功能本身不受影响 | 轻 |

##### 需浏览器确认
- 当前图标 `#fefcfc` 与参考故事 `#edebec` 落在 `#373537` 圆片上的实际色差和对比度；CSS 静态值已确认不同，观感需截图。
- 650ms 弹簧的首帧、回弹幅度和停点；公式、采样数（65）、刚度 300 / 阻尼 30 与参考完全一致，合成效果仍需浏览器。
- 长文字在参考 300px 容器和当前演示 512px 容器里的截断位置；两边都是 `min-width:0 + ellipsis`，需截图确认没有撑宽。
- 真实读屏器对“组没有 `aria-disabled`、每个按钮各自 `disabled`”的播报差异；属性缺失已静态确认，实际播报需 AT。

##### 复核
- 已检查的变体/状态：两项、三项、四项；有选中、无选中、未知值、空选项；单项禁用、整组禁用；图标、长文字、等宽拉伸；受控/非受控；点击当前项不重复通知；方向键跳过禁用项并循环；Home / End；Tab 只进当前项；focus-visible；减少动态效果；容器尺寸变化取消动画；forced-colors；`name` / `required` / `disabled` 的表单提交；Field 的 label / help / error / disabled / required。
- 已对齐、未计差距：轨道 `#5C5A5D`、选中片 `#EDEBEC`、选中字 `#373537`、未选中字 `#B3B1B4`（`rounded-toggle.css:10,23,47,53` 对 `_game.scss:22,28,31` 与 `RoundedToggle.vue:202,215,239,245`）；32px 高、等宽项、`4px 16px` 内边距、`8px` 间距、24px 图标圆片、9999px 圆角、两层 `0 0 3px` 阴影、16/24 字号行高；`--ef-focus` 与 `--ef-game-focus` 默认都是 `#191919`，2px 环 / 2px 偏移；forced-colors 分支逐条对应。弹簧算法与 650ms / 65 帧、首次不弹、减少动态效果、ResizeObserver 取消均一致（`spring-highlight.ts:3-141` 对 `useSpringHighlight.ts:17-159`）。点击守卫、受控值、未知值/空选项隐藏选中片、`role=radio/radiogroup`、选项 `aria-label`、图标 `aria-hidden`、`data-checked` 也都一致；`gamepage.check.ts:107-127` 依赖的 `[data-checked]` 当前仍成立。
- 未覆盖：真实浏览器截图、暗色/反色主题最终像素、屏幕阅读器实播、原生自定义元素入口。
- 说明：参考的 `label` / `icon` 是 ReactNode，当前用 `#option-label` / `#option-icon` 插槽补足，不按缺口计；参考 `ref` 直指根 div，当前没有 `defineExpose`，按 Vue 框架惯例未计差距（若要求 DOM ref 需另补）。当前单测只有 3 条（`RoundedToggle.test.ts:14-46`），未覆盖受控、Tab / Home / End、Field、表单提交和未知值/空选项，上述行为依据静态对照参考单测确认。


</details>


## 第二轮复核与修复（2026-12-04）

- 160/160 组件完成只读复核，新增 83 个回归、335 条剩余差距（详见 `PARITY_AUDIT_R2.md`）。
- 已修复：4 个严重回归（ItemIcon 连锁、Panel 描边、List 分隔线、DropdownMenuItem 类型错误），以及全部阻断测试/构建的回归。
- 验证：`npm run typecheck` 0 错误，`npm test` 1225/1225，`npm run build` 通过，`node scripts/audit.mjs` 0 阻断。
- 仍余：轻微类型面、共享 `web.ts` / 生成器、NOTICE 素材限制与浏览器级像素/读屏复核项；逐项状态以 `PARITY_AUDIT_R2.md` 为准。
