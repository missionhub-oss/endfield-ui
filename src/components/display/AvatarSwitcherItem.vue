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
import Avatar from "./Avatar.vue";

/* label 上的其余属性（class/style、data-* 和 aria-*）显式落到根节点，和参考里的 {...props} 一致 */
defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    value: string;
    /** 名字：这一项的可访问名称，没有图时显示它的首字。 */
    label: string;
    /** 头像图片地址。 */
    src?: string;
    disabled?: boolean;
  }>(),
  { disabled: false },
);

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
</script>

<template>
  <label
    v-bind="$attrs"
    class="ef-avatar-switcher-item"
    :data-current="checked ? '' : undefined"
    :data-disabled="disabled ? '' : undefined"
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
      <slot />
    </Avatar>
  </label>
</template>

<style scoped lang="scss">
.ef-avatar-switcher-item {
  position: relative;
  display: flex;
  flex-shrink: 0;
  border-radius: 9999px;
  cursor: pointer;

  &[data-disabled] { cursor: not-allowed; }
}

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
.ef-avatar-switcher-item[data-disabled] .ef-avatar-switcher-item__avatar,
.ef-avatar-switcher-item[data-disabled]:hover .ef-avatar-switcher-item__avatar {
  opacity: 0.3;
}

/* 焦点环画在选中环（6px）外面，隔 1px */
.ef-avatar-switcher-item__input:focus-visible + .ef-avatar-switcher-item__avatar {
  outline: 2px solid var(--ef-focus);
  outline-offset: 7px;
}

@media (forced-colors: active) {
  .ef-avatar-switcher-item__input:focus-visible + .ef-avatar-switcher-item__avatar {
    outline: 2px solid Highlight;
  }
}
</style>
