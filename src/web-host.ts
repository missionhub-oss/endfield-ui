/*
 * 原生自定义元素的宿主策略：把每个 <ef-*> 当成“真元素”，而不是一层透明包装。
 *
 * 四件事：
 *   1. 宿主盒：块级组件默认 block，表格/网格结构件用 contents，让内层元素
 *      直接成为 table / grid / flex 的项（否则宿主 inline 盒子会把布局挤断）。
 *   2. 注册顺序：customElements.define 会立刻升级页面里已有的同名元素。
 *      父元素若晚一步定义，子元素就先各自挂载、拿不到父级 provide。
 *      所以按“父先子后”的深度排序注册（见 registrationOrder）。
 *   3. 上下文桥：每个自定义元素是独立 Vue app，子元素默认只继承父元素
 *      根实例的 provides；Accordion / Tabs 的 Reka Root 在父组件内部 provide，
 *      这里把父元素整棵组件树的 provides 串成原型链再交给子元素。
 *   4. Teleport 目标：Reka 的 Portal 只把目标登记在“正在渲染的组件是 CE 根”
 *      这条路径上；浮层内容落在子组件里，目标没登记，light DOM 的 <slot>
 *      出口就找不到。挂载后扫一遍 Teleport vnode，把真实目标补进宿主。
 *
 * 宿主样式由 defineEndfieldElements(prefix) 统一注入一份，不用内联样式：
 * 内联样式会盖住使用方的 class，而元素选择器的特异性最低，使用方永远能覆盖。
 *
 * 只由 src/web.ts 使用；Vue 入口完全不走这里。
 */
import type { ComponentInternalInstance, VNode } from "vue";

/** 组件名 -> 宿主 display。没列的保持浏览器默认，避免误伤行内组件。 */
const HOST_DISPLAY: Record<string, string> = {
  /* 块级容器：内层根是块，宿主 inline 会多出行盒和双份内外边距 */
  Panel: "block",
  PanelBody: "block",
  PanelHeader: "block",
  PanelRows: "block",
  PanelRow: "block",
  Toc: "block",
  TocItem: "block",
  ItemGrid: "block",
  ItemSlot: "block",
  GhostText: "block",
  SectionTitle: "block",
  MediaCard: "block",
  AvatarSwitcher: "block",
  ProgressRing: "inline-flex",
  RecIndicator: "inline-flex",
  ScrollHint: "inline-flex",
  Countdown: "inline-flex",
  SplashScreen: "block",
  DatePicker: "block",
  DateRangePicker: "block",
  SegmentedControl: "block",
  Segment: "block",
  Field: "block",
  Calendar: "block",
  ItemCard: "block",
  ItemHoverCard: "block",
  ItemIcon: "block",
  Kbd: "inline-flex",
  RoundedIconButton: "inline-block",
  RoundedSelect: "block",
  RoundedSwitch: "block",
  EndfieldSplashScreen: "block",
  CornerBrackets: "block",
  RegistrationStrip: "block",
  TickRing: "block",
  Viewfinder: "block",
  Texture: "block",
  NavAction: "block",
  Pagination: "block",
  SideRailSub: "block",
  SideRailSubItem: "block",
  Steps: "block",
  TopBar: "block",
  Schedule: "block",
  PlayButton: "inline-block",
  PlayMark: "inline-block",
  Spinner: "inline-flex",
  Table: "block",
  DataRowList: "block",

  /*
   * 结构件：宿主不能参与盒模型，否则 tbody > ef-table-row > tr、
   * ul > ef-schedule-item > li、grid > ef-data-row > div 都多一层。
   */
  TableBody: "contents",
  TableHead: "contents",
  TableRow: "contents",
  TableCell: "contents",
  TableHeaderCell: "contents",
  DataRow: "contents",
  ScheduleItem: "contents",
  ScheduleTrack: "contents",
  ListRow: "contents",
  BreadcrumbItem: "contents",
  Step: "contents",
  NavMenuItem: "contents",
  DropdownMenuItem: "contents",
  DropdownMenuCheckboxItem: "contents",
  DropdownMenuRadioItem: "contents",
  DropdownMenuGroup: "contents",
  DropdownMenuSeparator: "contents",
  SelectGroup: "contents",
  SelectItem: "contents",
  SelectSeparator: "contents",
  Radio: "contents",
  Checkbox: "contents",
};

/** 装饰层：宿主本身不该接鼠标，否则会挡住父级工具条 / 卡片的空白区。 */
const HOST_POINTER_NONE = new Set(["Hatch"]);

/*
 * 注册深度：数字小的先注册。
 *
 * 为什么必须排：customElements.define 会同步升级页面里已经存在的元素。
 * 页面里 <ef-accordion><ef-accordion-item> 两个标签都未知时，先定义 item
 * 会让 item 立刻挂载，它的 setup 里 inject 找不到还在定义队列里的父级。
 *
 * 只给“有子组件、且子组件要读父级 provide / DOM 位置”的组件排深度；
 * 其余默认 0，相对顺序保持原索引里的字母序。
 */
const REGISTRATION_DEPTH: Record<string, number> = {
  /* Field 必须早于所有控件：控件 setup 时要读 Field 的上下文 */
  Field: -3,
  /* Provider 必须早于消费者 */
  TooltipProvider: -2,

  /* 一级组合根 */
  Accordion: -1,
  Tabs: -1,
  Table: -1,
  Toolbar: -1,
  DropdownMenu: -1,
  ContextMenu: -1,
  Dialog: -1,
  Drawer: -1,
  Popover: -1,
  HoverCard: -1,
  Tooltip: -1,
  Carousel: -1,
  Schedule: -1,
  ImageViewer: -1,
  Toc: -1,
  AvatarSwitcher: -1,
  RadioGroup: -1,
  Steps: -1,
  SideRail: -1,
  NavMenu: -1,
  Select: -1,
  List: -1,
  PanelRows: -1,
  Breadcrumb: -1,
  FlyoutBar: -1,
  TagPair: -1,
  DataRowList: -1,
  AnimatedDialog: -1,
  BannerAlert: -1,
  FullWidthAlert: -1,
  EndfieldSplashScreen: -1,
  TopBar: -1,
  NavAction: -1,

  /* 二级：本身是容器，同时属于上面某个根 */
  TableBody: 1,
  TableHead: 1,
  TableRow: 2,
  TableCell: 3,
  TableHeaderCell: 3,
  ScheduleTrack: 1,
  ScheduleItem: 2,
  SideRailSub: 1,
  SideRailSubItem: 2,
  ToolbarGroup: 1,
  ToolbarToggleGroup: 1,
  ToolbarToggle: 2,
  DropdownMenuGroup: 1,
  DropdownMenuRadioGroup: 1,
  DropdownMenuSub: 1,
  DropdownMenuItem: 2,
  DropdownMenuCheckboxItem: 2,
  DropdownMenuRadioItem: 2,
  DropdownMenuSeparator: 2,
  SelectGroup: 1,
  SelectItem: 2,
  SelectSeparator: 2,
  TabList: 1,
  TabPanel: 2,
  Tab: 2,
  AccordionItem: 1,
  BreadcrumbItem: 1,
  MenuItem: 1,
  DataRow: 1,
  ImageViewerItem: 1,
  TocItem: 1,
  AvatarSwitcherItem: 1,
  Radio: 2,
  Checkbox: 0,
  Step: 1,
  ListRow: 1,
  PanelRow: 1,
  NavMenuItem: 1,
  FlyoutBarItem: 1,
  CarouselSlide: 1,
  DialogClose: 2,
  PopoverClose: 2,
  Tag: 0,
};

/** 按父先子后的深度稳定排序；未知组件深度 0。 */
export function registrationOrder<T extends { name: string }>(items: T[]): T[] {
  return items
    .map((item, index) => ({
      item,
      index,
      depth: REGISTRATION_DEPTH[item.name] ?? 0,
    }))
    .sort((a, b) => a.depth - b.depth || a.index - b.index)
    .map((entry) => entry.item);
}

function rule(selector: string, body: string): string {
  return `${selector} { ${body} }\n`;
}

/**
 * 生成这一份宿主样式。只写元素选择器，特异性 0,0,1：
 * 使用方写 `.my-panel { display: flex }` 就能盖掉。
 */
export function hostStyleText(prefix: string): string {
  let css = "";
  for (const [name, display] of Object.entries(HOST_DISPLAY)) {
    css += rule(`${prefix}-${kebab(name)}`, `display: ${display};`);
  }
  for (const name of HOST_POINTER_NONE) {
    css += rule(`${prefix}-${kebab(name)}`, "pointer-events: none;");
  }
  return css;
}

const STYLE_MARK = "data-ef-host-style";

/** 把宿主样式插进文档一次；重复调用不会插第二份。 */
export function installHostStyles(prefix: string): void {
  if (typeof document === "undefined") return;
  const mark = `${STYLE_MARK}="${prefix}"`;
  if (document.head.querySelector(`style[${mark}]`)) return;
  const style = document.createElement("style");
  style.setAttribute(STYLE_MARK, prefix);
  style.textContent = hostStyleText(prefix);
  document.head.appendChild(style);
}

function kebab(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
}

/** Vue 的 vnode / instance 内部字段，公开类型里没有但运行时一定有。 */
type VNodeInternals = VNode & {
  component?: ComponentInternalInstance | null;
  suspense?: { activeBranch?: VNode | null } | null;
  ssContent?: VNode | null;
  type: VNode["type"] & { __isTeleport?: boolean };
};

type InstanceInternals = ComponentInternalInstance & {
  provides: Record<PropertyKey, unknown>;
  subTree: VNode | null;
};

function visitChildren(vnode: VNodeInternals, visit: (child: VNodeInternals) => void) {
  const children = vnode.children;
  if (Array.isArray(children)) {
    for (const child of children) {
      if (child && typeof child === "object") visit(child as VNodeInternals);
    }
    return;
  }
  /* 具名插槽对象：{ default: [...], header: [...] } */
  if (children && typeof children === "object") {
    for (const value of Object.values(children as Record<string, unknown>)) {
      if (Array.isArray(value)) {
        for (const child of value) {
          if (child && typeof child === "object") visit(child as VNodeInternals);
        }
      }
    }
  }
}

function walkVNode(
  vnode: VNode | null | undefined,
  visit: (vnode: VNodeInternals) => void,
) {
  if (!vnode || typeof vnode !== "object") return;
  const node = vnode as VNodeInternals;
  visit(node);
  if (node.component) {
    walkInstance(node.component, visit);
    return;
  }
  if (node.suspense?.activeBranch) {
    walkVNode(node.suspense.activeBranch, visit);
  }
  if (node.ssContent) walkVNode(node.ssContent, visit);
  visitChildren(node, (child) => walkVNode(child, visit));
}

function walkInstance(
  instance: ComponentInternalInstance,
  visit: (vnode: VNodeInternals) => void,
) {
  walkVNode((instance as InstanceInternals).subTree, visit);
}

/**
 * 父元素整棵树里所有组件 instance 的 provides，由浅到深串成一条原型链。
 * 深层覆盖浅层：离使用处最近的 provider 胜出，和同一棵树里的 inject 一致。
 */
function deepProvides(root: ComponentInternalInstance): Record<PropertyKey, unknown> {
  const instances: ComponentInternalInstance[] = [];
  walkInstance(root, (vnode) => {
    if (vnode.component) instances.push(vnode.component);
  });

  let chain = (root as InstanceInternals).provides;
  for (const instance of instances) {
    if (instance === root) continue;
    const layer: Record<PropertyKey, unknown> = Object.create(chain);
    for (const key of Reflect.ownKeys((instance as InstanceInternals).provides)) {
      layer[key] = (instance as InstanceInternals).provides[key];
    }
    chain = layer;
  }
  return chain;
}

/** 收集这棵树里所有 Teleport 已经解析出的真实目标。 */
function teleportTargets(root: ComponentInternalInstance): Element[] {
  const targets: Element[] = [];
  walkInstance(root, (vnode) => {
    if (!vnode.type || !vnode.type.__isTeleport) return;
    /* Vue 把解析后的目标写在 vnode.target 上（mountToTarget 里赋值） */
    const direct = (vnode as VNodeInternals & { target?: unknown }).target;
    if (direct instanceof Element) targets.push(direct);
  });
  return targets;
}

/*
 * 浮层面板根的类名：都被 Teleport 到 body 附近，外面可能还套着 Reka 的
 * Popper wrapper（`div` 无类名），所以按后代查找而不是直接子元素。
 */
const OVERLAY_ROOT_SELECTOR = [
  ".ef-menu",
  ".ef-popover",
  ".ef-hover-card",
  ".ef-tooltip",
  ".ef-select__panel",
  ".ef-combobox__panel",
  ".ef-flyout",
  ".ef-dialog",
  ".ef-drawer",
].join(",");

/**
 * 找出这次渲染里属于本组件、尚未填充的 `<slot>` 出口。
 *
 * 为什么要全局扫：面板被 Teleport 到 body 后，Vue 的 `_getSlots()` 只查宿主
 * 和 `_teleportTargets`；而 Reka 的 Portal 是普通组件包了一层 `<Teleport>`，
 * 目标登记不进宿主。于是面板里的 `<slot>` 就留在原地、内容永远不填。
 *
 * 归属判断必须严，否则会把表格/列表结构里的 `<slot>` 或别的组件的面板当成
 * 自己的，轻则内容错位、重则抛 HierarchyRequestError：
 *   - 只处理 DIALOG/菜单类面板根里的出口；
 *   - 出口元素必须带本组件的 scope 标记。`<slot>` 由组件模板渲染，一定有
 *     `data-v-xxxx`；别的组件的面板带的是它自己的 scope。
 *   - 宿主自己的 `<slot>` 交给 Vue 的 `_renderSlots`，这里不重复处理。
 */
function pendingOverlaySlots(
  host: Element,
  scopeId: string | undefined,
): Element[] {
  if (!scopeId) return [];
  const doc = host.ownerDocument;
  if (!doc?.body) return [];

  const found = new Set<Element>();
  for (const root of doc.body.querySelectorAll(OVERLAY_ROOT_SELECTOR)) {
    if (host.contains(root)) continue;
    for (const slot of root.querySelectorAll("slot")) {
      /* 只认本组件模板渲染出来的出口 */
      if (slot.hasAttribute(scopeId)) found.add(slot);
    }
  }
  return Array.from(found);
}

/**
 * 只留在宿主上的属性。
 *
 * 这些是“元素身份 / 外部样式钩子”，用户写它是冲着 <ef-*> 本身来的：
 * 复制到内层会造成重复 id、两个 Tab 停靠点、双层原生 tooltip 或双重内边距。
 * data-* / aria-* 不在此列：内层是真正承载语义的元素，必须拿到原名。
 */
const HOST_ONLY_ATTRS = new Set([
  "id",
  "slot",
  "title",
  "part",
  "exportparts",
  "is",
  "nonce",
  "lang",
  "dir",
  "translate",
  "draggable",
  "spellcheck",
  "autocapitalize",
  "inputmode",
  "enterkeyhint",
  "accesskey",
  "contenteditable",
  "hidden",
  "inert",
  "popover",
  "tabindex",
]);

/** 和 Vue 的 camelize 一致：只用于跟声明的 prop 名比对。 */
function camelize(name: string): string {
  return name.replace(/-(\w)/g, (_, char: string) => char.toUpperCase());
}

/** Vue 的 VueElement 内部接口；这里只列出要补的几项。 */
export interface VueElementInternals {
  _app?: { _context: { provides: Record<PropertyKey, unknown> } } | null;
  _instance?: ComponentInternalInstance | null;
  _def?: { props?: unknown; __scopeId?: string };
  _props: Record<string, unknown>;
  _slots?: Record<string, Node[]>;
  _teleportTargets?: Set<Element>;
  /** Vue 的插槽重投；light DOM 下补 Teleport 目标后要再调一次。 */
  _renderSlots(): void;
  /** Vue 建立父子上下文；原生入口需要在此基础上串整棵树的 provides。 */
  _inheritParentContext(parent?: unknown): void;
  /** Vue 把宿主 attribute 读进 _props；非 prop 属性要保留原名。 */
  _setAttr(key: string): void;
  /** 写一个 prop 值；shouldReflect 为 false 时不回写宿主。 */
  _setProp(
    key: string,
    value: unknown,
    shouldReflect?: boolean,
    shouldUpdate?: boolean,
  ): void;
}

type VueElementClass = new (
  initialProps?: Record<string, unknown>,
) => HTMLElement &
  VueElementInternals & {
    connectedCallback?(): void;
    disconnectedCallback?(): void;
  };

/**
 * 把 defineCustomElement 产出的类再包一层，补上上下文与 Teleport 目标。
 * 构造签名完全沿用 Vue 的：customElements 升级时不带参数也要能构造。
 */
export function withHostBridge<T extends CustomElementConstructor>(
  Base: T,
): T {
  const Parent = Base as unknown as VueElementClass;

  class EndfieldElement extends Parent {
    /** 防重入标记：重投插槽会再次进 _renderSlots。 */
    _efBridgingSlots = false;
    /** 盯 body 下浮层面板的观察器；没有浮层时为空。 */
    _efOverlayObserver?: MutationObserver;

    constructor(initialProps?: Record<string, unknown>) {
      super(initialProps);
    }

    override connectedCallback() {
      super.connectedCallback?.();
      /* 面板可能在首帧之后才 Teleport 到 body */
      queueMicrotask(() => this._efWatchOverlays());
    }

    override disconnectedCallback() {
      this._efDisconnectOverlayObserver();
      super.disconnectedCallback?.();
    }

    /**
     * Vue 的 _setAttr 会把宿主 attribute 名 camelize 后塞进 _props，
     * data-* / 多词 aria-* 就变成 datatestid / arialabelledby 落到内层。
     * 这里把不是已声明 prop、也不是内部标记的名字还原成原文。
     */
    override _setAttr(key: string) {
      super._setAttr(key);
      if (key.startsWith("data-v-")) return;
      const declared = this._def?.props;
      const names =
        declared && !Array.isArray(declared)
          ? Object.keys(declared as Record<string, unknown>)
          : [];
      const camel = camelize(key);
      /* 组件自己声明的 prop 照常走 props，不做任何改写 */
      if (names.includes(key) || names.includes(camel)) return;

      if (HOST_ONLY_ATTRS.has(key)) {
        /* 元素身份 / 外部钩子只留宿主，不参与内层渲染 */
        delete this._props[camel];
        if (camel !== key) delete this._props[key];
        return;
      }
      if (this._props[camel] === undefined) return;
      /* 其余非 prop 属性用回原文：data-testid 不该变成 datatestid */
      this._props[key] = this._props[camel];
      if (camel !== key) delete this._props[camel];
    }

    override _inheritParentContext(parent?: unknown) {
      super._inheritParentContext(parent);
      /* _inheritParentContext 在 app.mount 之前就会调一次，此时 _instance 还没建 */
      if (!this._app || !parent) return;
      const parentInstance = (parent as HTMLElement & VueElementInternals)
        ._instance;
      if (!parentInstance) return;
      /* 父级根实例的 provides 只是第一层；Reka Root 在子组件里 provide */
      Object.setPrototypeOf(
        this._app._context.provides,
        deepProvides(parentInstance),
      );
    }

    /**
     * Vue 的 _renderSlots 只查宿主和 `_teleportTargets`。Teleport 到 body 的
     * 浮层面板根不是 VueElement，目标登记不进来，面板里的 <slot> 就一直空着。
     *
     * 面板是异步挂载的（Reka 的 Presence + 动态 import），首帧时还不存在，
     * 所以这里只做“宿主自身”的常规重投；面板由面板根自己的观察器补。
     */
    override _renderSlots() {
      super._renderSlots();
      if (this._efBridgingSlots) return;
      this._efBridgingSlots = true;
      try {
        this._efFillOverlaySlots();
      } finally {
        this._efBridgingSlots = false;
      }
    }

    /**
     * 观察 body 下的浮层面板：面板出现或被重新创建时，把 `_slots` 里的节点
     * 搬进它尚未填充的 `<slot>` 出口。
     *
     * 为什么必须观察：面板在首帧之后才被 Teleport 到 body，且每次开合都是
     * 新节点；Vue 不会为它再跑一次插槽重投。
     */
    _efWatchOverlays() {
      if (this._efOverlayObserver || typeof MutationObserver === "undefined") {
        return;
      }
      const doc = this.ownerDocument;
      if (!doc?.body) return;

      this._efOverlayObserver = new MutationObserver(() => {
        if (this._efBridgingSlots) return;
        this._efBridgingSlots = true;
        try {
          this._efFillOverlaySlots();
        } finally {
          this._efBridgingSlots = false;
        }
      });
      this._efOverlayObserver.observe(doc.body, {
        childList: true,
        subtree: true,
      });
      /* 首帧已经渲染好的面板（defaultOpen / 强制 open）也补一次 */
      this._efFillOverlaySlots();
    }

    _efDisconnectOverlayObserver() {
      this._efOverlayObserver?.disconnect();
      this._efOverlayObserver = undefined;
    }

    /**
     * 把 `_slots` 里的节点搬进浮层面板中尚未填充的 `<slot>`。
     *
     * 只处理“宿主真有这个插槽内容”的出口：`slots[name]` 不存在就跳过，
     * 绝不会去动别的组件的面板或结构里的 `<slot>`。插入前还要确认节点
     * 目前没有挂在别处，避免同一节点出现两次。
     */
    _efFillOverlaySlots() {
      const slots = this._slots;
      if (!slots) return;
      const scopeId =
        (this._instance?.type as { __scopeId?: string } | undefined)
          ?.__scopeId ?? this._def?.__scopeId;
      if (!scopeId) return;

      for (const slot of pendingOverlaySlots(this, scopeId)) {
        const name = slot.getAttribute("name") || "default";
        /* 关键：宿主没有这个插槽内容，就不是本组件的出口 */
        const content = slots[name];
        const parent = slot.parentNode;
        if (!content || content.length === 0 || !parent) continue;
        /* 面板重渲染后出口会换新节点，已填过的旧出口已不在文档里 */
        if (slot.childNodes.length > 0) continue;
        /*
         * 节点可能已被 Vue 挂到别处：搬之前先摘下来，否则会抛
         * HierarchyRequestError（同一节点不能同时出现在两处）。
         */
        if (content.some((node) => node.isConnected && node.parentNode !== slot)) {
          continue;
        }

        for (const node of content) {
          if (node.parentNode && node.parentNode !== parent) {
            node.parentNode.removeChild(node);
          }
          if (scopeId && node.nodeType === 1) {
            const element = node as Element;
            element.setAttribute(`${scopeId}-s`, "");
            for (const child of element.querySelectorAll("*")) {
              child.setAttribute(`${scopeId}-s`, "");
            }
          }
          parent.insertBefore(node, slot);
        }
        parent.removeChild(slot);
      }
    }
  }

  return EndfieldElement as unknown as T;
}
