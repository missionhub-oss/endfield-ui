<script setup lang="ts">
/*
 * 主题切换钮：基于 IconButton 与 useTheme，在亮色与暗色之间切换。
 *
 * 用法：
 *   <ThemeSwitch />
 *   <ThemeSwitch light-label="Switch to light mode" dark-label="Switch to dark mode" :default-dark="true" />
 *
 * 日/月两个图标常驻 DOM，由 html[data-theme="dark"] 决定显隐，水合前不闪烁；
 * 点击时直接读取当前 DOM 上的 data-theme，确保图标与切换方向始终一致。
 */
import { computed, onMounted, ref } from "vue";
import { useTheme } from "../../composables/useTheme";
import IconButton, { type IconButtonSize, type IconButtonVariant } from "./IconButton.vue";

const props = withDefaults(
  defineProps<{
    /** 按钮尺寸，透传给 IconButton。 */
    size?: IconButtonSize;
    /** 按钮外观，默认 plain。 */
    variant?: IconButtonVariant;
    /** 当前处于暗色主题时的读屏标签。 */
    lightLabel?: string;
    /** 当前处于亮色主题时的读屏标签。 */
    darkLabel?: string;
    /** SSR 首帧默认主题是否为暗色，用于保持水合前后 aria-label 一致。 */
    defaultDark?: boolean;
  }>(),
  {
    size: "sm",
    variant: "plain",
    lightLabel: "切换至亮色主题",
    darkLabel: "切换至暗色主题",
    defaultDark: false,
  },
);

const { resolvedTheme, setTheme } = useTheme(); // 接入整页主题状态与持久化
const hydrated = ref(false); // 服务端无 localStorage，挂载后再按真实主题更新标签

onMounted(() => {
  hydrated.value = true;
});

const isDark = computed(() => resolvedTheme.value === "dark");
const label = computed(() => {
  const dark = hydrated.value ? isDark.value : props.defaultDark;
  return dark ? props.lightLabel : props.darkLabel;
});

const toggleTheme = () => {
  const current = document.documentElement.dataset.theme === "dark"; // 读取实时 DOM 主题避免图标与操作反向
  setTheme(current ? "light" : "dark");
};
</script>

<template>
  <IconButton
    class="ef-theme-switch"
    :variant="variant"
    :size="size"
    :aria-label="label"
    @click="toggleTheme"
  >
    <svg
      class="ef-theme-switch__sun"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
    <svg
      class="ef-theme-switch__moon"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
    </svg>
  </IconButton>
</template>

<style scoped lang="scss">
/* 日/月图标由根节点 data-theme 直接切换，避免客户端水合前闪烁 */
.ef-theme-switch__moon {
  display: none;
}

:global(html[data-theme="dark"]) .ef-theme-switch__sun {
  display: none;
}

:global(html[data-theme="dark"]) .ef-theme-switch__moon {
  display: block;
}
</style>
