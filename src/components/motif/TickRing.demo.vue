<script setup lang="ts">
/*
 * TickRing 演示：围住一个主体、缓慢旋转、跟着容器走。
 * 演示页会自动发现这个文件，不需要登记。
 */
import TickRing from "./TickRing.vue";
</script>

<template>
  <div class="demo">
    <section>
      <h3>围住一个主体</h3>
      <div class="row">
        <TickRing :size="200">
          <svg class="cube" viewBox="0 0 100 100" width="80" height="80" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <path d="M50 8 88 30v40L50 92 12 70V30z" />
            <path d="M50 8v84M12 30l38 22 38-22" />
            <path d="M12 70l38-18 38 18" />
          </svg>
        </TickRing>
        <TickRing :size="128" :ticks="24">
          <span class="number">03</span>
        </TickRing>
      </div>
    </section>

    <section>
      <h3>缓慢旋转</h3>
      <TickRing :size="200" spin>
        <svg class="cube" viewBox="0 0 100 100" width="80" height="80" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <path d="M50 8 88 30v40L50 92 12 70V30z" />
          <path d="M50 8v84M12 30l38 22 38-22" />
          <path d="M12 70l38-18 38 18" />
        </svg>
      </TickRing>
      <p class="note">60 秒一圈。系统开启“减少动态效果”时圆环静止。</p>
    </section>

    <section>
      <h3>跟着容器走</h3>
      <div class="fluid">
        <TickRing size="100%" />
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
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 2.5rem; }
.cube { color: var(--ef-ink); }
.number { font-family: var(--ef-font-tech); font-size: var(--ef-text-2xl); font-weight: 700; }
.note { max-width: 34rem; margin: 0; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
.fluid { width: 50%; max-width: 20rem; }
</style>
