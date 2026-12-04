/*
 * Loader 的行为测试：数字与进度条、夹值、不确定进度、整页锁定、退出卸载。
 */
import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { afterEach, describe, expect, it } from "vitest";
import Loader from "./Loader.vue";

afterEach(() => {
  document.documentElement.style.overflow = "";
});

describe("Loader", () => {
  it("进度条带名称与当前值，大号数字只是给眼睛看的", () => {
    const wrapper = mount(Loader, { props: { value: 64, tagline: "正在同步档案" } });
    const bar = wrapper.find('[role="progressbar"]');
    expect(bar.attributes("aria-label")).toBe("加载中");
    expect(bar.attributes("aria-valuenow")).toBe("64");
    expect(wrapper.find(".ef-loader__number").attributes("aria-hidden")).toBe("true");
    expect(wrapper.find(".ef-loader__value").text()).toBe("64");
    expect(wrapper.find(".ef-loader__percent").text()).toBe("%");
    expect(wrapper.text()).toContain("正在同步档案");
  });

  it("值被夹在 0 – 100，数字取整", async () => {
    const wrapper = mount(Loader, { props: { value: 140 } });
    expect(wrapper.find('[role="progressbar"]').attributes("aria-valuenow")).toBe("100");

    await wrapper.setProps({ value: 33.6 });
    expect(wrapper.find(".ef-loader__value").text()).toBe("34");
  });

  it("不传 value 是不确定进度：没有数字，也没有 aria-valuenow", () => {
    const wrapper = mount(Loader, { props: { tagline: "正在连接" } });
    expect(wrapper.find('[role="progressbar"]').attributes("aria-valuenow")).toBeUndefined();
    expect(wrapper.find(".ef-loader__number").exists()).toBe(false);
    expect(wrapper.find(".ef-loader__fill--indeterminate").exists()).toBe(true);
  });

  it("整页模式：锁住页面滚动、收走焦点、拦住 Tab", async () => {
    const wrapper = mount(Loader, {
      props: { value: 10 },
      attachTo: document.body,
    });
    await nextTick();
    expect(wrapper.classes()).toContain("is-fullscreen");
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(document.activeElement).toBe(wrapper.element);

    const event = new KeyboardEvent("keydown", { key: "Tab", cancelable: true });
    wrapper.element.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    wrapper.unmount();
  });

  it("非整页模式：铺满所在的容器，不碰页面", () => {
    const wrapper = mount(Loader, { props: { value: 10, fullscreen: false } });
    expect(wrapper.classes()).not.toContain("is-fullscreen");
    expect(document.documentElement.style.overflow).toBe("");
    wrapper.unmount();
  });

  it("一开始就是关的：什么都不渲染；再打开会挂回来", async () => {
    const wrapper = mount(Loader, { props: { open: false } });
    expect(wrapper.find(".ef-loader").exists()).toBe(false);

    await wrapper.setProps({ open: true });
    expect(wrapper.find(".ef-loader").attributes("data-state")).toBe("open");
    wrapper.unmount();
  });

  it("open 置假：滑出后卸载并抛出 exited，页面滚动放开", async () => {
    const wrapper = mount(Loader, { props: { value: 100 } });
    await nextTick();
    await wrapper.setProps({ open: false });
    await nextTick();
    await nextTick();

    expect(wrapper.find(".ef-loader").exists()).toBe(false);
    expect(wrapper.emitted("exited")).toHaveLength(1);
    expect(document.documentElement.style.overflow).toBe("");
  });
});
