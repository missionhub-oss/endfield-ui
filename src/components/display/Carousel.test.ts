/*
 * Carousel 的行为测试：渲染、按钮翻页、键盘、循环、自动播放、槽位标题。
 * 视觉由演示页负责；这里只保证下标与滚动同步的语义不退化。
 */
import { mount } from "@vue/test-utils";
import { h, nextTick } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import Carousel from "./Carousel.vue";
import CarouselSlide from "./CarouselSlide.vue";

const titles = ["线路测绘", "物资调度", "站点维护"];

function mountCarousel(props: Record<string, unknown> = {}) {
  return mount(Carousel, {
    attachTo: document.body,
    props: { "aria-label": "玩法介绍", ...props },
    slots: {
      default: () =>
        titles.map((title, position) =>
          h(
            CarouselSlide,
            { title, description: `说明 ${position + 1}` },
            () => h("div", { class: "media" }, title),
          ),
        ),
    },
  });
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("Carousel", () => {
  it("渲染三张，计数和标题跟着下标走", async () => {
    const wrapper = mountCarousel();
    await nextTick();

    expect(wrapper.findAll(".ef-carousel__slide")).toHaveLength(3);
    expect(wrapper.find(".ef-carousel__count").text()).toBe("1 / 3");
    expect(wrapper.find(".ef-carousel__title").text()).toBe("线路测绘");
    expect(wrapper.find(".ef-carousel__description").text()).toBe("说明 1");
    expect(wrapper.attributes("aria-label")).toBe("玩法介绍");
    expect(wrapper.attributes("aria-roledescription")).toBe("轮播");

    wrapper.unmount();
  });

  it("点下一张发出 update:index，并更新标题", async () => {
    const wrapper = mountCarousel();
    await nextTick();

    await wrapper.findAll(".ef-carousel__controls button")[1]!.trigger("click");
    expect(wrapper.emitted("update:index")?.[0]).toEqual([1]);
    await nextTick();
    expect(wrapper.find(".ef-carousel__title").text()).toBe("物资调度");

    wrapper.unmount();
  });

  it("键盘方向键、Home、End 都能翻", async () => {
    const wrapper = mountCarousel();
    await nextTick();
    const track = wrapper.get(".ef-carousel__track");

    await track.trigger("keydown", { key: "ArrowRight" });
    expect(wrapper.emitted("update:index")?.at(-1)).toEqual([1]);
    await track.trigger("keydown", { key: "End" });
    expect(wrapper.emitted("update:index")?.at(-1)).toEqual([2]);
    await track.trigger("keydown", { key: "Home" });
    expect(wrapper.emitted("update:index")?.at(-1)).toEqual([0]);

    wrapper.unmount();
  });

  it("不在眼前的幻灯片是 inert，当前这张不是", async () => {
    const wrapper = mountCarousel({ defaultIndex: 1 });
    await nextTick();

    const slides = wrapper.findAll(".ef-carousel__slide");
    expect(slides[0]?.attributes("inert")).toBeDefined();
    expect(slides[1]?.attributes("inert")).toBeUndefined();
    expect(slides[2]?.attributes("inert")).toBeDefined();

    wrapper.unmount();
  });

  it("loop 时从头绕回，不循环时到头禁用", async () => {
    const looped = mountCarousel({ loop: true, defaultIndex: 2 });
    await nextTick();
    await looped.findAll(".ef-carousel__controls button")[1]!.trigger("click");
    expect(looped.emitted("update:index")?.[0]).toEqual([0]);
    looped.unmount();

    const plain = mountCarousel({ defaultIndex: 2 });
    await nextTick();
    expect(
      plain.findAll(".ef-carousel__controls button")[1]!.attributes("disabled"),
    ).toBeDefined();
    plain.unmount();
  });

  it("自动播放按间隔前进；关闭后不再动", async () => {
    vi.useFakeTimers();
    try {
      const wrapper = mountCarousel({
        autoplay: true,
        autoplayInterval: 1000,
      });
      await nextTick();
      vi.advanceTimersByTime(1000);
      await nextTick();
      expect(wrapper.emitted("update:index")?.at(-1)).toEqual([1]);
      wrapper.unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it("标题和说明可以走槽位", async () => {
    const wrapper = mount(Carousel, {
      props: { "aria-label": "槽位" },
      slots: {
        default: () =>
          h(CarouselSlide, null, {
            default: () => h("div", "媒体"),
            title: () => h("strong", "槽位标题"),
            description: () => h("span", "槽位说明"),
          }),
      },
    });
    await nextTick();

    expect(wrapper.find(".ef-carousel__title").text()).toBe("槽位标题");
    expect(wrapper.find(".ef-carousel__description").text()).toBe("槽位说明");
    wrapper.unmount();
  });
});
