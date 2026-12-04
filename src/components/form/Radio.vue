<script lang="ts">
/** 单选项。放在 RadioGroup 里时值由组管，单独用时自己给 name / checked。 */
export type RadioProps = {
  /** 这一项的值；组里用它判断选中。 */
  value: string;
  disabled?: boolean;
  /** 单独使用时的表单字段名；在组里跟随组。 */
  name?: string;
  /** 受控的选中状态；在组里跟随组。 */
  checked?: boolean;
  /** 非受控时的初始选中，等同原生 input 的 defaultChecked。 */
  defaultChecked?: boolean;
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
import { computed, inject, ref, useAttrs } from "vue";
import { useFieldContext, useFieldControl } from "../../composables/useField";
import { RADIO_GROUP_KEY } from "./RadioGroup.vue";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<RadioProps>(), {
  disabled: undefined,
  required: undefined,
  invalid: undefined,
  checked: undefined,
  defaultChecked: undefined,
});
const attrs = useAttrs();
const group = inject(RADIO_GROUP_KEY, null);
const inputEl = ref<HTMLInputElement>();

/* 组里的 Field 关联挂在 radiogroup 上，每个选项不再重复一遍帮助 / 错误文字 */
const control = useFieldControl({
  id: props.id,
  disabled: props.disabled,
  required: props.required,
  invalid: props.invalid,
  describedBy: attrs["aria-describedby"] as string | undefined,
});

/* 原生 input 属性透传；class 给整行，style 跟参考一样落到 input */
const inputAttrs = computed(() => {
  const {
    class: _class,
    "aria-invalid": _invalid,
    "aria-describedby": _described,
    ...rest
  } = attrs;
  return rest;
});

/* 原生 aria-invalid="true" 也要能画出错误边，不能只认 invalid prop */
const nativeInvalid = computed<boolean | undefined>(() => {
  const raw = attrs["aria-invalid"];
  if (raw === "" || raw === "true" || raw === true) return true;
  if (raw === "false" || raw === false) return false;
  return undefined;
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
const field = useFieldContext();
const invalid = computed<boolean | undefined>(() => {
  if (group) return group.value.invalid || undefined;
  if (props.invalid !== undefined) return props.invalid;
  if (nativeInvalid.value !== undefined) return nativeInvalid.value;
  return field?.value.invalid || undefined;
});

/* aria-invalid 只接受 "true" / "false"；无效值不挂属性 */
const invalidAttr = computed<"true" | "false" | undefined>(() => {
  if (invalid.value === undefined) return undefined;
  return invalid.value ? "true" : "false";
});

/* 受控写 checked；非受控交给原生 defaultChecked，避免 false 把初始选中冲掉 */
const checkedAttrs = computed<{ checked?: boolean; defaultChecked?: boolean }>(
  () => {
    if (group || props.checked !== undefined) return { checked: checked.value };
    if (props.defaultChecked !== undefined) {
      return { defaultChecked: props.defaultChecked };
    }
    return {};
  },
);

/* 透传属性和选中状态合成一次绑定，模板里不能写两个无参数 v-bind */
const inputBindings = computed(() => ({
  ...inputAttrs.value,
  ...checkedAttrs.value,
}));

const controlId = computed(() => (group ? props.id : control.id.value));
const describedBy = computed(() =>
  group
    ? (attrs["aria-describedby"] as string | undefined)
    : control.describedBy.value,
);

/* 父组件拿到的 ref 直接对着原生 input，可以 focus / 读写 checked */
defineExpose({
  input: inputEl,
  focus: () => inputEl.value?.focus(),
  blur: () => inputEl.value?.blur(),
});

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
  >
    <span class="ef-radio__control">
      <span class="ef-radio__frame">
        <input
          ref="inputEl"
          v-bind="inputBindings"
          :id="controlId"
          type="radio"
          class="ef-radio__input"
          :name="name"
          :value="value"
          :disabled="disabled"
          :required="required"
          :aria-invalid="invalidAttr"
          :aria-describedby="describedBy"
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
    border-color var(--ef-duration-fast) var(--ef-ease-standard),
    outline-color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring;
}
@media (hover: hover) {
  .ef-radio:hover
    .ef-radio__input:not(:disabled):not(:checked):not([aria-invalid="true"]) {
    border-color: var(--ef-ink-secondary);
  }
}
.ef-radio__input:checked {
  border-color: var(--ef-surface-inverse);
  background: var(--ef-surface-inverse);
}
.ef-radio__input:disabled {
  cursor: not-allowed;
  border-color: var(--ef-ink-disabled);
  background: var(--ef-surface-sunken);
}
/* 错误边写在禁用之后：禁用 + 错误同时存在时参考仍保留红色描边 */
.ef-radio__input[aria-invalid="true"] {
  border-color: var(--ef-danger);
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
