<script setup lang="ts">
/*
 * PlayButton / PlayMark 演示：三档尺寸、压封面、深色封面、只是记号。
 */
import { ref } from "vue";
import PlayButton from "./PlayButton.vue";
import PlayMark from "./PlayMark.vue";

const plays = ref(0);
</script>

<template>
  <div class="demo">
    <section>
      <h3>三档尺寸</h3>
      <div class="row row--end">
        <PlayButton size="sm" aria-label="播放（sm）" />
        <PlayButton size="md" aria-label="播放（md）" />
        <PlayButton size="lg" aria-label="播放（lg）" />
        <PlayButton disabled aria-label="播放（不可用）" />
      </div>
    </section>

    <section class="section--cover">
      <h3>压在封面上</h3>
      <div class="cover">
        <span class="cover__art cover__art--light" />
        <PlayButton
          size="lg"
          aria-label="播放：秋季勘探计划 · 预告"
          class="cover__button"
          @click="plays += 1"
        />
      </div>
      <p class="note" role="status">
        {{ plays === 0 ? "// 还没播放" : `// 点了 ${plays} 次` }}
      </p>
    </section>

    <section class="section--cover">
      <h3>压在深色封面上</h3>
      <div class="cover">
        <span class="cover__art cover__art--dark" />
        <PlayButton
          size="lg"
          aria-label="播放：夜间值守"
          class="cover__button"
        />
      </div>
    </section>

    <section class="section--mark">
      <h3>只是记号（PlayMark）</h3>
      <div class="row row--end">
        <PlayMark size="sm" />
        <PlayMark />
        <PlayMark size="lg" />
      </div>
      <p class="hint">
        记号不能点，读屏也读不到。整张卡已经是一个链接时用它；媒体卡的
        <code>video</code> 就是这么做的。
      </p>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
section { display: grid; gap: 0.75rem; }
/* 和参考故事一致：封面组合 gap-2 = 8px，记号组合 gap-4 = 16px */
.section--cover { gap: 0.5rem; }
.section--mark { gap: 1rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 1.5rem; }
.row--end { align-items: flex-end; }
.cover {
  position: relative;
  width: 20rem;
  max-width: 100%;
  aspect-ratio: 16 / 9;
  overflow: clip;
  border-radius: var(--ef-radius-md);
  background: var(--ef-surface-muted);
}
.cover__art { display: block; width: 100%; height: 100%; }
.cover__art--light {
  background:
    radial-gradient(circle at 68% 35%, var(--ef-neutral-200), transparent 46%),
    linear-gradient(150deg, var(--ef-neutral-500), var(--ef-neutral-800));
}
.cover__art--dark {
  background:
    radial-gradient(circle at 30% 70%, var(--ef-data), transparent 40%),
    repeating-linear-gradient(90deg, color-mix(in srgb, var(--ef-neutral-0) 6%, transparent) 0 1px, transparent 1px 16px),
    linear-gradient(150deg, var(--ef-neutral-950), var(--ef-neutral-800));
}
.cover__button { position: absolute; bottom: 0.75rem; left: 0.75rem; }
.note { font-family: var(--ef-font-tech); font-size: var(--ef-text-xs); color: var(--ef-ink-secondary); }
.hint { max-width: 24rem; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
code { font-family: var(--ef-font-tech); }
</style>
