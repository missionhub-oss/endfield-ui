/*
 * DropdownMenuCheckboxItem 的行为测试：勾选状态契约、空格切换、禁用点击、
 * closeOnClick，以及条目级方向键/Home/End 停在禁用项上的键盘序列。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { h, ref } from "vue";
import Button from "../action/Button.vue";
import ContextMenu from "./ContextMenu.vue";
import DropdownMenu from "./DropdownMenu.vue";
import DropdownMenuCheckboxItem from "./DropdownMenuCheckboxItem.vue";

const mounted: ReturnType<typeof mount>[] = [];

function mountAttached(
  component: Parameters<typeof mount>[0],
  options: Parameters<typeof mount>[1] = {},
) {
  const wrapper = mount(component, { attachTo: document.body, ...options });
  mounted.push(wrapper);
  return wrapper;
}

function menu() {
  return document.querySelector<HTMLElement>(".ef-menu");
}

function menuItems() {
  return [...document.querySelectorAll<HTMLElement>('[role="menuitemcheckbox"]')];
}

function press(element: HTMLElement, key: string) {
  element.dispatchEvent(
    new KeyboardEvent("keydown", {
      key,
      code: key === " " ? "Space" : undefined,
      bubbles: true,
      cancelable: true,
    }),
  );
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  document.body.style.pointerEvents = "";
});

describe("DropdownMenuCheckboxItem", () => {
  it("条目根输出 checked/unchecked 与 aria-checked，内层保留兼容标记", async () => {
    mountAttached(DropdownMenu, {
      props: { defaultOpen: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () => [
          h(DropdownMenuCheckboxItem, { defaultChecked: true }, () => "缩略图"),
          h(DropdownMenuCheckboxItem, null, () => "紧凑行距"),
        ],
      },
    });

    await flushPromises();

    const [checked, unchecked] = menuItems();
    expect(checked?.getAttribute("aria-checked")).toBe("true");
    expect(checked?.hasAttribute("data-checked")).toBe(true);
    expect(checked?.hasAttribute("data-unchecked")).toBe(false);
    expect(checked?.getAttribute("data-state")).toBe("checked");

    /* 定位盒与方块上的旧标记继续保留，消费者不用改选择器 */
    expect(checked?.querySelector(".ef-menu-item__check[data-checked]")).not.toBeNull();
    expect(checked?.querySelector(".ef-menu-item__check-box[data-checked]")).not.toBeNull();

    expect(unchecked?.getAttribute("aria-checked")).toBe("false");
    expect(unchecked?.hasAttribute("data-checked")).toBe(false);
    expect(unchecked?.hasAttribute("data-unchecked")).toBe(true);
    expect(unchecked?.getAttribute("data-state")).toBe("unchecked");
  });

  it("空格切换勾选，菜单默认不关", async () => {
    const checked = ref(false);
    mountAttached(DropdownMenu, {
      props: { defaultOpen: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () =>
          h(
            DropdownMenuCheckboxItem,
            {
              modelValue: checked.value,
              "onUpdate:modelValue": (next: boolean) => (checked.value = next),
            },
            () => "缩略图",
          ),
      },
    });

    await flushPromises();

    const item = menuItems()[0]!;
    item.focus();
    press(item, " ");
    await flushPromises();

    expect(checked.value).toBe(true);
    expect(item.getAttribute("aria-checked")).toBe("true");
    expect(item.hasAttribute("data-checked")).toBe(true);
    expect(menu()).not.toBeNull();
  });

  it("禁用项点击和空格都不切换，菜单也不关", async () => {
    const checked = ref(false);
    mountAttached(DropdownMenu, {
      props: { defaultOpen: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () =>
          h(
            DropdownMenuCheckboxItem,
            {
              modelValue: checked.value,
              "onUpdate:modelValue": (next: boolean) => (checked.value = next),
              disabled: true,
            },
            () => "按类别分组",
          ),
      },
    });

    await flushPromises();

    const item = menuItems()[0]!;
    expect(item.getAttribute("aria-disabled")).toBe("true");
    expect(item.hasAttribute("data-disabled")).toBe(true);

    item.click();
    await flushPromises();
    expect(checked.value).toBe(false);
    expect(menu()).not.toBeNull();

    item.focus();
    press(item, " ");
    await flushPromises();
    expect(checked.value).toBe(false);
    expect(menu()).not.toBeNull();
  });

  it("closeOnClick=true 时切换后关闭菜单", async () => {
    const checked = ref(false);
    mountAttached(DropdownMenu, {
      props: { defaultOpen: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () =>
          h(
            DropdownMenuCheckboxItem,
            {
              modelValue: checked.value,
              "onUpdate:modelValue": (next: boolean) => (checked.value = next),
              closeOnClick: true,
            },
            () => "缩略图",
          ),
      },
    });

    await flushPromises();

    menuItems()[0]?.click();
    await flushPromises();

    expect(checked.value).toBe(true);
    expect(menu()).toBeNull();
  });

  /*
   * ContextMenu 里没有面板级的键盘接管，这里能证明复选项自己的 onNavKeydown
   * 就能把焦点送到禁用项；DropdownMenu 的捕获层仍会先处理，行为一致。
   */
  it("方向键与 Home/End 停在禁用项上，并同步键盘高亮", async () => {
    mountAttached(ContextMenu, {
      props: { open: true },
      slots: {
        trigger: () => h("div", "区域"),
        default: () => [
          h(DropdownMenuCheckboxItem, { disabled: true }, () => "首项"),
          h(DropdownMenuCheckboxItem, null, () => "缩略图"),
          h(DropdownMenuCheckboxItem, null, () => "紧凑行距"),
          h(DropdownMenuCheckboxItem, { disabled: true }, () => "按类别分组"),
        ],
      },
    });

    await flushPromises();

    const items = menuItems();
    expect(items).toHaveLength(4);
    expect(items[0]?.hasAttribute("data-disabled")).toBe(true);
    expect(items[3]?.hasAttribute("data-disabled")).toBe(true);

    items[1]?.focus();
    await flushPromises();
    expect(items[1]?.hasAttribute("data-highlighted")).toBe(true);

    /* 普通相邻项仍交给 Reka */
    press(items[1]!, "ArrowDown");
    await flushPromises();
    expect(document.activeElement).toBe(items[2]);

    /* 下一项禁用：条目自己接管 */
    press(items[2]!, "ArrowDown");
    await flushPromises();
    expect(document.activeElement).toBe(items[3]);
    expect(items[3]?.hasAttribute("data-highlighted")).toBe(true);
    expect(items[2]?.hasAttribute("data-highlighted")).toBe(false);

    press(items[3]!, "Home");
    await flushPromises();
    expect(document.activeElement).toBe(items[0]);
    expect(items[0]?.hasAttribute("data-highlighted")).toBe(true);
    expect(items[3]?.hasAttribute("data-highlighted")).toBe(false);

    items[1]?.focus();
    press(items[1]!, "End");
    await flushPromises();
    expect(document.activeElement).toBe(items[3]);

    /* 当前项禁用时，继续往前后走也要由条目接管 */
    items[0]?.focus();
    press(items[0]!, "ArrowDown");
    await flushPromises();
    expect(document.activeElement).toBe(items[1]);

    items[1]?.focus();
    press(items[1]!, "ArrowUp");
    await flushPromises();
    expect(document.activeElement).toBe(items[0]);
  });
});
