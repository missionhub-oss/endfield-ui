/*
 * 表单字段的上下文：Field 提供，Input / Textarea / Select / Checkbox 等读取。
 *
 * 作用：把标签、帮助文字、错误态、禁用、必填从 Field 自动接到控件上，
 * 使用方不用手写 id 和 aria-describedby，也不会漏。
 *
 * 组件内部：
 *   const field = useFieldControl({ id: props.id, invalid: props.invalid })
 *   field.id / field.invalid / field.describedBy
 */
import { computed, inject, provide, type ComputedRef, type InjectionKey } from "vue";
import { resolveHostFieldContext } from "./fieldHost";

export type FieldContext = {
  /** 单个控件的 id；group 字段里有多个控件，不提供。 */
  controlId: string | undefined;
  labelId: string;
  describedBy: string | undefined;
  invalid: boolean;
  disabled: boolean;
  required: boolean;
  group: boolean;
};

export const FIELD_KEY: InjectionKey<ComputedRef<FieldContext>> = Symbol("ef-field");

/** 在 Field 里提供上下文；只由 Field 组件调用。 */
export function provideField(context: ComputedRef<FieldContext>) {
  provide(FIELD_KEY, context);
}

/** 读取所在 Field 的状态；不在 Field 里时返回 null。 */
export function useFieldContext(): ComputedRef<FieldContext> | null {
  const injected = inject(FIELD_KEY, null);
  if (injected) return injected;
  /* 原生自定义元素里 provide 跨不过 app；web 入口会挂宿主链 resolver */
  return resolveHostFieldContext();
}

type LocalControl = {
  id?: string;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  describedBy?: string;
};

/**
 * 把 Field 的状态并进控件自己的属性；控件上显式传的值优先。
 * 返回一组 computed，模板里直接写 `control.id` 即可（Vue 会自动解包）。
 */
export function useFieldControl(local: LocalControl) {
  const field = useFieldContext();

  return {
    id: computed(() => local.id ?? field?.value.controlId),
    disabled: computed(() => local.disabled ?? field?.value.disabled ?? false),
    required: computed(() => local.required ?? field?.value.required ?? false),
    invalid: computed(() => local.invalid ?? field?.value.invalid ?? false),
    describedBy: computed(() => {
      const list = [local.describedBy, field?.value.describedBy].filter(Boolean);
      return list.join(" ") || undefined;
    }),
  };
}
