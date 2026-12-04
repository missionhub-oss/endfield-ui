import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it } from "vitest";
import Field from "./Field.vue";
import Input from "./Input.vue";
import inputSource from "./Input.vue?raw";

describe("Input", () => {
  it("v-model 双向绑定", async () => {
    const wrapper = mount(Input, { props: { modelValue: "" } });
    const input = wrapper.find("input");
    await input.setValue("SEVENTH");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["SEVENTH"]);
  });

  it("错误态输出 aria-invalid 并显示菱形图标", () => {
    const wrapper = mount(Input, { props: { invalid: true } });
    expect(wrapper.find("input").attributes("aria-invalid")).toBe("true");
    expect(wrapper.find(".ef-input__invalid").exists()).toBe(true);
  });

  it("放进 Field 时继承 id 与 aria-describedby", () => {
    const wrapper = mount({
      components: { Field, Input },
      template: `<Field label="代号" help="说明"><Input /></Field>`,
    });
    const input = wrapper.find("input");
    expect(input.attributes("id")).toContain("-control");
    expect(input.attributes("aria-describedby")).toContain("-help");
  });

  it("把内部 input 暴露给父组件", () => {
    const wrapper = mount(Input);
    const exposed = (wrapper.vm as unknown as { input: HTMLInputElement }).input;
    expect(exposed).toBe(wrapper.find("input").element);
  });

  it("只读且错误时同时保留只读与错误状态", () => {
    const wrapper = mount(Input, { props: { readonly: true, invalid: true } });
    expect(wrapper.classes()).toContain("is-readonly");
    expect(wrapper.classes()).toContain("is-invalid");
    expect(wrapper.find(".ef-input__invalid").exists()).toBe(true);
  });

  it("空白插槽不撑出多余内边距", async () => {
    const wrapper = mount(Input, {
      slots: { start: () => " ", end: () => " " },
    });
    await nextTick();
    expect(wrapper.find(".ef-input__start").classes()).toContain("is-blank");
    expect(wrapper.find(".ef-input__end").classes()).toContain("is-blank");
  });

  it("高对比模式只有 sunken 的聚焦线铺 Highlight", () => {
    // scoped 样式在 jsdom 里不注入，直接检查源文件里的规则。
    const media = inputSource.slice(
      inputSource.indexOf("@media (forced-colors: active)"),
    );
    const highlightRules = media.match(/[^{}]+\{[^}]*background:\s*Highlight[^}]*\}/g) ?? [];
    expect(highlightRules).toHaveLength(1);
    expect(highlightRules[0]).toMatch(/\.ef-input--sunken:focus-within::before/);
    // outline 的 ::before 是整圈边框，铺底会把输入区盖成高亮色块
    expect(inputSource).toMatch(/\.ef-input--outline::before\s*\{[^}]*background:\s*none/);
  });

  it("状态契约：普通态保留聚焦线与 hover，错误态保留红边且不画墨线", () => {
    expect(inputSource).toMatch(
      /\.ef-input:focus-within::before,\s*\.ef-input:has\(\[data-popup-open\]\)::before\s*\{[^}]*clip-path:\s*inset\(0\)/,
    );
    expect(inputSource).toMatch(
      /\.ef-input--sunken:hover[^{]*:not\(\.is-invalid\):not\(\.is-disabled\):not\(\.is-readonly\)\s*\{[^}]*border-bottom-color:\s*var\(--ef-ink-secondary\)/,
    );
    expect(inputSource).toMatch(
      /\.ef-input--outline:hover[^{]*:not\(\.is-invalid\):not\(\.is-disabled\):not\(\.is-readonly\)\s*\{[^}]*border-color:\s*var\(--ef-ink-secondary\)/,
    );
    expect(inputSource).toMatch(/\.ef-input\.is-invalid\s*\{\s*border-color:\s*var\(--ef-danger\)/);
    expect(inputSource).toMatch(
      /\.ef-input\.is-invalid::before,\s*\.ef-input\.is-disabled::before,\s*\.ef-input\.is-readonly::before\s*\{\s*display:\s*none/,
    );
    // 强制色下只读的透明边线写成页面色，可编辑 / 错误 / 禁用保留原边线
    const media = inputSource.slice(
      inputSource.indexOf("@media (forced-colors: active)"),
    );
    expect(media).toMatch(
      /\.ef-input\.is-readonly:not\(\.is-disabled\):not\(\.is-invalid\)\s*\{\s*border-color:\s*Canvas/,
    );
    expect(media).not.toMatch(/\.ef-input\s*\{[^}]*border-color:\s*Canvas/);
  });
});
