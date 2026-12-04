/*
 * RoundedSwitch 行为测试：ON / OFF 状态、布尔通知、禁用、运行期切换、Field 继承。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { h } from "vue";
import Field from "../form/Field.vue";
import RoundedSwitch from "./RoundedSwitch.vue";

describe("RoundedSwitch", () => {
  it("默认 OFF，点击 ON 通知 true", async () => {
    const wrapper = mount(RoundedSwitch, {
      props: { label: "自动同步" },
    });
    const radios = wrapper.findAll('[role="radio"]');
    expect(radios).toHaveLength(2);
    expect(radios[0]?.attributes("aria-checked")).toBe("false");
    expect(radios[1]?.attributes("aria-checked")).toBe("true");

    await radios[0]?.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual([true]);
    expect(wrapper.emitted("checkedChange")?.[0]).toEqual([true]);
  });

  it("受控 checked 为真时选中片在 ON", () => {
    const wrapper = mount(RoundedSwitch, {
      props: { modelValue: true, label: "自动同步" },
    });
    const radios = wrapper.findAll('[role="radio"]');
    expect(radios[0]?.attributes("aria-checked")).toBe("true");
  });

  it("禁用时不响应点击", async () => {
    const wrapper = mount(RoundedSwitch, {
      props: { label: "自动同步", disabled: true },
    });
    const radios = wrapper.findAll('[role="radio"]');
    expect(radios[0]?.attributes("disabled")).toBeDefined();
    await radios[0]?.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("运行期切换 disabled：按钮、tabindex、data-disabled 和隐藏 input 跟着变", async () => {
    const wrapper = mount(RoundedSwitch, {
      props: { label: "自动同步", name: "sync", modelValue: false },
    });
    const root = wrapper.get(".ef-rounded-switch");
    const radios = wrapper.findAll('[role="radio"]');
    const input = wrapper.get('input[type="hidden"]');

    expect(radios[0]?.attributes("disabled")).toBeUndefined();
    expect(radios[1]?.attributes("tabindex")).toBe("0");
    expect(root.attributes("data-disabled")).toBeUndefined();
    expect(input.attributes("disabled")).toBeUndefined();

    await wrapper.setProps({ disabled: true });
    expect(radios[0]?.attributes("disabled")).toBeDefined();
    expect(radios[1]?.attributes("disabled")).toBeDefined();
    expect(radios[0]?.attributes("tabindex")).toBe("-1");
    expect(radios[1]?.attributes("tabindex")).toBe("-1");
    expect(root.attributes("data-disabled")).toBe("");
    expect(input.attributes("disabled")).toBeDefined();
    await radios[0]?.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();

    await wrapper.setProps({ disabled: false });
    expect(radios[0]?.attributes("disabled")).toBeUndefined();
    expect(radios[1]?.attributes("tabindex")).toBe("0");
    expect(root.attributes("data-disabled")).toBeUndefined();
    expect(input.attributes("disabled")).toBeUndefined();
    await radios[0]?.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([[true]]);
  });

  it("运行期切换 required：aria-required 跟着变", async () => {
    const wrapper = mount(RoundedSwitch, {
      props: { label: "自动同步" },
    });
    const root = wrapper.get(".ef-rounded-switch");
    expect(root.attributes("aria-required")).toBeUndefined();

    await wrapper.setProps({ required: true });
    expect(root.attributes("aria-required")).toBe("true");

    await wrapper.setProps({ required: false });
    expect(root.attributes("aria-required")).toBeUndefined();
  });

  it("Field 的 disabled / required 动态传入，显式 false 仍可覆盖", async () => {
    const wrapper = mount(Field, {
      props: { label: "自动同步", disabled: true, required: true },
      slots: {
        default: () => h(RoundedSwitch, { "aria-label": "自动同步" }),
      },
    });
    let radios = wrapper.findAll('[role="radio"]');
    expect(radios[0]?.attributes("disabled")).toBeDefined();
    expect(wrapper.get(".ef-rounded-switch").attributes("aria-required")).toBe("true");

    await wrapper.setProps({ disabled: false, required: false });
    radios = wrapper.findAll('[role="radio"]');
    expect(radios[0]?.attributes("disabled")).toBeUndefined();
    expect(wrapper.get(".ef-rounded-switch").attributes("aria-required")).toBeUndefined();

    const overridden = mount(Field, {
      props: { label: "自动同步", disabled: true, required: true },
      slots: {
        default: () =>
          h(RoundedSwitch, { "aria-label": "自动同步", disabled: false, required: false }),
      },
    });
    expect(overridden.findAll('[role="radio"]')[0]?.attributes("disabled")).toBeUndefined();
    expect(overridden.get(".ef-rounded-switch").attributes("aria-required")).toBeUndefined();
  });
});
