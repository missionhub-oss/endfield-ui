/*
 * Toc 的行为测试：语义结构、层级、点击后当前项与事件、无标题时的读屏名称、
 * offset 的数值/字符串、target 的元素/id、标题三种形态、根元素与 nav 原生属性、
 * 粗条位置、平滑滚动的借还和减少动态效果。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { h, nextTick } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TocProps } from "./Toc.vue";
import Toc from "./Toc.vue";
import TocItem from "./TocItem.vue";
import tocSource from "./Toc.vue?raw";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  document.body.innerHTML = "";
});

const rect = (top: number, height = 40, width = 100) =>
  ({
    top,
    bottom: top + height,
    height,
    left: 0,
    right: width,
    width,
    x: 0,
    y: top,
    toJSON: () => ({}),
  }) as DOMRect;

function mountToc(props: Partial<TocProps> = {}) {
  return mount(Toc, {
    props: { title: "// 本页", ...props },
    slots: {
      default: () => [
        h(TocItem, { href: "#one" }, () => "最新情报"),
        h(TocItem, { href: "#two", level: 2 }, () => "日常作业"),
        h(TocItem, { href: "#three", level: 3 }, () => "队员"),
      ],
    },
  });
}

/** 在页面上放一个假小节，位置由测试里的 getBoundingClientRect 桩给 */
function addPageSection(id: string) {
  const section = document.createElement("h2");
  section.id = id;
  document.body.append(section);
  return section;
}

describe("Toc", () => {
  it("有标题时以标题命名，链接带小节 id 与层级", async () => {
    const wrapper = mountToc();
    await nextTick();

    const nav = wrapper.get("nav");
    const title = wrapper.get(".ef-toc__title");
    expect(nav.attributes("aria-labelledby")).toBe(title.attributes("id"));
    expect(title.text()).toBe("// 本页");

    const links = wrapper.findAll("a");
    expect(links[0]?.attributes("href")).toBe("#one");
    expect(links[0]?.attributes("data-toc-section")).toBe("one");
    expect(links[0]?.attributes("data-level")).toBe("1");
    expect(links[1]?.attributes("data-level")).toBe("2");
    expect(links[2]?.attributes("data-level")).toBe("3");

    wrapper.unmount();
  });

  it("点一项后它立刻是当前项，并发出 active-change", async () => {
    const wrapper = mountToc();
    await nextTick();

    await wrapper.findAll("a")[1]!.trigger("click");
    await nextTick();

    const links = wrapper.findAll("a");
    expect(links[1]?.attributes("aria-current")).toBe("location");
    expect(wrapper.emitted("active-change")?.at(-1)).toEqual(["two"]);

    wrapper.unmount();
  });

  it("没有标题时给一个默认读屏名称", () => {
    const wrapper = mount(Toc, {
      slots: {
        default: () => h(TocItem, { href: "#x" }, () => "一节"),
      },
    });

    expect(wrapper.get("nav").attributes("aria-label")).toBe("本页目录");
    expect(wrapper.get("nav").attributes("aria-labelledby")).toBeUndefined();
    wrapper.unmount();
  });

  it("title 为 null / false 时都没有标题行；传 VNode 时原样渲染", () => {
    for (const title of [null, false] as const) {
      const wrapper = mount(Toc, {
        props: { title },
        slots: { default: () => h(TocItem, { href: "#x" }, () => "一节") },
      });
      expect(wrapper.find(".ef-toc__title").exists()).toBe(false);
      expect(wrapper.get("nav").attributes("aria-label")).toBe("本页目录");
      wrapper.unmount();
    }

    const wrapper = mount(Toc, {
      props: { title: h("span", { class: "vnode-title" }, "节点标题") },
      slots: { default: () => h(TocItem, { href: "#x" }, () => "一节") },
    });
    const title = wrapper.get(".ef-toc__title");
    expect(title.get(".vnode-title").text()).toBe("节点标题");
    expect(wrapper.get("nav").attributes("aria-labelledby")).toBe(
      title.attributes("id"),
    );
    wrapper.unmount();
  });

  it("用户传 aria-label 时优先用它，不再关联标题", () => {
    const wrapper = mountToc({ "aria-label": "文章目录" });
    const nav = wrapper.get("nav");
    expect(nav.attributes("aria-label")).toBe("文章目录");
    expect(nav.attributes("aria-labelledby")).toBeUndefined();
    wrapper.unmount();
  });

  it("有 IntersectionObserver 时观察各小节", async () => {
    const observe = vi.fn();
    const disconnect = vi.fn();

    class FakeObserver {
      observe = observe;
      unobserve = vi.fn();
      disconnect = disconnect;
      takeRecords = () => [];
      root = null;
      rootMargin = "";
      thresholds = [];
      constructor(
        _callback: IntersectionObserverCallback,
        _options?: IntersectionObserverInit,
      ) {}
    }

    vi.stubGlobal(
      "IntersectionObserver",
      FakeObserver as unknown as typeof IntersectionObserver,
    );

    const section = document.createElement("section");
    section.id = "toc-io-target";
    document.body.append(section);

    const wrapper = mount(Toc, {
      slots: {
        default: () =>
          h(TocItem, { href: "#toc-io-target" }, () => "一节"),
      },
    });
    await nextTick();
    await flushPromises();
    await nextTick();

    expect(observe).toHaveBeenCalledWith(section);

    wrapper.unmount();
    section.remove();
  });

  it("offset：数值和字符串都按数值算，判定线不变成 801px", async () => {
    let scrollY = 0;
    Object.defineProperty(window, "scrollY", {
      configurable: true,
      get: () => scrollY,
    });
    const tops: Record<string, number> = { one: 100, two: 900, three: 1700 };
    vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(3200);
    vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(800);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        const top = this.id in tops ? tops[this.id]! - scrollY : 0;
        return rect(top);
      },
    );
    const moveTo = (y: number) => {
      scrollY = y;
      window.dispatchEvent(new Event("scroll"));
    };

    for (const offset of [80, "80" as unknown as number]) {
      const wrapper = mount(Toc, {
        props: { offset },
        slots: {
          default: () => [
            h(TocItem, { href: "#one" }, () => "最新情报"),
            h(TocItem, { href: "#two" }, () => "日常作业"),
            h(TocItem, { href: "#three" }, () => "队员"),
          ],
        },
      });
      const sections = [
        addPageSection("one"),
        addPageSection("two"),
        addPageSection("three"),
      ];
      await nextTick();
      await flushPromises();

      moveTo(818);
      await nextTick();
      expect(
        wrapper.findAll("a")[0]?.attributes("aria-current"),
        `offset=${String(offset)} 在 818 时第一节应当是当前项`,
      ).toBe("location");

      moveTo(819);
      await nextTick();
      expect(
        wrapper.findAll("a")[1]?.attributes("aria-current"),
        `offset=${String(offset)} 在 819 时第二节应当是当前项`,
      ).toBe("location");

      wrapper.unmount();
      for (const section of sections) section.remove();
    }

    // 假窗口滚动值不能留给后面的测试
    scrollY = 0;
  });

  it("target：元素和容器 id 都能接上滚动，id 不会被当地址调用", async () => {
    const scroller = document.createElement("div");
    scroller.id = "toc-scroller";
    const one = document.createElement("h2");
    one.id = "one";
    const two = document.createElement("h2");
    two.id = "two";
    scroller.append(one, two);
    document.body.append(scroller);

    let scrollTop = 0;
    Object.defineProperty(scroller, "scrollTop", {
      configurable: true,
      get: () => scrollTop,
      set: (value: number) => {
        scrollTop = value;
      },
    });
    Object.defineProperty(scroller, "scrollHeight", { configurable: true, value: 2000 });
    Object.defineProperty(scroller, "clientHeight", { configurable: true, value: 400 });
    const tops: Record<string, number> = { one: 100, two: 900 };
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        if (this === scroller) return rect(0, 400, 300);
        return rect(this.id in tops ? tops[this.id]! - scrollTop : 0);
      },
    );

    for (const target of [scroller, scroller.id]) {
      const wrapper = mount(Toc, {
        props: { target },
        slots: {
          default: () => [
            h(TocItem, { href: "#one" }, () => "最新情报"),
            h(TocItem, { href: "#two" }, () => "日常作业"),
          ],
        },
      });
      await nextTick();
      await flushPromises();

      scrollTop = 900;
      scroller.dispatchEvent(new Event("scroll"));
      await nextTick();
      expect(
        wrapper.findAll("a")[1]?.attributes("aria-current"),
        `target=${String(target)} 滚动容器后第二节应当是当前项`,
      ).toBe("location");

      wrapper.unmount();
    }
  });

  it("公开 Props 类型包含 nav 原生属性", () => {
    const props = {
      title: "// 本页",
      offset: 80,
      id: "toc-nav",
      role: "navigation",
      class: "sticky",
      "data-test": "toc",
      "aria-label": "文章目录",
    } satisfies TocProps;
    expect(props.id).toBe("toc-nav");
  });

  it("根节点暴露在组件实例的 root 上，id/class/data-* 也落在 nav", async () => {
    const wrapper = mount(Toc, {
      attrs: { id: "toc-root", class: "my-toc", "data-test": "toc-hook" },
      slots: { default: () => h(TocItem, { href: "#x" }, () => "一节") },
    });
    await nextTick();

    const nav = wrapper.get("nav");
    expect((wrapper.vm as unknown as { root: HTMLElement }).root).toBe(
      nav.element,
    );
    expect(nav.attributes("id")).toBe("toc-root");
    expect(nav.classes()).toContain("my-toc");
    expect(nav.attributes("data-test")).toBe("toc-hook");

    wrapper.unmount();
  });

  it("active-change 在 DOM 提交之后发出，监听器能同步读到 aria-current", async () => {
    const seen: Array<string | null> = [];
    let wrapper: ReturnType<typeof mountToc> | undefined;
    wrapper = mount(Toc, {
      props: { title: "// 本页" },
      attrs: {
        "onActive-change": (section: string | null) => {
          const current = wrapper
            ?.findAll("a")
            .find((link) => link.attributes("aria-current") === "location");
          seen.push(current?.text() ?? section);
        },
      },
      slots: {
        default: () => [
          h(TocItem, { href: "#one" }, () => "最新情报"),
          h(TocItem, { href: "#two", level: 2 }, () => "日常作业"),
          h(TocItem, { href: "#three", level: 3 }, () => "队员"),
        ],
      },
    });
    await nextTick();
    await wrapper.findAll("a")[1]!.trigger("click");
    await nextTick();

    expect(seen.at(-1)).toBe("日常作业");
    wrapper.unmount();
  });

  it("粗条量得到位置时写下当前项的位置和高度", async () => {
    const wrapper = mountToc();
    await nextTick();

    const list = wrapper.get(".ef-toc__list").element as HTMLElement;
    const links = wrapper.findAll("a").map((link) => link.element as HTMLElement);
    vi.spyOn(list, "getBoundingClientRect").mockReturnValue(rect(0, 120, 160));
    vi.spyOn(links[1]!, "getBoundingClientRect").mockReturnValue(rect(36, 36));

    await wrapper.findAll("a")[1]!.trigger("click");
    await nextTick();
    await nextTick();

    expect(list.dataset.indicator).toBe("on");
    expect(list.style.getPropertyValue("--ef-toc-indicator-y")).toBe("36px");
    expect(list.style.getPropertyValue("--ef-toc-indicator-h")).toBe("36px");

    wrapper.unmount();
  });

  it("点一项后这一次滚动是平滑的，停下后还原原来的内联值", async () => {
    vi.useFakeTimers();
    const section = addPageSection("one");
    const wrapper = mountToc();
    await nextTick();
    document.documentElement.style.setProperty("scroll-behavior", "auto");

    await wrapper.findAll("a")[0]!.trigger("click");
    expect(
      document.documentElement.style.getPropertyValue("scroll-behavior"),
    ).toBe("smooth");

    vi.advanceTimersByTime(200);
    expect(
      document.documentElement.style.getPropertyValue("scroll-behavior"),
    ).toBe("auto");

    wrapper.unmount();
    section.remove();
    document.documentElement.removeAttribute("style");
  });

  it("减少动态效果时直接跳，不写内联 scroll-behavior", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation((query: string) => ({
        matches: query.includes("prefers-reduced-motion"),
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );
    const section = addPageSection("one");
    const wrapper = mountToc();
    await nextTick();

    await wrapper.findAll("a")[0]!.trigger("click");
    await nextTick();

    expect(wrapper.findAll("a")[0]?.attributes("aria-current")).toBe("location");
    expect(
      document.documentElement.style.getPropertyValue("scroll-behavior"),
    ).toBe("");

    wrapper.unmount();
    section.remove();
  });

  it("标题缩进、引线和粗条都用物理左侧，RTL 下不翻面", () => {
    const css = tocSource.slice(tocSource.indexOf("<style"));
    const title = css.slice(
      css.indexOf(".ef-toc__title"),
      css.indexOf(".ef-toc__list"),
    );
    expect(title).toContain("padding-left: 1rem;");
    expect(title).not.toContain("padding-inline-start");

    const list = css.slice(css.indexOf(".ef-toc__list"));
    expect(list).toContain("left: 0;");
    expect(list).not.toContain("inset-inline-start");
  });
});
