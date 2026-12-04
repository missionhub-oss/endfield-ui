<script lang="ts">
/*
 * 一个步骤的公开类型。
 */
import type { Component } from "vue";

export type StepProps = {
  /** 步骤名。也可以用 #title 插槽。 */
  title?: string;
  /** 标题下的说明。 */
  description?: string;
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
 * 属性：class / style 和其余透传属性落在整步的 <li> 上。
 */
import {
  computed,
  inject,
  onBeforeUnmount,
  onMounted,
  ref,
  useAttrs,
} from "vue";
import { Check } from "../../icons/Check";
import { StatusDanger } from "../../icons/StatusDanger";
import { stepsContextKey, type StepStatus } from "./Steps.vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<StepProps>(), {
  invalid: false,
});

const attrs = useAttrs();

const ctx = inject(stepsContextKey, null);
if (!ctx) throw new Error("<Step> 必须放在 <Steps> 里");

/* 注册表先给首帧位置兜底；挂载后位置以 DOM 顺序为准，状态每次现算 */
const token = {};
const registry = ctx.register(token);

/*
 * 位置以 DOM 为准：带 key 的 v-for 重排时组件实例不会重建，
 * 注册表顺序会停在挂载时的样子，序号和状态就会错位。
 */
const rootEl = ref<HTMLElement | null>(null);
const index = ref(registry.index());

let positionObserver: MutationObserver | undefined;

function syncIndex() {
  const el = rootEl.value;
  const parent = el?.parentElement;
  if (!el || !parent) return;
  const at = Array.from(parent.children)
    .filter((child) => child.classList.contains("ef-step"))
    .indexOf(el);
  if (at !== -1) index.value = at;
}

onMounted(() => {
  syncIndex();
  const parent = rootEl.value?.parentElement;
  if (!parent || typeof MutationObserver === "undefined") return;
  positionObserver = new MutationObserver(syncIndex);
  positionObserver.observe(parent, { childList: true });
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
 * class / style 和其余透传属性都留在 <li> 上，和参考一致。
 * 自定义 as 是路由组件，路由参数得作为 props 交给它；DOM 属性仍然留在 <li> 上。
 */
const rootClass = computed(() => attrs.class);
const rootStyle = computed(() => attrs.style);
const otherAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});

const isComponentAs = computed(
  () => typeof props.as === "object" || typeof props.as === "function",
);

function isRootOwnedAttr(name: string) {
  return (
    name === "id" ||
    name === "role" ||
    name === "tabindex" ||
    name.startsWith("data-") ||
    name.startsWith("aria-") ||
    name.startsWith("on")
  );
}

const hitAttrs = computed(() => {
  if (!isComponentAs.value) return {};
  return Object.fromEntries(
    Object.entries(otherAttrs.value).filter(
      ([name]) => !isRootOwnedAttr(name),
    ),
  );
});

/* 只绑当前形态用得上的属性，避免 undefined 覆盖自定义链接组件的 href */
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
    v-bind="otherAttrs"
    :class="['ef-step', rootClass]"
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
          <slot name="title">{{ title }}</slot>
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
          <slot name="title">{{ title }}</slot>
        </component>
      </div>

      <div class="ef-step__description"><slot name="description"><template v-if="description !== undefined">{{ description }}</template></slot></div>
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

/* 最后一步后面没有线 */
.ef-step:last-child .ef-step__line {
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

.ef-step:last-child .ef-step__body {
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

.ef-step__hit--interactive {
  cursor: pointer;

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

.ef-step:has(.ef-step__hit--interactive:focus-visible) {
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
