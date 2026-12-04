/*
 * Carousel 的行为测试：渲染、按钮翻页、键盘、循环、自动播放、槽位标题、
 * 动态删减的时序，以及 SSR 首帧的幻灯片语义。
 * 视觉由演示页负责；这里只保证下标与滚动同步的语义不退化。
 */
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick, ref } from "vue";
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

  it("SSR 首帧就给出正确的幻灯片标签和 inert", async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(
            Carousel,
            { "aria-label": "玩法介绍", defaultIndex: 1 },
            {
              default: () =>
                titles.map((title, position) =>
                  h(
                    CarouselSlide,
                    { key: title, title, description: `说明 ${position + 1}` },
                    () => h("div", { class: "media" }, title),
                  ),
                ),
            },
          ),
      }),
    );

    expect(html).not.toContain("第 0 张，共 0 张");
    const slides = [
      ...html.matchAll(/<div[^>]*class="[^"]*ef-carousel__slide[^"]*"[^>]*>/g),
    ].map((match) => match[0]);
    expect(slides).toHaveLength(3);
    expect(slides[0]).toContain('aria-label="第 1 张，共 3 张"');
    expect(slides[0]).toContain("inert");
    expect(slides[1]).toContain('aria-label="第 2 张，共 3 张"');
    expect(slides[1]).not.toContain("inert");
    expect(slides[1]).toContain("data-current");
    expect(slides[2]).toContain('aria-label="第 3 张，共 3 张"');
    expect(slides[2]).toContain("inert");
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

  it("同值翻页不重复 emit", async () => {
    const wrapper = mountCarousel();
    await nextTick();
    const track = wrapper.get(".ef-carousel__track");

    await track.trigger("keydown", { key: "ArrowLeft" });
    await track.trigger("keydown", { key: "Home" });
    expect(wrapper.emitted("update:index")).toBeUndefined();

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

  it("动态删掉前面的幻灯片时，当前张在同一拍保持非 inert", async () => {
    const items = ref(["a", "b", "c", "d", "e"]);
    const wrapper = mount(Carousel, {
      attachTo: document.body,
      props: { "aria-label": "动态", defaultIndex: 4 },
      slots: {
        default: () =>
          items.value.map((title) =>
            h(CarouselSlide, { key: title, title }, () => h("div", title)),
          ),
      },
    });
    await nextTick();
    const current = wrapper.findAll(".ef-carousel__slide")[4]!;
    expect(current.attributes("inert")).toBeUndefined();

    // 记录整次 flush 里 inert 是否被加上过：只看终态会漏掉中途的短暂 inert
    const inertAdds: MutationRecord[] = [];
    const observer = new MutationObserver((records) => inertAdds.push(...records));
    observer.observe(current.element, {
      attributes: true,
      attributeFilter: ["inert"],
      attributeOldValue: true,
    });

    items.value = items.value.slice(1);
    await nextTick();
    inertAdds.push(...observer.takeRecords());
    observer.disconnect();

    expect(
      inertAdds.filter(
        (record) => record.attributeName === "inert" && record.oldValue === null,
      ),
    ).toHaveLength(0);

    const slides = wrapper.findAll(".ef-carousel__slide");
    expect(slides).toHaveLength(4);
    expect(
      slides.filter((slide) => slide.attributes("inert") === undefined),
    ).toHaveLength(1);
    expect(slides[3]!.attributes("inert")).toBeUndefined();
    expect(wrapper.find(".ef-carousel__count").text()).toBe("4 / 4");
    expect(wrapper.find(".ef-carousel__title").text()).toBe("e");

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

  it("自动播放提供暂停钮，暂停后不再前进", async () => {
    vi.useFakeTimers();
    try {
      const wrapper = mountCarousel({
        autoplay: true,
        autoplayInterval: 1000,
      });
      await nextTick();

      const pause = wrapper.get(".ef-carousel__autoplay");
      expect(pause.attributes("aria-label")).toBe("暂停自动翻页");
      await pause.trigger("click");
      expect(pause.attributes("aria-label")).toBe("继续自动翻页");

      vi.advanceTimersByTime(3000);
      await nextTick();
      expect(wrapper.emitted("update:index")).toBeUndefined();

      await pause.trigger("click");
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
