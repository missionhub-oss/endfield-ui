/*
 * Carousel 的行为测试：渲染、按钮翻页、键盘、循环、槽位/节点标题、
 * 滚动同步、焦点交接、属性契约、keyed 重排，以及 SSR 首帧的幻灯片语义。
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
  vi.restoreAllMocks();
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
    expect(wrapper.attributes("role")).toBe("group");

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

  it("keyed 纯换位后仍按 DOM 顺序给标签、inert 和标题", async () => {
    const items = ref(["a", "b", "c"]);
    const wrapper = mount(Carousel, {
      attachTo: document.body,
      props: { "aria-label": "换位" },
      slots: {
        default: () =>
          items.value.map((title) =>
            h(CarouselSlide, { key: title, title }, () => h("div", title)),
          ),
      },
    });
    await nextTick();

    items.value = ["c", "a", "b"];
    await nextTick();
    // MutationObserver 的回调在微任务里，再让一轮
    await nextTick();

    const slides = wrapper.findAll(".ef-carousel__slide");
    expect(slides.map((slide) => slide.text())).toEqual(["c", "a", "b"]);
    expect(slides[0]!.attributes("aria-label")).toBe("第 1 张，共 3 张");
    expect(slides[0]!.attributes("inert")).toBeUndefined();
    expect(slides[1]!.attributes("inert")).toBeDefined();
    expect(wrapper.find(".ef-carousel__title").text()).toBe("c");
    expect(wrapper.find(".ef-carousel__count").text()).toBe("1 / 3");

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

  it("翻到最后一张后焦点交给轨道，键盘还能翻回去", async () => {
    const wrapper = mountCarousel({ defaultIndex: 1 });
    await nextTick();

    const next = wrapper.findAll(".ef-carousel__controls button")[1]!;
    // 真实点击会先聚焦按钮；jsdom 的 trigger 不会，这里手动补上
    (next.element as HTMLButtonElement).focus();
    await next.trigger("click");
    await nextTick();

    const track = wrapper.get(".ef-carousel__track");
    expect(document.activeElement).toBe(track.element);

    await track.trigger("keydown", { key: "ArrowLeft" });
    expect(wrapper.emitted("update:index")?.at(-1)).toEqual([1]);

    wrapper.unmount();
  });

  it("下标变了轨道滚过去", async () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(400);
    const scrollTo = vi.fn();
    Object.defineProperty(HTMLElement.prototype, "scrollTo", {
      configurable: true,
      value: scrollTo,
    });
    try {
      const wrapper = mountCarousel();
      await nextTick();

      await wrapper.findAll(".ef-carousel__controls button")[1]!.trigger("click");
      await nextTick();
      expect(scrollTo).toHaveBeenLastCalledWith({ left: 400, behavior: "smooth" });

      wrapper.unmount();
    } finally {
      delete (HTMLElement.prototype as { scrollTo?: unknown }).scrollTo;
    }
  });

  it("用户自己滑：停稳 120ms 之后才由位置反推下标", async () => {
    vi.useFakeTimers();
    try {
      vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(400);
      const wrapper = mountCarousel();
      await nextTick();
      const track = wrapper.get(".ef-carousel__track");

      // 滑的途中路过中间位置：还没停稳，不改下标
      await track.trigger("scroll");
      vi.advanceTimersByTime(60);
      expect(wrapper.emitted("update:index")).toBeUndefined();

      track.element.scrollLeft = 800;
      await track.trigger("scroll");
      vi.advanceTimersByTime(120);
      expect(wrapper.emitted("update:index")?.at(-1)).toEqual([2]);
      await nextTick();
      expect(wrapper.find(".ef-carousel__count").text()).toBe("3 / 3");

      wrapper.unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it("indicator 画一排短横，计数和短横都在 aria-hidden 里", async () => {
    const wrapper = mountCarousel({ indicator: true });
    await nextTick();

    const dashes = wrapper.findAll(".ef-dash-indicator__dash");
    expect(dashes).toHaveLength(3);
    expect(dashes.filter((dash) => dash.attributes("data-current") !== undefined)).toHaveLength(1);
    expect(
      wrapper.get(".ef-carousel__count").element.closest('[aria-hidden="true"]'),
    ).not.toBeNull();

    wrapper.unmount();
  });

  it("说明区播报当前位置，宽高比挂在根上", async () => {
    const wrapper = mountCarousel({ ratio: "21/9" });
    await nextTick();

    expect(wrapper.attributes("data-ratio")).toBe("21/9");
    expect(wrapper.get(".ef-carousel__live").attributes("aria-live")).toBe("polite");
    expect(wrapper.get(".ef-carousel__live .ef-carousel__sr-only").text()).toBe(
      "第 1 张，共 3 张",
    );

    wrapper.unmount();
  });

  it("固定的分组语义和比例不被调用方同名属性覆盖", async () => {
    const wrapper = mount(Carousel, {
      attachTo: document.body,
      props: { "aria-label": "玩法介绍" },
      attrs: {
        class: "my-carousel",
        role: "region",
        "aria-roledescription": "画廊",
        "data-ratio": "1/1",
      },
      slots: { default: () => h(CarouselSlide, null, () => h("div")) },
    });
    await nextTick();

    expect(wrapper.attributes("role")).toBe("group");
    expect(wrapper.attributes("aria-roledescription")).toBe("轮播");
    expect(wrapper.attributes("data-ratio")).toBe("16/9");
    // 普通 class 仍要合并进来，不能被 inheritAttrs:false 吞掉
    expect(wrapper.classes()).toContain("my-carousel");

    wrapper.unmount();
  });

  it("幻灯片的 role / aria-label / inert / data-current 由组件锁死", async () => {
    const wrapper = mount(Carousel, {
      attachTo: document.body,
      props: { "aria-label": "锁定" },
      slots: {
        default: () =>
          h(
            CarouselSlide,
            {
              role: "region",
              "aria-label": "外部名称",
              inert: true,
              "data-current": "外部",
            },
            () => h("div"),
          ),
      },
    });
    await nextTick();

    const slide = wrapper.get(".ef-carousel__slide");
    expect(slide.attributes("role")).toBe("group");
    expect(slide.attributes("aria-roledescription")).toBe("幻灯片");
    expect(slide.attributes("aria-label")).toBe("第 1 张，共 1 张");
    expect(slide.attributes("inert")).toBeUndefined();
    expect(slide.attributes("data-current")).toBe("");

    wrapper.unmount();
  });

  it("标题和说明可以是 VNode，不会是 [object Object]", async () => {
    const wrapper = mount(Carousel, {
      props: { "aria-label": "节点标题" },
      slots: {
        default: () =>
          h(
            CarouselSlide,
            {
              title: h("strong", "节点标题"),
              description: h("em", "节点说明"),
            },
            () => h("div", "媒体"),
          ),
      },
    });
    await nextTick();

    expect(wrapper.find(".ef-carousel__title strong").text()).toBe("节点标题");
    expect(wrapper.find(".ef-carousel__description em").text()).toBe("节点说明");
    expect(wrapper.text()).not.toContain("[object Object]");

    wrapper.unmount();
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

  it("条件槽位出现/消失时，标题和说明立即跟上", async () => {
    const show = ref(false);
    const wrapper = mount(Carousel, {
      props: { "aria-label": "条件槽位" },
      slots: {
        default: () =>
          h(CarouselSlide, { title: "回退标题" }, {
            default: () => h("div", "媒体"),
            title: show.value ? () => h("strong", "后到标题") : undefined,
            description: show.value ? () => h("span", "后到说明") : undefined,
          }),
      },
    });
    await nextTick();
    expect(wrapper.find(".ef-carousel__title").text()).toBe("回退标题");
    expect(wrapper.find(".ef-carousel__description").exists()).toBe(false);

    show.value = true;
    await nextTick();
    expect(wrapper.find(".ef-carousel__title").text()).toBe("后到标题");
    expect(wrapper.find(".ef-carousel__description").text()).toBe("后到说明");

    show.value = false;
    await nextTick();
    expect(wrapper.find(".ef-carousel__title").text()).toBe("回退标题");
    expect(wrapper.find(".ef-carousel__description").exists()).toBe(false);

    wrapper.unmount();
  });

  it("翻页钮只有图标，可访问名称来自 aria-label", async () => {
    const wrapper = mountCarousel();
    await nextTick();

    const buttons = wrapper.findAll(".ef-carousel__controls button");
    expect(buttons[0]!.attributes("aria-label")).toBe("上一张");
    expect(buttons[1]!.attributes("aria-label")).toBe("下一张");
    // 按钮里不再塞重复的隐藏文字
    expect(wrapper.find(".ef-carousel__controls .ef-carousel__sr-only").exists()).toBe(
      false,
    );
    // 图标对读屏隐藏，名称不会读两遍
    expect(buttons[0]!.find("svg").attributes("aria-hidden")).toBe("true");

    wrapper.unmount();
  });

  it("CarouselSlide 放在外面会报错", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      mount(CarouselSlide, { slots: { default: () => h("div") } }),
    ).toThrow(/Carousel/);
    error.mockRestore();
  });
});
