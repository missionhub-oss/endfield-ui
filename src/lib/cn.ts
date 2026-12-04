/*
 * 把条件类名拼成一个字符串。
 *
 * 用法：
 *   cn("ef-button", size && `ef-button--${size}`, { "is-loading": loading })
 *   // "ef-button ef-button--md is-loading"
 *
 * 不引入 tailwind-merge：本库的类名是手写的 BEM，不存在“后一个覆盖前一个”
 * 的冲突，按顺序拼起来即可。
 */
export type ClassValue =
  | string
  | number
  | null
  | undefined
  | false
  | Record<string, boolean | null | undefined>
  | ClassValue[];

export function cn(...inputs: ClassValue[]): string {
  const classes: string[] = [];

  for (const input of inputs) {
    if (!input) continue;
    if (typeof input === "string" || typeof input === "number") {
      classes.push(String(input));
      continue;
    }
    if (Array.isArray(input)) {
      const nested = cn(...input);
      if (nested) classes.push(nested);
      continue;
    }
    for (const [name, on] of Object.entries(input)) {
      if (on) classes.push(name);
    }
  }

  return classes.join(" ");
}
