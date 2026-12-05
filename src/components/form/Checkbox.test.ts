/*
 * Checkbox 行为测试：状态、属性落点、Field 接线、受控回写与原生入口。
 *
 * 只跑这个文件：npx vitest run src/components/form/Checkbox.test.ts
 */
import { flushPromises, mount } from "@vue/test-utils";
import { defineCustomElement, nextTick } from "vue";
import { afterEach, describe, expect, it } from "vitest";
import Checkbox from "./Checkbox.vue";
import Field from "./Field.vue";
import type { CheckboxNativeProps, CheckboxOwnProps } from "./Checkbox.vue";
import checkboxSource from "./Checkbox.vue?raw";

/* 源文件检查用：scoped 样式在 jsdom 里不会注入，直接看规则文本 */
function styleSource() {
  return checkboxSource.slice(checkboxSource.indexOf("<style"));
}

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

  it("挂载后切换 indeterminate 跟着走", async () => {
    const wrapper = mount(Checkbox, { props: { indeterminate: false } });
    const input = wrapper.find("input").element as HTMLInputElement;
    expect(input.indeterminate).toBe(false);
    await wrapper.setProps({ indeterminate: true });
    expect(input.indeterminate).toBe(true);
  });

  it("checked 可作为初始勾选（原生 Web Components 用）", () => {
    const wrapper = mount(Checkbox, { props: { checked: true } });
    expect((wrapper.find("input").element as HTMLInputElement).checked).toBe(true);
  });

  it("defaultChecked 决定非受控初值，表单 reset 能回到它", () => {
    const wrapper = mount(
      {
        components: { Checkbox },
        template: `<form><Checkbox default-checked>同意</Checkbox></form>`,
      },
      { attachTo: document.body },
    );
    const form = wrapper.get("form").element as HTMLFormElement;
    const input = wrapper.get("input").element as HTMLInputElement;

    expect(input.checked).toBe(true);
    expect(input.defaultChecked).toBe(true);

    input.checked = false;
    form.reset();
    expect(input.checked).toBe(true);

    wrapper.unmount();
  });

  it("受控父级拒绝更新时，DOM 拉回业务值", async () => {
    const wrapper = mount(Checkbox, {
      props: { modelValue: true },
      slots: { default: "同意" },
    });
    const input = wrapper.find("input").element as HTMLInputElement;
    expect(input.checked).toBe(true);

    /* 用户点击后浏览器把 DOM 改成 false，父级不响应 */
    input.checked = false;
    await wrapper.find("input").trigger("change");
    await nextTick();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([false]);
    expect(input.checked).toBe(true);

    /* 父级最终同意，视图才跟着变 */
    await wrapper.setProps({ modelValue: false });
    expect(input.checked).toBe(false);
  });

  it("禁用时原生 input 也被禁用", () => {
    const wrapper = mount(Checkbox, { props: { disabled: true } });
    expect(wrapper.find("input").attributes("disabled")).toBeDefined();
    expect(wrapper.classes()).toContain("is-disabled");
  });

  it("挂载后切换 disabled / invalid 立即生效", async () => {
    const wrapper = mount(Checkbox, {
      props: { disabled: false, invalid: false },
      slots: { default: "同意" },
    });
    const input = wrapper.find("input");

    expect(input.attributes("disabled")).toBeUndefined();
    expect(input.attributes("aria-invalid")).toBeUndefined();

    await wrapper.setProps({ disabled: true, invalid: true });
    expect(input.attributes("disabled")).toBeDefined();
    expect(input.attributes("aria-invalid")).toBe("true");
    expect(wrapper.classes()).toContain("is-disabled");

    await wrapper.setProps({ disabled: false, invalid: false });
    expect(input.attributes("disabled")).toBeUndefined();
    expect(input.attributes("aria-invalid")).toBeUndefined();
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

  it("Field group 的说明和错误只挂在 fieldset，组内选项不再重复", () => {
    const wrapper = mount({
      components: { Field, Checkbox },
      template: `
        <Field group label="通知方式" help="可多选。" error="至少选一项。">
          <Checkbox>邮件</Checkbox>
          <Checkbox>站内信</Checkbox>
        </Field>
      `,
    });
    const fieldset = wrapper.get("fieldset");
    const fieldsetDescribedBy = fieldset.attributes("aria-describedby") ?? "";
    expect(fieldsetDescribedBy).toContain("-help");

    const input = wrapper.get("input");
    expect(input.attributes("aria-describedby")).toBeUndefined();
    expect(input.attributes("aria-invalid")).toBeUndefined();
  });

  it("style 落到 input，原生 aria-invalid 也能画出错误态", () => {
    const wrapper = mount(Checkbox, {
      attrs: {
        "aria-invalid": "true",
        style: "width: 10rem",
      },
      slots: { default: "同意" },
    });
    const input = wrapper.get("input");
    expect(input.attributes("style")).toContain("width");
    expect(wrapper.attributes("style")).toBeUndefined();
    expect(input.attributes("aria-invalid")).toBe("true");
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

  it("菱形方案下半选保留短横，对勾才隐藏", () => {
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

    /* 样式在 jsdom 里不注入，按源码确认菱形只隐藏对勾、短横仍可见 */
    const style = styleSource();
    expect(style).toMatch(
      /:global\(\[data-choice="diamond"\] \.ef-checkbox__check\)\s*\{\s*display:\s*none/,
    );
    expect(style).not.toMatch(
      /:global\(\[data-choice="diamond"\] \.ef-checkbox__minus\)[^{]*\{[^}]*display:\s*none/,
    );
  });

  it("暴露 input、focus、blur，ref 对着原生控件", () => {
    const wrapper = mount(Checkbox, { attachTo: document.body });
    const exposed = wrapper.vm as unknown as {
      input: HTMLInputElement;
      focus: () => void;
      blur: () => void;
    };
    expect(exposed.input).toBe(wrapper.find("input").element);

    exposed.focus();
    expect(document.activeElement).toBe(wrapper.find("input").element);
    exposed.blur();
    expect(document.activeElement).not.toBe(wrapper.find("input").element);
    wrapper.unmount();
  });

  it("点击文字标签也能切换：label 包住 input", async () => {
    const wrapper = mount(Checkbox, {
      slots: { default: "接收站内信" },
      attachTo: document.body,
    });
    const label = wrapper.get("label");
    const input = wrapper.get("input").element as HTMLInputElement;
    expect(input.closest("label")).toBe(label.element);

    await label.trigger("click");
    expect(input.checked).toBe(true);
    wrapper.unmount();
  });

  it("id 落到 input；原生入口上宿主 id 不复制给内部 input", () => {
    const wrapper = mount(Checkbox, {
      attrs: { id: "agree" },
      slots: { default: "同意" },
    });
    expect(wrapper.get("input").attributes("id")).toBe("agree");
    expect(wrapper.attributes("id")).toBeUndefined();
  });

  it("name / value 落到 input，class 给整行", () => {
    const wrapper = mount(Checkbox, {
      props: { name: "notify", value: "inbox" },
      attrs: { class: "custom-checkbox" },
      slots: { default: "接收站内信" },
    });
    const input = wrapper.get("input");
    expect(input.attributes("name")).toBe("notify");
    expect(input.attributes("value")).toBe("inbox");
    expect(wrapper.classes()).toContain("custom-checkbox");
    expect(input.classes()).not.toContain("custom-checkbox");
  });

  it("公开 Props 类型包含原生 input 属性", () => {
    // 漏掉 InputHTMLAttributes 时这一段无法通过类型检查
    const props = {
      name: "notify",
      value: "inbox",
      autocomplete: "off",
      required: true,
      "aria-label": "接收站内信",
    } satisfies CheckboxOwnProps & CheckboxNativeProps;
    expect(props.name).toBe("notify");
  });

  it("hover 只在支持悬停的设备上生效", () => {
    const style = styleSource();
    expect(style).toMatch(/@media \(hover: hover\)\s*\{[^}]*\.ef-checkbox[^{]*:hover/);
  });

  it("强制色：选中 / 半选 Highlight，禁用 GrayText，菱形禁用仍实心", () => {
    const media = styleSource().slice(
      styleSource().indexOf("@media (forced-colors: active)"),
    );
    expect(media).toMatch(
      /\.ef-checkbox__input:checked,[\s\S]*?background:\s*Highlight/,
    );
    expect(media).toMatch(/\.ef-checkbox__input:disabled\s*\{[^}]*border-color:\s*GrayText/);
    expect(media).toMatch(
      /:global\(\[data-choice="diamond"\] \.ef-checkbox__input:checked:disabled\)\s*\{[^}]*background:\s*GrayText/,
    );
  });
});

/* 原生入口：宿主 id 与内部 input 分开，动态属性跟着宿主走 */
const CheckboxElement = defineCustomElement(Checkbox, { shadowRoot: false });
if (!customElements.get("ef-checkbox-test")) {
  customElements.define("ef-checkbox-test", CheckboxElement);
}

describe("Checkbox 原生入口", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("宿主 id 保留，内部 input 用 input-id；disabled / invalid 动态生效", async () => {
    const host = document.createElement("ef-checkbox-test") as HTMLElement & {
      disabled?: boolean;
      invalid?: boolean;
    };
    host.id = "agree-host";
    host.setAttribute("input-id", "agree-control");
    host.setAttribute("aria-label", "我已阅读");
    host.textContent = "我已阅读";
    document.body.append(host);
    await nextTick();
    await flushPromises();

    const input = host.querySelector<HTMLInputElement>("input.ef-checkbox__input");
    expect(input).not.toBeNull();
    expect(host.id).toBe("agree-host");
    expect(input?.id).toBe("agree-control");
    /* 自定义元素把 aria-label 折成 ariaLabel；落回 input 时必须还是标准拼写 */
    expect(input?.getAttribute("aria-label")).toBe("我已阅读");

    host.setAttribute("disabled", "");
    host.setAttribute("invalid", "");
    await nextTick();
    await flushPromises();

    expect(input?.disabled).toBe(true);
    expect(input?.getAttribute("aria-invalid")).toBe("true");

    host.removeAttribute("disabled");
    host.removeAttribute("invalid");
    await nextTick();
    await flushPromises();

    expect(input?.disabled).toBe(false);
    expect(input?.getAttribute("aria-invalid")).toBeNull();
  });

  it("checked 属性作为非受控起点", async () => {
    const host = document.createElement("ef-checkbox-test");
    host.setAttribute("checked", "");
    host.textContent = "我已阅读";
    document.body.append(host);
    await nextTick();
    await flushPromises();

    const input = host.querySelector<HTMLInputElement>("input.ef-checkbox__input");
    expect(input?.checked).toBe(true);

    input!.click();
    await nextTick();
    expect(input?.checked).toBe(false);
  });
});
