/*
 * ScrollArea 的行为测试：属性分流、滚动元素回调、溢出才成为区域，
 * 以及两种滚动条、交角、滚轮语义、边缘钩子与动态方向重测。
 * 像素、颜色与焦点环由浏览器检查覆盖，jsdom 只保证语义与联动，
 * 拖动与手势需要 PointerEvent 的地方不在这里假装。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { h, nextTick } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ScrollAreaCorner } from "reka-ui";
import ScrollArea from "./ScrollArea.vue";

afterEach(() => {
  vi.restoreAllMocks();
});

type MetricKey =
  | "scrollWidth"
  | "clientWidth"
  | "offsetWidth"
  | "scrollHeight"
  | "clientHeight"
  | "offsetHeight";

const METRIC_KEYS: MetricKey[] = [
  "scrollWidth",
  "clientWidth",
  "offsetWidth",
  "scrollHeight",
  "clientHeight",
  "offsetHeight",
];

/* jsdom 没有布局：把尺寸读到原型上换掉，模拟一个真的会溢出的视口 */
function stubMetrics(values: Partial<Record<MetricKey, number>>) {
  const saved = new Map<MetricKey, PropertyDescriptor | undefined>();
  for (const key of METRIC_KEYS) {
    saved.set(key, Object.getOwnPropertyDescriptor(HTMLElement.prototype, key));
    Object.defineProperty(HTMLElement.prototype, key, {
      configurable: true,
      get: () => values[key] ?? 0,
    });
  }
  return () => {
    for (const key of METRIC_KEYS) {
      const descriptor = saved.get(key);
      if (descriptor) {
        Object.defineProperty(HTMLElement.prototype, key, descriptor);
      } else {
        delete (HTMLElement.prototype as unknown as Record<string, unknown>)[key];
      }
    }
  };
}

/* reka 的 auto 条在 mounted 后防抖 10ms 才决定 appears，等它一次 */
async function settleBars() {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 25));
  await nextTick();
}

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
    const restore = stubMetrics({ scrollHeight: 400, clientHeight: 200 });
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
      restore();
    }
  });

  it("内容只多 1px 时也算溢出，区域和让位一起出现", async () => {
    const restore = stubMetrics({ scrollHeight: 201, clientHeight: 200 });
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
      restore();
    }
  });

  it("无溢出时不出条，也不占 Tab 停靠点", async () => {
    const restore = stubMetrics({});
    try {
      const wrapper = mount(ScrollArea, {
        props: { "aria-label": "短日志" },
        slots: { default: () => h("p", "内容") },
      });
      await settleBars();

      expect(wrapper.findAll(".ef-scroll-area__bar")).toHaveLength(0);
      const viewport = wrapper.get("[data-reka-scroll-area-viewport]");
      expect(viewport.attributes("role")).toBeUndefined();
      expect(viewport.attributes("tabindex")).toBe("-1");
      expect(wrapper.attributes("data-has-overflow-x")).toBeUndefined();
      expect(wrapper.attributes("data-has-overflow-y")).toBeUndefined();

      wrapper.unmount();
    } finally {
      restore();
    }
  });

  it("纵向只出纵向条，横向锁住", async () => {
    const restore = stubMetrics({
      scrollWidth: 200,
      clientWidth: 200,
      offsetWidth: 200,
      scrollHeight: 400,
      clientHeight: 200,
      offsetHeight: 200,
    });
    try {
      const wrapper = mount(ScrollArea, {
        props: { "aria-label": "纵向日志" },
        slots: { default: () => h("p", "内容") },
      });
      await settleBars();

      expect(wrapper.findAll(".ef-scroll-area__bar--vertical")).toHaveLength(1);
      expect(wrapper.findAll(".ef-scroll-area__bar--horizontal")).toHaveLength(0);
      expect(wrapper.attributes("data-has-overflow-y")).toBe("");
      expect(wrapper.attributes("data-has-overflow-x")).toBeUndefined();

      const viewport = wrapper.get("[data-reka-scroll-area-viewport]");
      expect((viewport.element as HTMLElement).style.overflowX).toBe("hidden");

      wrapper.unmount();
    } finally {
      restore();
    }
  });

  it("横向只出横向条，纵向锁住", async () => {
    const restore = stubMetrics({
      scrollWidth: 400,
      clientWidth: 200,
      offsetWidth: 200,
      scrollHeight: 200,
      clientHeight: 200,
      offsetHeight: 200,
    });
    try {
      const wrapper = mount(ScrollArea, {
        props: { "aria-label": "站点", orientation: "horizontal" },
        slots: { default: () => h("p", "内容") },
      });
      await settleBars();

      expect(wrapper.findAll(".ef-scroll-area__bar--horizontal")).toHaveLength(1);
      expect(wrapper.findAll(".ef-scroll-area__bar--vertical")).toHaveLength(0);
      expect(wrapper.attributes("data-has-overflow-x")).toBe("");

      const viewport = wrapper.get("[data-reka-scroll-area-viewport]");
      expect((viewport.element as HTMLElement).style.overflowY).toBe("hidden");

      wrapper.unmount();
    } finally {
      restore();
    }
  });

  it("两个方向溢出时两条都在，并交出右下角", async () => {
    const restore = stubMetrics({
      scrollWidth: 400,
      clientWidth: 200,
      offsetWidth: 200,
      scrollHeight: 400,
      clientHeight: 200,
      offsetHeight: 200,
    });
    try {
      const wrapper = mount(ScrollArea, {
        props: { "aria-label": "测绘图", orientation: "both" },
        slots: { default: () => h("p", "内容") },
      });
      await settleBars();

      expect(wrapper.findAll(".ef-scroll-area__bar--vertical")).toHaveLength(1);
      expect(wrapper.findAll(".ef-scroll-area__bar--horizontal")).toHaveLength(1);
      // jsdom 没有布局：交角要等两条 bar 的真实宽高，组件树里有它就够
      expect(wrapper.findComponent(ScrollAreaCorner).exists()).toBe(true);

      wrapper.unmount();
    } finally {
      restore();
    }
  });

  it("横向条滚轮用 deltaX，ctrl 与边缘放行，事件继续冒泡", async () => {
    const restore = stubMetrics({
      scrollWidth: 400,
      clientWidth: 200,
      offsetWidth: 200,
      scrollHeight: 200,
      clientHeight: 200,
      offsetHeight: 200,
    });
    try {
      const wrapper = mount(ScrollArea, {
        props: { "aria-label": "站点", orientation: "horizontal" },
        slots: { default: () => h("p", "内容") },
        attachTo: document.body,
      });
      await settleBars();

      const viewport = wrapper.get("[data-reka-scroll-area-viewport]")
        .element as HTMLDivElement;
      const bar = wrapper.get(".ef-scroll-area__bar--horizontal");
      const heard = vi.fn();
      document.addEventListener("wheel", heard);

      viewport.scrollLeft = 0;
      const first = new WheelEvent("wheel", {
        bubbles: true,
        cancelable: true,
        deltaX: 60,
      });
      bar.element.dispatchEvent(first);
      expect(viewport.scrollLeft).toBe(60);
      expect(first.defaultPrevented).toBe(true);
      expect(heard).toHaveBeenCalledTimes(1);

      // ctrl + 滚轮是缩放：不改 scrollLeft，也不吞默认行为
      viewport.scrollLeft = 0;
      const zoom = new WheelEvent("wheel", {
        bubbles: true,
        cancelable: true,
        deltaX: 60,
        ctrlKey: true,
      });
      bar.element.dispatchEvent(zoom);
      expect(viewport.scrollLeft).toBe(0);
      expect(zoom.defaultPrevented).toBe(false);

      // 到行首再往前滚：把滚动还给页面
      viewport.scrollLeft = 0;
      const edge = new WheelEvent("wheel", {
        bubbles: true,
        cancelable: true,
        deltaX: -60,
      });
      bar.element.dispatchEvent(edge);
      expect(viewport.scrollLeft).toBe(0);
      expect(edge.defaultPrevented).toBe(false);
      // 普通滚轮两次都到达页面；带竖向分量 / ctrl 的手势为了压住 reka 的
      // deltaY 横向滚动在条上收掉了传播，祖先监听少一次
      expect(heard).toHaveBeenCalledTimes(2);

      document.removeEventListener("wheel", heard);
      wrapper.unmount();
    } finally {
      restore();
    }
  });

  it("RTL 横向滚轮按 0 到 -max 的负区间夹取", async () => {
    const restore = stubMetrics({
      scrollWidth: 400,
      clientWidth: 200,
      offsetWidth: 200,
      scrollHeight: 200,
      clientHeight: 200,
      offsetHeight: 200,
    });
    try {
      const wrapper = mount(ScrollArea, {
        props: { "aria-label": "站点", orientation: "horizontal" },
        slots: { default: () => h("p", "内容") },
        attachTo: document.body,
      });
      await settleBars();

      const viewport = wrapper.get("[data-reka-scroll-area-viewport]")
        .element as HTMLDivElement;
      viewport.style.direction = "rtl";
      viewport.scrollLeft = 0;

      const wheel = new WheelEvent("wheel", {
        bubbles: true,
        cancelable: true,
        deltaX: -60,
      });
      wrapper.get(".ef-scroll-area__bar--horizontal").element.dispatchEvent(wheel);

      expect(viewport.scrollLeft).toBe(-60);
      expect(wheel.defaultPrevented).toBe(true);

      wrapper.unmount();
    } finally {
      restore();
    }
  });

  it("横条上的竖向滚轮不横向滚，也不吞默认行为", async () => {
    const restore = stubMetrics({
      scrollWidth: 400,
      clientWidth: 200,
      offsetWidth: 200,
      scrollHeight: 200,
      clientHeight: 200,
      offsetHeight: 200,
    });
    try {
      const wrapper = mount(ScrollArea, {
        props: { "aria-label": "站点", orientation: "horizontal" },
        slots: { default: () => h("p", "内容") },
        attachTo: document.body,
      });
      await settleBars();

      const viewport = wrapper.get("[data-reka-scroll-area-viewport]")
        .element as HTMLDivElement;
      viewport.scrollLeft = 0;

      const wheel = new WheelEvent("wheel", {
        bubbles: true,
        cancelable: true,
        deltaY: 80,
      });
      wrapper.get(".ef-scroll-area__bar--horizontal").element.dispatchEvent(wheel);

      expect(viewport.scrollLeft).toBe(0);
      expect(wheel.defaultPrevented).toBe(false);

      wrapper.unmount();
    } finally {
      restore();
    }
  });

  it("dir 落在 reka 的根上，不重复写给可视区", async () => {
    const wrapper = mount(ScrollArea, {
      props: { "aria-label": "站点", orientation: "horizontal" },
      attrs: { dir: "rtl" },
      slots: { default: () => h("p", "内容") },
    });
    await nextTick();

    expect(wrapper.attributes("dir")).toBe("rtl");
    const viewport = wrapper.get("[data-reka-scroll-area-viewport]");
    expect(viewport.attributes("dir")).toBeUndefined();

    wrapper.unmount();
  });

  it("滚动位置变化时四边钩子同步更新", async () => {
    const restore = stubMetrics({
      scrollWidth: 400,
      clientWidth: 200,
      offsetWidth: 200,
      scrollHeight: 400,
      clientHeight: 200,
      offsetHeight: 200,
    });
    try {
      const wrapper = mount(ScrollArea, {
        props: { "aria-label": "测绘图", orientation: "both" },
        slots: { default: () => h("p", "内容") },
      });
      await flushPromises();
      await nextTick();

      const root = wrapper.element as HTMLElement;
      const viewport = wrapper.get("[data-reka-scroll-area-viewport]")
        .element as HTMLDivElement;
      expect(root.getAttribute("data-overflow-y-end")).toBe("");
      expect(root.getAttribute("data-overflow-y-start")).toBeNull();

      viewport.scrollLeft = 50;
      viewport.scrollTop = 100;
      viewport.dispatchEvent(new Event("scroll"));
      await nextTick();

      for (const element of [root, viewport]) {
        expect(element.getAttribute("data-overflow-x-start")).toBe("");
        expect(element.getAttribute("data-overflow-x-end")).toBe("");
        expect(element.getAttribute("data-overflow-y-start")).toBe("");
        expect(element.getAttribute("data-overflow-y-end")).toBe("");
      }

      viewport.scrollLeft = 200;
      viewport.scrollTop = 200;
      viewport.dispatchEvent(new Event("scroll"));
      await nextTick();

      expect(root.getAttribute("data-overflow-x-end")).toBeNull();
      expect(root.getAttribute("data-overflow-y-end")).toBeNull();

      wrapper.unmount();
    } finally {
      restore();
    }
  });

  it("orientation 切换后重新量：让位与 region 立即跟上", async () => {
    const restore = stubMetrics({
      scrollWidth: 400,
      clientWidth: 200,
      offsetWidth: 200,
      scrollHeight: 400,
      clientHeight: 200,
      offsetHeight: 200,
    });
    try {
      const wrapper = mount(ScrollArea, {
        props: { "aria-label": "测绘图" },
        slots: { default: () => h("p", "内容") },
      });
      await flushPromises();
      await nextTick();

      let viewport = wrapper.get("[data-reka-scroll-area-viewport]");
      expect(viewport.classes()).toContain("ef-scroll-area__viewport--reserve-y");
      expect(viewport.classes()).not.toContain("ef-scroll-area__viewport--reserve-x");
      // 钩子跟参考一样只报“内容有没有超出”，不管这个方向允不允许滚
      expect(wrapper.attributes("data-has-overflow-x")).toBe("");

      await wrapper.setProps({ orientation: "horizontal" });
      await nextTick();
      await nextTick();

      viewport = wrapper.get("[data-reka-scroll-area-viewport]");
      expect(viewport.classes()).toContain("ef-scroll-area__viewport--reserve-x");
      expect(viewport.classes()).not.toContain("ef-scroll-area__viewport--reserve-y");
      expect(viewport.attributes("role")).toBe("region");
      expect(wrapper.attributes("data-orientation")).toBe("horizontal");
      expect(wrapper.attributes("data-has-overflow-x")).toBe("");

      wrapper.unmount();
    } finally {
      restore();
    }
  });

  it("嵌套滚动区：内层横条只滚内层，事件仍到祖先", async () => {
    const restore = stubMetrics({
      scrollWidth: 400,
      clientWidth: 200,
      offsetWidth: 200,
      scrollHeight: 200,
      clientHeight: 200,
      offsetHeight: 200,
    });
    try {
      const wrapper = mount(ScrollArea, {
        props: { "aria-label": "外层", orientation: "both" },
        slots: {
          default: () =>
            h(
              ScrollArea,
              { "aria-label": "内层", orientation: "horizontal" },
              { default: () => h("p", "内容") },
            ),
        },
        attachTo: document.body,
      });
      await settleBars();

      const viewports = wrapper.findAll("[data-reka-scroll-area-viewport]");
      expect(viewports).toHaveLength(2);
      // DOM 顺序：外层视口在前，内层嵌套在里面
      const outerViewport = viewports[0]!.element as HTMLDivElement;
      const innerViewport = viewports[1]!.element as HTMLDivElement;
      const innerRoot = innerViewport.parentElement!;
      const innerBar = innerRoot.querySelector(
        ".ef-scroll-area__bar--horizontal",
      )!;
      const heard = vi.fn();
      document.addEventListener("wheel", heard);

      // 纯横向手势：内层滚 60，外层不动，祖先的监听也收到
      const wheel = new WheelEvent("wheel", {
        bubbles: true,
        cancelable: true,
        deltaX: 60,
      });
      innerBar.dispatchEvent(wheel);

      expect(innerViewport.scrollLeft).toBe(60);
      expect(outerViewport.scrollLeft).toBe(0);
      expect(wheel.defaultPrevented).toBe(true);
      expect(heard).toHaveBeenCalledTimes(1);

      // 带竖向分量的手势：内层只跟 deltaX，外层仍不动
      innerViewport.scrollLeft = 0;
      const diagonal = new WheelEvent("wheel", {
        bubbles: true,
        cancelable: true,
        deltaX: 40,
        deltaY: 120,
      });
      innerBar.dispatchEvent(diagonal);

      expect(innerViewport.scrollLeft).toBe(40);
      expect(outerViewport.scrollLeft).toBe(0);

      document.removeEventListener("wheel", heard);
      wrapper.unmount();
    } finally {
      restore();
    }
  });

  it("拖滑块时暂时关掉 scroll-snap，松手恢复", async () => {
    const restore = stubMetrics({
      scrollWidth: 200,
      clientWidth: 200,
      offsetWidth: 200,
      scrollHeight: 400,
      clientHeight: 200,
      offsetHeight: 200,
    });
    const proto = HTMLElement.prototype as unknown as {
      setPointerCapture?: () => void;
      releasePointerCapture?: () => void;
      hasPointerCapture?: () => boolean;
    };
    const savedCapture = proto.setPointerCapture;
    const savedRelease = proto.releasePointerCapture;
    const savedHas = proto.hasPointerCapture;
    proto.setPointerCapture = () => {};
    proto.releasePointerCapture = () => {};
    proto.hasPointerCapture = () => false;
    try {
      const wrapper = mount(ScrollArea, {
        props: { "aria-label": "日志" },
        slots: { default: () => h("p", "内容") },
        attachTo: document.body,
      });
      await settleBars();

      const viewport = wrapper.get("[data-reka-scroll-area-viewport]")
        .element as HTMLDivElement;
      viewport.style.scrollSnapType = "y mandatory";

      const bar = wrapper.get(".ef-scroll-area__bar--vertical");
      bar.element.dispatchEvent(
        new MouseEvent("pointerdown", { bubbles: true, button: 0 }),
      );
      expect(viewport.style.scrollSnapType).toBe("none");

      bar.element.dispatchEvent(
        new MouseEvent("pointerup", { bubbles: true, button: 0 }),
      );
      expect(viewport.style.scrollSnapType).toBe("y mandatory");

      wrapper.unmount();
    } finally {
      if (savedCapture) proto.setPointerCapture = savedCapture;
      else delete proto.setPointerCapture;
      if (savedRelease) proto.releasePointerCapture = savedRelease;
      else delete proto.releasePointerCapture;
      if (savedHas) proto.hasPointerCapture = savedHas;
      else delete proto.hasPointerCapture;
      restore();
    }
  });
});
