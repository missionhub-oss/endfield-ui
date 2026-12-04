<script setup lang="ts">
/*
 * BackToTop 演示：滚动容器里、小一档、整页固定。
 * 容器里的那个用 class 把位置改成 absolute。
 */
import { ref } from "vue";
import BackToTop from "./BackToTop.vue";

const scroller = ref<HTMLElement | null>(null);
const scrollerSmall = ref<HTMLElement | null>(null);

const paragraphs = [
  "第七勘探区的测绘从北侧的管廊开始，沿主干线一路向南。",
  "每隔两百米布设一枚信标，信标的编号写在图上，也写在实地的桩上。",
  "没测过的地方在图上是一片斜纹，测过之后斜纹退掉，露出下面的等高线。",
  "夜间只做复核，不开新线：白天量错的点，夜里的温差会把它放大。",
  "归档之前要过三遍：现场一遍，站里一遍，交给下一班之前再一遍。",
  "滤芯、电池、信标都有寿命。到期前三天，站点会出现在待办里。",
  "补给车每周二、周五各来一趟，错过了就要等下一趟。",
  "到站满三十天的批次进档案，按站点和月份分开存放。",
];
</script>

<template>
  <div class="demo">
    <section>
      <h3>在滚动容器里</h3>
      <div class="frame-wrap">
        <div ref="scroller" class="frame" tabindex="0" role="region" aria-label="测绘手记">
          <article>
            <h4>测绘手记</h4>
            <p v-for="text in paragraphs" :key="text">{{ text }}</p>
            <p v-for="index in 6" :key="`repeat-${index}`">
              {{ `补充记录 ${index}：这一段只是为了把容器撑长，滚动后右下角会出现回到顶部的钮。` }}
            </p>
          </article>
        </div>
        <BackToTop
          :target="scroller"
          :threshold="120"
          aria-label="回到这一栏的顶部"
          class="absolute right-3 bottom-3"
        />
      </div>
      <p class="note">传 target 看容器，class 把位置改成 absolute。</p>
    </section>

    <section>
      <h3>小一档（40px）</h3>
      <div class="frame-wrap">
        <div ref="scrollerSmall" class="frame" tabindex="0" role="region" aria-label="测绘手记（小）">
          <article>
            <h4>测绘手记</h4>
            <p v-for="text in paragraphs" :key="text">{{ text }}</p>
          </article>
        </div>
        <BackToTop
          :target="scrollerSmall"
          :threshold="120"
          size="sm"
          aria-label="回到这一栏的顶部"
          class="absolute right-3 bottom-3"
        />
      </div>
    </section>

    <section>
      <h3>整页（钉在视口右下角）</h3>
      <p class="note">
        不传 target 时看整页滚动，滚过 400px 后出现在视口右下角；点了平滑回顶，焦点也回到页面开头。
      </p>
      <BackToTop />
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2.5rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.frame-wrap { position: relative; width: 22rem; max-width: 100%; border: 1px solid var(--ef-line); }
.frame { height: 20rem; overflow-y: auto; padding: 1rem; }
article { display: grid; gap: 0.75rem; }
h4 { margin: 0; font-size: var(--ef-text-base); font-weight: 700; }
article p { margin: 0; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
.note { margin: 0; max-width: 40rem; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
</style>
