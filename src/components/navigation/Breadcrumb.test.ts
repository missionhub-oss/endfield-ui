/*
 * Breadcrumb 的行为测试：导航地标、链接与当前项、折叠与展开后的焦点。
 * 视觉由演示页负责；这里只保证语义和键盘路径不退化。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { h } from "vue";
import { describe, expect, it } from "vitest";
import Breadcrumb from "./Breadcrumb.vue";
import BreadcrumbItem from "./BreadcrumbItem.vue";

function items(options: { currentHref?: boolean } = {}) {
  return [
    h(BreadcrumbItem, { href: "#archive" }, () => "档案"),
    h(BreadcrumbItem, { href: "#region" }, () => "区域"),
    h(BreadcrumbItem, { href: "#station" }, () => "站点"),
    h(BreadcrumbItem, { href: "#log" }, () => "记录"),
    h(
      BreadcrumbItem,
      { current: true, href: options.currentHref ? "#detail" : undefined },
      () => "详情",
    ),
  ];
}

describe("Breadcrumb", () => {
  it("是一个带名称的导航地标，里面是有序列表", () => {
    const wrapper = mount(Breadcrumb, { slots: { default: items } });
    const nav = wrapper.get("nav");
    expect(nav.attributes("aria-label")).toBe("面包屑");
    expect(nav.find("ol").exists()).toBe(true);
    expect(wrapper.findAll("li")).toHaveLength(5);
  });

  it("有 href 的项是链接，当前项不是链接并带 aria-current", () => {
    const wrapper = mount(Breadcrumb, {
      slots: { default: () => items({ currentHref: true }) },
    });
    expect(wrapper.get('a[href="#archive"]').text()).toBe("档案");
    expect(wrapper.find('a[href="#detail"]').exists()).toBe(false);
    expect(wrapper.get(".ef-breadcrumb__current").attributes("aria-current")).toBe(
      "page",
    );
  });

  it("斜杠是装饰，对读屏隐藏", () => {
    const wrapper = mount(Breadcrumb, { slots: { default: items } });
    for (const mark of wrapper.findAll(".ef-breadcrumb__separator")) {
      expect(mark.attributes("aria-hidden")).toBe("true");
    }
  });

  it("超过 maxItems 时折叠中间项，保留首项和靠后的几项", () => {
    const wrapper = mount(Breadcrumb, {
      props: { maxItems: 3 },
      slots: { default: items },
    });

    expect(wrapper.findAll("li")).toHaveLength(4);
    expect(wrapper.find('a[href="#archive"]').exists()).toBe(true);
    expect(wrapper.find('a[href="#region"]').exists()).toBe(false);
    expect(wrapper.find('a[href="#station"]').exists()).toBe(false);
    expect(wrapper.find('a[href="#log"]').exists()).toBe(true);
    expect(wrapper.text()).toContain("详情");

    const expand = wrapper.get('button[aria-label="显示完整路径"]');
    expect(expand.attributes("aria-expanded")).toBe("false");
  });

  it("点击 … 展开全部，并把焦点交给第一个露出来的链接", async () => {
    const wrapper = mount(Breadcrumb, {
      props: { maxItems: 3 },
      slots: { default: items },
      attachTo: document.body,
    });

    await wrapper.get("button").trigger("click");
    await flushPromises();

    expect(wrapper.find("button").exists()).toBe(false);
    expect(wrapper.findAll("li")).toHaveLength(5);
    expect(wrapper.get('a[href="#region"]').element).toBe(document.activeElement);

    wrapper.unmount();
  });

  it("项数没超过 maxItems 时不折叠", () => {
    const wrapper = mount(Breadcrumb, {
      props: { maxItems: 5 },
      slots: { default: items },
    });
    expect(wrapper.find("button").exists()).toBe(false);
  });

  it("折叠按钮的名称可以换", () => {
    const wrapper = mount(Breadcrumb, {
      props: { maxItems: 3, expandLabel: "显示完整路径" },
      slots: { default: items },
    });
    expect(wrapper.get("button").attributes("aria-label")).toBe("显示完整路径");
  });
});
