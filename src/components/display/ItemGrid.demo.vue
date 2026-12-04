<script setup lang="ts">
/*
 * ItemGrid 演示：整个矩阵只占一个 Tab 停靠点，进去之后方向键走格子。
 */
import { ref } from "vue";
import ItemGrid from "./ItemGrid.vue";
import ItemSlot from "./ItemSlot.vue";

const items = [
  { name: "碎石", count: 999, rarity: 1, gem: 0 },
  { name: "滤芯", count: 14, rarity: 1, gem: 1 },
  { name: "绝缘胶带", count: 60, rarity: 1, gem: 2 },
  { name: "合金锭", count: 128, rarity: 2, gem: 3 },
  { name: "备用电池", count: 8, rarity: 2, gem: 0 },
  { name: "冷却液", count: 40, rarity: 2, gem: 1 },
  { name: "应急口粮", count: 25, rarity: 2, gem: 2 },
  { name: "高能燃料", count: 36, rarity: 3, gem: 3 },
  { name: "定位信标", count: 1, rarity: 3, gem: 0 },
  { name: "加固板材", count: 22, rarity: 3, gem: 1 },
  { name: "信号中继器", count: 3, rarity: 3, gem: 2 },
  { name: "密封货箱", count: 2, rarity: 4, gem: 3 },
  { name: "校准核心", count: 1, rarity: 4, gem: 0 },
  { name: "测绘底图", count: 5, rarity: 4, gem: 1 },
] as const;

const selected = ref("合金锭");
</script>

<template>
  <div class="demo">
    <section>
      <h3>矩阵：方向键移动</h3>
      <ItemGrid aria-label="物资">
        <ItemSlot
          v-for="item in items"
          :key="item.name"
          :name="item.name"
          :count="item.count"
          :rarity="item.rarity"
          :selected="selected === item.name"
          @click="selected = item.name"
        >
          <span class="gem" :class="`gem--${item.gem}`" />
        </ItemSlot>
        <!-- 不可用的格子和没有 onClick 的格子方向键走不到 -->
        <ItemSlot
          name="过期试剂"
          :count="4"
          :rarity="1"
          unavailable
          disabled
          @click="() => {}"
        >
          <span class="gem gem--b" />
        </ItemSlot>
        <ItemSlot name="未登记的样本" unowned />
      </ItemGrid>
      <p class="note">// {{ selected }}</p>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 1rem; max-width: 34rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.note {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}
.gem {
  display: block;
  width: 66%;
  height: 66%;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--ef-neutral-200), var(--ef-neutral-500));
}
.gem--0 { background: linear-gradient(135deg, color-mix(in srgb, var(--ef-special) 40%, var(--ef-neutral-0)), var(--ef-special)); }
.gem--1 { background: linear-gradient(135deg, color-mix(in srgb, var(--ef-data) 40%, var(--ef-neutral-0)), var(--ef-data)); }
.gem--2 { background: linear-gradient(135deg, color-mix(in srgb, var(--ef-rarity-3) 40%, var(--ef-neutral-0)), var(--ef-rarity-3)); }
.gem--3 { background: linear-gradient(135deg, color-mix(in srgb, var(--ef-rarity-4) 40%, var(--ef-neutral-0)), var(--ef-rarity-4)); }
</style>
