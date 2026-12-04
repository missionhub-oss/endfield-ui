<script setup lang="ts">
/*
 * RegistrationStrip 演示：横条与竖条、名称下方的分隔线、标签组末尾。
 * 演示页会自动发现这个文件，不需要登记。
 */
import BracketTitle from "./BracketTitle.vue";
import RegistrationStrip from "./RegistrationStrip.vue";
</script>

<template>
  <div class="demo">
    <section>
      <h3>横条与竖条</h3>
      <div class="row">
        <RegistrationStrip />
        <RegistrationStrip orientation="vertical" />
      </div>
    </section>

    <section>
      <h3>名称下方的分隔线</h3>
      <div class="under-name">
        <BracketTitle class="text-3xl">北区仓储站</BracketTitle>
        <RegistrationStrip rule class="under-name__strip" />
        <p>色条是签名：小、少、固定位置。一个版块最多一处。</p>
      </div>
    </section>

    <section>
      <h3>标签组的末尾</h3>
      <div class="labels-row">
        <div class="labels">
          <p>Endfield-UI</p>
          <p>Section 03 of 05</p>
        </div>
        <RegistrationStrip orientation="vertical" />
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
.row { display: flex; align-items: center; gap: 2.5rem; }
/* 标签组末尾的竖条贴得更近：0.75rem。 */
.labels-row { display: flex; align-items: center; gap: 0.75rem; }
.under-name { max-width: 28rem; }
.under-name__strip { margin-top: 0.75rem; }
.under-name p { margin: 0.75rem 0 0; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
.labels {
  font-family: var(--ef-font-latin);
  font-size: var(--ef-text-xs);
  line-height: 1.25;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.labels p { margin: 0; }
</style>
