<script lang="ts">
/* 切换器与头像项之间共享的上下文；同文件导出，子组件从这一份 import。 */
import type { InjectionKey, Ref } from "vue";
import type { AvatarSize } from "./Avatar.vue";

export type AvatarSwitcherOrientation = "vertical" | "horizontal";

/** 头像项登记进切换器的信息：翻页钮只跳过没被禁用的项。 */
export type AvatarSwitcherItemInfo = {
  value: string;
  disabled: boolean;
};

export type AvatarSwitcherContext = {
  name: Readonly<Ref<string>>;
  current: Readonly<Ref<string | null>>;
  size: Readonly<Ref<AvatarSize>>;
  select: (value: string) => void;
  registerItem: (item: AvatarSwitcherItemInfo) => () => void;
};

export const avatarSwitcherKey: InjectionKey<AvatarSwitcherContext> =
  Symbol("ef-avatar-switcher");
</script>

<script setup lang="ts">
/*
 * 头像切换：一列圆形头像里选一个，两端各一个圆形翻页钮。
 *
 * 用法：
 *   <AvatarSwitcher v-model="current" aria-label="值班人员">
 *     <AvatarSwitcherItem value="chen" label="陈知远" :src="portrait" />
 *     <AvatarSwitcherItem value="lin" label="林澈" />
 *   </AvatarSwitcher>
 *
 *   <AvatarSwitcher aria-label="人员" orientation="horizontal" loop>
 *     ...
 *   </AvatarSwitcher>
 *
 * 语义是单选组，方向键换人；翻页钮不占 Tab 顺序，到头时禁用（loop 时绕回）。
 * 给根元素一个高度（横排时是宽度）上限，头像会在两个翻页钮之间滚动。
 */
import {
  computed,
  nextTick,
  onMounted,
  onUpdated,
  provide,
  ref,
  useId,
  watch,
} from "vue";
import { ChevronDown } from "../../icons/ChevronDown";
import { ChevronLeft } from "../../icons/ChevronLeft";
import { ChevronRight } from "../../icons/ChevronRight";
import { useControllableState } from "../../composables/useControllableState";
import Avatar from "./Avatar.vue";

/* 透传属性先落到根上，再写单选组语义：外层批量下发 role / aria-* 时不会把语义改掉 */
defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    /** 选的是什么，比如“人员”。单选组必须有的可访问名称。 */
    "aria-label": string;
    /** 选中的那一个的 value；支持 v-model。 */
    modelValue?: string;
    /** 非受控时的初始选中项。 */
    defaultValue?: string;
    /** 竖排（默认）或横排。 */
    orientation?: AvatarSwitcherOrientation;
    /** 头像大小，默认 lg（56px）。 */
    size?: AvatarSize;
    /** 翻到头之后绕回另一头；默认到头时禁用。 */
    loop?: boolean;
    /** 表单字段名：选中的值会随表单提交。 */
    name?: string;
    previousLabel?: string;
    nextLabel?: string;
  }>(),
  {
    orientation: "vertical",
    size: "lg",
    loop: false,
    previousLabel: "上一个",
    nextLabel: "下一个",
  },
);

const emit = defineEmits<{
  (event: "update:modelValue", value: string): void;
  (event: "change", value: string): void;
}>();

const generatedName = useId();
const groupName = computed(() => props.name ?? generatedName);
const vertical = computed(() => props.orientation === "vertical");
/* defineProps 里的 "aria-label" 在运行时是 camelCase 的 ariaLabel */
const ariaLabel = computed(
  () =>
    (props as unknown as { ariaLabel?: string }).ariaLabel ?? "",
);

const [current, setCurrent] = useControllableState<string | null>({
  value: () => props.modelValue,
  defaultValue: props.defaultValue ?? null,
  onChange: (next) => {
    if (next === null) return;
    emit("update:modelValue", next);
    emit("change", next);
  },
});

/* 子项在 setup 时登记自己；翻页钮据此知道前后是谁、哪个被禁用 */
const items = ref<AvatarSwitcherItemInfo[]>([]);
/* 选中的头像滚进来：只动自己的滚动容器，不带着页面一起滚 */
const scrollerRef = ref<HTMLElement | null>(null);

/* 子项重排或中间插入时，登记顺序会停在挂载顺序；按 DOM 里 radiogroup 的实际顺序排回来 */
function syncItemOrder() {
  const scroller = scrollerRef.value;
  if (!scroller) return;
  const rank = new Map<string, number>();
  scroller
    .querySelectorAll<HTMLInputElement>(
      ":scope > .ef-avatar-switcher-item > input[type='radio']",
    )
    .forEach((input, index) => {
      if (!rank.has(input.value)) rank.set(input.value, index);
    });
  if (rank.size === 0) return;
  const ordered = [...items.value].sort(
    (a, b) =>
      (rank.get(a.value) ?? Number.MAX_SAFE_INTEGER) -
      (rank.get(b.value) ?? Number.MAX_SAFE_INTEGER),
  );
  // 顺序没变就不写回，避免自己触发自己的更新
  if (ordered.some((item, index) => item !== items.value[index])) {
    items.value = ordered;
  }
}

/* 子项由父组件 v-for 重排时，父组件更新完 DOM 后再对齐登记顺序 */
onMounted(() => void nextTick(syncItemOrder));
onUpdated(() => void nextTick(syncItemOrder));

function registerItem(item: AvatarSwitcherItemInfo) {
  items.value.push(item);
  return () => {
    const index = items.value.indexOf(item);
    if (index >= 0) items.value.splice(index, 1);
  };
}

const values = computed(() =>
  items.value.filter((item) => !item.disabled).map((item) => item.value),
);
const selectedIndex = computed(() =>
  current.value === null ? -1 : values.value.indexOf(current.value),
);

const previousDisabled = computed(
  () => !props.loop && selectedIndex.value <= 0,
);
const nextDisabled = computed(
  () => !props.loop && selectedIndex.value >= values.value.length - 1,
);

function select(value: string) {
  // 值没变就不通知：单项 + loop 点翻页钮时不该重复 emit
  if (value === current.value) return;
  setCurrent(value);
  // 受控父级可能拒绝新值：下一帧把 radio 的勾选拨回当前状态，DOM 和 data-current 不再分离
  void nextTick(() => {
    const scroller = scrollerRef.value;
    if (!scroller) return;
    scroller
      .querySelectorAll<HTMLInputElement>("input[type='radio']")
      .forEach((input) => {
        input.checked = input.value === current.value;
      });
  });
}

function step(delta: 1 | -1) {
  // 翻页前再对一次 DOM 顺序，父组件没触发更新的重排也不会沿旧顺序走
  syncItemOrder();
  const list = values.value;
  const last = list.length - 1;
  if (last < 0) return;
  const index = selectedIndex.value;
  let next: string | undefined;
  if (index === -1) {
    next = delta === 1 ? list[0] : list[last];
  } else if (props.loop) {
    next = list[(index + delta + list.length) % list.length];
  } else {
    next = list[Math.min(last, Math.max(0, index + delta))];
  }
  if (next !== undefined) select(next);
}

/* 选中的头像滚进来：只动自己的滚动容器，不带着页面一起滚 */
watch(
  [current, vertical],
  async () => {
    await nextTick();
    const scroller = scrollerRef.value;
    const item = scroller?.querySelector<HTMLElement>("[data-current]");
    if (!scroller || !item) return;
    const start = vertical.value ? item.offsetTop : item.offsetLeft;
    const length = vertical.value ? item.offsetHeight : item.offsetWidth;
    const view = vertical.value ? scroller.clientHeight : scroller.clientWidth;
    const scrolled = vertical.value ? scroller.scrollTop : scroller.scrollLeft;
    // 留出选中环和焦点环的位置
    const margin = 12;
    let target = scrolled;
    if (start - margin < scrolled) target = start - margin;
    else if (start + length + margin > scrolled + view) {
      target = start + length + margin - view;
    }
    if (target !== scrolled) {
      scroller.scrollTo?.(vertical.value ? { top: target } : { left: target });
    }
  },
  { immediate: true },
);

provide(avatarSwitcherKey, {
  name: groupName,
  current,
  size: computed(() => props.size),
  select,
  registerItem,
});
</script>

<template>
  <div
    v-bind="$attrs"
    class="ef-avatar-switcher"
    :class="`ef-avatar-switcher--${orientation}`"
    role="radiogroup"
    :aria-label="ariaLabel"
    :aria-orientation="orientation"
    :data-orientation="orientation"
  >
    <!-- 翻页钮不占 Tab 顺序：键盘在单选组里用方向键就够了 -->
    <button
      type="button"
      class="ef-avatar-switcher__nav"
      tabindex="-1"
      data-variant="floating"
      data-size="sm"
      :aria-label="previousLabel"
      :disabled="previousDisabled"
      @click="step(-1)"
    >
      <ChevronDown v-if="vertical" class="ef-avatar-switcher__chevron-up" />
      <ChevronLeft v-else />
    </button>

    <div ref="scrollerRef" class="ef-avatar-switcher__scroller">
      <slot />
    </div>

    <button
      type="button"
      class="ef-avatar-switcher__nav"
      tabindex="-1"
      data-variant="floating"
      data-size="sm"
      :aria-label="nextLabel"
      :disabled="nextDisabled"
      @click="step(1)"
    >
      <ChevronDown v-if="vertical" />
      <ChevronRight v-else />
    </button>
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-avatar-switcher {
  /* 比容器宽的时候缩到容器宽度：头像在翻页钮之间滚动，不撑破页面 */
  display: inline-flex;
  max-width: 100%;
  align-items: center;
  gap: 0.25rem;
}

.ef-avatar-switcher--vertical { flex-direction: column; }
.ef-avatar-switcher--horizontal { flex-direction: row; }

.ef-avatar-switcher__chevron-up { rotate: 180deg; }

/* 翻页钮：和 IconButton 的 floating/sm 同一种白圆钮，但不依赖它的标签实现 */
.ef-avatar-switcher__nav {
  position: relative;
  display: inline-flex;
  width: 2rem;
  height: 2rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: 9999px;
  background: var(--ef-neutral-50);
  color: var(--ef-neutral-900);
  box-shadow: var(--ef-shadow-sm);
  /* 和 IconButton 一样不写 cursor：启用态沿用全局 button 的默认光标，200ms 过渡悬停/按下不跳变 */
  transition:
    background-color var(--ef-duration-fast) var(--ef-ease-standard),
    border-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring;

  /* 32px 比触屏最小点击区小，用伪元素向外补到 40px */
  &::after {
    content: "";
    position: absolute;
    inset: -0.25rem;
  }

  :deep(svg) {
    width: 1rem;
    height: 1rem;
  }

  &:hover:not(:disabled) { background: var(--ef-neutral-200); }
  &:active:not(:disabled) { background: var(--ef-neutral-300); }

  &:disabled {
    cursor: not-allowed;
    background: var(--ef-neutral-50);
    color: var(--ef-neutral-400);
  }
}

/* 高对比下底色被系统接管：补 1px 系统线，圆钮和禁用态的边界都还在 */
@media (forced-colors: active) {
  .ef-avatar-switcher__nav {
    border: 1px solid ButtonText;
    color: ButtonText;

    /* 线从里沿占 1px，伪元素多补 1px 才还是 40px 命中区 */
    &::after { inset: -0.3125rem; }

    &:disabled {
      border-color: GrayText;
      color: GrayText;
    }
  }
}

.ef-avatar-switcher__scroller {
  position: relative;
  display: flex;
  /* 0% 在自动高度的纵向 flex 里按内容撑开；0 会解析成 0px，把滚动区压成只留内边距的 24px */
  flex: 1 1 0%;
  min-width: 0;
  min-height: 0;
  gap: 1rem;
  /* 内边距给选中环和焦点环留位置，否则会被滚动容器裁掉 */
  padding: 0.75rem;
  scrollbar-width: none;

  /* Avatar 总会渲染 fallback；有图时让它退出 flex 排版，否则图和首字并排把图片挤偏 */
  :deep(.ef-avatar:has(.ef-avatar__image) .ef-avatar__fallback) {
    display: none;
  }
}

.ef-avatar-switcher__scroller::-webkit-scrollbar { display: none; }

.ef-avatar-switcher--vertical .ef-avatar-switcher__scroller {
  flex-direction: column;
  overflow-x: hidden;
  overflow-y: auto;
}

.ef-avatar-switcher--horizontal .ef-avatar-switcher__scroller {
  flex-direction: row;
  overflow-x: auto;
  overflow-y: hidden;
}
</style>
