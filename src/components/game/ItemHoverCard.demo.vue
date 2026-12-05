<script setup lang="ts">
/*
 * ItemHoverCard 演示：单个触发元素、triggerProps（含类覆盖布局）、
 * 容器内的子元素禁用、禁用开关、局部主题容器、弹窗内预览、
 * 窄面板与自定 cardProps。桌面悬停 180ms 打开；键盘聚焦立即打开，↓ 进入获取途径。
 */
import { nextTick, onBeforeUnmount, ref } from "vue";
import AnimatedDialog from "./AnimatedDialog.vue";
import ItemHoverCard from "./ItemHoverCard.vue";
import ItemCard from "./ItemCard.vue";
import RoundedButton from "./RoundedButton.vue";
import type { ItemTooltipItem } from "./ItemTooltipCard.vue";
import { prism } from "./demo-art";

const item: ItemTooltipItem = {
  name: "协议棱柱组",
  rarity: 4,
  iconUrl: prism,
  category: "干员培养素材",
  usage: "用于干员技能等级提升的素材。",
  description:
    "以协议技术特制的晶体棱柱组，使用了高级结晶法，配合其他设备可以提高人体对强化物质的吸收比率。",
  href: "#item-detail",
  obtainWays: [
    { id: "dungeon", name: "协议空间·技能提升", href: "#skill-training" },
    { id: "shop", name: "采购中心-集成配额交易", href: "#shop" },
    { id: "explore", name: "冒险探索获取" },
  ],
};

const disabled = ref(false);
const firstChildDisabled = ref(false);
const lastOpen = ref("—");
const firstChild = ref<HTMLButtonElement | null>(null);
let disableTimer: number | undefined;

/* 同一物品的六档稀有度，和参考的 RarityGrid 一样只改 rarity */
const rarityItems: ItemTooltipItem[] = [1, 2, 3, 4, 5, 6].map((rarity) => ({
  ...item,
  rarity,
}));

/* 面板打开后再禁用：聚焦第一个子按钮 → 面板立刻打开 → 500ms 后程序化禁用 */
function disableWhileOpen() {
  firstChildDisabled.value = false;
  void nextTick(() => {
    firstChild.value?.focus();
    window.clearTimeout(disableTimer);
    disableTimer = window.setTimeout(() => {
      firstChildDisabled.value = true;
    }, 500);
  });
}

onBeforeUnmount(() => window.clearTimeout(disableTimer));

function onChange(open: boolean) {
  lastOpen.value = open ? "打开" : "关闭";
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>单个触发元素</h3>
      <div class="row">
        <ItemHoverCard :item="item" @open-change="onChange">
          <button type="button" class="trigger">协议棱柱组</button>
        </ItemHoverCard>

        <ItemHoverCard :item="item" :disabled="disabled">
          <ItemCard
            kind="item"
            name="协议棱柱组"
            :image-url="prism"
            :rarity="4"
          />
        </ItemHoverCard>

        <button type="button" class="plain" @click="disabled = !disabled">
          {{ disabled ? "启用预览" : "停用预览" }}
        </button>
      </div>
      <p class="note">最近状态：{{ lastOpen }}；键盘聚焦立即打开。</p>
    </section>

    <section>
      <h3>六档稀有度</h3>
      <div class="row">
        <ItemHoverCard
          v-for="entry in rarityItems"
          :key="entry.rarity"
          :item="entry"
        >
          <button type="button" class="trigger">
            稀有度 {{ entry.rarity }}
          </button>
        </ItemHoverCard>
      </div>
      <p class="note">同一物品六档配色；标题带与底边跟着 rarity 走。</p>
    </section>

    <section>
      <h3>triggerProps：只作用于触发元素</h3>
      <div class="row">
        <ItemHoverCard
          :item="item"
          :trigger-props="{
            class: 'trigger--outlined',
            title: '提示只挂在触发 span 上',
            style: { borderRadius: '2px' },
          }"
        >
          <button type="button" class="trigger">独立触发样式</button>
        </ItemHoverCard>

        <ItemHoverCard
          :item="item"
          :trigger-props="{ class: 'trigger--block' }"
        >
          <button type="button" class="trigger trigger--light">
            触发区改成整行
          </button>
        </ItemHoverCard>
      </div>
      <p class="note">
        triggerProps 的 class / style 合到外层 span；类名写在 :where 基础规则上，
        一条普通类就能覆盖 display / max-width，不必写内联 style。卡片自己的
        className / style 仍走同名 props。
      </p>
    </section>

    <section>
      <h3>局部主题容器</h3>
      <div class="theme-band" data-theme="dark" data-choice="diamond">
        <ItemHoverCard :item="item">
          <button type="button" class="trigger">暗色带里的触发元素</button>
        </ItemHoverCard>
        <span class="note">面板 Portal 到 body 后仍按这条带的主题取 token。</span>
      </div>
    </section>

    <section>
      <h3>240px 窄面板与自定义详情属性</h3>
      <div class="row">
        <ItemHoverCard
          :item="item"
          :width="240"
          :disable-on-mobile="false"
          :card-props="{ obtainLabel: '来源' }"
        >
          <button type="button" class="trigger trigger--light">
            窄面板 / 可触摸
          </button>
        </ItemHoverCard>
      </div>
    </section>

    <section>
      <h3>容器里的子元素禁用</h3>
      <div class="row">
        <ItemHoverCard :item="item">
          <button
            ref="firstChild"
            type="button"
            class="trigger"
            :disabled="firstChildDisabled"
          >
            第一个子按钮
          </button>
          <button type="button" class="trigger">第二个子按钮</button>
        </ItemHoverCard>
        <button type="button" class="plain" @click="disableWhileOpen">
          聚焦第一个并在 500ms 后禁用
        </button>
        <button
          type="button"
          class="plain"
          @click="firstChildDisabled = !firstChildDisabled"
        >
          {{ firstChildDisabled ? "启用第一个" : "禁用第一个" }}
        </button>
      </div>
      <p class="note">
        禁用后悬停或聚焦第一个子按钮都不再打开面板，ARIA 也不会留在不可用控件上；
        面板打开期间由程序把子元素禁用时，会当场收起并把焦点交给第二个可用子按钮。
      </p>
    </section>

    <section>
      <h3>弹窗内预览</h3>
      <AnimatedDialog
        title="物品列表"
        description="预览面板挂进弹窗，一次 Esc 只关预览"
      >
        <template #trigger>
          <RoundedButton>打开物品列表</RoundedButton>
        </template>
        <div class="row">
          <ItemHoverCard :item="item">
            <button type="button" class="trigger">弹窗里的物品</button>
          </ItemHoverCard>
        </div>
      </AnimatedDialog>
      <p class="note">
        面板挂到最近的 dialog；Esc 先收预览并把焦点还给触发按钮，弹窗保持打开。
      </p>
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
.theme-band {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
  padding: 1rem;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface);
}
.trigger {
  padding: 0.625rem 1rem;
  border: 1px solid var(--ef-line-strong);
  background: var(--ef-surface-raised);
  color: var(--ef-ink);
  font: inherit;
  font-size: var(--ef-text-sm);
  cursor: pointer;
}
.trigger--light { background: var(--ef-neutral-100); color: var(--ef-neutral-900); }
.trigger--outlined { outline: 1px dashed var(--ef-line-strong); outline-offset: 2px; }
/* 一行普通类覆盖触发 span 的默认 inline-block / max-width（基础规则在 :where 里，特异性 0） */
.trigger--block { display: block; max-width: 32rem; vertical-align: baseline; }
.plain {
  padding: 0.375rem 0.75rem;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface);
  color: var(--ef-ink);
  font: inherit;
  font-size: var(--ef-text-xs);
  cursor: pointer;
}
.note { margin: 0; color: var(--ef-ink-secondary); font-size: var(--ef-text-xs); }
</style>
