/*
 * DropdownMenuItem 的行为测试：ARIA、禁用、链接、危险标记、方向键与空插槽。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h, type VNode } from "vue";
import DropdownMenu from "./DropdownMenu.vue";
import DropdownMenuItem from "./DropdownMenuItem.vue";
import Button from "../action/Button.vue";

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

/* 行尾的快捷键/计数也算在文字里，所以按前缀找 */
function itemByText(text: string) {
  return [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
    (node) => node.textContent?.trim().startsWith(text),
  );
}

/** 直接以打开状态挂载菜单，项由调用方给 */
async function openMenu(items: () => VNode | VNode[]) {
  mountAttached(DropdownMenu, {
    props: { defaultOpen: true },
    slots: {
      trigger: () => h(Button, null, () => "菜单"),
      default: items,
    },
  });
  await flushPromises();
}

function press(element: HTMLElement, key: string) {
  element.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  );
}

/*
 * 模拟 defineCustomElement：Vue 在创建实例时先调 vnode.ce、后跑 setup，
 * 这里把实例标成 isCE，setup 里读到的就是自定义元素路径。
 */
function asCustomElement(vnode: VNode): VNode {
  (vnode as VNode & { ce?: (instance: { isCE?: boolean }) => void }).ce = (
    instance,
  ) => {
    instance.isCE = true;
  };
  return vnode;
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  document.body.style.pointerEvents = "";
});

describe("DropdownMenuItem", () => {
  it("禁用项有 aria-disabled，危险项有 data-tone，空插槽不生成包裹节点", async () => {
    await openMenu(() => [
      h(DropdownMenuItem, { disabled: true }, () => "移动到…"),
      h(DropdownMenuItem, { tone: "danger" }, () => "销毁"),
      h(DropdownMenuItem, { end: 12 }, () => "未读"),
      h(DropdownMenuItem, null, {
        default: () => "复制一份",
        "icon-start": () => h("svg"),
      }),
    ]);

    const disabled = itemByText("移动到…")!;
    expect(disabled.getAttribute("aria-disabled")).toBe("true");
    expect(disabled.hasAttribute("data-disabled")).toBe(true);
    expect(disabled.querySelector(".ef-menu-item__icon")).toBeNull();
    expect(disabled.querySelector(".ef-menu-item__end")).toBeNull();

    expect(itemByText("销毁")!.getAttribute("data-tone")).toBe("danger");

    expect(itemByText("未读")!.querySelector(".ef-menu-item__end")?.textContent).toBe("12");

    const iconItem = itemByText("复制一份")!;
    expect(iconItem.querySelector(".ef-menu-item__icon")?.getAttribute("aria-hidden")).toBe(
      "true",
    );
    expect(iconItem.querySelector(".ef-menu-item__end")).toBeNull();
  });

  it("原生自定义元素读不到插槽时仍保留图标与行尾容器", async () => {
    await openMenu(() =>
      asCustomElement(h(DropdownMenuItem, null, () => "复制一份")),
    );

    /* 自定义元素把插槽编译成 <slot> 占位，容器留给样式里的 :empty 收口 */
    const item = itemByText("复制一份")!;
    expect(item.querySelector(".ef-menu-item__icon")).not.toBeNull();
    expect(item.querySelector(".ef-menu-item__end")).not.toBeNull();
  });

  it("禁用的操作项点了不执行，菜单也不关", async () => {
    const onClick = vi.fn();
    await openMenu(() =>
      h(DropdownMenuItem, { disabled: true, onClick }, () => "移动到…"),
    );

    itemByText("移动到…")!.click();
    await flushPromises();

    expect(onClick).not.toHaveBeenCalled();
    expect(menu()).not.toBeNull();
  });

  it("可用的操作项照常发出点击并关闭菜单", async () => {
    const onClick = vi.fn();
    await openMenu(() =>
      h(DropdownMenuItem, { onClick }, () => "复制一份"),
    );

    itemByText("复制一份")!.click();
    await flushPromises();

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(menu()).toBeNull();
  });

  it("链接项渲染成 a，带 href；disabled 对链接不生效", async () => {
    await openMenu(() => [
      h(DropdownMenuItem, { href: "#detail" }, () => "查看详情"),
      h(DropdownMenuItem, { href: "#delete", disabled: true }, () => "删除"),
    ]);

    const link = itemByText("查看详情")!;
    expect(link.tagName).toBe("A");
    expect(link.getAttribute("href")).toBe("#detail");
    expect(link.hasAttribute("aria-disabled")).toBe(false);

    /* 参考的 LinkItem 分支不传 disabled：链接始终可点 */
    const disabledLink = itemByText("删除")!;
    expect(disabledLink.tagName).toBe("A");
    expect(disabledLink.getAttribute("href")).toBe("#delete");
    expect(disabledLink.hasAttribute("data-disabled")).toBe(false);
  });

  it("方向键走到禁用项；在禁用项上回车不执行", async () => {
    const onClick = vi.fn();
    await openMenu(() => [
      h(DropdownMenuItem, null, () => "复制一份"),
      h(DropdownMenuItem, { disabled: true, onClick }, () => "移动到…"),
      h(DropdownMenuItem, null, () => "查看详情"),
    ]);

    const first = itemByText("复制一份")!;
    first.focus();
    press(first, "ArrowDown");
    await flushPromises();
    expect(document.activeElement?.textContent?.trim()).toBe("移动到…");

    const disabled = itemByText("移动到…")!;
    press(disabled, "ArrowDown");
    await flushPromises();
    expect(document.activeElement?.textContent?.trim()).toBe("查看详情");

    disabled.focus();
    press(disabled, "ArrowUp");
    await flushPromises();
    expect(document.activeElement?.textContent?.trim()).toBe("复制一份");

    disabled.focus();
    press(disabled, "Enter");
    await flushPromises();
    expect(onClick).not.toHaveBeenCalled();
    expect(menu()).not.toBeNull();
  });
});
