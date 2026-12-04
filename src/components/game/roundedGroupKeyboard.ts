/*
 * 圆角单选组的方向键边界。
 *
 * RoundedToggle / RoundedSwitch 都是“一组按钮、其中只有一个选中”：
 *   ArrowLeft / ArrowUp    上一个可用项
 *   ArrowRight / ArrowDown 下一个可用项
 *   Home / End             第一个 / 最后一个可用项
 * 到头会绕回另一端。调用方负责把焦点和值一起移过去。
 */
const KEYS = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
]);

export function roundedGroupTarget(
  event: KeyboardEvent,
  currentIndex: number,
  count: number,
  isEnabled: (index: number) => boolean,
): number | null {
  if (event.defaultPrevented || !KEYS.has(event.key)) return null;

  const enabled: number[] = [];
  for (let index = 0; index < count; index += 1) {
    if (isEnabled(index)) enabled.push(index);
  }
  if (!enabled.length) return null;

  event.preventDefault();
  if (event.key === "Home") return enabled[0]!;
  if (event.key === "End") return enabled[enabled.length - 1]!;

  const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
  const position = enabled.indexOf(currentIndex);
  if (position < 0) return enabled[0]!;
  return enabled[(position + step + enabled.length) % enabled.length]!;
}
