/*
 * ContextMenu 的行为测试：右键打开、禁用交回浏览器、深色面板、页面/局部主题、
 * 触屏长按的 10px 抖动、每次打开的锚点偏移，以及子菜单跟随页面主题。
 */
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";
import ContextMenu from "./ContextMenu.vue";
import DropdownMenuItem from "./DropdownMenuItem.vue";
import DropdownMenuSeparator from "./DropdownMenuSeparator.vue";
import DropdownMenuSub from "./DropdownMenuSub.vue";

const mounted: ReturnType<typeof mount>[] = [];

function mountAttached(component: Parameters<typeof mount>[0], options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(component, { attachTo: document.body, ...options });
  mounted.push(wrapper);
  return wrapper;
}

function menu() {
  return document.querySelector<HTMLElement>(".ef-menu");
}

function submenu() {
  return document.querySelector<HTMLElement>(".ef-menu--sub");
}

function itemByText(text: string) {
  return [...document.querySelectorAll<HTMLElement>('[role^="menuitem"]')].find(
    (node) => node.textContent?.trim().startsWith(text),
  );
}

function press(element: Element, key: string) {
  element.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  );
}

function pointer(
  type: "pointerdown" | "pointermove" | "pointerup",
  init: PointerEventInit,
) {
  return new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    pointerId: 1,
    pointerType: "touch",
    isPrimary: true,
    ...init,
  });
}

/* 方向键打开子菜单：focus 之后发 →，和用户路径一致 */
async function openSubmenu(label: string) {
  const trigger = itemByText(label);
  expect(trigger).not.toBeUndefined();
  trigger?.focus();
  press(trigger!, "ArrowRight");
  await flushPromises();
}

const area = () => h("div", { "data-test": "area" }, "在这块区域上点右键");

afterEach(() => {
  vi.useRealTimers();
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  document.body.style.pointerEvents = "";
  delete document.documentElement.dataset.theme;
});

describe("ContextMenu", () => {
  it("右键区域打开菜单", async () => {
    const wrapper = mountAttached(ContextMenu, {
      slots: {
        trigger: area,
        default: () => [
          h(DropdownMenuItem, null, () => "复制链接"),
          h(DropdownMenuSeparator),
          h(DropdownMenuItem, { tone: "danger" }, () => "撤回"),
        ],
      },
    });

    expect(menu()).toBeNull();
    await wrapper.find('[data-test="area"]').trigger("contextmenu");
    await flushPromises();

    expect(menu()?.textContent).toContain("复制链接");
    expect(menu()?.textContent).toContain("撤回");
    expect(document.querySelector('[role="menuitem"]')).not.toBeNull();
  });

  it("disabled 时不拦右键，也不出菜单", async () => {
    const wrapper = mountAttached(ContextMenu, {
      props: { disabled: true },
      slots: {
        trigger: area,
        default: () => h(DropdownMenuItem, null, () => "复制链接"),
      },
    });

    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    wrapper.find('[data-test="area"]').element.dispatchEvent(event);
    await flushPromises();

    expect(event.defaultPrevented).toBe(false);
    expect(menu()).toBeNull();
  });

  it("strong 面板固定深色", async () => {
    mountAttached(ContextMenu, {
      props: { open: true, variant: "strong" },
      slots: {
        trigger: area,
        default: () => h(DropdownMenuItem, null, () => "复制链接"),
      },
    });

    await flushPromises();

    expect(menu()?.getAttribute("data-theme")).toBe("dark");
    expect(menu()?.getAttribute("data-variant")).toBe("strong");
  });

  it("页面主题不抄到面板，局部主题才写死", async () => {
    document.documentElement.dataset.theme = "dark";

    mountAttached(ContextMenu, {
      props: { open: true },
      slots: {
        trigger: area,
        default: () => h(DropdownMenuItem, null, () => "复制链接"),
      },
    });

    await flushPromises();

    /* 面板跟着 <html>，打开期间换主题不会留下旧值 */
    expect(menu()?.hasAttribute("data-theme")).toBe(false);
    document.documentElement.dataset.theme = "light";
    await flushPromises();
    expect(menu()?.hasAttribute("data-theme")).toBe(false);

    for (const wrapper of mounted.splice(0)) wrapper.unmount();
    document.body.innerHTML = "";

    mountAttached(ContextMenu, {
      props: { open: true },
      slots: {
        trigger: () =>
          h("div", { "data-test": "area", "data-theme": "dark" }, "这块区域"),
        default: () => h(DropdownMenuItem, null, () => "复制链接"),
      },
    });

    await flushPromises();

    expect(menu()?.getAttribute("data-theme")).toBe("dark");
  });

  it("触屏长按允许 10px 抖动，pointermove 仍到达触发区", async () => {
    vi.useFakeTimers();

    const wrapper = mountAttached(ContextMenu, {
      slots: {
        trigger: area,
        default: () => h(DropdownMenuItem, null, () => "复制链接"),
      },
    });
    const target = wrapper.find('[data-test="area"]').element;
    const moved = vi.fn();
    target.addEventListener("pointermove", moved);

    target.dispatchEvent(pointer("pointerdown", { clientX: 40, clientY: 40 }));
    target.dispatchEvent(pointer("pointermove", { clientX: 45, clientY: 44 }));

    /* 10px 内的抖动不能让区域里的拖拽 / 滑块收不到事件 */
    expect(moved).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(500);
    await nextTick();
    await vi.advanceTimersByTimeAsync(0);
    await nextTick();

    expect(menu()).not.toBeNull();
    expect(menu()?.getAttribute("data-side-offset")).toBe("5");
  });

  it("移动超过 10px 才取消长按", async () => {
    vi.useFakeTimers();

    const wrapper = mountAttached(ContextMenu, {
      slots: {
        trigger: area,
        default: () => h(DropdownMenuItem, null, () => "复制链接"),
      },
    });
    const target = wrapper.find('[data-test="area"]').element;

    target.dispatchEvent(pointer("pointerdown", { clientX: 40, clientY: 40 }));
    target.dispatchEvent(pointer("pointermove", { clientX: 55, clientY: 40 }));

    await vi.advanceTimersByTimeAsync(500);
    await nextTick();

    expect(menu()).toBeNull();
  });

  it("sideOffset 每次打开重新判断，触屏之后程序化打开回到 -5", async () => {
    vi.useFakeTimers();

    const wrapper = mountAttached(ContextMenu, {
      slots: {
        trigger: area,
        default: () => h(DropdownMenuItem, null, () => "复制链接"),
      },
    });
    const target = wrapper.find('[data-test="area"]').element;

    target.dispatchEvent(pointer("pointerdown", { clientX: 40, clientY: 40 }));
    target.dispatchEvent(pointer("pointermove", { clientX: 45, clientY: 42 }));

    await vi.advanceTimersByTimeAsync(500);
    await nextTick();
    await vi.advanceTimersByTimeAsync(0);
    await nextTick();

    expect(menu()?.getAttribute("data-side-offset")).toBe("5");

    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await vi.advanceTimersByTimeAsync(0);
    await nextTick();
    expect(menu()).toBeNull();

    /* 没有新的触屏按下，程序化打开必须用鼠标偏移，不能沿用上一次的 +5 */
    await (wrapper.setProps as (props: Record<string, unknown>) => Promise<void>)({
      open: true,
    });
    await nextTick();
    await vi.advanceTimersByTimeAsync(0);
    await nextTick();

    expect(menu()?.getAttribute("data-side-offset")).toBe("-5");
  });

  it("页面主题下子菜单不保留打开时的快照", async () => {
    mountAttached(ContextMenu, {
      props: { open: true },
      slots: {
        trigger: area,
        default: () =>
          h(DropdownMenuSub, { label: "改派到" }, () =>
            h(DropdownMenuItem, null, () => "北区"),
          ),
      },
    });
    await flushPromises();
    await openSubmenu("改派到");

    expect(submenu()).not.toBeNull();
    expect(submenu()?.hasAttribute("data-theme")).toBe(false);

    document.documentElement.dataset.theme = "dark";
    await flushPromises();

    /* 摘掉快照后它跟 <html> 走，打开期间换主题也一致 */
    expect(submenu()?.hasAttribute("data-theme")).toBe(false);
  });

  it("局部主题下子菜单保留写死的值", async () => {
    mountAttached(ContextMenu, {
      props: { open: true },
      slots: {
        trigger: () =>
          h("div", { "data-test": "area", "data-theme": "dark" }, "这块区域"),
        default: () =>
          h(DropdownMenuSub, { label: "改派到" }, () =>
            h(DropdownMenuItem, null, () => "北区"),
          ),
      },
    });
    await flushPromises();
    await openSubmenu("改派到");

    expect(submenu()?.getAttribute("data-theme")).toBe("dark");
  });

  it("禁用项不跟随指针高亮，点击不执行", async () => {
    const onClick = vi.fn();

    mountAttached(ContextMenu, {
      props: { open: true },
      slots: {
        trigger: area,
        default: () => [
          h(DropdownMenuItem, { disabled: true, onClick }, () => "移动到…"),
          h(DropdownMenuItem, null, () => "复制链接"),
        ],
      },
    });
    await flushPromises();

    const disabled = itemByText("移动到…")!;
    expect(disabled.getAttribute("aria-disabled")).toBe("true");

    disabled.dispatchEvent(
      new PointerEvent("pointermove", {
        bubbles: true,
        cancelable: true,
        pointerType: "mouse",
      }),
    );
    await flushPromises();

    expect(disabled.hasAttribute("data-highlighted")).toBe(false);
    expect(document.activeElement).not.toBe(disabled);

    disabled.click();
    await flushPromises();

    expect(onClick).not.toHaveBeenCalled();
    expect(menu()).not.toBeNull();
  });
});
