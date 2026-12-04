/*
 * Toc 的行为测试：语义结构、层级、点击后当前项与事件、无标题时的读屏名称。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { h, nextTick } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import Toc from "./Toc.vue";
import TocItem from "./TocItem.vue";

afterEach(() => {
  vi.unstubAllGlobals();
});

function mountToc() {
  return mount(Toc, {
    props: { title: "// 本页" },
    slots: {
      default: () => [
        h(TocItem, { href: "#one" }, () => "最新情报"),
        h(TocItem, { href: "#two", level: 2 }, () => "日常作业"),
        h(TocItem, { href: "#three", level: 3 }, () => "队员"),
      ],
    },
  });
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
});
