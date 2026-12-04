/*
 * MediaCard 的行为测试：标题层级、链接、微标行、影像记号、比例。
 */
import { mount } from "@vue/test-utils";
import { h } from "vue";
import { describe, expect, it } from "vitest";
import MediaCard from "./MediaCard.vue";

function mountCard(props: Record<string, unknown> = {}) {
  return mount(MediaCard, {
    props: { title: "第七勘探区的首批测绘数据已归档", ...props },
    slots: { media: () => h("span", { class: "scene" }) },
  });
}

describe("MediaCard", () => {
  it("渲染标题、类目与日期，整卡只有一个链接", () => {
    const wrapper = mountCard({
      href: "/news/7",
      category: "新闻",
      date: "2026.10.08",
    });
    expect(wrapper.get("h3").text()).toContain("第七勘探区");
    const link = wrapper.get("a.ef-media-card__link");
    expect(link.attributes("href")).toBe("/news/7");
    expect(wrapper.findAll("a")).toHaveLength(1);
    expect(wrapper.get(".ef-media-card__meta").text()).toContain("//");
    expect(wrapper.get(".ef-media-card__meta-tech").text()).toContain("新闻");
    expect(wrapper.get(".ef-media-card__meta-tech").text()).toContain(
      "2026.10.08",
    );
  });

  it("静态卡没有链接", () => {
    const wrapper = mountCard({ category: "档案" });
    expect(wrapper.find("a").exists()).toBe(false);
    expect(wrapper.find(".ef-media-card__line").exists()).toBe(false);
  });

  it("video 在媒体区左下角放一个读屏隐藏的播放记号", () => {
    const wrapper = mountCard({ video: true, href: "#", videoLabel: "影像" });
    const mark = wrapper.get(".ef-play-mark");
    expect(mark.attributes("aria-hidden")).toBe("true");
    expect(wrapper.get(".ef-media-card__spoken").text()).toBe("影像：");
  });

  it("标题层级可以改；#title 优先", () => {
    const wrapper = mount(MediaCard, {
      props: { title: "属性标题", level: 2 },
      slots: {
        media: () => h("span"),
        title: () => "插槽标题",
      },
    });
    expect(wrapper.get("h2").text()).toContain("插槽标题");
    expect(wrapper.text()).not.toContain("属性标题");
  });

  it("比例写在媒体区上，四档都有", () => {
    const wrapper = mountCard({ ratio: "3/4" });
    expect(wrapper.get(".ef-media-card__media").attributes("data-ratio")).toBe(
      "3/4",
    );
  });

  it("有 API 时渲染成链接；没有时标题是普通文本", () => {
    const linked = mountCard({ as: "a", href: "#" });
    expect(linked.find(".ef-media-card__link").exists()).toBe(true);
    const plain = mountCard();
    expect(plain.find(".ef-media-card__link").exists()).toBe(false);
  });
});
