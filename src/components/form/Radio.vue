<script lang="ts">
/** 单选项。放在 RadioGroup 里时值由组管，单独用时自己给 name / checked。 */
export type RadioProps = {
  /** 这一项的值；组里用它判断选中。 */
  value: string;
  disabled?: boolean;
  /** 单独使用时的表单字段名；在组里跟随组。 */
  name?: string;
  /** 单独使用时的选中状态；在组里跟随组。 */
  checked?: boolean;
  /** 单独使用时的错误态；在组里跟随 Field。 */
  invalid?: boolean;
  /** 单独使用时是否必填；在组里跟随组。 */
  required?: boolean;
  id?: string;
};
</script>

<script setup lang="ts">
/*
 * 单选框：一个圆 + 右侧文字，整行都可以点。
 *
 * 用法：
 *   <RadioGroup v-model="precision">
 *     <Radio value="draft">草图</Radio>
 *     <Radio value="standard">标准</Radio>
 *   </RadioGroup>
 *
 *   <Radio value="a" name="solo" checked disabled>单独用</Radio>
 *
 * 不传文字时必须自己给 aria-label。
 */
import { computed, inject, useAttrs } from "vue";
import { useFieldControl } from "../../composables/useField";
import { RADIO_GROUP_KEY } from "./RadioGroup.vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<RadioProps>(), {
  disabled: undefined,
  required: undefined,
  invalid: undefined,
  checked: undefined,
});
const attrs = useAttrs();
const group = inject(RADIO_GROUP_KEY, null);

/* 单独用时读 Field；在组里时组已经并过 Field，优先级见下 */
const control = useFieldControl({
  id: props.id,
  disabled: props.disabled,
  required: props.required,
  invalid: props.invalid,
  describedBy: attrs["aria-describedby"] as string | undefined,
});

const inputAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});

/* 组里的 name / checked / required / invalid 覆盖单独写法；disabled 允许这一项自己关掉 */
const name = computed(() => group?.value.name ?? props.name);
const checked = computed(() =>
  group ? group.value.value === props.value : props.checked === true,
);
const disabled = computed(
  () => props.disabled ?? group?.value.disabled ?? control.disabled.value,
);
const required = computed(
  () => group?.value.required ?? control.required.value,
);
const invalid = computed(() => group?.value.invalid ?? control.invalid.value);

/* 选中时通知组；change 只在真正换项时触发，和原生单选一致 */
function onChange(event: Event) {
  if ((event.target as HTMLInputElement).checked) {
    group?.value.select(props.value);
  }
}
</script>

<template>
  <label
    class="ef-radio"
    :class="[$attrs.class, { 'is-disabled': disabled }]"
    :style="$attrs.style"
  >
    <span class="ef-radio__control">
      <span class="ef-radio__frame">
        <input
          v-bind="inputAttrs"
          :id="control.id.value"
          type="radio"
          class="ef-radio__input"
          :name="name"
          :value="value"
          :checked="checked"
          :disabled="disabled"
          :required="required"
          :aria-invalid="invalid || undefined"
          :aria-describedby="control.describedBy.value"
          @change="onChange"
        />
        <span aria-hidden="true" class="ef-radio__mark" />
      </span>
    </span>
    <span class="ef-radio__label"><slot /></span>
  </label>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 一整行：圆点和文字，点击文字也等于点击控件；高度不低于 40px */
.ef-radio {
  display: inline-flex;
  min-height: 2.5rem;
  align-items: flex-start;
  gap: 0.5rem;
  padding-block: 0.5rem;
  font-size: var(--ef-text-base);
  line-height: 1.6;
  color: var(--ef-ink);
}

.ef-radio.is-disabled {
  cursor: not-allowed;
  color: var(--ef-ink-disabled);
}

/* 定位盒高度等于一行文字，标签换行时圆点仍对齐第一行 */
.ef-radio__control {
  display: flex;
  height: 1lh;
  flex-shrink: 0;
  align-items: center;
}

.ef-radio__frame {
  position: relative;
  display: inline-flex;
  width: 1.25rem;
  height: 1.25rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
}

/* 圆：未选是凹陷底 + 2px 描边；已选是反转块。圆是直角库里的唯一例外 */
.ef-radio__input {
  width: 1.25rem;
  height: 1.25rem;
  flex-shrink: 0;
  appearance: none;
  border: 2px solid var(--ef-line-strong);
  border-radius: 50%;
  background: var(--ef-surface-sunken);
  transition: background-color var(--ef-duration-fast) var(--ef-ease-standard),
    border-color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring;
}
.ef-radio:hover .ef-radio__input:not(:disabled):not(:checked):not([aria-invalid="true"]) {
  border-color: var(--ef-ink-secondary);
}
.ef-radio__input:checked {
  border-color: var(--ef-surface-inverse);
  background: var(--ef-surface-inverse);
}
.ef-radio__input[aria-invalid="true"] {
  border-color: var(--ef-danger);
}
.ef-radio__input:disabled {
  cursor: not-allowed;
  border-color: var(--ef-ink-disabled);
  background: var(--ef-surface-sunken);
}

/* 圆点：默认透明，选中时淡入，和换底色同时走 */
.ef-radio__mark {
  position: absolute;
  inset: 0;
  width: 0.5rem;
  height: 0.5rem;
  margin: auto;
  border-radius: 50%;
  background: var(--ef-accent-ink-inverse);
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--ef-duration-fast) var(--ef-ease-standard);
}
.ef-radio__input:checked ~ .ef-radio__mark {
  opacity: 1;
}
.ef-radio.is-disabled .ef-radio__mark {
  background: var(--ef-ink-disabled);
}

.ef-radio__label {
  min-width: 0;
}
/* 没有文字时不留一个只有 gap 的空盒子（注释节点不算内容） */
.ef-radio__label:empty {
  display: none;
}

/* 菱形方案：圆缩成 14px 的菱形，不再画圆点，选中就是实心 */
:global([data-choice="diamond"] .ef-radio__input) {
  width: 0.875rem;
  height: 0.875rem;
  border-radius: 0;
  rotate: 45deg;
}
:global([data-choice="diamond"] .ef-radio__mark) {
  display: none;
}
:global([data-choice="diamond"] .ef-radio__input:checked:disabled) {
  border-color: var(--ef-ink-disabled);
  background: var(--ef-ink-disabled);
}

@media (forced-colors: active) {
  .ef-radio__input:checked {
    border-color: Highlight;
    background: Highlight;
  }
  .ef-radio__mark {
    background: HighlightText;
  }
  .ef-radio.is-disabled .ef-radio__mark {
    background: GrayText;
  }
  .ef-radio__input:disabled {
    border-color: GrayText;
    background: Canvas;
  }
  .ef-radio.is-disabled {
    color: GrayText;
  }
  :global([data-choice="diamond"] .ef-radio__input:checked:disabled) {
    border-color: GrayText;
    background: GrayText;
  }
}
</style>
