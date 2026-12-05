<script setup lang="ts">
/*
 * ProgressRing 演示：几种值、几档直径、中心放内容、不确定进度、16px 行内加载。
 */
import ProgressRing from "./ProgressRing.vue";
</script>

<template>
  <div class="demo">
    <section>
      <h3>从空到满</h3>
      <div class="row">
        <ProgressRing
          v-for="value in [0, 25, 64, 100]"
          :key="value"
          :value="value"
          show-value
          :aria-label="`进度 ${value}%`"
        />
      </div>
    </section>

    <section>
      <h3>四档直径</h3>
      <div class="row">
        <ProgressRing :size="24" :value="64" aria-label="小号" />
        <ProgressRing :size="32" :value="64" aria-label="中号" />
        <ProgressRing :size="72" :value="64" show-value aria-label="大号" />
        <ProgressRing :size="96" :value="64" show-value aria-label="特大号" />
      </div>
    </section>

    <section>
      <h3>围住一个头像或图标，以及不确定进度</h3>
      <div class="row">
        <ProgressRing :size="56" :value="72" aria-label="甲组的进度">
          <span class="avatar">甲</span>
        </ProgressRing>
        <ProgressRing aria-label="正在连接" />
        <ProgressRing :size="24" aria-label="正在连接" />
      </div>
    </section>

    <section>
      <h3>自定义线宽</h3>
      <div class="row">
        <ProgressRing :size="64" :value="48" :thickness="2" show-value aria-label="细线" />
        <ProgressRing :size="64" :value="48" :thickness="8" show-value aria-label="粗线" />
      </div>
    </section>

    <section>
      <h3>16px 行内加载</h3>
      <!-- 外层用 div：进度环根节点是 div，放进 p 里是非法嵌套 -->
      <div class="inline-row">
        <ProgressRing :size="16" aria-label="加载中" />
        圆环形的行内加载用 16px 的进度环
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
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 1.5rem; }
.inline-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: var(--ef-text-sm);
  /* 参考 story 的 text-sm 行高是 1.4；reset 的 1.5 会让 16px 行内环多出约 1.4px 行盒 */
  line-height: var(--ef-text-sm--line-height, 1.4);
  color: var(--ef-ink-secondary);
}
.avatar {
  display: flex;
  width: 2.5rem;
  height: 2.5rem;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  background: var(--ef-surface-muted);
  font-size: var(--ef-text-sm);
  /* 头像里的字也按 text-sm 的 1.4 行高走，和参考组合的垂直光学位置一致 */
  line-height: var(--ef-text-sm--line-height, 1.4);
  font-weight: 700;
}
</style>
