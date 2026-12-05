<script setup lang="ts">
/*
 * ScrollHint 演示：细竖线 + 光点、折线箭头、滚不动时不出现。
 * 提示停在首屏底部，往下滚一点就淡出；回到顶部会重新出现。
 */
import { ref } from "vue";
import ScrollHint from "./ScrollHint.vue";

const scroller = ref<HTMLElement | null>(null);
const shortScroller = ref<HTMLElement | null>(null);
const stillScroller = ref<HTMLElement | null>(null);
</script>

<template>
  <div class="demo">
    <section>
      <h3>细竖线 + 光点</h3>
      <div class="frame">
        <div ref="scroller" class="frame__scroller">
          <div class="frame__hero">往下滚动试试</div>
          <div class="frame__body">
            <p v-for="line in 8" :key="line">第 {{ line }} 段正文。回到顶部后提示会重新出现。</p>
          </div>
        </div>
        <ScrollHint :target="scroller" class="frame__hint" />
      </div>
    </section>

    <section>
      <h3>折线箭头（窄屏）</h3>
      <div class="frame">
        <div ref="shortScroller" class="frame__scroller">
          <div class="frame__hero">往下滚动试试</div>
          <div class="frame__body">
            <p v-for="line in 8" :key="line">第 {{ line }} 段正文。回到顶部后提示会重新出现。</p>
          </div>
        </div>
        <ScrollHint :target="shortScroller" variant="chevron" label="下滑" class="frame__hint" />
      </div>
    </section>

    <section>
      <h3>滚不动时不出现</h3>
      <div class="frame">
        <div ref="stillScroller" class="frame__scroller">
          <div class="frame__hero">内容只有一屏</div>
        </div>
        <ScrollHint :target="stillScroller" class="frame__hint" />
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
  letter-spacing: var(--ef-tracking-label, 0.05em);
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.frame {
  position: relative;
  width: 16rem;
  border: 1px solid var(--ef-line);
}
.frame__scroller { height: 18rem; overflow-y: auto; }
.frame__hero {
  display: flex;
  height: 18rem;
  align-items: center;
  justify-content: center;
  background: var(--ef-surface-sunken);
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  /* 对齐参考 text-xs 的 1.25 行高；字阶令牌缺行高时退回参考值 */
  line-height: var(--ef-text-xs--line-height, 1.25);
  color: var(--ef-ink-tertiary);
}
.frame__body {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1rem;
  font-size: var(--ef-text-sm);
  /* 对齐参考 text-sm 的 1.4 行高，否则正文比参考松、首屏多出滚动余量 */
  line-height: var(--ef-text-sm--line-height, 1.4);
  color: var(--ef-ink-secondary);
}
.frame__body p { margin: 0; }
.frame__hint {
  position: absolute;
  bottom: 0.75rem;
  left: 50%;
  translate: -50% 0;
}
</style>
