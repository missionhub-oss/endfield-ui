<script setup lang="ts">
/*
 * HoverCard 演示：正文链接、一列链接的侧向卡片、人物概况、四个方向与暗色版块。
 */
import HoverCard from "./HoverCard.vue";

const stations = [
  { code: "N-01", name: "北区仓储站", crew: "六人", load: 84 },
  { code: "N-07", name: "三号管廊中继", crew: "四人", load: 62 },
  { code: "E-02", name: "东线补给点", crew: "两人", load: 48 },
  { code: "E-05", name: "第三岩层营地", crew: "三人", load: 35 },
] as const;

const sides = ["top", "bottom", "left", "right"] as const;
</script>

<template>
  <div class="demo">
    <section>
      <h3>正文里的链接</h3>
      <p class="prose">
        本周的补给从
        <HoverCard
          title="北区仓储站"
          description="六人值守。"
        >
          <template #trigger>
            <a href="#n-01" class="link">北区仓储站</a>
          </template>
          <div class="tags">
            <span>编号 N-01</span>
            <span>在途 8 批</span>
          </div>
          <div class="bar"><span style="width: 84%" /></div>
        </HoverCard>
        发出，经
        <HoverCard
          title="三号管廊中继"
          description="四人值守。"
        >
          <template #trigger>
            <a href="#n-07" class="link">三号管廊中继</a>
          </template>
          <div class="tags">
            <span>编号 N-07</span>
            <span>在途 6 批</span>
          </div>
          <div class="bar"><span style="width: 62%" /></div>
        </HoverCard>
        转运，周五前送到第三岩层营地。
      </p>
    </section>

    <section>
      <h3>一列链接：卡片出在侧面</h3>
      <ul class="list">
        <li v-for="station in stations" :key="station.code">
          <HoverCard
            side="right"
            :title="station.name"
            :description="`${station.crew}值守。`"
          >
            <template #trigger>
              <a :href="`#${station.code}`" class="link">{{ station.name }}</a>
            </template>
            <div class="tags">
              <span>编号 {{ station.code }}</span>
              <span>仓容 {{ station.load }}%</span>
            </div>
            <div class="bar"><span :style="{ width: `${station.load}%` }" /></div>
          </HoverCard>
          <span class="code">{{ station.code }}</span>
        </li>
      </ul>
    </section>

    <section>
      <h3>一个人的概况</h3>
      <p class="prose">
        今天的夜班由
        <HoverCard>
          <template #trigger>
            <a href="#crew-ye" class="link">叶舟</a>
          </template>
          <div class="person">
            <span class="avatar" aria-hidden="true">YE</span>
            <div class="person__meta">
              <span class="person__name">叶舟</span>
              <span class="muted">测绘员 · 第七勘探队</span>
            </div>
          </div>
          <div class="tags">
            <span>夜班</span>
            <span>三号管廊</span>
          </div>
        </HoverCard>
        值守。
      </p>
    </section>

    <section>
      <h3>四个方向</h3>
      <div class="row row--wide">
        <HoverCard
          v-for="side in sides"
          :key="side"
          :side="side"
          align="center"
          title="三号管廊中继"
          description="放不下时会翻到对面。"
        >
          <template #trigger>
            <a :href="`#${side}`" class="link">{{ side }}</a>
          </template>
        </HoverCard>
      </div>
    </section>

    <section>
      <h3>暗色版块里</h3>
      <div data-theme="dark" class="dark-block">
        下一站：
        <HoverCard title="第三岩层营地" description="三人值守。">
          <template #trigger>
            <a href="#e-05" class="link">第三岩层营地</a>
          </template>
          <div class="tags">
            <span>编号 E-05</span>
            <span>仓容 35%</span>
          </div>
        </HoverCard>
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
.prose { max-width: 42rem; line-height: 1.8; margin: 0; }
.link {
  color: var(--ef-ink);
  text-decoration: underline;
  text-decoration-color: var(--ef-line-strong);
  text-underline-offset: 4px;
}
.link:hover { text-decoration-color: var(--ef-ink); }
.list { width: 18rem; margin: 0; padding: 0; list-style: none; border-block: 1px solid var(--ef-line); }
.list li {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  border-bottom: 1px solid var(--ef-line);
  padding-block: 0.625rem;
}
.list li:last-child { border-bottom: 0; }
.code { font-family: var(--ef-font-tech); font-size: var(--ef-text-xs); color: var(--ef-ink-secondary); }
.tags { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.tags span {
  border: 1px solid var(--ef-line);
  padding: 0.125rem 0.375rem;
  font-size: var(--ef-text-xs);
}
.bar { height: 0.375rem; background: var(--ef-surface-muted); }
.bar span { display: block; height: 100%; background: var(--ef-action); }
.person { display: flex; align-items: center; gap: 0.75rem; }
.avatar {
  display: inline-flex;
  width: 2.5rem;
  height: 2.5rem;
  align-items: center;
  justify-content: center;
  background: var(--ef-surface-inverse);
  color: var(--ef-ink-inverse);
  font-family: var(--ef-font-tech);
}
.person__meta { display: flex; min-width: 0; flex-direction: column; gap: 0.25rem; }
.person__name { font-size: var(--ef-text-base); font-weight: 700; }
.muted { color: var(--ef-ink-secondary); }
.row--wide { justify-content: center; gap: 4rem; padding: 3rem 1rem; }
.dark-block { background: var(--ef-surface); color: var(--ef-ink); padding: 1.5rem; }
</style>
