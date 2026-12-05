<script lang="ts">
import type { Component, VNodeChild } from "vue";

export type ListRowSize = "sm" | "md";

/* 这些 DOM 属性属于行容器本身；to、replace 等路由属性交给可点元素 */
const ROOT_ATTRS = new Set<string>([
  "accesskey", "autocapitalize", "autofocus", "contenteditable", "dir",
  "draggable", "enterkeyhint", "exportparts", "hidden", "id", "inert",
  "inputmode", "is", "itemid", "itemprop", "itemref", "itemscope", "itemtype",
  "lang", "nonce", "part", "popover", "role", "slot", "spellcheck", "tabindex",
  "title", "translate", "writingsuggestions",
]);

const isRootAttr = (name: string) =>
  // RouterLink 的 prop 恰好也是 aria- 开头，但它属于链接组件
  name !== "aria-current-value" &&
  (name === "class" ||
    name === "style" ||
    name.startsWith("data-") ||
    name.startsWith("aria-") ||
    name.startsWith("on") ||
    ROOT_ATTRS.has(name));
</script>

<script setup lang="ts">
/*
 * 一行一个条目。整行可点时只有一个可点击元素，不要在里面再嵌按钮。
 *
 * 用法：
 *   <ListRow end="42.5 m">管廊北段</ListRow>
 *   <ListRow selected end="118.0 m" @click="…">第三岩层</ListRow>
 *   <ListRow href="#north" end="42.5 m" description="// 采样">管廊北段</ListRow>
 *   <ListRow :as="RouterLink" to="/records/7" end="2026.10.05">排水泵检修记录</ListRow>
 *   <ListRow completed end="2026.10.05">校准传感器</ListRow>
 *   <ListRow completed end="2026.10.05">
 *     校准传感器
 *     <template #completed-word><b>CLEAR</b></template>
 *   </ListRow>
 *
 * 左缘的黄条只表示“选中”，不要拿它表示类目。
 * 行带的选中是整行换主题：深色行变成白底墨字。
 * 只有图标、没有可见文字的 as 链接，用 control-attrs 给链接补可访问名：
 *   <ListRow :as="RouterLink" to="/x" :control-attrs="{ 'aria-label': '打开记录' }">
 *     <Icon name="record" />
 *   </ListRow>
 */
import {
  computed,
  defineComponent,
  inject,
  ref,
  useAttrs,
  type PropType,
} from "vue";
import GhostText from "../motif/GhostText.vue";
import { listVariantKey, type ListVariant } from "./List.vue";

/* class / style 与 DOM 属性留在 <li>；链接/按钮行只把路由属性交给那个元素 */
defineOptions({ inheritAttrs: false });

/*
 * 运行时 props 用本地类型，不 extends 导入的原生属性接口：
 * 那种 extends + 自有字段的写法会让 Vue 编译器整段丢掉运行时声明
 * （Spinner / Tab 踩过），props 永远取到 undefined。原生属性继续走 attrs。
 */
type ListRowOwnProps = {
  /** 行首：图标、日期块、缩略图；#start 优先。 */
  start?: string | number;
  /** 行尾：数值或状态，右对齐、等宽；#end 优先。 */
  end?: string | number;
  /** 标题下的一行次要说明；#description 优先。 */
  description?: string | number;
  /** 选中：浅灰底 + 左缘黄条 + 标题加粗；行带里整行反转。 */
  selected?: boolean;
  /** 已完成：整行降一档对比，行尾前多一个低对比的描边词。 */
  completed?: boolean;
  /**
   * 完成态的描边词，默认 DONE；传 null 去掉。
   * 可以传节点（图标、局部样式文字）；#completed-word 插槽优先。
   * 原生入口传不了节点，用 #completed-word 插槽。
   */
  completedWord?: VNodeChild;
  /** 40px 或 48px 行高。 */
  size?: ListRowSize;
  /** 传了就整行渲染成链接。 */
  href?: string;
  target?: string;
  rel?: string;
  /** 用这个元素代替 <a>（路由库的链接组件）。 */
  as?: string | Component;
  /** 传了（且没有链接）就整行渲染成按钮。 */
  onClick?: (event: MouseEvent) => void;
  disabled?: boolean;
  /**
   * 直接落到链接/按钮自己的属性：aria-label、aria-current、role、tabindex、data-* 等。
   * 参考里 render 元素自身写的属性优先，这里同样压过内部推导；
   * class / style 会和控件自己的类合并。静态行没有独立控件，这一项不生效。
   * 原生入口用 JS 赋对象：element.controlAttrs = { … }。
   */
  controlAttrs?: Record<string, unknown>;
};

const props = withDefaults(defineProps<ListRowOwnProps>(), {
  // 显式给 undefined，避免 Vue 把未传的布尔 prop 转成 false
  selected: undefined,
  completed: false,
  completedWord: "DONE",
  size: "md",
  disabled: false,
});

const attrs = useAttrs();
const variant = inject(listVariantKey, ref<ListVariant>("plain"));
const band = computed(() => variant.value === "band");

/* 一层壳，把 VNodeChild 原样画出来；模板里插值会把节点变成字符串 */
const WordContent = defineComponent({
  name: "ListRowWord",
  props: {
    node: { type: null as unknown as PropType<VNodeChild>, required: true },
  },
  setup(wordProps) {
    return () => wordProps.node;
  },
});

/*
 * 插槽没内容时的回退文本。用 0/1 项的数组而不是模板里的 v-if：
 * v-if 为假会留下 <!--v-if--> 注释占位，空容器就不再是真正空的。
 * 数组为空时不产生任何节点，出口靠 :empty 收掉；浏览器不把空文本当内容。
 * 有值时用插值，空字符串、0 这类“有值但看着空”的内容也能照常显示。
 */
const startFallback = computed(() =>
  props.start === undefined ? [] : [props.start],
);
const descriptionFallback = computed(() =>
  props.description === undefined ? [] : [props.description],
);
const endFallback = computed(() => (props.end === undefined ? [] : [props.end]));

const rootClass = computed(() => attrs.class);
const rootStyle = computed(() => attrs.style);
const restAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});

/* 调用方给单行指定的主题优先；没传时行带自己决定深浅 */
const rowTheme = computed<string | undefined>(() => {
  const override = restAttrs.value["data-theme"] as string | undefined;
  if (override !== undefined) return override;
  if (!band.value) return undefined;
  return props.selected ? "light" : "dark";
});

const isLink = computed(() => props.href !== undefined || props.as !== undefined);
const isButton = computed(() => !isLink.value && props.onClick !== undefined);
const interactive = computed(
  () => (isLink.value || isButton.value) && !props.disabled,
);
const tag = computed(() => {
  if (props.as) return props.as;
  if (isLink.value) return "a";
  if (isButton.value) return "button";
  return "div";
});

const liAttrs = computed(() => {
  if (!isLink.value && !isButton.value) return restAttrs.value;
  const attrsOnRoot: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(restAttrs.value)) {
    if (isRootAttr(name)) attrsOnRoot[name] = value;
  }
  return attrsOnRoot;
});
/* 除根属性以外的 attrs：as 组件的 to、prefetch 等由这里原样带过去 */
const passthroughAttrs = computed(() => {
  if (!isLink.value && !isButton.value) return {};
  const attrsOnControl: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(restAttrs.value)) {
    if (!isRootAttr(name)) attrsOnControl[name] = value;
  }
  return attrsOnControl;
});

function handleClick(event: MouseEvent) {
  if (isLink.value && props.disabled) {
    event.preventDefault();
    return;
  }
  props.onClick?.(event);
}

/*
 * 只把当前形态真正用得上的属性交给链接/按钮。
 * 显式绑 undefined 会覆盖自定义链接组件自己的 href，所以按条件拼对象；
 * 其余属性（例如路由库的 to）原样落到 as 组件上。
 */
const controlProps = computed<Record<string, unknown>>(() => {
  const bind: Record<string, unknown> = { ...passthroughAttrs.value };

  if (tag.value === "button") {
    bind.type = "button";
    bind.disabled = props.disabled;
  }
  if (isLink.value && props.href !== undefined && !props.disabled) {
    bind.href = props.href;
  }
  if (isLink.value && props.target !== undefined) bind.target = props.target;
  if (isLink.value && props.rel !== undefined) bind.rel = props.rel;
  // 禁用的链接去掉地址，保留 link 角色，让读屏仍能读出“不可用”
  if (isLink.value && props.disabled) {
    bind.role = "link";
    bind["aria-disabled"] = "true";
  }
  if (isLink.value && props.selected) bind["aria-current"] = "true";
  // 只有声明了 selected 的行才是“可切换”的
  if (tag.value === "button" && props.selected !== undefined) {
    bind["aria-pressed"] = props.selected;
  }

  /*
   * 调用方给控件自己的属性最后铺：参考里 render 元素自身写的属性优先，
   * 所以 aria-label / aria-current / role / tabindex / data-* 能覆盖内部推导。
   * 静态行没有独立控件，control-attrs 不接管，免得和行容器的属性分家。
   * 原生入口只能传字符串属性，非对象值直接忽略，别把字符串拆成索引键。
   */
  const extra = props.controlAttrs;
  if ((isLink.value || isButton.value) && extra && typeof extra === "object") {
    Object.assign(bind, extra);
  }

  /*
   * 整行可点时挂事件：内部守卫先跑（禁用链接在这里拦下），
   * 再跑 control-attrs 里的处理器；参考也要求两边事件都触发。
   * 参考的禁用链接只挂 preventDefault，不调用任何 onClick。
   */
  const controlClick = bind.onClick;
  const externalClick =
    isLink.value && props.disabled ? undefined : controlClick;
  const needsGuard =
    isButton.value ||
    (isLink.value && (props.disabled || props.onClick !== undefined));
  if (needsGuard || (isLink.value && typeof externalClick === "function")) {
    bind.onClick =
      typeof externalClick === "function"
        ? (event: MouseEvent) => {
            handleClick(event);
            externalClick(event);
          }
        : handleClick;
  }

  return bind;
});
</script>

<template>
  <li
    v-bind="liAttrs"
    :class="['ef-list-row', { 'ef-list-row--band': band }, rootClass]"
    :style="rootStyle"
    :data-theme="rowTheme"
    :data-selected="selected ? '' : undefined"
    :data-completed="completed ? '' : undefined"
  >
    <component
      :is="tag"
      v-bind="controlProps"
      class="ef-list-row__control"
      :class="{
        'is-selected': selected,
        'is-completed': completed,
        'is-disabled': disabled,
        'is-interactive': interactive,
        'is-band': band,
      }"
      :data-size="size"
    >
      <!--
        出口常驻：原生 light DOM 的具名插槽晚于 setup 到达，$slots 读不到内容，
        按 $slots 整块删会让 <ef-list-row> 里的 slot 内容无处可去。
        没内容时空容器由样式里的 :empty 收掉，不占 flex 的 gap。
      -->
      <span class="ef-list-row__start">
        <slot name="start">
          <template v-for="(item, index) in startFallback" :key="index">
            {{ item }}
          </template>
        </slot>
      </span>

      <span class="ef-list-row__body">
        <span class="ef-list-row__title" :class="{ 'is-selected': selected }">
          <slot />
          <span v-if="completed" class="ef-list-row__spoken">（已完成）</span>
        </span>
        <span
          class="ef-list-row__description"
          :class="{ 'is-disabled': disabled }"
        >
          <slot name="description">
            <template v-for="(item, index) in descriptionFallback" :key="index">
              {{ item }}
            </template>
          </slot>
        </span>
      </span>

      <!--
        排在标题和行尾数值之间，不压在任何文字上；行很窄时让给标题。
        #completed-word 插槽优先；它的存在也允许 completedWord 传 null 时还显示插槽内容。
      -->
      <GhostText
        v-if="completed && (completedWord !== null || $slots['completed-word'])"
        variant="outline"
        class="ef-list-row__word"
        :data-size="size"
      >
        <slot name="completed-word">
          <WordContent v-if="completedWord !== null" :node="completedWord" />
        </slot>
      </GhostText>

      <span
        class="ef-list-row__end"
        :class="{
          'is-disabled': disabled,
          'is-selected': selected,
        }"
      >
        <slot name="end">
          <template v-for="(item, index) in endFallback" :key="index">
            {{ item }}
          </template>
        </slot>
      </span>
    </component>
  </li>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-list-row {
  /* 行宽是描边词 @container 查询的锚点 */
  container-type: inline-size;
}

/*
 * 参考的根不声明行高，只继承 preflight 的 1.5；这里同样把 1.5 放进 :where，
 * 特异性 0：使用方加 text-lg 之类的字阶 class 时，行高能跟着改，
 * 不会被组件自己的规则锁死在 1.5。
 */
:where(.ef-list-row) {
  line-height: 1.5;
}

.ef-list-row__control {
  position: relative;
  display: flex;
  width: 100%;
  align-items: center;
  gap: 0.75rem;
  padding-inline: 1rem;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  text-decoration: none;

  &[data-size="sm"] { min-height: 2.5rem; padding-block: 0.5rem; }
  &[data-size="md"] { min-height: 3rem; padding-block: 0.625rem; }

  /*
   * 完成态只把普通列表降一档。参考里行带的 bandRow（text-ink）写在 completed
   * 之后，tailwind-merge 会删掉 text-ink-secondary，完成的行带行保持主色；
   * 禁用色优先级最高，所以两个 :not 把行带与禁用态排除在这条规则之外。
   */
  &.is-completed:not(.is-band):not(.is-disabled) {
    color: var(--ef-ink-secondary);
  }

  &.is-selected:not(.is-band) {
    background: var(--ef-surface-muted);

    &::before {
      content: "";
      position: absolute;
      inset-block: 0;
      left: 0;
      width: 0.25rem;
      background: var(--ef-action);
    }
  }

  &.is-interactive {
    transition-property:
      color, background-color, border-color, outline-color, text-decoration-color,
      fill, stroke;
    transition-duration: var(--ef-duration-fast);
    transition-timing-function: var(--ef-ease-standard);
    @include focus-ring-inset;
  }

  &.is-interactive:not(.is-selected) {
    &:hover { background: color-mix(in srgb, var(--ef-ink) 5%, transparent); }
    &:active { background: color-mix(in srgb, var(--ef-ink) 10%, transparent); }
  }

  &.is-disabled {
    cursor: not-allowed;
    color: var(--ef-ink-disabled);
  }

  &.is-band {
    border: 1px solid var(--ef-line);
    background: var(--ef-surface);
    color: var(--ef-ink);
  }

  /* 行带的底是实色：悬停换成提亮一档的实色，半透明的底会把画布透出来 */
  &.is-band.is-interactive:not(.is-selected) {
    &:hover { background: var(--ef-surface-raised); }
    &:active { background: var(--ef-surface-muted); }
  }

  &.is-band.is-disabled { color: var(--ef-ink-disabled); }
}

.ef-list-row__start {
  display: flex;
  flex-shrink: 0;
  align-items: center;
}

.ef-list-row__body {
  min-width: 0;
  flex: 1 1 0;
}

.ef-list-row__title {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &.is-selected { font-weight: 700; }
}

.ef-list-row__description {
  display: block;
  overflow: hidden;
  font-size: var(--ef-text-xs);
  /* text-xs 的行高 */
  line-height: 1.25;
  color: var(--ef-ink-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;

  &.is-disabled { color: var(--ef-ink-disabled); }
}

/* 描边词的排印与装饰规则来自 GhostText，这里只管显示时机和字号 */
.ef-list-row__word {
  display: none;
  flex-shrink: 0;
}

.ef-list-row__word[data-size="sm"] { font-size: var(--ef-text-lg); }
.ef-list-row__word[data-size="md"] { font-size: var(--ef-text-xl); }

@container (min-width: 24rem) {
  .ef-list-row__word { display: block; }
}

.ef-list-row__end {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-sm);
  /* text-sm 的行高 */
  line-height: 1.4;
  color: var(--ef-ink-secondary);
  @include tabular;

  &.is-selected { color: var(--ef-ink); }
  &.is-disabled { color: var(--ef-ink-disabled); }
}

/*
 * 没内容的出口不占位：空容器还留在 flex 里会多一份 gap。
 * 插槽内容由原生入口晚些注入，所以不能靠 $slots 提前删容器。
 */
.ef-list-row__start:empty,
.ef-list-row__description:empty,
.ef-list-row__end:empty {
  display: none;
}

.ef-list-row__spoken { @include sr-only; }

/* 装饰层在高对比与打印下整个去掉；写在组件末尾以压过容器查询的显示 */
@media (forced-colors: active), print {
  .ef-list-row__word { display: none; }
}
</style>
