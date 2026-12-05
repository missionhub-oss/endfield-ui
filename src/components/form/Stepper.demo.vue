<script setup lang="ts">
/*
 * Stepper 演示：三档尺寸、上下限、小数步长、Field、禁用/只读、受控、动态步长、撑满宽度。
 */
import { ref } from "vue";
import Field from "./Field.vue";
import Stepper from "./Stepper.vue";

const sizes = ["sm", "md", "lg"] as const;
const qty = ref(72);
const stock = 64;
const dose = ref(0.3);
/* 受控值 + 运行中切换步长：检验小数精度和 inputmode 会跟着重算 */
const live = ref(1);
const liveStep = ref(1);
function toggleStep() {
  liveStep.value = liveStep.value === 1 ? 0.1 : 1;
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>三档尺寸</h3>
      <div class="column">
        <Stepper v-for="size in sizes" :key="size" :size="size" :default-value="3" :aria-label="`数量（${size}）`" />
      </div>
    </section>

    <section>
      <h3>上下限</h3>
      <div class="column">
        <Stepper :default-value="1" :min="1" :max="8" aria-label="已在下限" />
        <Stepper :default-value="4" :min="1" :max="8" aria-label="中间" />
        <Stepper :default-value="8" :min="1" :max="8" aria-label="已在上限" />
        <Stepper :default-value="3" :min="3" :max="9" :step="3" aria-label="每档三人" />
      </div>
    </section>

    <section>
      <h3>小数步长</h3>
      <Field label="浓度" help="每一步 0.1，范围 0 – 2。">
        <Stepper v-model="dose" :step="0.1" :min="0" :max="2" />
      </Field>
    </section>

    <section>
      <h3>放进字段</h3>
      <div class="column">
        <Field
          label="领取数量"
          required
          :help="`库存 ${stock} 件。可以直接输入，也可以按住两端的按钮。`"
          :error="qty > stock ? `数量不能超过库存 ${stock} 件。` : undefined"
        >
          <Stepper v-model="qty" :min="1" :max="999" />
        </Field>
        <Field label="禁用" disabled>
          <Stepper :default-value="12" />
        </Field>
        <Field label="只读">
          <Stepper :default-value="12" read-only />
        </Field>
        <Field label="只读（原生小写）">
          <Stepper :default-value="12" readonly />
        </Field>
      </div>
    </section>

    <section>
      <h3>受控与动态步长</h3>
      <div class="row">
        <Stepper v-model="live" :step="liveStep" :min="0" :max="4" aria-label="受控浓度" />
        <button type="button" class="demo-action" @click="toggleStep">
          step = {{ liveStep }}
        </button>
      </div>
      <p class="hint">受控值 {{ live }}；切换步长后再按 +，小数精度跟着变。</p>
    </section>

    <section>
      <h3>撑满宽度</h3>
      <div class="stretch">
        <!-- 模拟参考故事的 class="flex w-full"；组件默认布局在 :where() 里，普通类就能盖住 -->
        <Stepper :default-value="128" aria-label="数量" class="flex w-full" />
      </div>
      <div class="stretch">
        <!-- 同样一个 .h-12 / .text-lg 就能改尺寸，不用和组件规则比特异性 -->
        <Stepper :default-value="6" aria-label="放大数量" class="h-12 text-lg" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; max-width: 40rem; }
section { display: grid; gap: 0.75rem; justify-items: start; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.column { display: flex; flex-direction: column; align-items: flex-start; gap: 1rem; }
.row { display: flex; align-items: center; gap: 0.75rem; }
.hint { color: var(--ef-ink-secondary); font-size: var(--ef-text-sm); }
/* 模拟使用方自己的布局工具类：组件默认规则在 :where() 里，任何类都盖得住 */
.stretch { width: 16rem; }
.flex { display: flex; }
.w-full { width: 100%; }
.h-12 { height: 3rem; }
.text-lg { font-size: var(--ef-text-lg); }
.demo-action {
  border: 1px solid var(--ef-line-strong);
  background: transparent;
  padding: 0.375rem 0.75rem;
  color: var(--ef-ink);
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  cursor: pointer;
}
.demo-action:hover { background: var(--ef-surface-sunken); }
</style>
