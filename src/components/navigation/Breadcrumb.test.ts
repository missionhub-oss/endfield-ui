/*
 * Breadcrumb 的行为测试：导航地标、链接与当前项、折叠与展开后的焦点、
 * li 原生属性与自定义链接组件的属性去向。
 * 视觉由演示页负责；这里只保证语义和键盘路径不退化。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { describe, expect, it, vi } from "vitest";
import Breadcrumb from "./Breadcrumb.vue";
import BreadcrumbItem from "./BreadcrumbItem.vue";

/* 模拟 RouterLink：to 是组件自己的 prop，href 由它算出来；透传的 href 会覆盖它 */
const DemoLink = defineComponent({
  props: { to: { type: String, required: true } },
  inheritAttrs: false,
  setup(props, { attrs, slots }) {
    return () =>
      h("a", { href: `/app${props.to}`, ...attrs }, slots.default?.());
  },
});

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

  it("as 的自定义链接组件收到自己的 props，li 原生属性留在根节点", async () => {
    const onClick = vi.fn();
    const wrapper = mount(Breadcrumb, {
      slots: {
        default: () => [
          h(
            BreadcrumbItem,
            {
              as: DemoLink,
              to: "/archive",
              id: "crumb-archive",
              "data-route": "archive",
              "aria-describedby": "route-help",
              title: "档案",
              onClick,
              class: "crumb-extra",
            },
            () => "档案",
          ),
          h(BreadcrumbItem, { current: true }, () => "详情"),
        ],
      },
    });
    const link = wrapper.get("a");
    const li = wrapper.get("li");
    expect(link.attributes("href")).toBe("/app/archive");
    expect(link.classes()).toContain("ef-breadcrumb__link");
    expect(link.attributes("id")).toBeUndefined();
    expect(link.attributes("data-route")).toBeUndefined();
    expect(link.attributes("aria-describedby")).toBeUndefined();
    expect(link.attributes("title")).toBeUndefined();
    expect(li.attributes("to")).toBeUndefined();
    expect(li.attributes("id")).toBe("crumb-archive");
    expect(li.attributes("data-route")).toBe("archive");
    expect(li.attributes("aria-describedby")).toBe("route-help");
    expect(li.attributes("title")).toBe("档案");
    expect(li.classes()).toContain("crumb-extra");

    await li.trigger("click");
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("href 链接只把链接属性交给 a，li 原生属性留在根节点", async () => {
    const onClick = vi.fn();
    const wrapper = mount(Breadcrumb, {
      slots: {
        default: () =>
          h(
            BreadcrumbItem,
            {
              href: "#archive",
              id: "crumb-archive",
              "data-kind": "link",
              "aria-describedby": "archive-help",
              target: "_blank",
              rel: "noopener",
              onClick,
            },
            () => "档案",
          ),
      },
    });
    const link = wrapper.get("a");
    const li = wrapper.get("li");
    expect(link.attributes("href")).toBe("#archive");
    expect(link.attributes("target")).toBe("_blank");
    expect(link.attributes("rel")).toBe("noopener");
    expect(link.attributes("id")).toBeUndefined();
    expect(link.attributes("data-kind")).toBeUndefined();
    expect(link.attributes("aria-describedby")).toBeUndefined();
    expect(li.attributes("id")).toBe("crumb-archive");
    expect(li.attributes("data-kind")).toBe("link");
    expect(li.attributes("aria-describedby")).toBe("archive-help");
    expect(li.attributes("target")).toBeUndefined();
    expect(li.attributes("rel")).toBeUndefined();

    await li.trigger("click");
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("href 与 as 同时给时 as 优先，字符串标签仍收 href", () => {
    const custom = mount(Breadcrumb, {
      slots: {
        default: () =>
          h(
            BreadcrumbItem,
            { as: DemoLink, to: "/archive", href: "#fallback" },
            () => "档案",
          ),
      },
    });
    expect(custom.get("a").attributes("href")).toBe("/app/archive");
    expect(custom.get("li").attributes("href")).toBeUndefined();

    const native = mount(Breadcrumb, {
      slots: {
        default: () =>
          h(BreadcrumbItem, { as: "a", href: "#archive" }, () => "档案"),
      },
    });
    expect(native.get("a").attributes("href")).toBe("#archive");
  });

  it("纯文字项把 li 原生属性留在根节点上", () => {
    const wrapper = mount(Breadcrumb, {
      slots: {
        default: () =>
          h(
            BreadcrumbItem,
            { id: "crumb-log", "data-kind": "plain" },
            () => "记录",
          ),
      },
    });
    const li = wrapper.get("li");
    expect(li.attributes("id")).toBe("crumb-log");
    expect(li.attributes("data-kind")).toBe("plain");
    expect(
      wrapper.get(".ef-breadcrumb__text").attributes("id"),
    ).toBeUndefined();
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
