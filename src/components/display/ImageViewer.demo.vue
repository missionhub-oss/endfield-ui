<script setup lang="ts">
/*
 * ImageViewer 演示：单张、比例、自己排缩略图、另给小图、首尾相接、受控、窄容器。
 * 图全部是原创的几何占位 SVG。
 */
import { ref } from "vue";
import ImageViewer from "./ImageViewer.vue";
import ImageViewerItem from "./ImageViewerItem.vue";

const palettes = [
  ["#383838", "#8a8a8a", "#fffa00"],
  ["#1f1f1f", "#2d8fc2", "#b3b3b3"],
  ["#141414", "#fc6c00", "#e6e6e6"],
  ["#484848", "#06a2a2", "#f2f2f2"],
];

function photo(seed: number, frame: "landscape" | "portrait" | "wide" = "landscape") {
  const [bg, mid, ink] = palettes[seed % palettes.length]!;
  const [w, h] = frame === "portrait" ? [60, 80] : frame === "wide" ? [120, 54] : [96, 72];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">
    <rect width="${w}" height="${h}" fill="${bg}"/>
    <path d="M0 ${h * 0.72}L${w} ${h * 0.38}V${h}H0Z" fill="${mid}"/>
    <circle cx="${w * 0.7}" cy="${h * 0.28}" r="${h * 0.14}" fill="${ink}" opacity=".85"/>
    <path d="M${w * 0.08} ${h * 0.2}h${w * 0.28}M${w * 0.08} ${h * 0.3}h${w * 0.2}" stroke="${ink}" stroke-width="1.5" opacity=".7"/>
  </svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const shots = [
  { title: "三号管廊入口", description: "北段复测当天拍的。闸门左侧的信标是这次新装的。", frame: "landscape" as const },
  { title: "信标 B-12", description: "竖着拍的一张：信标装在管壁的高处，要仰着看。", frame: "portrait" as const },
  { title: "第三岩层营地全景", description: "营地在一段废弃的输料管廊上方，从东线补给点望过去。", frame: "wide" as const },
  { title: "滤芯入库", description: "十二件，分两箱。", frame: "landscape" as const },
  { title: "夜班交接", description: "交接单贴在终端旁边，没做完的事写在最下面一栏。", frame: "portrait" as const },
];

const open = ref(false);
const index = ref(2);
</script>

<template>
  <div class="demo">
    <section>
      <h3>默认</h3>
      <ImageViewer aria-label="现场照片" class="viewer">
        <ImageViewerItem
          v-for="(shot, position) in shots"
          :key="shot.title"
          :title="shot.title"
          :description="shot.description"
          :src="photo(position, shot.frame)"
          alt=""
        />
      </ImageViewer>
    </section>

    <section>
      <h3>只有一张</h3>
      <ImageViewer aria-label="管廊入口的照片" class="single">
        <ImageViewerItem
          :title="shots[0]!.title"
          :description="shots[0]!.description"
          :src="photo(0)"
          alt=""
        />
      </ImageViewer>
    </section>

    <section class="ratios">
      <h3>缩略图的宽高比</h3>
      <ImageViewer aria-label="方形的缩略图" ratio="1/1" class="viewer">
        <ImageViewerItem
          v-for="(shot, position) in shots.slice(0, 4)"
          :key="shot.title"
          :title="shot.title"
          :src="photo(position)"
          alt=""
        />
      </ImageViewer>
      <ImageViewer aria-label="宽幅的缩略图" ratio="16/9" class="viewer">
        <ImageViewerItem
          v-for="(shot, position) in shots.slice(0, 4)"
          :key="shot.title"
          :title="shot.title"
          :src="photo(position + 1)"
          alt=""
        />
      </ImageViewer>
    </section>

    <section>
      <h3>自己排缩略图</h3>
      <ImageViewer aria-label="现场照片" ratio="1/1" class="own">
        <ImageViewerItem
          v-for="(shot, position) in shots"
          :key="shot.title"
          :title="shot.title"
          :src="photo(position)"
          alt=""
        />
      </ImageViewer>
    </section>

    <section>
      <h3>另给小图，不带标题</h3>
      <ImageViewer aria-label="测绘图" class="narrow">
        <ImageViewerItem
          v-for="seed in 3"
          :key="seed"
          :src="photo(seed, 'wide')"
          :alt="`测绘图第 ${seed} 幅`"
        >
          <template #thumbnail>
            <img :src="photo(seed, 'landscape')" :alt="`测绘图第 ${seed} 幅，缩略`" />
          </template>
        </ImageViewerItem>
      </ImageViewer>
    </section>

    <section>
      <h3>首尾相接</h3>
      <ImageViewer aria-label="现场照片" loop class="loop">
        <ImageViewerItem
          v-for="(shot, position) in shots.slice(0, 3)"
          :key="shot.title"
          :title="shot.title"
          :src="photo(position)"
          alt=""
        />
      </ImageViewer>
    </section>

    <section>
      <h3>受控</h3>
      <div class="controlled">
        <button
          type="button"
          class="plain-button"
          @click="index = 2; open = true"
        >
          直接看第三张
        </button>
        <p class="note" role="status">// {{ open ? "开着" : "关着" }}，第 {{ index + 1 }} 张</p>
      </div>
      <ImageViewer
        v-model:open="open"
        v-model:index="index"
        aria-label="受控的现场照片"
        class="controlled-viewer"
      >
        <ImageViewerItem
          v-for="(shot, position) in shots.slice(0, 4)"
          :key="shot.title"
          :title="shot.title"
          :src="photo(position)"
          alt=""
        />
      </ImageViewer>
    </section>

    <section>
      <h3>窄容器</h3>
      <div class="narrow-box">
        <ImageViewer aria-label="窄容器照片">
          <ImageViewerItem
            v-for="(shot, position) in shots"
            :key="shot.title"
            :title="shot.title"
            :src="photo(position)"
            alt=""
          />
        </ImageViewer>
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
.viewer { max-width: 36rem; }
.single { max-width: 12rem; }
.narrow { max-width: 24rem; }
/* 参考的 Ratios 组内间距 24px，别和 section 的 12px 混在一起 */
.ratios { gap: 1.5rem; }
/* Loop / Controlled 参考是 28rem，比 Playground 窄一档 */
.loop,
.controlled-viewer { max-width: 28rem; }
.own { display: flex; max-width: 28rem; gap: 0.25rem; }
/* 4rem 只是基准宽度；窄容器里要能收缩，不然 5 张会溢出（G4） */
.own :deep(li) { width: 4rem; }
.controlled { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
.plain-button {
  height: 2rem;
  padding-inline: 1rem;
  border: 0;
  border-radius: var(--ef-radius-sm);
  background: var(--ef-control);
  color: var(--ef-on-control);
  font: inherit;
  font-size: var(--ef-text-sm);
  cursor: pointer;
}
.note { font-family: var(--ef-font-tech); font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
.narrow-box { width: 14rem; padding: 0.75rem; border: 1px dashed var(--ef-line-strong); }
</style>
