<script setup lang="ts">
/*
 * Loader 演示：确定 / 不确定进度、窄容器、充填后揭示。
 * 为了和别的演示并排看，这里都关掉 fullscreen，放进一个定高的框里。
 *
 * Loader 是“内容还没到”时盖住页面的一层；品牌启动画面是另一组组件 SplashScreen，不在这里。
 */
import { onBeforeUnmount, onMounted, ref } from "vue";
import Button from "../action/Button.vue";
import Loader from "./Loader.vue";

const run = ref(0);
const value = ref(0);
const done = ref(false);
let timer: number | undefined;

function restart() {
  window.clearInterval(timer);
  run.value += 1;
  value.value = 0;
  done.value = false;
  timer = window.setInterval(() => {
    value.value = Math.min(100, value.value + 7);
    if (value.value >= 100) {
      done.value = true;
      window.clearInterval(timer);
    }
  }, 160);
}

onMounted(restart);
onBeforeUnmount(() => window.clearInterval(timer));
</script>

<template>
  <div class="demo">
    <section>
      <h3>确定进度</h3>
      <div class="frame">
        <div class="frame__content">页面内容</div>
        <Loader :value="64" tagline="正在同步档案" :fullscreen="false" />
      </div>
    </section>

    <section>
      <h3>不确定进度：没有数字，不伪造百分比</h3>
      <div class="frame">
        <div class="frame__content">页面内容</div>
        <Loader tagline="正在连接终端" :fullscreen="false" />
      </div>
    </section>

    <section>
      <h3>窄容器</h3>
      <div class="frame frame--narrow">
        <Loader :value="64" tagline="正在同步档案" :fullscreen="false" />
      </div>
    </section>

    <section>
      <h3>充填 → 揭示：到 100 就立刻退出</h3>
      <div class="frame">
        <div class="frame__content">页面内容</div>
        <Loader
          :key="run"
          :value="value"
          :open="!done"
          tagline="正在同步档案"
          :fullscreen="false"
        />
      </div>
      <div><Button variant="light" size="sm" @click="restart">重播</Button></div>
    </section>

    <section>
      <h3>整页模式</h3>
      <p class="readout">
        // 默认 fullscreen：铺满视口、锁住页面滚动、把焦点收进来；这里不演示，免得盖住整页。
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
.frame {
  position: relative;
  height: 18rem;
  max-width: 36rem;
  overflow: hidden;
  border: 1px solid var(--ef-line);
}
.frame--narrow { width: 14rem; height: 16rem; }
.frame__content {
  display: flex;
  height: 100%;
  align-items: center;
  justify-content: center;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}
.readout {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}
</style>
