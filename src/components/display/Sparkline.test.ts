/*
 * Sparkline 的行为测试：路径几何、两种形状、名称与装饰、入场状态。
 * 视觉由演示页与像素审查负责；这里保证数据不会被画错。
 * vitest 配了 css:false，样式契约直接读 SFC 的样式源核对。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import Sparkline, { sparklinePath } from "./Sparkline.vue";

/* 样式不会进 jsdom，直接读 SFC 的样式块做契约检查 */
const sfc = readFileSync(resolve(process.cwd(), "src/components/display/Sparkline.vue"), "utf8");
const style = sfc.slice(sfc.indexOf("<style"), sfc.lastIndexOf("</style>"));

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("sparklinePath", () => {
  it("少于两个点时不画", () => {
    expect(sparklinePath([])).toBeNull();
    expect(sparklinePath([3])).toBeNull();
  });

  it("横向均分，最大值在顶上，最小值下面留四分之一", () => {
    const path = sparklinePath([0, 100, 50]);
    expect(path?.line).toBe("M0 80L50 0L100 40");
    expect(path?.area).toBe("M0 80L50 0L100 40L100 100L0 100Z");
  });

  it("可以钉死纵向范围，超出范围的值被压在边上", () => {
    expect(sparklinePath([0, 50, 200], { min: 0, max: 100 })?.line).toBe(
      "M0 100L50 50L100 0",
    );
  });

  it("所有的值都一样时画在正中", () => {
    expect(sparklinePath([7, 7, 7])?.line).toBe("M0 50L50 50L100 50");
  });

  it("几何只有折线和面积，没有参考之外的柱形", () => {
    const path = sparklinePath([0, 100, 50]);
    expect(Object.keys(path ?? {}).sort()).toEqual(["area", "line"]);
  });
});

describe("Sparkline", () => {
  it("默认是纯装饰，对读屏隐藏", async () => {
    const wrapper = mount(Sparkline, { props: { data: [1, 3, 2] } });
    await nextTick();
    const svg = wrapper.get("svg");
    expect(svg.attributes("aria-hidden")).toBe("true");
    expect(svg.attributes("role")).toBeUndefined();
  });

  it("传 label 时是一张有名称的图", () => {
    const wrapper = mount(Sparkline, {
      props: { data: [1, 3, 2], label: "近七天的产出" },
    });
    expect(wrapper.attributes("role")).toBe("img");
    expect(wrapper.attributes("aria-label")).toBe("近七天的产出");
    expect(wrapper.attributes("aria-hidden")).toBeUndefined();
  });

  it("area 是一块填充面积，line 是不随拉伸变粗的折线", async () => {
    const area = mount(Sparkline, { props: { data: [1, 3, 2] } });
    expect(area.get("path").attributes("d")).toMatch(/Z$/);
    expect(area.get("path").classes()).toContain("ef-sparkline__area");
    expect(area.attributes("data-variant")).toBe("area");

    const line = mount(Sparkline, {
      props: { data: [1, 3, 2], variant: "line", tone: "danger" },
    });
    const linePath = line.get("path");
    expect(linePath.attributes("d")).not.toMatch(/Z$/);
    expect(linePath.attributes("fill")).toBe("none");
    expect(linePath.attributes("vector-effect")).toBe("non-scaling-stroke");
    expect(linePath.classes()).toContain("ef-sparkline__line");
    expect(line.attributes("data-tone")).toBe("danger");
  });

  it("数据不够时只留一个空的图，不报错", () => {
    const wrapper = mount(Sparkline, { props: { data: [5] } });
    expect(wrapper.find("path").exists()).toBe(false);
  });

  it("撑满给它的盒子，className 可以改尺寸", () => {
    const wrapper = mount(Sparkline, {
      props: { data: [1, 2] },
      attrs: { class: "h-full", "data-testid": "chart" },
    });
    expect(wrapper.attributes("preserveAspectRatio")).toBe("none");
    expect(wrapper.classes()).toContain("h-full");
    expect(wrapper.attributes("data-testid")).toBe("chart");
  });

  it("原生 SVG 属性透传到根节点，并暴露根 SVG", async () => {
    const wrapper = mount(Sparkline, {
      props: { data: [1, 3, 2] },
      attrs: { id: "output", "aria-describedby": "legend" },
    });
    await nextTick();
    expect(wrapper.attributes("id")).toBe("output");
    expect(wrapper.attributes("aria-describedby")).toBe("legend");
    /* 父级 ref 仍是组件实例，根 SVG 走 expose 的 root，或者 $el */
    expect(wrapper.vm.$el).toBe(wrapper.get("svg").element);
    expect(wrapper.vm.root).toBe(wrapper.get("svg").element);
  });

  it("默认宽高和 display / overflow 都在 :where 里，使用方 class 能压过", () => {
    // scoped 选择器带 [data-v]；只有 0 优先级的 :where 才能让 .hidden / .overflow-hidden 压过
    const base = style.match(/:where\(\.ef-sparkline\)\s*\{([^}]*)\}/)?.[1];
    expect(base).toContain("width: 100%");
    expect(base).toContain("height: 2rem");
    expect(base).toContain("display: block");
    expect(base).toContain("overflow: visible");
    /* 根上不能再有 0,2,0 的 display / overflow 规则把使用方 class 挡住 */
    expect(style).not.toMatch(/^\.ef-sparkline\s*\{/m);
  });

  it("入场复用 ef-wipe-in：600ms、ease-out、终态停在四边 -4px", () => {
    const playing = style.match(/\.ef-sparkline--playing\s*\{([^}]*)\}/)?.[1];
    expect(playing).toContain("--wipe-bleed: 4px");
    expect(playing).toContain(
      "animation: ef-wipe-in var(--ef-duration-slower) var(--ef-ease-exit) both",
    );
    // 不再自己复制一份关键帧；减少动态效果交给全局 0.01ms 规则
    expect(style).not.toContain("@keyframes ef-sparkline-wipe");
    expect(style).not.toContain("prefers-reduced-motion");
  });

  it("四种色调都换成 CanvasText：强制色覆盖和 tone 同特异性、更靠后", () => {
    const forced = style.slice(style.indexOf("@media (forced-colors: active)"));
    expect(forced).toMatch(
      /:where\(\.ef-sparkline\)\s*\{[^}]*--ef-spark-fill:\s*CanvasText[^}]*--ef-spark-stroke:\s*CanvasText/,
    );
    expect(forced).toMatch(/\.ef-sparkline__area\s*\{[^}]*fill-opacity:\s*1/);

    /*
     * 层叠护栏：tone 规则和强制色规则必须同为 0 特异性，强制色才压得住 danger/accent/neutral。
     * 面积和折线只读根上的 --ef-spark-*，所以不会出现 0,3,0 的 tone 选择器再赢回去。
     */
    for (const tone of ["danger", "accent", "neutral"]) {
      expect(style).toContain(`:where(.ef-sparkline[data-tone="${tone}"])`);
    }
    expect(style).toMatch(/\.ef-sparkline__area\s*\{[^}]*fill:\s*var\(--ef-spark-fill\)/);
    expect(style).toMatch(/\.ef-sparkline__line\s*\{[^}]*stroke:\s*var\(--ef-spark-stroke\)/);

    /* 同为零特异性时按源码顺序决胜：强制色块必须排在所有 tone 块之后 */
    const forcedAt = style.indexOf("@media (forced-colors: active)");
    const lastToneAt = Math.max(
      ...["danger", "accent", "neutral"].map((tone) =>
        style.indexOf(`:where(.ef-sparkline[data-tone="${tone}"])`),
      ),
    );
    expect(forcedAt).toBeGreaterThan(lastToneAt);
  });

  it("进视口前整张裁掉；进来之后从左擦出来", async () => {
    let trigger: IntersectionObserverCallback | undefined;
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: IntersectionObserverCallback) {
          trigger = callback;
        }
        observe() {}
        disconnect() {}
        unobserve() {}
        takeRecords() {
          return [];
        }
      },
    );

    const wrapper = mount(Sparkline, {
      props: { data: [1, 3, 2], variant: "line" },
    });
    await nextTick();
    expect(wrapper.classes()).toContain("ef-sparkline--pending");
    expect(wrapper.classes()).not.toContain("ef-sparkline--playing");

    trigger?.(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    await nextTick();
    expect(wrapper.classes()).toContain("ef-sparkline--playing");
    expect(wrapper.classes()).not.toContain("ef-sparkline--pending");
  });

  it("animate=false 时不裁、不播，也不注册观察器", async () => {
    const created = vi.fn();
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor() {
          created();
        }
        observe() {}
        disconnect() {}
        unobserve() {}
        takeRecords() {
          return [];
        }
      },
    );
    const wrapper = mount(Sparkline, {
      props: { data: [1, 3, 2], animate: false },
    });
    await nextTick();
    expect(created).not.toHaveBeenCalled();
    expect(wrapper.classes()).not.toContain("ef-sparkline--pending");
    expect(wrapper.classes()).not.toContain("ef-sparkline--playing");
  });

  it("原生属性 animate=\"false\" 也当作关闭", async () => {
    const created = vi.fn();
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor() {
          created();
        }
        observe() {}
        disconnect() {}
        unobserve() {}
        takeRecords() {
          return [];
        }
      },
    );
    /* 自定义元素把布尔属性传成字符串 "false"；Boolean 转换会把它当真，组件要自己归一化 */
    const wrapper = mount(Sparkline, {
      props: { data: [1, 3, 2], animate: "false" },
    });
    await nextTick();
    expect(created).not.toHaveBeenCalled();
    expect(wrapper.classes()).not.toContain("ef-sparkline--pending");
  });

  it("animate 从 false 切到 true 后才开始观察，进视口播一次", async () => {
    let trigger: IntersectionObserverCallback | undefined;
    const created = vi.fn();
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: IntersectionObserverCallback) {
          created();
          trigger = callback;
        }
        observe() {}
        disconnect() {}
        unobserve() {}
        takeRecords() {
          return [];
        }
      },
    );

    const wrapper = mount(Sparkline, {
      props: { data: [1, 3, 2], animate: false },
    });
    await nextTick();
    expect(created).not.toHaveBeenCalled();

    await wrapper.setProps({ animate: true });
    await nextTick();
    expect(created).toHaveBeenCalledTimes(1);
    expect(wrapper.classes()).toContain("ef-sparkline--pending");

    trigger?.(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    await nextTick();
    expect(wrapper.classes()).toContain("ef-sparkline--playing");
    expect(wrapper.classes()).not.toContain("ef-sparkline--pending");
  });
});
