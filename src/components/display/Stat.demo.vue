<script setup lang="ts">
/*
 * Stat 演示：默认、增量（升/降/无）、并排时让一个更大、放进滚动数字、
 * 只用微标插槽、空字符串占位、窄容器里不溢出。数据虚构。
 */
import RollingNumber from "./RollingNumber.vue";
import Stat from "./Stat.vue";
</script>

<template>
  <div class="demo">
    <section>
      <h3>默认</h3>
      <div class="row">
        <Stat label="TOTAL" value="1,280" unit="件" delta="+6%" />
      </div>
    </section>

    <section>
      <h3>增量</h3>
      <div class="row">
        <Stat label="OUTPUT" value="1,280" unit="件" delta="+6%" />
        <Stat label="RESERVE" value="342" unit="箱" delta="−2%" trend="down" />
        <Stat label="DEPTH" value="42.5" unit="m" />
      </div>
    </section>

    <section>
      <h3>并排时让一个更大</h3>
      <div class="row row--baseline">
        <Stat size="lg" label="采样点" value="128" unit="处" delta="+12" />
        <Stat label="已完成" value="96" unit="处" />
        <Stat label="待复核" value="7" unit="处" delta="−3" trend="down" />
      </div>
    </section>

    <section>
      <h3>数字滚上来</h3>
      <div class="row row--baseline">
        <Stat
          size="lg"
          label="采样点"
          unit="处"
          delta="+12"
        >
          <template #value><RollingNumber :value="128" /></template>
        </Stat>
        <Stat label="已完成" unit="处">
          <template #value><RollingNumber :value="96" /></template>
        </Stat>
        <Stat label="深度" unit="m">
          <template #value><RollingNumber :value="42.5" /></template>
        </Stat>
      </div>
    </section>

    <section>
      <h3>只用插槽 / 空字符串占位</h3>
      <div class="row">
        <Stat value="0">
          <template #label>SLOT LABEL</template>
        </Stat>
        <Stat label="STANDBY" value="—" unit="" delta="" />
      </div>
    </section>

    <section>
      <h3>窄容器里不溢出</h3>
      <div class="narrow">
        <Stat label="TOTAL OUTPUT" value="1,280,640" unit="件" delta="+6%" />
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

.row {
  display: flex;
  flex-wrap: wrap;
  gap: 2rem 3rem;
}

.row--baseline {
  align-items: flex-end;
}

.narrow {
  width: 10rem;
  padding: 0.75rem;
  border: 1px dashed var(--ef-line-strong);
}
</style>
