<script setup lang="ts">
/*
 * BackToTop 演示：滚动容器里、小一档、整页固定、跟着一栏走。
 * 容器里的那个用页面自己的 class 把位置改成 absolute。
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
        <div ref="scroller" class="frame" role="region" aria-label="测绘手记">
          <article>
            <div v-for="n in 2" :key="n" class="article-section">
              <h4>第 {{ n }} 节</h4>
              <p v-for="text in paragraphs" :key="text">{{ text }}</p>
              <a :href="`#section-${n}`" class="jump">
                第 {{ n }} 节的原始记录
              </a>
            </div>
            <p v-for="index in 6" :key="`repeat-${index}`">
              {{ `补充记录 ${index}：这一段只是为了把容器撑长，滚动后右下角会出现回到顶部的钮。` }}
            </p>
          </article>
        </div>
        <BackToTop
          :target="scroller"
          :threshold="120"
          aria-label="回到这一栏的顶部"
          class="to-corner"
        />
      </div>
      <p class="note">传 target 看容器，再用页面自己的 class 把位置改成 absolute（离外框边线 13px）。</p>
    </section>

    <section>
      <h3>小一档（40px）</h3>
      <div class="frame-wrap">
        <div ref="scrollerSmall" class="frame" role="region" aria-label="测绘手记（小）">
          <article>
            <div v-for="n in 2" :key="n" class="article-section">
              <h4>第 {{ n }} 节</h4>
              <p v-for="text in paragraphs" :key="text">{{ text }}</p>
              <a :href="`#section-${n}`" class="jump">
                第 {{ n }} 节的原始记录
              </a>
            </div>
          </article>
        </div>
        <BackToTop
          :target="scrollerSmall"
          :threshold="120"
          size="sm"
          aria-label="回到这一栏的顶部"
          class="to-corner"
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

    <section>
      <h3>跟着一栏走（sticky）</h3>
      <p class="note">
        页面分栏、或祖先带 transform、filter、容器查询时，fixed 不再相对视口。这时把它放在这一栏的最后，位置改成 sticky：贴着视口下沿跟着走，滚到栏末停在原位。
      </p>
      <div class="column">
        <article>
          <div v-for="n in 4" :key="n" class="article-section">
            <h4>第 {{ n }} 节</h4>
            <p v-for="text in paragraphs" :key="text">{{ text }}</p>
            <p v-for="index in 2" :key="`sticky-${n}-${index}`">
              {{ `补充记录 ${index}：这一栏比视口长，往下滚时按钮贴住视口下沿，滚到栏末才停下。` }}
            </p>
            <a :href="`#section-${n}`" class="jump">
              第 {{ n }} 节的原始记录
            </a>
          </div>
        </article>
        <BackToTop class="to-sticky" />
      </div>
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
.frame-wrap {
  position: relative;
  width: 20rem;
  max-width: 100%;
  border: 1px solid var(--ef-line);
}
.frame { height: 20rem; overflow-y: auto; padding: 1rem; }
article { display: grid; gap: 0.75rem; }
.article-section { display: grid; gap: 0.75rem; }
h4 { margin: 0; font-size: var(--ef-text-base); font-weight: 700; }
article p { margin: 0; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
/* 参考 story 在每个小节末尾放一个锚点，用来验证回顶后的下一次 Tab 落点 */
.jump {
  justify-self: start;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink);
  text-decoration: underline;
  text-underline-offset: 0.25rem;
}
/* 演示页的锚点也要有可见焦点，和组件里的 focus-ring 一致 */
.jump:focus-visible {
  outline: 2px solid var(--ef-focus);
  outline-offset: 2px;
}
.note { margin: 0; max-width: 40rem; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }

/* 库不做布局工具类：容器里的位置由使用方自己的 class 给，12px + 1px 边线 = 13px */
.to-corner {
  position: absolute;
  right: 0.75rem;
  bottom: 0.75rem;
}

/* 祖先有 transform / filter / 容器查询时 fixed 会改参照物，改用 sticky 贴住视口下沿 */
.column {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  width: 36rem;
  max-width: 100%;
}
.to-sticky {
  position: sticky;
  bottom: 1rem;
  align-self: flex-end;
}
</style>
