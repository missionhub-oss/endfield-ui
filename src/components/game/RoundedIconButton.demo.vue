<script setup lang="ts">
/*
 * RoundedIconButton 演示：24px 圆形图标按钮、禁用、键盘、表单提交/重置、
 * 纹理替换与关闭。纹理是 CSS 等高线占位，不加载官方图片。
 */
import { ref } from "vue";
import RoundedIconButton from "./RoundedIconButton.vue";
import { Check } from "../../icons/Check";
import { ChevronLeft } from "../../icons/ChevronLeft";
import { ChevronRight } from "../../icons/ChevronRight";
import { Close } from "../../icons/Close";
import { Plus } from "../../icons/Plus";

const clicks = ref(0);
const submits = ref(0);
const resets = ref(0);
</script>

<template>
  <div class="demo">
    <section>
      <h3>基本</h3>
      <div class="row">
        <RoundedIconButton aria-label="上一页" @click="clicks += 1">
          <ChevronLeft :size="16" />
        </RoundedIconButton>
        <RoundedIconButton aria-label="下一页" @click="clicks += 1">
          <ChevronRight :size="16" />
        </RoundedIconButton>
        <RoundedIconButton aria-label="新建" @click="clicks += 1">
          <Plus :size="16" />
        </RoundedIconButton>
        <output>已操作 {{ clicks }} 次</output>
      </div>
    </section>

    <section>
      <h3>键盘</h3>
      <p>Tab 聚焦后按 Enter 或空格，和原生按钮一致。</p>
      <div class="row">
        <RoundedIconButton aria-label="键盘操作的上一页" @click="clicks += 1">
          <ChevronLeft :size="16" />
        </RoundedIconButton>
      </div>
    </section>

    <section>
      <h3>原生提交与重置</h3>
      <form
        class="row"
        @submit.prevent="submits += 1"
        @reset="resets += 1"
      >
        <RoundedIconButton type="submit" aria-label="提交表单">
          <Check :size="16" />
        </RoundedIconButton>
        <RoundedIconButton type="reset" aria-label="重置表单">
          <Close :size="16" />
        </RoundedIconButton>
        <output>提交 {{ submits }} 次，重置 {{ resets }} 次</output>
      </form>
    </section>

    <section>
      <h3>纹理</h3>
      <div class="row">
        <RoundedIconButton aria-label="默认纹理">
          <Plus :size="16" />
        </RoundedIconButton>
        <RoundedIconButton aria-label="关闭纹理" data-ef-game-images="off">
          <Plus :size="16" />
        </RoundedIconButton>
        <span class="custom-texture">
          <RoundedIconButton aria-label="自定义纹理">
            <Plus :size="16" />
          </RoundedIconButton>
        </span>
      </div>
      <p>
        第二颗用 <code>data-ef-game-images="off"</code> 关掉纹理；
        第三颗用 <code>--ef-game-button-texture</code> 换成自己的纹理。
      </p>
    </section>

    <section>
      <h3>禁用</h3>
      <div class="row">
        <RoundedIconButton aria-label="不可用的上一页" disabled>
          <ChevronLeft :size="16" />
        </RoundedIconButton>
        <RoundedIconButton aria-label="不可用的新建" disabled>
          <Plus :size="16" />
        </RoundedIconButton>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; color: var(--ef-ink); }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
p { font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
code {
  font-family: var(--ef-font-mono);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink);
}
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; }
output { font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }

/* 变量由祖先继承进按钮，换成斜纹示意授权纹理的入口 */
.custom-texture {
  --ef-game-button-texture: repeating-linear-gradient(
    45deg,
    rgb(60 60 60 / 0.22) 0 1px,
    transparent 1px 4px
  );
}
</style>
