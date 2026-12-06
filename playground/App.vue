<script setup lang="ts">
/*
 * 组件演示站的外壳。
 *
 * 左栏按类别列出所有 .demo.vue（虚拟模块自动扫描），右栏把演示渲染两遍：
 * 亮色与暗色并排，方便一眼对照。顶部可以切主题、换强调色、搜索组件。
 * 这一页本身刻意只用普通 HTML + CSS，避免“用还没做好的组件验证组件”。
 */
import { computed, ref, shallowRef, watch } from "vue";
import demos from "virtual:component-demos";
import { useTheme } from "../src/composables/useTheme";

const categoryNames: Record<string, string> = {
  action: "操作",
  form: "表单",
  feedback: "反馈",
  overlay: "浮层",
  display: "展示",
  navigation: "导航",
  motif: "母题",
  game: "Game 实机风格",
};
const categoryOrder = Object.keys(categoryNames);

const grouped = computed(() => {
  const map = new Map<string, typeof demos>();
  for (const demo of demos) {
    const list = map.get(demo.category) ?? [];
    list.push(demo);
    map.set(demo.category, list);
  }
  return categoryOrder
    .filter((category) => map.has(category))
    .map((category) => ({
      category,
      title: categoryNames[category] ?? category,
      items: map.get(category)!,
    }));
});

const query = ref("");
const active = ref(demos[0]?.name ?? "");
const current = computed(() => demos.find((demo) => demo.name === active.value));
const loaded = shallowRef<{ default: unknown } | null>(null);
/* 默认上下排：宽组件（表格、色带、侧签）在窄栏里会溢出，先给足宽度 */
const sideBySide = ref(false);

const filtered = computed(() => {
  const keyword = query.value.trim().toLowerCase();
  if (!keyword) return grouped.value;
  return grouped.value
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        item.name.toLowerCase().includes(keyword),
      ),
    }))
    .filter((group) => group.items.length > 0);
});

watch(
  current,
  async (demo) => {
    loaded.value = demo ? await demo.load() : null;
  },
  { immediate: true },
);

const { theme, setTheme } = useTheme();
const accent = ref("#fffa00");
watch(accent, (value) => {
  document.documentElement.style.setProperty("--ef-action", value);
});

function pick(name: string) {
  active.value = name;
}
</script>

<template>
  <div class="shell">
    <a class="skip-link" href="#main-content">跳到组件内容</a>

    <header class="topbar">
      <div class="brand">
        <span class="brand__mark" aria-hidden="true" />
        <span class="brand__name">ENDFIELD UI</span>
        <span class="brand__sub">VUE 3 · TS · SCSS</span>
      </div>

      <div class="tools">
        <label class="search">
          <span class="search__hint">检索</span>
          <input v-model="query" placeholder="组件名…" />
        </label>

        <label class="accent" title="替换信号黄">
          <span>强调色</span>
          <input v-model="accent" type="color" />
        </label>

        <a class="web-link" href="./playground/all.html">
          全部组件
        </a>
        <a class="web-link" href="./playground/web.html" target="_blank">
          原生 Web Components ↗
        </a>

        <button class="switch" type="button" @click="sideBySide = !sideBySide">
          {{ sideBySide ? "并排对照" : "上下对照" }}
        </button>

        <div class="theme" role="group" aria-label="主题">
          <button
            v-for="value in ['light', 'dark']"
            :key="value"
            type="button"
            :class="{ 'is-on': theme === value }"
            @click="setTheme(value)"
          >
            {{ value === "light" ? "亮" : "暗" }}
          </button>
        </div>
      </div>
    </header>

    <div class="body">
      <aside class="rail">
        <p class="rail__note">
          {{ demos.length }} 个演示 · 自动扫描
        </p>
        <nav>
          <section v-for="group in filtered" :key="group.category">
            <h2>{{ group.title }}</h2>
            <button
              v-for="item in group.items"
              :key="item.name"
              type="button"
              :class="{ 'is-active': item.name === active }"
              @click="pick(item.name)"
            >
              {{ item.name }}
            </button>
          </section>
          <p v-if="filtered.length === 0" class="rail__empty">没有匹配的组件。</p>
        </nav>
      </aside>

      <main id="main-content" class="stage" tabindex="-1">
        <div class="stage__head">
          <div>
            <p class="stage__eyebrow">{{ current?.category ?? "—" }}</p>
            <h1>{{ active }}</h1>
          </div>
          <code>src/components/{{ current?.category }}/{{ active }}.vue</code>
        </div>

        <div v-if="loaded" class="compare" :class="{ 'compare--single': !sideBySide }">
          <section class="pane" data-theme="light">
            <p class="pane__label">LIGHT</p>
            <div class="pane__canvas">
              <component :is="loaded.default" />
            </div>
          </section>
          <section class="pane" data-theme="dark">
            <p class="pane__label">DARK</p>
            <div class="pane__canvas">
              <component :is="loaded.default" />
            </div>
          </section>
        </div>
        <p v-else class="stage__loading">正在载入演示…</p>
      </main>
    </div>
  </div>
</template>
