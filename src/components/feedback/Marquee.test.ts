/*
 * Marquee 的行为测试：两份内容、时长与间隔、暂停、放得下就不动。
 */
import { mount, type VueWrapper } from "@vue/test-utils";
import { nextTick } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import Marquee from "./Marquee.vue";

/** 假装一份内容宽 300px、容器宽 `container` px */
function mockWidths(container: number) {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    width: 300,
  } as DOMRect);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(container);
}

const track = (wrapper: VueWrapper) => wrapper.element.firstElementChild as HTMLElement;

describe("Marquee", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("内容渲染两份，副本对读屏隐藏且不可聚焦", () => {
    const wrapper = mount(Marquee, {
      slots: { default: '<a href="#">ENDFIELD</a>' },
    });
    const copies = wrapper.findAll(".ef-marquee__copy");
    expect(copies).toHaveLength(2);
    expect(copies[0]!.attributes("aria-hidden")).toBeUndefined();
    expect(copies[1]!.attributes("aria-hidden")).toBe("true");
    expect(copies[1]!.attributes("inert")).toBeDefined();
    expect(wrapper.findAll("a")).toHaveLength(2);
    // 读屏只该读到第一份：副本里的链接不在可访问树里
    const accessibleLinks = wrapper
      .findAll("a")
      .filter((link) => link.element.closest('[aria-hidden="true"]') === null);
    expect(accessibleLinks).toHaveLength(1);
  });

  it("duration 写成动画时长，gap 是两份之间的间隔", () => {
    const wrapper = mount(Marquee, {
      props: { duration: 32, gap: "4rem" },
      slots: { default: "ENDFIELD" },
    });
    const inner = track(wrapper);
    expect(inner.className).toContain("is-animated");
    expect(inner.style.animationDuration).toBe("32s");
    expect((inner.children[0] as HTMLElement).style.marginRight).toBe("4rem");
  });

  it("paused 停住动画", () => {
    const wrapper = mount(Marquee, { props: { paused: true }, slots: { default: "ENDFIELD" } });
    expect(track(wrapper).className).toContain("is-paused");
  });

  it("pauseOnHover 可以关掉", async () => {
    const wrapper = mount(Marquee, { slots: { default: "ENDFIELD" } });
    expect(track(wrapper).className).toContain("is-pausable");

    await wrapper.setProps({ pauseOnHover: false });
    expect(track(wrapper).className).not.toContain("is-pausable");
  });

  it("overflowOnly：放得下就不动，只渲染一份", () => {
    mockWidths(400);
    const wrapper = mount(Marquee, {
      props: { overflowOnly: true },
      slots: { default: "短句" },
    });
    expect(wrapper.attributes("data-moving")).toBeUndefined();
    expect(wrapper.findAll(".ef-marquee__copy")).toHaveLength(1);
    expect(track(wrapper).className).not.toContain("is-animated");
  });

  it("overflowOnly：放不下才动起来", async () => {
    mockWidths(200);
    const wrapper = mount(Marquee, {
      props: { overflowOnly: true },
      slots: { default: "一段比容器长的文字" },
    });
    await nextTick();
    expect(wrapper.attributes("data-moving")).toBe("");
    expect(wrapper.findAll(".ef-marquee__copy")).toHaveLength(2);
    expect(track(wrapper).className).toContain("is-animated");
  });
});
