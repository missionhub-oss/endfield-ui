/*
 * Alert 的行为测试：role、色调、标题与操作、关闭事件、收起后卸载。
 */
import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it } from "vitest";
import Alert from "./Alert.vue";

describe("Alert", () => {
  it("info 与 success 是 status，warning 与 danger 是 alert", async () => {
    const wrapper = mount(Alert, { props: { tone: "info" }, slots: { default: "内容" } });
    expect(wrapper.attributes("role")).toBe("status");

    await wrapper.setProps({ tone: "success" });
    expect(wrapper.attributes("role")).toBe("status");
    await wrapper.setProps({ tone: "warning" });
    expect(wrapper.attributes("role")).toBe("alert");
    await wrapper.setProps({ tone: "danger" });
    expect(wrapper.attributes("role")).toBe("alert");
  });

  it("role 可以由使用方覆盖", () => {
    const wrapper = mount(Alert, {
      props: { tone: "danger" },
      attrs: { role: "status" },
      slots: { default: "内容" },
    });
    expect(wrapper.attributes("role")).toBe("status");
  });

  it("图标是装饰，对读屏隐藏；传 null 去掉", async () => {
    const wrapper = mount(Alert, { slots: { default: "内容" } });
    expect(wrapper.find(".ef-alert__icon").attributes("aria-hidden")).toBe("true");
    expect(wrapper.find("svg").exists()).toBe(true);

    await wrapper.setProps({ icon: null });
    // 占位留在模板里（插槽可能晚到），但里面已经没有图形了
    expect(wrapper.find(".ef-alert__icon").text()).toBe("");
    expect(wrapper.find(".ef-alert__icon").element.children).toHaveLength(0);
  });

  it("渲染标题与操作", () => {
    const wrapper = mount(Alert, {
      props: { title: "保存失败" },
      slots: {
        default: "网络连接已断开。",
        action: '<button type="button">重试</button>',
      },
    });
    expect(wrapper.find(".ef-alert__title").text()).toBe("保存失败");
    expect(wrapper.find("button").text()).toBe("重试");
  });

  it("传了 closable 才有关闭钮，点击时抛出 close", async () => {
    const wrapper = mount(Alert, { slots: { default: "内容" } });
    expect(wrapper.find("button").exists()).toBe(false);

    await wrapper.setProps({ closable: true });
    await wrapper.find("button").trigger("click");
    expect(wrapper.emitted("close")).toHaveLength(1);
  });

  it("open 一开始就是假的：什么都不渲染；置真就在", async () => {
    const wrapper = mount(Alert, { props: { open: false }, slots: { default: "内容" } });
    expect(wrapper.find('[role="status"]').exists()).toBe(false);

    await wrapper.setProps({ open: true });
    expect(wrapper.find('[role="status"]').exists()).toBe(true);
  });

  it("open 置假：先留着收起，收完卸载并抛出 exited", async () => {
    const wrapper = mount(Alert, { props: { open: true }, slots: { default: "内容" } });
    expect(wrapper.find('[role="status"]').exists()).toBe(true);

    await wrapper.setProps({ open: false });
    // jsdom 没有可等的过渡：下一拍就卸载
    await nextTick();
    await nextTick();
    expect(wrapper.find('[role="status"]').exists()).toBe(false);
    expect(wrapper.emitted("exited")).toHaveLength(1);
  });
});
