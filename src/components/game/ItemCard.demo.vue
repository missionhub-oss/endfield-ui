<script setup lang="ts">
/*
 * ItemCard 演示：六档稀有度、三种底纹、库存、选择/禁用、链接、缺失图片、
 * 长名称窄卡、名称/数量/角标插槽、图片与回退的函数式入口、路由链接、
 * 自定义纹理与关图，以及局部亮暗/反转主题。
 */
import { defineComponent, h, ref } from "vue";
import ItemCard, { type ItemCardLinkProps } from "./ItemCard.vue";
import type { ItemIconImageProps } from "./ItemIcon.vue";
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

/* 演示路由链接：真实项目里换成 vue-router 的 RouterLink */
const DemoRouterLink = defineComponent({
  name: "DemoRouterLink",
  props: { to: { type: String, required: true } },
  setup(props, { slots }) {
    return () =>
      h("a", { href: props.to, "data-demo-router": "" }, slots.default?.());
  },
});

/* 自定义链接：使用方自己映射 href，并补自己的属性 */
function renderLink({ href, className, children, ...rest }: ItemCardLinkProps) {
  return h(
    "a",
    { href, class: className, ...rest, "data-demo-render-link": "" },
    children,
  );
}

const selected = ref(true);
const showImage = ref(false);
const longName = "协议技术特制高级晶体棱柱组";

/* 参考的函数式 props 在 Vue 里也保留同名入口；槽位仍优先 */
const renderName = (name: string) => h("strong", { class: "render-name" }, name);
const renderCount = (count: number) =>
  h("span", { class: "render-count" }, count.toLocaleString("zh-CN"));

/* 和参考的 renderImage 同形：每层都会调用，返回自己的 <img> */
const renderImage = ({ src, alt, className, loading }: ItemIconImageProps) =>
  h("img", {
    src,
    alt,
    class: [className, "adapter-image"],
    loading,
    draggable: false,
  });

/* 函数式 fallback：只在缺图时挂上，和 fallback={null} / #fallback 插槽并列展示 */
const propFallback = h("span", { class: "custom-fallback" }, "待补图");
/* 函数式 badges：和 #badges 插槽同形，槽位存在时槽位优先 */
const propBadge = h("span", { class: "badge" }, "限定");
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
      <h3>物品、武器与敌人底纹（亮/暗成对）</h3>
      <div class="themes">
        <div
          v-for="theme in (['light', 'dark'] as const)"
          :key="theme"
          class="theme"
          :class="`theme--${theme}`"
          :data-theme="theme"
        >
          <span class="caption">{{ theme }}</span>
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
                :fallback="null"
              />
              <span class="caption">{{ kind }}</span>
            </div>
          </div>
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
      <h3>路由链接与自定义链接</h3>
      <div class="row">
        <ItemCard
          kind="item"
          name="路由链接"
          :image-url="prism"
          :rarity="4"
          item-id="prism"
          :as="DemoRouterLink"
          to="#routed-item"
        />
        <ItemCard
          kind="item"
          name="自定义渲染器"
          :image-url="prism"
          :rarity="4"
          href="#rendered-item"
          :render-link="renderLink"
        />
      </div>
    </section>

    <section>
      <h3>自定义纹理与关图</h3>
      <div class="row">
        <div class="texture-sample">
          <ItemCard
            kind="item"
            name="自定义纹理"
            :image-url="prism"
            :rarity="4"
          />
        </div>
        <div class="texture-sample" data-ef-game-images="off">
          <ItemCard
            kind="item"
            name="关图回退"
            :image-url="prism"
            :rarity="4"
          />
        </div>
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
      <h3>自定义图片适配器与回退</h3>
      <div class="row items-end">
        <ItemCard
          kind="item"
          name="自定义图片"
          :image-url="prism"
          :rarity="4"
        >
          <template
            #image="{ src, alt, className: imageClass, style: imageStyle, loading }"
          >
            <img
              :src="src"
              :alt="alt"
              :class="imageClass"
              :style="imageStyle"
              :loading="loading"
              class="adapter-image"
              draggable="false"
            />
          </template>
        </ItemCard>
        <ItemCard
          kind="item"
          name="函数式图片"
          :image-url="prism"
          :rarity="4"
          :render-image="renderImage"
        />
        <ItemCard
          kind="item"
          name="自定义回退"
          image-url=""
          :rarity="0"
        >
          <template #fallback>
            <span class="custom-fallback">暂无图像</span>
          </template>
        </ItemCard>
        <ItemCard
          kind="item"
          name="函数式回退"
          image-url=""
          :rarity="0"
          :fallback="propFallback"
        />
        <ItemCard
          kind="item"
          name="不显示回退"
          image-url=""
          :rarity="0"
          :fallback="null"
        />
      </div>
    </section>

    <section>
      <h3>80px 窄卡与长名称</h3>
      <div class="row">
        <ItemCard
          kind="item"
          :name="longName"
          :image-url="prism"
          :rarity="4"
          style="width: 80px"
        />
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
        <ItemCard
          kind="item"
          name="函数式渲染"
          :image-url="goldTicket"
          :rarity="4"
          :count="12000"
          variant="inventory"
          :render-name="renderName"
          :render-count="renderCount"
        />
        <ItemCard
          kind="item"
          name="函数式角标"
          :image-url="crystalShell"
          :rarity="2"
          :badges="propBadge"
        />
        <!-- 原生 HTML 里布尔属性只能写字符串；这里验证 "false" 也会隐藏名称 -->
        <ItemCard
          kind="item"
          name="字符串关闭名称"
          :image-url="goldTicket"
          :rarity="4"
          :count="3"
          variant="inventory"
          show-name="false"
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
/* 缺图/恢复那组要和按钮底对齐 */
.items-end { align-items: flex-end; }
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
/* #image 适配器接管每一层；这里给主图加一点风格，证明自定义渲染确实生效 */
.adapter-image { filter: saturate(0.55); }
.custom-fallback {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: rgb(255 255 255 / 70%);
  font-size: var(--ef-text-xs);
}
.render-name { font-weight: 800; }
.render-count { color: var(--ef-accent-ink); font-variant-numeric: tabular-nums; }
/* 自定义背景/底边变量：右侧同款在 off 开关下应退回默认底色与 3px 色带 */
.texture-sample {
  --ef-game-itemcard-bg-item: repeating-linear-gradient(
    135deg,
    #24343a 0 0.25rem,
    #37505a 0.25rem 0.5rem
  );
  --ef-game-itemcard-edge-4: linear-gradient(
    to top,
    #9452fa 0 0.75rem,
    transparent 0.75rem
  );
}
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
