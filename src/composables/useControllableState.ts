/*
 * 受控 / 非受控两种用法共用同一套组件代码。
 *
 * 调用示例（组件内部）：
 *   const [open, setOpen] = useControllableState({
 *     value: () => props.open,          // 父组件传了就是受控
 *     defaultValue: false,
 *     onChange: (next) => emit("update:open", next),
 *   })
 *
 * 父组件不传 `open` 时，组件自己记状态；传了就以父组件的值为准。
 */
import { computed, ref, watch, type Ref } from "vue";

export type ControllableOptions<T> = {
  /** 读取父组件传来的值；`undefined` 表示没传，组件自己管。 */
  value: () => T | undefined;
  /** 父组件没传时用的初始值。 */
  defaultValue: T;
  /** 值变化时通知父组件（通常是 emit("update:xxx")）。 */
  onChange?: (value: T) => void;
};

export function useControllableState<T>(
  options: ControllableOptions<T>,
): [Readonly<Ref<T>>, (next: T) => void] {
  const internal = ref(options.defaultValue) as Ref<T>;

  watch(options.value, (next) => {
    if (next !== undefined) internal.value = next;
  });

  const current = computed<T>(() => {
    const controlled = options.value();
    return controlled === undefined ? internal.value : controlled;
  });

  function set(next: T) {
    if (options.value() === undefined) internal.value = next;
    options.onChange?.(next);
  }

  return [current, set];
}
