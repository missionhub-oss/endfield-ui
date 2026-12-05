/*
 * RollingNumber 的行为测试：从 0 滚到终值、进视口门控、终值与读屏、
 * 滚时的小数/格式/负数、减动态、静态值、SSR、属性和根节点。
 * 用可控的 requestAnimationFrame 推进帧，避免真实时间。
 */
import { renderToString } from "@vue/server-renderer";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSSRApp, nextTick } from "vue";
import { compileStyle } from "vue/compiler-sfc";
import RollingNumber from "./RollingNumber.vue";
/* css: false 时样式不进 DOM，直接锁滚动状态规则的特异性 */
import source from "./RollingNumber.vue?raw";
import demoSource from "./RollingNumber.demo.vue?raw";
import type { RollingNumberProps } from "../../types/props";

const styleSource = source.slice(
  source.indexOf("<style"),
  source.lastIndexOf("</style>"),
);

/* 从样式块取一条规则按 scoped 编译，验证状态类不会压过使用方 class */
function compiledRule(pattern: RegExp) {
  const match = styleSource.match(pattern);
  expect(match, `样式缺少规则 ${pattern}`).not.toBeNull();
  const { code, errors } = compileStyle({
    source: match![0],
    filename: "RollingNumber.vue",
    id: "data-v-rolling-test",
    scoped: true,
  });
  expect(errors).toEqual([]);
  const rule = code.trim();
  return {
    selector: rule.slice(0, rule.indexOf("{")).trim(),
    body: rule.slice(rule.indexOf("{") + 1, rule.lastIndexOf("}")).trim(),
  };
}

/* 公开 Props 必须覆盖原生 span 属性；字段缺失时 vue-tsc 会在这里报错 */
const publicProps: RollingNumberProps = {
  value: 1,
  id: "count",
  "aria-label": "总数",
  "data-testid": "count",
};

/* 运行时 props 真的注册了；编译器丢掉整份声明时这里会是空对象 */
const runtimeProps = (RollingNumber as { props?: Record<string, unknown> }).props;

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

  it("滚动状态类是 0,0,1，使用方 class 能像参考一样覆盖 display/position", () => {
    const { selector, body } = compiledRule(
      /:global\(span:where\(\.ef-rolling-number--rolling\)\)\s*\{[^}]*\}/,
    );
    /*
     * 编译后不带 data-v：span 是 0,0,1，:where(.ef-rolling-number--rolling) 计 0。
     * 使用方单个 class（0,1,0）永远能覆盖，不像 scoped 0,2,0 那样把 .hidden 压死；
     * 同时 0,0,1 仍高于 reset 的 `*`（0,0,0）。
     */
    expect(selector).toBe("span:where(.ef-rolling-number--rolling)");
    expect(selector).not.toContain("data-v-");
    expect(selector.startsWith(":where(")).toBe(false);
    expect(body.replace(/\s+/g, " ").trim()).toBe(
      "position: relative; display: inline-block;",
    );
    /* 公开类型能接受 span 的原生属性 */
    expect(publicProps.value).toBe(1);
  });

  it("演示 Formats 的换行行距与参考一致，说明文字不额外限宽", () => {
    /* 参考是 flex-wrap gap-x-12 gap-y-8，且 Formats 没有 items-end */
    expect(demoSource).toMatch(/\.row\s*\{[^}]*gap:\s*2rem 3rem;/);
    expect(demoSource).not.toContain("row--baseline");
    /* 参考说明段落只继承 text-sm / text-ink-secondary，没有 max-width */
    expect(demoSource).not.toMatch(/\.note\s*\{[^}]*max-width/);
  });

  it("滚动层绝对定位、终值留在流内，宽度由终值占着", () => {
    /* 参考用 absolute inset-0：滚动层不参与盒模型，外层宽度等于终值宽度 */
    const moving = compiledRule(
      /\.ef-rolling-number__moving\s*\{[^}]*\}/,
    );
    expect(moving.body.replace(/\s+/g, " ").trim()).toBe(
      "position: absolute; inset: 0;",
    );
    /* 滚动期间终值只是透明，不脱离文档流，所以宽度一直由它占着 */
    const hidden = compiledRule(
      /\.ef-rolling-number \.is-hidden\s*\{[^}]*\}/,
    );
    expect(hidden.body.replace(/\s+/g, " ").trim()).toBe("opacity: 0;");
    /* 打印时恢复终值、移除滚动层 */
    expect(styleSource).toMatch(
      /@media print\s*\{[\s\S]*?opacity:\s*1;[\s\S]*?display:\s*none;/,
    );
  });

  it("自有 props 注册成运行时 props，原生属性只留在类型层", () => {
    /* 编译器的忽略写法一旦让整份声明被丢掉，value/format/animate 会全部消失 */
    expect(Object.keys(runtimeProps ?? {})).toEqual(
      expect.arrayContaining(["value", "format", "animate"]),
    );
    expect(runtimeProps).not.toHaveProperty("id");
    expect(runtimeProps).not.toHaveProperty("aria-label");
  });
});
