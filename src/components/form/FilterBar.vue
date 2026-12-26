<script lang="ts">
/*
 * 筛选工具条的公开类型。
 *
 * 用法见下方 <script setup> 的文件头。
 */

/** 一个已经生效的条件；画成一颗可以单独移除的标签。 */
export type FilterBarItem = {
  /** 移除时原样交回，通常是查询参数名。 */
  key: string;
  /** 条件的值，比如“第七勘探区”。 */
  label: string;
  /** 条件属于哪一项，比如“地区”。 */
  group?: string;
};

export type FilterBarProps = {
  /** 已经生效的条件。为空时不占高度。 */
  items?: readonly FilterBarItem[];
  /** 滚动时停在视口顶部；顶部已有固定栏时用 --ef-filter-bar-top 让开。 */
  sticky?: boolean;
  /** 窄屏上打开筛选抽屉的按钮，也是抽屉的标题。 */
  filtersLabel?: string;
  /** 不常用条件的按钮文字；传了才出现，内容写在 #more 里。 */
  moreLabel?: string;
  /** 抽屉底部收起抽屉的按钮。 */
  applyLabel?: string;
  /** 清掉全部条件的按钮。 */
  clearLabel?: string;
  /** 读屏听到的移除动作，后面接条件名。 */
  removeLabel?: string;
  /** 抽屉关闭图标的可访问名称。 */
  closeLabel?: string;
};
</script>

<script setup lang="ts">
/*
 * 筛选工具条：搜索、筛选控件、排序放在一行，已选条件变成可移除的标签。
 *
 * 用法：
 *   <FilterBar :items="active" sticky aria-label="筛选档案" @remove="drop" @clear="reset">
 *     <template #search><Input v-model="query" type="search" aria-label="搜索" /></template>
 *     <Select v-model="region" inline-label="地区" :items="regions" />
 *     <Select v-model="kind" inline-label="类别" :items="kinds" />
 *     <template #end><Select v-model="sort" inline-label="排序" :items="sorts" /></template>
 *     <template #summary>共 128 条</template>
 *   </FilterBar>
 *
 * 不常用的条件放进 #more 并写上 more-label，宽屏收在气泡卡片里：
 *   <FilterBar more-label="更多"><template #more><Switch v-model="ready">只看可领取</Switch></template></FilterBar>
 *
 * 900px 以下只留搜索和“筛选”按钮，默认插槽、#more 与 #end 的控件收进底部抽屉。
 * 同一份控件同一时刻只渲染一处，里面的 id 不会重复。
 * 条件的状态由使用方管理，这里只负责排布和发出 remove / clear。
 */
import { nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import Button from "../action/Button.vue";
import DialogClose from "../overlay/DialogClose.vue";
import Drawer from "../overlay/Drawer.vue";
import Popover from "../overlay/Popover.vue";
import { Close } from "../../icons/Close";

withDefaults(defineProps<FilterBarProps>(), {
  items: () => [],
  sticky: false,
  filtersLabel: "筛选",
  applyLabel: "查看结果",
  clearLabel: "清除全部",
  removeLabel: "移除",
  closeLabel: "关闭",
});

const emit = defineEmits<{
  remove: [key: string];
  clear: [];
}>();

/* 和样式里的断点同一个值：首屏先由 CSS 藏起控件，挂载后再换成抽屉 */
const COMPACT_QUERY = "(max-width: 56.25rem)";

const compact = ref(false);
const drawerOpen = ref(false);
let media: MediaQueryList | undefined;

function syncCompact() {
  compact.value = media?.matches ?? false;
  if (!compact.value) drawerOpen.value = false; // 拉宽窗口后控件回到工具条，抽屉没有留着的理由
}

onMounted(() => {
  if (typeof window.matchMedia !== "function") return;
  media = window.matchMedia(COMPACT_QUERY);
  syncCompact();
  media.addEventListener("change", syncCompact);
});

onBeforeUnmount(() => media?.removeEventListener("change", syncCompact));

const root = ref<HTMLElement | null>(null);

/* 标签移除后焦点会掉到 body；接到同一位置的下一颗，全部移除后落在工具条上 */
async function remove(key: string, index: number) {
  emit("remove", key);
  await nextTick();
  const chips = root.value?.querySelectorAll<HTMLElement>(".ef-filter-bar__item");
  const next = chips?.[Math.min(index, chips.length - 1)];
  (next ?? root.value)?.focus({ preventScroll: true });
}

async function clear() {
  emit("clear");
  await nextTick();
  root.value?.focus({ preventScroll: true });
}

function itemName(item: FilterBarItem) {
  return item.group ? `${item.group}：${item.label}` : item.label;
}
</script>

<template>
  <section
    ref="root"
    class="ef-filter-bar"
    :data-sticky="sticky ? '' : undefined"
    tabindex="-1"
  >
    <div class="ef-filter-bar__row">
      <div class="ef-filter-bar__search"><slot name="search" /></div>

      <!-- 宽屏：控件直接排在搜索后面，#end 靠右 -->
      <div v-if="!compact" class="ef-filter-bar__controls">
        <slot />
        <Popover v-if="moreLabel" :aria-label="moreLabel" align="end">
          <template #trigger>
            <Button variant="control" class="ef-filter-bar__more">{{ moreLabel }}</Button>
          </template>
          <div class="ef-filter-bar__sheet"><slot name="more" /></div>
        </Popover>
      </div>
      <div v-if="!compact" class="ef-filter-bar__end"><slot name="end" /></div>

      <!-- 窄屏：同一组控件放进底部抽屉 -->
      <Drawer
        v-model:open="drawerOpen"
        side="bottom"
        :title="filtersLabel"
        :close-label="closeLabel"
        :initial-focus="false"
      >
        <template #trigger>
          <Button variant="control" class="ef-filter-bar__trigger">
            {{ filtersLabel }}
            <span v-if="items.length" class="ef-filter-bar__count">{{ items.length }}</span>
          </Button>
        </template>

        <div class="ef-filter-bar__sheet">
          <slot />
          <slot name="more" />
          <slot name="end" />
        </div>

        <template #footer>
          <Button v-if="items.length" variant="text" @click="emit('clear')">{{ clearLabel }}</Button>
          <DialogClose>
            <Button variant="action">{{ applyLabel }}</Button>
          </DialogClose>
        </template>
      </Drawer>
    </div>

    <!-- 结果说明与已选条件；两样都没有时整行收掉 -->
    <div class="ef-filter-bar__applied">
      <div class="ef-filter-bar__summary"><slot name="summary" /></div>
      <ul v-if="items.length" class="ef-filter-bar__items">
        <li v-for="(item, index) in items" :key="item.key">
          <button
            type="button"
            class="ef-filter-bar__item"
            :data-key="item.key"
            :aria-label="`${removeLabel} ${itemName(item)}`"
            @click="remove(item.key, index)"
          >
            <span v-if="item.group" class="ef-filter-bar__group">{{ item.group }}</span>
            <span class="ef-filter-bar__label">{{ item.label }}</span>
            <Close :size="12" />
          </button>
        </li>
        <li>
          <Button variant="text" size="sm" class="ef-filter-bar__clear" @click="clear">{{ clearLabel }}</Button>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-filter-bar {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.75rem;
  background: var(--ef-surface);
  padding-block: 0.75rem;
  color: var(--ef-ink);
  outline: none;
}

.ef-filter-bar[data-sticky] {
  position: sticky;
  top: var(--ef-filter-bar-top, 0px);
  z-index: 10; /* 盖住列表里带定位的内容，仍低于 --ef-z-float */
  border-bottom: 1px solid var(--ef-line);
}

.ef-filter-bar__row {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.75rem;
}

.ef-filter-bar__search {
  min-width: 12rem;
  flex: 1 1 16rem;
}

.ef-filter-bar__controls,
.ef-filter-bar__end {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.5rem;
}

.ef-filter-bar__controls {
  flex: 0 1 auto;
}

.ef-filter-bar__search:empty,
.ef-filter-bar__controls:empty,
.ef-filter-bar__end:empty,
.ef-filter-bar__summary:empty {
  display: none;
}

/* 下拉框默认占满一行；在工具条里按内容取宽，长标签自己截断 */
.ef-filter-bar__controls > :deep(.ef-select__box),
.ef-filter-bar__end > :deep(.ef-select__box) {
  width: auto;
  max-width: 14rem;
}

.ef-filter-bar__more {
  flex-shrink: 0;
}

/* 多一层选择器：按钮自己的 display 与单个类同级，先后顺序不可靠 */
.ef-filter-bar .ef-filter-bar__trigger {
  display: none;
  flex-shrink: 0;
}

.ef-filter-bar__count {
  margin-left: 0.375rem;
  font-family: var(--ef-font-tech);
  @include tabular;
}

.ef-filter-bar__sheet {
  display: grid;
  gap: 0.75rem;
}

.ef-filter-bar__applied {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;

  /* 没有结果说明也没有条件：不留空行 */
  &:not(:has(> :not(:empty))) {
    display: none;
  }
}

.ef-filter-bar__summary {
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-sm);
}

.ef-filter-bar__items {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;

  > li {
    min-width: 0;
  }
}

.ef-filter-bar__item {
  display: inline-flex;
  max-width: 100%;
  height: 1.75rem;
  align-items: center;
  gap: 0.375rem;
  border: 1px solid var(--ef-line-strong);
  background: var(--ef-surface-raised);
  padding-inline: 0.625rem;
  color: var(--ef-ink);
  font-size: var(--ef-text-xs);
  line-height: 1;
  @include focus-ring;

  > :deep(svg) {
    flex-shrink: 0;
    color: var(--ef-ink-secondary);
  }
}

@media (hover: hover) {
  .ef-filter-bar__item:hover {
    background: var(--ef-surface-muted);

    > :deep(svg) {
      color: var(--ef-ink);
    }
  }
}

.ef-filter-bar__group {
  flex-shrink: 0;
  color: var(--ef-ink-secondary);
}

.ef-filter-bar__label {
  min-width: 0;
  overflow: hidden;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 与 COMPACT_QUERY 同值：挂载前控件先不露出来，避免窄屏首屏闪一下 */
@media (max-width: 56.25rem) {
  .ef-filter-bar__controls,
  .ef-filter-bar__end {
    display: none;
  }

  .ef-filter-bar__search {
    min-width: 0;
  }

  .ef-filter-bar .ef-filter-bar__trigger {
    display: inline-flex;
  }
}
</style>
