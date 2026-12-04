/*
 * FlyoutBar 的行为测试：打开、横向方向键循环、点击关闭与禁用项。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";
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

function press(element: HTMLElement | undefined, key: string) {
  element?.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  );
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
    expect(items()[0]?.getAttribute("aria-label")).toBe("复制链接");
    expect(items()[1]?.getAttribute("aria-disabled")).toBe("true");
    /* 禁用项仍要能被方向键和初始焦点到达，不能落原生 disabled */
    expect(items()[1]?.hasAttribute("disabled")).toBe(false);
  });

  it("打开时第一项禁用也先聚焦它", async () => {
    mountAttached(FlyoutBar, {
      props: { label: "分享", open: true },
      slots: {
        trigger: () => h(IconButton, { "aria-label": "分享" }, () => "S"),
        default: () => [
          h(FlyoutBarItem, { "aria-label": "打印", disabled: true }, () => "P"),
          h(FlyoutBarItem, { "aria-label": "复制链接" }, () => "L"),
        ],
      },
    });

    await flushPromises();
    await flushPromises();

    expect(document.activeElement).toBe(items()[0]);
  });

  it("全部禁用时打开仍能聚焦第一项", async () => {
    mountAttached(FlyoutBar, {
      props: { label: "分享", open: true },
      slots: {
        trigger: () => h(IconButton, { "aria-label": "分享" }, () => "S"),
        default: () => [
          h(FlyoutBarItem, { "aria-label": "打印", disabled: true }, () => "P"),
          h(FlyoutBarItem, { "aria-label": "另存", disabled: true }, () => "D"),
        ],
      },
    });

    await flushPromises();
    await flushPromises();

    expect(document.activeElement).toBe(items()[0]);
  });

  it("点操作项通知关闭，消费者的 @click 也会执行", async () => {
    const onClick = vi.fn();
    const wrapper = mountAttached(FlyoutBar, {
      props: { label: "分享", open: true },
      slots: {
        trigger: () => h(IconButton, { "aria-label": "分享" }, () => "S"),
        default: () =>
          h(FlyoutBarItem, { "aria-label": "复制链接", onClick }, () => "L"),
      },
    });

    await flushPromises();
    items()[0]?.click();
    await flushPromises();

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);
  });

  it("禁用项点击不触发选择，也不执行消费者的 @click", async () => {
    const onClick = vi.fn();
    const wrapper = mountAttached(FlyoutBar, {
      props: { label: "分享", open: true },
      slots: {
        trigger: () => h(IconButton, { "aria-label": "分享" }, () => "S"),
        default: () =>
          h(FlyoutBarItem, { "aria-label": "打印", disabled: true, onClick }, () => "P"),
      },
    });

    await flushPromises();
    items()[0]?.click();
    await flushPromises();

    expect(onClick).not.toHaveBeenCalled();
    expect(wrapper.emitted("update:open")).toBeUndefined();
  });

  it("禁用的自定义链接项点击不执行内部或消费者的回调", async () => {
    const internalClick = vi.fn();
    const onClick = vi.fn();
    const CustomLink = defineComponent({
      name: "CustomLink",
      setup(_, { slots }) {
        return () =>
          h("a", { href: "#detail", onClick: internalClick }, slots.default?.());
      },
    });

    mountAttached(FlyoutBar, {
      props: { label: "分享", open: true },
      slots: {
        trigger: () => h(IconButton, { "aria-label": "分享" }, () => "S"),
        default: () =>
          h(
            FlyoutBarItem,
            { "aria-label": "打开详情", as: CustomLink, disabled: true, onClick },
            () => "D",
          ),
      },
    });

    await flushPromises();
    const event = new MouseEvent("click", { bubbles: true, cancelable: true });
    items()[0]?.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(internalClick).not.toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();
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

  it("左右方向键会停在禁用项上", async () => {
    mountAttached(FlyoutBar, {
      props: { label: "分享", open: true },
      slots: {
        trigger: () => h(IconButton, { "aria-label": "分享" }, () => "S"),
        default: () => [
          h(FlyoutBarItem, { "aria-label": "复制链接" }, () => "L"),
          h(FlyoutBarItem, { "aria-label": "打印", disabled: true }, () => "P"),
          h(FlyoutBarItem, { "aria-label": "发邮件" }, () => "M"),
        ],
      },
    });

    await flushPromises();
    const [first, disabled, last] = items();
    first?.focus();
    press(first, "ArrowRight");
    await flushPromises();

    expect(document.activeElement).toBe(disabled);

    press(disabled, "ArrowRight");
    await flushPromises();

    expect(document.activeElement).toBe(last);

    press(last, "ArrowLeft");
    await flushPromises();

    expect(document.activeElement).toBe(disabled);
  });

  it("空格不算首字检索，随后的首字仍能跳转", async () => {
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
    press(first, " ");

    expect(document.activeElement).toBe(first);

    press(first, "发");
    await flushPromises();

    expect(document.activeElement).toBe(second);
  });

  it("首字检索也能跳到禁用项", async () => {
    mountAttached(FlyoutBar, {
      props: { label: "分享", open: true },
      slots: {
        trigger: () => h(IconButton, { "aria-label": "分享" }, () => "S"),
        default: () => [
          h(FlyoutBarItem, { "aria-label": "复制链接" }, () => "L"),
          h(FlyoutBarItem, { "aria-label": "打印", disabled: true }, () => "P"),
        ],
      },
    });

    await flushPromises();
    const [first, disabled] = items();
    first?.focus();
    press(first, "打");
    await flushPromises();

    expect(document.activeElement).toBe(disabled);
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
