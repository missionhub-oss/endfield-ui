/*
 * SideRailItem 的链接回归测试：路由组件的 href、未定义值不覆盖它自己的属性、
 * 根属性留在列表项上。
 */
import { mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { describe, expect, it } from "vitest";
import SideRailItem from "./SideRailItem.vue";

const icon = () => h("svg", { "data-test": "icon" });

/*
 * 模拟 RouterLink：href 和 role / aria-current / target / rel 都由它自己算。
 * attrs 放在最后合并，和 Vue 的 fallthrough 顺序一致：父级传 undefined 会盖掉它们。
 */
const RouterLink = defineComponent({
  props: { to: { type: String, required: true } },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        "a",
        {
          href: `/app${props.to}`,
          target: "_blank",
          rel: "prefetch",
          role: "link",
          "aria-current": "page",
          ...attrs,
        },
        slots.default?.(),
      );
  },
});

describe("SideRailItem", () => {
  it("as + to：href 由路由组件自己算，列表项不留下 to", () => {
    const wrapper = mount(SideRailItem, {
      props: { as: RouterLink },
      attrs: { to: "/archive" },
      slots: { default: "档案", icon },
    });

    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/app/archive");
    expect(link.classes()).toContain("ef-rail-item");
    expect(wrapper.get("li").attributes("to")).toBeUndefined();
  });

  it("没有显式值时，不覆盖链接组件自己的 href 和 role / aria-current / target / rel", () => {
    const wrapper = mount(SideRailItem, {
      props: { as: RouterLink },
      attrs: { to: "/archive" },
      slots: { default: "档案", icon },
    });

    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/app/archive");
    expect(link.attributes("role")).toBe("link");
    expect(link.attributes("aria-current")).toBe("page");
    expect(link.attributes("target")).toBe("_blank");
    expect(link.attributes("rel")).toBe("prefetch");
  });

  it("根属性落在列表项上，路由参数落到链接", () => {
    const wrapper = mount(SideRailItem, {
      props: { as: RouterLink },
      attrs: {
        to: "/archive",
        id: "nav-archive",
        class: "order-first",
        "data-testid": "rail-archive",
        "aria-describedby": "rail-help",
        title: "档案",
      },
      slots: { default: "档案", icon },
    });

    const item = wrapper.get("li");
    expect(item.attributes("id")).toBe("nav-archive");
    expect(item.classes()).toContain("ef-side-rail-item");
    expect(item.classes()).toContain("order-first");
    expect(item.attributes("data-testid")).toBe("rail-archive");
    expect(item.attributes("aria-describedby")).toBe("rail-help");
    expect(item.attributes("title")).toBe("档案");
    expect(item.attributes("to")).toBeUndefined();

    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/app/archive");
    expect(link.attributes("id")).toBeUndefined();
    expect(link.attributes("data-testid")).toBeUndefined();
    expect(link.attributes("aria-describedby")).toBeUndefined();
  });

  it("只有显式传了 target / rel，才把它们交给链接", () => {
    const wrapper = mount(SideRailItem, {
      props: { as: RouterLink, target: "_self", rel: "noopener" },
      attrs: { to: "/archive" },
      slots: { default: "档案", icon },
    });

    const link = wrapper.get("a");
    expect(link.attributes("target")).toBe("_self");
    expect(link.attributes("rel")).toBe("noopener");
  });

  it("当前项输出 aria-current；按钮形态不带链接属性", () => {
    const current = mount(SideRailItem, {
      props: { current: true },
      slots: { default: "总览", icon },
    });
    const button = current.get("button");
    expect(button.attributes("type")).toBe("button");
    expect(button.attributes("aria-current")).toBe("page");
    expect(button.attributes("href")).toBeUndefined();
    expect(button.attributes("role")).toBeUndefined();
  });
});
