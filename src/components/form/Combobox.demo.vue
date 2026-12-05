<script setup lang="ts">
/*
 * Combobox 演示：字段、分组、多选小块、尺寸、深色面板、错误/禁用、远程检索与加载。
 * 远程检索用一个 600ms 定时器假装，演示不需要网络。
 */
import { onUnmounted, ref } from "vue";
import Combobox from "./Combobox.vue";
import Field from "./Field.vue";

const stations = [
  { value: "n07", label: "北区七号站", keywords: ["N-07"] },
  { value: "n12", label: "北区十二号站", keywords: ["N-12"] },
  { value: "s03", label: "南岸三号站", keywords: ["S-03"] },
  { value: "s06", label: "南岸六号站", keywords: ["S-06"] },
  { value: "e01", label: "东线一号站", keywords: ["E-01"], disabled: true },
  { value: "e03", label: "东线三号站", keywords: ["E-03"] },
];

const stationGroups = [
  { label: "北区", items: stations.slice(0, 2) },
  { label: "其他", items: stations.slice(2) },
];

const station = ref<string | null>(null);
const picked = ref<string[]>(["n07", "s03"]);
const results = ref(stations.slice(0, 3));
const pending = ref(false);
const remoteStation = ref<string | null>(null);
const locked = ref(false);
const failing = ref(false);
const needed = ref(false);

let timer: number | undefined;

/* 假装服务器按输入文字返回前五个；空查询给前三个 */
function search(text: string) {
  window.clearTimeout(timer);
  pending.value = true;
  timer = window.setTimeout(() => {
    const query = text.trim().toLowerCase();
    results.value = stations
      .filter(
        (item) =>
          query === "" ||
          item.label.toLowerCase().includes(query) ||
          (item.keywords ?? []).some((code) =>
            code.toLowerCase().includes(query),
          ),
      )
      .slice(0, 5);
    pending.value = false;
  }, 600);
}

onUnmounted(() => window.clearTimeout(timer));
</script>

<template>
  <div class="demo">
    <section>
      <h3>放进字段</h3>
      <div class="stack">
        <Field
          label="常驻站点"
          :help="
            station === null
              ? '二十几个站，打几个字就能找到；也可以输入编号，比如 N-07。'
              : `已选 ${station}`
          "
        >
          <Combobox
            v-model="station"
            :items="stations"
            placeholder="输入站名或编号"
          />
        </Field>
      </div>
    </section>

    <section>
      <h3>分组与搜索</h3>
      <Combobox
        :items="stationGroups"
        aria-label="站点（分组）"
        placeholder="输入站名或编号"
        default-value="s03"
      />
    </section>

    <section>
      <h3>多选</h3>
      <div class="stack">
        <Field label="巡检路线" help="输入框空着时按退格删掉最后一个。">
          <Combobox
            v-model="picked"
            multiple
            :items="stationGroups"
            placeholder="输入站名或编号"
          />
        </Field>
        <Combobox
          multiple
          :items="stations"
          aria-label="巡检路线（只读展示）"
          :default-value="['n07', 'n12', 's03']"
          panel-variant="strong"
        />
      </div>
    </section>

    <section>
      <h3>尺寸与两种外框</h3>
      <div class="stack">
        <Combobox :items="stations" size="sm" aria-label="小号" default-value="n07" />
        <Combobox :items="stations" size="md" aria-label="中号" default-value="n12" />
        <Combobox :items="stations" size="lg" aria-label="大号" default-value="s03" />
        <div class="sunken">
          <Combobox
            :items="stations"
            variant="outline"
            aria-label="描边"
            placeholder="outline"
          />
        </div>
      </div>
    </section>

    <section>
      <h3>深色面板与窄容器</h3>
      <div class="stack">
        <!-- strong 单选：当前项整行黄底 -->
        <Combobox
          :items="stations"
          aria-label="strong 单选"
          default-value="s03"
          panel-variant="strong"
        />
        <!-- 12rem 窄容器：面板最小宽度跟随触发器，不再被抬到 20rem -->
        <div class="narrow">
          <Combobox
            :items="stations"
            size="sm"
            aria-label="窄容器"
            default-value="n07"
          />
        </div>
      </div>
    </section>

    <section>
      <h3>默认打开与加载中</h3>
      <div class="stack">
        <Combobox
          :items="stations"
          aria-label="默认打开"
          default-open
          default-value="n12"
        />
        <Combobox
          :items="[]"
          aria-label="加载中"
          :loading="true"
          :filter="false"
          default-open
        />
      </div>
    </section>

    <section>
      <h3>动态状态</h3>
      <div class="stack">
        <div class="row">
          <label class="check">
            <input v-model="locked" type="checkbox" />
            禁用
          </label>
          <label class="check">
            <input v-model="failing" type="checkbox" />
            错误
          </label>
          <label class="check">
            <input v-model="needed" type="checkbox" />
            必填
          </label>
        </div>
        <!-- 开关直接改 props：挂载后也要立即反映到输入框上 -->
        <Combobox
          :items="stations"
          aria-label="动态状态"
          :disabled="locked"
          :invalid="failing"
          :required="needed"
          default-value="n07"
        />
      </div>
    </section>

    <section>
      <h3>错误、禁用与清除</h3>
      <div class="stack">
        <Field label="常驻站点" error="这个站点已经停用，换一个。">
          <Combobox :items="stations" default-value="s06" />
        </Field>
        <Field label="常驻站点" disabled help="调度期间不能更改。">
          <Combobox :items="stations" default-value="n07" />
        </Field>
        <Combobox
          :items="stations"
          aria-label="可清除"
          default-value="n12"
        />
      </div>
    </section>

    <section>
      <h3>远程检索</h3>
      <Field
        label="目的站"
        help="每次只返回前五个结果；选中的站不在后来的结果里也没关系。"
      >
        <Combobox
          v-model="remoteStation"
          :items="results"
          :filter="false"
          :loading="pending"
          placeholder="输入站名或编号"
          @input-value-change="search"
        />
      </Field>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; max-width: 34rem; gap: 2rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.stack { display: grid; gap: 1rem; }
.sunken { background: var(--ef-surface-sunken); padding: 0.75rem; }
.narrow { width: 12rem; }
.row { display: flex; gap: 1rem; }
.check { display: flex; align-items: center; gap: 0.375rem; font-size: var(--ef-text-sm); }
</style>
