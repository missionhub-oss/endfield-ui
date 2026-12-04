/*
 * Switch 的行为测试：开关语义、受控/非受控、双标签、Field 禁用。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { h } from "vue";
import Field from "./Field.vue";
import Switch from "./Switch.vue";

describe("Switch", () => {
  it("是原生 checkbox 但读作 switch，状态跟着 v-model", async () => {
    const wrapper = mount(Switch, {
      attrs: { "aria-label": "通知" },
      slots: { default: () => "接收通知" },
    });
    const input = wrapper.get('input[role="switch"]');
    expect((input.element as HTMLInputElement).checked).toBe(false);
    expect(wrapper.text()).toContain("接收通知");

    await input.setValue(true);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([true]);
    expect(wrapper.emitted("checkedChange")?.at(-1)).toEqual([true]);
  });

  it("defaultValue 决定非受控初始状态", () => {
    const wrapper = mount(Switch, {
      props: { defaultValue: true },
      attrs: { "aria-label": "通知" },
    });
    expect((wrapper.get("input").element as HTMLInputElement).checked).toBe(true);
  });

  it("双标签：两个值都显示，旋钮盖住当前项", () => {
    const wrapper = mount(Switch, {
      props: { offLabel: "2D", onLabel: "3D" },
      attrs: { "aria-label": "三维视图" },
    });
    expect(wrapper.text()).toContain("2D");
    expect(wrapper.text()).toContain("3D");
    expect(wrapper.findAll(".ef-switch__value")).toHaveLength(2);
  });

  it("只给一个标签时不进入双标签画法", () => {
    const wrapper = mount(Switch, {
      props: { offLabel: "关" },
      slots: { default: () => "一个值" },
    });
    expect(wrapper.find(".ef-switch__track--dual").exists()).toBe(false);
  });

  it("禁用后点击不改变状态", async () => {
    const wrapper = mount(Switch, {
      props: { disabled: true },
      attrs: { "aria-label": "通知" },
    });
    const input = wrapper.get("input");
    expect(input.attributes("disabled")).toBeDefined();
    await input.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("放进 Field：id 对齐标签，禁用跟着字段", () => {
    const wrapper = mount(Field, {
      props: { label: "推送", disabled: true },
      slots: {
        default: () => h(Switch, { modelValue: false }, () => "接收推送"),
      },
    });
    const input = wrapper.get('input[role="switch"]');
    const label = wrapper.get("label.ef-field__label");
    expect(input.attributes("id")).toBe(label.attributes("for"));
    expect(input.attributes("disabled")).toBeDefined();
  });
});
