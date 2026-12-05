import { flushPromises, mount } from "@vue/test-utils";
import { defineCustomElement, h, nextTick, ref } from "vue";
import { describe, expect, it } from "vitest";
import Field from "./Field.vue";
import Input from "./Input.vue";
import type { InputProps } from "./Input.vue";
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

  it("挂载后切换 invalid / disabled / required / inputId 都会同步", async () => {
    const wrapper = mount(Input, {
      props: {
        invalid: false,
        disabled: false,
        required: false,
        inputId: "code-a",
      },
      attrs: { "aria-label": "代号" },
    });
    const input = wrapper.find("input");
    const box = () => wrapper.get(".ef-input");

    expect(input.attributes("disabled")).toBeUndefined();
    expect(input.attributes("aria-invalid")).toBeUndefined();
    expect(input.attributes("required")).toBeUndefined();
    expect(input.attributes("id")).toBe("code-a");
    expect(box().attributes("data-invalid")).toBeUndefined();
    expect(wrapper.find(".ef-input__invalid").exists()).toBe(false);

    await wrapper.setProps({
      invalid: true,
      disabled: true,
      required: true,
      inputId: "code-b",
    });

    expect(input.attributes("disabled")).toBeDefined();
    expect(input.attributes("aria-invalid")).toBe("true");
    expect(input.attributes("required")).toBeDefined();
    expect(input.attributes("id")).toBe("code-b");
    expect(box().attributes("data-invalid")).toBe("");
    expect(wrapper.classes()).toContain("is-invalid");
    expect(wrapper.classes()).toContain("is-disabled");
    expect(wrapper.find(".ef-input__invalid").exists()).toBe(true);

    await wrapper.setProps({
      invalid: false,
      disabled: false,
      required: false,
    });

    expect(input.attributes("disabled")).toBeUndefined();
    expect(input.attributes("aria-invalid")).toBeUndefined();
    expect(input.attributes("required")).toBeUndefined();
  });

  it("挂载后换 aria-describedby 会跟着更新", async () => {
    const hint = ref("hint-a");
    const wrapper = mount({
      setup: () => () =>
        h(Input, {
          "aria-label": "代号",
          "aria-describedby": hint.value,
        }),
    });
    const input = wrapper.find("input");

    expect(input.attributes("aria-describedby")).toBe("hint-a");
    hint.value = "hint-b";
    await nextTick();
    expect(input.attributes("aria-describedby")).toBe("hint-b");
    expect(input.attributes("aria-describedby")).not.toContain("hint-a");
  });

  it("放进 Field 后错误态在挂载后切换也会同步", async () => {
    const wrapper = mount(Field, {
      props: { label: "代号" },
      slots: { default: () => h(Input) },
    });
    const input = wrapper.find("input");

    expect(input.attributes("aria-invalid")).toBeUndefined();
    await wrapper.setProps({ error: "只能包含字母。" });
    expect(input.attributes("aria-invalid")).toBe("true");
    expect(wrapper.find(".ef-input__invalid").exists()).toBe(true);

    await wrapper.setProps({ error: undefined });
    expect(input.attributes("aria-invalid")).toBeUndefined();
    expect(wrapper.find(".ef-input__invalid").exists()).toBe(false);
  });

  it("defaultValue 与原生 value 作为初始内容", () => {
    const defaultValue = mount(Input, {
      props: { defaultValue: "SEVENTH" },
    });
    expect((defaultValue.get("input").element as HTMLInputElement).value).toBe(
      "SEVENTH",
    );

    const nativeValue = mount(Input, {
      attrs: { value: "SEVENTH" },
    });
    expect((nativeValue.get("input").element as HTMLInputElement).value).toBe(
      "SEVENTH",
    );

    // v-model 的当前值优先于初值
    const controlled = mount(Input, {
      props: { modelValue: "MODEL", defaultValue: "DEFAULT" },
    });
    expect((controlled.get("input").element as HTMLInputElement).value).toBe(
      "MODEL",
    );
  });

  it("没有 v-model 时也能输入，并保留本地值", async () => {
    const wrapper = mount(Input, {
      attrs: { "aria-label": "代号" },
    });
    const input = wrapper.get("input");
    await input.setValue("abc");
    expect((input.element as HTMLInputElement).value).toBe("abc");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["abc"]);
  });

  it("从禁用切到只读后属性跟着换", async () => {
    const wrapper = mount(Input, {
      props: { disabled: true, defaultValue: "SEVENTH" },
      attrs: { "aria-label": "代号" },
    });
    const input = wrapper.get("input");
    expect(input.attributes("disabled")).toBeDefined();
    expect(input.attributes("readonly")).toBeUndefined();

    await wrapper.setProps({ disabled: false, readonly: true });
    expect(input.attributes("disabled")).toBeUndefined();
    expect(input.attributes("readonly")).toBeDefined();
    expect(wrapper.classes()).toContain("is-readonly");
    expect(wrapper.classes()).not.toContain("is-disabled");
  });

  it("id 与 style 落到内部 input，class 仍给外框", () => {
    const wrapper = mount(Input, {
      attrs: {
        id: "codename",
        style: "width: 200px",
        class: "custom-input",
      },
    });
    const input = wrapper.get("input");

    expect(input.attributes("id")).toBe("codename");
    expect(input.attributes("style")).toContain("width: 200px");
    expect(wrapper.attributes("id")).toBeUndefined();
    expect(wrapper.attributes("style")).toBeUndefined();
    expect(wrapper.classes()).toContain("custom-input");
  });

  it("原生 input 属性落到内部 input", () => {
    const wrapper = mount(Input, {
      attrs: {
        name: "codename",
        placeholder: "例如 SEVENTH",
        autocomplete: "off",
        maxlength: "12",
        inputmode: "text",
      },
    });
    const input = wrapper.get("input");

    expect(input.attributes("name")).toBe("codename");
    expect(input.attributes("placeholder")).toBe("例如 SEVENTH");
    expect(input.attributes("autocomplete")).toBe("off");
    expect(input.attributes("maxlength")).toBe("12");
    expect(input.attributes("inputmode")).toBe("text");
  });

  it("公开 Props 类型包含 input 原生属性", () => {
    // 漏掉 InputHTMLAttributes 时，这一段无法通过类型检查
    const props = {
      name: "codename",
      placeholder: "例如 SEVENTH",
      autocomplete: "off",
      maxlength: 12,
      inputmode: "text",
      "aria-label": "代号",
    } satisfies InputProps;
    expect(props.name).toBe("codename");
  });

  it("只读、错误、禁用的层叠顺序固定", () => {
    const readonlyAt = inputSource.indexOf(".ef-input.is-readonly {");
    const invalidAt = inputSource.indexOf(".ef-input.is-invalid {");
    const disabledAt = inputSource.indexOf(".ef-input.is-disabled {");

    expect(readonlyAt).toBeGreaterThan(-1);
    expect(invalidAt).toBeGreaterThan(readonlyAt);
    expect(disabledAt).toBeGreaterThan(invalidAt);
  });

  it("外框过渡包含文字颜色，禁用文字色不瞬跳", () => {
    expect(inputSource).toMatch(
      /transition:\s*color var\(--ef-duration-fast\) var\(--ef-ease-standard\)/,
    );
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

/* 原生入口：宿主 id 不复制给内部 input，挂载后的 disabled / invalid 跟着宿主走 */
const InputElement = defineCustomElement(Input, { shadowRoot: false });
if (!customElements.get("ef-input-test")) {
  customElements.define("ef-input-test", InputElement);
}

describe("Input 原生入口", () => {
  it("挂载后切换 disabled / invalid / required 生效", async () => {
    const host = document.createElement("ef-input-test") as HTMLElement & {
      disabled?: boolean;
      invalid?: boolean;
      required?: boolean;
    };
    host.id = "station-input";
    host.setAttribute("input-id", "station-input-control");
    host.setAttribute("aria-label", "代号");
    document.body.append(host);
    await nextTick();
    await flushPromises();

    const input = host.querySelector<HTMLInputElement>(
      "input.ef-input__element",
    );
    expect(input).not.toBeNull();
    expect(host.id).toBe("station-input");
    expect(input?.id).toBe("station-input-control");
    expect(input?.disabled).toBe(false);
    expect(input?.getAttribute("aria-invalid")).toBeNull();

    host.setAttribute("disabled", "");
    host.setAttribute("invalid", "");
    host.setAttribute("required", "");
    await nextTick();
    await flushPromises();

    expect(input?.disabled).toBe(true);
    expect(input?.getAttribute("aria-invalid")).toBe("true");
    expect(input?.required).toBe(true);
    expect(
      host.querySelector(".ef-input")?.getAttribute("data-invalid"),
    ).toBe("");
    expect(host.querySelector(".ef-input__invalid")).not.toBeNull();

    host.removeAttribute("disabled");
    host.removeAttribute("invalid");
    host.removeAttribute("required");
    await nextTick();
    await flushPromises();

    expect(input?.disabled).toBe(false);
    expect(input?.getAttribute("aria-invalid")).toBeNull();
    expect(input?.required).toBe(false);

    host.remove();
  });
});
