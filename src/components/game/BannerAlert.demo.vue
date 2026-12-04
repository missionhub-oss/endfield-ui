<script setup lang="ts">
/*
 * BannerAlert 演示：基本确认、只确认、无图标、异步、否决、长正文。
 * 顶部横幅是 CSS 斜纹占位，不使用官方图片。
 */
import { ref } from "vue";
import BannerAlert from "./BannerAlert.vue";
import RoundedButton from "./RoundedButton.vue";

const controlled = ref(false);
const asyncStatus = ref("未提交");

async function asyncConfirm() {
  asyncStatus.value = "处理中";
  await new Promise((resolve) => window.setTimeout(resolve, 900));
  asyncStatus.value = "已完成";
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>基本</h3>
      <div class="row">
        <BannerAlert title="移除物品" confirm-text="确认">
          <template #trigger><RoundedButton>打开确认卡片</RoundedButton></template>
          确定移除这件物品吗？
        </BannerAlert>

        <BannerAlert title="资料已更新" hide-cancel confirm-text="知道了">
          <template #trigger>
            <RoundedButton variant="default">只显示确认</RoundedButton>
          </template>
          这次改动已经生效。
        </BannerAlert>

        <BannerAlert title="无图标" :show-icon="false">
          <template #trigger>
            <RoundedButton variant="default">隐藏按钮图标</RoundedButton>
          </template>
          按钮里没有圆形图标片。
        </BannerAlert>
      </div>
    </section>

    <section>
      <h3>受控与加载</h3>
      <div class="row">
        <BannerAlert v-model:open="controlled" title="受控卡片" confirm-text="关闭">
          用 v-model:open 从外部打开。
        </BannerAlert>
        <RoundedButton variant="default" @click="controlled = true">
          外部打开
        </RoundedButton>
        <output>controlled = {{ controlled }}</output>
      </div>
      <div class="row">
        <BannerAlert title="正在处理" loading hide-cancel confirm-text="请稍候">
          <template #trigger><RoundedButton variant="default">加载状态</RoundedButton></template>
          本示例固定加载中，按钮禁用且遮罩关不掉。
        </BannerAlert>
      </div>
    </section>

    <section>
      <h3>异步确认</h3>
      <div class="row">
        <BannerAlert
          title="提交资料"
          confirm-text="提交"
          :on-confirm="asyncConfirm"
        >
          <template #trigger><RoundedButton>提交资料</RoundedButton></template>
          确认提交这份资料吗？
        </BannerAlert>
        <output>{{ asyncStatus }}</output>
      </div>
    </section>

    <section>
      <h3>确认否决 · 保持打开</h3>
      <BannerAlert title="保留修改" :on-confirm="() => false">
        <template #trigger><RoundedButton variant="default">确认被否决</RoundedButton></template>
        点确认不会关闭；取消或 Esc 仍可关闭。
      </BannerAlert>
    </section>

    <section>
      <h3>长正文 · 固定高度</h3>
      <BannerAlert title="资料目录" height="360px" cancel-text="关闭" confirm-text="确认">
        <template #trigger><RoundedButton variant="default">查看长正文</RoundedButton></template>
        <p v-for="index in 20" :key="index" class="catalog-row">
          资料条目 {{ index }}
        </p>
      </BannerAlert>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; color: var(--ef-ink); }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
.catalog-row { padding: 0.4rem 0; border-bottom: 1px solid #e6e6e6; }
output { font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
</style>
