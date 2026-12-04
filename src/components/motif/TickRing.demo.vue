<script setup lang="ts">
/*
 * TickRing 演示：默认规格与可调尺寸/刻度、围住一个主体、缓慢旋转、跟着容器走。
 * 演示页会自动发现这个文件，不需要登记。
 */
import { defineComponent, h, ref } from "vue";
import TickRing from "./TickRing.vue";

/* 演示用的等距方块：白面黑线，深色主题下也保持参考里的固定配色。 */
const IsoCube = defineComponent({
  props: { size: { type: Number, default: 72 } },
  setup(props) {
    const paths = [
      "M36 34 60 46 36 58 12 46z",
      "M12 46v8l24 12V58zM60 46v8L36 66V58z",
      "M36 12 54 21 36 30 18 21z",
      "M18 21v18l18 9V30zM54 21v18l-18 9V30z",
    ];
    return () =>
      h(
        "svg",
        {
          width: props.size,
          height: props.size,
          viewBox: "0 0 72 72",
          fill: "#ffffff",
          stroke: "#191919",
          "stroke-width": 1.5,
          "stroke-linejoin": "miter",
          "aria-hidden": "true",
        },
        paths.map((d) => h("path", { d })),
      );
  },
});

/* 对应参考 Playground 的初始值与控件范围。 */
const ringSize = ref(240);
const tickCount = ref(40);
</script>

<template>
  <div class="demo">
    <section>
      <h3>尺寸与刻度</h3>
      <TickRing :size="ringSize" :ticks="tickCount">
        <IsoCube :size="96" />
      </TickRing>
      <label class="control">
        <span>直径 {{ ringSize }}</span>
        <input v-model.number="ringSize" type="range" min="96" max="360" step="8" />
      </label>
      <label class="control">
        <span>刻度 {{ tickCount }}</span>
        <input v-model.number="tickCount" type="range" min="12" max="72" step="4" />
      </label>
    </section>

    <section>
      <h3>围住一个主体</h3>
      <div class="row">
        <TickRing :size="200">
          <IsoCube :size="80" />
        </TickRing>
        <TickRing :size="128" :ticks="24">
          <span class="number">03</span>
        </TickRing>
      </div>
    </section>

    <section>
      <h3>缓慢旋转</h3>
      <TickRing :size="200" spin>
        <IsoCube :size="80" />
      </TickRing>
      <p class="note">60 秒一圈。系统开启“减少动态效果”时圆环静止。</p>
    </section>

    <section>
      <h3>跟着容器走</h3>
      <div class="fluid">
        <TickRing size="100%" />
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
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 2.5rem; }
.control { display: grid; gap: 0.25rem; width: min(20rem, 100%); font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
.control input { width: 100%; }
.number { font-family: var(--ef-font-tech); font-size: var(--ef-text-2xl); font-weight: 700; line-height: 1.1; }
.note { max-width: 65ch; margin: 0; font-size: var(--ef-text-sm); line-height: 1.4; color: var(--ef-ink-secondary); }
.fluid { width: 50%; max-width: 20rem; }
</style>
