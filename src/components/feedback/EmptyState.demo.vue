<script setup lang="ts">
/*
 * EmptyState 演示：默认、带行动、两种不同的“空”、无边框无图形、入场重播。
 */
import { ref } from "vue";
import Button from "../action/Button.vue";
import EmptyState from "./EmptyState.vue";

const run = ref(0);
</script>

<template>
  <div class="demo">
    <section>
      <h3>默认</h3>
      <div class="box">
        <EmptyState
          title="暂无记录"
          description="完成一次测绘后，这里会出现记录。"
        />
      </div>
    </section>

    <section>
      <h3>带一个行动</h3>
      <div class="box">
        <EmptyState title="暂无记录" description="完成一次测绘后，这里会出现记录。">
          <template #action><Button>新建测绘任务</Button></template>
        </EmptyState>
      </div>
    </section>

    <section>
      <h3>不同的空，文案分开写</h3>
      <div class="cases">
        <div class="grid">
          <EmptyState
            title="没有匹配的记录"
            description="换一个关键词，或者清除筛选条件再试。"
          >
            <template #action><Button variant="light">清除筛选</Button></template>
          </EmptyState>
          <EmptyState
            title="无法读取档案"
            description="网络连接已断开。恢复后会自动重试。"
          >
            <template #action><Button>立即重试</Button></template>
          </EmptyState>
        </div>
      </div>
    </section>

    <section>
      <h3>无边框、无图形</h3>
      <div class="box">
        <EmptyState
          title="暂无记录"
          description="完成一次测绘后，这里会出现记录。"
          :bordered="false"
          :icon="null"
        />
      </div>
    </section>

    <section>
      <h3>标题层级</h3>
      <div class="box">
        <EmptyState
          title="暂无记录"
          description="标题层级跟着所在版块走，页面级版块可以用 h2。"
          :level="2"
        />
      </div>
    </section>

    <section>
      <h3>自定义图形</h3>
      <div class="box">
        <EmptyState title="等待接入信号" description="把设备放到标记点附近。">
          <template #icon>
            <svg width="56" height="56" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5">
              <circle cx="24" cy="24" r="14" />
              <path d="M24 10v8M24 30v8M10 24h8M30 24h8" />
            </svg>
          </template>
        </EmptyState>
      </div>
    </section>

    <section>
      <h3>入场动画</h3>
      <div class="box">
        <EmptyState
          :key="run"
          class="full"
          title="暂无记录"
          description="完成一次测绘后，这里会出现记录。"
        />
      </div>
      <div><Button size="sm" @click="run += 1">重播</Button></div>
      <p class="note">挂上的时候淡入一次：只是为了不“啪”地一下出现，不加位移。</p>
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
.box { max-width: 30rem; }
/* 参考故事：@container + gap-6，@2xl（42rem）后并排两列；不额外封顶宽度 */
.cases { container-type: inline-size; }
.grid { display: grid; gap: 1.5rem; }
@container (min-width: 42rem) {
  .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
.full { width: 100%; }
.note {
  margin: 0;
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  color: var(--ef-ink-secondary);
}
</style>
