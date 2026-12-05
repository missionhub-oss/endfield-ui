/*
 * CarouselSlide 的行为测试：位置标签、当前/非当前的 inert、外部属性透传，
 * 以及固定语义不被同名属性改写。组合行为（翻页、滚动、键位）由 Carousel.test.ts 覆盖。
 */
import { mount } from "@vue/test-utils";
import { h, nextTick } from "vue";
import { afterEach, describe, expect, it } from "vitest";
import Carousel from "./Carousel.vue";
import CarouselSlide from "./CarouselSlide.vue";

function mountSlides(count = 3) {
  return mount(Carousel, {
    attachTo: document.body,
    props: { "aria-label": "站点介绍", defaultIndex: 1 },
    slots: {
      default: () =>
        Array.from({ length: count }, (_, position) =>
          h(
            CarouselSlide,
            { key: position, title: `第 ${position + 1} 张` },
            () => h("div", { class: "media" }, `媒体 ${position + 1}`),
          ),
        ),
    },
  });
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("CarouselSlide", () => {
  it("报告自己是第几张，只有当前这张不是 inert", async () => {
    const wrapper = mountSlides();
    await nextTick();

    const slides = wrapper.findAll(".ef-carousel__slide");
    expect(slides.map((slide) => slide.attributes("aria-label"))).toEqual([
      "第 1 张，共 3 张",
      "第 2 张，共 3 张",
      "第 3 张，共 3 张",
    ]);
    expect(slides[1]!.attributes("inert")).toBeUndefined();
    expect(slides[1]!.attributes("data-current")).toBe("");
    expect(slides[0]!.attributes("inert")).toBe("true");
    expect(slides[2]!.attributes("inert")).toBe("true");

    wrapper.unmount();
  });

  it("普通 div 属性照常落到根节点，固定的语义不被覆盖", async () => {
    const wrapper = mount(Carousel, {
      attachTo: document.body,
      props: { "aria-label": "透传" },
      slots: {
        default: () =>
          h(
            CarouselSlide,
            {
              id: "scene-1",
              class: "my-slide",
              "data-scene": "canal",
              role: "region",
              "aria-label": "外部名称",
            },
            () => h("div", { class: "media" }),
          ),
      },
    });
    await nextTick();

    const slide = wrapper.get(".ef-carousel__slide");
    expect(slide.attributes("id")).toBe("scene-1");
    expect(slide.classes()).toContain("my-slide");
    expect(slide.attributes("data-scene")).toBe("canal");
    expect(slide.attributes("role")).toBe("group");
    expect(slide.attributes("aria-roledescription")).toBe("幻灯片");
    expect(slide.attributes("aria-label")).toBe("第 1 张，共 1 张");

    wrapper.unmount();
  });

  it("只有一张时没有兄弟幻灯片，仍是当前张", async () => {
    const wrapper = mountSlides(1);
    await nextTick();

    const slide = wrapper.get(".ef-carousel__slide");
    expect(slide.attributes("aria-label")).toBe("第 1 张，共 1 张");
    expect(slide.attributes("inert")).toBeUndefined();

    wrapper.unmount();
  });
});
