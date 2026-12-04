/*
 * NavMenuItem 行为测试：链接 / 按钮 / 禁用、当前项、图标 prop/槽、附加属性、路由链接。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { defineComponent, h } from "vue";
import { Lock } from "../../icons/Lock";
import NavMenuItem from "./NavMenuItem.vue";

const RouterLink = defineComponent({
  props: {
    to: { type: String, required: true },
    replace: { type: Boolean, default: false },
    prefetch: { type: Boolean, default: false },
    activeClass: { type: String, default: "" },
    exactActiveClass: { type: String, default: "" },
    ariaCurrentValue: { type: String, default: "" },
  },
  setup(props, { slots }) {
    return () =>
      h(
        "a",
        {
          href: props.to,
          "data-replace": String(props.replace),
          "data-prefetch": String(props.prefetch),
          "data-active-class": props.activeClass,
          "data-exact-active-class": props.exactActiveClass,
          "data-aria-current-value": props.ariaCurrentValue,
        },
        slots.default?.(),
      );
  },
});

describe("NavMenuItem", () => {
  it("当前栏目：整条链接、aria-current、加粗与左缘竖条", () => {
    const wrapper = mount(NavMenuItem, {
      props: { href: "#archive", current: true },
      slots: {
        default: "档案",
        icon: () => h(Lock),
      },
    });

    expect(wrapper.element.tagName).toBe("LI");
    expect(wrapper.classes()).toContain("ef-nav-menu-item");
    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("#archive");
    expect(link.attributes("aria-current")).toBe("page");
    expect(link.classes()).toContain("is-current");
    expect(wrapper.find(".ef-nav-menu-item__icon svg").exists()).toBe(true);
    expect(wrapper.find(".ef-nav-menu-item__divider").exists()).toBe(true);
  });

  it("按钮形态：点击发出 click", async () => {
    const wrapper = mount(NavMenuItem, {
      slots: { default: "切换语言" },
    });
    const button = wrapper.get("button");
    expect(button.attributes("type")).toBe("button");
    await button.trigger("click");
    expect(wrapper.emitted("click")).toHaveLength(1);
  });

  it("禁用的链接：去掉地址、标 aria-disabled，点了不发事件", async () => {
    const wrapper = mount(NavMenuItem, {
      props: { href: "#settings", disabled: true },
      slots: { default: "设置" },
    });
    const link = wrapper.get("a");
    expect(link.attributes("href")).toBeUndefined();
    expect(link.attributes("role")).toBe("link");
    expect(link.attributes("aria-disabled")).toBe("true");
    await link.trigger("click");
    expect(wrapper.emitted("click")).toBeUndefined();
  });

  it("附加属性落在 <li> 上，不落到可点的元素", () => {
    const wrapper = mount(NavMenuItem, {
      attrs: {
        class: "order-first",
        id: "nav-overview",
        "data-testid": "item",
        "aria-describedby": "nav-help",
      },
      props: { href: "#overview" },
      slots: { default: "总览" },
    });
    expect(wrapper.classes()).toContain("order-first");
    expect(wrapper.attributes("id")).toBe("nav-overview");
    expect(wrapper.attributes("data-testid")).toBe("item");
    expect(wrapper.attributes("aria-describedby")).toBe("nav-help");
    expect(wrapper.get("a").attributes("data-testid")).toBeUndefined();
    expect(wrapper.get("a").attributes("aria-describedby")).toBeUndefined();
  });

  it("icon prop：和 #icon 插槽一样渲染图标与分隔线", () => {
    const wrapper = mount(NavMenuItem, {
      props: { icon: Lock },
      slots: { default: "设置" },
    });
    expect(wrapper.find(".ef-nav-menu-item__icon svg").exists()).toBe(true);
    expect(wrapper.find(".ef-nav-menu-item__divider").exists()).toBe(true);
  });

  it("as：路由参数落到链接上，根属性留在 <li>", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(
          NavMenuItem,
          {
            as: RouterLink,
            to: "/archive",
            replace: true,
            prefetch: true,
            "active-class": "is-active",
            "exact-active-class": "is-exact",
            "aria-current-value": "page",
            id: "nav-archive",
            class: "order-last",
            "data-testid": "archive",
            "aria-describedby": "nav-help",
          },
          () => "档案",
        ),
    });
    const wrapper = mount(Host);
    const item = wrapper.get("li");
    const link = wrapper.get("a");

    /* to、replace、prefetch、activeClass 等是链接组件的参数，全部交给链接 */
    expect(link.attributes("href")).toBe("/archive");
    expect(link.attributes("data-replace")).toBe("true");
    expect(link.attributes("data-prefetch")).toBe("true");
    expect(link.attributes("data-active-class")).toBe("is-active");
    expect(link.attributes("data-exact-active-class")).toBe("is-exact");
    expect(link.attributes("data-aria-current-value")).toBe("page");

    /* id、class、data-*、aria-* 属于根节点，仍留在 <li>，也不在链接上重复 */
    expect(item.classes()).toContain("ef-nav-menu-item");
    expect(item.classes()).toContain("order-last");
    expect(item.attributes("id")).toBe("nav-archive");
    expect(item.attributes("data-testid")).toBe("archive");
    expect(item.attributes("aria-describedby")).toBe("nav-help");
    expect(item.attributes("to")).toBeUndefined();
    expect(item.attributes("prefetch")).toBeUndefined();
    expect(item.attributes("active-class")).toBeUndefined();
    expect(link.attributes("id")).toBeUndefined();
    expect(link.attributes("data-testid")).toBeUndefined();
    expect(link.attributes("aria-describedby")).toBeUndefined();
    expect(link.attributes("aria-current")).toBeUndefined();
  });
});
