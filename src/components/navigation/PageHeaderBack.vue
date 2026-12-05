<script lang="ts">
/*
 * 页头返回方块的公开类型。
 */
import type { ButtonHTMLAttributes, Component } from "vue";

/*
 * 组件自己的 props；运行时只声明这些，其余原生 <button> 属性继续走 attrs。
 * 分两层写：运行时用的本地类型不 extends 导入类型，否则自有字段和导入类型
 * 写在同一接口里时，编译器可能整段丢掉运行时 props（src/props-contract.test.ts 会抓）。
 */
type PageHeaderBackOwnProps = {
  /** 默认"返回"。建议写成"返回某某"。模板里写 aria-label。 */
  ariaLabel?: string;
  /** 传了就渲染成链接。 */
  href?: string;
  /**
   * 用这个元素代替 <a>（路由库的链接组件）。传了就按链接处理。
   * 组件要把 attrs 落到根元素上（`inheritAttrs: false` 时手动 `v-bind="$attrs"`），
   * 否则方块类名、`data-page-header-back` 和 ARIA 不会生效。
   */
  as?: string | Component;
  target?: string;
  rel?: string;
  disabled?: boolean;
};

/*
 * 原生 button 属性：id / form / name / value / tabindex / data-* / aria-* 都在里面。
 * type 不进类型面（参考从按钮属性里把它剔除了）：组件固定输出 type="button"，
 * 表单里的返回不该提交；disabled 由组件自己接管。
 */
type PageHeaderBackNativeProps = Omit<ButtonHTMLAttributes, "type" | "disabled"> & {
  /** 主题覆盖和测试常用的原生 data-* 钩子。 */
  [key: `data-${string}`]: unknown;
};

/** 公开类型：自有 props + 原生 button 属性，方便 TSX / h() 使用。 */
export type PageHeaderBackProps = PageHeaderBackOwnProps & PageHeaderBackNativeProps;
</script>

<script setup lang="ts">
/*
 * 页头里的返回：40px 的深灰斜纹方块加一个左箭头，`back` 按钮收成的图标形态。
 *
 * 用法：
 *   <PageHeaderBack @click="history.back()" />
 *   <PageHeaderBack href="/archive" aria-label="返回档案" />
 *   <PageHeaderBack :as="RouterLink" to="/archive" aria-label="返回档案" />
 */
import { computed, mergeProps, useAttrs } from "vue";
import { ArrowLeft } from "../../icons/ArrowLeft";
import { useIsCustomElement } from "../../composables/useIsCustomElement";

const props = withDefaults(defineProps<PageHeaderBackOwnProps>(), {
  ariaLabel: "返回",
  disabled: false,
});

/*
 * attrs 手动铺在根元素上：先铺 $attrs，再写固定的 type / data / class，
 * 这样调用方传 type="submit" 也盖不掉参考锁死的 type="button"。
 * 路由链接组件的 to / 事件仍然能透传过去。
 */
defineOptions({ inheritAttrs: false });

const emit = defineEmits<{ click: [event: MouseEvent] }>();
const isCustomElement = useIsCustomElement();

const attrs = useAttrs();

const isLink = computed(
  () => props.href !== undefined || props.as !== undefined,
);
const tag = computed(() => props.as ?? (isLink.value ? "a" : "button"));

/* 禁用的链接去掉地址，保留 link 角色；按钮交给原生 disabled */
const linkHref = computed(() =>
  props.href !== undefined && !props.disabled ? props.href : undefined,
);

function handleClick(event: MouseEvent) {
  if (props.disabled) {
    event.preventDefault();
    return;
  }
  /* 自定义元素下原生冒泡已足够，再 emit 会让宿主收到两次 */
  if (!isCustomElement) emit("click", event);
}

/* 只绑当前形态用得上的属性，避免 undefined 覆盖自定义链接组件的 href */
const backProps = computed<Record<string, unknown>>(() => ({
  "aria-label": props.ariaLabel,
  /* 固定 button：参考把 type 从按钮属性里剔除了，表单里的返回不该提交 */
  ...(tag.value === "button"
    ? { type: "button", disabled: props.disabled }
    : {}),
  ...(isLink.value && props.href !== undefined ? { href: linkHref.value } : {}),
  ...(isLink.value && props.target !== undefined
    ? { target: props.target }
    : {}),
  ...(isLink.value && props.rel !== undefined ? { rel: props.rel } : {}),
  ...(isLink.value && props.disabled
    ? { role: "link", "aria-disabled": "true" }
    : {}),
  onClick: handleClick,
}));

/*
 * 合并顺序就是优先级：$attrs 在前，组件固定值在后。
 * - 路由链接的 to / 自定义事件原样透传；
 * - 调用方写 type="submit" 也盖不掉锁死的 type="button"；
 * - class 走 mergeProps 合并，方块类名不会丢。
 * 每次渲染都重算：$attrs 不是响应式引用，放进 computed 会缓存住旧的 to / 事件。
 */
function controlProps(): Record<string, unknown> {
  return mergeProps(attrs, backProps.value, {
    class: ["ef-page-header-back", { "is-disabled": props.disabled }],
    "data-page-header-back": "",
  });
}
</script>

<template>
  <component :is="tag" v-bind="controlProps()">
    <ArrowLeft :size="20" />
  </component>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/*
 * 尺寸、圆角、布局放进 @layer components 的 :where，权重为 0：
 * Tailwind 把 .size-12 / .rounded-xl 放在更靠后的 @layer utilities，能直接换掉；
 * 未分层项目里使用方的普通 class 也总排在组件样式之后。
 * 和参考用 cn() + tailwind-merge 让 className 替换默认尺寸/圆角的语义对齐。
 */
@layer components {
  :where(.ef-page-header-back) {
    position: relative;
    display: inline-flex;
    width: 2.5rem;
    height: 2.5rem;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    border-radius: var(--ef-radius-sm);
  }
}

/*
 * 底色、字色、阴影、斜纹留在未分层、单类特异性（0,1,0）：
 * reset 里的 `button { background: transparent; color: inherit }` 是未分层的，
 * 放进 @layer 会被它整条压掉，方块会变成透明底。
 * 使用方要换底色时用 --ef-page-header-back-* 变量，或写同层级的规则。
 */
:global(.ef-page-header-back) {
  /* 和参考的 transition-colors 同范围：焦点环、边框、描边也一起补间 */
  transition-property:
    color, background-color, border-color, outline-color,
    text-decoration-color, fill, stroke;
  transition-duration: var(--ef-duration-fast);
  transition-timing-function: var(--ef-ease-standard);

  /* 有意不随主题翻转：和 back 按钮是同一块深灰 */
  background-color: var(--ef-page-header-back-bg, var(--ef-control));
  color: var(--ef-page-header-back-ink, var(--ef-white));
  box-shadow: var(--ef-shadow-xs);
  @include hatch(var(--ef-neutral-700), 1.5px);
}

:global(.ef-page-header-back:focus-visible) {
  outline: 2px solid var(--ef-focus);
  outline-offset: 2px;
}

:global(.ef-page-header-back:hover:not(.is-disabled)) {
  background-color: var(--ef-neutral-600);
}

:global(.ef-page-header-back:active:not(.is-disabled)) {
  background-color: var(--ef-control-pressed);
}

:global(.ef-page-header-back.is-disabled) {
  cursor: not-allowed;
  /* 禁用态用独立的底/字色变量：换过底色的调用方仍能覆盖禁用配色 */
  background: var(--ef-page-header-back-disabled-bg, var(--ef-disabled));
  background-image: none;
  color: var(--ef-page-header-back-disabled-ink, var(--ef-on-disabled));
  box-shadow: none;
}

@media (forced-colors: active) {
  :global(.ef-page-header-back) {
    border: 1px solid ButtonText;
  }

  :global(.ef-page-header-back.is-disabled) {
    border-color: GrayText;
    color: GrayText;
  }
}
</style>
