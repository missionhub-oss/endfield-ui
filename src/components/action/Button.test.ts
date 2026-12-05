/*
 * Button 的行为测试：渲染、点击、禁用、加载、链接形态。
 * 视觉由演示页与像素审查负责；这里只保证行为不退化。
 */
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { describe, expect, it, vi } from "vitest";
import {
  RouterLink,
  createMemoryHistory,
  createRouter,
  type Router,
} from "vue-router";
import Button from "./Button.vue";

/* 路由库链接的最小替身：attrs 全落到 <a> 上，用来验证 as 形态。 */
const RouterLinkStub = defineComponent({
  inheritAttrs: false,
  setup: (_, { attrs, slots }) => () =>
    h("a", { ...attrs, "data-router": "" }, slots.default?.()),
});

/* 真实 vue-router 用的空页面：这里只验证 href 与导航，不渲染视图 */
const Empty = defineComponent({ render: () => null });

async function makeRouter() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/", component: Empty },
      { path: "/archive", component: Empty },
      { path: "/settings", component: Empty },
    ],
  });
  await router.push("/");
  await router.isReady();
  return router;
}

/* jsdom 不会把 Enter / Space 变成 click；浏览器会。这里补上激活那一步。 */
async function pressKey(wrapper: VueWrapper, key: "Enter" | " ") {
  await wrapper.trigger("keydown", { key });
  await wrapper.trigger("click");
  await wrapper.trigger("keyup", { key });
}

describe("Button", () => {
  it("渲染文字并响应点击", async () => {
    const wrapper = mount(Button, { slots: { default: "保存" } });
    expect(wrapper.text()).toContain("保存");
    await wrapper.trigger("click");
    expect(wrapper.emitted("click")).toHaveLength(1);
  });

  it("禁用时不再触发点击", async () => {
    const wrapper = mount(Button, { props: { disabled: true } });
    expect(wrapper.attributes("disabled")).toBeDefined();
    await wrapper.trigger("click");
    expect(wrapper.emitted("click")).toBeUndefined();
  });

  it("加载中标记 aria-busy 并显示加载文字", () => {
    const wrapper = mount(Button, {
      props: { loading: true, loadingText: "保存中" },
      slots: { default: "保存" },
    });
    expect(wrapper.attributes("aria-busy")).toBe("true");
    expect(wrapper.text()).toContain("保存中");
  });

  it("加载中鼠标、Enter、Space 都不触发使用方 click，父容器仍收到事件", async () => {
    const onClick = vi.fn();
    const wrapper = mount(Button, {
      props: { loading: true },
      attrs: { onClick },
      slots: { default: "提交" },
    });
    /* 加载中不用原生 disabled：仍可聚焦，所以键盘也能走到 click */
    expect(wrapper.attributes("disabled")).toBeUndefined();
    expect(wrapper.attributes("aria-disabled")).toBe("true");

    const received = vi.fn((event: Event) => event.defaultPrevented);
    wrapper.element.addEventListener("click", received);

    await wrapper.trigger("click");
    await pressKey(wrapper, "Enter");
    await pressKey(wrapper, " ");

    expect(onClick).not.toHaveBeenCalled();
    expect(wrapper.emitted("click")).toBeUndefined();
    expect(received).toHaveBeenCalledTimes(3);
    expect(
      received.mock.results.every((result) => result.value === true),
    ).toBe(true);
  });

  it("加载中的链接去掉地址，鼠标与键盘都不触发使用方 click", async () => {
    const onClick = vi.fn();
    const wrapper = mount(Button, {
      props: { href: "/archive", loading: true },
      attrs: { onClick },
    });
    expect(wrapper.attributes("href")).toBeUndefined();
    expect(wrapper.attributes("role")).toBe("link");

    await wrapper.trigger("click");
    await pressKey(wrapper, "Enter");
    await pressKey(wrapper, " ");

    expect(onClick).not.toHaveBeenCalled();
    expect(wrapper.emitted("click")).toBeUndefined();
  });

  it("禁用的链接用键盘激活也不触发使用方 click", async () => {
    const onClick = vi.fn();
    const wrapper = mount(Button, {
      props: { href: "/archive", disabled: true },
      attrs: { onClick },
    });

    await wrapper.trigger("click");
    await pressKey(wrapper, "Enter");
    await pressKey(wrapper, " ");

    expect(onClick).not.toHaveBeenCalled();
  });

  it("启用时鼠标、Enter、Space 各触发一次使用方 click", async () => {
    const onClick = vi.fn();
    const wrapper = mount(Button, { attrs: { onClick } });

    await wrapper.trigger("click");
    await pressKey(wrapper, "Enter");
    await pressKey(wrapper, " ");

    expect(onClick).toHaveBeenCalledTimes(3);
    expect(wrapper.emitted("click")).toHaveLength(3);
  });

  it("as 路由链接在加载时去掉地址，也不触发使用方 click", async () => {
    const onClick = vi.fn();
    const wrapper = mount(Button, {
      props: { as: RouterLinkStub, href: "/archive", loading: true },
      attrs: { onClick },
      slots: { default: "查看档案" },
    });
    expect(wrapper.attributes("href")).toBeUndefined();
    expect(wrapper.attributes("data-router")).toBeDefined();

    await wrapper.trigger("click");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("as 路由链接启用时仍然触发使用方 click", async () => {
    const onClick = vi.fn();
    const wrapper = mount(Button, {
      props: { as: RouterLinkStub, href: "/archive" },
      attrs: { onClick },
    });

    await wrapper.trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("有 href 时渲染成链接", () => {
    const wrapper = mount(Button, { props: { href: "/archive" } });
    expect(wrapper.element.tagName).toBe("A");
    expect(wrapper.attributes("href")).toBe("/archive");
  });

  it("禁用的链接去掉地址，仍保留 link 角色", () => {
    const wrapper = mount(Button, { props: { href: "/archive", disabled: true } });
    expect(wrapper.attributes("href")).toBeUndefined();
    expect(wrapper.attributes("role")).toBe("link");
    expect(wrapper.attributes("aria-disabled")).toBe("true");
  });

  it("通过 as 套路由链接时仍然输出 href", () => {
    const wrapper = mount(Button, {
      props: { as: RouterLinkStub, href: "/archive" },
      slots: { default: "查看档案" },
    });
    expect(wrapper.element.tagName).toBe("A");
    expect(wrapper.attributes("href")).toBe("/archive");
  });

  it("有开始图标时，分隔线紧跟在图标后面并带 data 属性", () => {
    const wrapper = mount(Button, {
      slots: {
        default: "新建",
        "icon-start": () => h("svg", { class: "test-icon" }),
      },
    });
    const divider = wrapper.get("[data-button-divider]");
    expect(divider.attributes("data-button-divider")).toBe("");
    expect(divider.element.previousElementSibling?.tagName.toLowerCase()).toBe("svg");
  });

  it("没有开始图标时不渲染分隔线节点", () => {
    const wrapper = mount(Button, { slots: { default: "新建" } });
    expect(wrapper.find("[data-button-divider]").exists()).toBe(false);

    const back = mount(Button, {
      props: { variant: "back" },
      slots: { default: "返回" },
    });
    expect(back.find("[data-button-divider]").exists()).toBe(true);
  });

  it("禁用的按钮只用原生 disabled，不再叠 aria-disabled", () => {
    const wrapper = mount(Button, {
      props: { disabled: true },
      slots: { default: "保存" },
    });
    expect(wrapper.attributes("disabled")).toBeDefined();
    expect(wrapper.attributes("aria-disabled")).toBeUndefined();
  });

  it("text 的默认斜箭头可以在末尾用 show-end-icon 去掉", () => {
    const withArrow = mount(Button, {
      props: { variant: "text" },
      slots: { default: "查看全部" },
    });
    expect(withArrow.find(".ef-button__arrow").exists()).toBe(true);

    const withoutArrow = mount(Button, {
      props: { variant: "text", showEndIcon: false },
      slots: { default: "查看全部" },
    });
    expect(withoutArrow.find(".ef-button__arrow").exists()).toBe(false);
  });

  it("text 变体保留开始图标，只是不画分隔线", () => {
    const wrapper = mount(Button, {
      props: { variant: "text" },
      slots: {
        default: "查看全部",
        "icon-start": () => h("svg", { class: "test-icon" }),
      },
    });
    expect(wrapper.find(".test-icon").exists()).toBe(true);
    expect(wrapper.find("[data-button-divider]").exists()).toBe(false);
  });

  it("禁用的链接只拦下默认行为，父容器的点击照常收到", async () => {
    const wrapper = mount(Button, { props: { href: "/archive", disabled: true } });
    const received = vi.fn((event: Event) => event.defaultPrevented);
    wrapper.element.addEventListener("click", received);
    await wrapper.trigger("click");
    expect(received).toHaveBeenCalledTimes(1);
    expect(received.mock.results[0]!.value).toBe(true);
  });

  describe("真实 vue-router", () => {
    /* 挂一个带内存路由的宿主，点完看 currentRoute 有没有换 */
    async function mountRouted(router: Router, props: Record<string, unknown>) {
      const wrapper = mount(
        defineComponent({
          render: () =>
            h(Button, props, { default: () => "查看档案" }),
        }),
        { global: { plugins: [router] } },
      );
      return wrapper;
    }

    it("as + to 启用时保留 RouterLink 自己算出的 href，并正常导航", async () => {
      const router = await makeRouter();
      const onClick = vi.fn();
      const wrapper = await mountRouted(router, {
        as: RouterLink,
        to: "/archive",
        onClick,
      });

      expect(wrapper.element.tagName).toBe("A");
      expect(wrapper.attributes("href")).toBe("/archive");
      expect(wrapper.attributes("type")).toBeUndefined();

      await wrapper.trigger("click");
      await flushPromises();

      expect(router.currentRoute.value.path).toBe("/archive");
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("as + to 禁用时不导航，也不触发使用方 click", async () => {
      const router = await makeRouter();
      const onClick = vi.fn();
      const wrapper = await mountRouted(router, {
        as: RouterLink,
        to: "/archive",
        disabled: true,
        onClick,
      });

      expect(wrapper.attributes("aria-disabled")).toBe("true");
      expect(wrapper.attributes("role")).toBe("link");

      await wrapper.trigger("click");
      await flushPromises();

      expect(router.currentRoute.value.path).toBe("/");
      expect(onClick).not.toHaveBeenCalled();
    });

    it("as + to 加载时不导航，也不触发使用方 click", async () => {
      const router = await makeRouter();
      const onClick = vi.fn();
      const wrapper = await mountRouted(router, {
        as: RouterLink,
        to: "/settings",
        loading: true,
        onClick,
      });

      expect(wrapper.attributes("aria-busy")).toBe("true");
      expect(wrapper.attributes("aria-disabled")).toBe("true");

      await wrapper.trigger("click");
      await flushPromises();

      expect(router.currentRoute.value.path).toBe("/");
      expect(onClick).not.toHaveBeenCalled();
    });
  });
});
