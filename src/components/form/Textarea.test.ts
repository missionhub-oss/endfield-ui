/*
 * Textarea 的行为测试：行数、字数、输入、变体、错误态。
 * 视觉由演示页与像素审查负责；这里只保证行为不退化。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { h } from "vue";
import Field from "./Field.vue";
import Textarea from "./Textarea.vue";

describe("Textarea", () => {
  it("默认三行，属性落到里面的 textarea", () => {
    const wrapper = mount(Textarea, {
      attrs: { "aria-label": "备注" },
    });
    const textarea = wrapper.get("textarea");
    expect(textarea.attributes("rows")).toBe("3");
    expect(textarea.attributes("aria-label")).toBe("备注");
    expect(wrapper.classes()).toContain("ef-textarea--sunken");
  });

  it("默认不显示字数；showCount 打开后写成 n / max", () => {
    const plain = mount(Textarea, { attrs: { "aria-label": "备注" } });
    expect(plain.find("[data-count]").exists()).toBe(false);

    const counted = mount(Textarea, {
      attrs: { "aria-label": "备注" },
      props: { modelValue: "已归档", showCount: true, maxLength: 200 },
    });
    expect(counted.get("[data-count]").text()).toBe("3 / 200");
  });

  it("输入时更新字数并发出 v-model", async () => {
    const wrapper = mount(Textarea, {
      attrs: { "aria-label": "备注" },
      props: { modelValue: "", showCount: true, maxLength: 200 },
    });
    await wrapper.get("textarea").setValue("两字");
    expect(wrapper.get("[data-count]").text()).toBe("2 / 200");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["两字"]);
  });

  it("outline 换成四边描边，invalid 输出 aria-invalid", () => {
    const wrapper = mount(Textarea, {
      attrs: { "aria-label": "备注" },
      props: { variant: "outline", invalid: true },
    });
    expect(wrapper.attributes("data-variant")).toBe("outline");
    expect(wrapper.classes()).toContain("ef-textarea--outline");
    expect(wrapper.get("textarea").attributes("aria-invalid")).toBe("true");
  });

  it("放进 Field：id、帮助与必填跟着字段", () => {
    const wrapper = mount(Field, {
      props: { label: "备注", help: "只影响这台终端。" },
      slots: {
        default: () => h(Textarea, { modelValue: "" }),
      },
    });
    const textarea = wrapper.get("textarea");
    const label = wrapper.get("label.ef-field__label");
    expect(textarea.attributes("id")).toBe(label.attributes("for"));
    expect(textarea.attributes("aria-describedby")).toBeTruthy();
  });
});
