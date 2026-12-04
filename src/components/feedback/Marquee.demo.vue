<script setup lang="ts">
/*
 * Marquee 演示：巨字、过长的单行通知（可以暂停）、放得下就不动。
 */
import { ref } from "vue";
import Button from "../action/Button.vue";
import Marquee from "./Marquee.vue";

const paused = ref(false);
</script>

<template>
  <div class="demo">
    <section>
      <h3>巨字（纯装饰，对读屏隐藏）</h3>
      <Marquee aria-hidden="true" :duration="24" gap="4rem">
        <span class="huge">SURVEY ARCHIVE // FIELD NOTES</span>
      </Marquee>
    </section>

    <section>
      <h3>过长的单行文字</h3>
      <div class="stack stack--notice">
        <div class="notice">
          <span class="notice__label">// 通知</span>
          <Marquee :paused="paused" class="notice__marquee">
            <span class="notice__text">
              终端将于 10 月 21 日凌晨 2 点至 6 点停机维护，期间无法提交采样记录，请提前保存草稿。
            </span>
          </Marquee>
        </div>
        <Button variant="light" size="sm" :aria-pressed="paused" @click="paused = !paused">
          {{ paused ? "继续滚动" : "暂停滚动" }}
        </Button>
      </div>
    </section>

    <section>
      <h3>放得下就不动</h3>
      <div class="stack">
        <div class="overflow-box overflow-box--narrow">
          <Marquee overflow-only :duration="8">
            <span class="notice__text">第七勘探区北段管廊 · 第二采样点</span>
          </Marquee>
        </div>
        <div class="overflow-box overflow-box--wide">
          <Marquee overflow-only :duration="8">
            <span class="notice__text">第七勘探区北段管廊 · 第二采样点</span>
          </Marquee>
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
.stack { display: grid; gap: 1rem; }
/* 参考故事的通知栏：max-w-md 且按钮与通知栏 gap-3，顶部对齐 */
.stack--notice {
  display: flex;
  max-width: 28rem;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.75rem;
}
.huge {
  font-family: var(--ef-font-display);
  font-size: var(--ef-text-5xl);
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.04em;
  text-transform: uppercase;
  white-space: nowrap;
  color: var(--ef-surface-muted);
}
.notice {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 0.75rem;
  padding-block: 0.5rem;
  border-block: 1px solid var(--ef-line);
}
.notice__label {
  flex-shrink: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}
.notice__marquee { min-width: 0; flex: 1; font-size: var(--ef-text-sm); }
.notice__text { white-space: nowrap; }
.overflow-box { padding: 0.5rem; border: 1px dashed var(--ef-line-strong); font-size: var(--ef-text-sm); }
.overflow-box--narrow { width: 10rem; }
.overflow-box--wide { width: 24rem; }
</style>
