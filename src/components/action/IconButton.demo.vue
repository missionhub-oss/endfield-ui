<script setup lang="ts">
/*
 * IconButton 演示：四种变体、plain/floating 各三档尺寸、可切换的开关、
 * 禁用态与禁用+激活态，以及成对翻页钮。
 */
import { ref } from "vue";
import IconButton from "./IconButton.vue";
import { ChevronLeft } from "../../icons/ChevronLeft";
import { ChevronRight } from "../../icons/ChevronRight";
import { Close } from "../../icons/Close";
import { Plus } from "../../icons/Plus";

const sizes = ["sm", "md", "lg"] as const;
const variants = ["plain", "floating", "accent", "inverse"] as const;

const plain = ref(true);
const accent = ref(true);
const inverse = ref(true);
</script>

<template>
  <div class="demo">
    <div class="row">
      <IconButton aria-label="关闭"><Close /></IconButton>
      <IconButton aria-label="添加" variant="accent"><Plus /></IconButton>
      <IconButton aria-label="添加" variant="inverse"><Plus /></IconButton>
      <IconButton aria-label="下一页" variant="floating"><ChevronRight /></IconButton>
    </div>

    <div class="sizes">
      <div class="row">
        <IconButton
          v-for="size in sizes"
          :key="`plain-${size}`"
          aria-label="关闭"
          :size="size"
        >
          <Close />
        </IconButton>
      </div>
      <div class="row">
        <IconButton
          v-for="size in sizes"
          :key="`floating-${size}`"
          aria-label="关闭"
          variant="floating"
          :size="size"
        >
          <Close />
        </IconButton>
      </div>
    </div>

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
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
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
.pager__value {
  padding: 0 0.5rem;
  font-family: var(--ef-font-tech);
  font-size: 0.875rem;
  color: var(--ef-ink);
  font-variant-numeric: tabular-nums;
}
</style>
