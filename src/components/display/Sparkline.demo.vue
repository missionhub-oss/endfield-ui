<script setup lang="ts">
/*
 * Sparkline 演示：三种形状（面积/折线/柱形）、四种色调、纵向范围、
 * 入场动画、放在统计块旁边、独自承担含义时给名称。
 */
import { ref } from "vue";
import Button from "../action/Button.vue";
import Sparkline from "./Sparkline.vue";
import Stat from "./Stat.vue";
import type { SparklineTone } from "./Sparkline.vue";

const rising = [42, 58, 51, 77, 69, 88, 80, 96];
const falling = [64, 60, 71, 55, 62, 48, 57, 44];
const tones: SparklineTone[] = ["info", "danger", "accent", "neutral"];

const run = ref(0);
function replay() {
  run.value += 1;
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>Playground</h3>
      <div class="box">
        <Sparkline :data="rising" />
      </div>
    </section>

    <section>
      <h3>三种形状、四种颜色</h3>
      <div class="matrix">
        <span />
        <span class="matrix__head">area</span>
        <span class="matrix__head">line</span>
        <span class="matrix__head">bar</span>
        <template v-for="tone in tones" :key="tone">
          <span class="matrix__tone">{{ tone }}</span>
          <Sparkline :data="rising" :tone="tone" />
          <Sparkline :data="falling" :tone="tone" variant="line" />
          <Sparkline :data="rising" :tone="tone" variant="bar" />
        </template>
      </div>
    </section>

    <section>
      <h3>入场动画</h3>
      <div class="stack">
        <div :key="run" class="pair">
          <Sparkline :data="rising" />
          <Sparkline :data="falling" variant="line" tone="danger" />
          <Sparkline :data="rising" variant="bar" tone="accent" />
        </div>
        <Button class="replay" size="sm" @click="replay">重播</Button>
        <p class="note">
          面积、折线和柱形都从左画出一次；同一屏的几张一起画，不逐张错开。
        </p>
      </div>
    </section>

    <section>
      <h3>纵向范围</h3>
      <div class="stack">
        <div class="range">
          <p class="note">默认：最低的一点下面留四分之一</p>
          <Sparkline :data="rising" />
        </div>
        <div class="range">
          <p class="note">min=0：从零画起，起伏看着小了</p>
          <Sparkline :data="rising" :min="0" />
        </div>
        <div class="range">
          <p class="note">max=200：给以后的增长留出位置</p>
          <Sparkline :data="rising" :min="0" :max="200" />
        </div>
      </div>
    </section>

    <section>
      <h3>放在统计块旁边</h3>
      <div class="beside">
        <Stat label="OUTPUT" value="1,280" unit="件" delta="+6%" />
        <!-- 图只是帮着看趋势；尺寸由外面的盒子给 -->
        <div class="beside__chart">
          <Sparkline :data="rising" class="beside__spark" />
        </div>
      </div>
    </section>

    <section>
      <h3>独自承担含义时给它一个名称</h3>
      <div class="box">
        <Sparkline
          :data="rising"
          variant="line"
          label="近八天的产出：先升后稳，总体上升"
        />
      </div>
    </section>
  </div>
</template>

<style scoped lang="scss">
.demo {
  display: grid;
  gap: 2rem;
}

section {
  display: grid;
  gap: 0.75rem;
}

h3 {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}

.box {
  max-width: 20rem;
}

.matrix {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr);
  align-items: center;
  gap: 0.75rem 1.5rem;
  max-width: 40rem;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}

.matrix__head,
.matrix__tone {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
}

.stack {
  display: grid;
  gap: 1rem;
  max-width: 36rem;
}

.replay {
  justify-self: start;
}

.pair {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.5rem;
}

.range {
  display: grid;
  gap: 0.25rem;
}

.note {
  margin: 0;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}

.beside {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 1rem;
}

.beside__chart {
  width: 8rem;
  height: 3rem;
}

.beside__spark {
  height: 100%;
}
</style>
