<script setup lang="ts">
/*
 * Toc 演示：容器内滚动、两级缩进、不带小标、长标题折行、目录自己滚、整页粘性目录。
 * 小节 id 带实例前缀，亮暗两份并排时不会撞。
 */
import { ref, useId } from "vue";
import Toc from "./Toc.vue";
import TocItem from "./TocItem.vue";

const prefix = ref(useId().replace(/[^a-z0-9]/gi, ""));
const id = (name: string) => `${prefix.value}-${name}`;

const chapterRows = ref<ReadonlyArray<readonly [string, string, string]>>([
  ["bulletin", "最新情报", "第七勘探区的首批测绘数据已经归档，补给站的扩建进入第二阶段。"],
  ["fieldwork", "日常作业", "沿着管廊布设信标，把走过的每一段记进图里。没测过的地方在图上是一片斜纹。"],
  ["crew", "队员", "四个人轮三班。交接的时候把没做完的事写在交接单上，不靠口头说。"],
  ["schedule", "本月排期", "上半月测管廊北段，下半月复测第三岩层。补给周在两次测绘之间。"],
  ["station", "站点档案", "站点建在一段废弃的输料管廊上方，每一份记录都按采样日期归档。"],
]);

const filler =
  "这一段是编的，用来把这一节撑到够长：滚动的时候能看见目录里亮着的那一项跟着换。";

const scroller = ref<HTMLElement | null>(null);
const active = ref<string | null>(null);

const dayScroller = ref<HTMLElement | null>(null);
const dayScroller2 = ref<HTMLElement | null>(null);
const days = ref(
  Array.from({ length: 12 }, (_, index) => ({
    id: id(`day-${index + 1}`),
    title: `第 ${index + 1} 天的记录`,
  })),
);

const pageChapters = ref(chapterRows.value.slice(0, 4));
</script>

<template>
  <div class="demo">
    <section>
      <h3>容器内滚动</h3>
      <div class="split">
        <div
          ref="scroller"
          class="scroller"
          tabindex="0"
          role="region"
          aria-label="正文"
        >
          <section v-for="(chapter, index) in chapterRows" :key="chapter[0]" class="chapter">
            <h4 :id="id(chapter[0])">{{ chapter[1] }}</h4>
            <p>{{ chapter[2] }}</p>
            <template v-if="index < chapterRows.length - 1">
              <p>{{ filler }}</p>
              <p>{{ filler }}</p>
            </template>
          </section>
        </div>

        <Toc
          title="// 本页"
          :target="scroller"
          class="toc toc--main"
          @active-change="active = $event"
        >
          <TocItem
            v-for="(row, index) in chapterRows"
            :key="row[0]"
            :href="`#${id(row[0])}`"
            :level="index === 2 || index === 3 ? 2 : 1"
          >
            {{ row[1] }}
          </TocItem>
        </Toc>
      </div>
      <p class="readout" role="status">
        {{ `// ${active ? active.replace(`${prefix}-`, "") : "还没到第一节"}` }}
      </p>
    </section>

    <section>
      <h3>不带小标</h3>
      <div class="split">
        <div ref="dayScroller" class="scroller" tabindex="0" role="region" aria-label="十二天">
          <section v-for="(day, index) in days" :key="day.id" class="chapter">
            <h4 :id="day.id">{{ day.title }}</h4>
            <p>{{ filler }}</p>
            <p v-if="index < days.length - 1">{{ filler }}</p>
          </section>
        </div>

        <Toc :target="dayScroller" class="toc toc--main">
          <TocItem v-for="day in days" :key="day.id" :href="`#${day.id}`">
            {{ day.title }}
          </TocItem>
        </Toc>
      </div>
    </section>

    <section>
      <h3>长标题折行</h3>
      <Toc title="// 本页" class="toc toc--long">
        <TocItem href="#one">第七勘探区的首批测绘数据已经归档</TocItem>
        <TocItem href="#two" :level="2">补给站扩建工程进入第二阶段的说明</TocItem>
        <TocItem href="#three" :level="3">秋季勘探计划公开征集路线建议</TocItem>
        <TocItem href="#four">档案检索规则调整</TocItem>
      </Toc>
    </section>

    <section>
      <h3>目录自己能滚</h3>
      <div class="split">
        <div ref="dayScroller2" class="scroller" tabindex="0" role="region" aria-label="十二天（第二份）">
          <section v-for="day in days" :key="`${day.id}-b`" class="chapter">
            <h4 :id="`${day.id}-b`">{{ day.title }}</h4>
            <p>{{ filler }}</p>
          </section>
        </div>
        <Toc title="// 十二天" :target="dayScroller2" class="toc toc--scroll">
          <TocItem v-for="day in days" :key="day.id" :href="`#${day.id}-b`">
            {{ day.title }}
          </TocItem>
        </Toc>
      </div>
    </section>

    <section>
      <h3>整页：吸顶的页头</h3>
      <div class="page">
        <header class="page__header">第七勘探队</header>
        <div class="page__body">
          <div class="page__content">
            <section v-for="(chapter, index) in pageChapters" :key="chapter[0]" class="chapter page__chapter">
              <h4 :id="id(`page-${chapter[0]}`)" class="page__anchor">{{ chapter[1] }}</h4>
              <p>{{ chapter[2] }}</p>
              <p v-if="index < pageChapters.length - 1">{{ filler }}</p>
            </section>
          </div>
          <Toc title="// 本页" :offset="80" class="toc toc--sticky">
            <TocItem v-for="chapter in pageChapters" :key="chapter[0]" :href="`#${id(`page-${chapter[0]}`)}`">
              {{ chapter[1] }}
            </TocItem>
          </Toc>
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
h4 { font-size: var(--ef-text-lg); font-weight: 700; }
p { color: var(--ef-ink-secondary); }

.split {
  display: flex;
  align-items: flex-start;
  gap: 2rem;
}
.scroller {
  block-size: 18rem;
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
.toc--main { inline-size: 10rem; flex-shrink: 0; }
.toc--long { inline-size: 11rem; }
.toc--scroll { max-block-size: 10rem; inline-size: 10rem; flex-shrink: 0; overflow: auto; }
.readout {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

/* 不自己滚：看的是整个页面的滚动，目录才能演示 offset 与吸顶 */
.page { border: 1px solid var(--ef-line); }
.page__header {
  position: sticky;
  top: 0;
  z-index: 1;
  display: flex;
  align-items: center;
  block-size: 3.5rem;
  padding-inline: 1rem;
  border-block-end: 1px solid var(--ef-line);
  background: var(--ef-surface);
  font-weight: 500;
}
.page__body {
  display: flex;
  align-items: flex-start;
  gap: 2.5rem;
  padding: 2rem 1rem;
}
.page__content {
  display: flex;
  min-inline-size: 0;
  flex: 1;
  flex-direction: column;
  gap: 3rem;
}
.page__anchor { scroll-margin-block-start: 5rem; }
.toc--sticky {
  position: sticky;
  top: 5rem;
  inline-size: 10rem;
  flex-shrink: 0;
}

/* 窄屏放不下这一列：和参考 story 的 @container md 断点一样上下堆叠 */
@media (max-width: 28rem) {
  .split { flex-direction: column; }
  .scroller { flex: none; inline-size: 100%; }
}

/* 窄屏放不下这一列：和参考 story 一样收起来 */
@media (max-width: 40rem) {
  .toc--sticky { display: none; }
}
</style>
