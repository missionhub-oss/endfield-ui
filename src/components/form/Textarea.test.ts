/*
 * Textarea 的行为测试：行数、字数、输入、变体、状态叠加与公开 ref，
 * 外加原生入口的属性契约（id / aria-describedby / value / defaultValue）
 * 与样式层的几条关键规则。
 * 视觉由演示页与像素审查负责；这里保证行为与规则不退化。
 */
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { defineCustomElement, h, nextTick } from "vue";
import Field from "./Field.vue";
import Textarea from "./Textarea.vue";
import textareaSource from "./Textarea.vue?raw";
import { installFieldBridge } from "../../web-field";
import { withHostBridge } from "../../web-host";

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

    await wrapper.setProps({ invalid: false, required: true, textareaId: "note-2" });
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
    const wrapper = mount(Textarea, { props: { modelValue: "归档" } });
    const textarea = wrapper.get("textarea").element as HTMLTextAreaElement;
    const exposed = wrapper.vm as unknown as {
      textarea: HTMLTextAreaElement;
      value: string;
      scrollHeight: number;
      selectionStart: number;
      focus: (options?: FocusOptions) => void;
      select: () => void;
      setSelectionRange: (start: number, end: number) => void;
    };

    expect(exposed.textarea).toBe(textarea);
    expect(typeof exposed.focus).toBe("function");
    /* 元素字段直接转发，参考的 ref.value.scrollHeight 写法能照用 */
    expect(exposed.value).toBe("归档");
    expect(typeof exposed.scrollHeight).toBe("number");
    exposed.select();
    expect(textarea.selectionStart).toBe(0);
    exposed.setSelectionRange(1, 2);
    expect(exposed.selectionStart).toBe(1);
    expect(textarea.selectionStart).toBe(1);
  });

  it("ref 上写 value 会同步内容与 v-model", async () => {
    const wrapper = mount(Textarea, { props: { modelValue: "归档" } });
    const exposed = wrapper.vm as unknown as { value: string };
    exposed.value = "覆盖";
    await nextTick();
    expect(wrapper.get("textarea").element).toHaveProperty("value", "覆盖");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["覆盖"]);
  });

  it("受控 value 后来变化也同步，v-model 仍然优先", async () => {
    const wrapper = mount(Textarea, {
      attrs: { "aria-label": "备注" },
      props: { value: "初值", showCount: true },
    });
    expect(wrapper.get("textarea").element).toHaveProperty("value", "初值");

    await wrapper.setProps({ value: "新的" });
    expect(wrapper.get("textarea").element).toHaveProperty("value", "新的");
    expect(wrapper.get("[data-count]").text()).toBe("2");

    /* v-model 存在时，value 不再抢内容 */
    await wrapper.setProps({ modelValue: "模型值" });
    await wrapper.setProps({ value: "被忽略" });
    expect(wrapper.get("textarea").element).toHaveProperty("value", "模型值");
  });

  it("defaultValue 写进 DOM 默认值，表单重置能回到预填内容", async () => {
    const form = document.createElement("form");
    document.body.append(form);
    const wrapper = mount(Textarea, {
      props: { defaultValue: "初值", showCount: true, maxLength: 200 },
      attachTo: form,
    });
    const textarea = wrapper.get("textarea").element as HTMLTextAreaElement;
    expect(textarea.defaultValue).toBe("初值");

    await wrapper.get("textarea").setValue("改过的内容");
    expect(wrapper.get("[data-count]").text()).toBe("5 / 200");

    form.reset();
    /* 浏览器在 reset 后再恢复默认值；等一拍让组件读回结果 */
    await Promise.resolve();
    await nextTick();
    expect(textarea.value).toBe("初值");
    expect(wrapper.get("[data-count]").text()).toBe("2 / 200");

    wrapper.unmount();
    form.remove();
  });

  it("Vue 里手写 id 落到内部 textarea，不走宿主", () => {
    const wrapper = mount(Textarea, {
      attrs: { id: "note", "aria-label": "备注" },
    });
    expect(wrapper.get("textarea").attributes("id")).toBe("note");
    expect(wrapper.attributes("id")).toBeUndefined();
  });

  it("textareaId 优先于 Field 生成的 id", () => {
    const wrapper = mount(Field, {
      props: { label: "备注" },
      slots: {
        default: () => h(Textarea, { textareaId: "note-custom", modelValue: "" }),
      },
    });
    expect(wrapper.get("textarea").attributes("id")).toBe("note-custom");
  });

  it("直接传的 aria-describedby 保留，并与 Field 的说明合并", () => {
    const direct = mount(Textarea, {
      attrs: { "aria-describedby": "outside-help" },
    });
    expect(direct.get("textarea").attributes("aria-describedby")).toBe(
      "outside-help",
    );
    const inField = mount(Field, {
      props: { label: "备注", help: "写完再提交。" },
      slots: {
        default: () =>
          h(Textarea, { modelValue: "", ariaDescribedby: "outside-help" }),
      },
    });
    const describedBy = inField.get("textarea").attributes("aria-describedby");
    expect(describedBy).toContain("outside-help");
    expect(describedBy).toContain("-help");
  });

  it("样式锁住聚焦擦线与高对比规则", () => {
    /* scoped 样式在 jsdom 里不注入，直接检查源文件里的规则。 */
    expect(textareaSource).toMatch(
      /\.ef-textarea:focus-within::before\s*\{[^}]*scale:\s*1 1/,
    );
    expect(textareaSource).toMatch(
      /\.ef-textarea\.is-invalid::before,\s*\.ef-textarea\.is-disabled::before,\s*\.ef-textarea\.is-readonly::before\s*\{\s*display:\s*none/,
    );
    expect(textareaSource).toMatch(
      /\.ef-textarea--outline::before\s*\{[^}]*background:\s*none/,
    );

    const media = textareaSource.slice(
      textareaSource.indexOf("@media (forced-colors: active)"),
    );
    const highlightRules =
      media.match(/[^{}]+\{[^}]*background:\s*Highlight[^}]*\}/g) ?? [];
    expect(highlightRules).toHaveLength(1);
    expect(highlightRules[0]).toMatch(/\.ef-textarea--sunken:focus-within::before/);
    expect(media).toMatch(
      /\.ef-textarea\.is-readonly:not\(\.is-disabled\):not\(\.is-invalid\)\s*\{\s*border-color:\s*Canvas/,
    );
    expect(media).toMatch(/\.ef-textarea__element:disabled\s*\{\s*color:\s*GrayText/);
    expect(media).toMatch(/\.ef-textarea__count\.is-disabled\s*\{\s*color:\s*GrayText/);

    /* 溢出滚动交给 UA：只固定 resize 方向，不写自定义滚动条 */
    expect(textareaSource).toMatch(
      /\.ef-textarea__element\s*\{[^}]*resize:\s*vertical/,
    );
    expect(textareaSource).toMatch(
      /\.ef-textarea__element\s*\{[^}]*min-height:\s*calc\(3lh \+ 1rem\)/,
    );
    expect(textareaSource).not.toMatch(/scrollbar-width|::-webkit-scrollbar/);
  });
});

/* 原生入口：显式 id 只留宿主，textareaId / aria-describedby / value 走内部 */
const TextareaElement = withHostBridge(
  defineCustomElement(Textarea, { shadowRoot: false }),
);
if (!customElements.get("ef-textarea-test")) {
  customElements.define("ef-textarea-test", TextareaElement);
}

const flush = async () => {
  for (let i = 0; i < 6; i++) {
    await nextTick();
    await Promise.resolve();
  }
};

describe("Textarea 原生入口", () => {
  afterEach(async () => {
    for (const host of Array.from(
      document.body.querySelectorAll("ef-textarea-test"),
    )) {
      host.remove();
    }
    await flush();
    document.body.innerHTML = "";
    await flush();
  });

  it("宿主 id 不复制给内部 textarea，textarea-id 单独命名", async () => {
    const host = document.createElement("ef-textarea-test");
    host.id = "station-note";
    host.setAttribute("textarea-id", "station-note-control");
    host.setAttribute("aria-label", "备注");
    document.body.append(host);
    await flush();

    const textarea = host.querySelector<HTMLTextAreaElement>(
      "textarea.ef-textarea__element",
    );
    expect(textarea).not.toBeNull();
    expect(host.id).toBe("station-note");
    expect(textarea?.id).toBe("station-note-control");
    expect(document.querySelectorAll("#station-note")).toHaveLength(1);
  });

  it("aria-describedby 进内部 textarea，camelize 的残留不出现", async () => {
    const host = document.createElement("ef-textarea-test");
    host.setAttribute("aria-label", "备注");
    host.setAttribute("aria-describedby", "outside-help");
    document.body.append(host);
    await flush();

    const textarea = host.querySelector<HTMLTextAreaElement>(
      "textarea.ef-textarea__element",
    );
    expect(textarea?.getAttribute("aria-describedby")).toBe("outside-help");
    expect(textarea?.hasAttribute("ariadescribedby")).toBe(false);
  });

  it("Field 里：标签指向内部 textarea，外部与 Field 的说明合并", async () => {
    installFieldBridge();
    if (!customElements.get("ef-field")) {
      customElements.define(
        "ef-field",
        defineCustomElement(Field, { shadowRoot: false }),
      );
    }
    document.body.innerHTML = `
      <ef-field label="备注" help="写完再提交。">
        <ef-textarea-test id="host-note" aria-describedby="outside-help"></ef-textarea-test>
      </ef-field>
    `;
    await flush();
    await flush();

    const host = document.querySelector("ef-textarea-test") as HTMLElement;
    const textarea = host.querySelector<HTMLTextAreaElement>("textarea")!;
    const label = document.querySelector<HTMLLabelElement>(".ef-field__label")!;
    expect(textarea.id).toBe(label.htmlFor);
    expect(document.querySelectorAll("#host-note")).toHaveLength(1);
    const describedBy = textarea.getAttribute("aria-describedby")!;
    expect(describedBy).toContain("outside-help");
    expect(describedBy).toContain("-help");
  });

  it("原生 value 后续变化同步进 textarea 与字数", async () => {
    const host = document.createElement("ef-textarea-test") as HTMLElement & {
      value?: string;
    };
    host.setAttribute("aria-label", "备注");
    host.setAttribute("show-count", "");
    host.setAttribute("max-length", "200");
    host.setAttribute("value", "原生初值");
    document.body.append(host);
    await flush();

    expect(host.querySelector("textarea")?.value).toBe("原生初值");
    expect(host.querySelector("[data-count]")?.textContent?.trim()).toBe(
      "4 / 200",
    );

    host.setAttribute("value", "新值");
    await flush();
    expect(host.querySelector("textarea")?.value).toBe("新值");
    expect(host.querySelector("[data-count]")?.textContent?.trim()).toBe(
      "2 / 200",
    );

    /* 直接给宿主 prop 赋值也走同一条同步路径（原生入口的受控写法） */
    host.value = "第三版";
    await flush();
    expect(host.querySelector("textarea")?.value).toBe("第三版");
  });

  it("原生 disabled / invalid / required 挂载后切换生效", async () => {
    const host = document.createElement("ef-textarea-test");
    host.setAttribute("aria-label", "备注");
    document.body.append(host);
    await flush();

    const textarea = host.querySelector<HTMLTextAreaElement>("textarea");
    expect(textarea?.disabled).toBe(false);

    host.setAttribute("disabled", "");
    host.setAttribute("invalid", "");
    host.setAttribute("required", "");
    await flush();

    expect(textarea?.disabled).toBe(true);
    expect(textarea?.getAttribute("aria-invalid")).toBe("true");
    expect(textarea?.required).toBe(true);
    expect(
      host.querySelector(".ef-textarea")?.getAttribute("data-invalid"),
    ).toBe("");

    host.removeAttribute("disabled");
    host.removeAttribute("invalid");
    host.removeAttribute("required");
    await flush();

    expect(textarea?.disabled).toBe(false);
    expect(textarea?.getAttribute("aria-invalid")).toBeNull();
    expect(textarea?.required).toBe(false);
  });
});
