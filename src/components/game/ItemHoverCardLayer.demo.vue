<script setup lang="ts">
/*
 * ItemHoverCardLayer 演示：一个监听层服务整格物品卡。
 * 宿主带 data-item-tooltip-id（ItemCard 的 item-id 会自动生成），
 * resolveItem 用同一个物品换稀有度，展示六档标题。
 */
import { ref } from "vue";
import ItemCard from "./ItemCard.vue";
import ItemHoverCardLayer from "./ItemHoverCardLayer.vue";
import type { ItemTooltipItem } from "./ItemTooltipCard.vue";
import { prism } from "./demo-art";

const grid = ref<HTMLElement | null>(null);
const lastOpen = ref("—");

const base: Omit<ItemTooltipItem, "rarity"> = {
  name: "协议棱柱组",
  iconUrl: prism,
  category: "干员培养素材",
  usage: "用于干员技能等级提升的素材。",
  description:
    "以协议技术特制的晶体棱柱组，使用了高级结晶法，配合其他设备可以提高人体对强化物质的吸收比率。",
  obtainWays: [
    { id: "dungeon", name: "协议空间·技能提升", href: "#skill-training" },
    { id: "shop", name: "采购中心-集成配额交易", href: "#shop" },
    { id: "explore", name: "冒险探索获取" },
  ],
};

function resolveItem(id: string): ItemTooltipItem {
  return { ...base, rarity: Number(id) || 1 };
}

function onChange(open: boolean) {
  lastOpen.value = open ? "打开" : "关闭";
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>网格监听层</h3>
      <div ref="grid" class="grid">
        <div v-for="level in [1, 2, 3, 4, 5, 6]" :key="level" class="cell">
          <ItemCard
            kind="item"
            :name="`稀有度 ${level}`"
            :image-url="prism"
            :rarity="level"
            :item-id="String(level)"
            href="#item"
          />
          <span class="caption">稀有度 {{ level }}</span>
        </div>

        <ItemHoverCardLayer
          :root="grid"
          :resolve-item="resolveItem"
          :disable-on-mobile="false"
          @open-change="onChange"
        />
      </div>
      <p class="note">最近状态：{{ lastOpen }}；一个层同时服务六个宿主。</p>
    </section>

    <section>
      <h3>没有缓存数据</h3>
      <div class="grid">
        <button type="button" class="trigger" data-item-tooltip-id="missing">
          没有缓存数据的宿主
        </button>
        <ItemHoverCardLayer
          :resolve-item="() => null"
          :disable-on-mobile="false"
        />
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  color: var(--ef-ink-secondary);
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
.grid { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 1rem; }
.cell { display: grid; gap: 0.5rem; justify-items: center; }
.caption { color: var(--ef-ink-secondary); font-size: var(--ef-text-xs); }
.note { margin: 0; color: var(--ef-ink-secondary); font-size: var(--ef-text-xs); }
.trigger {
  padding: 0.625rem 1rem;
  border: 1px solid var(--ef-line-strong);
  background: var(--ef-surface-raised);
  color: var(--ef-ink);
  font: inherit;
  font-size: var(--ef-text-sm);
  cursor: pointer;
}
</style>
