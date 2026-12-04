<script setup lang="ts">
/*
 * AvatarSwitcher 演示：竖排、横排、放不下时滚动；禁用项与 loop。
 */
import { computed, ref } from "vue";
import AvatarSwitcher from "./AvatarSwitcher.vue";
import AvatarSwitcherItem from "./AvatarSwitcherItem.vue";
import TagPair from "./TagPair.vue";

const colors = ["#2a84b4", "#904ef0", "#06a2a2", "#fcba00", "#de0909"];

function portrait(seed: number) {
  const bg = colors[seed % colors.length]!;
  const fg = seed % 2 === 0 ? "#f2f2f2" : "#191919";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
    <rect width="80" height="80" fill="${bg}"/>
    <circle cx="40" cy="31" r="14" fill="${fg}"/>
    <path d="M12 80c2-19 13-28 28-28s26 9 28 28z" fill="${fg}"/>
  </svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const people = [
  { value: "chen", label: "陈知远", role: "测绘组长", src: portrait(0) },
  { value: "lin", label: "林澈", role: "现场记录", src: portrait(1) },
  { value: "mira", label: "Mira Kessel", role: "设备维护", src: portrait(2) },
  { value: "odile", label: "Odile", role: "通信值班", src: portrait(3) },
  { value: "su", label: "苏禾", role: "后勤调度", src: portrait(4) },
  { value: "guest", label: "未授权访客", role: "—", disabled: true },
];

const current = ref("lin");
const selected = computed(
  () => people.find((person) => person.value === current.value) ?? people[0]!,
);

const horizontal = ref("chen");
const horizontalSelected = computed(
  () => people.find((person) => person.value === horizontal.value) ?? people[0]!,
);
</script>

<template>
  <div class="demo">
    <section>
      <h3>竖排</h3>
      <div class="layout">
        <AvatarSwitcher v-model="current" aria-label="值班人员">
          <AvatarSwitcherItem
            v-for="person in people"
            :key="person.value"
            :value="person.value"
            :label="person.label"
            :src="person.src"
            :disabled="person.disabled"
          />
        </AvatarSwitcher>
        <div class="detail" aria-live="polite">
          <p class="detail__name">
            <span class="detail__bracket" aria-hidden="true">[ </span>{{ selected.label }}<span class="detail__bracket" aria-hidden="true"> ]</span>
          </p>
          <TagPair name="岗位" :value="selected.role" />
        </div>
      </div>
    </section>

    <section>
      <h3>横排</h3>
      <div class="horizontal-layout">
        <AvatarSwitcher
          v-model="horizontal"
          aria-label="交接人员"
          orientation="horizontal"
          loop
        >
          <AvatarSwitcherItem
            v-for="person in people.filter((item) => !item.disabled)"
            :key="person.value"
            :value="person.value"
            :label="person.label"
            :src="person.src"
          />
        </AvatarSwitcher>
        <div class="detail" aria-live="polite">
          <p class="detail__name">
            <span class="detail__bracket" aria-hidden="true">[ </span>{{ horizontalSelected.label }}<span class="detail__bracket" aria-hidden="true"> ]</span>
          </p>
          <TagPair name="岗位" :value="horizontalSelected.role" />
        </div>
        <p class="note">// 首尾相接：{{ horizontalSelected.label }}</p>
      </div>
    </section>

    <section>
      <h3>放不下时滚动</h3>
      <AvatarSwitcher
        v-model="current"
        aria-label="全部值班人员"
        style="max-height: 20rem"
      >
        <AvatarSwitcherItem
          v-for="person in people"
          :key="person.value"
          :value="person.value"
          :label="person.label"
          :src="person.src"
          :disabled="person.disabled"
        />
      </AvatarSwitcher>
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
.layout { display: flex; align-items: flex-start; gap: 1.5rem; }
.horizontal-layout {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1rem;
}
.detail { display: grid; min-width: 10rem; gap: 0.5rem; padding-top: 2.5rem; }
.detail__name { font-size: var(--ef-text-2xl); font-weight: 700; }
.detail__bracket { color: var(--ef-line-strong); }
.note {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}
</style>
