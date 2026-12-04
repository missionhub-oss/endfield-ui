import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Checkbox from "./Checkbox.vue";
import Field from "./Field.vue";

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

  it("直接传入的 aria-describedby 保留，并与 Field 的说明合并", () => {
    const direct = mount(Checkbox, {
      attrs: { "aria-describedby": "outside-help" },
      slots: { default: "同意" },
    });
    expect(direct.find("input").attributes("aria-describedby")).toBe(
      "outside-help",
    );

    const inField = mount({
      components: { Field, Checkbox },
      template: `
        <Field label="通知" help="接收站内信">
          <Checkbox aria-describedby="outside-help">邮件</Checkbox>
        </Field>
      `,
    });
    const input = inField.find("input");
    expect(input.attributes("id")).toContain("-control");
    expect(input.attributes("aria-describedby")).toContain("outside-help");
    expect(input.attributes("aria-describedby")).toContain("-help");
  });

  it("半选、禁用、错误可以叠加，原生与 ARIA 状态都不丢", () => {
    const wrapper = mount(Checkbox, {
      props: { indeterminate: true, disabled: true, invalid: true },
    });
    const input = wrapper.find("input");
    expect(input.attributes("aria-invalid")).toBe("true");
    expect(input.attributes("disabled")).toBeDefined();
    expect((input.element as HTMLInputElement).indeterminate).toBe(true);
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(["is-disabled", "is-indeterminate"]),
    );
  });

  it("菱形方案下半选保留短横，两个记号都在 DOM 里", () => {
    const wrapper = mount({
      components: { Checkbox },
      template: `
        <div data-choice="diamond">
          <Checkbox indeterminate>接收站内信</Checkbox>
        </div>
      `,
    });
    expect((wrapper.find("input").element as HTMLInputElement).indeterminate).toBe(
      true,
    );
    expect(wrapper.find(".ef-checkbox__check").exists()).toBe(true);
    expect(wrapper.find(".ef-checkbox__minus").exists()).toBe(true);
  });
});



