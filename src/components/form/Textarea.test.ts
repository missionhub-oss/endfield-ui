/*
 * Textarea 的行为测试：行数、字数、输入、变体、状态叠加与公开 ref。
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

  it("defaultValue 起手：内容与字数从初值算，输入后继续增长", async () => {
    const wrapper = mount(Textarea, {
      attrs: { "aria-label": "备注" },
      props: { defaultValue: "已归档", showCount: true, maxLength: 200 },
    });
    expect(wrapper.get("textarea").element).toHaveProperty("value", "已归档");
    expect(wrapper.get("[data-count]").text()).toBe("3 / 200");

    await wrapper.get("textarea").setValue("已归档两字");
    expect(wrapper.get("[data-count]").text()).toBe("5 / 200");
  });

  it("没有 v-model 时，原生 value 写法也能作为初始内容", () => {
    const wrapper = mount(Textarea, {
      attrs: { "aria-label": "备注", value: "原生值" },
      props: { showCount: true },
    });
    expect(wrapper.get("textarea").element).toHaveProperty("value", "原生值");
    expect(wrapper.get("[data-count]").text()).toBe("3");
  });

  it("动态切换 disabled / invalid 立即反映到内部 textarea", async () => {
    const wrapper = mount(Textarea, {
      attrs: { "aria-label": "备注" },
      props: { disabled: false, invalid: false },
    });

    await wrapper.setProps({ disabled: true });
    expect(wrapper.get("textarea").attributes("disabled")).toBeDefined();
    expect(wrapper.classes()).toContain("is-disabled");

    await wrapper.setProps({ disabled: false, invalid: true });
    expect(wrapper.get("textarea").attributes("aria-invalid")).toBe("true");
    expect(wrapper.classes()).toContain("is-invalid");

    await wrapper.setProps({ invalid: false, required: true, id: "note-2" });
    expect(wrapper.get("textarea").attributes("id")).toBe("note-2");
    expect(wrapper.get("textarea").attributes("required")).toBeDefined();
  });

  it("只读与错误 / 禁用叠加时保留两个状态类", () => {
    const invalid = mount(Textarea, { props: { readonly: true, invalid: true } });
    expect(invalid.classes()).toEqual(
      expect.arrayContaining(["is-readonly", "is-invalid"]),
    );
    expect(invalid.get("textarea").attributes("readonly")).toBeDefined();

    const disabled = mount(Textarea, { props: { readonly: true, disabled: true } });
    expect(disabled.classes()).toEqual(
      expect.arrayContaining(["is-readonly", "is-disabled"]),
    );
  });

  it("禁用时字数跟着变浅", () => {
    const wrapper = mount(Textarea, {
      props: { disabled: true, defaultValue: "已归档", showCount: true },
    });
    const count = wrapper.get("[data-count]");
    expect(count.text()).toBe("3");
    expect(count.classes()).toContain("is-disabled");
  });

  it("style 给里面的 textarea，外层只接 class", () => {
    const wrapper = mount(Textarea, {
      attrs: { class: "outer", style: "height: 8rem" },
    });
    expect(wrapper.classes()).toContain("outer");
    expect(wrapper.attributes("style")).toBeUndefined();
    expect(wrapper.get("textarea").attributes("style")).toContain("height: 8rem");
  });

  it("ref 暴露里面的 textarea 与常用命令", () => {
    const wrapper = mount(Textarea);
    const textarea = wrapper.get("textarea").element as HTMLTextAreaElement;
    const exposed = wrapper.vm as unknown as {
      textarea: HTMLTextAreaElement;
      focus: (options?: FocusOptions) => void;
      select: () => void;
      setSelectionRange: (start: number, end: number) => void;
    };

    expect(exposed.textarea).toBe(textarea);
    expect(typeof exposed.focus).toBe("function");
    exposed.select();
    expect(textarea.selectionStart).toBe(0);
  });
});
