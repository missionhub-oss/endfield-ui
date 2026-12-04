/*
 * RoundedSwitch 行为测试：ON / OFF 状态、布尔通知、禁用。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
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
});
