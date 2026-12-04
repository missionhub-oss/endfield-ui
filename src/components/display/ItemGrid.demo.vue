<script setup lang="ts">
/*
 * ItemGrid 演示：整个矩阵只占一个 Tab 停靠点，进去之后方向键走格子。
 */
import { h, ref } from "vue";
import { createIcon } from "../../icons";
import ItemGrid from "./ItemGrid.vue";
import ItemSlot from "./ItemSlot.vue";
import Kbd from "./Kbd.vue";

/* 演示用的原创资源图标：简单的几何形，不对应任何官方素材 */
const OreIcon = createIcon("OreIcon", () =>
  h("path", {
    d: "M7 4h10l5 8-5 8H7l-5-8z",
    fill: "currentColor",
    stroke: "none",
  }),
);
const FuelIcon = createIcon("FuelIcon", () =>
  h("path", {
    d: "M12 3l8 9-8 9-8-9z",
    fill: "currentColor",
    stroke: "none",
  }),
);
const CrateIcon = createIcon("CrateIcon", () =>
  h("path", { d: "M4 4h16v16H4zM4 12h16", "stroke-width": 3 }),
);

const items = [
  { name: "碎石", count: 999, rarity: 1, icon: OreIcon },
  { name: "滤芯", count: 14, rarity: 1, icon: CrateIcon },
  { name: "绝缘胶带", count: 60, rarity: 1, icon: CrateIcon },
  { name: "合金锭", count: 128, rarity: 2, icon: OreIcon },
  { name: "备用电池", count: 8, rarity: 2, icon: FuelIcon },
  { name: "冷却液", count: 40, rarity: 2, icon: FuelIcon },
  { name: "应急口粮", count: 25, rarity: 2, icon: CrateIcon },
  { name: "高能燃料", count: 36, rarity: 3, icon: FuelIcon },
  { name: "定位信标", count: 1, rarity: 3, icon: FuelIcon },
  { name: "加固板材", count: 22, rarity: 3, icon: CrateIcon },
  { name: "信号中继器", count: 3, rarity: 3, icon: OreIcon },
  { name: "密封货箱", count: 2, rarity: 4, icon: CrateIcon },
  { name: "校准核心", count: 1, rarity: 4, icon: OreIcon },
  { name: "测绘底图", count: 5, rarity: 4, icon: CrateIcon },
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
          <component :is="item.icon" :size="32" />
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
          <FuelIcon :size="32" />
        </ItemSlot>
        <ItemSlot name="未登记的样本" unowned />
      </ItemGrid>
      <p class="hint">
        <Kbd>←</Kbd>
        <Kbd>↑</Kbd>
        <Kbd>↓</Kbd>
        <Kbd>→</Kbd>
        <span>移动</span>
        <Kbd>Enter</Kbd>
        <span>选中</span>
        <span class="note">// {{ selected }}</span>
      </p>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 1rem; max-width: 28rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.hint {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 0.5rem;
  margin-top: 0.75rem;
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}
.note {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}
</style>
