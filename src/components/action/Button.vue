<script lang="ts">
/* 公开类型：导出的名字就是使用方 import 的名字。 */
export type ButtonVariant =
  | "control"
  | "action"
  | "light"
  | "back"
  | "text"
  | "danger";
export type ButtonSize = "sm" | "md" | "lg";
</script>

<script setup lang="ts">
/*
 * 按钮。
 *
 * 用法：
 *   <Button>默认深灰</Button>
 *   <Button variant="action">一屏最重要的动作</Button>
 *   <Button variant="text">低强调，带斜箭头</Button>
 *   <Button href="/archive">当链接用</Button>
 *   <Button :loading="saving" loading-text="保存中">保存</Button>
 *
 * 槽位：
 *   #icon-start / #icon-end   图标，和文字之间隔一条细竖线
 *   #default                  文字
 *   #loading-text             提交中显示的文字（比 loadingText 属性优先）
 *
 * text 变体默认在末尾带一个斜箭头；传 show-end-icon=false 去掉它。
 */
import {
  computed,
  getCurrentInstance,
  useSlots,
  type Component,
} from "vue";
import { ArrowCorner } from "../../icons/ArrowCorner";
import { ChevronLeft } from "../../icons/ChevronLeft";
import Spinner from "../feedback/Spinner.vue";

const props = withDefaults(
  defineProps<{
    /** control 深灰、action 信号黄、light 浅灰点阵、back 斜纹返回、text 下划线、danger 红。 */
    variant?: ButtonVariant;
    size?: ButtonSize;
    /** 传了渲染成 <a>；禁用或加载时自动去掉地址。 */
    href?: string;
    /** 换成路由库的链接组件，例如 RouterLink。 */
    as?: string | Component;
    /** 提交中：显示旋转指示，尺寸不变，不响应点击。 */
    loading?: boolean;
    /** 提交中显示的文字；按钮按两段文字里较宽的一段定宽。 */
    loadingText?: string;
    /** text 变体末尾的默认斜箭头；传 false 得到纯文字下划线按钮。 */
    showEndIcon?: boolean;
    /** 撑满容器宽度。 */
    block?: boolean;
    disabled?: boolean;
    /** 原生按钮类型，默认 button。 */
    type?: "button" | "submit" | "reset";
  }>(),
  {
    variant: "control",
    size: "md",
    loading: false,
    showEndIcon: true,
    block: false,
    disabled: false,
    type: "button",
  },
);

const slots = useSlots();

const emit = defineEmits<{
  /** 点击；加载或禁用时不发。包着它的 DialogClose 仍会按自己的点击关闭。 */
  click: [event: MouseEvent];
}>();

/* isCE 是运行时内部标记，类型没公开；只在自定义元素里为 true */
const instance = getCurrentInstance() as unknown as { isCE?: boolean } | null;
const isCustomElement = Boolean(instance?.isCE);

const isText = computed(() => props.variant === "text");
const isPlain = computed(() => ["control", "light", "danger"].includes(props.variant));
const isInert = computed(() => props.disabled || props.loading);

/* back 变体没给图标时，自己补一个左箭头 */
const defaultBackIcon = computed(
  () => props.variant === "back" && !slots["icon-start"],
);
/* 有开始图标时，按钮文字与图标之间画一条 1px 竖线；text 变体不画 */
const hasStart = computed(() => !!slots["icon-start"] || defaultBackIcon.value);

/* 加载中的方块占用已有位置，所以按钮宽度不变 */
const spinnerInStart = computed(
  () => props.loading && hasStart.value && !isText.value && props.variant !== "action",
);
const spinnerInPlain = computed(
  () => isPlain.value && props.loading && !hasStart.value,
);
/* 参考只在结尾没给图标时用加载方块占住斜箭头的位置 */
const spinnerInEnd = computed(
  () =>
    isText.value &&
    props.loading &&
    !slots["icon-end"] &&
    props.showEndIcon,
);

const iconSize = computed(() =>
  props.size === "sm" ? 14 : props.size === "lg" ? 20 : 16,
);

const tag = computed(() => {
  if (props.as) return props.as;
  return props.href !== undefined ? "a" : "button";
});

const classes = computed(() => [
  "ef-button",
  `ef-button--${props.variant}`,
  `ef-button--${props.size}`,
  {
    "ef-button--block": props.block,
    "is-loading": props.loading,
    "is-disabled": props.disabled,
  },
]);

/* 禁用/加载中：拦下默认行为，也不把这次 click 交给使用方。
 * 不 stopPropagation，父容器的委托监听照常收到。
 * 自定义元素里原生 click 本来就会冒泡到宿主，emit 又会派发一次同名
 * CustomEvent；那边不再发，免得宿主的 addEventListener 收到两次。 */
function handleClick(event: MouseEvent) {
  if (isInert.value) {
    event.preventDefault();
    return;
  }
  if (!isCustomElement) emit("click", event);
}

/* 路由链接自己也会挂 click；它在冒泡阶段执行，晚于我们的守卫。
 * 所以在捕获阶段先 preventDefault，RouterLink 的 guardEvent 看到后就会
 * 放弃导航，也不会轮到下面的 handleClick 去调用使用方 onClick。 */
function handleClickCapture(event: MouseEvent) {
  if (isInert.value) event.preventDefault();
}

/*
 * 只把当前形态真正用得上的属性交给控件。
 * 显式绑 `href: undefined` 会被 Vue 合进 attrs，盖掉 RouterLink 自己算出的
 * 地址，所以按条件拼对象；没有值的键一个都不出现。
 */
const controlProps = computed<Record<string, unknown>>(() => {
  const tagValue = tag.value;
  const isButton = tagValue === "button";
  const bind: Record<string, unknown> = {
    "data-variant": props.variant,
    "data-size": props.size,
    onClick: handleClick,
    onClickCapture: handleClickCapture,
  };

  if (props.loading) {
    bind["data-loading"] = "";
    bind["aria-busy"] = true;
  }
  if (isButton) {
    bind.type = props.type;
    /* 加载中保留焦点，写 aria-disabled；禁用交给原生 disabled */
    if (props.loading) bind["aria-disabled"] = true;
    if (props.disabled) bind.disabled = true;
  } else if (isInert.value) {
    bind.role = "link";
    bind["aria-disabled"] = true;
  }
  /* 启用时才给地址；as 组件没有显式 href 时完全不出这个键 */
  if (props.href !== undefined && !isInert.value) bind.href = props.href;

  return bind;
});
</script>

<template>
  <component
    :is="tag"
    v-bind="controlProps"
    :class="classes"
  >
    <!-- 没有图标的普通按钮：加载方块放在左侧留白的正中，不挤文字 -->
    <span v-if="spinnerInPlain" class="ef-button__spinner ef-button__spinner--plain">
      <Spinner label="" />
    </span>

    <!-- 加载方块占住图标的原位置，宽高与图标一致，按钮宽度不变 -->
    <span v-if="spinnerInStart" class="ef-button__spinner-box">
      <Spinner label="" />
    </span>
    <slot v-else name="icon-start">
      <ChevronLeft v-if="defaultBackIcon" :size="iconSize" />
    </slot>

    <!-- 图标与文字之间的细竖线；只有真有开始图标时才出现，text 变体不画 -->
    <span
      v-if="hasStart && !isText"
      class="ef-button__divider"
      data-button-divider=""
      aria-hidden="true"
    />

    <span v-if="loadingText !== undefined || slots['loading-text']" class="ef-button__label">
      <span :class="{ 'is-hidden': loading }" :aria-hidden="loading || undefined">
        <slot />
      </span>
      <span :class="{ 'is-hidden': !loading }" :aria-hidden="!loading || undefined">
        <slot name="loading-text">{{ loadingText }}</slot>
      </span>
    </span>
    <span v-else class="ef-button__label"><slot /></span>

    <!-- text 变体加载时，方块占住默认斜箭头的位置 -->
    <span v-if="spinnerInEnd" class="ef-button__spinner-box">
      <Spinner label="" />
    </span>
    <slot v-else name="icon-end">
      <ArrowCorner
        v-if="isText && showEndIcon"
        class="ef-button__arrow"
        :size="iconSize"
      />
    </slot>

    <!-- action：右侧一条分隔线，把主要动作的箭头区隔出来 -->
    <span
      v-if="variant === 'action'"
      class="ef-button__action-divider"
      aria-hidden="true"
    />
    <span v-if="variant === 'action' && loading" class="ef-button__spinner ef-button__spinner--action">
      <Spinner label="" />
    </span>
  </component>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* --- 基础形状 ------------------------------------------------------ */

.ef-button {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: var(--ef-radius-sm);
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  user-select: none;
  /* 同一组属性、同一个时长与缓动：悬停、按压、禁用都只变色，不跳动 */
  transition-property:
    color, background-color, border-color, outline-color, text-decoration-color,
    fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to;
  transition-duration: var(--ef-duration-fast);
  transition-timing-function: var(--ef-ease-standard);
  @include focus-ring;

  /* text 靠下划线成形，不补整圈线；其余变体在系统色下只剩一行字 */
  @media (forced-colors: active) {
    &:not(.ef-button--text) {
      border: 1px solid ButtonText;
    }
  }
}

/* 尺寸：高度、字号、图标间距 */
.ef-button--sm { height: 2rem; gap: 0.375rem; font-size: var(--ef-text-sm); }
.ef-button--md { height: 2.5rem; gap: 0.5rem; font-size: var(--ef-text-base); }
.ef-button--lg { height: 3.5rem; gap: 0.625rem; font-size: var(--ef-text-lg); }

/* 左右留白：普通按钮对称；返回键左边窄一点给箭头 */
.ef-button--control.ef-button--sm,
.ef-button--light.ef-button--sm,
.ef-button--danger.ef-button--sm { min-width: 4rem; padding-inline: 1rem; }
.ef-button--control.ef-button--md,
.ef-button--light.ef-button--md,
.ef-button--danger.ef-button--md { min-width: 6rem; padding-inline: 1.5rem; }
.ef-button--control.ef-button--lg,
.ef-button--light.ef-button--lg,
.ef-button--danger.ef-button--lg { min-width: 10rem; padding-inline: 2rem; }

.ef-button--back.ef-button--sm { min-width: 4rem; padding-inline: 0.875rem; }
.ef-button--back.ef-button--md { min-width: 6rem; padding-inline: 1.25rem; }
.ef-button--back.ef-button--lg { min-width: 10rem; padding-inline: 1.75rem; }

/* action：文字在分隔线左侧的区域里居中，右侧留一条窄带 */
.ef-button--action.ef-button--sm { min-width: 4rem; padding-left: 1rem; padding-right: 2rem; }
.ef-button--action.ef-button--md { min-width: 6rem; padding-left: 1.5rem; padding-right: 2.75rem; }
.ef-button--action.ef-button--lg { min-width: 10rem; padding-left: 2rem; padding-right: 3.75rem; }

/* text：没有底，靠一条下划线成形；高度随文字 */
.ef-button--text {
  height: auto;
  padding-block: 0.25rem;
  border-bottom: 1px solid currentColor;
  border-radius: 0;
  color: var(--ef-ink);
}
.ef-button--text:active:not(.is-disabled) { color: var(--ef-ink-secondary); }

/* --- 六种变体的底色 ------------------------------------------------ */

.ef-button--control {
  background: var(--ef-button);
  color: var(--ef-on-button);
  box-shadow: var(--ef-shadow-xs);
}
/* 悬停只在有指针的设备上生效：触屏点一下不会把底色粘住 */
@media (hover: hover) {
  .ef-button--control:hover:not(.is-disabled) {
    background: var(--ef-button-hover);
    color: var(--ef-white);
  }
}
.ef-button--control:active:not(.is-disabled) {
  background: var(--ef-button-pressed);
  color: var(--ef-white);
}

.ef-button--danger {
  background: var(--ef-alert-fill);
  color: var(--ef-white);
  box-shadow: var(--ef-shadow-xs);
}
@media (hover: hover) {
  .ef-button--danger:hover:not(.is-disabled) {
    background: var(--ef-alert-fill-hover);
  }
}
.ef-button--danger:active:not(.is-disabled) { background: var(--ef-alert-fill-pressed); }

/* light 有意不随主题翻转：它本来就是给深色底用的 */
.ef-button--light {
  background-color: var(--ef-neutral-100);
  color: var(--ef-neutral-900);
  box-shadow: var(--ef-shadow-xs);
  @include dot-grid(color-mix(in srgb, var(--ef-neutral-900) 8%, transparent), 0.5px, 4px);
}
@media (hover: hover) {
  .ef-button--light:hover:not(.is-disabled) {
    background-color: var(--ef-neutral-50);
  }
}
.ef-button--light:active:not(.is-disabled) { background-color: var(--ef-neutral-200); }

.ef-button--action {
  background: var(--ef-action);
  color: var(--ef-on-action);
  box-shadow: var(--ef-shadow-md);
}
.ef-button--action:active:not(.is-disabled) { background: var(--ef-action-pressed); }

/* back：斜纹 + 左箭头 */
.ef-button--back {
  background-color: var(--ef-control);
  color: var(--ef-white);
  box-shadow: var(--ef-shadow-xs);
  @include hatch(var(--ef-neutral-700), 1.5px);
}
@media (hover: hover) {
  .ef-button--back:hover:not(.is-disabled) {
    background-color: var(--ef-neutral-600);
  }
}
.ef-button--back:active:not(.is-disabled) { background-color: var(--ef-control-pressed); }

/* --- 禁用与加载 ---------------------------------------------------- */

.ef-button.is-disabled {
  cursor: not-allowed;
}
.ef-button.is-disabled:not(.ef-button--text) {
  background: var(--ef-disabled);
  color: var(--ef-on-disabled);
  box-shadow: none;
  /* 禁用时把斜纹和点阵也压掉，看起来才“平” */
  background-image: none;
}
.ef-button--text.is-disabled { color: var(--ef-ink-disabled); }
.ef-button.is-loading { pointer-events: none; }

/* --- 内部件 -------------------------------------------------------- */

.ef-button__spinner-box {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
}
/* 占位盒与图标的默认尺寸一致：加载时按钮宽度不跳 */
.ef-button--sm .ef-button__spinner-box { width: 14px; height: 14px; }
.ef-button--md .ef-button__spinner-box { width: 16px; height: 16px; }
.ef-button--lg .ef-button__spinner-box { width: 20px; height: 20px; }
.ef-button__spinner-box :deep(.ef-spinner) { width: 8px; height: 8px; }

/* 前面有开始图标时才出现；加载方块占位也算图标的位置 */
.ef-button__divider {
  display: block;
  width: 1px;
  flex-shrink: 0;
  background: currentColor;
  opacity: 0.3;
}
.ef-button--sm .ef-button__divider { height: 0.75rem; }
.ef-button--md .ef-button__divider { height: 0.875rem; }
.ef-button--lg .ef-button__divider { height: 1rem; }

.ef-button__label {
  display: inline-flex;
  align-items: center;
}
.ef-button__label > * { grid-area: 1 / 1; }
.ef-button__label .is-hidden { visibility: hidden; }

/* 两段文字叠在同一格，按钮宽度取较宽的那段 */
.ef-button__label:has(.is-hidden) {
  display: inline-grid;
  justify-items: center;
}
.ef-button__label:has(.is-hidden) > * { grid-area: 1 / 1; }

/* 返回键的默认箭头由使用方通过 #icon-start 传入；text 的箭头跟随悬停移动 */
.ef-button__arrow {
  transition: translate var(--ef-duration-base) var(--ef-ease-standard);
}
@media (hover: hover) {
  .ef-button--text:hover:not(.is-disabled) .ef-button__arrow {
    translate: 2px 2px;
  }
}

/* 加载方块：水平垂直居中；盒子定尺寸，里面的方块填满盒子 */
.ef-button__spinner {
  position: absolute;
  top: 50%;
  translate: 0 -50%;
  pointer-events: none;
}
.ef-button__spinner :deep(.ef-spinner) {
  display: block;
  width: 100%;
  height: 100%;
}

.ef-button__spinner--plain { left: 8px; width: 8px; height: 8px; }
.ef-button--sm .ef-button__spinner--plain { left: 5px; width: 6px; height: 6px; }
.ef-button--lg .ef-button__spinner--plain { left: 11px; width: 10px; height: 10px; }

.ef-button--action .ef-button__action-divider {
  position: absolute;
  top: 17.5%;
  height: 65%;
  pointer-events: none;
  background: color-mix(in srgb, var(--ef-on-action) 10%, transparent);
  transition: background-color var(--ef-duration-fast) var(--ef-ease-standard);
}
.ef-button--action.ef-button--sm .ef-button__action-divider { right: 0.875rem; width: 2px; }
.ef-button--action.ef-button--md .ef-button__action-divider { right: 1.125rem; width: 3px; }
.ef-button--action.ef-button--lg .ef-button__action-divider { right: 1.5rem; width: 3px; }
@media (hover: hover) {
  .ef-button--action:hover .ef-button__action-divider {
    background: color-mix(in srgb, var(--ef-on-action) 15%, transparent);
  }
}
.ef-button--action:active .ef-button__action-divider {
  background: color-mix(in srgb, var(--ef-on-action) 20%, transparent);
}
.ef-button--action.is-disabled .ef-button__action-divider {
  background: color-mix(in srgb, var(--ef-on-disabled) 20%, transparent);
}
.ef-button--action .ef-button__spinner--action { right: 3px; width: 8px; height: 8px; }
.ef-button--action.ef-button--sm .ef-button__spinner--action { right: 3px; }
.ef-button--action.ef-button--md .ef-button__spinner--action { right: 5px; }
.ef-button--action.ef-button--lg .ef-button__spinner--action { right: 6px; width: 12px; height: 12px; }

.ef-button--block { display: flex; width: 100%; }

/* 高对比模式：底色的变化系统不画，悬停时给一条下划线作为反馈；text 本来就有下划线 */
@media (forced-colors: active) {
  .ef-button:not(.ef-button--text):not(.is-disabled):hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  /* 加载中不是禁用：线和字仍用按钮色，链接形态也一样 */
  .ef-button.is-loading:not(.is-disabled) {
    color: ButtonText;
  }
  .ef-button.is-disabled {
    border-color: GrayText;
    color: GrayText;
  }
  /* 底色画的记号改成实色；分隔线不再半透明 */
  .ef-button__divider,
  .ef-button__spinner :deep(.ef-spinner__box),
  .ef-button__spinner-box :deep(.ef-spinner__box),
  .ef-button__action-divider {
    background: ButtonText;
  }
  .ef-button__divider { opacity: 1; }
  @media (hover: hover) {
    .ef-button--action:hover .ef-button__action-divider {
      background: ButtonText;
    }
  }
  .ef-button--action:active .ef-button__action-divider {
    background: ButtonText;
  }
  /* 禁用按钮的竖线、分隔条、加载方块和字一样变灰 */
  .ef-button.is-disabled .ef-button__divider,
  .ef-button.is-disabled .ef-button__spinner :deep(.ef-spinner__box),
  .ef-button.is-disabled .ef-button__spinner-box :deep(.ef-spinner__box),
  .ef-button.is-disabled .ef-button__action-divider {
    background: GrayText;
  }
}
</style>
