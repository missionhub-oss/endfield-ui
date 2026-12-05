<script setup lang="ts">
/*
 * ItemSlot 演示：四档稀有度、全部状态、矩阵里的单选、4:5 的格子。
 */
import { ref } from "vue";
import ItemSlot from "./ItemSlot.vue";

const gemClasses = ["gem--a", "gem--b", "gem--c", "gem--d"];

const inventory = [
  { name: "碎石", count: 999, rarity: 1, gem: 0, isNew: false, locked: false, unowned: false },
  { name: "合金锭", count: 128, rarity: 2, gem: 1, isNew: false, locked: false, unowned: false },
  { name: "高能燃料", count: 36, rarity: 3, gem: 2, isNew: true, locked: false, unowned: false },
  { name: "密封货箱", count: 2, rarity: 4, gem: 3, isNew: false, locked: true, unowned: false },
  { name: "滤芯", count: 14, rarity: 1, gem: 0, isNew: false, locked: false, unowned: false },
  { name: "备用电池", count: 8, rarity: 2, gem: 2, isNew: false, locked: false, unowned: false },
  { name: "定位信标", count: 1, rarity: 3, gem: 1, isNew: false, locked: false, unowned: false },
  { name: "未登记的样本", count: undefined, rarity: undefined, gem: 0, isNew: false, locked: false, unowned: true },
] as const;

const selected = ref("合金锭");

/* 路由链接替身：演示 `as` 形态下 to 与根属性分流，不依赖真实路由器 */
const DemoLink = {
  props: { to: { type: String, required: true } },
  template: "<a :href=\"to\"><slot /></a>",
};

const states = [
  ["默认", {}],
  ["选中", { selected: true }],
  ["锁定", { locked: true }],
  ["未获得", { unowned: true, count: undefined, rarity: undefined }],
  ["新获得", { isNew: true }],
  ["已装备", { badge: "甲" }],
  ["售罄", { unavailable: "售罄" }],
  ["不可用", { unavailable: true }],
  ["静态禁用", { disabled: true }],
] as const;
</script>

<template>
  <div class="demo">
    <section>
      <h3>稀有度</h3>
      <div class="grid grid--four">
        <ItemSlot name="碎石" :count="999" :rarity="1">
          <span class="gem gem--a" />
        </ItemSlot>
        <ItemSlot name="合金锭" :count="128" :rarity="2">
          <span class="gem gem--b" />
        </ItemSlot>
        <ItemSlot name="高能燃料" :count="36" :rarity="3">
          <span class="gem gem--c" />
        </ItemSlot>
        <ItemSlot name="密封货箱" :count="2" :rarity="4">
          <span class="gem gem--d" />
        </ItemSlot>
      </div>
    </section>

    <section>
      <h3>状态</h3>
      <div class="states">
        <figure v-for="[caption, props] in states" :key="caption">
          <ItemSlot
            name="合金锭"
            :count="12"
            :rarity="2"
            v-bind="props"
          >
            <span class="gem gem--b" />
          </ItemSlot>
          <figcaption>{{ caption }}</figcaption>
        </figure>
      </div>
    </section>

    <section>
      <h3>矩阵里的单选</h3>
      <div class="grid grid--four">
        <ItemSlot
          v-for="item in inventory"
          :key="item.name"
          :name="item.name"
          :count="item.count"
          :rarity="item.rarity"
          :is-new="item.isNew"
          :locked="item.locked"
          :unowned="item.unowned"
          :selected="selected === item.name"
          @click="selected = item.name"
        >
          <span class="gem" :class="gemClasses[item.gem]" />
        </ItemSlot>
      </div>
      <p class="note">// {{ selected }}</p>
    </section>

    <section>
      <h3>链接与路由链接</h3>
      <div class="states">
        <figure>
          <ItemSlot name="合金锭" href="#alloy" :count="12" :rarity="2">
            <span class="gem gem--b" />
          </ItemSlot>
          <figcaption>href</figcaption>
        </figure>
        <figure>
          <ItemSlot
            name="合金锭"
            :as="DemoLink"
            to="#alloy"
            :count="12"
            :rarity="2"
            data-testid="alloy-slot"
            role="gridcell"
          >
            <span class="gem gem--b" />
          </ItemSlot>
          <figcaption>as 路由链接</figcaption>
        </figure>
        <figure>
          <ItemSlot
            name="合金锭"
            :as="DemoLink"
            to="#alloy"
            :count="12"
            :rarity="2"
            disabled
          >
            <span class="gem gem--b" />
          </ItemSlot>
          <figcaption>禁用的 as 链接</figcaption>
        </figure>
      </div>
    </section>

    <section>
      <h3>4:5 的格子</h3>
      <div class="grid grid--portrait">
        <ItemSlot name="合金锭" ratio="4/5" :count="128" :rarity="2">
          <span class="gem gem--b" />
        </ItemSlot>
        <ItemSlot name="高能燃料" ratio="4/5" :count="36" :rarity="3" selected>
          <span class="gem gem--c" />
        </ItemSlot>
        <ItemSlot name="密封货箱" ratio="4/5" :count="2" :rarity="4" is-new>
          <span class="gem gem--d" />
        </ItemSlot>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.grid { display: grid; width: max-content; gap: 0.5rem; padding: 0.25rem; }
.grid--four { grid-template-columns: repeat(4, 4.5rem); }
.grid--portrait { grid-template-columns: repeat(3, 5.5rem); }
.states {
  display: grid;
  width: max-content;
  grid-template-columns: repeat(4, 4.5rem);
  gap: 0.25rem 0.5rem;
  padding: 0.25rem;
}
figure { margin: 0; }
figcaption {
  margin-top: 0.375rem;
  margin-bottom: 0.5rem;
  font-size: var(--ef-text-xs);
  text-align: center;
  color: var(--ef-ink-secondary);
}
.note {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

/* 原创的几何占位“图标”，不引用官方素材 */
.gem {
  display: block;
  width: 60%;
  height: 60%;
  border-radius: 0.125rem;
  background: linear-gradient(135deg, var(--ef-neutral-200), var(--ef-neutral-500));
  clip-path: polygon(50% 0, 100% 30%, 82% 100%, 18% 100%, 0 30%);
}
.gem--a { background: linear-gradient(135deg, color-mix(in srgb, var(--ef-data) 40%, var(--ef-neutral-0)), var(--ef-data)); }
.gem--b { background: linear-gradient(135deg, color-mix(in srgb, var(--ef-special) 40%, var(--ef-neutral-0)), var(--ef-special)); }
.gem--c { background: linear-gradient(135deg, color-mix(in srgb, var(--ef-rarity-3) 40%, var(--ef-neutral-0)), var(--ef-rarity-3)); }
.gem--d { background: linear-gradient(135deg, color-mix(in srgb, var(--ef-rarity-4) 40%, var(--ef-neutral-0)), var(--ef-rarity-4)); }
</style>
