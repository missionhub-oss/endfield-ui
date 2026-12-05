<script setup lang="ts">
/*
 * PlayMark 演示：三档尺寸、压在浅色/深色封面上、用普通 class 改尺寸与底色。
 */
import PlayMark from "./PlayMark.vue";
</script>

<template>
  <div class="demo">
    <section>
      <h3>三档尺寸</h3>
      <div class="row row--end">
        <PlayMark size="sm" />
        <PlayMark />
        <PlayMark size="lg" />
      </div>
      <p class="hint">
        24 / 32 / 40px，三角占一半。记号不能点，读屏也读不到；整张卡已经是一个链接时用它——媒体卡的
        <code>video</code> 就是这么做的。
      </p>
    </section>

    <section>
      <h3>压在封面上</h3>
      <div class="covers">
        <div class="cover cover--light">
          <PlayMark size="lg" class="cover__mark" />
        </div>
        <div class="cover cover--dark">
          <PlayMark size="lg" class="cover__mark" />
        </div>
      </div>
      <p class="hint">黄色压在浅色图上时边界不清楚，认它靠的是里面的三角。</p>
    </section>

    <section>
      <h3>用 class 定制</h3>
      <div class="row row--end">
        <PlayMark class="mark--wide" />
        <PlayMark class="mark--danger" />
      </div>
      <p class="hint">
        默认样式在 @layer components 和零特异性的 :where 里，普通 class 就能改宽高、底色和圆角；盒子放大时用
        <code>--ef-play-mark-icon-size</code> 让三角一起变大。
      </p>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
/* 和参考的 Mark 故事一致：外层 gap-4 = 16px */
section { display: grid; gap: 1rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 1.5rem; }
.row--end { align-items: flex-end; }
.covers { display: flex; flex-wrap: wrap; gap: 1.5rem; }
.cover {
  position: relative;
  width: 20rem;
  max-width: 100%;
  aspect-ratio: 16 / 9;
  overflow: clip;
  border-radius: var(--ef-radius-md);
  background: var(--ef-surface-muted);
}
.cover--light {
  background:
    radial-gradient(circle at 68% 35%, var(--ef-neutral-200), transparent 46%),
    linear-gradient(150deg, var(--ef-neutral-500), var(--ef-neutral-800));
}
.cover--dark {
  background:
    radial-gradient(circle at 30% 70%, var(--ef-data), transparent 40%),
    repeating-linear-gradient(90deg, color-mix(in srgb, var(--ef-neutral-0) 6%, transparent) 0 1px, transparent 1px 16px),
    linear-gradient(150deg, var(--ef-neutral-950), var(--ef-neutral-800));
}
.cover__mark { position: absolute; bottom: 0.75rem; left: 0.75rem; }
.mark--wide {
  width: 3.5rem;
  height: 3.5rem;
  /* 盒子放大时三角跟着放大：改的是同一个自定义属性 */
  --ef-play-mark-icon-size: 1.75rem;
  border-radius: var(--ef-radius-sm);
}
.mark--danger { background: var(--ef-danger); color: var(--ef-on-control); }
.hint { max-width: 24rem; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
code { font-family: var(--ef-font-tech); }
</style>
