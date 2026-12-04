<script setup lang="ts">
/*
 * Accordion 演示：默认、默认展开、multiple、紧凑、标题右侧的补充、禁用、页内查找、放进面板。
 * 文案全部虚构；设置项用普通 HTML，不引其他组的表单控件。
 */
import Accordion from "./Accordion.vue";
import AccordionItem from "./AccordionItem.vue";
import Panel from "./Panel.vue";
import PanelHeader from "./PanelHeader.vue";
</script>

<template>
  <div class="demo">
    <section>
      <h3>默认</h3>
      <div class="column">
        <Accordion>
          <AccordionItem value="route" title="批次发出之后还能改派吗">
            <p>
              能。在调度台里选中批次，再选新的目的站；已经过了中转站的批次要先召回。
            </p>
          </AccordionItem>
          <AccordionItem value="delay" title="延误的批次怎么处理">
            <p>
              延误超过两小时会自动上报给值班调度。你也可以在批次的右键菜单里手动标记。
            </p>
          </AccordionItem>
          <AccordionItem value="archive" title="归档之后去哪里找">
            <p>到站满三十天的批次进档案，按站点和月份分开存放。</p>
          </AccordionItem>
        </Accordion>
      </div>
    </section>

    <section>
      <h3>默认展开一项</h3>
      <div class="column">
        <Accordion :default-value="['delay']">
          <AccordionItem value="route" title="批次发出之后还能改派吗">
            <p>
              能。在调度台里选中批次，再选新的目的站；已经过了中转站的批次要先召回。
            </p>
          </AccordionItem>
          <AccordionItem value="delay" title="延误的批次怎么处理">
            <p>
              延误超过两小时会自动上报给值班调度。你也可以在批次的右键菜单里手动标记。
            </p>
          </AccordionItem>
          <AccordionItem value="archive" title="归档之后去哪里找">
            <p>到站满三十天的批次进档案，按站点和月份分开存放。</p>
          </AccordionItem>
        </Accordion>
      </div>
    </section>

    <section>
      <h3>可以同时展开几项</h3>
      <div class="column">
        <Accordion multiple :default-value="['route', 'archive']">
          <AccordionItem value="route" title="批次发出之后还能改派吗">
            <p>
              能。在调度台里选中批次，再选新的目的站；已经过了中转站的批次要先召回。
            </p>
          </AccordionItem>
          <AccordionItem value="delay" title="延误的批次怎么处理">
            <p>
              延误超过两小时会自动上报给值班调度。你也可以在批次的右键菜单里手动标记。
            </p>
          </AccordionItem>
          <AccordionItem value="archive" title="归档之后去哪里找">
            <p>到站满三十天的批次进档案，按站点和月份分开存放。</p>
          </AccordionItem>
        </Accordion>
      </div>
    </section>

    <section>
      <h3>紧凑</h3>
      <div class="column">
        <Accordion size="sm" :default-value="['route']">
          <AccordionItem value="route" title="批次发出之后还能改派吗">
            <p>
              能。在调度台里选中批次，再选新的目的站；已经过了中转站的批次要先召回。
            </p>
          </AccordionItem>
          <AccordionItem value="delay" title="延误的批次怎么处理">
            <p>
              延误超过两小时会自动上报给值班调度。你也可以在批次的右键菜单里手动标记。
            </p>
          </AccordionItem>
        </Accordion>
      </div>
    </section>

    <section>
      <h3>标题右侧的补充与禁用</h3>
      <div class="column">
        <Accordion :default-value="['north']">
          <AccordionItem value="north" title="北区" extra="8 个站">
            <p>北区一号站到八号站，全部在线。</p>
          </AccordionItem>
          <AccordionItem value="south" title="南岸">
            <template #extra><span class="tag tag--accent">NEW</span></template>
            <p>南岸六号站本周并入线路。</p>
          </AccordionItem>
          <AccordionItem value="east" title="东线" extra="维护中" disabled>
            <p>东线暂停调度。</p>
          </AccordionItem>
        </Accordion>
      </div>
    </section>

    <section>
      <h3>页内查找能找到收起的内容</h3>
      <div class="column">
        <Accordion searchable>
          <AccordionItem value="route" title="批次发出之后还能改派吗">
            <p>
              能。在调度台里选中批次，再选新的目的站；已经过了中转站的批次要先召回。
            </p>
          </AccordionItem>
          <AccordionItem value="archive" title="归档之后去哪里找">
            <p>到站满三十天的批次进档案，按站点和月份分开存放。</p>
          </AccordionItem>
        </Accordion>
      </div>
      <p class="note">
        收起的内容留在页面里（hidden="until-found"）。按 Ctrl+F 搜“三十天”，那一节会自己展开。
      </p>
    </section>

    <section>
      <h3>放进面板</h3>
      <Panel class="card">
        <PanelHeader variant="line">通知</PanelHeader>
        <Accordion
          multiple
          size="sm"
          :level="4"
          class="inside-panel"
        >
          <AccordionItem value="shipment" title="批次">
            <div class="settings">
              <label class="setting">
                <input type="checkbox" checked />
                到站时通知我
              </label>
              <label class="setting">
                <input type="checkbox" />
                延误时通知我
              </label>
            </div>
          </AccordionItem>
          <AccordionItem value="station" title="站点">
            <div class="settings">
              <label class="setting">
                <input type="checkbox" />
                站点离线时通知我
              </label>
            </div>
          </AccordionItem>
        </Accordion>
      </Panel>
    </section>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  gap: 2rem;
}
section {
  display: grid;
  gap: 0.75rem;
}
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.column {
  max-width: 36rem;
}
p {
  margin: 0;
  color: var(--ef-ink-secondary);
}
.tag {
  padding: 0.125rem 0.375rem;
  font-size: var(--ef-text-xs);
  line-height: 1;
  border: 1px solid var(--ef-line-strong);
}
.tag--accent {
  border-color: transparent;
  color: var(--ef-on-action);
  background: var(--ef-action);
}
.note {
  max-width: 36rem;
  font-size: var(--ef-text-sm);
}
.card {
  max-width: 36rem;
}
/* 面板自己有边线：去掉最上面那条，最下面那条和面板的边线叠在一起 */
.inside-panel {
  margin-bottom: -1px;
  border-top: 0;
}
.settings {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.setting {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink);
}
</style>
