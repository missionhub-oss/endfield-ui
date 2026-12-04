<script lang="ts">
import type { Component } from "vue";

/* 上传状态：只是列出来 / 正在传 / 传完 / 失败。 */
export type FileItemStatus = "uploading" | "done" | "error";
</script>

<script setup lang="ts">
/*
 * 一个文件一行：扩展名、文件名、大小、状态、移除钮。
 * FileUpload 里每个文件默认渲染一行；也可以单独拿去列“已有的附件”。
 *
 * 用法：
 *   <FileItem name="交接单.pdf" :size="1536" />
 *   <FileItem name="现场.png" :size="327680" status="uploading" :progress="42" removable @remove="..." />
 *   <FileItem name="现场.png" status="done" removable @remove="..." />
 *   <FileItem
 *     name="全景.tiff"
 *     status="error"
 *     error="网络断了，没传完。"
 *     removable
 *     retryable
 *     @retry="..."
 *     @remove="..."
 *   />
 *   <FileItem name="交接单.pdf" href="/files/1" target="_blank" />
 *
 * 传了 removable 才有移除钮；传了 retryable 且在 error 状态时才多一个“重试”。
 * 文件名传 href 或 as 时变成链接。
 */
import { computed } from "vue";
import { Close } from "../../icons/Close";
import { StatusDanger } from "../../icons/StatusDanger";
import { StatusSuccess } from "../../icons/StatusSuccess";
import { fileExtension, formatFileSize } from "../../lib/file";
import Tag from "../display/Tag.vue";
import Progress from "../feedback/Progress.vue";

const props = withDefaults(
  defineProps<{
    /** 文件名。前面的扩展名标签是从它里面取的。 */
    name: string;
    /** 大小，字节。 */
    size?: number;
    /** 不传只是列出来；uploading 行底一条进度条；done 多一个成功图标；error 文件名下面一行说明。 */
    status?: FileItemStatus;
    /** uploading 时的进度，0 – 100。不传就是不确定进度。 */
    progress?: number;
    /** error 时的说明：写“怎么了、怎么办”。 */
    error?: string;
    /** 移除钮的可访问名称，默认“移除某某”。 */
    removeLabel?: string;
    /** “重试”两个字。 */
    retryLabel?: string;
    /** done 时读屏多听到的一句，默认“已上传”。 */
    doneLabel?: string;
    /** 进度条的可访问名称，默认“某某的上传进度”。 */
    progressLabel?: string;
    /** 传了文件名就是链接：已有的附件可以点开。 */
    href?: string;
    target?: string;
    rel?: string;
    /** 用这个元素代替 <a>（路由库的链接组件）。传了就按链接处理。 */
    as?: string | Component;
    disabled?: boolean;
    /** 传了右端就有移除钮。 */
    removable?: boolean;
    /** 传了、且是 error 时，多一个“重试”。 */
    retryable?: boolean;
  }>(),
  {
    status: undefined,
    retryLabel: "重试",
    doneLabel: "已上传",
    disabled: false,
    removable: false,
    retryable: false,
  },
);

const emit = defineEmits<{
  remove: [];
  retry: [];
}>();

const uploading = computed(() => props.status === "uploading");
const failed = computed(() => props.status === "error");
const isLink = computed(() => props.href !== undefined || props.as !== undefined);
const linkTag = computed(() => props.as ?? "a");

/* 上传中把大小的位置换成百分比；其余状态给格式化后的大小 */
const meta = computed<string | null>(() => {
  if (uploading.value && props.progress !== undefined) {
    return `${Math.round(Math.min(Math.max(props.progress, 0), 100))}%`;
  }
  if (!uploading.value && props.size !== undefined) {
    return formatFileSize(props.size);
  }
  return null;
});

const extension = computed(() => fileExtension(props.name) || "FILE");
const removeText = computed(() => props.removeLabel ?? `移除${props.name}`);
const progressText = computed(() => props.progressLabel ?? `${props.name}的上传进度`);
</script>

<template>
  <div
    :data-status="status"
    :class="['ef-file-item', { 'is-disabled': disabled }]"
  >
    <!-- 扩展名是装饰：文件名本身已经说清楚了 -->
    <Tag
      :variant="disabled ? 'muted' : 'inverse'"
      size="sm"
      aria-hidden="true"
      data-extension
      class="ef-file-item__extension"
    >
      {{ extension }}
    </Tag>

    <span class="ef-file-item__body">
      <component
        :is="linkTag"
        v-if="isLink"
        :href="href"
        :target="target"
        :rel="rel"
        :title="name"
        class="ef-file-item__link"
      >
        {{ name }}
      </component>
      <span v-else :title="name" class="ef-file-item__name">{{ name }}</span>

      <span v-if="failed" class="ef-file-item__error">
        <StatusDanger :size="12" class="ef-file-item__error-icon" />
        <span class="ef-file-item__error-text">
          <slot name="error"><template v-if="error">{{ error }}</template></slot>
        </span>
      </span>
    </span>

    <span v-if="meta !== null" data-meta class="ef-file-item__meta">{{ meta }}</span>

    <template v-if="status === 'done'">
      <StatusSuccess :size="16" class="ef-file-item__done" />
      <span class="ef-file-item__done-label">{{ doneLabel }}</span>
    </template>

    <button
      v-if="failed && retryable"
      type="button"
      :disabled="disabled"
      class="ef-file-item__retry"
      @click="emit('retry')"
    >
      {{ retryLabel }}
    </button>

    <button
      v-if="removable"
      type="button"
      data-file-remove
      :aria-label="removeText"
      :disabled="disabled"
      class="ef-file-item__remove"
      @click="emit('remove')"
    >
      <Close :size="14" />
    </button>

    <!-- 行底一条细进度条；不传 progress 就是不确定进度 -->
    <Progress
      v-if="uploading"
      size="sm"
      :value="progress"
      :aria-label="progressText"
      class="ef-file-item__progress"
    />
  </div>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

.ef-file-item {
  position: relative;
  display: flex;
  min-height: 2.5rem;
  align-items: center;
  gap: 0.75rem;
  padding-left: 0.5rem;
  background: var(--ef-surface-muted);
  font-size: var(--ef-text-sm);
  color: var(--ef-ink);
}

/* 没有移除钮时右边不用给按钮留位置 */
.ef-file-item:not(:has(.ef-file-item__remove)) { padding-right: 0.75rem; }

.ef-file-item.is-disabled { color: var(--ef-ink-disabled); }

.ef-file-item__extension {
  min-width: 2.5rem;
  justify-content: center;
  font-family: var(--ef-font-tech);
  font-weight: 700;
}

.ef-file-item.is-disabled .ef-file-item__extension { color: var(--ef-ink-disabled); }

.ef-file-item__body {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  padding-block: 0.375rem;
}

.ef-file-item__name,
.ef-file-item__link {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ef-file-item__link {
  text-decoration: underline;
  text-underline-offset: 4px;
  @include focus-ring;
}

.ef-file-item__error {
  display: flex;
  align-items: flex-start;
  gap: 0.25rem;
  font-size: var(--ef-text-xs);
  color: var(--ef-danger);
}

.ef-file-item__error-icon {
  flex-shrink: 0;
  margin-top: 0.125rem;
}

.ef-file-item__error-text {
  min-width: 0;
  overflow-wrap: anywhere;
}

/* 错误说明没给（也没有插槽）时，连图标那一行一起收掉 */
.ef-file-item__error:has(.ef-file-item__error-text:empty) { display: none; }

.ef-file-item__meta {
  flex-shrink: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
  @include tabular;
}

.ef-file-item.is-disabled .ef-file-item__meta { color: var(--ef-ink-disabled); }

.ef-file-item__done {
  flex-shrink: 0;
  color: var(--ef-success);
}

.ef-file-item__done-label { @include sr-only; }

.ef-file-item__retry {
  flex-shrink: 0;
  font-weight: 500;
  text-decoration: underline;
  text-underline-offset: 4px;
  @include focus-ring;
}

.ef-file-item__retry:disabled {
  cursor: not-allowed;
  color: var(--ef-ink-disabled);
}

/* 这一行和上下两行只隔 4px，焦点环画在里面，不被列表裁掉 */
.ef-file-item__remove {
  display: flex;
  width: 2rem;
  height: 2rem;
  flex-shrink: 0;
  align-self: center;
  align-items: center;
  justify-content: center;
  color: var(--ef-ink-secondary);
  transition: background-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring-inset;
}

.ef-file-item__remove:hover:not(:disabled) {
  background: var(--ef-line);
  color: var(--ef-ink);
}

.ef-file-item__remove:disabled {
  cursor: not-allowed;
  color: var(--ef-ink-disabled);
}

.ef-file-item__progress {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
}

@media (forced-colors: active) {
  .ef-file-item { border: 1px solid CanvasText; }
  .ef-file-item__error { color: CanvasText; }
  .ef-file-item__done { color: CanvasText; }
  .ef-file-item__remove:hover:not(:disabled) { outline: 1px solid ButtonText; }
}
</style>
