/*
 * Stepper 的行为测试：加减、上下限、键盘、直接输入、按住连发、受控、动态精度、属性分发、Field。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineCustomElement, h, nextTick, ref } from "vue";
import Field from "./Field.vue";
import Stepper from "./Stepper.vue";
import stepperSource from "./Stepper.vue?raw";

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

  it("默认布局与尺寸降到 :where()，使用方一个类就能盖住", () => {
    // scoped 样式在 jsdom 里不注入，直接检查源文件里的选择器。
    expect(stepperSource).toContain(":where(.ef-stepper)");
    expect(stepperSource).toContain(":where(.ef-stepper--sm)");
    expect(stepperSource).toContain(":where(.ef-stepper--md)");
    expect(stepperSource).toContain(":where(.ef-stepper--lg)");
    // 焦点环不能跟着降级，否则使用方的布局类会把可访问性标记盖掉
    expect(stepperSource).toMatch(/\.ef-stepper\s*\{\s*@include focus-ring-within;/);
  });

  it("运行中改 min 后，加减的边界立刻跟着变", async () => {
    const wrapper = mount(Stepper, {
      props: { defaultValue: 3, min: 1, max: 9 },
    });
    await wrapper.setProps({ min: 5 });
    expect((input(wrapper).element as HTMLInputElement).value).toBe("3");
    expect(minus(wrapper).attributes("disabled")).toBeDefined();
    await plus(wrapper).trigger("click");
    expect((input(wrapper).element as HTMLInputElement).value).toBe("5");
  });

  it("运行中切换 aria-describedby 不会停在 setup 的旧值", async () => {
    const describedBy = ref("hint-a");
    const wrapper = mount({
      components: { Stepper },
      setup: () => ({ describedBy }),
      template: `<Stepper :default-value="3" :aria-describedby="describedBy" />`,
    });
    const field = wrapper.get('input[role="spinbutton"]');
    expect(field.attributes("aria-describedby")).toBe("hint-a");

    describedBy.value = "hint-b";
    await nextTick();
    expect(field.attributes("aria-describedby")).toBe("hint-b");
  });

  it("运行中切换 disabled / readOnly 都跟着走", async () => {
    const wrapper = mount(Stepper, {
      props: { defaultValue: 3 },
    });
    const field = input(wrapper);

    await wrapper.setProps({ disabled: true });
    expect(field.attributes("disabled")).toBeDefined();
    expect(plus(wrapper).attributes("disabled")).toBeDefined();

    await wrapper.setProps({ disabled: false, readOnly: true });
    expect(field.attributes("disabled")).toBeUndefined();
    expect(field.attributes("readonly")).toBeDefined();
    expect(plus(wrapper).attributes("disabled")).toBeDefined();

    // 原生小写写法等价
    await wrapper.setProps({ readOnly: false, readonly: true });
    expect(field.attributes("readonly")).toBeDefined();
  });

  it("Field 里的错误说明真的指到那段文字", () => {
    const wrapper = mount(Field, {
      props: { label: "数量", help: "库存 64 件。", error: "数量不能超过库存 64 件。" },
      slots: {
        default: () => h(Stepper, { defaultValue: 128 }),
      },
    });
    const field = wrapper.get('input[role="spinbutton"]');
    const ids = (field.attributes("aria-describedby") ?? "").split(" ");
    const texts = ids.map((id) => wrapper.get(`#${id}`).text());
    expect(texts.some((text) => text.includes("数量不能超过库存 64 件。"))).toBe(true);
    expect(texts.some((text) => text.includes("库存 64 件。"))).toBe(true);
  });

  it("高对比模式补齐三格线：按钮一圈、数字格上下各一条", () => {
    // jsdom 不跑媒体查询，直接核对源文件里的画法
    const media = stepperSource.slice(
      stepperSource.indexOf("@media (forced-colors: active)"),
    );
    expect(media).toMatch(
      /\.ef-stepper__button\s*\{\s*border:\s*1px solid ButtonText/,
    );
    expect(media).toMatch(
      /\.ef-stepper__field\s*\{\s*border-block:\s*1px solid ButtonText/,
    );
    expect(media).toMatch(
      /\.ef-stepper__button:disabled\s*\{\s*border-color:\s*GrayText/,
    );
    expect(media).toMatch(
      /\.ef-stepper__field:disabled\s*\{\s*border-color:\s*GrayText;\s*color:\s*GrayText/,
    );
  });

  it("inputId 命名内部输入框；普通 Vue 写法的 id 也保留", () => {
    const named = mount(Stepper, { props: { inputId: "qty-control" } });
    expect(input(named).attributes("id")).toBe("qty-control");

    // Vue 项目里照旧可以写 id，等价于 inputId
    const native = mount(Stepper, { attrs: { id: "qty-native" } });
    expect(input(native).attributes("id")).toBe("qty-native");
    expect(input(native).attributes("id")).not.toBe(
      native.attributes("id"),
    );
  });

  it("把外部 controlled 值当成唯一事实：拒绝更新时不漂移", async () => {
    const value = ref(2);
    const wrapper = mount({
      components: { Stepper },
      setup: () => ({ value }),
      template: `<Stepper :model-value="value" />`,
    });
    await wrapper.get('button[aria-label="增加"]').trigger("click");
    // 父级没接收 update:modelValue，显示值仍停在 2
    expect(value.value).toBe(2);
    await nextTick();
    expect(
      (wrapper.get('input[role="spinbutton"]').element as HTMLInputElement).value,
    ).toBe("2");
  });
});

/* 原生入口：宿主 id 不复制给内部 input，input-id 单独命名；挂载后 disabled 跟着变 */
const StepperElement = defineCustomElement(Stepper, { shadowRoot: false });
if (!customElements.get("ef-stepper-test")) {
  customElements.define("ef-stepper-test", StepperElement);
}

describe("Stepper 原生入口", () => {
  it("host id 留在宿主上，内部 input 用 input-id；disabled 运行中生效", async () => {
    const host = document.createElement("ef-stepper-test") as HTMLElement & {
      disabled?: boolean;
    };
    host.id = "qty-host";
    host.setAttribute("input-id", "qty-control");
    host.setAttribute("default-value", "7");
    host.setAttribute("aria-label", "数量");
    document.body.append(host);
    await nextTick();
    await flushPromises();

    const field = host.querySelector<HTMLInputElement>(
      'input[role="spinbutton"]',
    );
    expect(field).not.toBeNull();
    expect(host.id).toBe("qty-host");
    expect(field?.id).toBe("qty-control");
    expect(field?.value).toBe("7");
    expect(field?.disabled).toBe(false);

    host.setAttribute("disabled", "");
    await nextTick();
    await flushPromises();
    expect(field?.disabled).toBe(true);

    host.remove();
  });
});
