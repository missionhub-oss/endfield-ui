# R2 复核汇总（160 组件）

> 只读汇总第二轮 160 份报告，不修改项目代码、不跑构建/测试。报告根目录：`C:/Users/Kernyr/AppData/Local/Temp/opencode/audit-endfield/reports-r2/`。
> 生成日期：2026-12-04。

## 口径

- **REMAIN**：报告“剩余差距”中仍未闭合的条目数，不含本轮回归；包含报告明确列出的建议/验证缺口，所以会高于“用户可见缺陷”数。
- **REGRESSION**：本轮修复引入、报告明确记录的新回归条目数，按报告逐条计；同一根因跨多份报告（ItemIcon、Toolbar、Calendar 等）会在清单里合并标注。共 **83** 条报告级条目，按根因合并为 71 条。
- **R1 未闭合**：第一轮差距中完全未修或只部分修复的条数；与 REMAIN 有交叉，但更接近“第一轮还欠什么”。
- **最高严重度**：该组件所有未闭合项与回归中的最高档；严重 / 中等 / 轻微。
- 严重回归按根因计 **4 个**（ItemIcon 插槽契约、Panel 描边、List 分隔线、DropdownMenuItem 类型构建），覆盖 7 份报告条目。

## 1. 总表

合计：**160 组件 / REMAIN 335 / REGRESSION 83 / R1 未闭合 190 / 最高严重度为严重的组件 10**。其中 **21 个组件已清零**（REMAIN 0、REGRESSION 0）。

### Action（3）

| 组件 | REMAIN | REGRESSION | 最高严重度 |
|---|---:|---:|---|
| Button | 4 | 1 | 中等 |
| ButtonGroup | 2 | 0 | 轻微 |
| IconButton | 2 | 1 | 中等 |
| **小计** | **8** | **2** | — |

### Display（55）

| 组件 | REMAIN | REGRESSION | 最高严重度 |
|---|---:|---:|---|
| Accordion | 1 | 0 | 轻微 |
| AccordionItem | 2 | 0 | 轻微 |
| Avatar | 2 | 0 | 轻微 |
| AvatarSwitcher | 2 | 0 | 轻微 |
| AvatarSwitcherItem | 1 | 0 | 轻微 |
| Carousel | 2 | 1 | 轻微 |
| CarouselSlide | 2 | 0 | 轻微 |
| DataRow | 2 | 1 | 中等 |
| DataRowList | 1 | 0 | 轻微 |
| ImageViewer | 0 | 1 | 轻微 |
| ImageViewerItem | 1 | 0 | 轻微 |
| ItemGrid | 4 | 0 | 轻微 |
| ItemSlot | 2 | 0 | 中等 |
| Kbd | 2 | 0 | 轻微 |
| List | 3 | 1 | 严重 |
| ListRow | 2 | 1 | 轻微 |
| MediaCard | 4 | 2 | 轻微 |
| Panel | 3 | 1 | 严重 |
| PanelBody | 2 | 1 | 轻微 |
| PanelHeader | 4 | 0 | 轻微 |
| PanelRow | 2 | 0 | 轻微 |
| PanelRows | 1 | 0 | 轻微 |
| PlayButton | 6 | 0 | 轻微 |
| PlayMark | 2 | 0 | 轻微 |
| RollingNumber | 2 | 0 | 轻微 |
| Schedule | 2 | 1 | 轻微 |
| ScheduleItem | 3 | 2 | 中等 |
| ScheduleTrack | 3 | 1 | 轻微 |
| ScrollArea | 4 | 2 | 轻微 |
| Sparkline | 4 | 0 | 轻微 |
| Stat | 2 | 1 | 轻微 |
| Tab | 4 | 2 | 中等 |
| Table | 4 | 0 | 中等 |
| TableBody | 1 | 0 | 轻微 |
| TableCell | 3 | 0 | 中等 |
| TableExpander | 3 | 0 | 轻微 |
| TableHead | 1 | 0 | 轻微 |
| TableHeaderCell | 1 | 0 | 轻微 |
| TableRow | 0 | 0 | — |
| TabList | 2 | 3 | 中等 |
| TabPanel | 0 | 0 | — |
| Tabs | 4 | 0 | 中等 |
| Tag | 3 | 0 | 轻微 |
| TagPair | 2 | 0 | 轻微 |
| Term | 2 | 1 | 中等 |
| Timeline | 5 | 1 | 严重 |
| TimelineItem | 1 | 0 | 严重 |
| Toc | 3 | 0 | 轻微 |
| TocItem | 4 | 0 | 中等 |
| Toolbar | 2 | 2 | 中等 |
| ToolbarButton | 2 | 2 | 中等 |
| ToolbarGroup | 2 | 1 | 轻微 |
| ToolbarSeparator | 0 | 0 | — |
| ToolbarToggle | 2 | 1 | 中等 |
| ToolbarToggleGroup | 3 | 0 | 中等 |
| **小计** | **127** | **29** | — |

### Feedback（15）

| 组件 | REMAIN | REGRESSION | 最高严重度 |
|---|---:|---:|---|
| Alert | 2 | 0 | 中等 |
| Badge | 0 | 0 | — |
| CompletionBanner | 0 | 0 | — |
| Countdown | 1 | 0 | 轻微 |
| EmptyState | 0 | 1 | 轻微 |
| Loader | 0 | 0 | — |
| Marquee | 1 | 0 | 轻微 |
| Progress | 0 | 0 | — |
| ProgressRing | 0 | 0 | — |
| RecIndicator | 0 | 0 | — |
| ScrollHint | 0 | 1 | 轻微 |
| Skeleton | 0 | 0 | — |
| Spinner | 0 | 0 | — |
| SplashScreen | 0 | 0 | — |
| ToastProvider | 2 | 2 | 中等 |
| **小计** | **6** | **4** | — |

### Form（25）

| 组件 | REMAIN | REGRESSION | 最高严重度 |
|---|---:|---:|---|
| Calendar | 2 | 1 | 中等 |
| Checkbox | 2 | 0 | 轻微 |
| Combobox | 8 | 0 | 中等 |
| DatePicker | 2 | 1 | 轻微 |
| DateRangePicker | 3 | 1 | 中等 |
| Field | 0 | 0 | — |
| FileItem | 0 | 1 | 轻微 |
| FileUpload | 0 | 0 | 轻微 |
| FilterChip | 4 | 0 | 轻微 |
| Input | 2 | 0 | 中等 |
| OtpInput | 5 | 0 | 轻微 |
| Radio | 4 | 0 | 轻微 |
| RadioGroup | 2 | 0 | 轻微 |
| ResourceChip | 2 | 1 | 轻微 |
| Segment | 2 | 0 | 轻微 |
| SegmentedControl | 2 | 0 | 轻微 |
| Select | 5 | 1 | 中等 |
| SelectGroup | 1 | 0 | 轻微 |
| SelectItem | 2 | 1 | 中等 |
| SelectSeparator | 0 | 0 | — |
| Slider | 5 | 4 | 中等 |
| Stepper | 3 | 0 | 轻微 |
| Switch | 2 | 0 | 轻微 |
| TagInput | 4 | 1 | 中等 |
| Textarea | 3 | 0 | 轻微 |
| **小计** | **65** | **12** | — |

### Game（14）

| 组件 | REMAIN | REGRESSION | 最高严重度 |
|---|---:|---:|---|
| AnimatedDialog | 2 | 0 | 轻微 |
| BannerAlert | 3 | 0 | 轻微 |
| EndfieldSplashScreen | 2 | 1 | 轻微 |
| FullWidthAlert | 2 | 1 | 轻微 |
| ItemCard | 3 | 2 | 严重 |
| ItemHoverCard | 5 | 1 | 中等 |
| ItemHoverCardLayer | 2 | 1 | 严重 |
| ItemIcon | 4 | 1 | 严重 |
| ItemTooltipCard | 3 | 1 | 严重 |
| RoundedButton | 6 | 0 | 中等 |
| RoundedIconButton | 4 | 0 | 中等 |
| RoundedSelect | 3 | 0 | 中等 |
| RoundedSwitch | 2 | 1 | 中等 |
| RoundedToggle | 3 | 0 | 中等 |
| **小计** | **44** | **9** | — |

### Motif（10）

| 组件 | REMAIN | REGRESSION | 最高严重度 |
|---|---:|---:|---|
| BracketTitle | 2 | 0 | 轻微 |
| CornerBrackets | 2 | 2 | 中等 |
| GhostText | 2 | 1 | 中等 |
| Hatch | 1 | 0 | 轻微 |
| HazardStripe | 1 | 0 | 轻微 |
| RegistrationStrip | 0 | 2 | 轻微 |
| SectionTitle | 2 | 0 | 中等 |
| Texture | 1 | 1 | 轻微 |
| TickRing | 4 | 0 | 轻微 |
| Viewfinder | 1 | 0 | 轻微 |
| **小计** | **16** | **6** | — |

### Navigation（19）

| 组件 | REMAIN | REGRESSION | 最高严重度 |
|---|---:|---:|---|
| BackToTop | 1 | 0 | 轻微 |
| Breadcrumb | 3 | 0 | 轻微 |
| BreadcrumbItem | 1 | 1 | 轻微 |
| DashIndicator | 0 | 0 | — |
| NavAction | 2 | 1 | 轻微 |
| Navigator | 1 | 0 | 轻微 |
| NavMenu | 0 | 1 | 轻微 |
| NavMenuItem | 0 | 1 | 中等 |
| PageHeader | 2 | 0 | 轻微 |
| PageHeaderBack | 2 | 0 | 轻微 |
| Pagination | 1 | 0 | 轻微 |
| SideRail | 2 | 0 | 轻微 |
| SideRailGroup | 2 | 0 | 轻微 |
| SideRailItem | 3 | 1 | 中等 |
| SideRailSub | 0 | 1 | 中等 |
| SideRailSubItem | 2 | 0 | 轻微 |
| Step | 0 | 0 | — |
| Steps | 0 | 0 | — |
| TopBar | 3 | 1 | 轻微 |
| **小计** | **25** | **7** | — |

### Overlay（19）

| 组件 | REMAIN | REGRESSION | 最高严重度 |
|---|---:|---:|---|
| ContextMenu | 5 | 4 | 中等 |
| Dialog | 0 | 0 | — |
| DialogClose | 2 | 1 | 轻微 |
| Drawer | 0 | 0 | — |
| DropdownMenu | 4 | 1 | 中等 |
| DropdownMenuCheckboxItem | 3 | 0 | 中等 |
| DropdownMenuGroup | 0 | 0 | — |
| DropdownMenuItem | 2 | 1 | 严重 |
| DropdownMenuRadioGroup | 3 | 0 | 轻微 |
| DropdownMenuRadioItem | 3 | 1 | 中等 |
| DropdownMenuSeparator | 0 | 0 | — |
| DropdownMenuSub | 1 | 1 | 轻微 |
| FlyoutBar | 5 | 1 | 轻微 |
| FlyoutBarItem | 2 | 0 | 严重 |
| HoverCard | 2 | 1 | 中等 |
| Popover | 5 | 1 | 中等 |
| PopoverClose | 2 | 0 | 轻微 |
| Tooltip | 3 | 1 | 轻微 |
| TooltipProvider | 2 | 1 | 中等 |
| **小计** | **44** | **14** | — |


## 2. 回归清单（按严重度）

### 严重

| # | 组件 | 文件 | 一句话根因 | 报告 |
|---:|---|---|---|---|
| S1 | ItemIcon（并击穿 ItemCard / ItemTooltipCard / ItemHoverCardLayer） | `src/components/game/ItemIcon.vue` | `showImageSlot` 用“显式 prop 或存在 `slots.image`”判断，把包装层无条件转发的 `#image` 槽误判为真实适配器，显式 `image-slot=false` 失效，默认图标与回退全部不渲染 | `game/ItemIcon.md`、`game/ItemCard.md`、`game/ItemTooltipCard.md`、`game/ItemHoverCardLayer.md` |
| S2 | Panel | `src/components/display/Panel.vue` | 1px 描边被放进 `:where()`，特异性降为 0；全局 reset `* { border: 0 solid }` 在构建产物中后加载，默认 bordered 面板描边被抹掉 | `display/Panel.md` |
| S3 | List | `src/components/display/List.vue` | plain 分隔线同样被放进 `:where()`，0 特异性输给后加载的 reset，普通列表行间 1px 线在 Vue 与原生入口都消失 | `display/List.md` |
| S4 | DropdownMenuItem（同批 DropdownMenuRadioItem） | `src/components/overlay/DropdownMenuItem.vue` | `getCurrentInstance()?.isCE` 访问 Vue 未公开类型字段，`vue-tsc` 报 TS2339，`npm run build` 第一步失败；`DropdownMenuRadioItem.vue:46` 同写法 | `overlay/DropdownMenuItem.md` |

### 中等

| # | 组件 | 文件 | 一句话根因 | 报告 |
|---:|---|---|---|---|
| M1 | Button（并影响 DialogClose / Drawer） | `src/components/action/Button.vue` | loading 时只 `preventDefault()`，未声明并拦截自己的 click；键盘 Enter/Space 仍执行使用方 `@click`，loading 子按钮包 DialogClose 会提前关窗 | `action/Button.md`、`overlay/DialogClose.md`、`overlay/Drawer.md` |
| M2 | IconButton | `src/components/action/IconButton.vue` | `floating/accent` 新增的 `.is-pressed:active` 未排除 `.is-disabled`，禁用且 pressed 时按下闪出激活色 | `action/IconButton.md` |
| M3 | DataRow | `src/components/display/DataRow.vue`、`DataRow.test.ts` | 在 `DataRowList` 根上断言子组件 emit，VTU `emitted()` 不聚合子组件事件，该单测必红 | `display/DataRow.md` |
| M4 | Schedule / ScheduleTrack | `src/components/display/ScheduleTrack.test.ts` | no-icon 断言用 `childNodes.length === 0`，Vue 的 `v-if` 注释节点使断言失败 | `display/Schedule.md`、`display/ScheduleTrack.md` |
| M5 | ScheduleItem | `src/components/display/ScheduleItem.vue` | `as` 路由链接时把本应留在 `<li>` 的原生属性整体搬到链接上 | `display/ScheduleItem.md` |
| M6 | Tab | `src/components/display/Tab.vue` | 指针点击只 `focus()` 依赖 Reka 自动选中；受控值被外部改走且焦点留在旧页签时，再点不切换 | `display/Tab.md` |
| M7 | Tab / TabList | `src/components/display/Tabs.test.ts` | 新增用例仍断言 `mousedown` 切换，当前实现在捕获阶段 `preventDefault`，单测与实现冲突必红 | `display/Tab.md`、`display/TabList.md` |
| M8 | TabList | `src/components/display/TabList.vue` | 指针点击改为 focus 驱动后，Reka `activation-mode="manual"` 下点击不再切换页签 | `display/TabList.md` |
| M9 | Toolbar / ToolbarButton / ToolbarToggle | `src/components/display/ToolbarButton.vue` | `data-disabled` 改为空串：`Toolbar.test.ts:190` 仍断言 `"true"` 必红；Reka entry focus 也会跳过禁用项 | `display/Toolbar.md`、`display/ToolbarButton.md`、`display/ToolbarToggle.md` |
| M10 | Select / SelectItem | `src/components/form/Select.demo.vue` | 三个 `default-open` 并排 + 恢复 body-lock，自动挂载的演示站与组件墙同时锁滚动、屏蔽面板外点击 | `form/Select.md`、`form/SelectItem.md` |
| M11 | Calendar / DateRangePicker | `src/components/form/Calendar.vue` | 范围重复选择被内容级 `keyOf` 短路，参考每次新数组都会发 `change`；重选同一段面板不关 | `form/Calendar.md`、`form/DateRangePicker.md` |
| M12 | Slider | `src/components/form/Slider.vue` | 受控键盘在 `applyValue` 后仍读旧的 `values.value` 发 `valueCommitted`，保存会慢一档 | `form/Slider.md` |
| M13 | TagInput | `src/components/form/TagInput.vue` | 新增 `align-content: flex-start` 与 row 常驻 min-height 叠加，md/lg 单行内容顶到行首，与计数/错误图标错位约 6px | `form/TagInput.md` |
| M14 | RoundedSwitch | `src/components/game/RoundedSwitch.vue` | `:disabled` / `:required` 在 setup 只读一次，运行期切换不生效，隐藏 input 的禁用/必填一起冻结 | `game/RoundedSwitch.md` |
| M15 | CornerBrackets | `src/components/motif/CornerBrackets.vue` | 为对齐参考删掉 forced-colors 下的 2px Highlight outline，高对比模式选中态只剩 `aria-pressed`，无视觉标识 | `motif/CornerBrackets.md` |
| M16 | CornerBrackets | `src/components/motif/CornerBrackets.demo.vue` | Playground 放进 `display:grid` 的 section，inline-block 被块化并 stretch，括号框住整列而非 96px 条目 | `motif/CornerBrackets.md` |
| M17 | GhostText | `src/components/motif/GhostText.vue` | 基础排版从 `:where` 的 0 特异性提到 `:global` 的 0,1,0，字号/display/大小写覆盖改为依赖样式表顺序 | `motif/GhostText.md` |
| M18 | Term | `src/components/display/Term.vue` | tone 颜色降到 `:where()` 的 0 特异性，任何直接命中 `strong` 的元素级颜色规则都会压掉语义色 | `display/Term.md` |
| M19 | DropdownMenuRadioItem | `src/components/overlay/DropdownMenuRadioItem.vue` | 方向键把焦点移到禁用项时未清旧 `highlightedElement`，上一可用项保留高亮底，禁用项只有焦点环 | `overlay/DropdownMenuRadioItem.md` |
| M20 | Popover | `src/components/overlay/Popover.vue` | Shift+Tab 从面板首项直接跳到触发按钮之前的页面控件，且关闭后焦点未按文档回到触发元素 | `overlay/Popover.md` |
| M21 | TooltipProvider | `src/components/overlay/TooltipProvider.vue` | 自建 `openCount` 无卸载清理；打开中的提示被卸载后计数永久 ≥1，延迟组再也回不到可重置状态 | `overlay/TooltipProvider.md` |
| M22 | ContextMenu | `src/components/overlay/ContextMenu.vue` | 触屏长按在 window 捕获阶段吞掉 10px 内所有 `pointermove`，触发区内的拖拽/轮播/滑块收不到移动 | `overlay/ContextMenu.md` |
| M23 | Timeline | `src/components/display/Timeline.vue` | 溢出时把 `<ol>` 本身改成 `role="region"`，覆盖隐式 list 角色，读屏丢失“列表 / N 项” | `display/Timeline.md` |
| M24 | NavMenuItem | `src/components/navigation/NavMenuItem.vue` | `as` 交给 RouterLink 时只转 `href`，`to`/`prefetch`/`activeClass` 等额外属性不再落到链接 | `navigation/NavMenuItem.md` |
| M25 | SideRailItem | `src/components/navigation/SideRailItem.vue` | 路由分支仍无条件绑 `:href="undefined"`，覆盖 RouterLink 自己算出的 href，产出无 href 的链接 | `navigation/SideRailItem.md` |
| M26 | SideRailSub | `src/components/navigation/SideRailSub.vue` | `[data-state="open"]` 同时命中展开态父项，二级展开时整行出现参考没有的 `surface-muted` 底与 `ink` 字 | `navigation/SideRailSub.md` |
| M27 | DropdownMenu | `src/components/overlay/DropdownMenu.vue` | 面板本体改用 transition，但 `::before` 仍跑共享 `ef-overlay-bar-in` 关键帧，进场两条曲线相乘、中断重开黄条从 0 重播 | `overlay/DropdownMenu.md` |

### 轻微

| # | 组件 | 文件 | 一句话根因 | 报告 |
|---:|---|---|---|---|
| L1 | Button | `src/components/action/Button.vue` | 文件头称空 `#icon-end` 槽可去掉 text 箭头，实际空槽走 fallback 仍渲染默认箭头 | `action/Button.md` |
| L2 | Carousel | `src/components/display/Carousel.vue` | 动态减少幻灯片时 `activeIndex` 晚一拍，当前张可能同帧短暂 `inert`，焦点有被移走风险 | `display/Carousel.md` |
| L3 | ImageViewer | `src/components/display/ImageViewer.vue` | 删除 `DialogDescription` 后 Reka 仍生成 `descriptionId` 并绑 `aria-describedby`，形成悬空 id 与开发警告 | `display/ImageViewer.md` |
| L4 | ListRow | `src/components/display/ListRow.vue` | 内部 `:data-theme` 写在 `v-bind="liAttrs"` 之后，调用方传入的 `data-theme` 被覆盖 | `display/ListRow.md` |
| L5 | MediaCard | `src/components/display/MediaCard.vue` | 自定义链接按卡片白名单分流属性，`hidden`/`lang`/`dir`/`tabindex` 只作用到内层链接 | `display/MediaCard.md` |
| L6 | MediaCard | `src/components/display/MediaCard.vue` | `:empty` 收口把空字符串 tag/category/date 当成不存在，参考会渲染空格与 `//` | `display/MediaCard.md` |
| L7 | PanelBody | `src/components/display/PanelHeader.demo.vue`、`HazardStripe.demo.vue` | 两处经 PanelBody 渲染的正文没补 `line-height:1.4`，重新继承全局 1.5 | `display/PanelBody.md` |
| L8 | ScheduleItem | `src/components/display/ScheduleItem.vue` | 变体样式降到 `:where` 0 特异性，消费方一条裸 `li` 规则即可盖掉 banner/system 内边距与底色 | `display/ScheduleItem.md` |
| L9 | ScrollArea | `src/components/display/ScrollArea.vue` | 嵌套 ScrollArea 时外层根截走内层横向条的 wheel | `display/ScrollArea.md` |
| L10 | ScrollArea | `src/components/display/ScrollArea.vue` | 新滚轮实现无条件 `stopPropagation`，吞掉祖先的 wheel 监听 | `display/ScrollArea.md` |
| L11 | ToolbarGroup | `src/components/display/ToolbarGroup.vue` | 自导出 Props 比旧别名和参考窄，公开类型收窄 | `display/ToolbarGroup.md` |
| L12 | EmptyState | `src/components/feedback/EmptyState.vue` | 原生入口 `icon=null` 且传 `#icon` 槽时，插槽内容被静默丢弃 | `feedback/EmptyState.md` |
| L13 | ScrollHint | `src/components/feedback/ScrollHint.vue` | `pointer-events:none` 从 scoped CSS 移到内联 style，消费者只能用内联 style 或 `!important` 覆盖 | `feedback/ScrollHint.md` |
| L14 | ToastProvider | `src/components/feedback/ToastProvider.vue` | 拖动中的内联 ref 每次渲染重建，每个 pointermove 都重跑 `measureToast` 并强制读 `offsetHeight` | `feedback/ToastProvider.md` |
| L15 | ToastProvider | `src/components/feedback/ToastProvider.demo.vue` | 演示文案称 F6 后可直接按 Esc，实际要先 Tab 到提示本身 | `feedback/ToastProvider.md` |
| L16 | DatePicker | `src/components/form/DatePicker.vue` | 面板打开期间切换根主题，面板停在打开时解析出的配色 | `form/DatePicker.md` |
| L17 | FileItem | `src/components/form/FileItem.vue` | `as` 形态把除 class/style 外全部 attrs 转给内层链接，`id`/`role`/`aria-*`/事件离开行根 | `form/FileItem.md` |
| L18 | ResourceChip | `src/components/form/ResourceChip.vue` | `#icon` 只含文本节点时被当空槽隐藏，参考会显示该文本图标 | `form/ResourceChip.md` |
| L19 | Slider | `src/components/form/Slider.vue` | `decimalCount` 只在 setup 算一次，动态改 `step`/`min` 后仍按旧精度取整 | `form/Slider.md` |
| L20 | Slider | `src/components/form/Slider.vue` | 未检查 `pointermove.buttons`、未监听 `lostpointercapture`，捕获丢失后拖动状态可能卡住 | `form/Slider.md` |
| L21 | Slider | `src/components/form/Slider.vue` | 单值根也无条件绑 `aria-label`/`aria-labelledby`，读屏把同一标签播两遍 | `form/Slider.md` |
| L22 | EndfieldSplashScreen | `src/components/game/EndfieldSplashScreen.vue` | 默认底图噪点从“元素 0.16 × SVG 0.16”变成只剩 SVG 0.16，强度约为原来的 6.25 倍 | `game/EndfieldSplashScreen.md` |
| L23 | FullWidthAlert | `src/components/game/FullWidthAlert.vue` | 自绘滚动条轨道点击失效、hover 显现范围缩到 12px、未溢出也预留 12px | `game/FullWidthAlert.md` |
| L24 | ItemCard | `src/components/game/ItemCard.vue` | 普通卡多一层 `display: contents` 壳，消费方 `> .ef-item-card`、`:empty`、ref 取根会看到壳 | `game/ItemCard.md` |
| L25 | ItemHoverCard | `src/components/game/ItemHoverCard.vue` | 待开计时器路径多调一次 `dismiss(true)`，数据暂空时把宿主记入 `dismissed`，恢复后指针不离开无法重开 | `game/ItemHoverCard.md` |
| L26 | RegistrationStrip | `src/components/motif/RegistrationStrip.vue` | 公开 Props 从 `$props` 别名换成更窄的显式类型，反而少了原生 div 属性 | `motif/RegistrationStrip.md` |
| L27 | RegistrationStrip | `src/components/motif/RegistrationStrip.demo.vue` | 演示标题被改成 1.875rem，参考实际 2.5rem | `motif/RegistrationStrip.md` |
| L28 | Texture | `src/components/motif/Texture.vue` | 定位覆盖从任意消费方类收窄为五个精确类名白名单，`<Texture class="relative">` 静默变 static | `motif/Texture.md` |
| L29 | BreadcrumbItem | `src/components/navigation/BreadcrumbItem.vue` | 链接项原生 `li` 属性被改投到 `<a>`，与 `LiHTMLAttributes` 契约不一致 | `navigation/BreadcrumbItem.md` |
| L30 | NavAction / TopBar | `src/components/navigation/TopBar.vue` | `inline` provider 从只包 `#action` 扩大到整棵 TopBar 子树，其他槽的 NavAction 被强制 inline | `navigation/NavAction.md`、`navigation/TopBar.md` |
| L31 | NavMenu | `src/components/navigation/NavMenu.vue` | 把根主题无条件写死到浮层，打开期间切换亮/暗停在旧配色 | `navigation/NavMenu.md` |
| L32 | DropdownMenuSub | `src/components/overlay/DropdownMenuSub.vue` | 禁用子菜单行不再带 `data-disabled`，默认色用 `aria-disabled` 补回，但外部选择器/DOM 契约失效 | `overlay/DropdownMenuSub.md` |
| L33 | FlyoutBar | `src/components/overlay/FlyoutBar.vue` / `FlyoutBarItem.vue` | hover 与 focus 合并成一个 `data-highlighted`，鼠标悬停 A、键盘焦点 B 时两项同时高亮 | `overlay/FlyoutBar.md` |
| L34 | FlyoutBarItem | `src/components/overlay/FlyoutBarItem.vue` | typeahead 把空格计入检索前缀，空格开头会错配 | `overlay/FlyoutBarItem.md` |
| L35 | HoverCard | `src/components/overlay/HoverCard.vue` | 选择器权重副作用，`:where` 降权后宿主元素级规则可覆盖面板样式 | `overlay/HoverCard.md` |
| L36 | Tooltip | `src/components/overlay/Tooltip.vue` | 三角尺寸用 `0.5rem`，半宽/贴边量写死 `4px`，非 16px 根字号时偏 1–4px | `overlay/Tooltip.md` |
| L37 | ContextMenu | `src/components/overlay/ContextMenu.vue` | `sideOffset` 的 `Date.now()` 被 computed 缓存，触屏用过一次后键盘/程序化打开永久 +5 | `overlay/ContextMenu.md` |
| L38 | ContextMenu | `src/components/overlay/ContextMenu.vue` | 主面板跟页面主题、子菜单仍写打开时快照，同一组菜单两块面板主题分叉 | `overlay/ContextMenu.md` |
| L39 | ContextMenu / DropdownMenu* | `src/components/overlay/DropdownMenuItem.vue` | 禁用语义改手工 `data-disabled`，Reka 仍视为 enabled，悬停高亮/typeahead 会命中 | `overlay/ContextMenu.md`、`overlay/DropdownMenuSub.md` |
| L40 | TabList | `src/components/display/TabList.vue` | 函数 ref 在转发/监听中被调用两次，父级拿到重复回调 | `display/TabList.md` |

## 3. 仍未修的第一轮差距

统计：190 条 R1 差距仍未闭合，分布在 101 个组件。表中“可单组件修复”指只改该组件的 `.vue`（必要时同步自己的 demo/test）即可；标“部分”的表示组件侧可修但完整验收或根因跨共享文件。

### Action

| 组件 | R1 未闭合 | 组件最高严重度 | 可单组件修复 | 说明 |
|---|---:|---|---|---|
| Button | 2 | 中等 | 可 |  |
| ButtonGroup | 2 | 轻微 | 可 |  |
| IconButton | 1 | 中等 | 可 |  |

### Display

| 组件 | R1 未闭合 | 组件最高严重度 | 可单组件修复 | 说明 |
|---|---:|---|---|---|
| Accordion | 1 | 轻微 | 可 |  |
| AccordionItem | 1 | 轻微 | 可 |  |
| AvatarSwitcher | 2 | 轻微 | 可 |  |
| AvatarSwitcherItem | 1 | 轻微 | 可 |  |
| Carousel | 2 | 轻微 | 可 |  |
| CarouselSlide | 2 | 轻微 | 可 |  |
| DataRow | 1 | 中等 | 可 |  |
| DataRowList | 1 | 轻微 | 可 |  |
| ItemGrid | 4 | 轻微 | 可 |  |
| ItemSlot | 2 | 中等 | 可 |  |
| Kbd | 2 | 轻微 | 可 |  |
| List | 4 | 严重 | 部分 | 原生入口语义需 `web.ts` |
| MediaCard | 2 | 轻微 | 部分 | 晚到插槽需 `web.ts` |
| Panel | 1 | 严重 | 可 |  |
| PanelBody | 1 | 轻微 | 部分 | 类型可单修；原生 `class` 需 `web.ts` |
| PlayButton | 2 | 轻微 | 可 |  |
| PlayMark | 1 | 轻微 | 可 |  |
| RollingNumber | 2 | 轻微 | 可 |  |
| Schedule | 1 | 轻微 | 可 |  |
| ScheduleItem | 2 | 中等 | 可 |  |
| ScheduleTrack | 2 | 轻微 | 可 |  |
| ScrollArea | 2 | 轻微 | 可 |  |
| Sparkline | 3 | 轻微 | 可 |  |
| Stat | 2 | 轻微 | 部分 | 晚到插槽需 `web.ts` |
| Tab | 2 | 中等 | 可 |  |
| Table | 4 | 中等 | 可 |  |
| TableBody | 1 | 轻微 | 可 |  |
| TableCell | 3 | 中等 | 可 |  |
| TableExpander | 1 | 轻微 | 可 |  |
| TableHead | 1 | 轻微 | 可 |  |
| TableHeaderCell | 1 | 轻微 | 可 |  |
| TabList | 2 | 中等 | 可 |  |
| Tabs | 2 | 中等 | 可 |  |
| Tag | 1 | 轻微 | 可 |  |
| Timeline | 2 | 严重 | 部分 | 原生入口 `:last-child` 需 `web.ts` |
| Toc | 1 | 轻微 | 可 |  |
| TocItem | 2 | 中等 | 可 |  |
| Toolbar | 2 | 中等 | 部分 | 共享 `Toolbar.test.ts` 需同步 |
| ToolbarButton | 1 | 中等 | 部分 | 共享 `Toolbar.test.ts` 需同步 |
| ToolbarGroup | 2 | 轻微 | 可 |  |
| ToolbarToggle | 2 | 中等 | 部分 | 共享 `Toolbar.test.ts` 需同步 |
| ToolbarToggleGroup | 2 | 中等 | 可 |  |

### Feedback

| 组件 | R1 未闭合 | 组件最高严重度 | 可单组件修复 | 说明 |
|---|---:|---|---|---|
| Alert | 2 | 中等 | 可 |  |
| ToastProvider | 1 | 中等 | 可 |  |

### Form

| 组件 | R1 未闭合 | 组件最高严重度 | 可单组件修复 | 说明 |
|---|---:|---|---|---|
| Calendar | 1 | 中等 | 可 |  |
| Checkbox | 1 | 轻微 | 可 |  |
| Input | 2 | 中等 | 可 |  |
| Radio | 1 | 轻微 | 可 |  |
| RadioGroup | 2 | 轻微 | 可 |  |
| ResourceChip | 1 | 轻微 | 可 |  |
| Segment | 2 | 轻微 | 可 |  |
| SegmentedControl | 1 | 轻微 | 可 |  |
| Select | 2 | 中等 | 部分 | 黄条退场在 `_overlay-roots.scss` |
| SelectGroup | 1 | 轻微 | 可 |  |
| Slider | 1 | 中等 | 可 |  |
| Stepper | 1 | 轻微 | 可 |  |
| TagInput | 1 | 中等 | 可 |  |
| Textarea | 3 | 轻微 | 可 |  |

### Game

| 组件 | R1 未闭合 | 组件最高严重度 | 可单组件修复 | 说明 |
|---|---:|---|---|---|
| BannerAlert | 2 | 轻微 | 可 |  |
| EndfieldSplashScreen | 2 | 轻微 | 可 |  |
| FullWidthAlert | 2 | 轻微 | 可 |  |
| ItemCard | 3 | 严重 | 部分 | 官方纹理受 NOTICE 限制 |
| ItemHoverCard | 4 | 中等 | 可 |  |
| ItemHoverCardLayer | 2 | 严重 | 可 |  |
| ItemIcon | 1 | 严重 | 可 |  |
| ItemTooltipCard | 4 | 严重 | 部分 | 官方纹理受 NOTICE 限制 |
| RoundedButton | 2 | 中等 | 可 |  |
| RoundedIconButton | 3 | 中等 | 部分 | 官方 PNG 受 NOTICE 限制 |
| RoundedSelect | 3 | 中等 | 可 |  |
| RoundedToggle | 1 | 中等 | 可 |  |

### Motif

| 组件 | R1 未闭合 | 组件最高严重度 | 可单组件修复 | 说明 |
|---|---:|---|---|---|
| CornerBrackets | 3 | 中等 | 部分 | U1/U2 在 `utilities.scss` |
| GhostText | 2 | 中等 | 可 |  |
| Hatch | 1 | 轻微 | 可 |  |
| HazardStripe | 1 | 轻微 | 可 |  |
| RegistrationStrip | 2 | 轻微 | 可 |  |
| SectionTitle | 1 | 中等 | 部分 | 原生命名插槽需 `web.ts` |
| Texture | 1 | 轻微 | 可 |  |
| Viewfinder | 1 | 轻微 | 可 |  |

### Navigation

| 组件 | R1 未闭合 | 组件最高严重度 | 可单组件修复 | 说明 |
|---|---:|---|---|---|
| BackToTop | 1 | 轻微 | 可 |  |
| NavAction | 2 | 轻微 | 可 |  |
| Navigator | 1 | 轻微 | 可 |  |
| PageHeader | 2 | 轻微 | 可 |  |
| PageHeaderBack | 2 | 轻微 | 可 |  |
| SideRailGroup | 1 | 轻微 | 可 |  |
| SideRailItem | 3 | 中等 | 可 |  |
| SideRailSubItem | 2 | 轻微 | 可 |  |
| TopBar | 2 | 轻微 | 可 |  |

### Overlay

| 组件 | R1 未闭合 | 组件最高严重度 | 可单组件修复 | 说明 |
|---|---:|---|---|---|
| ContextMenu | 4 | 中等 | 部分 | 动效在 `_overlay-roots.scss` |
| DialogClose | 2 | 轻微 | 部分 | 根因在 `Button.vue` |
| DropdownMenu | 4 | 中等 | 部分 | 强调条在 `_overlay-roots.scss` |
| DropdownMenuCheckboxItem | 2 | 中等 | 可 |  |
| DropdownMenuItem | 2 | 严重 | 可 |  |
| DropdownMenuRadioItem | 3 | 中等 | 可 |  |
| FlyoutBar | 2 | 轻微 | 可 |  |
| FlyoutBarItem | 2 | 严重 | 可 |  |
| Popover | 4 | 中等 | 部分 | 面板壳在 `_overlay-roots.scss` |
| PopoverClose | 2 | 轻微 | 可 |  |
| TooltipProvider | 2 | 中等 | 部分 | 依赖 Reka 上下文实现 |


## 4. 共享文件 / 跨组件阻塞

| 共享面 | 影响组件 | 具体阻塞 | 归属 |
|---|---|---|---|
| `src/styles/_overlay-roots.scss` | Select、Popover、ContextMenu、DropdownMenu | 共享浮层仍保留旧 keyframes/黄条退场规则，且选择器落在 Popper 内层 popup 而 `data-v` 在外层 wrapper，scoped 覆盖不命中：Select 黄条瞬间收回、Popover 面板内滚/黄条/关键帧、ContextMenu 动效未生效、DropdownMenu 强调条双重动画 | 主智能体统一改共享浮层；组件侧只保留 scoped 覆盖 |
| `src/styles/_reset.scss` + `src/index.ts` 导入顺序 | Panel、List | 组件样式先于 reset 打进同一份 `styles.css`；任何 0 特异性边框规则都会被 `* { border: 0 solid }` 抹掉 | 组件侧把 border 移出 `:where`；不建议改 reset 顺序 |
| `src/styles/utilities.scss` | CornerBrackets、GhostText | CornerBrackets U1/U2 要改公开工具类（强制 `position:relative`、缺入场类）；GhostText 优先读 `--hatch-size`，公开 `.ghost-hatch` 与 `@include hatch` 仍只读 `--ef-hatch-size`，两套斜纹漂移 | 主智能体统一工具类/混入 |
| `src/web.ts`（light DOM 自定义元素） | List、Timeline、TimelineItem、PanelBody、Stat、MediaCard、SectionTitle、EmptyState | `shadowRoot:false` 让宿主成为 `<li>/<ul>` 直接子元素或组件根子节点：`:last-child` 每条都成立、晚到 slot 只解析一次、宿主 class 到不了内层根、原生列表语义不成立 | 需要原生入口专项，不适合单组件修 |
| `src/types/props.ts` + `scripts/build-proptypes.mjs` | 约 32 个组件（ButtonGroup、IconButton、Kbd、List、Table*、Tag、TagPair、Hatch、TickRing、Viewfinder、Panel*、MediaCard、SectionTitle、RegistrationStrip 等） | 生成类型仍以 `$props` 为主，普遍缺 `data-*`/原生元素属性；19:12 重生成删除了 11 个改由 SFC 自导出的 Props 别名（Badge、GhostText、PlayMark、ProgressRing、RegistrationStrip、SectionTitle、TagPair、ToolbarGroup、ToolbarSeparator、ToolbarToggleGroup、Viewfinder） | 单组件可补 `extends HTMLAttributes` 或 `@vue-ignore`；合并后统一 `build:registry` |
| `src/components/index.ts` | 全局 | 索引为扫描生成；本轮多次重生成，需确认 SFC 自导出 Props 与 `export type *` 不重名、不漏导出 | 主智能体在合并后重生成并跑 typecheck |
| Reka UI 2.12.0 | TabList、TooltipProvider、Popover、DropdownMenu*、Drawer、DialogClose | 依赖内部 `activationMode` 字符串、`TooltipProviderContext` 可变对象、FocusScope 的 Tab 行为、`disabled` 传递语义、`DrawerRoot` 内嵌 `DialogRoot`；升级小版本可能静默失效 | 需要封装层兜底，不能只改组件局部 |
| 官方素材 / NOTICE | ItemCard、ItemTooltipCard、RoundedIconButton | 官方纹理、底边图、入口图标、75×75 PNG 不能随包复制，只能原创占位；RoundedIconButton 的 rem 尺寸还受根字号影响 | 合规边界，记录为有意差异 |
| 跨组件源码 | ItemIcon → ItemCard / ItemTooltipCard / ItemHoverCardLayer；Calendar → DateRangePicker；Button → DialogClose / Drawer；TopBar / NavAction；Tag → Stat / TagPair / Schedule / FileItem | 一个组件的行为改动会击穿另一组件的插槽/事件/样式契约；同一根因在多份报告重复出现 | 先修根组件，再回归下游；不要并行改同一链路 |
| `_tokens.scss` / `_mixins.scss` | GhostText、CornerBrackets、Slider | 令牌本轮基本未改；阻塞点不是令牌值，而是工具类与混入没有同步新变量（`--hatch-size`），以及 `:where` 降权后的级联顺序 | 与工具类批次一起处理 |

## 5. 去重后的修复批次建议

**批次 0 · 先止血（严重回归，4 个根因）**
1. ItemIcon：把 `imageSlot` 恢复三态（`props.imageSlot ?? Boolean(slots.image)`），或在 ItemCard / ItemTooltipCard 只在显式适配器时转发 `#image`；一次修根，回归 4 份报告。
2. Panel / List：把边框与分隔线移出 `:where()`，保留背景/文字的低特异性；不要靠改 reset 顺序。
3. DropdownMenuItem / DropdownMenuRadioItem：给 `isCE` 加本地类型断言，先恢复 `vue-tsc`。
4. 立刻跑 `npm run typecheck && npm test`，确认 S1–S4 与已知红灯（DataRow、ScheduleTrack、Tabs、Toolbar）全部转绿。

**批次 1 · 中等回归（按共享根因合并）**
- 交互/事件：Button loading 点击（连带 DialogClose/Drawer）、Tab/TabList 指针与受控选中、Toolbar `data-disabled` 契约与测试、Calendar 同段重复选择、Slider `valueCommitted`、RoundedSwitch 动态 disabled/required。
- 布局/样式：TagInput 行内对齐、Select/SelectItem 默认打开演示、CornerBrackets forced-colors、GhostText/Term 特异性、DropdownMenuRadioItem 高亮、Popover Shift+Tab、ContextMenu pointermove、Timeline `role=region`。
- 属性/路由：NavMenuItem 与 SideRailItem 的 RouterLink 属性转发、SideRailSub 展开态选择器。
- 同批同步测试：DataRow、ScheduleTrack、Tabs/TabList、Toolbar/ToolbarButton/ToolbarToggle。

**批次 2 · 阻塞型共享修复（主智能体统一做）**
- `_overlay-roots.scss`：Select 黄条、Popover 面板壳、ContextMenu 动效、DropdownMenu 强调条一次改完，组件侧删掉不命中的 scoped 重复规则。
- `utilities.scss`：CornerBrackets U1/U2、GhostText `--hatch-size` 同步。
- `web.ts`：原生入口专项（List/Timeline/TimelineItem/Stat/MediaCard/PanelBody/SectionTitle/EmptyState），先决定是否继续 light DOM；这是 8 个组件的共同根因。
- `props.ts` / `index.ts`：合并后统一 `build:registry`，核对 11 个自导出 Props 别名与 `data-*` 类型。

**批次 3 · 剩余严重/中等（单组件）**
- 严重/中等未闭合：ItemSlot 路由 href/禁用导航、Combobox 禁用清除、Input forced-colors、TableCell scoped 覆盖、SectionTitle 原生插槽、RoundedSelect 非模态 ARIA/required、TocItem RouterLink 点击、ItemHoverCard #1、FlyoutBarItem 禁用项可聚焦、ToolbarToggleGroup 禁用组聚焦。
- 每组件仍然只改自己的 `.vue` + demo/test；需要共享文件的转到批次 2。

**批次 4 · 轻微收尾**
- 按总表 REMAIN 逐项清理：类型面（`HTMLAttributes`/`data-*`）、测试护栏、演示行高/图标、空字符串与 null 边界、SSR/原生入口说明。
- 优先做“一处修多组件”的：Tag 行高/Token、Props 类型生成、演示站行高。

**批次 5 · 验收**
- `build:registry` → `typecheck` → `test` → `build`。
- 重点截图：ItemCard/ItemTooltipCard 默认图标、Panel 描边、List plain 分隔线、Select 组件墙滚动锁、Popover/ContextMenu 进出场、TagInput md/lg、Timeline 原生入口、CornerBrackets 高对比。

## 6. 备注

- 21 个组件已清零：Badge、CompletionBanner、Loader、Progress、ProgressRing、RecIndicator、Skeleton、Spinner、SplashScreen、Field、SelectSeparator、Dialog、Drawer、DropdownMenuGroup、DropdownMenuSeparator、DashIndicator、Step、Steps、TableRow（R1 清零，跨报告残余另记）、ToolbarSeparator、TabPanel（REMAIN 0，但 TabPanel 无回归）。
- 报告中的“建议”“验证缺口”被计入 REMAIN，因此 335 不等于 335 个用户可见缺陷；真正需要优先处理的是第 2 节回归与第 3 节中标“中等/严重”的 R1 项。
- 本轮只读：未修改项目代码、未运行构建/测试/浏览器、未 commit。
