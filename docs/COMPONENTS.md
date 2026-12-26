# 组件清单

`src/components` 下平铺的 `.vue` 就是全部组件；`src/components/index.ts` 由脚本扫描生成。
Game 组件在 `src/components/game/`，从 `endfield-ui/game` 独立入口导出。

## 操作

Button、ButtonGroup、IconButton、Spinner、ThemeSwitch

## 表单

Field、Input、Textarea、Checkbox、Radio、RadioGroup、Switch、SegmentedControl、Segment、
Select、SelectItem、SelectGroup、SelectSeparator、Combobox、TagInput、OtpInput、
DatePicker、DateRangePicker、Calendar、FileUpload、FileItem、Stepper、Slider、
FilterChip、FilterBar、ResourceChip

## 反馈

Alert、ToastProvider、Badge、Progress、ProgressRing、Skeleton、EmptyState、Loader、
SplashScreen、CompletionBanner、RecIndicator、Countdown

## 浮层

Tooltip、TooltipProvider、Popover、PopoverClose、HoverCard、Dialog、DialogClose、Drawer、
DropdownMenu、DropdownMenuItem、DropdownMenuGroup、DropdownMenuSeparator、
DropdownMenuCheckboxItem、DropdownMenuRadioGroup、DropdownMenuRadioItem、DropdownMenuSub、
ContextMenu、FlyoutBar、FlyoutBarItem

## 展示

Table、TableHead、TableBody、TableRow、TableHeaderCell、TableCell、TableExpander、
Stat、RollingNumber、Sparkline、DataRow、DataRowList、List、ListRow、Accordion、
AccordionItem、ScrollArea、MediaCard、EntryCard、PlayButton、PlayMark、Carousel、CarouselSlide、
ImageViewer、ImageViewerItem、ItemSlot、ItemGrid、Avatar、AvatarSwitcher、
AvatarSwitcherItem、Timeline、TimelineItem、Schedule、ScheduleItem、ScheduleTrack、
Term、Marquee、ScrollHint、Panel、PanelHeader、PanelBody、PanelRow、PanelRows、
Toolbar、ToolbarButton、ToolbarGroup、ToolbarSeparator、ToolbarToggle、ToolbarToggleGroup、
Tabs、Tab、TabList、TabPanel、Kbd、Tag、TagPair、Prose

## 导航

SideRail、SideRailGroup、SideRailItem、SideRailSub、SideRailSubItem、TopBar、NavMenu、
NavMenuItem、NavAction、PageHeader、PageHeaderBack、Breadcrumb、BreadcrumbItem、Pagination、
Navigator、DashIndicator、Steps、Step、Toc、TocItem、BackToTop

## 母题

CornerBrackets、Viewfinder、GhostText、Hatch、HazardStripe、Texture、RegistrationStrip、
TickRing、SectionTitle、BracketTitle、HeroBackdrop、PerspectiveStage

## Game

AnimatedDialog、RoundedSelect、RoundedButton、RoundedIconButton、RoundedToggle、
RoundedSwitch、BannerAlert、FullWidthAlert、ItemCard、ItemIcon、ItemTooltipCard、
ItemHoverCard、ItemHoverCardLayer、EndfieldSplashScreen

## 公开辅助导出

- `useTheme`、`useControllableState`
- `useFieldContext`、`useFieldControl`
- `useInView`、`useReducedMotion`、`usePortalScope`
- `useToast`
- `cn`、`date`、`file`
- 组件的 `*Props` 类型（`scripts/build-proptypes.mjs` 自动生成）
- `sparklinePath`、`nextSlotIndex`、`initialsOf`
