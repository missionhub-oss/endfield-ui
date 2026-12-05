<script lang="ts">
import type { ComponentPublicInstance } from "vue";

/*
 * 文件上传的公开类型与运行时 props。
 * 用法示例见下面 <script setup> 的头注释。
 */

/* 两档尺寸：md 两行，sm 是一行 40px 高。 */
export type FileUploadSize = "sm" | "md";

/** 没收的原因：类型不对、太大、个数超了。 */
export type FileRejectReason = "type" | "size" | "count";
export type FileRejection = { file: File; reason: FileRejectReason };

/** 文件列表的名称、没收时的那几句话。 */
export type FileUploadLabels = {
  /** 文件列表的可访问名称。 */
  list: string;
  /** 选了几个：读屏的播报。 */
  selected: (count: number) => string;
  /** 没收了几个：那一行说明的开头。 */
  rejected: (count: number) => string;
  type: string;
  size: (limit: string) => string;
  count: (max: number) => string;
};

/*
 * 组件自己的运行时 props。
 * 类型里带 "aria-label" / "aria-describedby"：声明成 props 后，普通 Vue 和
 * 原生 <ef-file-upload> 两条入口都会把它们交给内部 input，而不是落在根上。
 * 这里只写自有字段、不 extends 导入类型，运行时声明才不会被编译器丢掉。
 */
export interface FileUploadOwnProps {
  /** 受控的值（v-model）。 */
  modelValue?: File[];
  /** 非受控时的初始值。 */
  defaultValue?: File[];
  /** 可以选几个。不开时新选的替掉原来的。 */
  multiple?: boolean;
  /** 收哪些类型，写法和原生的一样：`.pdf,image/*`。 */
  accept?: string;
  /** 单个文件最大多少字节。 */
  maxSize?: number;
  /** 最多几个（multiple 时）。 */
  maxFiles?: number;
  /** 表单字段名：列表里的文件随表单提交。 */
  name?: string;
  /** 投放区的第一行字，后面跟着 browseLabel。 */
  title?: string;
  /** 带下划线的那几个字。 */
  browseLabel?: string;
  /** 文件拖到上面时换成的字。 */
  dropLabel?: string;
  /** 第二行：把限制写清楚——“PDF 或图片，单个不超过 10 MB”。 */
  description?: string;
  /** md 两行，默认；sm 是 40px 高的一行。 */
  size?: FileUploadSize;
  /** 错误态。放在 Field 里时跟随它的 error。 */
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
  /** 移除钮的可访问名称，拿到的是文件名。默认“移除某某”。 */
  removeLabel?: (name: string) => string;
  /** 文件列表的名称、没收时的那几句话，换哪句传哪句。 */
  labels?: Partial<FileUploadLabels>;
  id?: string;
  /**
   * 内部文件输入框的 id。普通 Vue 用法也可以直接写 `id`；
   * 原生自定义元素上 `id` 是宿主自己的，内部 input 用这个 prop 命名。
   */
  inputId?: string;
  /** 内部文件输入框的可访问名称。 */
  "aria-label"?: string;
  /** 内部文件输入框的描述；和 Field 的帮助文字合并。 */
  "aria-describedby"?: string;
}
</script>

<script setup lang="ts">
/*
 * 文件上传：选文件，或者把文件拖进来。它只管“选”和“列”——
 * 发请求、算进度是使用方的事。
 *
 * 用法：
 *   <FileUpload aria-label="交接附件" multiple accept=".pdf,image/*" :max-size="10 * 1024 * 1024" />
 *   <FileUpload v-model="files" multiple @reject="onReject" />
 *   <Field label="交接附件" required help="PDF 或图片。">
 *     <FileUpload multiple name="attachments" />
 *   </Field>
 *
 *   <!-- 自己画每行：进度、重试由使用方给 -->
 *   <FileUpload v-model="files" multiple>
 *     <template #file="{ file, remove }">
 *       <FileItem :name="file.name" status="uploading" :progress="40" removable @remove="remove" />
 *     </template>
 *   </FileUpload>
 *
 * 里面是一个真的 <input type="file">，铺满整个投放区：点哪儿都是打开系统的文件框。
 * 每个文件上传都要有标签：放进 Field，或者自己传 aria-label。
 * 原生 <ef-file-upload> 上 aria-label / aria-describedby 同样进到 input；
 * 宿主的 id 不会被复制进去（避免重复 id），要命名 input 用 input-id。
 * 校验只在边界做一次：类型、大小、个数不合格的文件不进列表，原因写在下面一行。
 */
import {
  computed,
  defineComponent,
  getCurrentInstance,
  nextTick,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  useAttrs,
  watch,
  type VNode,
} from "vue";
import { StatusDanger } from "../../icons/StatusDanger";
import { Upload } from "../../icons/Upload";
import { formatFileSize, matchesAccept, sameFile } from "../../lib/file";
import { useControllableState } from "../../composables/useControllableState";
import { useFieldControl } from "../../composables/useField";
import FileItem from "./FileItem.vue";

defineOptions({ inheritAttrs: false });

/* 收起中的行画最后一次的内容：外部插槽不再调用，进度和状态不会在退场时跳变。 */
const FileRowContent = defineComponent({
  name: "FileUploadRowContent",
  props: { leaving: { type: Boolean, default: false } },
  setup(props, { slots }) {
    let last: VNode[] = [];
    return () => {
      if (!props.leaving) last = slots.default?.() ?? [];
      return last;
    };
  },
});

const props = withDefaults(defineProps<FileUploadOwnProps>(), {
  multiple: false,
  title: "把文件拖到这里，或者",
  browseLabel: "选择文件",
  dropLabel: "松开，放进来",
  size: "md",
});

const emit = defineEmits<{
  "update:modelValue": [files: File[]];
  /** 值变了的另一种写法：不需要 v-model 时用。 */
  change: [files: File[]];
  /** 有文件没收：拿到每个文件和原因。 */
  reject: [rejections: FileRejection[]];
}>();

defineSlots<{
  /** 替换“把文件拖到这里，或者”。 */
  title?: () => unknown;
  /** 替换带下划线的“选择文件”。 */
  browse?: () => unknown;
  /** 文件拖到上面时的那句话。 */
  drop?: () => unknown;
  /** 替换第二行说明。 */
  description?: () => unknown;
  /** 自己画每个文件的那一行：选了就要传、要显示进度时用。 */
  file?: (props: { file: File; index: number; remove: () => void }) => unknown;
}>();

const defaultLabels: FileUploadLabels = {
  list: "已选的文件",
  selected: (count) => (count === 0 ? "没有文件" : `已选 ${count} 个文件`),
  rejected: (count) => `${count} 个文件没有加进来`,
  type: "类型不对",
  size: (limit) => `超过 ${limit}`,
  count: (max) => `超出个数上限（最多 ${max} 个）`,
};

const attrs = useAttrs();
/* isCE 是运行时内部标记，类型没公开；只在自定义元素里为 true */
const isCustomElement = Boolean(
  (getCurrentInstance() as unknown as { isCE?: boolean } | null)?.isCE,
);
const labels = computed<FileUploadLabels>(() => ({ ...defaultLabels, ...props.labels }));

/* 根元素接 data-* 这类属性；aria-* 只给输入框，由 props 单独读取 */
const rootAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});

/*
 * 运行时把 "aria-label" 存成 camelCase 的 ariaLabel（"aria-describedby" 同理），
 * 类型层面没有这两个键，只能显式断言后读。
 */
const own = props as unknown as {
  ariaLabel?: string;
  ariaDescribedby?: string;
};
const ariaLabel = computed(() => own.ariaLabel);
const describedBy = computed(() => own.ariaDescribedby);

const control = useFieldControl({
  get id() {
    /*
     * 原生自定义元素上 `id` 是宿主自己的：再复制给内部 input 会出现重复 id，
     * `label[for]` 也会先命中宿主。那边只认 inputId（和 Input.vue 一致）。
     */
    return props.inputId ?? (isCustomElement ? undefined : props.id);
  },
  // Boolean prop 缺省会被 Vue 收成 false；用 undefined 把“没传”让给 Field 决定
  get disabled() {
    return props.disabled || undefined;
  },
  get required() {
    return props.required || undefined;
  },
  get invalid() {
    return props.invalid || undefined;
  },
  get describedBy() {
    return describedBy.value;
  },
});
const inputId = computed(() => control.id.value);
const inputDisabled = computed(() => control.disabled.value);
const inputRequired = computed(() => control.required.value);
const inputInvalid = computed(() => control.invalid.value);

/* --- 文件列表：受控 / 非受控共用 ---------------------------------- */

const [files, setFiles] = useControllableState<File[]>({
  value: () => props.modelValue,
  defaultValue: props.defaultValue ?? [],
  onChange: (next) => {
    emit("update:modelValue", next);
    emit("change", next);
  },
});

/** 列表里认一个文件靠的那串字 */
const fileKey = (file: File) => `${file.name}-${file.size}-${file.lastModified}`;

type Entry = { key: string; file: File; leaving: boolean };

const keys = computed(() => files.value.map(fileKey));

/* 后来加进来的那几行淡入；一开始就有的是静止的 */
const addedKeys = ref<ReadonlySet<string>>(new Set());
let knownKeys: string[] = [];
let initialised = false;
watch(
  keys,
  (next) => {
    if (!initialised) {
      initialised = true;
      knownKeys = [...next];
      return;
    }
    const before = new Set(knownKeys);
    const previous = addedKeys.value;
    addedKeys.value = new Set(next.filter((key) => !before.has(key) || previous.has(key)));
    knownKeys = [...next];
  },
  { immediate: true },
);

/* --- 退场：删掉的那一行先留着收起，收完才拿掉 -------------------- */

const entries = ref<Entry[]>([]);
const rowRefs = new Map<string, HTMLElement>();
const rowRefFns = new Map<string, (el: Element | ComponentPublicInstance | null) => void>();
const waiters = new Map<string, () => void>();

const ends = (animation: Animation) =>
  animation.effect?.getComputedTiming().iterations !== Infinity; // 循环动画等不到头，不等

/** 等元素上正在跑的、有尽头的过渡与动画走完；没有就当场调。 */
function afterMotion(node: Element | null, done: () => void): () => void {
  let live = true;
  const finish = () => {
    if (live) done();
  };
  const running =
    typeof node?.getAnimations === "function" ? node.getAnimations().filter(ends) : [];
  if (running.length === 0) {
    finish();
  } else {
    void Promise.allSettled(running.map((animation) => animation.finished)).then(finish);
  }
  return () => {
    live = false;
  };
}

/**
 * 新的一份：现在的那几项按现在的顺序；走着的插回它原来挨着的那一项后面。
 * `keep` 是这一次新走的要不要留——整批换掉（“只收一个”换了一个）时不留。
 */
function mergeEntries(before: Entry[], next: readonly File[], keep: boolean): Entry[] {
  const now = new Set(next.map(fileKey));
  const result: Entry[] = next.map((file) => ({
    key: fileKey(file),
    file,
    leaving: false,
  }));
  let anchor: string | null = null;
  for (const entry of before) {
    if (now.has(entry.key)) {
      anchor = entry.key;
      continue;
    }
    if (!entry.leaving && !keep) continue;
    const at = anchor === null ? -1 : result.findIndex((item) => item.key === anchor);
    result.splice(at + 1, 0, { ...entry, leaving: true });
    anchor = entry.key;
  }
  return result;
}

/* 不再是走着的（又加回来了）或者已经拿掉的：取消等待 */
function syncWaiters() {
  for (const [key, cancel] of [...waiters]) {
    const entry = entries.value.find((item) => item.key === key);
    if (!entry || !entry.leaving) {
      cancel();
      waiters.delete(key);
    }
  }
}

function scheduleLeaves() {
  for (const entry of entries.value) {
    if (!entry.leaving || waiters.has(entry.key)) continue;
    let finished = false;
    const cancel = afterMotion(rowRefs.get(entry.key) ?? null, () => {
      finished = true;
      waiters.delete(entry.key);
      rowRefs.delete(entry.key);
      entries.value = entries.value.filter((item) => item.key !== entry.key);
    });
    if (!finished) waiters.set(entry.key, cancel);
  }
}

function setRowRef(key: string) {
  let setter = rowRefFns.get(key);
  if (!setter) {
    setter = (el: Element | ComponentPublicInstance | null) => {
      if (el instanceof HTMLElement) rowRefs.set(key, el);
      else rowRefs.delete(key);
    };
    rowRefFns.set(key, setter);
  }
  return setter;
}

const indexOf = (entry: Entry) => files.value.indexOf(entry.file);

/* 移除之后焦点落到哪：下一行的移除钮，没有就是上一行，一个不剩回到投放区 */
const pendingFocus = ref<number | null>(null);

async function settleFocus() {
  await nextTick();
  const index = pendingFocus.value;
  if (index === null) return;
  pendingFocus.value = null;
  const buttons = listRef.value?.querySelectorAll<HTMLElement>(
    "li:not([data-leaving]) [data-file-remove]",
  );
  const count = buttons?.length ?? 0;
  const target = count > 0 ? buttons?.[Math.min(index, count - 1)] : undefined;
  if (target) target.focus();
  else inputRef.value?.focus();
}

function remove(index: number) {
  if (index < 0 || index >= files.value.length) return;
  pendingFocus.value = index;
  setFiles(files.value.filter((_, position) => position !== index));
  rejections.value = [];
  revision.value += 1;
  void settleFocus();
}

watch(
  files,
  async (next, previous) => {
    const nextKeys = next.map(fileKey);
    const previousKeys = (previous ?? []).map(fileKey);
    // 同时有加进来的：这是“换了一个”，旧的直接换，不留在那里收
    const grew = nextKeys.some((key) => !previousKeys.includes(key));
    entries.value = mergeEntries(entries.value, next, !grew);
    syncWaiters();
    await nextTick();
    scheduleLeaves();
  },
  { immediate: true },
);

/* --- 校验：类型、大小、个数，在边界做一次 -------------------------- */

const rejections = ref<FileRejection[]>([]);

function add(incoming: readonly File[]) {
  const rejected: FileRejection[] = [];
  let next = props.multiple ? [...files.value] : [];
  for (const file of incoming) {
    if (!matchesAccept(file, props.accept)) {
      rejected.push({ file, reason: "type" });
    } else if (props.maxSize !== undefined && file.size > props.maxSize) {
      rejected.push({ file, reason: "size" });
    } else if (!props.multiple) {
      // 只收一个：第一个合格的替掉原来的，再多的算超了
      if (next.length === 0) next = [file];
      else rejected.push({ file, reason: "count" });
    } else if (next.some((existing) => sameFile(existing, file))) {
      // 同一个文件不重复加，也不算错
    } else if (props.maxFiles !== undefined && next.length >= props.maxFiles) {
      rejected.push({ file, reason: "count" });
    } else {
      next.push(file);
    }
  }
  // 只收一个、这次又一个合格的都没有：原来的留着
  if (!props.multiple && next.length === 0) next = [...files.value];

  const changed =
    next.length !== files.value.length ||
    next.some((file, index) => file !== files.value[index]);
  if (changed) setFiles(next);
  rejections.value = rejected;
  revision.value += 1; // 值没变也要写回输入框：里面可能是刚被没收的那几个
  if (rejected.length > 0) emit("reject", rejected);
}

function reasonText(rejection: FileRejection): string {
  if (rejection.reason === "type") return labels.value.type;
  if (rejection.reason === "size") return labels.value.size(formatFileSize(props.maxSize ?? 0));
  return labels.value.count(props.multiple ? (props.maxFiles ?? 0) : 1);
}

const rejectionText = computed(() =>
  rejections.value.map((rejection) => `${rejection.file.name} ${reasonText(rejection)}`).join("；"),
);

const removeLabelText = (name: string) =>
  props.removeLabel ? props.removeLabel(name) : `移除${name}`;

/* --- 原生输入框：把列表写回去，表单提交的才是看到的 ----------------- */

const inputRef = ref<HTMLInputElement | null>(null);
const listRef = ref<HTMLUListElement | null>(null);
const revision = ref(0);

/* --- 描述插槽：空白内容不该留下 21px 的空行 ------------------------ */

const descriptionRef = ref<HTMLSpanElement | null>(null);
const descriptionBlank = ref(false);

/*
 * 空白文本节点不算内容：`:empty` 抓不到它，使用方传纯换行/空格时会多出一行。
 * 原生自定义元素的插槽可能晚于挂载到达，用 MutationObserver 再量一次（同 Input）。
 */
function slotIsBlank(element: HTMLElement | null) {
  if (!element) return false;
  return !Array.from(element.childNodes).some(
    (node) =>
      node.nodeType === Node.ELEMENT_NODE ||
      (node.nodeType === Node.TEXT_NODE && (node.textContent ?? "").trim() !== ""),
  );
}

function syncDescriptionBlank() {
  descriptionBlank.value = slotIsBlank(descriptionRef.value);
}

let descriptionObserver: MutationObserver | undefined;

onMounted(() => {
  syncDescriptionBlank();
  descriptionObserver = new MutationObserver(syncDescriptionBlank);
  if (descriptionRef.value) {
    descriptionObserver.observe(descriptionRef.value, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  }
});

onUpdated(syncDescriptionBlank);
onBeforeUnmount(() => descriptionObserver?.disconnect());

function syncInput() {
  const input = inputRef.value;
  if (!input || typeof DataTransfer === "undefined") return;
  try {
    const transfer = new DataTransfer();
    for (const file of files.value) transfer.items.add(file);
    input.files = transfer.files;
  } catch {
    // 写不回去的环境里（很老的浏览器）表单提交的是最后一次选的，列表照常显示
  }
}

watch([files, revision], syncInput, { flush: "post" });
// 初始值也要写回输入框：没动过就提交表单时，发出去的是列表里看到的这几个
onMounted(syncInput);

/* --- 拖放 ---------------------------------------------------------- */

const dragging = ref(false);
let depth = 0; // dragenter / dragleave 在每个子元素上都会来一次：数着，归零才算真的离开

function hasFiles(event: DragEvent) {
  return Array.from(event.dataTransfer?.types ?? []).includes("Files");
}

/** 拖进来的东西里的文件；文件夹不收 */
function droppedFiles(transfer: DataTransfer): File[] {
  const items = Array.from(transfer.items ?? []);
  if (items.length === 0) return Array.from(transfer.files);
  return items.flatMap((item) => {
    if (item.kind !== "file") return [];
    const entry = (
      item as DataTransferItem & {
        webkitGetAsEntry?: () => { isDirectory?: boolean } | null;
      }
    ).webkitGetAsEntry?.();
    if (entry?.isDirectory) return [];
    const file = item.getAsFile();
    return file ? [file] : [];
  });
}

function onDragEnter(event: DragEvent) {
  if (inputDisabled.value || !hasFiles(event)) return;
  depth += 1;
  dragging.value = true;
}

function onDragLeave(event: DragEvent) {
  if (inputDisabled.value || !hasFiles(event)) return;
  depth = Math.max(depth - 1, 0);
  if (depth === 0) dragging.value = false;
}

function onDragOver(event: DragEvent) {
  // 不拦下来浏览器不让放；禁用时也拦，免得整页跳去打开这个文件
  if (hasFiles(event)) event.preventDefault();
}

function onDrop(event: DragEvent) {
  if (!hasFiles(event)) return;
  event.preventDefault();
  depth = 0;
  dragging.value = false;
  if (!inputDisabled.value) add(droppedFiles(event.dataTransfer as DataTransfer));
}

function onChange(event: Event) {
  const target = event.target as HTMLInputElement;
  add(target.files ? Array.from(target.files) : []);
}

onBeforeUnmount(() => {
  for (const cancel of waiters.values()) cancel();
  waiters.clear();
  rowRefs.clear();
  rowRefFns.clear();
  depth = 0;
});

defineExpose({ input: inputRef });
</script>

<template>
  <div
    :class="['ef-file-upload', $attrs.class]"
    :style="$attrs.style"
    :data-size="size"
    :data-invalid="inputInvalid ? '' : undefined"
    v-bind="rootAttrs"
  >
    <div
      data-dropzone
      :data-dragging="dragging ? '' : undefined"
      :class="[
        'ef-file-upload__zone',
        `ef-file-upload__zone--${size}`,
        {
          'is-dragging': dragging,
          'is-disabled': inputDisabled,
          'is-invalid': inputInvalid && !inputDisabled,
        },
      ]"
      @dragenter="onDragEnter"
      @dragleave="onDragLeave"
      @dragover="onDragOver"
      @drop="onDrop"
    >
      <Upload
        :size="size === 'sm' ? 20 : 24"
        class="ef-file-upload__icon"
        :class="{ 'is-disabled': inputDisabled }"
      />

      <span :class="['ef-file-upload__text', `ef-file-upload__text--${size}`]">
        <span class="ef-file-upload__line">
          <template v-if="dragging">
            <slot name="drop">{{ dropLabel }}</slot>
          </template>
          <template v-else>
            <slot name="title">{{ title }}</slot>
            <span class="ef-file-upload__browse"><slot name="browse">{{ browseLabel }}</slot></span>
          </template>
        </span>
        <span
          ref="descriptionRef"
          class="ef-file-upload__description"
          :class="{ 'is-disabled': inputDisabled, 'is-blank': descriptionBlank }"
        >
          <slot name="description"><template v-if="description">{{ description }}</template></slot>
        </span>
      </span>

      <!-- 拖到上面时的取景角：正在瞄准 -->
      <span v-if="dragging" aria-hidden="true" data-brackets="" class="ef-file-upload__brackets" />

      <!-- 真的文件输入框，看不见，铺满投放区：点哪儿都是它 -->
      <input
        ref="inputRef"
        :id="inputId"
        type="file"
        :name="name"
        :multiple="multiple"
        :accept="accept"
        :disabled="inputDisabled"
        :required="inputRequired"
        :aria-label="ariaLabel"
        :aria-invalid="inputInvalid || undefined"
        :aria-describedby="control.describedBy.value"
        title=""
        class="ef-file-upload__input"
        @change="onChange"
      />
    </div>

    <!-- 这一行是播报给读屏的状态区，元素本身要一直在 -->
    <div aria-live="polite" data-rejections>
      <p v-if="rejections.length > 0" class="ef-file-upload__rejections">
        <StatusDanger :size="16" class="ef-file-upload__rejections-icon" />
        <span class="ef-file-upload__rejections-text">
          {{ `${labels.rejected(rejections.length)}：${rejectionText}` }}
        </span>
      </p>
    </div>

    <ul
      v-if="entries.length > 0"
      ref="listRef"
      :aria-label="labels.list"
      :data-emptying="files.length === 0 ? '' : undefined"
      :class="['ef-file-upload__list', { 'is-emptying': files.length === 0 }]"
    >
      <li
        v-for="entry in entries"
        :key="entry.key"
        :ref="setRowRef(entry.key)"
        :data-leaving="entry.leaving ? '' : undefined"
        :class="[
          'ef-file-upload__row',
          { 'is-entering': addedKeys.has(entry.key) && !entry.leaving },
        ]"
        :aria-hidden="entry.leaving || undefined"
        :inert="entry.leaving || undefined"
      >
        <div class="ef-file-upload__row-inner">
          <FileRowContent :leaving="entry.leaving">
            <slot
              name="file"
              :file="entry.file"
              :index="indexOf(entry)"
              :remove="() => remove(indexOf(entry))"
            >
              <FileItem
                :name="entry.file.name"
                :size="entry.file.size"
                :disabled="inputDisabled"
                :remove-label="removeLabelText(entry.file.name)"
                removable
                @remove="remove(indexOf(entry))"
              />
            </slot>
          </FileRowContent>
        </div>
      </li>
    </ul>

    <span aria-live="polite" class="ef-file-upload__selected">
      {{ labels.selected(files.length) }}
    </span>
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-file-upload {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.5rem;
  color: var(--ef-ink);
}

/* --- 投放区 -------------------------------------------------------- */

.ef-file-upload__zone {
  position: relative;
  display: flex;
  align-items: center;
  border: 1px dashed var(--ef-line-strong);
  background: var(--ef-surface-sunken);
  transition:
    border-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring-within;
}

.ef-file-upload__zone--sm {
  min-height: 2.5rem;
  flex-wrap: wrap;
  column-gap: 0.75rem;
  padding: 0.5rem 0.75rem;
  font-size: var(--ef-text-sm);
  /* 参考的 text-sm 行高是 1.4；不写会继承全局 1.5 */
  line-height: var(--ef-text-sm--line-height);
}

.ef-file-upload__zone--md {
  gap: 0.75rem;
  padding: 1rem;
  font-size: var(--ef-text-base);
}

/* 悬停只属于能悬停的设备：触屏点按后不会把边框留在 ink-secondary */
@media (hover: hover) and (pointer: fine) {
  .ef-file-upload__zone:hover:not(.is-dragging, .is-disabled, .is-invalid) {
    border-color: var(--ef-ink-secondary);
  }
}

/* 错误线仍是虚线；拖入时由下面的实线 ink 盖过去 */
.ef-file-upload__zone.is-invalid { border-color: var(--ef-danger); }

.ef-file-upload__zone.is-disabled {
  cursor: not-allowed;
  border-color: var(--ef-line);
  color: var(--ef-ink-disabled);
}

/* 文件拖到上面：虚线变实线，优先级高过错误态和禁用态 */
.ef-file-upload__zone.is-dragging {
  border-style: solid;
  border-color: var(--ef-ink);
}

.ef-file-upload__icon {
  flex-shrink: 0;
  color: var(--ef-ink-secondary);
}

.ef-file-upload__icon.is-disabled { color: var(--ef-ink-disabled); }

.ef-file-upload__text {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.125rem;
}

.ef-file-upload__text--sm {
  flex: 1;
  flex-direction: row;
  /* 参考只写 gap-x-3：折行时行与行之间不再多 2px */
  row-gap: 0;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: 0.75rem;
}

.ef-file-upload__line { font-weight: 500; }

.ef-file-upload__browse {
  margin-left: 0.25rem;
  text-decoration: underline;
  text-underline-offset: 4px;
}

.ef-file-upload__description {
  font-size: var(--ef-text-sm);
  line-height: var(--ef-text-sm--line-height);
  color: var(--ef-ink-secondary);
}

.ef-file-upload__description:empty { display: none; }

/* 只有空白文本的插槽：:empty 不成立，显式折掉 */
.ef-file-upload__description.is-blank { display: none; }

.ef-file-upload__description.is-disabled { color: var(--ef-ink-disabled); }

/* 取景角画在投放区里面 6px 处；动画只动八段线的长度 */
.ef-file-upload__brackets {
  position: absolute;
  inset: 0.375rem;
  pointer-events: none;
  user-select: none;
  --bracket-offset: 0px;
  @include corner-brackets;

  &::after {
    animation: ef-bracket-in var(--ef-duration-fast) var(--ef-ease-exit) both;
  }

  @media (forced-colors: active) {
    display: none;
  }

  @media print {
    display: none;
  }
}

/* 禁用时让开：拖放事件要落到投放区上，由它拦下 */
.ef-file-upload__input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  cursor: inherit;
  opacity: 0;
  outline: none;

  &:disabled { pointer-events: none; }
}

/* --- 没收的文件 ---------------------------------------------------- */

.ef-file-upload__rejections {
  display: flex;
  align-items: flex-start;
  gap: 0.375rem;
  font-size: var(--ef-text-sm);
  line-height: var(--ef-text-sm--line-height);
  color: var(--ef-danger);
}

.ef-file-upload__rejections-icon {
  flex-shrink: 0;
  margin-top: 0.125rem;
}

.ef-file-upload__rejections-text {
  min-width: 0;
  overflow-wrap: anywhere;
}

/* --- 文件列表 ------------------------------------------------------ */

.ef-file-upload__list {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  transition: margin var(--ef-duration-fast) var(--ef-ease-standard);
}

/* 最后一行也在收了：列表和上面之间那 8px 跟着收 */
.ef-file-upload__list.is-emptying { margin-top: -0.5rem; }

.ef-file-upload__row {
  display: grid;
  grid-template-rows: 1fr;
  transition:
    grid-template-rows var(--ef-duration-fast) var(--ef-ease-standard),
    margin var(--ef-duration-fast) var(--ef-ease-standard),
    opacity var(--ef-duration-fast) var(--ef-ease-standard);
}

.ef-file-upload__row-inner {
  min-height: 0;
  min-width: 0;
}

/* 新加进来的那一行淡入 200ms */
.ef-file-upload__row.is-entering {
  animation: ef-fade-in var(--ef-duration-fast) var(--ef-ease-exit) both;
}

/* 走的那一行：高度收到 0、淡出，连它占的 4px 行距一起收 */
.ef-file-upload__row[data-leaving] {
  grid-template-rows: 0fr;
  margin-bottom: -0.25rem;
  opacity: 0;
}

.ef-file-upload__row[data-leaving] .ef-file-upload__row-inner {
  overflow-y: clip;
}

.ef-file-upload__selected { @include sr-only; }

@media (forced-colors: active) {
  .ef-file-upload__zone { border-color: CanvasText; }
  .ef-file-upload__zone.is-invalid { border-color: CanvasText; }
  .ef-file-upload__rejections { color: CanvasText; }
}
</style>
