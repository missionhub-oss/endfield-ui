<script setup lang="ts">
/*
 * ItemTooltipCard 演示：完整详情、六档稀有度、生产材料、无获取信息、
 * 240px 窄容器、空主图、路由适配、关闭装饰图片、富文本插槽、自定义详情入口、
 * 字体覆盖、图片适配器、获取回退插槽。
 */
import { defineComponent, h } from "vue";
import ItemTooltipCard, {
  type ItemTooltipItem,
  type ItemTooltipLinkProps,
} from "./ItemTooltipCard.vue";
import { bottle, bottleContent, crystalShell, goldTicket, prism } from "./demo-art";

const item: ItemTooltipItem = {
  name: "协议棱柱组",
  rarity: 4,
  iconUrl: prism,
  category: "干员培养素材",
  usage: "用于干员技能等级提升的素材。",
  description:
    "以协议技术特制的晶体棱柱组，使用了高级结晶法，配合其他设备可以提高人体对强化物质的吸收比率。",
  href: "#item-details",
  obtainWays: [
    { id: "dungeon", name: "协议空间·技能提升", href: "#skill-training" },
    { id: "shop", name: "采购中心-集成配额交易", href: "#shop" },
    { id: "explore", name: "冒险探索获取" },
  ],
};

const material: ItemTooltipItem = {
  name: "晶体外壳",
  rarity: 2,
  iconUrl: crystalShell,
  category: "材料",
  usage: "源石加工时剥离的外壳部分，可用于其他材料合成。",
  description: "源石晶体外壳的厚度通常可以作为判断一条矿脉存续时间的重要依据。",
  href: "#crystal-shell",
  obtainWays: [{ id: "furnace", name: "精炼炉" }],
  noObtainWayHint: "工业发展后使用设备生产",
};

const composite: ItemTooltipItem = {
  name: "赤铜瓶",
  rarity: 3,
  iconUrl: bottle,
  iconContentUrl: bottleContent,
  category: "材料",
  usage: "由赤铜块加工后得来的金属瓶，可用于其他材料合成。常用于液体盛装。",
  description: "市面上不算常见的铜瓶。较之蓝铁，赤铜价格通常更高。",
  href: "#copper-bottle",
  obtainWays: [{ id: "filling", name: "灌装机" }],
  noObtainWayHint: "工业发展后使用设备生产",
};

const currency: ItemTooltipItem = {
  name: "折金票",
  rarity: 4,
  iconUrl: goldTicket,
  category: "货币",
  usage: "广泛流通的货币，用途广泛。",
  description: "广泛流通的货币，防伪技术极为高超。能买到东西的钞票才是好钞票。",
  obtainWays: [{ id: "daily", name: "日常任务报酬" }],
};

/* 路由适配：把数据里的 href 映射成自己的地址，并补 data 属性 */
function renderLink({
  href,
  className,
  "aria-label": ariaLabel,
  children,
}: ItemTooltipLinkProps) {
  return h(
    "a",
    {
      href: `#router-${href.replace(/^#/, "")}`,
      class: className,
      "aria-label": ariaLabel,
      "data-router": "custom",
    },
    children,
  );
}

/*
 * linkAs 的适配组件示例：只收 href，内部映射成路由组件的 to。
 * RouterLink 这种只认 to 的组件不该直接塞给 linkAs，先包一层最清楚。
 */
const DemoHrefLink = defineComponent({
  name: "DemoHrefLink",
  props: { href: { type: String, required: true } },
  setup(linkProps, { slots }) {
    return () =>
      h(
        "a",
        {
          href: linkProps.href,
          "data-link-as": "adapter",
        },
        slots.default?.(),
      );
  },
});
</script>

<template>
  <div class="demo">
    <section>
      <h3>完整详情</h3>
      <div class="card"><ItemTooltipCard :item="item" /></div>
    </section>

    <section>
      <h3>六档稀有度标题</h3>
      <div class="row">
        <div v-for="level in [1, 2, 3, 4, 5, 6]" :key="level" class="card card--small">
          <ItemTooltipCard
            :item="{ ...item, rarity: level, obtainWays: [], noObtainWayHint: '' }"
          />
        </div>
      </div>
    </section>

    <section>
      <h3>生产材料 / 瓶内内容 / 货币</h3>
      <div class="row">
        <div class="card card--small"><ItemTooltipCard :item="material" /></div>
        <div class="card card--small"><ItemTooltipCard :item="composite" /></div>
        <div class="card card--small"><ItemTooltipCard :item="currency" /></div>
      </div>
    </section>

    <section>
      <h3>没有获取信息 / 240px 窄容器</h3>
      <div class="row">
        <div class="card card--small">
          <ItemTooltipCard
            :item="{ ...item, obtainWays: [], noObtainWayHint: '' }"
          />
        </div>
        <div class="card card--narrow"><ItemTooltipCard :item="item" /></div>
      </div>
    </section>

    <section>
      <h3>空物品图标 / 路由适配</h3>
      <div class="row">
        <div class="card card--small">
          <ItemTooltipCard
            :item="{ ...item, name: '空物品图标', iconUrl: '' }"
          />
        </div>
        <div class="card card--small">
          <ItemTooltipCard :item="item" :render-link="renderLink" />
        </div>
        <div class="card card--small">
          <ItemTooltipCard :item="item" :link-as="DemoHrefLink" />
        </div>
      </div>
    </section>

    <section>
      <h3>关闭装饰图片</h3>
      <div class="row">
        <div class="card card--small" data-ef-game-images="off">
          <ItemTooltipCard :item="item" />
        </div>
        <div class="card card--small">
          <ItemTooltipCard :item="item" data-ef-game-images="off" />
        </div>
      </div>
    </section>

    <section>
      <h3>字体覆盖与卡片类名/样式</h3>
      <div class="row">
        <div class="card card--small">
          <ItemTooltipCard :item="item" font-family="Georgia, serif" />
        </div>
        <div class="card card--small">
          <ItemTooltipCard
            :item="item"
            class-name="demo-class-name"
            style="width: 100%"
          />
        </div>
      </div>
    </section>

    <section>
      <h3>图片适配器与获取回退</h3>
      <div class="row">
        <div class="card card--small">
          <ItemTooltipCard :item="item">
            <template
              #image="{ src, alt, className: imageClass, style: imageStyle, loading }"
            >
              <img
                :src="src"
                :alt="alt"
                :class="imageClass"
                :style="imageStyle"
                :loading="loading"
                draggable="false"
              />
            </template>
          </ItemTooltipCard>
        </div>
        <div class="card card--small">
          <ItemTooltipCard
            :item="{ ...item, obtainWays: [{ id: 'none', name: '冒险探索获取' }] }"
          >
            <template #obtain-fallback="{ way }">
              <span class="custom-fallback" :title="way.name" aria-hidden="true">?</span>
            </template>
          </ItemTooltipCard>
        </div>
      </div>
    </section>

    <section>
      <h3>富文本与自定义入口</h3>
      <div class="card card--small">
        <ItemTooltipCard :item="item" obtain-label="来源">
          <template #text="{ text }">
            <em>{{ text }}</em>
          </template>
          <template #header-link-icon>
            <span class="custom-link">↗</span>
          </template>
        </ItemTooltipCard>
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
.row { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 1.5rem; }
.card { width: 100%; max-width: 20rem; }
.card--small { max-width: 20rem; }
.card--narrow { max-width: 15rem; }
.custom-link {
  display: grid;
  width: 2rem;
  height: 2rem;
  place-items: center;
  border: 2px solid currentColor;
  border-radius: 2px;
  font-size: var(--ef-text-base);
}
.custom-fallback {
  display: grid;
  width: 1.25rem;
  height: 1.25rem;
  place-items: center;
  color: var(--ef-game-item-tooltip-muted, #70716d);
  font-size: var(--ef-text-xs);
}
.demo-class-name {
  box-shadow:
    0 0 0 2px var(--ef-special),
    0 1.25rem 1.5625rem -0.3125rem rgb(0 0 0 / 10%);
}
</style>
