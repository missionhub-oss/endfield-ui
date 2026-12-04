/*
 * RollingNumber 的行为测试：从 0 滚到终值、进视口门控、终值与读屏、
 * 滚时的小数/格式/负数、减动态、静态值、SSR、属性和根节点。
 * 用可控的 requestAnimationFrame 推进帧，避免真实时间。
 */
import { renderToString } from "@vue/server-renderer";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSSRApp, nextTick } from "vue";
import RollingNumber from "./RollingNumber.vue";

type Frame = FrameRequestCallback;

function stubFrames() {
  let current: Frame | undefined;
  let id = 0;
  vi.stubGlobal("requestAnimationFrame", (callback: Frame) => {
    current = callback;
    return ++id;
  });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  return () => current;
}

/* 可控的进视口：记下回调，等测试喊 enter 才 intersect */
function stubInView() {
  let trigger: IntersectionObserverCallback | undefined;
  const onDisconnect = vi.fn();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: IntersectionObserverCallback) {
        trigger = callback;
      }
      observe() {}
      disconnect() {
        onDisconnect();
      }
      unobserve() {}
      takeRecords() {
        return [];
      }
    },
  );
  return {
    enter() {
      trigger?.(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    },
    disconnect: onDisconnect,
  };
}

function reduceMotion() {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("RollingNumber", () => {
  it("从 0 滚到终值，滚完只剩终值", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const nextFrame = stubFrames();

    const wrapper = mount(RollingNumber, { props: { value: 1280 } });
    await nextTick();
    await nextTick();

    expect(wrapper.attributes("data-rolling")).toBeDefined();
    expect(wrapper.get(".ef-rolling-number__moving").text()).toBe("0");

    nextFrame()?.(0);
    await nextTick();
    nextFrame()?.(300);
    await nextTick();

    const halfway = Number(
      wrapper.get(".ef-rolling-number__moving").text().replace(/,/g, ""),
    );
    expect(halfway).toBeGreaterThan(0);
    expect(halfway).toBeLessThan(1280);
    // 减速：时间过半，数已经过了大半
    expect(halfway).toBeGreaterThan(640);

    nextFrame()?.(700);
    await nextTick();
    expect(wrapper.find(".ef-rolling-number__moving").exists()).toBe(false);
    expect(wrapper.attributes("data-rolling")).toBeUndefined();
    expect(wrapper.get(".ef-rolling-number > span").text()).toBe("1,280");
  });

  it("进视口才开始滚；没进之前停在 0", async () => {
    const view = stubInView();
    const nextFrame = stubFrames();

    const wrapper = mount(RollingNumber, { props: { value: 1280 } });
    await nextTick();
    await nextTick();

    expect(wrapper.attributes("data-rolling")).toBeDefined();
    expect(wrapper.get(".ef-rolling-number__moving").text()).toBe("0");
    expect(nextFrame()).toBeUndefined();

    view.enter();
    await nextTick();
    nextFrame()?.(0);
    await nextTick();
    nextFrame()?.(700);
    await nextTick();

    expect(wrapper.find(".ef-rolling-number__moving").exists()).toBe(false);
    expect(wrapper.text()).toBe("1,280");
    expect(view.disconnect).toHaveBeenCalled();
  });

  it("滚的时候终值一直在（读屏读它、宽度由它占着），滚动的那一份对读屏隐藏", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    stubFrames();

    const wrapper = mount(RollingNumber, { props: { value: 1280 } });
    await nextTick();
    await nextTick();

    const final = wrapper.get(".ef-rolling-number > span");
    expect(final.text()).toBe("1,280");
    expect(final.attributes("aria-hidden")).toBeUndefined();
    expect(final.classes()).toContain("is-hidden");

    const moving = wrapper.get(".ef-rolling-number__moving");
    expect(moving.attributes("aria-hidden")).toBe("true");
  });

  it("滚的时候小数位数不变", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const nextFrame = stubFrames();

    const wrapper = mount(RollingNumber, { props: { value: 42.5 } });
    await nextTick();
    await nextTick();
    expect(wrapper.get(".ef-rolling-number__moving").text()).toBe("0.0");

    nextFrame()?.(0);
    await nextTick();
    nextFrame()?.(300);
    await nextTick();
    expect(wrapper.get(".ef-rolling-number__moving").text()).toMatch(
      /^\d+\.\d$/,
    );

    nextFrame()?.(700);
    await nextTick();
    expect(wrapper.text()).toBe("42.5");
  });

  it("format 换写法，每一帧都用它", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const nextFrame = stubFrames();
    const percent = (value: number) => `${Math.round(value * 100)}%`;

    const wrapper = mount(RollingNumber, {
      props: { value: 0.86, format: percent },
    });
    await nextTick();
    await nextTick();
    expect(wrapper.get(".ef-rolling-number__moving").text()).toBe("0%");

    nextFrame()?.(0);
    await nextTick();
    nextFrame()?.(300);
    await nextTick();
    expect(wrapper.get(".ef-rolling-number__moving").text()).toMatch(/^\d+%$/);

    nextFrame()?.(700);
    await nextTick();
    expect(wrapper.text()).toBe("86%");
  });

  it("负数从 0 往下滚", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const nextFrame = stubFrames();

    const wrapper = mount(RollingNumber, { props: { value: -320 } });
    await nextTick();
    await nextTick();

    nextFrame()?.(0);
    await nextTick();
    nextFrame()?.(300);
    await nextTick();

    const halfway = Number(wrapper.get(".ef-rolling-number__moving").text());
    expect(halfway).toBeLessThan(0);
    expect(halfway).toBeGreaterThan(-320);

    nextFrame()?.(700);
    await nextTick();
    expect(wrapper.text()).toBe("-320");
  });

  it("减少动态效果：直接是终值，没有滚动的那一份，也不建观察器", async () => {
    let observers = 0;
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor() {
          observers += 1;
        }
        observe() {}
        disconnect() {}
        unobserve() {}
        takeRecords() {
          return [];
        }
      },
    );
    reduceMotion();

    const wrapper = mount(RollingNumber, { props: { value: 1280 } });
    await nextTick();
    expect(wrapper.find(".ef-rolling-number__moving").exists()).toBe(false);
    expect(wrapper.attributes("data-rolling")).toBeUndefined();
    expect(wrapper.text()).toBe("1,280");
    expect(observers).toBe(0);
  });

  it("animate=false：直接是终值，也不建观察器", async () => {
    let observers = 0;
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor() {
          observers += 1;
        }
        observe() {}
        disconnect() {}
        unobserve() {}
        takeRecords() {
          return [];
        }
      },
    );

    const wrapper = mount(RollingNumber, {
      props: { value: 1280, animate: false },
    });
    await nextTick();
    expect(wrapper.find(".ef-rolling-number__moving").exists()).toBe(false);
    expect(wrapper.text()).toBe("1,280");
    expect(observers).toBe(0);
  });

  it("animate=false 时小数、格式、负数直接是终值", () => {
    const decimal = mount(RollingNumber, {
      props: { value: 42.5, animate: false },
    });
    expect(decimal.text()).toBe("42.5");

    const percent = mount(RollingNumber, {
      props: {
        value: 0.86,
        animate: false,
        format: (value: number) => `${Math.round(value * 100)}%`,
      },
    });
    expect(percent.text()).toBe("86%");

    const negative = mount(RollingNumber, {
      props: { value: -3200, animate: false },
    });
    expect(negative.text()).toBe("-3,200");
  });

  it("滚完之后值变了直接换，不再滚", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const nextFrame = stubFrames();

    const wrapper = mount(RollingNumber, { props: { value: 1280 } });
    await nextTick();
    await nextTick();
    nextFrame()?.(0);
    await nextTick();
    nextFrame()?.(700);
    await nextTick();

    await wrapper.setProps({ value: 96 });
    expect(wrapper.find(".ef-rolling-number__moving").exists()).toBe(false);
    expect(wrapper.text()).toBe("96");
  });

  it("服务端渲染出来的是终值，不是 0", async () => {
    const html = await renderToString(
      createSSRApp(RollingNumber, { value: 1280 }),
    );
    expect(html).toContain("1,280");
    expect(html).not.toContain("aria-hidden");
    expect(html).not.toContain("is-hidden");
  });

  it("其余属性和根节点都落在根元素上", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);

    const wrapper = mount(RollingNumber, {
      props: { value: 7 },
      attrs: { class: "text-danger", "data-testid": "count" },
    });
    await nextTick();

    const vm = wrapper.vm as unknown as {
      root: HTMLSpanElement;
      $el: HTMLSpanElement;
    };
    expect(vm.root).toBe(wrapper.element);
    expect(vm.$el).toBe(wrapper.element);
    expect(wrapper.classes()).toContain("text-danger");
    expect(wrapper.attributes("data-testid")).toBe("count");
  });
});
