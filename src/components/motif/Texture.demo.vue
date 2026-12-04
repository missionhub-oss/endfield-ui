<script setup lang="ts">
/*
 * Texture 演示：三种底纹、垫在内容下面、调间距与颜色。
 * 演示页会自动发现这个文件，不需要登记。
 */
import BracketTitle from "./BracketTitle.vue";
import Texture from "./Texture.vue";
</script>

<template>
  <div class="demo">
    <section>
      <h3>三种</h3>
      <div class="grid">
        <figure v-for="item in ['dots', 'grid', 'contour'] as const" :key="item">
          <div class="frame">
            <Texture :variant="item" />
          </div>
          <figcaption>{{ item }}</figcaption>
        </figure>
      </div>
    </section>

    <section>
      <h3>垫在内容下面</h3>
      <!-- 底纹只在四周露出来，正文垫着一层实色 -->
      <div class="under">
        <Texture />
        <div class="under__content">
          <BracketTitle style="font-size: 2rem">北区仓储站</BracketTitle>
          <p>文字下面垫一层实色，点阵不从字后面穿过去。</p>
        </div>
      </div>
    </section>

    <section>
      <h3>调间距与颜色</h3>
      <div class="grid">
        <div class="frame">
          <Texture style="--dot-gap: 1.5rem; --dot-size: 1.5px" />
        </div>
        <div class="frame">
          <Texture variant="grid" style="--grid-gap: 2.5rem" />
        </div>
        <div class="frame frame--wide">
          <!-- 换到左下角：整层水平翻转，淡出的方向跟着翻 -->
          <Texture
            variant="contour"
            style="transform: scaleX(-1); --contour-size: 20rem"
          />
        </div>
      </div>
    </section>

    <section>
      <h3>空状态的背景</h3>
      <div class="empty">
        <!-- 缩小后收在角上：曲线不从标题和说明后面穿过去 -->
        <Texture variant="contour" style="--contour-size: 11rem" />
        <div class="empty__content">
          <p class="empty__title">这片区域还没有测绘</p>
          <p class="empty__note">派出勘探队之后，这里会出现地形与资源点。</p>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
section { display: grid; gap: 0.75rem; max-width: 36rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.grid { display: grid; gap: 1.5rem; }
figure { margin: 0; }
figcaption { margin-top: 0.25rem; font-size: var(--ef-text-xs); color: var(--ef-ink-secondary); }
.frame {
  position: relative;
  height: 10rem;
  overflow: clip;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
}
.frame--wide { height: 12rem; }
.under {
  position: relative;
  overflow: clip;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
  padding: 1rem;
}
.under__content { position: relative; padding: 1.25rem; background: var(--ef-surface-raised); }
.under__content p { margin: 0.75rem 0 0; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
.empty {
  position: relative;
  overflow: clip;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface);
}
.empty__content { position: relative; padding: 4rem 1.5rem; text-align: center; }
.empty__title { margin: 0; font-size: var(--ef-text-lg); font-weight: 600; }
.empty__note { margin: 0.5rem 0 0; font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
</style>
