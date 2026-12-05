<script lang="ts">
/*
 * 属性面：根节点是原生 <label>，接受 label 的全部属性
 * （title、aria-*、data-*、事件等）；自有 prop 由组件自己管。
 * @vue-ignore 只影响运行时：这些属性不注册成 props，继续作为 attrs 落到根节点。
 */
import type { LabelHTMLAttributes } from "vue";

interface AvatarSwitcherItemOwnProps {
  value: string;
  /** 名字：这一项的可访问名称，没有图时显示它的首字。 */
  label: string;
  /** 头像图片地址。 */
  src?: string;
  disabled?: boolean;
  /** 主题覆盖和测试常用的原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
}

interface AvatarSwitcherItemProps
  extends /* @vue-ignore */ LabelHTMLAttributes,
    AvatarSwitcherItemOwnProps {}
</script>

<script setup lang="ts">
/*
 * 头像切换里的一项：一个原生 radio 叠在圆形头像上。
 * 直接放在 AvatarSwitcher 里；radio 的名称由切换器统一给。
 *
 * 用法：
 *   <AvatarSwitcherItem value="chen" label="陈知远" :src="portrait" />
 *   <AvatarSwitcherItem value="guest" label="访客" disabled>
 *     <Lock />
 *   </AvatarSwitcherItem>
 */
import { computed, inject, onBeforeUnmount, reactive, watch } from "vue";
import { avatarSwitcherKey } from "./AvatarSwitcher.vue";
import Avatar, { initialsOf } from "./Avatar.vue";

/* label 上的其余属性（class/style、data-* 和 aria-*）显式落到根节点，和参考里的 {...props} 一致 */
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<AvatarSwitcherItemProps>(), {
  disabled: false,
});

const context = inject(avatarSwitcherKey);
if (!context) {
  throw new Error("AvatarSwitcherItem 要放在 AvatarSwitcher 里面");
}

/* 翻页钮要知道这一项是否可选，所以把会变的两个字段做成响应式记录 */
const info = reactive({ value: props.value, disabled: props.disabled });
watch(
  () => props.value,
  (value) => (info.value = value),
);
watch(
  () => props.disabled,
  (disabled) => (info.disabled = disabled),
);
const unregister = context.registerItem(info);
onBeforeUnmount(unregister);

const checked = computed(() => context.current.value === props.value);
const groupName = computed(() => context.name.value);
const avatarSize = computed(() => context.size.value);
/* 原生 Web Components 下 Avatar 的空 slot 会被当成真实内容，首字兜底要在这一层也给一份 */
const initials = computed(() => initialsOf(props.label));
</script>

<template>
  <label
    v-bind="$attrs"
    class="ef-avatar-switcher-item"
    :class="{ 'is-disabled': disabled }"
    :data-current="checked ? '' : undefined"
  >
    <input
      class="ef-avatar-switcher-item__input"
      type="radio"
      :name="groupName"
      :value="value"
      :checked="checked"
      :disabled="disabled"
      :aria-label="label"
      @change="context.select(value)"
    />
    <Avatar
      class="ef-avatar-switcher-item__avatar"
      :name="label"
      :src="src"
      alt=""
      :size="avatarSize"
      :selected="checked"
    >
      <slot>{{ initials }}</slot>
    </Avatar>
  </label>
</template>

<style scoped lang="scss">
/*
 * 内建样式放在 :where 里（零特异性）：参考把 className 合并在内建类之后，
 * 使用方写 rounded-none / cursor-default 这类自己的类时，能真的盖过默认布局和光标。
 */
:where(.ef-avatar-switcher-item) {
  position: relative;
  display: flex;
  flex-shrink: 0;
  border-radius: 9999px;
  cursor: pointer;
}

/* 禁用态用类表达，和参考的条件类一致；根节点只保留参考有的 data-current */
:where(.ef-avatar-switcher-item.is-disabled) { cursor: not-allowed; }

/* 原生 radio 铺满整个头像，透明；视觉由下面的 Avatar 画 */
.ef-avatar-switcher-item__input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  appearance: none;
  border: 0;
  border-radius: 9999px;
  outline: none;
  cursor: inherit;
}

.ef-avatar-switcher-item__avatar {
  pointer-events: none;
  /* 选中不只靠那一圈黄：其余的退后一档 */
  opacity: 0.6;
  transition: opacity var(--ef-duration-fast) var(--ef-ease-standard);
}

.ef-avatar-switcher-item:hover .ef-avatar-switcher-item__avatar { opacity: 1; }
.ef-avatar-switcher-item[data-current] .ef-avatar-switcher-item__avatar { opacity: 1; }
.ef-avatar-switcher-item.is-disabled .ef-avatar-switcher-item__avatar,
.ef-avatar-switcher-item.is-disabled:hover .ef-avatar-switcher-item__avatar {
  opacity: 0.3;
}

/* 焦点环画在选中环（6px）外面，隔 1px；高对比模式下颜色由系统强制，不写死 Highlight */
.ef-avatar-switcher-item__input:focus-visible + .ef-avatar-switcher-item__avatar {
  outline: 2px solid var(--ef-focus);
  outline-offset: 7px;
}
</style>
