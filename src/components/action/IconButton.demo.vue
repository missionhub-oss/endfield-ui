<script setup lang="ts">
/*
 * IconButton 演示：一比一复刻参考四个故事。
 *
 * 变体：24px 间距；尺寸：内外都 16px；开关与禁用：16px；
 * 成对翻页钮：内边距 6px、缝 8px、数字左右 8px。
 */
import { ref } from "vue";
import IconButton from "./IconButton.vue";
import { ChevronLeft } from "../../icons/ChevronLeft";
import { ChevronRight } from "../../icons/ChevronRight";
import { Close } from "../../icons/Close";
import { Plus } from "../../icons/Plus";

const sizes = ["sm", "md", "lg"] as const;
const variants = ["plain", "floating", "accent", "inverse"] as const;
const variantsWithIcons = ["plain", "floating"] as const;

const plain = ref(true);
const accent = ref(true);
const inverse = ref(true);
</script>

<template>
  <div class="demo">
    <!-- 变体：参考 gap-6 = 24px -->
    <div class="row row--variants">
      <IconButton aria-label="关闭" variant="plain"><Close /></IconButton>
      <IconButton aria-label="添加" variant="accent"><Plus /></IconButton>
      <IconButton aria-label="添加" variant="inverse"><Plus /></IconButton>
      <IconButton aria-label="下一页" variant="floating"><ChevronRight /></IconButton>
    </div>

    <!-- 尺寸：plain / floating 各一列三档，内外都是 16px -->
    <div class="sizes">
      <div v-for="variant in variantsWithIcons" :key="variant" class="row">
        <IconButton
          v-for="size in sizes"
          :key="`${variant}-${size}`"
          aria-label="关闭"
          :variant="variant"
          :size="size"
        >
          <Close />
        </IconButton>
      </div>
    </div>

    <!-- 开关：三种变体都能来回切 -->
    <div class="row">
      <IconButton
        aria-label="收藏"
        variant="plain"
        :pressed="plain"
        @click="plain = !plain"
      >
        <Plus />
      </IconButton>
      <IconButton
        aria-label="收藏"
        variant="accent"
        :pressed="accent"
        @click="accent = !accent"
      >
        <Plus />
      </IconButton>
      <IconButton
        aria-label="收藏"
        variant="inverse"
        :pressed="inverse"
        @click="inverse = !inverse"
      >
        <Plus />
      </IconButton>
    </div>

    <div class="row">
      <IconButton aria-label="关闭" disabled><Close /></IconButton>
      <IconButton aria-label="添加" variant="accent" disabled><Plus /></IconButton>
      <IconButton aria-label="上一页" variant="floating" disabled>
        <ChevronLeft />
      </IconButton>
    </div>

    <!-- 禁用 + 激活：按住时不得闪回激活色 -->
    <div class="row">
      <IconButton
        v-for="variant in variants"
        :key="`disabled-pressed-${variant}`"
        :aria-label="`禁用且激活（${variant}）`"
        :variant="variant"
        disabled
        pressed
      >
        <Plus />
      </IconButton>
    </div>

    <!-- 成对的翻页钮：圆胶囊底、内边距 6px、缝 8px -->
    <div class="pager">
      <IconButton aria-label="上一个" variant="floating" disabled>
        <ChevronLeft />
      </IconButton>
      <span class="pager__value">1 / 4</span>
      <IconButton aria-label="下一个" variant="floating">
        <ChevronRight />
      </IconButton>
    </div>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 1.5rem; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; }
/* 参考的变体行是 gap-6 = 24px，比其余几行宽一档 */
.row--variants { gap: 1.5rem; }
.sizes { display: grid; gap: 1rem; }
.pager {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  width: fit-content;
  padding: 0.375rem;
  border-radius: 9999px;
  background: var(--ef-surface-muted);
}
/* 数字不换行也不被按钮挤窄：极窄容器里只会整条溢出，不会折行 */
.pager__value {
  flex-shrink: 0;
  padding: 0 0.5rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-sm);
  line-height: var(--ef-text-sm--line-height);
  color: var(--ef-ink);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
</style>
