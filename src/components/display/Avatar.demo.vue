<script setup lang="ts">
/*
 * Avatar 演示：四档尺寸、首字 fallback、图标 fallback、选中环、配着名字。
 * 头像是原创的几何剪影，不引用任何官方图片。
 */
import { Lock } from "../../icons/Lock";
import Avatar from "./Avatar.vue";

const colors = ["#2a84b4", "#904ef0", "#06a2a2", "#fcba00", "#de0909"];

function portrait(seed: number) {
  const bg = colors[seed % colors.length]!;
  const fg = seed % 2 === 0 ? "#f2f2f2" : "#191919";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
    <rect width="80" height="80" fill="${bg}"/>
    <circle cx="40" cy="31" r="14" fill="${fg}"/>
    <path d="M12 80c2-19 13-28 28-28s26 9 28 28z" fill="${fg}"/>
    <path d="M0 64l80-24v12L0 76z" fill="${bg}" opacity=".5"/>
  </svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const crew = [
  { name: "陈知远", role: "测绘组长", src: portrait(0) },
  { name: "林澈", role: "现场记录", src: portrait(1) },
  { name: "Mira Kessel", role: "设备维护", src: portrait(2) },
];
</script>

<template>
  <div class="demo">
    <section>
      <h3>尺寸</h3>
      <div class="row row--end">
        <Avatar size="sm" name="陈知远" :src="portrait(0)" />
        <Avatar size="md" name="林澈" :src="portrait(1)" />
        <Avatar size="lg" name="Mira Kessel" :src="portrait(2)" />
        <Avatar size="xl" name="苏禾" :src="portrait(3)" />
      </div>
    </section>

    <section>
      <h3>没有图</h3>
      <div class="row">
        <Avatar size="lg" name="陈知远" />
        <Avatar size="lg" name="Mira Kessel" />
        <Avatar size="lg" name="加载失败的图" src="/no-such-portrait.png" />
        <Avatar size="lg" name="未授权的访客">
          <Lock />
        </Avatar>
      </div>
    </section>

    <section>
      <h3>选中环</h3>
      <div class="row row--spaced">
        <Avatar size="lg" name="陈知远" :src="portrait(0)" />
        <Avatar size="lg" name="林澈" :src="portrait(1)" selected />
        <Avatar size="lg" name="苏禾" selected />
      </div>
    </section>

    <section>
      <h3>配着名字</h3>
      <ul class="crew">
        <li v-for="person in crew" :key="person.name">
          <Avatar :name="person.name" :src="person.src" alt="" />
          <span class="crew__text">
            <span class="crew__name">{{ person.name }}</span>
            <span class="crew__role">{{ person.role }}</span>
          </span>
        </li>
      </ul>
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
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; }
.row--end { align-items: flex-end; }
.row--spaced { gap: 1.75rem; padding: 0.5rem; }
.crew { display: grid; gap: 0.75rem; margin: 0; padding: 0; list-style: none; }
.crew li { display: flex; align-items: center; gap: 0.75rem; }
.crew__text { display: flex; flex-direction: column; }
.crew__name { font-weight: 500; }
.crew__role { font-size: var(--ef-text-xs); color: var(--ef-ink-secondary); }
</style>
