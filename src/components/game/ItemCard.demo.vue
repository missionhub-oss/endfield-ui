<script setup lang="ts">
/*
 * ItemCard 演示：六档稀有度、三种底纹、库存、选择/禁用、链接、缺失图片、
 * 长名称窄卡、名称/数量插槽，以及局部亮暗/反转主题。
 */
import { ref } from "vue";
import ItemCard from "./ItemCard.vue";
import {
  bottle,
  bottleContent,
  crystalShell,
  goldTicket,
  prism,
} from "./demo-art";

const items = [
  { kind: "item", name: "协议棱柱组", imageUrl: prism, rarity: 4, count: 12 },
  { kind: "item", name: "晶体外壳", imageUrl: crystalShell, rarity: 2, count: 999 },
  {
    kind: "item",
    name: "赤铜瓶",
    imageUrl: bottle,
    rarity: 3,
    count: 8,
    icon: { iconUrl: bottle, iconContentUrl: bottleContent },
  },
  { kind: "item", name: "折金票", imageUrl: goldTicket, rarity: 4, count: 50000 },
] as const;

const selected = ref(true);
const showImage = ref(false);
const longName = "协议技术特制高级晶体棱柱组";
</script>

<template>
  <div class="demo">
    <section>
      <h3>六档稀有度</h3>
      <div class="row">
        <div v-for="level in [1, 2, 3, 4, 5, 6]" :key="level" class="stack">
          <ItemCard
            kind="item"
            :name="`稀有度 ${level}`"
            :image-url="prism"
            :rarity="level"
          />
          <span class="caption">稀有度 {{ level }}</span>
        </div>
      </div>
    </section>

    <section>
      <h3>物品、武器与敌人底纹</h3>
      <div class="row">
        <div
          v-for="kind in (['item', 'weapon', 'enemy'] as const)"
          :key="kind"
          class="stack"
        >
          <ItemCard
            :kind="kind"
            :name="{ item: '物品背景', weapon: '武器背景', enemy: '敌人背景' }[kind]"
            image-url=""
            :rarity="0"
          />
          <span class="caption">{{ kind }}</span>
        </div>
      </div>
    </section>

    <section>
      <h3>库存数量与外置名称</h3>
      <div class="row">
        <ItemCard
          v-for="item in items"
          :key="item.name"
          v-bind="item"
          variant="inventory"
        />
      </div>
    </section>

    <section>
      <h3>不显示稀有度</h3>
      <div class="row">
        <ItemCard kind="item" name="稀有度 0" :image-url="prism" :rarity="0" />
        <ItemCard kind="item" name="NaN" :image-url="prism" :rarity="Number.NaN" />
        <ItemCard
          kind="item"
          name="图层关闭"
          :image-url="prism"
          :rarity="5"
          :icon="{ iconUrl: prism, iconShowRarity: false }"
        />
      </div>
    </section>

    <section>
      <h3>选择与禁用</h3>
      <div class="row">
        <ItemCard
          kind="item"
          name="可选择"
          :image-url="prism"
          :rarity="4"
          :action="{
            selected,
            onSelect: () => (selected = !selected),
            ariaLabel: '选择协议棱柱组',
          }"
        />
        <ItemCard
          kind="item"
          name="数量不足"
          :image-url="prism"
          :rarity="4"
          :action="{
            selected: false,
            onSelect: () => {},
            disabled: true,
            disabledReason: '数量不足',
          }"
        />
      </div>
    </section>

    <section>
      <h3>链接形态</h3>
      <div class="row">
        <ItemCard
          kind="item"
          name="打开详情"
          :image-url="prism"
          :rarity="4"
          href="#item-details"
        />
      </div>
    </section>

    <section>
      <h3>缺失图片与恢复</h3>
      <div class="row items-end">
        <ItemCard
          kind="item"
          name="协议棱柱组"
          :image-url="showImage ? prism : ''"
          :rarity="4"
        />
        <button type="button" class="plain" @click="showImage = !showImage">
          {{ showImage ? "清空图片" : "显示图片" }}
        </button>
      </div>
    </section>

    <section>
      <h3>80px 窄卡与长名称</h3>
      <div class="row">
        <div class="narrow">
          <ItemCard
            kind="item"
            :name="longName"
            :image-url="prism"
            :rarity="4"
          />
        </div>
      </div>
    </section>

    <section>
      <h3>名称、数量与角标插槽</h3>
      <div class="row">
        <ItemCard
          kind="item"
          name="折金票"
          :image-url="goldTicket"
          :rarity="4"
          :count="12000"
          variant="inventory"
        >
          <template #name="{ name }"><strong>{{ name }}</strong></template>
          <template #count="{ count }">{{ count.toLocaleString("zh-CN") }}</template>
          <template #badges><span class="badge">精选</span></template>
        </ItemCard>
        <ItemCard
          kind="item"
          name="不显示名称"
          :image-url="crystalShell"
          :rarity="2"
          :count="7"
          variant="inventory"
          :show-name="false"
        />
      </div>
    </section>

    <section>
      <h3>局部亮色、暗色与反转</h3>
      <div class="themes">
        <div class="theme theme--light" data-theme="light">
          <ItemCard
            kind="item"
            name="亮色"
            :image-url="prism"
            :rarity="4"
            variant="inventory"
            :count="12"
          />
        </div>
        <div class="theme theme--dark" data-theme="dark">
          <ItemCard
            kind="item"
            name="暗色"
            :image-url="prism"
            :rarity="4"
            variant="inventory"
            :count="12"
          />
        </div>
        <div class="theme theme--inverse" data-theme="inverse">
          <ItemCard
            kind="item"
            name="反转块"
            :image-url="prism"
            :rarity="4"
            variant="inventory"
            :count="12"
          />
        </div>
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
.row { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 1rem; }
.stack { display: grid; gap: 0.5rem; justify-items: center; }
.caption { color: var(--ef-ink-secondary); font-size: var(--ef-text-xs); }
.plain {
  padding: 0.375rem 0.75rem;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface);
  color: var(--ef-ink);
  font: inherit;
  font-size: var(--ef-text-xs);
  cursor: pointer;
}
.narrow { width: 5rem; }
.badge {
  padding: 0 0.25rem;
  background: var(--ef-action);
  color: var(--ef-on-action);
  font-size: var(--ef-text-micro);
}
.themes { display: flex; flex-wrap: wrap; gap: 1rem; }
.theme { display: grid; padding: 1rem; background: var(--ef-surface); }
.theme--dark { background: #141414; }
.theme--inverse { background: #fafafa; }
</style>
