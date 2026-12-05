/*
 * 内部模块：Field 上下文的外部解析器，不对外导出。
 *
 * 每个 <ef-*> 是独立 Vue app，Field 的 provide 跨不过 app 边界。
 * 原生入口在 src/web-field.ts 里注册一个“沿宿主链找 ef-field”的解析器；
 * useFieldContext() 在 inject 失败时用它兜底。Vue 入口不注册，保持原行为。
 */
import type { ComputedRef } from "vue";
import type { FieldContext } from "./useField";

type FieldHostResolver = () => ComputedRef<FieldContext> | null;

let resolver: FieldHostResolver | null = null;

/** 由原生入口调用；传 null 可以卸掉。 */
export function setFieldHostResolver(next: FieldHostResolver | null): void {
  resolver = next;
}

/** useFieldContext() 的兜底入口；没注册解析器时返回 null。 */
export function resolveHostFieldContext(): ComputedRef<FieldContext> | null {
  return resolver?.() ?? null;
}
