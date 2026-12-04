<script setup lang="ts">
/*
 * Term 演示：五种色调、段落里的技能描述、词前图标。
 */
import { StatusInfo, StatusSuccess, StatusWarning } from "../../icons";
import Term from "./Term.vue";
</script>

<template>
  <div class="demo">
    <section>
      <h3>五种色调</h3>
      <ul class="tones">
        <li><Term>accent</Term>　数值与一般的强调</li>
        <li><Term tone="info">info</Term>　中性的机制</li>
        <li><Term tone="success">success</Term>　增益、恢复</li>
        <li><Term tone="warning">warning</Term>　消耗、代价</li>
        <li><Term tone="danger">danger</Term>　伤害、减益</li>
      </ul>
    </section>

    <section>
      <h3>技能描述</h3>
      <div class="panel">
        <p class="panel__title">过载脉冲</p>
        <p class="panel__body">
          消耗
          <Term tone="warning">
            <template #icon><StatusWarning /></template>
            燃料 30
          </Term>
          ，对前方目标造成 <Term>180%</Term> 的伤害，并施加
          <Term tone="danger">灼烧</Term>。
        </p>
        <p class="panel__body">
          目标已处于 <Term tone="info">冻结</Term> 时，改为回收
          <Term tone="success">
            <template #icon><StatusSuccess /></template>
            矿石 12
          </Term>
          。
        </p>
        <p class="panel__note">
          这里的对应是：黄 = 数值，橙 = 消耗，红 = 减益，蓝 = 机制，绿 =
          获得。同一个产品里只用这一张表。
        </p>
      </div>
    </section>

    <section>
      <h3>图标跟着文字走</h3>
      <p class="panel__body">
        <Term tone="info">
          <template #icon><StatusInfo /></template>
          扫描完成
        </Term>
        ，区域内没有发现异常信号。
      </p>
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
.tones { display: grid; gap: 0.5rem; max-width: 24rem; margin: 0; padding: 0; list-style: none; font-size: var(--ef-text-sm); }
.panel { max-width: 28rem; padding: 1rem; border: 1px solid var(--ef-line); background: var(--ef-surface); }
.panel__title { margin-bottom: 0.5rem; font-weight: 700; }
.panel__body { font-size: var(--ef-text-sm); line-height: 1.7; }
.panel__body + .panel__body { margin-top: 0.5rem; }
.panel__note { margin-top: 1rem; font-size: var(--ef-text-xs); color: var(--ef-ink-secondary); }
</style>
