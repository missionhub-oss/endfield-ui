/*
 * NavAction 行为测试：按钮 / 链接 / 禁用、三种摆法、自定义图标。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import {
  computed,
  defineComponent,
  h,
  nextTick,
  provide,
  ref,
} from "vue";
import NavAction, {
  navActionLayoutKey,
  type NavActionLayout,
} from "./NavAction.vue";

const RouterLink = defineComponent({
  props: { to: { type: String, required: true } },
  setup(props, { slots }) {
    return () => h("a", { href: props.to }, slots.default?.());
  },
});

/* 不转发 attrs 的路由链接：click 监听落不到根元素上 */
const OpaqueLink = defineComponent({
  props: { to: { type: String, required: true } },
  inheritAttrs: false,
  setup(props, { slots }) {
    return () => h("a", { href: props.to }, slots.default?.());
  },
});

describe("NavAction", () => {
  it("默认是一个按钮，三角和分隔线不进名称", async () => {
    const onClick = vi.fn();
    const wrapper = mount(NavAction, {
      props: { onClick },
      slots: { default: "前往控制台" },
    });
    expect(wrapper.element.tagName).toBe("BUTTON");
    expect(wrapper.attributes("type")).toBe("button");
    expect(wrapper.attributes("data-layout")).toBe("inline");
    expect(wrapper.find("svg").attributes("aria-hidden")).toBe("true");

    await wrapper.trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("传 href 是链接；禁用时去掉地址、保留 link 角色且不触发 click", async () => {
    const onClick = vi.fn();
    const wrapper = mount(NavAction, {
      props: { href: "#console", onClick },
      slots: { default: "前往控制台" },
    });
    expect(wrapper.element.tagName).toBe("A");
    expect(wrapper.attributes("href")).toBe("#console");

    await wrapper.setProps({ disabled: true });
    expect(wrapper.attributes("href")).toBeUndefined();
    expect(wrapper.attributes("role")).toBe("link");
    expect(wrapper.attributes("aria-disabled")).toBe("true");

    await wrapper.trigger("click");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("三种摆法：block 通宽，stacked 竖排文字", async () => {
    const wrapper = mount(NavAction, {
      props: { layout: "block" },
      slots: { default: "前往控制台" },
    });
    expect(wrapper.attributes("data-layout")).toBe("block");
    expect(wrapper.classes()).toContain("ef-nav-action--block");

    await wrapper.setProps({ layout: "stacked" });
    expect(wrapper.classes()).toContain("ef-nav-action--stacked");
    expect(wrapper.get(".ef-nav-action__label").classes()).toContain(
      "ef-nav-action__label--stacked",
    );
  });

  it("容器注入 computed 摆法时，收起 / 展开会跟着切换", async () => {
    const collapsed = ref(false);
    const Host = defineComponent({
      setup() {
        provide(
          navActionLayoutKey,
          computed<NavActionLayout>(() =>
            collapsed.value ? "stacked" : "block",
          ),
        );
        return () => h(NavAction, null, () => "前往控制台");
      },
    });
    const wrapper = mount(Host);

    expect(wrapper.get(".ef-nav-action").attributes("data-layout")).toBe(
      "block",
    );

    collapsed.value = true;
    await nextTick();
    expect(wrapper.get(".ef-nav-action").attributes("data-layout")).toBe(
      "stacked",
    );
    expect(wrapper.get(".ef-nav-action__label").classes()).toContain(
      "ef-nav-action__label--stacked",
    );
  });

  it("显式 layout 优先于容器注入的摆法", () => {
    const Host = defineComponent({
      setup() {
        provide(navActionLayoutKey, "block");
        return () =>
          h(
            NavAction,
            { layout: "inline", class: "explicit-action" },
            () => "前往控制台",
          );
      },
    });
    const wrapper = mount(Host);

    expect(wrapper.get(".explicit-action").attributes("data-layout")).toBe(
      "inline",
    );
  });

  it("icon 槽换掉默认的三角", () => {
    const wrapper = mount(NavAction, {
      slots: {
        default: "前往控制台",
        icon: () => h("svg", { "data-custom": "" }),
      },
    });
    expect(wrapper.find("[data-custom]").exists()).toBe(true);
    expect(wrapper.findAll("svg")).toHaveLength(1);
  });

  it("as：交给路由库的链接组件，to 透传到链接上", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(NavAction, { as: RouterLink, to: "/console" }, () => "前往控制台"),
    });
    const wrapper = mount(Host);
    expect(wrapper.get("a").attributes("href")).toBe("/console");
    expect(wrapper.get("a").classes()).toContain("ef-nav-action");
  });

  it("as 组件不转发 attrs 时，禁用态也会拦下点击", () => {
    const onClick = vi.fn();
    const wrapper = mount(NavAction, {
      props: { as: OpaqueLink, disabled: true, onClick },
      attrs: { to: "/console" },
      slots: { default: "前往控制台" },
    });
    const event = new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
    });

    wrapper.get("a").element.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(onClick).not.toHaveBeenCalled();
  });
});
