# [0.4.0](https://github.com/missionhub-oss/endfield-ui/compare/v0.3.0...v0.4.0) (2026-12-26)


### Bug Fixes

* **overlay:** keep Popover and DropdownMenu renderable on the server ([5dc9408](https://github.com/missionhub-oss/endfield-ui/commit/5dc940817b415eac7df4f555a9773eb729ceeb0f))


### Features

* **components:** add FilterBar and EntryCard, tab counts, inline select labels and xl drawer ([7fbe54c](https://github.com/missionhub-oss/endfield-ui/commit/7fbe54c248b8a8e2a6ba3bfb23755739c8838e29))

# [0.3.0](https://github.com/missionhub-oss/endfield-ui/compare/v0.2.1...v0.3.0) (2026-12-10)


### Features

* **components:** add Prose, ThemeSwitch, HeroBackdrop, PerspectiveStage and frosted TopBar ([c159006](https://github.com/missionhub-oss/endfield-ui/commit/c1590067e8d449f9ee65357963675820e7e145fb)), closes [#656565](https://github.com/missionhub-oss/endfield-ui/issues/656565)

## [0.2.1](https://github.com/missionhub-oss/endfield-ui/compare/v0.2.0...v0.2.1) (2026-12-06)


### Bug Fixes

* **playground:** square scrollbar thumbs and rail line to match ScrollArea ([c59871b](https://github.com/missionhub-oss/endfield-ui/commit/c59871b4c76f751314f646e72040dff8acff6c87))

# [0.2.0](https://github.com/missionhub-oss/endfield-ui/compare/v0.1.3...v0.2.0) (2026-12-06)


### Features

* **playground:** style global scrollbars after ScrollArea across demo pages ([99e3621](https://github.com/missionhub-oss/endfield-ui/commit/99e36216f0d3f211ce4fe69bbb811bd83abb08f2))

## [0.1.3](https://github.com/missionhub-oss/endfield-ui/compare/v0.1.2...v0.1.3) (2026-12-06)


### Bug Fixes

* **image-viewer:** keep native slot nodes typed and cover select item states ([0111423](https://github.com/missionhub-oss/endfield-ui/commit/01114231206220ab0e29da44ea1417c9805028e7))
* **image-viewer:** match navigation cursor and cover controlled regressions ([53b56f3](https://github.com/missionhub-oss/endfield-ui/commit/53b56f38e4e27e61efccba2cf6e0cc2976d9f4d6))
* **image-viewer:** project native default content into both thumbnail and stage ([3dc7530](https://github.com/missionhub-oss/endfield-ui/commit/3dc7530547c348d85466618d9050e22f89c9537b))
* **parity:** close R3 audit gaps across 160 components ([3f3b635](https://github.com/missionhub-oss/endfield-ui/commit/3f3b6351bcdce02381b7a49f0df1b94b33623c2f))
* **select:** isolate typeahead buffer per instance and finish popover focus model ([c6c401e](https://github.com/missionhub-oss/endfield-ui/commit/c6c401e263b6ebee2599a7f84984212a51849696))
* **web:** bridge native compound components across custom element boundaries ([7afed65](https://github.com/missionhub-oss/endfield-ui/commit/7afed653c31a4be97c4015d01f29724a63152118))

## [0.1.2](https://github.com/kernel4632/endfield-ui/compare/v0.1.1...v0.1.2) (2026-12-04)


### Bug Fixes

* **parity:** align component behavior with reference and clear R2 regressions ([f82a3e6](https://github.com/kernel4632/endfield-ui/commit/f82a3e6cb06c927915cd66c302820e431fe3dbce))

## [0.1.1](https://github.com/kernel4632/endfield-ui/compare/v0.1.0...v0.1.1) (2026-12-04)


### Bug Fixes

* **pkg:** 修正作者元数据 ([b71f63d](https://github.com/kernel4632/endfield-ui/commit/b71f63d0ff9339f308ebc52d5f81f59de151ba1e))

# 更新记录

## 0.1.0 — 2026-12-04

首个完整版本：终末地风格 Vue 3 + TypeScript + SCSS 组件库，附原生 Web Components 入口。

### 组件

- 操作：Button、ButtonGroup、IconButton、Spinner
- 表单：Field、Input、Textarea、Checkbox、Radio、RadioGroup、Switch、
  SegmentedControl、Segment、Select、Combobox、TagInput、OtpInput、
  DatePicker、DateRangePicker、Calendar、FileUpload、FileItem、
  Stepper、Slider、FilterChip、ResourceChip
- 反馈：Alert、ToastProvider / useToast、Badge、Progress、ProgressRing、
  Skeleton、EmptyState、Loader、SplashScreen、CompletionBanner、
  RecIndicator、Countdown
- 浮层：Tooltip、TooltipProvider、Popover、PopoverClose、HoverCard、Dialog、
  DialogClose、Drawer、DropdownMenu（含全部子项）、ContextMenu、FlyoutBar
- 展示：Table（含子组件）、Stat、RollingNumber、Sparkline、DataRow、
  DataRowList、List、ListRow、Accordion、ScrollArea、MediaCard、PlayButton、
  PlayMark、Carousel、ImageViewer、ItemSlot、ItemGrid、Avatar、AvatarSwitcher、
  Timeline、Schedule、Term、Marquee、ScrollHint、Panel、Toolbar、Tabs、Kbd、
  Tag、TagPair
- 导航：SideRail（含二级）、TopBar、NavMenu、NavAction、PageHeader、
  Breadcrumb、Pagination、Navigator、DashIndicator、Steps、Toc、BackToTop
- 母题：CornerBrackets、Viewfinder、GhostText、Hatch、HazardStripe、Texture、
  RegistrationStrip、TickRing、SectionTitle、BracketTitle
- Game：AnimatedDialog、RoundedSelect、RoundedButton、RoundedIconButton、
  RoundedToggle、RoundedSwitch、BannerAlert、FullWidthAlert、ItemCard、
  ItemIcon、ItemTooltipCard、ItemHoverCard、ItemHoverCardLayer、
  EndfieldSplashScreen（独立入口，无官方素材）

### 能力

- 亮 / 暗 / 反色主题，`data-theme` 写在任意容器上即可局部切换
- 信号黄可整体替换为自定义强调色
- 设计令牌、母题工具类可脱离组件单独使用
- 原生 `<ef-*>` 自定义元素（light DOM），一个 `web.js` 即可在静态页面使用
- 键盘、焦点环、读屏名称、`forced-colors`、`prefers-reduced-motion`
- 每个组件一份演示与行为测试；索引由脚本扫描生成
- 全部组件拼贴墙：`/playground/all.html`

### 说明

- 不包含《终末地》官方图片、Logo、立绘、字体；Game 组件用原创占位。
