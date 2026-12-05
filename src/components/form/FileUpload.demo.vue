<script setup lang="ts">
/*
 * FileUpload 演示：选择、拖放、校验、尺寸、受控列表、自己画进度行、表单提交与窄容器。
 * 文件是现编的几个字节；上传进度用定时器假装。
 */
import { onBeforeUnmount, onMounted, ref } from "vue";
import Button from "../action/Button.vue";
import Field from "./Field.vue";
import FileItem from "./FileItem.vue";
import FileUpload from "./FileUpload.vue";
import type { FileItemStatus } from "./FileItem.vue";
import type { FileRejection } from "./FileUpload.vue";

const MB = 1024 * 1024;

/* 大小直接写进 File，不真的分配那么大的内存 */
function sample(name: string, type: string, size: number) {
  const file = new File(["x"], name, { type, lastModified: 1 });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

const handover = () => sample("交接单-1009.pdf", "application/pdf", 1.4 * MB);
const photo = () => sample("北段管廊-现场.png", "image/png", 320 * 1024);

/* --- 基础与受控列表 ------------------------------------------------ */

const files = ref<File[]>([handover(), photo()]);
const rejected = ref<FileRejection[]>([]);

function onReject(list: FileRejection[]) {
  rejected.value = list;
}

/* --- 选了就传：进度由使用方推进 ------------------------------------ */

type UploadState = { status: FileItemStatus; progress: number };

const uploadFiles = ref<File[]>([handover(), photo()]);
const uploads = ref<Record<string, UploadState>>({});
const retried = new Set<string>();
let timer: number | undefined;

function uploadState(file: File): UploadState {
  return uploads.value[file.name] ?? { status: "uploading", progress: 0 };
}

function retry(name: string) {
  retried.add(name);
  uploads.value[name] = { status: "uploading", progress: 0 };
}

onMounted(() => {
  timer = window.setInterval(() => {
    for (const file of uploadFiles.value) {
      const now = uploadState(file);
      if (now.status !== "uploading") continue;
      const progress = Math.min(now.progress + 20, 100);
      const fails = file.name.includes("现场") && !retried.has(file.name);
      uploads.value[file.name] =
        fails && progress >= 60
          ? { status: "error", progress }
          : { status: progress === 100 ? "done" : "uploading", progress };
    }
  }, 600);
});

onBeforeUnmount(() => window.clearInterval(timer));

/* --- 放进字段，随表单提交 ------------------------------------------ */

const missing = ref(false);
const submitted = ref("");

function onSubmit(event: Event) {
  const form = event.currentTarget as HTMLFormElement;
  const data = new FormData(form);
  const attached = data
    .getAll("attachments")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);
  missing.value = attached.length === 0;
  submitted.value =
    attached.length === 0
      ? ""
      : `attachments=${attached.map((file) => file.name).join("|")}`;
}
</script>

<template>
  <div class="demo">
    <section>
      <h3>基础：拖进来，或者点开文件框</h3>
      <div class="narrow">
        <FileUpload
          v-model="files"
          aria-label="交接附件"
          multiple
          accept=".pdf,image/*"
          :max-size="10 * MB"
          :max-files="5"
          description="PDF 或图片，单个不超过 10 MB，最多 5 个"
          @reject="onReject"
        />
        <p class="readout">// {{ files.map((file) => file.name).join(" / ") || "没有文件" }}</p>
        <p v-if="rejected.length" class="readout readout--danger">
          // 没收 {{ rejected.length }} 个：{{ rejected.map((item) => item.file.name).join("、") }}
        </p>
      </div>
    </section>

    <section>
      <h3>两档尺寸</h3>
      <div class="narrow">
        <FileUpload aria-label="附件（md）" description="PDF 或图片，单个不超过 10 MB" />
        <FileUpload aria-label="附件（sm）" size="sm" description="单个不超过 10 MB" />
      </div>
    </section>

    <section>
      <h3>只收一个：再选一张会替掉这一张</h3>
      <div class="narrow">
        <FileUpload
          aria-label="站点平面图"
          accept="image/*"
          description="一张图片"
          :default-value="[photo()]"
        />
      </div>
    </section>

    <section>
      <h3>选了就传：每一行带进度与重试</h3>
      <div class="narrow">
        <FileUpload
          v-model="uploadFiles"
          aria-label="交接附件（带进度）"
          multiple
          accept=".pdf,image/*"
          description="选了就传。PDF 或图片"
        >
          <template #file="{ file, remove }">
            <FileItem
              :name="file.name"
              :size="file.size"
              :status="uploadState(file).status"
              :progress="uploadState(file).progress"
              error="网络断了，没传完。"
              removable
              retryable
              @remove="remove"
              @retry="retry(file.name)"
            />
          </template>
        </FileUpload>
      </div>
    </section>

    <section>
      <h3>文件行的几种状态：单独列“已有的附件”</h3>
      <ul aria-label="已有的附件" class="file-list">
        <li><FileItem name="交接单-1008.pdf" :size="1.2 * MB" href="#file" /></li>
        <li>
          <FileItem
            name="交接单-1009.pdf"
            :size="1.4 * MB"
            status="uploading"
            :progress="42"
            removable
            @remove="() => {}"
          />
        </li>
        <li>
          <FileItem
            name="设备日志"
            :size="48 * 1024"
            status="uploading"
            removable
            @remove="() => {}"
          />
        </li>
        <li>
          <FileItem
            name="北段管廊-现场.png"
            :size="320 * 1024"
            status="done"
            removable
            @remove="() => {}"
          />
        </li>
        <li>
          <FileItem
            name="第七勘探区的首批测绘数据-全景拼接-未压缩.tiff"
            :size="86 * MB"
            status="error"
            error="网络断了，没传完。"
            removable
            retryable
            @retry="() => {}"
            @remove="() => {}"
          />
        </li>
        <li>
          <FileItem name="旧版平面图.png" :size="2.1 * MB" disabled removable @remove="() => {}" />
        </li>
      </ul>
    </section>

    <section>
      <h3>放进字段，随表单提交</h3>
      <form class="narrow form" novalidate @submit.prevent="onSubmit">
        <Field
          label="交接附件"
          required
          help="PDF 或图片，单个不超过 10 MB，最多 3 个。"
          :error="missing ? '还没有附件，至少放一个。' : undefined"
        >
          <FileUpload
            multiple
            accept=".pdf,image/*"
            :max-size="10 * MB"
            :max-files="3"
            name="attachments"
            @change="missing = false"
          />
        </Field>
        <div class="form__foot">
          <Button type="submit">提交</Button>
          <output class="readout">{{ submitted || "// 还没提交" }}</output>
        </div>
      </form>
    </section>

    <section>
      <h3>状态：错误、禁用</h3>
      <div class="narrow">
        <FileUpload aria-label="错误" invalid description="至少放一个文件" />
        <FileUpload
          aria-label="禁用"
          disabled
          description="归档之后不能再改附件"
          :default-value="[handover()]"
        />
      </div>
    </section>

    <section>
      <h3>窄容器里不溢出</h3>
      <div class="narrow narrow--box">
        <FileUpload
          aria-label="交接附件（窄）"
          multiple
          description="PDF 或图片，单个不超过 10 MB"
          :default-value="[
            sample('第七勘探区的首批测绘数据-全景拼接.pdf', 'application/pdf', 3.2 * MB),
          ]"
        />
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
.narrow { max-width: 28rem; display: grid; gap: 1rem; }
.narrow--box {
  width: 14rem;
  max-width: none;
  padding: 0.75rem;
  border: 1px dashed var(--ef-line-strong);
}
.readout {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
  overflow-wrap: anywhere;
}
.readout--danger { color: var(--ef-danger); }
.file-list {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  max-width: 40rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.form { display: grid; gap: 1.25rem; }
.form__foot { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; }
</style>
