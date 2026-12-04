<script setup lang="ts">
/*
 * SectionTitle 演示：standard / plain / band / side，加上窄容器对照和入场重播。
 * 演示页会自动发现这个文件，不需要登记。
 */
import { ref } from "vue";
import Button from "../action/Button.vue";
import SectionTitle from "./SectionTitle.vue";

const run = ref(0);
const animateEnabled = ref(true);
</script>

<template>
  <div class="demo">
    <section>
      <h3>standard 标准</h3>
      <div class="stack stack--wide">
        <SectionTitle latin="Field Log" meta="// 第七勘探队　2026.10.08">
          勘探日志
        </SectionTitle>
        <SectionTitle latin="Equipment" :animate="false">装备清单</SectionTitle>
      </div>
    </section>

    <section>
      <h3>入场动画</h3>
      <div class="stack stack--wide">
        <SectionTitle :key="run" latin="Field Log">勘探日志</SectionTitle>
        <div class="actions">
          <Button size="sm" @click="run += 1">重播</Button>
          <Button size="sm" variant="text" @click="animateEnabled = !animateEnabled">
            {{ animateEnabled ? "关闭动态" : "开启动态" }}
          </Button>
        </div>
        <p class="note">滑块滑入 → 箭头转正 → 文字淡入，进入视口时只播一次。</p>
        <SectionTitle :animate="animateEnabled" latin="Equipment">装备清单</SectionTitle>
      </div>
    </section>

    <section>
      <h3>plain 简化</h3>
      <SectionTitle variant="plain">显示设置</SectionTitle>
    </section>

    <section>
      <h3>band 色带</h3>
      <SectionTitle variant="band" subtitle="Survey Division">
        Archive
        <template #illustration>
          <svg class="cube" viewBox="0 0 100 100" width="56" height="56" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <path d="M50 8 88 30v40L50 92 12 70V30z" />
            <path d="M50 8v84M12 30l38 22 38-22" />
            <path d="M12 70l38-18 38 18" />
          </svg>
        </template>
      </SectionTitle>
    </section>

    <section>
      <h3>窄容器里不溢出</h3>
      <div class="narrow">
        <div v-for="width in ['11.25rem', '17.5rem', '26.25rem']" :key="width" class="narrow__col" :style="{ width }">
          <p class="measure">// {{ width }}</p>
          <SectionTitle variant="band" subtitle="Survey Division">
            Wetland Archive
            <template #illustration>
              <svg class="cube" viewBox="0 0 100 100" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                <path d="M50 8 88 30v40L50 92 12 70V30z" />
                <path d="M50 8v84M12 30l38 22 38-22" />
                <path d="M12 70l38-18 38 18" />
              </svg>
            </template>
          </SectionTitle>
          <SectionTitle latin="Infrastructure" :animate="false">
            基础设施与补给线路
          </SectionTitle>
          <SectionTitle variant="plain">Configuration 显示设置</SectionTitle>
        </div>
      </div>
    </section>

    <section>
      <h3>side 竖排侧签</h3>
      <div class="stack">
        <div v-for="tone in ['accent', 'muted'] as const" :key="tone" class="side-row">
          <SectionTitle variant="side" :tone="tone" latin="Gallery">影像资料</SectionTitle>
          <div class="side-row__content">横向展开的内容区</div>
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
.stack { display: grid; gap: 1.5rem; }
.stack--wide { gap: 2.5rem; }
.actions { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; }
.note { margin: 0; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
.cube { display: block; }
.narrow { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 1.5rem; }
.narrow__col { display: flex; flex-direction: column; gap: 1.5rem; outline: 1px dashed var(--ef-line); padding-bottom: 1.5rem; }
.measure { margin: 0; padding: 0.25rem; font-family: var(--ef-font-tech); font-size: var(--ef-text-xs); color: var(--ef-ink-tertiary); }
.side-row { display: flex; flex-direction: column; }
.side-row__content {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-sm);
}
@media (min-width: 48rem) {
  .side-row { flex-direction: row; min-height: 16rem; }
}
</style>
