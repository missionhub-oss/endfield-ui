<script lang="ts">
/*
 * 公开类型：业务 props 之外，原生 <span> 属性（id、aria-*、data-*、事件等）
 * 也在类型里；原生属性只参与类型，不生成运行时 prop，继续经 $attrs 落到根节点。
 */
import type { HTMLAttributes } from "vue";

/** 大块 / 几行文字 / 圆形头像。 */
export type SkeletonVariant = "block" | "text" | "circle";

interface SkeletonOwnProps extends /* @vue-ignore */ HTMLAttributes {
  /** block 默认；text 行高跟随所在位置的字号；circle 圆形。 */
  variant?: SkeletonVariant;
  /** text 的行数，默认 3。多于一行时末行短一截。 */
  lines?: number;
  /** 很轻的明度往返。默认不动。 */
  pulse?: boolean;
  /** data-* 是使用方的透传钩子，不参与运行时 prop 推导。 */
  [key: `data-${string}`]: unknown;
}
</script>

<script setup lang="ts">
/*
 * 骨架：只画大块，不画细节。
 *
 * 用法：
 *   <Skeleton class="h-32" />                   与内容等大的色块，尺寸由 class 给
 *   <Skeleton variant="text" :lines="4" />      四行文字，末行短一截
 *   <Skeleton variant="circle" />               头像、图标
 *   <Skeleton variant="text" pulse />           很轻的明度往返
 *
 * 自身固定对辅助技术隐藏，使用方传 aria-hidden="false" 也盖不掉；
 * “正在加载”由外层区域的 aria-busy="true" 表达。
 */
import { computed, getCurrentInstance, onMounted, onUpdated, useAttrs } from "vue";
import type { ComponentInternalInstance } from "vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<SkeletonOwnProps>(), {
  variant: "block",
  lines: 3,
  pulse: false,
});

const count = computed(() => Math.max(1, Math.floor(props.lines))); // 0 或负数也至少画一行
const lineList = computed(() => Array.from({ length: count.value }, (_, index) => index));

/* 原生入口 variant="" 或 JS 传错值时按 block 画，参考对非 text/circle 一视同仁 */
const shape = computed<SkeletonVariant>(() =>
  props.variant === "text" || props.variant === "circle" ? props.variant : "block",
);

const attrs = useAttrs();

/*
 * 原生 <ef-skeleton> 是 light DOM：宿主是使用方写的那颗元素，模板管不到它。
 * 挂载后把宿主也标记为隐藏，否则宿主上的 aria-label / role 仍会被读屏播报。
 * 属性变化后 Vue 会再次把宿主属性同步成 _props，所以更新时也要补一次；
 * 先比对再写，避免 setAttribute 触发 MutationObserver 后无限重渲染。
 */
const instance = getCurrentInstance() as
  | (ComponentInternalInstance & { ce?: HTMLElement | null })
  | null;
const host = instance?.ce ?? null;

function hideHost() {
  if (host && host.getAttribute("aria-hidden") !== "true") {
    host.setAttribute("aria-hidden", "true");
  }
}

onMounted(hideHost);
onUpdated(hideHost);

/* aria-hidden 固定为 true；class / style 单独合，其余属性照常透传 */
const rootAttrs = computed(() => {
  const { class: _class, style: _style, "aria-hidden": _ariaHidden, ...rest } = attrs;
  if (!host) return rest;

  /*
   * light DOM 下宿主已经占着 id / aria-* / role 和正确的 data-*：
   * 根再写一份会出现重复 id、重复说明；而自定义元素把宿主属性 camelize 后
   * 传进来，data-test 到根上会变成非法的 datatest，索性整条让给宿主。
   */
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rest)) {
    if (key === "id" || key === "role" || key.toLowerCase().startsWith("aria")) continue;
    if (/^data[A-Z]/.test(key)) continue;
    clean[key] = value;
  }
  return clean;
});
</script>

<template>
  <span
    v-bind="rootAttrs"
    aria-hidden="true"
    :data-variant="shape"
    :class="[$attrs.class, 'ef-skeleton', `ef-skeleton--${shape}`, { 'is-pulse': pulse }]"
    :style="$attrs.style"
  >
    <template v-if="shape === 'text'">
      <span
        v-for="index in lineList"
        :key="index"
        :class="[
          'ef-skeleton__line',
          { 'is-short': count > 1 && index === count - 1 },
        ]"
      />
    </template>
  </span>
</template>

<style scoped lang="scss">
/*
 * 默认规则放进 @layer components：Tailwind v4 把工具类放在更靠后的 @layer utilities，
 * 使用方写 h-40 / w-40 / bg-* 不用提高特异性就能盖掉默认值；
 * 没有层叠层的项目里，无层级规则本来就排在所有层之上，同样能覆盖。
 * 层内再用 :where 压到 0 优先级，和参考 cn() 只留一个冲突 class 的效果一致。
 */
@layer components {
  :where(.ef-skeleton) {
    display: block;
    background: var(--ef-surface-muted);
  }

  /* 色块与内容等大：宽高可由使用方的 class 覆盖 */
  :where(.ef-skeleton--block) {
    width: 100%;
    height: 4rem;
  }

  /* 几行文字：间距跟着字号走，字号变了行距一起变 */
  :where(.ef-skeleton--text) {
    display: flex;
    flex-direction: column;
    gap: 0.6em;
    background: none;
  }

  :where(.ef-skeleton--circle) {
    width: 2.5rem;
    height: 2.5rem;
    border-radius: 9999px;
  }

  /* 很轻的明度往返，不是扫光 */
  :where(.ef-skeleton.is-pulse) { animation: ef-pulse 2s ease-in-out infinite; }
}

.ef-skeleton__line {
  display: block;
  width: 100%;
  height: 0.9em;
  background: var(--ef-surface-muted);
}

.ef-skeleton__line.is-short { width: 60%; }

/* 高对比模式：底色被系统换掉，色块就没了——剩一圈 1px 的灰字色轮廓 */
@media (forced-colors: active) {
  .ef-skeleton--block,
  .ef-skeleton--circle,
  .ef-skeleton__line {
    outline: 1px solid GrayText;
    outline-offset: -1px;
  }
}
</style>
