<script setup lang="ts">
/*
 * FlyoutBar 演示：贴边展开、向左展开、带文字的项、三种高度与点击反馈，
 * 以及默认打开供截图核对的展开态。
 */
import { ref } from "vue";
import FlyoutBar from "./FlyoutBar.vue";
import FlyoutBarItem from "./FlyoutBarItem.vue";
import IconButton from "../action/IconButton.vue";
import Button from "../action/Button.vue";

const last = ref("还没有分享过");
const showOpenDemo = ref(false);

function note(message: string) {
  last.value = message;
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>默认：向右展开</h3>
      <div class="row">
        <FlyoutBar aria-label="分享">
          <template #trigger>
            <IconButton variant="inverse" aria-label="分享">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="18" cy="5" r="2.5" fill="none" stroke="currentColor" stroke-width="2" />
                <circle cx="6" cy="12" r="2.5" fill="none" stroke="currentColor" stroke-width="2" />
                <circle cx="18" cy="19" r="2.5" fill="none" stroke="currentColor" stroke-width="2" />
                <path d="M8 11l8-5M8 13l8 5" fill="none" stroke="currentColor" stroke-width="2" />
              </svg>
            </IconButton>
          </template>
          <FlyoutBarItem aria-label="复制链接" @select="note('已复制链接')">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1" fill="none" stroke="currentColor" stroke-width="2" />
            </svg>
          </FlyoutBarItem>
          <FlyoutBarItem aria-label="显示二维码" @select="note('已显示二维码')">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z" fill="none" stroke="currentColor" stroke-width="2" />
            </svg>
          </FlyoutBarItem>
          <FlyoutBarItem aria-label="发邮件" href="mailto:?subject=endfield-ui">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 6h18v12H3zM3 7l9 6 9-6" fill="none" stroke="currentColor" stroke-width="2" />
            </svg>
          </FlyoutBarItem>
          <FlyoutBarItem aria-label="打印" disabled>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7z" fill="none" stroke="currentColor" stroke-width="2" />
            </svg>
          </FlyoutBarItem>
        </FlyoutBar>
      </div>
      <p class="hint">
        “打印”是禁用项：左右方向键仍会停在它上面，点击、回车和空格都不执行。
      </p>
    </section>

    <section>
      <h3>靠右边缘时向左展开</h3>
      <div class="row row--end">
        <FlyoutBar aria-label="分享" side="left">
          <template #trigger>
            <IconButton variant="inverse" aria-label="分享">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3v18M3 12h18" fill="none" stroke="currentColor" stroke-width="2" />
              </svg>
            </IconButton>
          </template>
          <FlyoutBarItem aria-label="复制链接" @select="note('已复制链接')">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1" fill="none" stroke="currentColor" stroke-width="2" />
            </svg>
          </FlyoutBarItem>
          <FlyoutBarItem aria-label="打印" disabled>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7z" fill="none" stroke="currentColor" stroke-width="2" />
            </svg>
          </FlyoutBarItem>
        </FlyoutBar>
      </div>
    </section>

    <section>
      <h3>带文字的项</h3>
      <div class="row">
        <FlyoutBar aria-label="分享">
          <template #trigger>
            <IconButton variant="inverse" aria-label="分享">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="18" cy="5" r="2.5" fill="none" stroke="currentColor" stroke-width="2" />
                <circle cx="6" cy="12" r="2.5" fill="none" stroke="currentColor" stroke-width="2" />
                <circle cx="18" cy="19" r="2.5" fill="none" stroke="currentColor" stroke-width="2" />
                <path d="M8 11l8-5M8 13l8 5" fill="none" stroke="currentColor" stroke-width="2" />
              </svg>
            </IconButton>
          </template>
          <FlyoutBarItem @select="note('已复制链接')">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1" fill="none" stroke="currentColor" stroke-width="2" />
            </svg>
            复制链接
          </FlyoutBarItem>
          <FlyoutBarItem @select="note('已发送打印任务')">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7z" fill="none" stroke="currentColor" stroke-width="2" />
            </svg>
            打印
          </FlyoutBarItem>
        </FlyoutBar>
      </div>
    </section>

    <section>
      <h3>高度跟着触发按钮</h3>
      <div class="stack">
        <FlyoutBar v-for="size in ['sm', 'md', 'lg'] as const" :key="size" aria-label="分享">
          <template #trigger>
            <IconButton variant="inverse" :size="size" aria-label="分享">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3v18M3 12h18" fill="none" stroke="currentColor" stroke-width="2" />
              </svg>
            </IconButton>
          </template>
          <FlyoutBarItem aria-label="复制链接" @select="note('已复制链接')">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1" fill="none" stroke="currentColor" stroke-width="2" />
            </svg>
          </FlyoutBarItem>
        </FlyoutBar>
      </div>
    </section>

    <section>
      <h3>打开的样子（截图用）</h3>
      <div class="row">
        <Button variant="light" size="sm" @click="showOpenDemo = !showOpenDemo">
          {{ showOpenDemo ? "移除示例" : "显示默认打开的示例" }}
        </Button>
        <FlyoutBar
          v-if="showOpenDemo"
          aria-label="分享（打开的样子）"
          default-open
        >
          <template #trigger>
            <IconButton variant="inverse" aria-label="分享">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="18" cy="5" r="2.5" fill="none" stroke="currentColor" stroke-width="2" />
                <circle cx="6" cy="12" r="2.5" fill="none" stroke="currentColor" stroke-width="2" />
                <circle cx="18" cy="19" r="2.5" fill="none" stroke="currentColor" stroke-width="2" />
                <path d="M8 11l8-5M8 13l8 5" fill="none" stroke="currentColor" stroke-width="2" />
              </svg>
            </IconButton>
          </template>
          <FlyoutBarItem aria-label="复制链接" @select="note('已复制链接')">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1" fill="none" stroke="currentColor" stroke-width="2" />
            </svg>
          </FlyoutBarItem>
          <FlyoutBarItem aria-label="打印" disabled>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7z" fill="none" stroke="currentColor" stroke-width="2" />
            </svg>
          </FlyoutBarItem>
        </FlyoutBar>
      </div>
      <p class="hint">
        默认展开，供截图核对；开着的时候页面其余部分不可交互，按 Esc 或点外面收起。
      </p>
    </section>

    <p class="status" role="status">{{ last }}</p>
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
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
.row--end { justify-content: flex-end; }
.stack { display: flex; flex-direction: column; align-items: flex-start; gap: 1.5rem; }
.hint { margin: 0; color: var(--ef-ink-secondary); font-size: var(--ef-text-xs); }
.status { margin: 0; color: var(--ef-ink-secondary); font-size: var(--ef-text-sm); }
</style>
