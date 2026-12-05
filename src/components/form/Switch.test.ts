/*
 * Switch 的行为测试：开关语义、受控/非受控、双标签、Field 禁用。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { defineCustomElement, h, nextTick, ref } from "vue";
import Field from "./Field.vue";
import Switch from "./Switch.vue";
import switchSource from "./Switch.vue?raw";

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

  it("挂载后切换 disabled / required / invalid / inputId 都同步到 input", async () => {
    const wrapper = mount(Switch, {
      props: { modelValue: false, inputId: "push-a" },
      attrs: { "aria-label": "通知" },
    });
    const field = () => wrapper.get('input[role="switch"]');

    await wrapper.setProps({ disabled: true, required: true, invalid: true, inputId: "push-b" });
    expect(field().attributes("id")).toBe("push-b");
    expect(field().attributes("disabled")).toBeDefined();
    expect(field().attributes("required")).toBeDefined();
    expect(field().attributes("aria-invalid")).toBe("true");

    await wrapper.setProps({ disabled: false, required: false, invalid: false });
    expect(field().attributes("disabled")).toBeUndefined();
    expect(field().attributes("required")).toBeUndefined();
    expect(field().attributes("aria-invalid")).toBeUndefined();
  });

  it("aria-describedby 在挂载后更新也会跟着换", async () => {
    const describedBy = ref("note-a");
    const wrapper = mount({
      components: { Switch },
      setup: () => ({ describedBy }),
      template: `<Switch :aria-describedby="describedBy" aria-label="通知" />`,
    });
    const input = wrapper.get('input[role="switch"]');
    expect(input.attributes("aria-describedby")).toBe("note-a");

    describedBy.value = "note-b";
    await nextTick();
    expect(input.attributes("aria-describedby")).toBe("note-b");
  });

  it("style 落到 input，ref 能拿到内部 input", () => {
    const wrapper = mount(Switch, {
      attrs: { style: "width: 4rem", "aria-label": "通知" },
    });
    expect(wrapper.attributes("style")).toBeUndefined();
    const input = wrapper.get('input[role="switch"]');
    expect(input.attributes("style")).toContain("width: 4rem");

    const exposed = wrapper.vm as unknown as {
      input: HTMLInputElement;
      focus: () => void;
      blur: () => void;
    };
    expect(exposed.input).toBe(input.element);
    expect(typeof exposed.focus).toBe("function");
    expect(typeof exposed.blur).toBe("function");
  });

  it("普通 Vue 写法的 id 落到 input；inputId 优先", () => {
    const named = mount(Switch, {
      attrs: { id: "notify-native", "aria-label": "通知" },
    });
    expect(named.get("input").attributes("id")).toBe("notify-native");
    // 根 label 不该再复制一份 id
    expect(named.attributes("id")).toBeUndefined();

    const explicit = mount(Switch, {
      props: { inputId: "notify-control" },
      attrs: { id: "notify-native" },
    });
    expect(explicit.get("input").attributes("id")).toBe("notify-control");
  });

  it("挂载后换普通写法的 id，内部 input 跟着换", async () => {
    const id = ref("notify-a");
    const wrapper = mount({
      components: { Switch },
      setup: () => ({ id }),
      template: `<Switch :id="id" aria-label="通知" />`,
    });
    const input = wrapper.get('input[role="switch"]');
    expect(input.attributes("id")).toBe("notify-a");

    id.value = "notify-b";
    await nextTick();
    expect(input.attributes("id")).toBe("notify-b");
  });

  it("checked / defaultChecked 在没有 v-model 时作为起点，点击后仍可切换", async () => {
    const checked = mount(Switch, { props: { checked: true }, attrs: { "aria-label": "通知" } });
    const checkedInput = checked.get("input");
    expect((checkedInput.element as HTMLInputElement).checked).toBe(true);
    await checkedInput.setValue(false);
    expect(checked.emitted("update:modelValue")?.at(-1)).toEqual([false]);

    const fallback = mount(Switch, {
      props: { defaultChecked: true },
      attrs: { "aria-label": "通知" },
    });
    const fallbackInput = fallback.get("input").element as HTMLInputElement;
    expect(fallbackInput.checked).toBe(true);
    expect(fallbackInput.defaultChecked).toBe(true);
  });

  it("非受控时 defaultValue 写成原生 defaultChecked，表单 reset 能回来", () => {
    const wrapper = mount({
      components: { Switch },
      template: `<form><Switch :default-value="true" aria-label="通知">推送</Switch></form>`,
    });
    const input = wrapper.get('input[role="switch"]').element as HTMLInputElement;
    expect(input.checked).toBe(true);
    expect(input.defaultChecked).toBe(true);

    input.checked = false;
    (wrapper.get("form").element as HTMLFormElement).reset();
    expect(input.checked).toBe(true);
  });

  it("受控父级拒绝更新时，DOM 不会停在用户刚拨过去的状态", async () => {
    const wrapper = mount(Switch, {
      props: { modelValue: false },
      attrs: { "aria-label": "通知" },
    });
    const input = wrapper.get('input[role="switch"]');

    await input.setValue(true);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([true]);
    expect((input.element as HTMLInputElement).checked).toBe(false);
  });

  it("受控父级接受更新时，开关照常切过去", async () => {
    const value = ref(false);
    const wrapper = mount({
      components: { Switch },
      setup: () => ({ value }),
      template: `<Switch v-model="value" aria-label="通知" />`,
    });
    await wrapper.get('input[role="switch"]').setValue(true);
    await nextTick();
    expect(value.value).toBe(true);
    expect(
      (wrapper.get('input[role="switch"]').element as HTMLInputElement).checked,
    ).toBe(true);
  });

  it("祖先 fieldset 禁用时整行和双标签值一起变灰", () => {
    // CSS 的 :has 选择器在 jsdom 里不参与计算，直接核对源文件里的规则
    expect(switchSource).toMatch(
      /\.ef-switch:has\(\.ef-switch__input:disabled\)\s*\{[^}]*cursor:\s*not-allowed[^}]*color:\s*var\(--ef-ink-disabled\)/,
    );
    // 值的灰字挂在 input 的兄弟选择器上，祖先 fieldset 禁用也能命中
    expect(switchSource).toMatch(
      /\.ef-switch__input:disabled ~ \.ef-switch__value\s*\{[^}]*color:\s*var\(--ef-ink-disabled\)/,
    );
  });

  it("普通开关不再写成手形指针；双标签值补上等宽数字", () => {
    const inputRule = switchSource.match(/\.ef-switch__input\s*\{([^}]*)\}/)?.[1] ?? "";
    expect(inputRule).not.toContain("cursor: pointer");
    expect(switchSource).toMatch(
      /\.ef-switch__track--dual\s*\{[^}]*@include tabular;/,
    );
  });

  it("双标签的两个值只给眼睛看，名称来自 aria-label", () => {
    const wrapper = mount(Switch, {
      props: { offLabel: "2D", onLabel: "3D" },
      attrs: { "aria-label": "三维视图" },
    });
    const values = wrapper.findAll(".ef-switch__value");
    expect(values).toHaveLength(2);
    for (const value of values) {
      expect(value.attributes("aria-hidden")).toBe("true");
    }
    expect(wrapper.get('input[role="switch"]').attributes("aria-label")).toBe("三维视图");
  });

  it("强制色：普通与双标签的轨道 / 旋钮 / 禁用字色都写明系统色", () => {
    const media = switchSource.slice(
      switchSource.indexOf("@media (forced-colors: active)"),
    );
    expect(media).toContain("border: 2px solid ButtonText");
    expect(media).toContain("background: Highlight");
    expect(media).toContain("background: HighlightText");
    expect(media).toContain("color: GrayText");
    expect(media).toContain("forced-color-adjust: none");
  });
});

/* 原生入口：checked / default-checked 布尔属性与挂载后 disabled 更新 */
const SwitchElement = defineCustomElement(Switch, { shadowRoot: false });
if (!customElements.get("ef-switch-test")) {
  customElements.define("ef-switch-test", SwitchElement);
}

describe("Switch 原生入口", () => {
  it("checked 属性从开启态开始，disabled 挂载后更新", async () => {
    const host = document.createElement("ef-switch-test") as HTMLElement & {
      disabled?: boolean;
    };
    host.setAttribute("checked", "");
    host.setAttribute("aria-label", "通知");
    document.body.append(host);
    await nextTick();
    await flushPromises();

    const input = host.querySelector<HTMLInputElement>('input[role="switch"]');
    expect(input).not.toBeNull();
    expect(input?.checked).toBe(true);
    expect(input?.disabled).toBe(false);

    host.setAttribute("disabled", "");
    await nextTick();
    await flushPromises();
    expect(input?.disabled).toBe(true);

    host.remove();
  });

  it("default-checked 属性同样从开启态开始", async () => {
    const host = document.createElement("ef-switch-test") as HTMLElement;
    host.setAttribute("default-checked", "");
    host.setAttribute("aria-label", "通知");
    document.body.append(host);
    await nextTick();
    await flushPromises();

    const input = host.querySelector<HTMLInputElement>('input[role="switch"]');
    expect(input?.checked).toBe(true);
    expect(input?.defaultChecked).toBe(true);

    host.remove();
  });

  it("host id 留在宿主上，内部 input 用 input-id 命名", async () => {
    const host = document.createElement("ef-switch-test") as HTMLElement;
    host.id = "notify-host";
    host.setAttribute("input-id", "notify-control");
    host.setAttribute("aria-label", "通知");
    document.body.append(host);
    await nextTick();
    await flushPromises();

    const input = host.querySelector<HTMLInputElement>('input[role="switch"]');
    expect(host.id).toBe("notify-host");
    expect(input?.id).toBe("notify-control");

    host.remove();
  });
});
