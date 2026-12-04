/*
 * Viewfinder 的行为测试：取景角、准星、读数、动画开关、档位。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Viewfinder from "./Viewfinder.vue";

describe("Viewfinder", () => {
  it("默认是静态的；animate 让取景角落位", async () => {
    const wrapper = mount(Viewfinder, { slots: { default: "<span>画面</span>" } });
    const brackets = () => wrapper.find(".ef-viewfinder__brackets");
    expect(brackets().classes()).not.toContain("is-animated");
    expect(brackets().attributes("aria-hidden")).toBe("true");

    await wrapper.setProps({ animate: true });
    expect(brackets().classes()).toContain("is-animated");
  });

  it("包住内容，默认没有准星", async () => {
    const wrapper = mount(Viewfinder, { slots: { default: "<span>画面</span>" } });
    expect(wrapper.text()).toContain("画面");
    expect(wrapper.find("svg").exists()).toBe(false);

    await wrapper.setProps({ crosshair: true });
    expect(wrapper.find("svg").attributes("aria-hidden")).toBe("true");
  });

  it("读数是可读的文字，只渲染给了值的角", () => {
    const wrapper = mount(Viewfinder, {
      props: {
        readouts: { topLeft: "X 128 / Y 64", bottomRight: "1 : 500", bottomLeft: 0 },
      },
    });
    expect(wrapper.findAll("[data-corner]")).toHaveLength(3);
    expect(wrapper.find('[data-corner="topLeft"]').text()).toBe("X 128 / Y 64");
    expect(wrapper.find('[data-corner="bottomRight"]').text()).toBe("1 : 500");
    expect(wrapper.find('[data-corner="bottomLeft"]').text()).toBe("0");
    expect(wrapper.find('[data-corner="bottomLeft"]').attributes("aria-hidden")).toBeUndefined();
  });

  it("读数插槽优先于 prop", () => {
    const wrapper = mount(Viewfinder, {
      props: { readouts: { topLeft: "旧值" } },
      slots: { "readout-top-left": "新值" },
    });
    expect(wrapper.find('[data-corner="topLeft"]').text()).toBe("新值");
  });

  it("两档臂长", async () => {
    const wrapper = mount(Viewfinder);
    expect(wrapper.attributes("data-size")).toBe("sm");

    await wrapper.setProps({ size: "md" });
    expect(wrapper.attributes("data-size")).toBe("md");
  });
});
