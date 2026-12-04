<script lang="ts">
import type { Component } from "vue";

export type AlertTone = "info" | "success" | "warning" | "danger";
</script>

<script setup lang="ts">
/*
 * 页面内的一条常驻消息。需要用户处理的重要信息用它，不用会消失的轻提示。
 *
 * 用法：
 *   <Alert tone="warning">补给余量不足三天，请尽快申请。</Alert>
 *   <Alert tone="danger" title="有 2 项没有填对">
 *     <template #action><Button variant="text" size="sm">查看</Button></template>
 *     代号不能为空。
 *   </Alert>
 *   <Alert @close="open = false">新的勘探路线建议已开放征集。</Alert>
 *
 * tone 只点在左缘色条和图标上，底色保持中性。传了 @close（或显式 closable）就出现关闭钮；
 * 关闭只是事件，显示与否由使用方决定：把 :open 交给提示条就会先收起再卸载。
 */
import {
  computed,
  getCurrentInstance,
  nextTick,
  onBeforeUnmount,
  ref,
  useAttrs,
  watch,
} from "vue";
import { Close } from "../../icons/Close";
import { StatusDanger } from "../../icons/StatusDanger";
import { StatusInfo } from "../../icons/StatusInfo";
import { StatusSuccess } from "../../icons/StatusSuccess";
import { StatusWarning } from "../../icons/StatusWarning";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    /** 色调：info 方框、success 圆、warning 三角、danger 菱形。 */
    tone?: AlertTone;
    /** 加粗的一行标题，可省。 */
    title?: string;
    /** 关闭图标的可访问名称。 */
    closeLabel?: string;
    /** 置为 false 时先收起、淡出，再卸载。默认 true。 */
    open?: boolean;
    /** 显式显示关闭钮；监听 @close 也会显示。 */
    closable?: boolean;
    /** 替换默认图标；传 null 去掉。 */
    icon?: Component | null;
  }>(),
  { tone: "info", closeLabel: "关闭", open: true, closable: false },
);

const emit = defineEmits<{
  /** 点了关闭钮；是否真的收起由使用方决定。 */
  close: [];
  /** 收完、已经卸载之后。 */
  exited: [];
}>();

const attrs = useAttrs();

/* @close 的监听器在 emits 里声明，仍然留在 vnode.props 上；有它就显示关闭钮 */
const instance = getCurrentInstance();
const hasClose = !!instance?.vnode.props?.onClose;

/* class 单独合；其余属性（id、data-*、role…）落到根上 */
const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

/* 四种色调用四种不同外形的图标：方框、圆、三角、菱形 */
const toneIcon: Record<AlertTone, Component> = {
  info: StatusInfo,
  success: StatusSuccess,
  warning: StatusWarning,
  danger: StatusDanger,
};

const graphic = computed<Component | null>(() =>
  props.icon === undefined ? toneIcon[props.tone] : props.icon,
);
const role = computed(() => (props.tone === "danger" || props.tone === "warning" ? "alert" : "status"));

/* --- 收起：量一次自己的高度，再收到“它不在了”的样子 ---------------- */

const mounted = ref(props.open);
const leaving = ref(false);
const root = ref<HTMLElement | null>(null);
let cancelWait: (() => void) | undefined;
let undoLeave: (() => void) | undefined;

const ends = (animation: Animation) =>
  animation.effect?.getComputedTiming().iterations !== Infinity; // 循环动画等不到头，不等

/** 等元素上正在跑的、有尽头的过渡与动画走完；没有就当场调。 */
function afterMotion(node: Element | null, done: () => void): () => void {
  let live = true;
  const finish = () => {
    if (live) done();
  };
  const running =
    typeof node?.getAnimations === "function" ? node.getAnimations().filter(ends) : [];
  if (running.length === 0) {
    finish();
  } else {
    void Promise.allSettled(running.map((animation) => animation.finished)).then(finish);
  }
  return () => {
    live = false;
  };
}

/**
 * 高度、上下内边距、边线、外边距一起过渡到“它不在了”的样子。
 * 父容器是纵向排的时候，它一走还少一个行间距：下外边距收到负的行间距，
 * 卸载那一刻后面的内容才不会再跳一下。返回的函数把摆上去的样式撤掉。
 */
function collapseOut(node: HTMLElement): () => void {
  const before = node.style.cssText;

  let gap = 0;
  const parent = node.parentElement;
  if (parent) {
    const layout = getComputedStyle(parent);
    const stacked =
      layout.display.includes("grid") ||
      (layout.display.includes("flex") && layout.flexDirection.startsWith("column"));
    if (stacked) gap = Number.parseFloat(layout.rowGap) || 0;
  }

  node.style.height = `${node.getBoundingClientRect().height}px`;
  node.getBoundingClientRect(); // 先把起点落下去，下面这几样才是“变过去”的
  node.style.height = "0px";
  node.style.minHeight = "0px";
  node.style.paddingBlock = "0px";
  node.style.borderBlockWidth = "0px";
  node.style.marginTop = "0px";
  node.style.marginBottom = `${-gap}px`;
  node.style.opacity = "0";

  return () => {
    node.style.cssText = before;
  };
}

function resetLeave() {
  cancelWait?.();
  cancelWait = undefined;
  undoLeave?.();
  undoLeave = undefined;
  leaving.value = false;
}

watch(
  () => props.open,
  async (open) => {
    if (open) {
      resetLeave();
      mounted.value = true;
      return;
    }
    if (!mounted.value) return;

    leaving.value = true;
    await nextTick();
    if (!leaving.value) return; // 等这一拍的时候又打开了

    const node = root.value;
    if (!node) {
      mounted.value = false;
      leaving.value = false;
      emit("exited");
      return;
    }

    undoLeave = collapseOut(node);
    cancelWait = afterMotion(node, () => {
      cancelWait = undefined;
      undoLeave?.();
      undoLeave = undefined;
      leaving.value = false;
      mounted.value = false;
      emit("exited");
    });
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  cancelWait?.();
  undoLeave?.();
});

/* Vue 的模板 ref 拿到的是组件实例，把根节点单独露出来 */
defineExpose({ root });
</script>

<template>
  <div
    v-if="mounted"
    ref="root"
    :role="role"
    :data-tone="tone"
    :class="[
      'ef-alert',
      `ef-alert--${tone}`,
      { 'is-leaving': leaving },
      $attrs.class,
    ]"
    :inert="leaving || undefined"
    v-bind="rootAttrs"
  >
    <span aria-hidden="true" class="ef-alert__icon">
      <slot name="icon">
        <component :is="graphic" v-if="graphic" :size="20" />
      </slot>
    </span>

    <div class="ef-alert__body">
      <p class="ef-alert__title">
        <slot name="title"><template v-if="title !== undefined">{{ title }}</template></slot>
      </p>
      <div class="ef-alert__content">
        <slot />
      </div>
    </div>

    <div class="ef-alert__action">
      <slot name="action" />
    </div>

    <button
      v-if="closable || hasClose"
      type="button"
      :aria-label="closeLabel"
      class="ef-alert__close"
      @click="emit('close')"
    >
      <Close :size="16" />
    </button>
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-alert {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 0.75rem;
  border-left: 4px solid var(--ef-line);
  background: var(--ef-surface-raised);
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  color: var(--ef-ink);
}

/* 色调只点在左缘色条和图标上 */
.ef-alert--info { border-left-color: var(--ef-info); }
.ef-alert--success { border-left-color: var(--ef-success); }
.ef-alert--warning { border-left-color: var(--ef-warning); }
.ef-alert--danger { border-left-color: var(--ef-danger); }

.ef-alert__icon {
  flex-shrink: 0;
}

/* 没有图标（icon=null 且没有插槽）时整个占位一起让开 */
.ef-alert__icon:empty { display: none; }

.ef-alert--info .ef-alert__icon { color: var(--ef-info); }
.ef-alert--success .ef-alert__icon { color: var(--ef-success); }
.ef-alert--warning .ef-alert__icon { color: var(--ef-warning); }
.ef-alert--danger .ef-alert__icon { color: var(--ef-danger); }

.ef-alert__body {
  min-width: 0;
  flex: 1;
  overflow-wrap: anywhere;
}

.ef-alert__title { font-weight: 500; }
/* 标题、内容、行动都可能没有：空的时候让开，行距不留下 */
.ef-alert__title:empty,
.ef-alert__content:empty,
.ef-alert__action:empty { display: none; }
.ef-alert__title:not(:empty) + .ef-alert__content {
  margin-top: 0.125rem;
  color: var(--ef-ink-secondary);
}

.ef-alert__action { flex-shrink: 0; }

/* 关闭钮：上下各负 6px、右侧负 4px，图标和第一行文字对齐 */
.ef-alert__close {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  margin-block: -0.375rem;
  margin-right: -0.25rem;
  color: var(--ef-ink-secondary);
  transition: background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring;
}

.ef-alert__close:hover {
  background: color-mix(in srgb, var(--ef-ink) 5%, transparent);
  color: var(--ef-ink);
}

.ef-alert__close:active {
  background: color-mix(in srgb, var(--ef-ink) 10%, transparent);
}

/* 正在收起：点不到、裁掉滑出来的那一截，高度和边距自己走 */
.ef-alert.is-leaving {
  pointer-events: none;
  overflow: hidden;
  transition:
    height var(--ef-duration-fast) var(--ef-ease-standard),
    padding var(--ef-duration-fast) var(--ef-ease-standard),
    margin var(--ef-duration-fast) var(--ef-ease-standard),
    border-width var(--ef-duration-fast) var(--ef-ease-standard),
    opacity var(--ef-duration-fast) var(--ef-ease-standard);
}

@media (forced-colors: active) {
  .ef-alert { border-left-color: CanvasText; }
  .ef-alert__icon { color: CanvasText; }
  .ef-alert__title { color: CanvasText; }
  .ef-alert__title:not(:empty) + .ef-alert__content { color: GrayText; }
  .ef-alert__close:hover { outline: 1px solid ButtonText; }
}
</style>
