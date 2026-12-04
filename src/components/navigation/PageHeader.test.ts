/*
 * PageHeader 行为测试：标题层级、槽位顺序、分隔与吸顶、入场。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { h } from "vue";
import PageHeader from "./PageHeader.vue";
import PageHeaderBack from "./PageHeaderBack.vue";

function createHeader(props: Record<string, unknown> = {}, extraSlots = {}) {
  return mount(PageHeader, {
    props: { title: "档案", ...props },
    slots: {
      actions: () => h("button", { type: "button" }, "新建记录"),
      ...extraSlots,
    },
  });
}

describe("PageHeader", () => {
  it("是一个 header，标题默认是一级标题", () => {
    const wrapper = createHeader();
    expect(wrapper.element.tagName).toBe("HEADER");
    expect(wrapper.get("h1").text()).toBe("档案");
  });

  it("level 换标题的层级", () => {
    const wrapper = createHeader({ level: 2 });
    expect(wrapper.find("h1").exists()).toBe(false);
    expect(wrapper.get("h2").text()).toBe("档案");
  });

  it("各格按顺序排：面包屑、微文字行、返回、标题、说明、行动、下面的一行", () => {
    const wrapper = createHeader(
      {
        meta: "// ARCHIVE",
        description: "按站点和月份归档。",
      },
      {
        breadcrumb: () =>
          h("nav", { "aria-label": "面包屑" }, "站点 / 档案"),
        back: () => h(PageHeaderBack, { ariaLabel: "返回档案" }),
        default: () => h("p", "下面的一行"),
      },
    );

    const order = [
      wrapper.get('nav[aria-label="面包屑"]').element,
      wrapper.get(".ef-page-header__meta").element,
      wrapper.get("button[aria-label='返回档案']").element,
      wrapper.get("h1").element,
      wrapper.get(".ef-page-header__description").element,
      wrapper.get("[data-actions]").element,
      wrapper.findAll("p").at(-1)!.element,
    ];

    for (let index = 1; index < order.length; index += 1) {
      expect(
        order[index - 1]!.compareDocumentPosition(order[index]!) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });

  it("没给的格子为空：容器还在，但不放内容", () => {
    const wrapper = mount(PageHeader, { props: { title: "档案" } });
    expect(wrapper.get("[data-actions]").text()).toBe("");
    expect(wrapper.get(".ef-page-header__meta").text()).toBe("");
    expect(wrapper.get(".ef-page-header__description").text()).toBe("");
    expect(wrapper.get(".ef-page-header__back").text()).toBe("");
  });

  it("breadcrumb 属性在没有插槽时直接显示", () => {
    const wrapper = createHeader({ breadcrumb: "站点 / 档案" });
    expect(wrapper.text()).toContain("站点 / 档案");
  });

  it("原生属性照常落到 header 上", () => {
    const wrapper = mount(PageHeader, {
      props: { title: "档案" },
      attrs: { id: "page", "aria-label": "档案页" },
    });
    expect(wrapper.attributes("id")).toBe("page");
    expect(wrapper.attributes("aria-label")).toBe("档案页");
  });

  it("divider 加一条底线；sticky 吸顶并自带实底和底线", async () => {
    const wrapper = createHeader({ divider: true });
    expect(wrapper.classes()).toContain("ef-page-header--divider");
    expect(wrapper.classes()).not.toContain("ef-page-header--sticky");

    await wrapper.setProps({ divider: false, sticky: true });
    expect(wrapper.classes()).toContain("ef-page-header--sticky");
    expect(wrapper.attributes("data-sticky")).toBe("");
  });

  it("入场：微文字行 → 标题 → 说明依次晚 100ms；能点的不参加", () => {
    const wrapper = createHeader(
      { meta: "// ARCHIVE", description: "按站点和月份归档。" },
      { back: () => h(PageHeaderBack) },
    );
    const meta = wrapper.get(".ef-page-header__meta");
    const heading = wrapper.get("h1");
    const description = wrapper.get(".ef-page-header__description");

    expect(meta.classes()).toContain("ef-page-header__enter");
    expect(meta.classes()).not.toContain("ef-page-header__enter--delay-1");
    expect(heading.classes()).toContain("ef-page-header__enter");
    expect(heading.classes()).toContain("ef-page-header__enter--delay-1");
    expect(description.classes()).toContain("ef-page-header__enter--delay-2");

    expect(wrapper.get("[data-actions]").classes()).not.toContain(
      "ef-page-header__enter",
    );
    expect(wrapper.get(".ef-page-header__back").classes()).not.toContain(
      "ef-page-header__enter",
    );
  });

  it("入场：没有微文字行时从标题起", () => {
    const wrapper = createHeader({ description: "按站点和月份归档。" });
    expect(wrapper.get("h1").classes()).not.toContain(
      "ef-page-header__enter--delay-1",
    );
    expect(wrapper.get(".ef-page-header__description").classes()).toContain(
      "ef-page-header__enter--delay-1",
    );
  });

  it("入场：meta 是空字符串时也当作没有，标题不延迟", () => {
    const wrapper = createHeader({
      meta: "",
      description: "按站点和月份归档。",
    });
    expect(wrapper.get(".ef-page-header__meta").text()).toBe("");
    expect(wrapper.get("h1").classes()).not.toContain(
      "ef-page-header__enter--delay-1",
    );
    expect(wrapper.get(".ef-page-header__description").classes()).toContain(
      "ef-page-header__enter--delay-1",
    );
  });

  it("吸顶的页头、animate=false 的页头不播", async () => {
    const wrapper = createHeader({
      meta: "// ARCHIVE",
      description: "说明",
      sticky: true,
    });
    expect(wrapper.html()).not.toContain("ef-page-header__enter");

    await wrapper.setProps({ sticky: false, animate: false });
    expect(wrapper.html()).not.toContain("ef-page-header__enter");
    expect(wrapper.attributes("animate")).toBeUndefined();
  });

  it("title 插槽优先于 title 属性", () => {
    const wrapper = mount(PageHeader, {
      props: { title: "属性标题" },
      slots: { title: () => h("span", "插槽标题") },
    });
    expect(wrapper.get("h1").text()).toBe("插槽标题");
  });
});
