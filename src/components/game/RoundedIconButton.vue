<script lang="ts">
/* 公开类型沿用按钮的原生类型。 */
export type RoundedIconButtonType = "button" | "submit" | "reset";
</script>

<script setup lang="ts">
/*
 * 24px 的圆形图标按钮。
 *
 * 用法：
 *   <RoundedIconButton aria-label="上一页"><ChevronLeft :size="16" /></RoundedIconButton>
 *   <RoundedIconButton aria-label="删除" disabled><Close :size="16" /></RoundedIconButton>
 *   <RoundedIconButton aria-label="提交" type="submit"><Check :size="16" /></RoundedIconButton>
 *
 * 必须给 aria-label：图标本身对读屏隐藏，按钮的可访问名只从这里来。
 * 纹理用重复径向渐变画一圈原创等高线，位置与透明度按终末地界面整理，
 * 不请求任何图片；使用方可用 --ef-game-button-texture 换成自己的授权纹理，
 * 或在祖先加 data-ef-game-images="off" 关掉这层装饰。
 * 双边线是两层伪元素，盖在内容边缘之上（与参考一致）。
 */
import { computed, onMounted, useSlots } from "vue";

const props = withDefaults(
  defineProps<{
    /** 纯图标控件必须写 `aria-label`；它也是按钮唯一的可访问名。 */
    "aria-label": string;
    disabled?: boolean;
    type?: RoundedIconButtonType;
  }>(),
  { disabled: false, type: "button" },
);

/*
 * Vue 运行时把声明成 `aria-label` 的 prop 归一成 ariaLabel，
 * 类型层仍是连字符键，所以这里显式读驼峰键。
 */
const ariaLabel = computed(
  () => (props as unknown as { ariaLabel: string }).ariaLabel,
);

/* 槽位类型与参考的 children: ReactNode 对齐；纯 JS 场景由下面的开发期提醒兜底。 */
defineSlots<{ default: () => unknown }>();

/* 纯 JS / 自定义元素没有类型检查时，开发期提醒不要发空按钮。 */
const slots = useSlots();
if (import.meta.env.DEV) {
  onMounted(() => {
    if (!slots.default) {
      console.warn(
        "[RoundedIconButton] 需要默认插槽里的图标；空按钮没有可显示内容。",
      );
    }
  });
}

const classes = computed(() => ({
  "is-disabled": props.disabled,
}));
</script>

<template>
  <button
    class="ef-rounded-icon-button"
    :class="classes"
    :type="type"
    :disabled="disabled"
    :aria-label="ariaLabel"
  >
    <span class="ef-rounded-icon-button__texture" aria-hidden="true" />
    <span class="ef-rounded-icon-button__border" aria-hidden="true" />
    <span class="ef-rounded-icon-button__content" aria-hidden="true">
      <slot />
    </span>
  </button>
</template>

<style scoped lang="scss">
@use "./game" as *;

.ef-rounded-icon-button {
  @include game-palette;

  position: relative;
  display: inline-flex;
  box-sizing: border-box;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: 9999px;
  background: #fafafa;
  color: #3c3c3c;
  font: inherit;
  cursor: default;
  box-shadow: 0 0 0.625rem rgb(2 2 2 / 30%);
  transition: background-color 150ms ease;

  /* 跟随页面主题的焦点环：暗色主题下是黄环，不再固定近黑色。 */
  &:focus-visible {
    outline: 2px solid var(--ef-focus, #373537);
    outline-offset: 3px;
  }
}

/* 项目尺寸统一用 rem；默认 16px 根字号下就是参考的 24px。
   0 优先级让使用方一个普通类就能改宽高（参考承诺 CSS 可调），
   底色/字色仍留在组件类上，避免被全局 button 重置盖掉。 */
:where(.ef-rounded-icon-button) {
  width: 1.5rem;
  height: 1.5rem;
}

.ef-rounded-icon-button:disabled,
.ef-rounded-icon-button.is-disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 纹理与边线都只作装饰，不拦点击 */
.ef-rounded-icon-button__texture,
.ef-rounded-icon-button__border {
  position: absolute;
  inset: 0;
  border-radius: 9999px;
  pointer-events: none;
}

/*
 * 原创等高线占位：两组同心椭圆，40% 透明度，和原纹理的密度接近。
 * 变量与参考同名；传 url(...) / none 可替换或关闭，定位和裁切与参考一致。
 */
.ef-rounded-icon-button__texture {
  background-image: var(
    --ef-game-button-texture,
    repeating-radial-gradient(
      ellipse at 18% 22%,
      transparent 0 2px,
      rgb(60 60 60 / 0.16) 2px 3px,
      transparent 3px 7px
    ),
    repeating-radial-gradient(
      ellipse at 78% 76%,
      transparent 0 3px,
      rgb(60 60 60 / 0.1) 3px 4px,
      transparent 4px 9px
    )
  );
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
  opacity: 0.4;
}

/* 参考的公开开关：祖先带 data-ef-game-images="off" 时整层纹理不画 */
[data-ef-game-images="off"] .ef-rounded-icon-button__texture {
  display: none;
  background: none;
}

.ef-rounded-icon-button__border {
  z-index: 1;
}

/* 双边线：外圈 1.5px 浅灰，内圈 1px 白 */
.ef-rounded-icon-button__border::before,
.ef-rounded-icon-button__border::after {
  position: absolute;
  inset: 0;
  border-radius: 9999px;
  content: "";
}

.ef-rounded-icon-button__border::before {
  border: 1.5px solid #e6e6e6;
}

.ef-rounded-icon-button__border::after {
  border: 1px solid #fff;
}

.ef-rounded-icon-button__content {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

@media (min-width: 768px) and (hover: hover) and (pointer: fine) {
  .ef-rounded-icon-button:not(:disabled):hover {
    background: var(--ef-game-yellow);
  }

  .ef-rounded-icon-button:not(:disabled):active {
    background: var(--ef-game-yellow-hover);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ef-rounded-icon-button {
    transition: none;
  }
}

@media (forced-colors: active) {
  .ef-rounded-icon-button {
    border: 1px solid ButtonText;
    background: ButtonFace;
    color: ButtonText;
    box-shadow: none;
  }

  .ef-rounded-icon-button:disabled {
    border-color: GrayText;
    color: GrayText;
  }

  .ef-rounded-icon-button__texture,
  .ef-rounded-icon-button__border {
    display: none;
  }
}
</style>
