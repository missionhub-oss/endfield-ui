<script setup lang="ts">
/*
 * Term 演示：五种色调、段落里的技能描述、词前图标。
 * 面板与参考故事一致，用 Panel / PanelHeader / PanelBody 搭：
 * 底色比页面高一档、反色标题带、正文 1.625 行高。
 */
import { StatusInfo, StatusSuccess, StatusWarning } from "../../icons";
import Panel from "./Panel.vue";
import PanelBody from "./PanelBody.vue";
import PanelHeader from "./PanelHeader.vue";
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
      <Panel class="panel">
        <PanelHeader>过载脉冲</PanelHeader>
        <PanelBody class="panel__body">
          <p>
            消耗 <Term tone="warning"><template #icon><StatusWarning /></template>燃料 30</Term>，对前方目标造成 <Term>180%</Term> 的伤害，并施加 <Term tone="danger">灼烧</Term>。
          </p>
          <p class="panel__line">
            目标已处于 <Term tone="info">冻结</Term> 时，改为回收 <Term tone="success"><template #icon><StatusSuccess /></template>矿石 12</Term>。
          </p>
          <p class="panel__note">
            这里的对应是：黄 = 数值，橙 = 消耗，红 = 减益，蓝 = 机制，绿 =
            获得。同一个产品里只用这一张表。
          </p>
        </PanelBody>
      </Panel>
    </section>

    <section>
      <h3>图标跟着文字走</h3>
      <p class="panel__body">
        <Term tone="info"><template #icon><StatusInfo /></template>扫描完成</Term>，区域内没有发现异常信号。
      </p>
    </section>
  </div>
</template>

<style scoped lang="scss">
.demo { display: grid; gap: 2rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
/* 参考是 max-w-md（28rem），色调列表同宽 */
.tones {
  display: grid;
  gap: 0.5rem;
  max-width: 28rem;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: var(--ef-text-sm);
}
.panel { max-width: 28rem; }
/* 参考 PanelBody 是 text-sm leading-relaxed：0.875rem / 1.625 */
.panel__body { font-size: var(--ef-text-sm); line-height: 1.625; }
.panel__line { margin-top: 0.5rem; }
/* 参考说明是 text-xs，行高 1.333 */
.panel__note { margin-top: 1rem; font-size: var(--ef-text-xs); line-height: 1.333; color: var(--ef-ink-secondary); }
</style>
