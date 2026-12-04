<script setup lang="ts">
/*
 * GhostText 演示：三种画法、垫在版块后面。
 * 演示页会自动发现这个文件，不需要登记。
 */
import GhostText from "./GhostText.vue";
import SectionTitle from "./SectionTitle.vue";
</script>

<template>
  <div class="demo">
    <section>
      <h3>三种画法</h3>
      <div class="stack">
        <GhostText style="font-size: 3.5rem">//Archive</GhostText>
        <GhostText variant="outline" style="font-size: 3.5rem">
          Section 03
        </GhostText>
        <GhostText variant="solid" style="font-size: 3.5rem">//Record</GhostText>
      </div>
    </section>

    <section class="behind">
      <!-- 巨字放在版块的空白处（右下），不从标题和正文后面穿过 -->
      <GhostText
        style="position: absolute; right: -1.5rem; bottom: -1.25rem; font-size: 6rem"
      >
        //Archive
      </GhostText>
      <div class="behind__content">
        <SectionTitle latin="Archive" :animate="false">档案</SectionTitle>
        <p>
          巨字是背景，不是标题：对比度明显低于真正的标题，越过容器边界时直接被截断。
        </p>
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
.stack { display: grid; gap: 0.5rem; overflow: clip; }
.behind {
  position: relative;
  min-height: 18rem;
  overflow: clip;
  padding: 1.5rem 0.5rem;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
}
.behind__content { position: relative; }
.behind__content p {
  max-width: 34rem;
  margin: 1rem 0 0;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}
</style>
