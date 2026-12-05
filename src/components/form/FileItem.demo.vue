<script setup lang="ts">
/*
 * FileItem 演示：一行文件的全部状态——只列出、上传中、完成、失败、链接、路由链接、禁用。
 */
import { defineComponent, h, ref } from "vue";
import FileItem from "./FileItem.vue";

/* 演示路由链接：只画一个 <a>，真实项目里换成 vue-router 的 RouterLink */
const RouterLink = defineComponent({
  name: "DemoRouterLink",
  props: { to: { type: String, required: true } },
  setup(props, { slots }) {
    return () => h("a", { href: `#${props.to}` }, slots.default?.());
  },
});

const MB = 1024 * 1024;
const removed = ref<string[]>([]);
const retried = ref(0);

function onRemove(name: string) {
  removed.value = [...removed.value, name];
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>四种状态</h3>
      <ul aria-label="已有的附件" class="list">
        <li><FileItem name="交接单-1008.pdf" :size="1.2 * MB" href="#file" /></li>
        <li>
          <FileItem
            name="交接单-1009.pdf"
            :size="1.4 * MB"
            status="uploading"
            :progress="42"
            removable
            @remove="onRemove('交接单-1009.pdf')"
          />
        </li>
        <li>
          <FileItem
            name="设备日志"
            :size="48 * 1024"
            status="uploading"
            removable
            @remove="onRemove('设备日志')"
          />
        </li>
        <li>
          <FileItem
            name="北段管廊-现场.png"
            :size="320 * 1024"
            status="done"
            removable
            @remove="onRemove('北段管廊-现场.png')"
          />
        </li>
        <li>
          <FileItem
            name="第七勘探区的首批测绘数据-全景拼接-未压缩.tiff"
            :size="86 * MB"
            status="error"
            error="网络断了，没传完。"
            removable
            retryable
            @retry="retried += 1"
            @remove="onRemove('全景拼接')"
          />
        </li>
      </ul>
      <p class="readout">// 移除：{{ removed.join("、") || "无" }}；重试：{{ retried }} 次</p>
    </section>

    <section>
      <h3>换成路由链接</h3>
      <ul aria-label="已有的附件" class="list">
        <li>
          <FileItem
            :as="RouterLink"
            to="/files/1008"
            name="交接单-1008.pdf"
            :size="1.2 * MB"
          />
        </li>
        <li>
          <FileItem
            :as="RouterLink"
            to="/files/1009"
            name="交接单-1009.pdf"
            :size="1.4 * MB"
            status="done"
            removable
            @remove="onRemove('交接单-1009.pdf')"
          />
        </li>
      </ul>
      <p class="readout">// to 交给路由链接；id、role、aria-*、事件留在行根</p>
    </section>

    <section>
      <h3>没有扩展名、禁用、自定义移除说明</h3>
      <ul aria-label="已有的附件" class="list">
        <li><FileItem name="README" :size="2048" /></li>
        <li>
          <FileItem name="旧版平面图.png" :size="2.1 * MB" disabled removable @remove="() => {}" />
        </li>
        <li>
          <FileItem
            name="现场录音.wav"
            :size="8.4 * MB"
            remove-label="不保留这段录音"
            removable
            @remove="onRemove('现场录音.wav')"
          />
        </li>
      </ul>
    </section>

    <section>
      <h3>窄容器里文件名截断</h3>
      <div class="narrow">
        <FileItem
          name="第七勘探区北段管廊第二采样点的全景拼接原始数据未压缩版本.tiff"
          :size="128 * MB"
          status="done"
          removable
          @remove="() => {}"
        />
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
.list {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  max-width: 40rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.narrow { width: 16rem; }
.readout {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}
</style>
