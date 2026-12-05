<script lang="ts">
/*
 * 一个步骤的公开类型。
 *
 * 用法（完整示例见下方 <script setup> 的文件头）：
 *   <Steps aria-label="建站流程" :current="1">
 *     <Step title="建站" description="选址、供电、通信" />
 *   </Steps>
 *
 * 按 Input / Field 的两层写法：defineProps 只吃本地的 StepOwnProps，
 * 公开类型再把原生 <li> 属性拼上去。不要写成“interface 继承导入类型再补
 * 自有字段”——那种写法会让编译器整段丢掉运行时 props。
 */
import type { Component, LiHTMLAttributes, VNodeChild } from "vue";

/* 组件自己的 props；原生 li 属性不声明成 prop，避免被从 $attrs 里摘掉。 */
type StepOwnProps = {
  /** 步骤名。也可以是任意节点（图标、局部样式）；#title 插槽优先。 */
  title?: VNodeChild;
  /** 标题下的说明。也可以是任意节点；#description 插槽优先。 */
  description?: VNodeChild;
  /** 这一步有东西没填对：节点换成警示图标，读屏多听到一句"有误"。 */
  invalid?: boolean;
  /** 传了就可以点（回到做过的步骤）：标题是链接，点击范围铺满这一步。 */
  href?: string;
  /** 用这个元素代替标题里的 <a>（路由库的链接组件）。 */
  as?: string | Component;
  target?: string;
  rel?: string;
  /** 不是链接、但要能点时用它：标题是按钮。 */
  onClick?: (event: MouseEvent) => void;
};

/** 原生 <li> 也接受任意 data-*；Vue 的 LiHTMLAttributes 默认不含它。 */
type StepDataAttrs = {
  [key: `data-${string}`]: unknown;
};

/*
 * 公开类型：组件 props + 整张 li 原生属性面，id、data-*、aria-*、事件都有补全。
 * 运行时仍只注册自有 props，原生属性继续经 $attrs 落到 <li>。
 */
export type StepProps = StepOwnProps &
  Omit<LiHTMLAttributes, keyof StepOwnProps> &
  StepDataAttrs;

/*
 * 这些名字归 <li>：原生全局 / li 属性。as 形态下它们留在 <li>，
 * 其余名字（to、replace、prefetch 等）只交给 as 元素。
 */
const ROOT_ATTRS = new Set<string>([
  "about", "accesskey", "autocapitalize", "autocorrect", "autofocus",
  "autosave", "color", "contenteditable", "contextmenu", "datatype", "dir",
  "draggable", "enterkeyhint", "exportparts", "hidden", "id", "inert",
  "inputmode", "inlist", "is", "itemid", "itemprop", "itemref", "itemscope",
  "itemtype", "lang", "nonce", "part", "placeholder", "popover", "prefix",
  "property", "radiogroup", "resource", "results", "role", "security", "slot",
  "spellcheck", "tabindex", "title", "translate", "typeof", "unselectable",
  "value", "vocab", "writingsuggestions",
]);
</script>

<script setup lang="ts">
/*
 * 步骤条里的一步。必须放在 <Steps> 里。
 *
 * 用法：
 *   <Step title="建站" description="选址、供电、通信" />
 *   <Step title="测绘" href="/setup/survey" />
 *   <Step title="复核" invalid @click="goBack" />
 *
 * 槽位：
 *   #title / #description  对应两行字，插槽优先
 *
 * 属性：class / style 和其余透传属性落在整步的 <li> 上；
 * as 是组件（或带连字符的自定义元素）时，路由参数与事件只交给它。
 */
import {
  computed,
  defineComponent,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useAttrs,
  type PropType,
} from "vue";
import { Check } from "../../icons/Check";
import { StatusDanger } from "../../icons/StatusDanger";
import { stepsContextKey, type StepStatus } from "./Steps.vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<StepOwnProps>(), {
  invalid: false,
});

const attrs = useAttrs();

const ctx = inject(stepsContextKey, null);
if (!ctx) throw new Error("<Step> 必须放在 <Steps> 里");

/* 一层壳，把 VNodeChild 原样画出来；模板里插值会把节点变成字符串 */
const StepContent = defineComponent({
  name: "StepContent",
  props: {
    node: { type: null as unknown as PropType<VNodeChild>, required: true },
  },
  setup(contentProps) {
    return () => contentProps.node;
  },
});

/* 注册表先给首帧位置兜底；挂载后位置以 DOM 顺序为准，状态每次现算 */
const token = {};
const registry = ctx.register(token);

/*
 * 位置以 DOM 为准：带 key 的 v-for 重排时组件实例不会重建，
 * 注册表顺序会停在挂载时的样子，序号和状态就会错位。
 */
const rootEl = ref<HTMLElement | null>(null);
const index = ref(registry.index());
/* 最后一步后面没有线。原生入口里 li 不是列表的 :last-child，得另给一个钩子 */
const isLast = ref(false);

let positionObserver: MutationObserver | undefined;

/*
 * 步骤列表容器：Vue 用法里 li 直接挂在 <ol> 下；原生入口里 <ef-step> 宿主
 * 是 display:contents，li 的父级是宿主，真正的兄弟顺序在 <ol> 上。
 * 往上找到承载整组步骤的那一层，位置才按列表顺序算得对。
 */
function stepsContainer(el: HTMLElement): HTMLElement | null {
  const parent = el.parentElement;
  if (!parent) return null;
  if (parent.classList.contains("ef-steps__list") || parent.tagName === "OL") {
    return parent;
  }
  return parent.parentElement ?? parent;
}

function syncIndex() {
  const el = rootEl.value;
  const container = el ? stepsContainer(el) : null;
  if (!el || !container) return;
  /* 只数属于同一个列表容器的步骤，嵌套步骤条不会混进来 */
  const steps = Array.from(
    container.querySelectorAll<HTMLElement>("li.ef-step"),
  ).filter((step) => stepsContainer(step) === container);
  const at = steps.indexOf(el);
  if (at === -1) return;
  index.value = at;
  isLast.value = at === steps.length - 1;
}

onMounted(() => {
  syncIndex();
  /*
   * 首个步骤的 onMounted 早于后面的兄弟，这时列表还没数完，
   * 最后一项会漏判。等本轮渲染收尾再补一次。
   */
  nextTick(syncIndex);
  const container = rootEl.value ? stepsContainer(rootEl.value) : null;
  if (!container || typeof MutationObserver === "undefined") return;
  positionObserver = new MutationObserver(syncIndex);
  positionObserver.observe(container, { childList: true, subtree: true });
});

onBeforeUnmount(() => {
  registry.unregister();
  positionObserver?.disconnect();
});

const status = computed<StepStatus>(() => {
  const at = index.value;
  const current = ctx.current();
  return at < current ? "done" : at === current ? "current" : "upcoming";
});

const orientation = computed(() => ctx.orientation());
const size = computed(() => ctx.size());
const labels = computed(() => ctx.labels());

const isLink = computed(
  () => props.href !== undefined || props.as !== undefined,
);
const interactive = computed(
  () => isLink.value || props.onClick !== undefined,
);

const hitTag = computed(() =>
  interactive.value ? (props.as ?? (isLink.value ? "a" : "button")) : "span",
);

/*
 * class / style 必须落在 <li> 上，和参考一致。
 * as 是组件或自定义元素（"my-link"）时，路由参数与自定义事件只交给那个元素，
 * 不再同时抄一份到 <li>；id、data-*、aria-*、role 这些元素身份留在 <li>。
 */
const rootClass = computed(() => attrs.class);
const rootStyle = computed(() => attrs.style);

const isComponentAs = computed(
  () => typeof props.as === "object" || typeof props.as === "function",
);
/* as="my-link" 这类带连字符的自定义元素名：额外属性也该交给它，而不是只留在 li 上 */
const isCustomElementAs = computed(
  () => typeof props.as === "string" && props.as.includes("-"),
);
const splitAttrs = computed(
  () => isComponentAs.value || isCustomElementAs.value,
);

/*
 * id、data-*、aria-*、role、tabindex 这些“元素身份 / 无障碍钩子”只留在 <li>，
 * 和参考把 Step 的其余属性全部展开到 li 上一致；as 元素只拿它自己的参数与事件。
 */
function isElementAttr(name: string) {
  return (
    name === "id" ||
    name === "role" ||
    name === "tabindex" ||
    name.startsWith("data-") ||
    name.startsWith("aria-") ||
    ROOT_ATTRS.has(name)
  );
}

function restAttrs() {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
}

/* 根节点：没有 as 时全部属性都留在 <li>；有 as 时只留元素身份与原生属性 */
const rootAttrs = computed(() => {
  const rest = restAttrs();
  if (!splitAttrs.value) return rest;
  return Object.fromEntries(
    Object.entries(rest).filter(([name]) => isElementAttr(name)),
  );
});

/*
 * as 元素：拿链接组件自己的参数与事件（to、replace、@select 等）。
 * 事件只挂这一处：DOM 事件会从链接冒泡到 li，两边都挂会触发两次。
 */
const hitAttrs = computed(() => {
  if (!splitAttrs.value) return {};
  return Object.fromEntries(
    Object.entries(restAttrs()).filter(([name]) => !isElementAttr(name)),
  );
});

/*
 * 只绑当前形态用得上的属性，避免 undefined 覆盖自定义链接组件的 href。
 * @click 是声明过的 prop，只挂这一个控件；DOM 事件会冒泡到 <li>，
 * 不再往 li 上加第二份。
 */
const hitProps = computed(() => ({
  ...hitAttrs.value,
  ...(interactive.value && hitTag.value === "button" ? { type: "button" } : {}),
  ...(isLink.value && props.href !== undefined ? { href: props.href } : {}),
  ...(isLink.value && props.target !== undefined
    ? { target: props.target }
    : {}),
  ...(isLink.value && props.rel !== undefined ? { rel: props.rel } : {}),
  onClick: handleClick,
}));

const number = computed(() =>
  String(Math.max(index.value, 0) + 1).padStart(2, "0"),
);

/* 读屏听到的状态：节点和线都是画给眼睛看的 */
const spoken = computed(() =>
  [
    status.value === "done"
      ? labels.value.done
      : status.value === "current"
        ? labels.value.current
        : "",
    props.invalid ? labels.value.invalid : "",
  ]
    .filter(Boolean)
    .join("，"),
);

function handleClick(event: MouseEvent) {
  if (!interactive.value) return;
  props.onClick?.(event);
}
</script>

<template>
  <li
    ref="rootEl"
    v-bind="rootAttrs"
    :class="[
      'ef-step',
      rootClass,
      { 'is-last': isLast, 'is-interactive': interactive },
    ]"
    :style="rootStyle"
    :data-status="status"
    :data-invalid="invalid ? '' : undefined"
    :data-orientation="orientation"
    :data-size="size"
    :aria-current="status === 'current' ? 'step' : undefined"
  >
    <!-- 节点与连接线只给眼睛看；状态另有一句读屏才听得到的话 -->
    <span class="ef-step__rail" aria-hidden="true">
      <span
        :class="[
          'ef-step__node',
          {
            'is-done': status === 'done',
            'is-current': status === 'current',
            'is-upcoming': status === 'upcoming',
            'is-invalid': invalid,
          },
        ]"
      >
        <StatusDanger v-if="invalid" />
        <Check v-else-if="status === 'done'" />
        <template v-else>{{ number }}</template>
      </span>

      <span
        :class="['ef-step__line', { 'is-filled': status === 'done' }]"
      />
    </span>

    <div class="ef-step__body">
      <div
        :class="[
          'ef-step__title',
          `ef-step__title--${status}`,
          { 'ef-step__title--sm': size === 'sm' },
        ]"
      >
        <!-- 纯文字标题不套控件：标题插槽放块级内容时仍是合法结构 -->
        <template v-if="!interactive">
          <span v-if="spoken" class="ef-step__sr">{{ spoken }}：</span>
          <slot name="title">
            <StepContent v-if="title !== undefined" :node="title" />
          </slot>
        </template>
        <component
          v-else
          :is="hitTag"
          v-bind="hitProps"
          :class="[
            'ef-step__hit',
            { 'ef-step__hit--interactive': interactive },
          ]"
        >
          <span v-if="spoken" class="ef-step__sr">{{ spoken }}：</span>
          <slot name="title">
            <StepContent v-if="title !== undefined" :node="title" />
          </slot>
        </component>
      </div>

      <div class="ef-step__description">
        <slot name="description">
          <StepContent v-if="description !== undefined" :node="description" />
        </slot>
      </div>
    </div>
  </li>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* --- 一项：竖排是底子，横排是容器够宽时盖上去的一层 ---------------- */

.ef-step {
  position: relative;
  display: flex;
  min-width: 0;
  gap: 0.75rem;
}

@container (min-width: 28rem) {
  .ef-step[data-orientation="horizontal"] {
    flex: 1 1 0;
    flex-direction: column;
    gap: 0.5rem;
  }
}

/* --- 节点与线 ------------------------------------------------------ */

.ef-step__rail {
  display: flex;
  flex-shrink: 0;
  flex-direction: column;
  align-items: center;
}

@container (min-width: 28rem) {
  .ef-step[data-orientation="horizontal"] .ef-step__rail {
    flex-direction: row;
  }
}

.ef-step__node {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border: 1px solid transparent;
  font-family: var(--ef-font-tech);
  line-height: 1;
  @include tabular;
  transition:
    background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard),
    border-color var(--ef-duration-fast) var(--ef-ease-standard);
}

.ef-step[data-size="md"] .ef-step__node {
  width: 1.5rem;
  height: 1.5rem;
  font-size: var(--ef-text-xs);
}

.ef-step[data-size="md"] .ef-step__node :deep(svg) {
  width: 0.875rem;
  height: 0.875rem;
}

.ef-step[data-size="sm"] .ef-step__node {
  width: 1.25rem;
  height: 1.25rem;
  font-size: var(--ef-text-micro);
}

.ef-step[data-size="sm"] .ef-step__node :deep(svg) {
  width: 0.75rem;
  height: 0.75rem;
}

/* 已完成：墨底黄勾、无边框；当前：黄块 + 1px 墨线；未到：空心框 */
.ef-step__node.is-done {
  border: 0;
  background: var(--ef-surface-inverse);
  color: var(--ef-accent-ink-inverse);
}

.ef-step__node.is-current {
  border-color: var(--ef-ink);
  background: var(--ef-action);
  color: var(--ef-on-action);
  font-weight: 700;
}

.ef-step__node.is-upcoming {
  border-color: var(--ef-line-strong);
  color: var(--ef-ink-secondary);
}

/* 有误只换节点画法，不改变它本来的状态 */
.ef-step__node.is-invalid {
  border: 1px solid var(--ef-danger);
  background: transparent;
  color: var(--ef-danger);
  font-weight: 400;
}

/* 线自己一直是"没到"的颜色；墨色画在 ::before 上，走完时充进去 */
.ef-step__line {
  position: relative;
  width: 2px;
  min-height: 1rem;
  flex: 1;
  margin-block: 0.5rem;
  overflow: hidden;
  background: var(--ef-line-strong);
}

.ef-step__line::before {
  position: absolute;
  top: 0;
  right: -1rem;
  bottom: -1rem;
  left: 0;
  background: var(--ef-ink);
  content: "";
  transform: scale(0);
  transform-origin: top left;
  transition: transform var(--ef-duration-base) var(--ef-ease-exit);
}

.ef-step__line.is-filled::before {
  transform: scale(1);
}

/* 最后一步后面没有线。列表里的 li 用 :last-child（含 SSR）；
   原生入口的 li 被宿主包着、永远是自己宿主里的 :last-child，只能靠 is-last 钩子 */
.ef-steps__list > .ef-step:last-child .ef-step__line,
.ef-step.is-last .ef-step__line {
  display: none;
}

@container (min-width: 28rem) {
  .ef-step[data-orientation="horizontal"] .ef-step__line {
    width: auto;
    height: 2px;
    min-height: 0;
    margin: 0 0.5rem;
  }
}

/* --- 文字 ----------------------------------------------------------- */

.ef-step__body {
  min-width: 0;
  flex: 1;
  padding-bottom: 1rem;
}

/* 最后一步后面不留下边距。判据同连线：只有真的挂在列表下才算 last-child */
.ef-steps__list > .ef-step:last-child .ef-step__body,
.ef-step.is-last .ef-step__body {
  padding-bottom: 0;
}

@container (min-width: 28rem) {
  .ef-step[data-orientation="horizontal"] .ef-step__body {
    padding-right: 1rem;
    padding-bottom: 0;
  }
}

.ef-step__title {
  overflow-wrap: anywhere;
  font-size: var(--ef-text-sm);
  line-height: 1.5rem;
}

.ef-step__title--sm {
  font-size: var(--ef-text-xs);
  line-height: 1.25rem;
}

.ef-step__title--done {
  color: var(--ef-ink);
  font-weight: 500;
}

.ef-step__title--current {
  color: var(--ef-ink);
  font-weight: 700;
}

.ef-step__title--upcoming {
  color: var(--ef-ink-secondary);
  font-weight: 500;
}

/* 点击范围铺满整一步；焦点环画在 <li> 上 */
.ef-step__hit {
  text-align: left;
  outline: none;
}

/* 手型只给链接：<button> 保持 reset 的默认箭头，和参考一致 */
a.ef-step__hit--interactive {
  cursor: pointer;
}

.ef-step__hit--interactive {
  &::after {
    position: absolute;
    inset: 0;
    content: "";
  }

  &:hover {
    text-decoration: underline;
    text-underline-offset: 0.25rem;
  }
}

/* 焦点环跟 focus-visible 走，不管焦点落在标题控件还是 as 组件内部的链接上。
   只有可交互的步骤才画环：纯文字步骤里若放了自带控件的插槽，不该整条亮框 */
.ef-step.is-interactive:has(:focus-visible) {
  outline: 2px solid var(--ef-focus);
  outline-offset: 2px;
}

.ef-step__description {
  margin-top: 0.125rem;
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-xs);
  line-height: 1.25;
}

/* 槽位没给说明时不占位 */
.ef-step__description:empty {
  display: none;
}

.ef-step__sr {
  @include sr-only;
}

/* --- 高对比模式：三种状态还靠形状分，不只靠系统色 ---------------- */

@media (forced-colors: active) {
  .ef-step__node.is-done {
    background: CanvasText;
    color: Canvas;
  }

  .ef-step__node.is-current {
    border-color: Highlight;
    background: Highlight;
    color: HighlightText;
    forced-color-adjust: none;
  }

  /* 有误的节点保持空心框：不跟着已完成/当前步一起填实底 */
  .ef-step__node.is-invalid {
    border-color: CanvasText;
    background: transparent;
    color: CanvasText;
  }

  .ef-step__line {
    border-right: 1px solid CanvasText;
  }

  .ef-step__line::before {
    background: CanvasText;
  }
}

@container (min-width: 28rem) {
  @media (forced-colors: active) {
    .ef-step[data-orientation="horizontal"] .ef-step__line {
      border-right: 0;
      border-bottom: 1px solid CanvasText;
    }
  }
}
</style>
