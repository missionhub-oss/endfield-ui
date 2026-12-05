<script setup lang="ts">
/*
 * TocItem 演示：脱离 Toc 的降级、三级缩进、点击拦截、交给路由链接组件。
 * 真实页面里通常放在 Toc 里，整套目录见 Toc.demo.vue。
 */
import { defineComponent, h, ref } from "vue";
import Toc from "./Toc.vue";
import TocItem from "./TocItem.vue";

/*
 * 假的路由链接：和真的 RouterLink 一样，`to` 是它自己的地址，精确匹配时
 * 自己写 aria-current="page"，导航处理器在冒泡阶段先 preventDefault 再 push。
 * attrs 交给 Vue 的 fallthrough 合并，TocItem 的捕获监听器会先跑。
 */
const navigations = ref<string[]>([]);
const RoutedLink = defineComponent({
  name: "DemoRoutedLink",
  props: { to: { type: String, required: true } },
  setup(props, { slots }) {
    return () =>
      h(
        "a",
        {
          href: props.to,
          "aria-current": "page",
          onClick: (event: MouseEvent) => {
            if (event.defaultPrevented || event.button !== 0) return;
            event.preventDefault();
            navigations.value.push(props.to);
          },
        },
        slots.default?.(),
      );
  },
});

const scroller = ref<HTMLElement | null>(null);
const blocked = ref(0);
const blockedRoute = ref(0);
</script>

<template>
  <div class="demo">
    <section>
      <h3>脱离 Toc：只是链接，不会亮</h3>
      <ul class="list">
        <TocItem href="#toc-item-a">一级</TocItem>
        <TocItem href="#toc-item-b" :level="2">二级缩进</TocItem>
        <TocItem href="#toc-item-c" :level="3">三级缩进</TocItem>
      </ul>
    </section>

    <section>
      <h3>交给路由链接组件：to 进到链接元素上</h3>
      <ul class="list">
        <TocItem :as="RoutedLink" to="/archive" section="archive">
          档案（模拟导航 {{ navigations.length }} 次）
        </TocItem>
      </ul>
      <p class="note">
        RouterLink 自己写着 aria-current="page"；脱离 Toc 时不会亮成当前项。
      </p>
    </section>

    <section>
      <h3>长标题：80px 窄栏里折行不截断</h3>
      <ul class="list list--narrow">
        <TocItem href="#toc-item-long" :level="2">
          跨越三个站点、两段管廊和一条旧输水线的联合巡检记录
        </TocItem>
      </ul>
    </section>

    <section>
      <h3>RTL：三级缩进仍贴着左侧引线</h3>
      <!-- 参考的 pl-4/7/10 是物理左内边距，引线也在左边；RTL 下两者不能脱开 -->
      <ul class="list list--rtl" dir="rtl">
        <TocItem href="#toc-item-a">一级</TocItem>
        <TocItem href="#toc-item-b" :level="2">二级</TocItem>
        <TocItem href="#toc-item-c" :level="3">三级</TocItem>
      </ul>
      <p class="note">
        参考的缩进是物理左内边距：RTL 下文字从右往左排，粗条和留白仍锁在左侧。
      </p>
    </section>

    <section>
      <h3>放在 Toc 里：层级、当前项和粗条</h3>
      <div class="split">
        <div
          ref="scroller"
          class="scroller"
          tabindex="0"
          role="region"
          aria-label="正文"
        >
          <section id="toc-item-one" class="chapter">
            <h4>第一节</h4>
            <p>这一节放在滚动容器里，目录看的是容器的滚动位置。</p>
          </section>
          <section id="toc-item-two" class="chapter">
            <h4>第二节</h4>
            <p>滚到顶边越过上沿，这一项就亮起来。</p>
          </section>
          <section id="toc-item-three" class="chapter">
            <h4>第三节</h4>
            <p>三级缩进只影响左边距，引线不跟着缩进。</p>
          </section>
          <section id="toc-item-blocked" class="chapter">
            <h4>拦截演示</h4>
            <p>这一项把点击 preventDefault 了：不过去，也不高亮。</p>
          </section>
          <section id="toc-item-route" class="chapter">
            <h4>路由项</h4>
            <p>点它会先钉住这一项，再让路由链接执行模拟导航。</p>
          </section>
          <section id="toc-item-guarded" class="chapter">
            <h4>被拦下的路由项</h4>
            <p>@click.prevent 在它自己的导航之前生效：不导航，也不亮。</p>
          </section>
        </div>

        <Toc title="// 本页" :target="scroller" class="toc">
          <TocItem href="#toc-item-one">第一节</TocItem>
          <TocItem href="#toc-item-two" :level="2">第二节</TocItem>
          <TocItem href="#toc-item-three" :level="3">第三节</TocItem>
          <TocItem href="#toc-item-blocked" @click.prevent="blocked += 1">
            点了不亮（{{ blocked }}）
          </TocItem>
          <TocItem
            :as="RoutedLink"
            to="/toc-item-route"
            section="toc-item-route"
          >
            路由项（{{ navigations.length }}）
          </TocItem>
          <TocItem
            :as="RoutedLink"
            to="/toc-item-guarded"
            section="toc-item-guarded"
            @click.prevent="blockedRoute += 1"
          >
            路由项被拦（{{ blockedRoute }}）
          </TocItem>
        </Toc>
      </div>
      <p class="note">
        两个路由项都自带 aria-current="page"，只有 Toc 认定的当前项才有 is-current
        和粗条。
      </p>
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
h4 { font-size: var(--ef-text-lg); font-weight: 700; }
p { color: var(--ef-ink-secondary); }
.list {
  display: grid;
  inline-size: 14rem;
  margin: 0;
  padding: 0;
  /* 引线用物理左边：和 TocItem 的三级缩进、当前粗条同一侧 */
  border-left: 1px solid var(--ef-line);
  list-style: none;
}
.list--narrow { inline-size: 5rem; }
/* RTL 演示：缩进从左边退，文字方向仍是从右往左 */
.list--rtl { text-align: right; }
.note {
  max-inline-size: 28rem;
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-tertiary);
}

.split { display: flex; align-items: flex-start; gap: 2rem; }
.scroller {
  block-size: 12rem;
  min-inline-size: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2rem;
  overflow: auto;
  padding: 1rem;
  border: 1px solid var(--ef-line);
}
.chapter { display: flex; flex-direction: column; gap: 0.75rem; }
.toc { inline-size: 10rem; flex-shrink: 0; }
</style>
