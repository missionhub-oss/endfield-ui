/*
 * FlyoutBar 的行为测试：打开、横向方向键循环、点击关闭与禁用项。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h } from "vue";
import FlyoutBar from "./FlyoutBar.vue";
import FlyoutBarItem from "./FlyoutBarItem.vue";
import IconButton from "../action/IconButton.vue";

const mounted: ReturnType<typeof mount>[] = [];

function mountAttached(component: Parameters<typeof mount>[0], options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(component, { attachTo: document.body, ...options });
  mounted.push(wrapper);
  return wrapper;
}

function bar() {
  return document.querySelector<HTMLElement>(".ef-flyout");
}

function items() {
  return [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')];
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  document.body.style.pointerEvents = "";
});

describe("FlyoutBar", () => {
  it("受控打开时是一条横向菜单，项与禁用项都在", async () => {
    const wrapper = mountAttached(FlyoutBar, {
      props: { label: "分享", open: true, side: "right" },
      slots: {
        trigger: () => h(IconButton, { "aria-label": "分享" }, () => "S"),
        default: () => [
          h(FlyoutBarItem, { "aria-label": "复制链接" }, () => "L"),
          h(FlyoutBarItem, { "aria-label": "打印", disabled: true }, () => "P"),
        ],
      },
    });

    await flushPromises();

    expect(bar()?.getAttribute("role")).toBe("menu");
    expect(bar()?.getAttribute("aria-orientation")).toBe("horizontal");
    expect(bar()?.getAttribute("aria-label")).toBe("分享");
    expect(wrapper.find("button").attributes("aria-haspopup")).toBe("menu");
    expect(items()).toHaveLength(2);
    expect(items()[1]?.getAttribute("aria-disabled")).toBe("true");
  });

  it("点操作项通知关闭", async () => {
    const wrapper = mountAttached(FlyoutBar, {
      props: { label: "分享", open: true },
      slots: {
        trigger: () => h(IconButton, { "aria-label": "分享" }, () => "S"),
        default: () => h(FlyoutBarItem, { "aria-label": "复制链接" }, () => "L"),
      },
    });

    await flushPromises();
    items()[0]?.click();
    await flushPromises();

    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);
  });

  it("左右方向键在项之间循环", async () => {
    mountAttached(FlyoutBar, {
      props: { label: "分享", open: true },
      slots: {
        trigger: () => h(IconButton, { "aria-label": "分享" }, () => "S"),
        default: () => [
          h(FlyoutBarItem, { "aria-label": "复制链接" }, () => "L"),
          h(FlyoutBarItem, { "aria-label": "发邮件" }, () => "M"),
        ],
      },
    });

    await flushPromises();
    const [first, second] = items();
    first?.focus();
    first?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
    );
    await flushPromises();

    expect(document.activeElement).toBe(second);

    second?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
    );
    await flushPromises();

    expect(document.activeElement).toBe(first);
  });

  it("点击触发按钮打开，Esc 关闭", async () => {
    const wrapper = mountAttached(FlyoutBar, {
      props: { label: "分享" },
      slots: {
        trigger: () => h(IconButton, { "aria-label": "分享" }, () => "S"),
        default: () => h(FlyoutBarItem, { "aria-label": "复制链接" }, () => "L"),
      },
    });

    await wrapper.find("button").trigger("click");
    await flushPromises();
    expect(bar()).not.toBeNull();

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await flushPromises();

    expect(bar()).toBeNull();
  });

  it("按触发按钮的矩形贴在右侧，而不是落到视口左上角", async () => {
    const wrapper = mountAttached(FlyoutBar, {
      props: { label: "分享" },
      slots: {
        trigger: () => h(IconButton, { "aria-label": "分享" }, () => "S"),
        default: () => h(FlyoutBarItem, { "aria-label": "复制链接" }, () => "L"),
      },
    });

    const anchor = wrapper.get(".ef-flyout__anchor").element as HTMLElement;
    vi.spyOn(anchor, "getBoundingClientRect").mockReturnValue({
      top: 100,
      right: 200,
      left: 150,
      bottom: 140,
      width: 50,
      height: 40,
      x: 150,
      y: 100,
      toJSON: () => ({}),
    });

    await wrapper.find("button").trigger("click");
    await flushPromises();
    await flushPromises();

    expect(bar()?.style.top).toBe("120px");
    expect(bar()?.style.left).toBe("200px");
    expect(bar()?.style.height).toBe("40px");
  });
});
