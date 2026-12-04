/*
 * RoundedToggle 行为测试：单选、禁用、方向键。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import RoundedToggle from "./RoundedToggle.vue";

const options = [
  { value: "map", label: "地图" },
  { value: "list", label: "列表" },
  { value: "detail", label: "详情", disabled: true },
];

describe("RoundedToggle", () => {
  it("渲染一组 radio，点击切换并通知外部", async () => {
    const wrapper = mount(RoundedToggle, {
      props: { options, defaultValue: "map", label: "显示模式" },
    });
    const radios = wrapper.findAll('[role="radio"]');
    expect(radios).toHaveLength(3);
    expect(radios[0]?.attributes("aria-checked")).toBe("true");

    await radios[1]?.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual(["list"]);
    expect(wrapper.emitted("valueChange")?.[0]).toEqual(["list"]);
  });

  it("禁用选项不可选", async () => {
    const wrapper = mount(RoundedToggle, {
      props: { options, defaultValue: "map" },
    });
    const disabled = wrapper.findAll('[role="radio"]')[2];
    expect(disabled?.attributes("disabled")).toBeDefined();
    await disabled?.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("方向键移到下一个可用项并选中", async () => {
    const wrapper = mount(RoundedToggle, {
      props: { options, defaultValue: "map" },
    });
    const first = wrapper.findAll('[role="radio"]')[0];
    await first?.trigger("keydown", { key: "ArrowRight" });
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual(["list"]);
  });
});
