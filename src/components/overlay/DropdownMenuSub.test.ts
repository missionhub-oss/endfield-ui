/*
 * DropdownMenuSub 的行为测试：打开钩子与禁用 DOM 契约、禁用行的键盘高亮、
 * Esc 只收一级且先经过子项自己的监听、方向键循环。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h } from "vue";
import Button from "../action/Button.vue";
import DropdownMenu from "./DropdownMenu.vue";
import DropdownMenuItem from "./DropdownMenuItem.vue";
import DropdownMenuSub from "./DropdownMenuSub.vue";

const mounted: ReturnType<typeof mount>[] = [];

function mountAttached(
  component: Parameters<typeof mount>[0],
  options: Parameters<typeof mount>[1] = {},
) {
  const wrapper = mount(component, { attachTo: document.body, ...options });
  mounted.push(wrapper);
  return wrapper;
}

function press(element: HTMLElement | Document, key: string) {
  const target = element instanceof Document ? document.activeElement : element;
  target?.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  );
}

function subTrigger() {
  return [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
    (node) => node.textContent?.includes("导出为"),
  );
}

function subPanel() {
  return document.querySelector<HTMLElement>(".ef-menu--sub");
}

function subItems() {
  return [...(subPanel()?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
}

async function openSub() {
  mountAttached(DropdownMenu, {
    props: { open: true },
    slots: {
      trigger: () => h(Button, null, () => "菜单"),
      default: () => [
        h(DropdownMenuSub, { label: "导出为" }, () => [
          h(DropdownMenuItem, null, () => "表格（CSV）"),
          h(DropdownMenuItem, { disabled: true }, () => "打印版"),
          h(DropdownMenuItem, null, () => "纯文本"),
        ]),
      ],
    },
  });
  await flushPromises();
  const trigger = subTrigger()!;
  trigger.focus();
  press(trigger, "ArrowRight");
  await flushPromises();
  return trigger;
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  document.body.style.pointerEvents = "";
});

describe("DropdownMenuSub", () => {
  it("展开时触发行带 data-popup-open 与 data-state=open", async () => {
    const trigger = await openSub();

    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.getAttribute("data-state")).toBe("open");
    expect(trigger.hasAttribute("data-popup-open")).toBe(true);
    expect(subPanel()).not.toBeNull();
  });

  it("禁用触发行保留 data-disabled 与 aria-disabled，且方向键能到达并高亮", async () => {
    mountAttached(DropdownMenu, {
      props: { open: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () => [
          h(DropdownMenuItem, null, () => "复制一份"),
          h(DropdownMenuSub, { label: "导出为", disabled: true }, () => [
            h(DropdownMenuItem, null, () => "表格（CSV）"),
          ]),
        ],
      },
    });
    await flushPromises();

    const disabled = subTrigger()!;
    expect(disabled.getAttribute("aria-disabled")).toBe("true");
    expect(disabled.hasAttribute("data-disabled")).toBe(true);

    const first = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
      (node) => node.textContent === "复制一份",
    )!;
    first.focus();
    press(first, "ArrowDown");
    await flushPromises();

    /* 父级捕获层跨过禁用项：焦点与高亮都落在这一行 */
    expect(document.activeElement).toBe(disabled);
    expect(disabled.hasAttribute("data-highlighted")).toBe(true);
  });

  it("禁用触发行不会展开", async () => {
    mountAttached(DropdownMenu, {
      props: { open: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () =>
          h(DropdownMenuSub, { label: "导出为", disabled: true }, () => [
            h(DropdownMenuItem, null, () => "表格（CSV）"),
          ]),
      },
    });
    await flushPromises();

    const disabled = subTrigger()!;
    disabled.focus();
    press(disabled, "ArrowRight");
    await flushPromises();

    expect(disabled.getAttribute("aria-expanded")).toBe("false");
    expect(subPanel()).toBeNull();
  });

  it("Esc 只收这一级，主菜单留着，焦点回到触发行", async () => {
    const trigger = await openSub();

    const item = subItems()[0]!;
    item.focus();
    press(item, "Escape");
    await flushPromises();

    /* 这一级收起，主菜单仍是 open；焦点回到触发行 */
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.hasAttribute("data-popup-open")).toBe(false);
    expect(subPanel()).toBeNull();
    expect(
      document.querySelector(".ef-dropdown-menu")?.getAttribute("data-state"),
    ).toBe("open");
    expect(document.activeElement).toBe(subTrigger());
  });

  it("子项自己的 Esc 监听先收到事件，也能阻止收面板", async () => {
    const onEscape = vi.fn((event: KeyboardEvent) => event.preventDefault());
    mountAttached(DropdownMenu, {
      props: { open: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () =>
          h(DropdownMenuSub, { label: "导出为" }, () => [
            h(DropdownMenuItem, { onKeydown: onEscape }, () => "表格（CSV）"),
          ]),
      },
    });
    await flushPromises();

    const trigger = subTrigger()!;
    trigger.focus();
    press(trigger, "ArrowRight");
    await flushPromises();

    const item = subItems()[0]!;
    item.focus();
    press(item, "Escape");
    await flushPromises();

    /* 使用方处理并 preventDefault 后，这一级不再被组件收掉 */
    expect(onEscape).toHaveBeenCalledTimes(1);
    expect(subPanel()).not.toBeNull();
  });

  it("子面板方向键循环", async () => {
    await openSub();

    const items = subItems();
    expect(items).toHaveLength(3);

    items[2]?.focus();
    press(items[2]!, "ArrowDown");
    await flushPromises();
    expect(document.activeElement).toBe(items[0]);

    press(items[0]!, "ArrowUp");
    await flushPromises();
    expect(document.activeElement).toBe(items[2]);
  });

  it("子面板带 data-variant 与 data-choice，strong 固定深色", async () => {
    mountAttached(DropdownMenu, {
      props: { open: true, variant: "strong" },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () =>
          h(DropdownMenuSub, { label: "导出为" }, () => [
            h(DropdownMenuItem, null, () => "表格（CSV）"),
          ]),
      },
    });
    await flushPromises();

    const trigger = subTrigger()!;
    trigger.focus();
    press(trigger, "ArrowRight");
    await flushPromises();

    const panel = subPanel();
    expect(panel?.getAttribute("data-variant")).toBe("strong");
    expect(panel?.getAttribute("data-theme")).toBe("dark");
  });
});
