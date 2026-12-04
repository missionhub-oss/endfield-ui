<script setup lang="ts">
/*
 * 页签对应的面板。
 *
 * 用法：
 *   <TabPanel value="news" class="p-4">新闻内容</TabPanel>
 *
 * 未选中的面板只保留一个隐藏的空容器，让页签的 aria-controls 始终有目标；
 * 面板内容随选中状态挂载/卸载，隐藏时不保留媒体、计时器和表单状态。
 * 一开始选中的那一块静止；切换过来的那一块只淡入、不位移（页签本身已经有“让位”动作）。
 */
import { computed } from "vue";
import { TabsContent } from "reka-ui";
import { useTabsContext } from "./Tabs.vue";

const props = defineProps<{
  /** 和 Tab 的 value 配对。 */
  value: string;
}>();

const { value: current, switched, idFor } = useTabsContext("TabPanel");
const selected = computed(() => current.value === props.value);
const panelId = computed(() => idFor("panel", props.value));
const tabId = computed(() => idFor("tab", props.value));

const classes = computed(() => [
  "ef-tab-panel",
  { "ef-tab-panel--fade": selected.value && switched.value },
]);
</script>

<template>
  <!-- as-child：Reka 管 hidden / role / data-state；id 与 aria-labelledby 用同一套安全 id -->
  <TabsContent as-child :value="value">
    <div
      :id="panelId"
      :aria-labelledby="tabId"
      :class="classes"
    >
      <slot v-if="selected" />
    </div>
  </TabsContent>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-tab-panel {
  @include focus-ring;
}

/* 只淡入、不位移：面板出现时不要和页签抢动作 */
.ef-tab-panel--fade {
  animation: ef-fade-in var(--ef-duration-fast) var(--ef-ease-exit) both;
}
</style>
