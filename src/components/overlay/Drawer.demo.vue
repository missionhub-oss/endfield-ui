<script setup lang="ts">
/*
 * Drawer 演示：右侧详情、左侧导航、底部操作菜单与带行动色细条的筛选面板。
 */
import Drawer from "./Drawer.vue";
import DialogClose from "./DialogClose.vue";
import Button from "../action/Button.vue";

const detail = [
  ["数量", "128"],
  ["稀有度", "3"],
  ["存放", "北区仓储站 · A-07"],
] as const;
</script>

<template>
  <div class="demo">
    <section>
      <h3>右侧：查看详情</h3>
      <div class="row">
        <Drawer
          title="合金锭"
          description="在不离开当前页面的前提下查看一个条目。"
        >
          <template #trigger><Button variant="light">查看详情</Button></template>
          <dl class="rows">
            <div v-for="[label, value] in detail" :key="label">
              <dt>{{ label }}</dt>
              <dd>{{ value }}</dd>
            </div>
          </dl>
          <template #footer>
            <DialogClose><Button>完成</Button></DialogClose>
          </template>
        </Drawer>
      </div>
    </section>

    <section>
      <h3>右侧 xl：读一篇长文</h3>
      <div class="row">
        <Drawer size="xl" title="第七勘探区测绘报告">
          <template #trigger><Button variant="light">阅读报告</Button></template>
          <div class="stack">
            <p v-for="index in 8" :key="index">
              第 {{ index }} 段：沿补给线逐段量测，记录信标读数与地形变化，缺测的路段单独标出，留给下一班复核。
            </p>
          </div>
        </Drawer>
      </div>
    </section>

    <section>
      <h3>筛选面板（带行动区与行动色细条）</h3>
      <div class="row">
        <Drawer
          accent
          side="right"
          title="筛选条件"
        >
          <template #trigger><Button variant="light">筛选</Button></template>
          <div class="stack">
            <fieldset class="group">
              <legend>类别</legend>
              <label class="check"><input type="checkbox" checked /> 矿物</label>
              <label class="check"><input type="checkbox" checked /> 燃料</label>
              <label class="check"><input type="checkbox" /> 货箱</label>
            </fieldset>
            <fieldset class="group">
              <legend>排序</legend>
              <label class="check"><input type="radio" name="sort" checked /> 按数量</label>
              <label class="check"><input type="radio" name="sort" /> 按稀有度</label>
              <label class="check"><input type="radio" name="sort" /> 按名称</label>
            </fieldset>
          </div>
          <template #footer>
            <DialogClose><Button variant="light">重置</Button></DialogClose>
            <DialogClose><Button>应用</Button></DialogClose>
          </template>
        </Drawer>
      </div>
    </section>

    <section>
      <h3>左侧：窄屏上的导航</h3>
      <div class="row">
        <Drawer side="left" size="sm" title="导航">
          <template #trigger><Button variant="light">菜单</Button></template>
          <nav class="nav">
            <a href="#terminal" class="is-current">终端</a>
            <a href="#depot">仓库</a>
            <a href="#survey">测绘</a>
            <a href="#settings">设置</a>
          </nav>
        </Drawer>
      </div>
    </section>

    <section>
      <h3>底部：移动端的操作菜单</h3>
      <div class="row">
        <Drawer side="bottom" title="合金锭" description="可以向下划走。">
          <template #trigger><Button variant="light">更多操作</Button></template>
          <div class="nav">
            <button type="button">锁定</button>
            <button type="button">移动到…</button>
            <button type="button" class="is-danger">销毁</button>
          </div>
        </Drawer>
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
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
.stack { display: grid; gap: 1.5rem; }
.group { display: grid; gap: 0.5rem; margin: 0; border: 0; padding: 0; }
.group legend { margin-bottom: 0.5rem; font-weight: 500; }
.check { display: flex; align-items: center; gap: 0.5rem; }
.rows { display: grid; gap: 0; margin: 0; }
.rows > div {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  border-bottom: 1px solid var(--ef-line);
  padding-block: 0.5rem;
}
.rows dt { color: var(--ef-ink-secondary); }
.rows dd { margin: 0; font-weight: 500; }
.nav { display: grid; margin-inline: -1rem; }
.nav a,
.nav button {
  display: block;
  width: 100%;
  border: 0;
  border-bottom: 1px solid var(--ef-line);
  background: transparent;
  color: var(--ef-ink);
  padding: 0.75rem 1rem;
  text-align: left;
  text-decoration: none;
  font: inherit;
  cursor: pointer;
}
.nav a:hover,
.nav button:hover { background: var(--ef-surface-muted); }
.nav .is-current { box-shadow: inset 3px 0 var(--ef-ink); background: var(--ef-surface-muted); }
.nav .is-danger { color: var(--ef-danger); }
</style>
