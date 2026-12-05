<script setup lang="ts">
/*
 * Spinner 演示：两档尺寸、跟在文字旁、列表行尾、16px 圆环替代、按钮加载态。
 */
import Spinner from "./Spinner.vue";
import ProgressRing from "./ProgressRing.vue";
import Button from "../action/Button.vue";
import List from "../display/List.vue";
import ListRow from "../display/ListRow.vue";
</script>

<template>
  <div class="demo">
    <section>
      <h3>两档尺寸</h3>
      <div class="row row--sizes">
        <Spinner size="sm" />
        <Spinner />
      </div>
    </section>

    <section>
      <h3>跟在文字旁</h3>
      <div class="stack">
        <!-- 旁边已经写了“正在同步”，方块只是装饰 -->
        <div class="inline-row muted">
          <Spinner size="sm" :label="null" />
          正在同步
        </div>
        <div class="inline-row accent">
          <Spinner :label="null" />
          颜色继承文字
        </div>
      </div>
    </section>

    <section>
      <h3>列表行尾</h3>
      <List class="narrow">
        <ListRow end="已完成">基础资料</ListRow>
        <ListRow>
          <template #end>
            <Spinner size="sm" label="正在上传" />
          </template>
          附件
        </ListRow>
        <ListRow end="等待中">审核</ListRow>
      </List>
    </section>

    <section>
      <h3>圆环形的</h3>
      <div class="inline-row muted">
        <ProgressRing :size="16" aria-label="加载中" />
        圆环形的行内加载用 16px 的进度环
      </div>
    </section>

    <section>
      <h3>按钮提交中</h3>
      <div class="row">
        <Button loading loading-text="保存中">保存</Button>
        <Button variant="action" loading>提交</Button>
        <Button variant="light" loading>载入</Button>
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
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; }
/* 两档尺寸对齐参考的 gap-6 且不换行：两个方块始终并排，间距才看得出档位差 */
.row--sizes { flex-wrap: nowrap; gap: 1.5rem; }
.stack { display: grid; justify-items: start; gap: 1rem; }
.inline-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: var(--ef-text-sm);
}
.muted { color: var(--ef-ink-secondary); }
.accent { color: var(--ef-accent-ink); }
.narrow { max-width: 24rem; }
</style>
