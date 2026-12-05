<script setup lang="ts">
/*
 * MediaCard 演示：可点与静态、类型标签、影像记号、四档比例、一组卡片。
 * 媒体区全部是原创的 CSS 渐变占位图。
 */
import MediaCard from "./MediaCard.vue";
import Tag from "./Tag.vue";

const ratios = ["16/9", "4/3", "1/1", "3/4"] as const;

const news = [
  ["第七勘探区的首批测绘数据已归档", "新闻", "2026.10.08", "scene--a"],
  ["补给站扩建工程进入第二阶段", "新闻", "2026.10.05", "scene--b"],
  ["秋季勘探计划公开征集路线建议，截止日期顺延一周", "公告", "2026.09.28", "scene--c"],
] as const;
</script>

<template>
  <div class="demo">
    <section>
      <h3>默认</h3>
      <div class="narrow">
        <MediaCard
          href="#news"
          title="第七勘探区的首批测绘数据已归档"
          category="新闻"
          date="2026.10.08"
        >
          <template #media><span class="scene scene--a" /></template>
        </MediaCard>
      </div>
    </section>

    <section>
      <h3>带类型标签与影像记号</h3>
      <div class="pair">
        <MediaCard
          href="#video"
          title="秋季勘探计划 · 预告"
          category="影像"
          date="2026.10.02"
          video
        >
          <template #media><span class="scene scene--b" /></template>
          <template #tag><Tag size="sm">PV</Tag></template>
        </MediaCard>
        <MediaCard
          title="静态的占位卡"
          category="档案"
          date="2026.09.21"
        >
          <template #media><span class="scene scene--c" /></template>
        </MediaCard>
      </div>
    </section>

    <section>
      <h3>宽高比</h3>
      <div class="ratios">
        <MediaCard
          v-for="(ratio, seed) in ratios"
          :key="ratio"
          :ratio="ratio"
          :title="ratio"
          category="比例"
        >
          <template #media>
            <span class="scene" :class="`scene--${seed % 3 === 0 ? 'a' : seed % 3 === 1 ? 'b' : 'c'}`" />
          </template>
        </MediaCard>
      </div>
    </section>

    <section>
      <h3>一组卡片</h3>
      <!-- 参考的卡片组按容器宽度换列；外层给容器查询，演示站切并排时也按 pane 宽度决定列数 -->
      <div class="card-wall">
        <div class="cards">
          <MediaCard
            v-for="[title, category, date, tone] in news"
            :key="title"
            href="#news"
            :title="title"
            :category="category"
            :date="date"
          >
            <template #media><span class="scene" :class="tone" /></template>
          </MediaCard>
        </div>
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
.narrow { max-width: 20rem; }
.pair { display: grid; max-width: 44rem; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.5rem; }
/* 窄屏降列：比例墙 2 列、卡片组 1 列；卡片组由下面的容器查询接管 */
.ratios { display: grid; max-width: 48rem; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.5rem; align-items: start; }
/* 卡片组按容器查询换列：外层只负责量宽度，列数交给 .cards 自己判断 */
.card-wall { max-width: 48rem; container-type: inline-size; }
.cards { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2rem 1.5rem; }

@media (min-width: 40rem) {
  .ratios { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}

/* 28rem 来自参考的 @md：容器够宽才铺三列，pane 变窄时自动退回一列 */
@container (min-width: 28rem) {
  .cards { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}

.scene {
  display: block;
  width: 100%;
  height: 100%;
  background:
    linear-gradient(135deg, transparent 0 46%, color-mix(in srgb, var(--ef-neutral-0) 25%, transparent) 46% 50%, transparent 50%),
    radial-gradient(circle at 70% 30%, var(--ef-neutral-300), transparent 55%),
    linear-gradient(160deg, var(--ef-neutral-700), var(--ef-neutral-500));
}
.scene--a {
  background:
    linear-gradient(115deg, transparent 0 55%, color-mix(in srgb, var(--ef-neutral-0) 18%, transparent) 55% 58%, transparent 58%),
    radial-gradient(circle at 30% 70%, var(--ef-data), transparent 50%),
    linear-gradient(160deg, var(--ef-neutral-900), var(--ef-neutral-700));
}
.scene--b {
  background:
    repeating-linear-gradient(90deg, color-mix(in srgb, var(--ef-neutral-0) 12%, transparent) 0 1px, transparent 1px 18px),
    radial-gradient(circle at 70% 40%, var(--ef-warning), transparent 48%),
    linear-gradient(160deg, var(--ef-neutral-800), var(--ef-neutral-600));
}
.scene--c {
  background:
    radial-gradient(circle at 25% 30%, color-mix(in srgb, var(--ef-neutral-0) 35%, transparent), transparent 40%),
    repeating-linear-gradient(-45deg, color-mix(in srgb, var(--ef-neutral-950) 12%, transparent) 0 6px, transparent 6px 12px),
    linear-gradient(160deg, var(--ef-neutral-500), var(--ef-neutral-800));
}
</style>
