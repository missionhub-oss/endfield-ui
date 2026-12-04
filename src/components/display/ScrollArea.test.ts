/*
 * ScrollArea 的行为测试：外框/可视区属性分流、滚动元素回调、溢出时才成为区域。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { h, nextTick } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import ScrollArea from "./ScrollArea.vue";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ScrollArea", () => {
  it("class 给外框，其余属性给可视区", async () => {
    const wrapper = mount(ScrollArea, {
      props: { "aria-label": "值守日志" },
      attrs: { class: "h-56", id: "log-viewport", "data-kind": "demo" },
      slots: { default: () => h("p", "日志") },
    });
    await nextTick();

    expect(wrapper.classes()).toContain("h-56");
    expect(wrapper.attributes("data-orientation")).toBe("vertical");

    const viewport = wrapper.get("[data-reka-scroll-area-viewport]");
    expect(viewport.attributes("id")).toBe("log-viewport");
    expect(viewport.attributes("data-kind")).toBe("demo");
    // jsdom 里没有溢出：不占 Tab 停靠点，也没有区域名称
    expect(viewport.attributes("tabindex")).toBe("-1");
    expect(viewport.attributes("role")).toBeUndefined();

    wrapper.unmount();
  });

  it("viewportRef 拿到真正在滚的元素", async () => {
    const viewportRef = vi.fn();
    const wrapper = mount(ScrollArea, {
      props: { "aria-label": "日志", orientation: "horizontal", viewportRef },
      slots: { default: () => h("p", "内容") },
    });
    // 挂载提交阶段就交出去，父组件的 mounted 里同步读也拿得到
    expect(viewportRef).toHaveBeenCalledTimes(1);
    await flushPromises();

    expect(viewportRef).toHaveBeenCalledTimes(1);
    const element = viewportRef.mock.calls[0]?.[0] as HTMLDivElement;
    expect(element).toBeInstanceOf(HTMLDivElement);
    expect(element).toBe(
      wrapper.get("[data-reka-scroll-area-viewport]").element,
    );

    const exposed = wrapper.vm as unknown as {
      getViewport: () => HTMLDivElement | null;
    };
    expect(exposed.getViewport()).toBe(element);

    wrapper.unmount();
    expect(viewportRef).toHaveBeenLastCalledWith(null);
  });

  it("rootRef 拿到外框元素", async () => {
    const rootRef = vi.fn();
    const wrapper = mount(ScrollArea, {
      props: { "aria-label": "日志", rootRef },
      slots: { default: () => h("p", "内容") },
    });
    await nextTick();

    expect(rootRef).toHaveBeenCalledTimes(1);
    const element = rootRef.mock.calls[0]?.[0] as HTMLDivElement;
    expect(element).toBe(wrapper.element);
    expect(element.classList.contains("ef-scroll-area")).toBe(true);

    wrapper.unmount();
    expect(rootRef).toHaveBeenLastCalledWith(null);
  });

  it("纵向溢出时成为有名称、可聚焦的区域", async () => {
    const scrollHeight = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      "scrollHeight",
    );
    const clientHeight = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      "clientHeight",
    );

    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get: () => 400,
    });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get: () => 200,
    });

    try {
      const wrapper = mount(ScrollArea, {
        props: { "aria-label": "长日志" },
        slots: { default: () => h("p", "内容") },
      });
      await flushPromises();
      await nextTick();

      const viewport = wrapper.get("[data-reka-scroll-area-viewport]");
      expect(viewport.attributes("role")).toBe("region");
      expect(viewport.attributes("aria-label")).toBe("长日志");
      expect(viewport.attributes("tabindex")).toBe("0");
      expect(viewport.attributes("data-has-overflow-y")).toBe("");

      wrapper.unmount();
    } finally {
      if (scrollHeight) {
        Object.defineProperty(
          HTMLElement.prototype,
          "scrollHeight",
          scrollHeight,
        );
      }
      if (clientHeight) {
        Object.defineProperty(
          HTMLElement.prototype,
          "clientHeight",
          clientHeight,
        );
      }
    }
  });

  it("内容只多 1px 时也算溢出，区域和让位一起出现", async () => {
    const scrollHeight = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      "scrollHeight",
    );
    const clientHeight = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      "clientHeight",
    );

    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get: () => 201,
    });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get: () => 200,
    });

    try {
      const wrapper = mount(ScrollArea, {
        props: { "aria-label": "刚好溢出" },
        slots: { default: () => h("p", "内容") },
      });
      await flushPromises();
      await nextTick();

      const viewport = wrapper.get("[data-reka-scroll-area-viewport]");
      expect(viewport.attributes("role")).toBe("region");
      expect(viewport.attributes("aria-label")).toBe("刚好溢出");
      expect(viewport.attributes("tabindex")).toBe("0");
      expect(viewport.classes()).toContain("ef-scroll-area__viewport--reserve-y");

      wrapper.unmount();
    } finally {
      if (scrollHeight) {
        Object.defineProperty(
          HTMLElement.prototype,
          "scrollHeight",
          scrollHeight,
        );
      }
      if (clientHeight) {
        Object.defineProperty(
          HTMLElement.prototype,
          "clientHeight",
          clientHeight,
        );
      }
    }
  });
});
