/*
 * EndfieldSplashScreen 行为测试：进度变量与读屏值、固定暗色、
 * 整页锁定、无过渡环境下的退场回调、自定义标志/标语。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { h } from "vue";
import { afterEach, describe, expect, it } from "vitest";
import EndfieldSplashScreen from "./EndfieldSplashScreen.vue";

afterEach(() => {
  document.documentElement.style.overflow = "";
  document.body.innerHTML = "";
});

describe("EndfieldSplashScreen", () => {
  it("进度写进两个 CSS 变量，读屏值取夹紧后的数", () => {
    const wrapper = mount(EndfieldSplashScreen, {
      props: { value: 33.6 },
      attachTo: document.body,
    });
    expect(wrapper.attributes("data-theme")).toBe("dark");
    expect(wrapper.element.style.getPropertyValue("--ef-splash-progress")).toBe("33.6");
    expect(wrapper.element.style.getPropertyValue("--ef-splash-percent")).toBe("34");
    expect(wrapper.get('[role="progressbar"]').attributes("aria-valuenow")).toBe("33.6");
    wrapper.unmount();
  });

  it("默认标语、状态字与原创标志都在", () => {
    const wrapper = mount(EndfieldSplashScreen, {
      props: { value: 10 },
      attachTo: document.body,
    });
    expect(wrapper.text()).toContain("OVER THE FRONTIER / INTO THE FRONT");
    expect(wrapper.text()).toContain("Updating...");
    expect(wrapper.get('.ef-splash__logo-mark').attributes("role")).toBe("img");
    wrapper.unmount();
  });

  it("整页模式锁滚动并收焦点；非整页模式不碰页面", async () => {
    const wrapper = mount(EndfieldSplashScreen, {
      props: { value: 10 },
      attachTo: document.body,
    });
    expect(wrapper.attributes("data-fullscreen")).toBe("true");
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(document.activeElement).toBe(wrapper.element);

    await wrapper.setProps({ fullscreen: false });
    expect(wrapper.attributes("data-fullscreen")).toBe("false");
    expect(document.documentElement.style.overflow).toBe("");
    wrapper.unmount();
  });

  it("open=false 在没有过渡的环境里当场卸载并各报一次回调", async () => {
    const wrapper = mount(EndfieldSplashScreen, {
      props: { value: 64 },
      attachTo: document.body,
    });
    await wrapper.setProps({ open: false });
    await flushPromises();
    expect(wrapper.find(".ef-splash").exists()).toBe(false);
    expect(wrapper.emitted("reveal")).toHaveLength(1);
    expect(wrapper.emitted("exited")).toHaveLength(1);
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("一开始就是关的不渲染，也不锁页面", () => {
    const wrapper = mount(EndfieldSplashScreen, {
      props: { open: false },
      attachTo: document.body,
    });
    expect(wrapper.find(".ef-splash").exists()).toBe(false);
    expect(document.documentElement.style.overflow).toBe("");
    wrapper.unmount();
  });

  it("标志、标语、状态字可以换，使用方类名保留", () => {
    const wrapper = mount(EndfieldSplashScreen, {
      props: {
        fullscreen: false,
        tagline: "前沿之外",
        status: "正在同步",
        logoAlt: "第七勘探队",
        class: "mine",
      },
      slots: {
        logo: () =>
          h("img", { src: "/mark.svg", alt: "第七勘探队", class: "own-logo" }),
      },
    });
    expect(wrapper.get(".own-logo").attributes("alt")).toBe("第七勘探队");
    expect(wrapper.text()).toContain("前沿之外");
    expect(wrapper.text()).toContain("正在同步");
    expect(wrapper.classes()).toContain("mine");
    wrapper.unmount();
  });

  it("不确定进度没有数字与 aria-valuenow", () => {
    const wrapper = mount(EndfieldSplashScreen, {
      props: { fullscreen: false },
    });
    expect(wrapper.get('[role="progressbar"]').attributes("aria-valuenow")).toBeUndefined();
    expect(wrapper.find(".ef-splash__percent").exists()).toBe(false);
    expect(wrapper.find(".ef-splash__indeterminate").exists()).toBe(true);
    wrapper.unmount();
  });
});
