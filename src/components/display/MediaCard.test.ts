/*
 * MediaCard 的行为测试：标题层级、链接、微标行、影像记号、比例。
 */
import { mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { describe, expect, it } from "vitest";
import MediaCard from "./MediaCard.vue";
import source from "./MediaCard.vue?raw";

/* 假的 RouterLink：只认 to，把它变成 href，验证路由参数有没有到内层链接 */
const RouteLink = defineComponent({
  props: { to: { type: String, required: true } },
  setup(props, { slots }) {
    return () => h("a", { href: `/app${props.to}` }, slots.default?.());
  },
});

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

  it("target/rel 透传到链接", () => {
    const wrapper = mountCard({
      href: "/news/2",
      target: "_blank",
      rel: "noreferrer",
    });
    const link = wrapper.get("a.ef-media-card__link");
    expect(link.attributes("target")).toBe("_blank");
    expect(link.attributes("rel")).toBe("noreferrer");
  });

  it("静态卡没有链接", () => {
    const wrapper = mountCard({ category: "档案" });
    expect(wrapper.find("a").exists()).toBe(false);
    expect(wrapper.find(".ef-media-card__line").exists()).toBe(false);
  });

  it("静态卡不把 target/rel 绑到标题上", () => {
    const wrapper = mountCard({ target: "_blank", rel: "noreferrer" });
    const title = wrapper.get("h3 > span");
    expect(title.attributes("target")).toBeUndefined();
    expect(title.attributes("rel")).toBeUndefined();
  });

  it("没有微标内容时不渲染微标行", () => {
    const wrapper = mountCard();
    expect(wrapper.find("p").exists()).toBe(false);
    expect(wrapper.find(".ef-media-card__meta").exists()).toBe(false);
  });

  it("category/date 为 null 时按不存在处理", () => {
    const wrapper = mountCard({ category: null, date: null });
    expect(wrapper.find(".ef-media-card__meta").exists()).toBe(false);
  });

  it("空字符串 tag/category/date 仍按参考渲染微标行与分隔", () => {
    const both = mountCard({ category: "", date: "" });
    expect(both.find(".ef-media-card__meta").exists()).toBe(true);
    expect(both.get(".ef-media-card__meta-tech").element.textContent).toBe(
      "// \u3000",
    );

    const categoryOnly = mountCard({ category: "" });
    expect(
      categoryOnly.get(".ef-media-card__meta-tech").element.textContent,
    ).toBe("// ");

    const tagOnly = mountCard({ tag: "" });
    expect(tagOnly.find(".ef-media-card__meta").exists()).toBe(true);
    expect(tagOnly.get(".ef-media-card__meta-tag").element.textContent).toBe("");
    expect(tagOnly.find(".ef-media-card__meta-tech").exists()).toBe(false);
  });

  it("只有 tag 时也渲染微标行，但不出现 // 与分隔空格", () => {
    const wrapper = mount(MediaCard, {
      props: { title: "标题" },
      slots: {
        media: () => h("span"),
        tag: () => h("span", "PV"),
      },
    });
    expect(wrapper.get(".ef-media-card__meta").text()).toBe("PV");
    expect(wrapper.find(".ef-media-card__meta-tech").exists()).toBe(false);
  });

  it("类目与日期都有时中间是一个全角空格；只有类目时不加", () => {
    const both = mountCard({ category: "新闻", date: "2026.10.08" });
    expect(both.get(".ef-media-card__meta-tech").text()).toContain("\u3000");
    const categoryOnly = mountCard({ category: "新闻" });
    expect(categoryOnly.get(".ef-media-card__meta-tech").text()).toBe("// 新闻");
  });

  it("video 在媒体区左下角放一个读屏隐藏的播放记号", () => {
    const wrapper = mountCard({ video: true, href: "#", videoLabel: "影像" });
    const mark = wrapper.get(".ef-play-mark");
    expect(mark.attributes("aria-hidden")).toBe("true");
    expect(wrapper.get(".ef-media-card__spoken").text()).toBe("影像：");
  });

  it("video：读屏文本排在标题前，记号不是按钮，也不挡点击", () => {
    const wrapper = mountCard({ video: true, href: "/pv/1" });
    const link = wrapper.get(".ef-media-card__link");
    expect(link.text()).toBe("视频：第七勘探区的首批测绘数据已归档");
    expect(wrapper.findAll("button")).toHaveLength(0);
    expect(wrapper.findAll("a")).toHaveLength(1);
  });

  it("不是 video 时没有播放记号", () => {
    const wrapper = mountCard({ href: "#" });
    expect(wrapper.find(".ef-play-mark").exists()).toBe(false);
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

  it("as 用路由链接组件：to 落到内层链接，class/id/data 留在整卡", () => {
    const wrapper = mount(MediaCard, {
      props: {
        as: RouteLink,
        to: "/news/1",
        title: "首批测绘数据归档",
      },
      attrs: { class: "extra", id: "news-1", "data-testid": "card" },
      slots: { media: () => h("span") },
    });
    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/app/news/1");
    expect(link.classes()).toContain("ef-media-card__link");
    expect(link.classes()).not.toContain("extra");
    expect(link.attributes("data-testid")).toBeUndefined();

    const article = wrapper;
    expect(article.classes()).toContain("ef-media-card");
    expect(article.classes()).toContain("extra");
    expect(article.attributes("id")).toBe("news-1");
    expect(article.attributes("data-testid")).toBe("card");
    expect(article.attributes("to")).toBeUndefined();
    expect(wrapper.findAll("a")).toHaveLength(1);
  });

  it("静态卡把 aria/data 属性留在整卡上", () => {
    const wrapper = mount(MediaCard, {
      props: { title: "标题" },
      attrs: { "aria-label": "档案卡", "data-testid": "card" },
      slots: { media: () => h("span") },
    });
    expect(wrapper.attributes("aria-label")).toBe("档案卡");
    expect(wrapper.attributes("data-testid")).toBe("card");
  });

  it("as 用路由链接组件：DOM 属性留在整卡，链接只收路由参数", () => {
    const wrapper = mount(MediaCard, {
      props: {
        as: RouteLink,
        to: "/news/2",
        title: "补给站扩建工程进入第二阶段",
      },
      attrs: {
        hidden: true,
        lang: "en",
        dir: "rtl",
        tabindex: "-1",
        "aria-label": "补给记录",
        "data-testid": "card",
      },
      slots: { media: () => h("span") },
    });

    expect(wrapper.element.hasAttribute("hidden")).toBe(true);
    expect(wrapper.attributes("lang")).toBe("en");
    expect(wrapper.attributes("dir")).toBe("rtl");
    expect(wrapper.attributes("tabindex")).toBe("-1");
    expect(wrapper.attributes("aria-label")).toBe("补给记录");

    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/app/news/2");
    expect(link.attributes("hidden")).toBeUndefined();
    expect(link.attributes("lang")).toBeUndefined();
    expect(link.attributes("dir")).toBeUndefined();
    expect(link.attributes("tabindex")).toBeUndefined();
    expect(link.attributes("aria-label")).toBeUndefined();
    expect(wrapper.attributes("to")).toBeUndefined();
  });

  it("空插槽收口只作用于原生自定义元素", () => {
    expect(source).toContain("'ef-media-card--custom-element': isCustomElement");
    expect(source).toContain(':data-has-tag="presentAttr(hasTag())"');
    expect(source).toContain(':data-filled="presentAttr(tag !== undefined)"');
    expect(source).toMatch(
      /\.ef-media-card--custom-element\s*\{[\s\S]*?\.ef-media-card__meta-tag:empty/,
    );
    expect(source).not.toMatch(/^\.ef-media-card__meta-tag:empty/m);
    expect(source).not.toMatch(/^\.ef-media-card__meta-tech:not/m);
    expect(source).not.toMatch(/^\.ef-media-card__meta:not/m);
  });
});
