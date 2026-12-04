<script setup lang="ts">
/*
 * RoundedIconButton 演示：24px 圆形图标按钮、禁用、键盘操作。
 * 纹理是 CSS 等高线占位，不加载官方图片。
 */
import { ref } from "vue";
import RoundedIconButton from "./RoundedIconButton.vue";
import { ChevronLeft } from "../../icons/ChevronLeft";
import { ChevronRight } from "../../icons/ChevronRight";
import { Plus } from "../../icons/Plus";

const clicks = ref(0);
</script>

<template>
  <div class="demo">
    <section>
      <h3>基本</h3>
      <div class="row">
        <RoundedIconButton ariaLabel="上一页" @click="clicks += 1">
          <ChevronLeft :size="16" />
        </RoundedIconButton>
        <RoundedIconButton ariaLabel="下一页" @click="clicks += 1">
          <ChevronRight :size="16" />
        </RoundedIconButton>
        <RoundedIconButton ariaLabel="新建" @click="clicks += 1">
          <Plus :size="16" />
        </RoundedIconButton>
        <output>已操作 {{ clicks }} 次</output>
      </div>
    </section>

    <section>
      <h3>禁用</h3>
      <div class="row">
        <RoundedIconButton ariaLabel="不可用的上一页" disabled>
          <ChevronLeft :size="16" />
        </RoundedIconButton>
        <RoundedIconButton ariaLabel="不可用的新建" disabled>
          <Plus :size="16" />
        </RoundedIconButton>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; color: var(--ef-ink); }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; }
output { font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
</style>
