<script setup lang="ts">
/*
 * Stepper 演示：三档尺寸、上下限、小数步长、Field、禁用/只读、撑满宽度。
 */
import { ref } from "vue";
import Field from "./Field.vue";
import Stepper from "./Stepper.vue";

const sizes = ["sm", "md", "lg"] as const;
const qty = ref(72);
const stock = 64;
const dose = ref(0.3);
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
          <Stepper :default-value="12" readonly />
        </Field>
      </div>
    </section>

    <section>
      <h3>撑满宽度</h3>
      <div class="stretch">
        <Stepper :default-value="128" aria-label="数量" class="stretch-control" />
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
.stretch { width: 16rem; }
.stretch-control { width: 100%; }
</style>
