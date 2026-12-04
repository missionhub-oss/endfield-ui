<script lang="ts">
import type { ComputedRef, InjectionKey } from "vue";

/** 竖排（默认）或横排。 */
export type RadioGroupOrientation = "vertical" | "horizontal";

/** RadioGroup 通过 provide 交给 Radio 的状态。 */
export type RadioGroupContext = {
  name: string;
  value: string | undefined;
  select: (value: string) => void;
  disabled: boolean;
  required: boolean;
  invalid: boolean;
};

/** 注入键：Radio 读取所在的组；脱离组时返回 null。 */
export const RADIO_GROUP_KEY: InjectionKey<ComputedRef<RadioGroupContext>> =
  Symbol("ef-radio-group");

export type RadioGroupProps = {
  /** 受控的当前值。 */
  modelValue?: string;
  /** 非受控时的初始值。 */
  defaultValue?: string;
  /** 表单提交用的字段名；缺省自动生成。 */
  name?: string;
  disabled?: boolean;
  required?: boolean;
  orientation?: RadioGroupOrientation;
};
</script>

<script setup lang="ts">
/*
 * 单选组：原生 <input type="radio"> 共用同一个 name，方向键换值由浏览器负责。
 *
 * 用法：
 *   <RadioGroup v-model="precision">
 *     <Radio value="draft">草图</Radio>
 *     <Radio value="standard">标准</Radio>
 *     <Radio value="fine">精细</Radio>
 *   </RadioGroup>
 *
 *   <Field group label="测绘精度" help="只影响这台终端。">
 *     <RadioGroup v-model="precision">…</RadioGroup>
 *   </Field>
 *
 * 标签用 Field 包住它，或者自己传 aria-label。
 */
import { computed, nextTick, provide, ref, useId } from "vue";
import { useControllableState } from "../../composables/useControllableState";
import { useFieldContext } from "../../composables/useField";

const props = withDefaults(defineProps<RadioGroupProps>(), {
  orientation: "vertical",
  disabled: undefined,
  required: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: string];
  valueChange: [value: string];
}>();

const fieldRef = useFieldContext();
const field = computed(() => fieldRef?.value);

const autoName = useId();
const groupName = computed(() => props.name ?? autoName);
const groupEl = ref<HTMLDivElement>();

const [current, setCurrent] = useControllableState<string | undefined>({
  value: () => props.modelValue,
  defaultValue: props.defaultValue,
  onChange: (next) => {
    if (next === undefined) return;
    emit("update:modelValue", next);
    emit("valueChange", next);
  },
});

/* 再点当前项不重复通知：原生 change 只在换项时触发，这里再兜一层 */
function select(next: string) {
  if (next === current.value) return;
  setCurrent(next);
  // 受控但外部不更新时，原生单选已经被浏览器改过；下一拍拉回状态
  nextTick(syncRadios);
}

/* 把每个原生单选的 checked 对齐当前值；受控外部拒绝更新时也保持画面一致 */
function syncRadios() {
  const node = groupEl.value;
  if (!node) return;
  for (const input of node.querySelectorAll<HTMLInputElement>(
    'input[type="radio"]',
  )) {
    input.checked = input.value === current.value;
  }
}

/* Field 的禁用、必填、错误整体交给组；组自己的显式值优先 */
const disabled = computed(() => props.disabled ?? field.value?.disabled ?? false);
const required = computed(() => props.required ?? field.value?.required ?? false);
const invalid = computed(() => field.value?.invalid ?? false);

provide(
  RADIO_GROUP_KEY,
  computed<RadioGroupContext>(() => ({
    name: groupName.value,
    value: current.value,
    select,
    disabled: disabled.value,
    required: required.value,
    invalid: invalid.value,
  })),
);
</script>

<template>
  <div
    ref="groupEl"
    role="radiogroup"
    :aria-labelledby="field && !field.group ? field.labelId : undefined"
    :aria-describedby="field?.describedBy"
    :aria-invalid="invalid || undefined"
    :aria-required="required || undefined"
    :aria-disabled="disabled || undefined"
    :data-orientation="orientation"
    class="ef-radio-group"
    :class="`ef-radio-group--${orientation}`"
  >
    <slot />
  </div>
</template>

<style scoped lang="scss">
/* 竖排一列；横排自动换行，列间距 24px，和设计规范一致 */
.ef-radio-group {
  display: flex;
}

.ef-radio-group--vertical {
  flex-direction: column;
}

.ef-radio-group--horizontal {
  flex-wrap: wrap;
  column-gap: 1.5rem;
}
</style>
