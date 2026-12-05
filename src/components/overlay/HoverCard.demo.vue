<script setup lang="ts">
/*
 * HoverCard 演示：正文链接、一列链接的侧向卡片、人物概况、别的触发元素、
 * 窄容器、四个方向与暗色版块。
 */
import Button from "../action/Button.vue";
import Avatar from "../display/Avatar.vue";
import Tag from "../display/Tag.vue";
import TagPair from "../display/TagPair.vue";
import Progress from "../feedback/Progress.vue";
import HoverCard from "./HoverCard.vue";

const stations = [
  { code: "N-01", name: "北区仓储站", crew: "六人", load: 84 },
  { code: "N-07", name: "三号管廊中继", crew: "四人", load: 62 },
  { code: "E-02", name: "东线补给点", crew: "两人", load: 48 },
  { code: "E-05", name: "第三岩层营地", crew: "三人", load: 35 },
] as const;

/* 参考的“在途”按十批取整展示 */
const batches = (load: number) => `${Math.round(load / 10)} 批`;

const sides = ["top", "bottom", "left", "right"] as const;

/*
 * 人物卡头像用仓库里的原创几何剪影，和 Avatar 演示同一套画法；
 * 不引用任何官方立绘，只在本文件内生成 data URL。
 */
const portraitColors = ["#2a84b4", "#904ef0", "#06a2a2", "#fcba00", "#de0909"];

function portrait(seed: number) {
  const bg = portraitColors[seed % portraitColors.length]!;
  const fg = seed % 2 === 0 ? "#f2f2f2" : "#191919";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
    <rect width="80" height="80" fill="${bg}"/>
    <circle cx="40" cy="31" r="14" fill="${fg}"/>
    <path d="M12 80c2-19 13-28 28-28s26 9 28 28z" fill="${fg}"/>
    <path d="M0 64l80-24v12L0 76z" fill="${bg}" opacity=".5"/>
  </svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>正文里的链接</h3>
      <p class="prose">
        本周的补给从
        <HoverCard title="北区仓储站" description="六人值守。">
          <template #trigger>
            <a href="#n-01" class="link">北区仓储站</a>
          </template>
          <div class="tag-row">
            <TagPair name="编号" value="N-01" size="sm" />
            <TagPair name="在途" :value="batches(84)" size="sm" />
          </div>
          <Progress :value="84" show-value aria-label="仓容" />
        </HoverCard>
        发出，经
        <HoverCard title="三号管廊中继" description="四人值守。">
          <template #trigger>
            <a href="#n-07" class="link">三号管廊中继</a>
          </template>
          <div class="tag-row">
            <TagPair name="编号" value="N-07" size="sm" />
            <TagPair name="在途" :value="batches(62)" size="sm" />
          </div>
          <Progress :value="62" show-value aria-label="仓容" />
        </HoverCard>
        转运，周五前送到
        <HoverCard title="第三岩层营地" description="三人值守。">
          <template #trigger>
            <a href="#e-05" class="link">第三岩层营地</a>
          </template>
          <div class="tag-row">
            <TagPair name="编号" value="E-05" size="sm" />
            <TagPair name="在途" :value="batches(35)" size="sm" />
          </div>
          <Progress :value="35" show-value aria-label="仓容" />
        </HoverCard>。
      </p>
    </section>

    <section>
      <h3>一列链接：卡片出在侧面</h3>
      <ul class="list">
        <li v-for="station in stations" :key="station.code">
          <HoverCard
            side="right"
            :title="station.name"
            :description="`${station.crew}值守。`"
          >
            <template #trigger>
              <a :href="`#${station.code}`" class="link">{{ station.name }}</a>
            </template>
            <div class="tag-row">
              <TagPair name="编号" :value="station.code" size="sm" />
              <TagPair name="在途" :value="batches(station.load)" size="sm" />
            </div>
            <Progress :value="station.load" show-value aria-label="仓容" />
          </HoverCard>
          <span class="code">{{ station.code }}</span>
        </li>
      </ul>
    </section>

    <section>
      <h3>一个人的概况</h3>
      <p class="prose">
        今天的夜班由
        <HoverCard style="width: 16rem">
          <template #trigger>
            <a href="#crew-ye" class="link">叶舟</a>
          </template>
          <div class="person">
            <Avatar name="叶舟" :src="portrait(2)" size="lg" alt="" />
            <div class="person__meta">
              <span class="person__name">叶舟</span>
              <span class="muted">测绘员 · 第七勘探队</span>
            </div>
          </div>
          <div class="tag-row">
            <Tag size="sm">夜班</Tag>
            <Tag size="sm">三号管廊</Tag>
          </div>
        </HoverCard>
        值守。
      </p>
    </section>

    <section>
      <h3>别的触发元素</h3>
      <div class="row">
        <HoverCard
          title="第 41 周周报"
          description="测绘 14 幅，补给 3 批，延误 1 批。"
        >
          <template #trigger>
            <Button variant="text" href="#report">查看周报</Button>
          </template>
        </HoverCard>
        <HoverCard title="档案" description="按站点和月份归档的现场记录。">
          <template #trigger>
            <!-- 路由库最终也渲染成一个 <a>：触发元素只要是链接就行 -->
            <a href="#archive" class="link">路由库的链接</a>
          </template>
        </HoverCard>
      </div>
    </section>

    <section>
      <h3>窄容器</h3>
      <div class="narrow">
        <p>
          本周的补给经
          <HoverCard title="三号管廊中继" description="四人值守。">
            <template #trigger>
              <a href="#n-07-narrow" class="link">三号管廊中继</a>
            </template>
            <div class="tag-row">
              <TagPair name="编号" value="N-07" size="sm" />
              <TagPair name="在途" :value="batches(62)" size="sm" />
            </div>
            <Progress :value="62" show-value aria-label="仓容" />
          </HoverCard>
          转运。
        </p>
      </div>
    </section>

    <section>
      <h3>四个方向</h3>
      <div class="row row--wide">
        <HoverCard
          v-for="side in sides"
          :key="side"
          :side="side"
          align="center"
          title="三号管廊中继"
          description="放不下时会翻到对面。"
        >
          <template #trigger>
            <a :href="`#${side}`" class="link">{{ side }}</a>
          </template>
        </HoverCard>
      </div>
    </section>

    <section>
      <h3>暗色版块里</h3>
      <div data-theme="dark" class="dark-block">
        下一站：
        <HoverCard title="第三岩层营地" description="三人值守。">
          <template #trigger>
            <a href="#e-05-dark" class="link">第三岩层营地</a>
          </template>
          <div class="tag-row">
            <TagPair name="编号" value="E-05" size="sm" />
            <TagPair name="在途" :value="batches(35)" size="sm" />
          </div>
          <Progress :value="35" show-value aria-label="仓容" />
        </HoverCard>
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
/* 参考正文是 max-w-prose / leading-relaxed：65ch 行宽、1.625 行高 */
.prose { max-width: 65ch; line-height: 1.625; margin: 0; }
.link {
  color: var(--ef-ink);
  text-decoration: underline;
  text-decoration-color: var(--ef-line-strong);
  text-underline-offset: 4px;
}
.link:hover { text-decoration-color: var(--ef-ink); }
.link:focus-visible {
  outline: 2px solid var(--ef-focus);
  outline-offset: 2px;
}
.list { width: 16rem; margin: 0; padding: 0; list-style: none; border-block: 1px solid var(--ef-line); }
.list li {
  display: flex;
  /* 参考的 items-center：右侧小字与左侧链接同一行垂直居中 */
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  border-bottom: 1px solid var(--ef-line);
  padding-block: 0.625rem;
}
.list li:last-child { border-bottom: 0; }
.code { font-family: var(--ef-font-tech); font-size: var(--ef-text-xs); color: var(--ef-ink-secondary); }
.tag-row { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.person { display: flex; align-items: center; gap: 0.75rem; }
.person__meta { display: flex; min-width: 0; flex-direction: column; gap: 0.25rem; }
.person__name { font-size: var(--ef-text-base); font-weight: 700; }
.muted { color: var(--ef-ink-secondary); }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 2rem; }
/* 参考是 gap-10 py-24：40px 间距、96px 上下留白 */
.row--wide { justify-content: center; gap: 2.5rem; padding: 6rem 1rem; }
.dark-block { background: var(--ef-surface); color: var(--ef-ink); padding: 1.5rem; }
.narrow { width: 14rem; border: 1px dashed var(--ef-line-strong); padding: 0.75rem; }
.narrow p { margin: 0; line-height: 1.8; }
</style>
