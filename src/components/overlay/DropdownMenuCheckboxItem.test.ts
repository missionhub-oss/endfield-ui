/*
 * DropdownMenuCheckboxItem 的行为测试：勾选状态契约、空格/回车切换、禁用点击与空格、
 * closeOnClick、禁用项指针悬停、行尾生成条件，以及条目级方向键/Home/End 序列。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h, ref } from "vue";
import Button from "../action/Button.vue";
import ContextMenu from "./ContextMenu.vue";
import DropdownMenu from "./DropdownMenu.vue";
import DropdownMenuCheckboxItem from "./DropdownMenuCheckboxItem.vue";

const mounted: ReturnType<typeof mount>[] = [];

/* vitest 配了 css:false，组件样式不会进 jsdom；直接读 SFC 做契约检查 */
const sfc = readFileSync(
  resolve(process.cwd(), "src/components/overlay/DropdownMenuCheckboxItem.vue"),
  "utf8",
);
const style = sfc.slice(sfc.indexOf("<style"), sfc.lastIndexOf("</style>"));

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

function hover(element: HTMLElement) {
  element.dispatchEvent(
    new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse" }),
  );
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  document.body.style.pointerEvents = "";
});

describe("DropdownMenuCheckboxItem", () => {
  it("条目根输出 checked/unchecked 与 aria-checked，内层只留定位盒一份标记", async () => {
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
    expect(checked?.getAttribute("data-checked")).toBe("");
    expect(checked?.hasAttribute("data-unchecked")).toBe(false);
    expect(checked?.getAttribute("data-state")).toBe("checked");

    /*
     * 参考里条目内一共两份 data-checked：根节点由状态映射写，定位盒由 MenuCheck 写。
     * 内层方格不再重复，否则消费者按参考计数会多命中一个节点。
     */
    expect(checked?.querySelectorAll("[data-checked]")).toHaveLength(1);
    expect(checked?.querySelector(".ef-menu-item__check[data-checked]")).not.toBeNull();
    expect(checked?.querySelector(".ef-menu-item__check-box[data-checked]")).toBeNull();

    expect(unchecked?.getAttribute("aria-checked")).toBe("false");
    expect(unchecked?.hasAttribute("data-checked")).toBe(false);
    expect(unchecked?.hasAttribute("data-unchecked")).toBe(true);
    expect(unchecked?.getAttribute("data-state")).toBe("unchecked");
  });

  it("空格与回车都切换勾选，菜单默认不关", async () => {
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

    press(item, "Enter");
    await flushPromises();
    expect(checked.value).toBe(false);
    expect(menu()).not.toBeNull();
  });

  it("禁用项点击、空格与回车都不切换，也不滚动菜单", async () => {
    const checked = ref(false);
    const externalClick = vi.fn();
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
              onClick: externalClick,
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
    /* 使用方绑在禁用项上的 @click 也不能发 */
    expect(externalClick).not.toHaveBeenCalled();
    expect(menu()).not.toBeNull();

    item.focus();
    const space = new KeyboardEvent("keydown", {
      key: " ",
      bubbles: true,
      cancelable: true,
    });
    item.dispatchEvent(space);
    await flushPromises();
    expect(space.defaultPrevented).toBe(true);
    expect(checked.value).toBe(false);
    expect(menu()).not.toBeNull();
  });

  it("禁用项指针悬停得到同一块高亮底", async () => {
    mountAttached(DropdownMenu, {
      props: { defaultOpen: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () => [
          h(DropdownMenuCheckboxItem, null, () => "缩略图"),
          h(DropdownMenuCheckboxItem, { disabled: true }, () => "按类别分组"),
        ],
      },
    });

    await flushPromises();

    const [enabled, disabled] = menuItems();
    hover(enabled!);
    await flushPromises();
    expect(enabled?.hasAttribute("data-highlighted")).toBe(true);

    hover(disabled!);
    await flushPromises();
    /* Reka 会把焦点交回面板；高亮跟着指针走到禁用行 */
    expect(disabled?.hasAttribute("data-highlighted")).toBe(true);
    expect(enabled?.hasAttribute("data-highlighted")).toBe(false);

    disabled!.dispatchEvent(new PointerEvent("pointerleave", { bubbles: true }));
    await flushPromises();
    expect(disabled?.hasAttribute("data-highlighted")).toBe(false);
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

  it("只有 end 有内容才生成行尾节点，0 也照常显示", async () => {
    mountAttached(DropdownMenu, {
      props: { defaultOpen: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () => [
          h(DropdownMenuCheckboxItem, null, () => "缩略图"),
          h(DropdownMenuCheckboxItem, { end: 0 }, () => "紧凑行距"),
          h(DropdownMenuCheckboxItem, { end: 12 }, () => "按类别分组"),
        ],
      },
    });

    await flushPromises();

    const item = (text: string) =>
      menuItems().find((node) => node.textContent?.trim().startsWith(text));
    expect(item("缩略图")?.querySelector(".ef-menu-item__end")).toBeNull();
    expect(item("紧凑行距")?.querySelector(".ef-menu-item__end")?.textContent?.trim()).toBe("0");
    expect(item("按类别分组")?.querySelector(".ef-menu-item__end")?.textContent?.trim()).toBe("12");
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

  it("样式契约：不再写 width:100%，菱形已选在高对比下回到 Highlight", () => {
    /* 基础排版的 :where 已经让根 span 撑满；单独的宽度类才能被消费者覆盖 */
    expect(style).not.toContain(".ef-menu-item--check {");
    expect(style).not.toMatch(/(^|\n)\s*width:\s*100%/);

    /* 行尾行高与参考 text-xs 一致 */
    expect(style).toContain("line-height: 1.25");

    /* 菱形规则之后必须补回 forced-colors，否则系统色被 surface-inverse 盖掉 */
    const diamond = style.indexOf('[data-choice="diamond"] .ef-menu-item__check[data-checked]');
    const forced = style.indexOf("@media (forced-colors: active)");
    expect(diamond).toBeGreaterThan(-1);
    expect(forced).toBeGreaterThan(diamond);
    const block = style.slice(forced, style.indexOf("}", style.indexOf("Highlight", forced)));
    expect(block).toContain("background: Highlight");
    expect(block).toContain("border-color: Highlight");
  });
});
