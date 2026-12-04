/*
 * Stepper 的行为测试：加减、上下限、键盘、直接输入、按住连发、受控、动态精度、属性分发、Field。
 */
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h } from "vue";
import Field from "./Field.vue";
import Stepper from "./Stepper.vue";

const input = (wrapper: ReturnType<typeof mount>) => wrapper.get('input[role="spinbutton"]');
const minus = (wrapper: ReturnType<typeof mount>) =>
  wrapper.get('button[aria-label="减少"]');
const plus = (wrapper: ReturnType<typeof mount>) =>
  wrapper.get('button[aria-label="增加"]');

describe("Stepper", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("输出 spinbutton 语义、当前值与上下限", () => {
    const wrapper = mount(Stepper, {
      props: { defaultValue: 3, min: 1, max: 9, name: "qty" },
      attrs: { "aria-label": "数量" },
    });
    const field = input(wrapper);
    expect((field.element as HTMLInputElement).value).toBe("3");
    expect(field.attributes("aria-valuenow")).toBe("3");
    expect(field.attributes("aria-valuemin")).toBe("1");
    expect(field.attributes("aria-valuemax")).toBe("9");
    expect(field.attributes("name")).toBe("qty");
  });

  it("没给初始值时从 min 开始，没有 min 则从 0 开始", () => {
    expect((input(mount(Stepper, { props: { min: 5 } })).element as HTMLInputElement).value).toBe("5");
    expect((input(mount(Stepper)).element as HTMLInputElement).value).toBe("0");
  });

  it("点两端的按钮加减一步", async () => {
    const wrapper = mount(Stepper, { props: { defaultValue: 3 } });
    await plus(wrapper).trigger("click");
    expect((input(wrapper).element as HTMLInputElement).value).toBe("4");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([4]);

    await minus(wrapper).trigger("click");
    await minus(wrapper).trigger("click");
    expect((input(wrapper).element as HTMLInputElement).value).toBe("2");
  });

  it("到达上下限时对应的按钮禁用", async () => {
    const wrapper = mount(Stepper, { props: { defaultValue: 1, min: 1, max: 2 } });
    expect(minus(wrapper).attributes("disabled")).toBeDefined();
    expect(plus(wrapper).attributes("disabled")).toBeUndefined();

    await plus(wrapper).trigger("click");
    expect(plus(wrapper).attributes("disabled")).toBeDefined();
    expect(minus(wrapper).attributes("disabled")).toBeUndefined();
  });

  it("两端按钮不占 Tab 顺序", () => {
    const wrapper = mount(Stepper);
    expect(minus(wrapper).attributes("tabindex")).toBe("-1");
    expect(plus(wrapper).attributes("tabindex")).toBe("-1");
  });

  it("键盘：方向键一步、翻页键十步、Home / End 到上下限", async () => {
    const wrapper = mount(Stepper, {
      props: { defaultValue: 50, min: 0, max: 100 },
    });
    const field = input(wrapper);
    await field.trigger("keydown", { key: "ArrowUp" });
    expect((field.element as HTMLInputElement).value).toBe("51");
    await field.trigger("keydown", { key: "ArrowDown" });
    await field.trigger("keydown", { key: "ArrowDown" });
    expect((field.element as HTMLInputElement).value).toBe("49");
    await field.trigger("keydown", { key: "PageUp" });
    expect((field.element as HTMLInputElement).value).toBe("59");
    await field.trigger("keydown", { key: "PageDown" });
    expect((field.element as HTMLInputElement).value).toBe("49");
    await field.trigger("keydown", { key: "End" });
    expect((field.element as HTMLInputElement).value).toBe("100");
    await field.trigger("keydown", { key: "Home" });
    expect((field.element as HTMLInputElement).value).toBe("0");
  });

  it("加减不会越过上下限", async () => {
    const wrapper = mount(Stepper, {
      props: { defaultValue: 95, min: 0, max: 100 },
    });
    await input(wrapper).trigger("keydown", { key: "PageUp" });
    expect((input(wrapper).element as HTMLInputElement).value).toBe("100");
  });

  it("直接输入：输入中不打断，失焦时才落定并夹到范围内", async () => {
    const wrapper = mount(Stepper, {
      props: { defaultValue: 3, min: 1, max: 99 },
    });
    const field = input(wrapper);
    await field.setValue("500");
    expect((field.element as HTMLInputElement).value).toBe("500");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();

    await field.trigger("blur");
    expect((field.element as HTMLInputElement).value).toBe("99");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([99]);
  });

  it("回车也会落定；清空后失焦还原成原来的值", async () => {
    const wrapper = mount(Stepper, { props: { defaultValue: 3 } });
    const field = input(wrapper);
    await field.setValue("12");
    await field.trigger("keydown", { key: "Enter" });
    expect((field.element as HTMLInputElement).value).toBe("12");

    await field.setValue("");
    await field.trigger("blur");
    expect((field.element as HTMLInputElement).value).toBe("12");
  });

  it("字母进不了输入框，小数步长不带浮点尾数", async () => {
    const wrapper = mount(Stepper, {
      props: { defaultValue: 0.1, step: 0.1 },
      attrs: { "aria-label": "浓度" },
    });
    const field = input(wrapper);
    await field.setValue("a");
    expect((field.element as HTMLInputElement).value).toBe("0.1");

    await field.trigger("keydown", { key: "ArrowUp" });
    await field.trigger("keydown", { key: "ArrowUp" });
    expect((field.element as HTMLInputElement).value).toBe("0.3");
    expect(field.attributes("inputmode")).toBe("decimal");
  });

  it("按住按钮连续加减，松开就停", async () => {
    vi.useFakeTimers();
    const wrapper = mount(Stepper, { props: { defaultValue: 0 } });
    await plus(wrapper).trigger("pointerdown");
    expect((input(wrapper).element as HTMLInputElement).value).toBe("1");

    vi.advanceTimersByTime(400);
    for (let tick = 0; tick < 3; tick++) vi.advanceTimersByTime(80);
    await wrapper.vm.$nextTick();
    expect((input(wrapper).element as HTMLInputElement).value).toBe("4");

    await plus(wrapper).trigger("pointerup");
    vi.advanceTimersByTime(1000);
    await wrapper.vm.$nextTick();
    expect((input(wrapper).element as HTMLInputElement).value).toBe("4");
  });

  it("按住加到上限后停表，不再发事件", async () => {
    vi.useFakeTimers();
    const wrapper = mount(Stepper, { props: { defaultValue: 8, max: 10 } });
    await plus(wrapper).trigger("pointerdown");

    for (let tick = 0; tick < 20; tick++) vi.advanceTimersByTime(100);
    await wrapper.vm.$nextTick();
    expect((input(wrapper).element as HTMLInputElement).value).toBe("10");

    const calls = wrapper.emitted("valueChange")?.length;
    vi.advanceTimersByTime(1000);
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted("valueChange")?.length).toBe(calls);
    await plus(wrapper).trigger("pointerup");
  });

  it("没有指针按下的 click（detail 0）算一步，鼠标 click 不重复加", async () => {
    const wrapper = mount(Stepper, { props: { defaultValue: 3 } });
    const click = (detail: number) =>
      plus(wrapper).element.dispatchEvent(
        new MouseEvent("click", { bubbles: true, cancelable: true, detail }),
      );

    click(1);
    await wrapper.vm.$nextTick();
    expect((input(wrapper).element as HTMLInputElement).value).toBe("3");

    click(0);
    await wrapper.vm.$nextTick();
    expect((input(wrapper).element as HTMLInputElement).value).toBe("4");
  });

  it("受控：值由外面决定", async () => {
    const wrapper = mount(Stepper, { props: { modelValue: 2 } });
    await plus(wrapper).trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([3]);
    expect((input(wrapper).element as HTMLInputElement).value).toBe("2");

    await wrapper.setProps({ modelValue: 6 });
    expect((input(wrapper).element as HTMLInputElement).value).toBe("6");
  });

  it("运行中改 step / max 后，小数精度跟着重算", async () => {
    const wrapper = mount(Stepper, {
      props: { defaultValue: 3, step: 1, max: 10 },
    });
    const field = input(wrapper);
    await field.trigger("keydown", { key: "ArrowUp" });
    expect((field.element as HTMLInputElement).value).toBe("4");

    await wrapper.setProps({ step: 0.1 });
    await field.trigger("keydown", { key: "ArrowUp" });
    expect((field.element as HTMLInputElement).value).toBe("4.1");
    expect(field.attributes("inputmode")).toBe("decimal");

    // 先夹到 9.55 再按新精度取整，不能越过上限变成 10
    await wrapper.setProps({ max: 9.55 });
    await wrapper.get('input[role="spinbutton"]').setValue("9.5");
    await field.trigger("blur");
    expect((field.element as HTMLInputElement).value).toBe("9.5");
    await field.trigger("keydown", { key: "ArrowUp" });
    expect((field.element as HTMLInputElement).value).toBe("9.55");
  });

  it("把内部 input 暴露给父组件", () => {
    const wrapper = mount(Stepper, { props: { defaultValue: 1 } });
    const exposed = (wrapper.vm as unknown as { input: HTMLInputElement }).input;
    expect(exposed).toBe(input(wrapper).element);
  });

  it("class 给外框，style 给 input", () => {
    const wrapper = mount(Stepper, {
      props: { defaultValue: 1 },
      attrs: { class: "w-40", style: "width: 5rem" },
    });
    expect(wrapper.classes()).toContain("w-40");
    expect(wrapper.attributes("style")).toBeUndefined();
    expect(input(wrapper).attributes("style")).toContain("width: 5rem");
  });

  it("禁用与只读时不能加减", async () => {
    const disabled = mount(Stepper, { props: { defaultValue: 3, disabled: true } });
    expect(input(disabled).attributes("disabled")).toBeDefined();
    expect(minus(disabled).attributes("disabled")).toBeDefined();

    const readonly = mount(Stepper, { props: { defaultValue: 3, readonly: true } });
    expect(plus(readonly).attributes("disabled")).toBeDefined();
    await input(readonly).trigger("keydown", { key: "ArrowUp" });
    expect((input(readonly).element as HTMLInputElement).value).toBe("3");
  });

  it("放进 Field：标签、错误说明与错误态都关联上", () => {
    const wrapper = mount(Field, {
      props: { label: "数量", error: "数量不能超过库存 64 件。" },
      slots: {
        default: () => h(Stepper, { defaultValue: 128 }),
      },
    });
    const field = wrapper.get('input[role="spinbutton"]');
    const label = wrapper.get("label.ef-field__label");
    expect(field.attributes("id")).toBe(label.attributes("for"));
    expect(field.attributes("aria-invalid")).toBe("true");
    expect(field.attributes("aria-describedby")).toBeTruthy();
  });

  it("尺寸写在外框上", () => {
    const wrapper = mount(Stepper, {
      props: { size: "lg" },
      attrs: { "aria-label": "数量", class: "w-40" },
    });
    expect(wrapper.attributes("data-size")).toBe("lg");
    expect(wrapper.classes()).toContain("ef-stepper--lg");
    expect(wrapper.classes()).toContain("w-40");
  });
});
