<script setup lang="ts">
/*
 * ItemIcon 演示：单层、瓶内内容、两种变换、缺图回退与 CSS 变量校准。
 * 所有图都是内联原创占位，不加载官方素材。
 */
import ItemIcon from "./ItemIcon.vue";
import { bottle, bottleContent, crystalShell, prism } from "./demo-art";
</script>

<template>
  <div class="demo">
    <section>
      <h3>基础与瓶内内容</h3>
      <div class="row">
        <figure>
          <ItemIcon :layers="{ iconUrl: prism }" alt="协议棱柱组" loading="eager" class="icon" />
          <figcaption>单层主体</figcaption>
        </figure>
        <figure>
          <ItemIcon
            :layers="{ iconUrl: bottle, iconContentUrl: bottleContent }"
            alt="赤铜瓶"
            loading="eager"
            class="icon"
          />
          <figcaption>瓶内内容 80/180</figcaption>
        </figure>
        <figure>
          <ItemIcon
            :layers="{ iconUrl: prism, iconBgUrl: crystalShell }"
            alt="带底板"
            loading="eager"
            class="icon"
          />
          <figcaption>底板 + 主体</figcaption>
        </figure>
      </div>
    </section>

    <section>
      <h3>变换</h3>
      <div class="row">
        <figure>
          <ItemIcon
            :layers="{ iconUrl: prism, iconTrans: 'formula' }"
            alt="配方变换"
            loading="eager"
            class="icon"
          />
          <figcaption>formula / 右侧支点</figcaption>
        </figure>
        <figure>
          <ItemIcon
            :layers="{ iconUrl: prism, iconTrans: 'bigGem' }"
            alt="bigGem 变换"
            loading="eager"
            class="icon"
          />
          <figcaption>bigGem / 没有 overlay</figcaption>
        </figure>
        <figure class="calibrated">
          <ItemIcon
            :layers="{ iconUrl: prism, iconTrans: 'formula' }"
            alt="校准后的配方"
            loading="eager"
            class="icon"
          />
          <figcaption>CSS 变量校准 scale=.5</figcaption>
        </figure>
      </div>
    </section>

    <section>
      <h3>缺图与回退</h3>
      <div class="row">
        <figure>
          <ItemIcon :layers="{ iconUrl: '' }" alt="空物品" class="icon">
            <template #fallback>
              <span class="fallback">暂无图片</span>
            </template>
          </ItemIcon>
          <figcaption>空地址</figcaption>
        </figure>
        <figure>
          <ItemIcon :layers="{ iconUrl: '/missing.png' }" alt="坏地址" class="icon">
            <template #fallback>
              <span class="fallback">加载失败</span>
            </template>
          </ItemIcon>
          <figcaption>onerror 回退</figcaption>
        </figure>
      </div>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  color: var(--ef-ink-secondary);
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
.row { display: flex; flex-wrap: wrap; gap: 1rem; }
figure { display: grid; gap: 0.5rem; margin: 0; text-align: center; }
figcaption { color: var(--ef-ink-secondary); font-size: var(--ef-text-xs); }
.icon { width: 8rem; height: 8rem; background: var(--ef-surface-sunken); }
.calibrated { --ef-game-iicon-formula-scale: 0.5; }
.fallback {
  display: grid;
  height: 100%;
  place-items: center;
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-xs);
}
</style>
