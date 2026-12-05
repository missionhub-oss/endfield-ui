<script setup lang="ts">
/*
 * ItemHoverCardLayer 演示：一个监听层服务整格物品卡。
 * 宿主带 data-item-tooltip-id（ItemCard 的 item-id 会自动生成），
 * resolveItem 用同一个物品换稀有度，展示六档标题。
 */
import { onBeforeUnmount, ref } from "vue";
import AnimatedDialog from "./AnimatedDialog.vue";
import ItemCard from "./ItemCard.vue";
import ItemHoverCardLayer from "./ItemHoverCardLayer.vue";
import RoundedButton from "./RoundedButton.vue";
import type { ItemTooltipItem } from "./ItemTooltipCard.vue";
import { prism } from "./demo-art";

const grid = ref<HTMLElement | null>(null);
const keyboardRoot = ref<HTMLElement | null>(null);
const disabledRoot = ref<HTMLElement | null>(null);
const narrowRoot = ref<HTMLElement | null>(null);
const lateRoot = ref<HTMLElement | null>(null);
const lateRootMounted = ref(false);
const lastOpen = ref("—");
const firstDisabled = ref(false);
let disableTimer: number | undefined;

const base: Omit<ItemTooltipItem, "rarity"> = {
  name: "协议棱柱组",
  iconUrl: prism,
  category: "干员培养素材",
  usage: "用于干员技能等级提升的素材。",
  description:
    "以协议技术特制的晶体棱柱组，使用了高级结晶法，配合其他设备可以提高人体对强化物质的吸收比率。",
  obtainWays: [
    { id: "dungeon", name: "协议空间·技能提升", href: "#skill-training" },
    { id: "shop", name: "采购中心-集成配额交易", href: "#shop" },
    { id: "explore", name: "冒险探索获取" },
  ],
};

/* 获取途径全是纯文本：面板里没有可聚焦项，用来演示 Tab 直接离开 */
const narrowItem: ItemTooltipItem = {
  ...base,
  name: "协议棱柱组·窄屏",
  rarity: 3,
  obtainWays: [{ id: "refine", name: "精炼炉" }],
};

function resolveItem(id: string): ItemTooltipItem {
  if (id === "no-link") return narrowItem;
  if (id === "focus") return { ...base, rarity: 4 };
  return { ...base, rarity: Number(id) || 1 };
}

/* 弹窗层只认弹窗里的宿主，避免和页面上的网格互相抢 */
function resolveDialogItem(id: string): ItemTooltipItem | null {
  return id === "dialog" ? { ...base, rarity: 5 } : null;
}

function onChange(open: boolean) {
  lastOpen.value = open ? "打开" : "关闭";
}

/*
 * 演示“聚焦第一个子按钮 → ↓ 进面板 → 子按钮被禁用”的参考路径。
 * 复选框在宿主外，直接点它会先让焦点离开宿主；这里改成 2s 后自动禁用，
 * 用户可以从容地聚焦、按 ↓，再看到面板关闭且焦点落到第二个按钮。
 */
function startDisableDemo() {
  window.clearTimeout(disableTimer);
  firstDisabled.value = false;
  disableTimer = window.setTimeout(() => {
    firstDisabled.value = true;
  }, 2000);
}

function resetDisableDemo() {
  window.clearTimeout(disableTimer);
  firstDisabled.value = false;
}

onBeforeUnmount(() => window.clearTimeout(disableTimer));
</script>

<template>
  <div class="demo">
    <section>
      <h3>网格监听层</h3>
      <div ref="grid" class="grid">
        <div v-for="level in [1, 2, 3, 4, 5, 6]" :key="level" class="cell">
          <ItemCard
            kind="item"
            :name="`稀有度 ${level}`"
            :image-url="prism"
            :rarity="level"
            :item-id="String(level)"
            href="#item"
          />
          <span class="caption">稀有度 {{ level }}</span>
        </div>

        <ItemHoverCardLayer
          :root="grid"
          :resolve-item="resolveItem"
          :disable-on-mobile="false"
          @open-change="onChange"
        />
      </div>
      <p class="note">最近状态：{{ lastOpen }}；一个层同时服务六个宿主。</p>
    </section>

    <section>
      <h3>键盘与计时</h3>
      <div ref="keyboardRoot" class="grid">
        <button type="button" class="trigger" data-item-tooltip-id="focus">
          聚焦我，按 ↓ 进面板
        </button>
        <ItemHoverCardLayer
          :root="keyboardRoot"
          :resolve-item="resolveItem"
          :disable-on-mobile="false"
          :open-delay="400"
          :close-delay="300"
        />
      </div>
      <p class="note">
        400 / 300ms 便于观察：停留不足 400ms 就移开不会闪卡；从面板穿过间隙回到按钮保持打开。
      </p>
    </section>

    <section>
      <h3>禁用子元素</h3>
      <div ref="disabledRoot" class="grid">
        <div class="host-row" data-item-tooltip-id="disabled">
          <button type="button" class="trigger" :disabled="firstDisabled">
            第一个子按钮
          </button>
          <button type="button" class="trigger">第二个子按钮</button>
        </div>
        <ItemHoverCardLayer
          :root="disabledRoot"
          :resolve-item="resolveItem"
          :disable-on-mobile="false"
          :open-delay="0"
        />
      </div>
      <div class="switch">
        <button type="button" class="trigger" @click="startDisableDemo">
          开始演示
        </button>
        <button type="button" class="trigger" @click="resetDisableDemo">
          重置
        </button>
        <span>
          点“开始演示”后 2 秒自动禁用第一个子按钮：先聚焦它并按 ↓ 进面板，
          到时会关闭面板并把焦点交给第二个
        </span>
      </div>
    </section>

    <section>
      <h3>弹窗内</h3>
      <AnimatedDialog title="物品列表" description="悬浮卡挂到弹窗里，一次 Esc 只关预览">
        <template #trigger>
          <RoundedButton>打开物品列表</RoundedButton>
        </template>
        <div class="grid">
          <button type="button" class="trigger" data-item-tooltip-id="dialog">
            弹窗里的物品
          </button>
        </div>
      </AnimatedDialog>
      <ItemHoverCardLayer
        :resolve-item="resolveDialogItem"
        :disable-on-mobile="false"
      />
    </section>

    <section>
      <h3>窄屏无链接</h3>
      <div ref="narrowRoot" class="grid">
        <button type="button" class="trigger" data-item-tooltip-id="no-link">
          面板里没有可聚焦项
        </button>
        <ItemHoverCardLayer
          :root="narrowRoot"
          :resolve-item="resolveItem"
          :disable-on-mobile="false"
          :width="240"
        />
      </div>
      <p class="note">聚焦宿主后按 Tab：面板先收起，焦点照常走到页面下一个元素。</p>
    </section>

    <section>
      <h3>rootRef 与未挂载的根</h3>
      <div class="grid">
        <button type="button" class="trigger" data-item-tooltip-id="late-out">
          根外宿主（始终不响应）
        </button>
        <button type="button" class="trigger" @click="lateRootMounted = !lateRootMounted">
          {{ lateRootMounted ? "卸载监听根" : "挂载监听根" }}
        </button>
      </div>
      <div v-if="lateRootMounted" ref="lateRoot" class="grid">
        <button type="button" class="trigger" data-item-tooltip-id="late-in">
          根内宿主（挂载后响应）
        </button>
      </div>
      <ItemHoverCardLayer
        :root-ref="lateRoot"
        :resolve-item="resolveItem"
        :disable-on-mobile="false"
      />
      <p class="note">
        根为 null 时一个宿主都不接受；挂载后只认根内的宿主。
      </p>
    </section>

    <section>
      <h3>没有缓存数据</h3>
      <div class="grid">
        <button type="button" class="trigger" data-item-tooltip-id="missing">
          没有缓存数据的宿主
        </button>
        <ItemHoverCardLayer
          :resolve-item="() => null"
          :disable-on-mobile="false"
        />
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
.grid { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 1rem; }
.host-row { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.cell { display: grid; gap: 0.5rem; justify-items: center; }
.caption { color: var(--ef-ink-secondary); font-size: var(--ef-text-xs); }
.note { margin: 0; color: var(--ef-ink-secondary); font-size: var(--ef-text-xs); }
.switch {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-xs);
}
.trigger {
  padding: 0.625rem 1rem;
  border: 1px solid var(--ef-line-strong);
  background: var(--ef-surface-raised);
  color: var(--ef-ink);
  font: inherit;
  font-size: var(--ef-text-sm);
  cursor: pointer;
}
</style>
