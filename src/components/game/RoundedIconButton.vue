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
 *
 * 必须给 aria-label：图标本身对读屏隐藏。
 * 纹理用重复径向渐变画一圈原创等高线，位置与透明度按终末地界面整理，
 * 不请求任何图片。双边线是两层伪元素。
 */
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    /**
     * 纯图标控件必须写 `aria-label`（原生属性，直接透传到 <button>）。
     * 不声明成 prop，避免 Vue 对带连字符 prop 的类型推断问题。
     */
    disabled?: boolean;
    type?: RoundedIconButtonType;
  }>(),
  { disabled: false, type: "button" },
);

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
  width: 1.5rem;
  height: 1.5rem;
  padding: 0;
  border: 0;
  border-radius: 9999px;
  background: #fafafa;
  color: #3c3c3c;
  font: inherit;
  cursor: default;
  box-shadow: 0 0 0.625rem rgb(2 2 2 / 30%);
  transition: background-color 150ms ease;
  @include game-focus-ring(3px);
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

/* 原创等高线占位：三组同心椭圆，40% 透明度，和原纹理的密度接近 */
.ef-rounded-icon-button__texture {
  background:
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
    );
  opacity: 0.4;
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
  z-index: 2;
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
