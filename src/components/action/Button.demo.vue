<script setup lang="ts">
/*
 * Button 演示：覆盖六种变体、三种尺寸、图标、加载、禁用、链接与整组排列。
 * 演示页会自动发现这个文件，不需要登记。
 */
import { defineComponent, h, ref } from "vue";
import Button from "./Button.vue";
import ButtonGroup from "./ButtonGroup.vue";
import IconButton from "./IconButton.vue";
import { ChevronRight } from "../../icons/ChevronRight";
import { Close } from "../../icons/Close";
import { Plus } from "../../icons/Plus";

/* 演示用的“当前路由”，路由链接替身点击后更新它 */
const route = ref("当前页");

/* 路由链接替身：`to` 由它自己换算成地址，模拟 RouterLink 的 href 与点击 */
const DemoRouterLink = defineComponent({
  name: "DemoRouterLink",
  props: { to: { type: String, required: true } },
  inheritAttrs: false,
  setup(props, { attrs, slots }) {
    return () =>
      h(
        "a",
        {
          ...attrs,
          href: `#${props.to}`,
          "data-router-link": "",
          /* 和 RouterLink 一样：先导航，再轮到 Button 的 fallthrough 监听 */
          onClick: (event: MouseEvent) => {
            if (!event.defaultPrevented) {
              event.preventDefault();
              route.value = props.to;
            }
            (attrs.onClick as ((event: MouseEvent) => void) | undefined)?.(event);
          },
        },
        slots.default?.(),
      );
  },
});

const saving = ref(false);

function simulateSave() {
  saving.value = true;
  window.setTimeout(() => (saving.value = false), 1600);
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>变体</h3>
      <div class="row">
        <Button>默认按钮</Button>
        <Button variant="action">前往游戏</Button>
        <Button variant="light">浅色</Button>
        <Button variant="back">返回</Button>
        <Button variant="text">查看详情</Button>
        <Button variant="danger">删除</Button>
      </div>
    </section>

    <section>
      <h3>尺寸</h3>
      <div class="row">
        <Button size="sm">小号 32</Button>
        <Button size="md">中号 40</Button>
        <Button size="lg">大号 56</Button>
      </div>
      <div class="row">
        <Button variant="text" size="sm">查看全部</Button>
        <Button variant="text" size="md">查看全部</Button>
        <Button variant="text" size="lg">查看全部</Button>
      </div>
    </section>

    <section>
      <h3>尺寸矩阵</h3>
      <div class="matrix">
        <Button
          v-for="variant in ['control', 'action', 'light', 'back', 'danger']"
          :key="variant"
          :variant="variant"
          size="sm"
        >{{ variant }} / sm</Button>
        <Button
          v-for="variant in ['control', 'action', 'light', 'back', 'danger']"
          :key="`${variant}-md`"
          :variant="variant"
          size="md"
        >{{ variant }} / md</Button>
        <Button
          v-for="variant in ['control', 'action', 'light', 'back', 'danger']"
          :key="`${variant}-lg`"
          :variant="variant"
          size="lg"
        >{{ variant }} / lg</Button>
      </div>
    </section>

    <section>
      <h3>图标与分隔线</h3>
      <div class="row">
        <Button>
          <template #icon-start><Plus :size="16" /></template>
          新建
        </Button>
        <Button variant="action">
          继续
          <template #icon-end><ChevronRight :size="16" /></template>
        </Button>
        <Button variant="text">
          打开档案
          <template #icon-end><ChevronRight :size="16" /></template>
        </Button>
        <Button variant="text" :show-end-icon="false">不带箭头</Button>
        <Button variant="text">
          <template #icon-start><Plus :size="16" /></template>
          带开始图标
        </Button>
      </div>
    </section>

    <section>
      <h3>状态</h3>
      <div class="row">
        <Button :loading="saving" loading-text="保存中" @click="simulateSave">
          保存
        </Button>
        <Button variant="action" :loading="saving" loading-text="处理中">
          提交
        </Button>
        <Button disabled>不可用</Button>
        <Button variant="text" disabled>不可用的文字按钮</Button>
      </div>
      <div class="states">
        <template v-for="variant in ['control', 'action', 'light', 'back', 'danger', 'text']" :key="variant">
          <Button :variant="variant">提交申请</Button>
          <Button :variant="variant" disabled>提交申请</Button>
          <Button :variant="variant" loading loading-text="处理中">提交申请</Button>
        </template>
      </div>
    </section>

    <section>
      <h3>链接形态</h3>
      <div class="row">
        <Button href="#button">普通链接</Button>
        <Button href="#button" variant="action">主要链接</Button>
        <Button href="#button" disabled>禁用的链接</Button>
      </div>
    </section>

    <section>
      <h3>路由链接</h3>
      <div class="row">
        <Button :as="DemoRouterLink" to="/archive">查看档案</Button>
        <Button :as="DemoRouterLink" to="/settings" variant="action">打开设置</Button>
        <Button :as="DemoRouterLink" to="/archive" disabled>禁用的路由链接</Button>
        <Button :as="DemoRouterLink" to="/settings" :loading="saving" loading-text="提交中">
          加载中的路由链接
        </Button>
        <Button variant="text" @click="saving = !saving">
          {{ saving ? "结束提交" : "模拟提交中" }}
        </Button>
      </div>
      <p class="hint">
        当前路由：{{ route }}。禁用与加载中的路由链接点击后不变。
      </p>
    </section>

    <section>
      <h3>按钮组对齐</h3>
      <ButtonGroup align="between">
        <Button variant="back">上一页</Button>
        <Button>下一页</Button>
      </ButtonGroup>
      <ButtonGroup align="start" gap="sm">
        <Button variant="light">领取 ×1</Button>
        <Button variant="action">领取 ×10</Button>
      </ButtonGroup>
    </section>

    <section>
      <h3>按钮组</h3>
      <ButtonGroup>
        <Button variant="light">取消</Button>
        <Button variant="control">保存草稿</Button>
        <Button variant="action">发布</Button>
      </ButtonGroup>
      <ButtonGroup orientation="vertical" align="start">
        <Button block>上一步</Button>
        <Button block variant="action">下一步</Button>
      </ButtonGroup>
    </section>

    <section>
      <h3>纯图标按钮</h3>
      <div class="row">
        <IconButton aria-label="关闭"><Close /></IconButton>
        <IconButton aria-label="关闭" variant="floating"><Close /></IconButton>
        <IconButton aria-label="关闭" variant="accent"><Close /></IconButton>
        <IconButton aria-label="关闭" variant="inverse"><Close /></IconButton>
        <IconButton aria-label="关闭" variant="plain" pressed><Close /></IconButton>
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
.matrix { display: grid; gap: 0.75rem; justify-items: start; }
.states { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.75rem; justify-items: start; }
.hint { font-size: var(--ef-text-xs); color: var(--ef-ink-secondary); }

</style>
