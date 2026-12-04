import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Checkbox from "./Checkbox.vue";

describe("Checkbox", () => {
  it("点击后更新 v-model", async () => {
    const wrapper = mount(Checkbox, {
      props: { modelValue: false },
      slots: { default: "同意" },
    });
    await wrapper.find("input").setValue(true);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([true]);
    expect(wrapper.emitted("checkedChange")?.at(-1)).toEqual([true]);
  });

  it("半选状态写到原生 indeterminate 属性", () => {
    const wrapper = mount(Checkbox, { props: { indeterminate: true } });
    expect((wrapper.find("input").element as HTMLInputElement).indeterminate).toBe(
      true,
    );
    expect(wrapper.classes()).toContain("is-indeterminate");
  });

  it("checked 可作为初始勾选（原生 Web Components 用）", () => {
    const wrapper = mount(Checkbox, { props: { checked: true } });
    expect((wrapper.find("input").element as HTMLInputElement).checked).toBe(true);
  });

  it("禁用时原生 input 也被禁用", () => {
    const wrapper = mount(Checkbox, { props: { disabled: true } });
    expect(wrapper.find("input").attributes("disabled")).toBeDefined();
    expect(wrapper.classes()).toContain("is-disabled");
  });
});



