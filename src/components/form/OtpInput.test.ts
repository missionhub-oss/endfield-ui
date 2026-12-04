/*
 * OtpInput 的行为测试：逐格输入、粘贴、退格、方向键、完成事件、掩码、
 * 字符过滤、分组、Field 关联与表单提交。
 */
import { mount, enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { h, nextTick } from "vue";
import OtpInput from "./OtpInput.vue";
import Field from "./Field.vue";

enableAutoUnmount(afterEach);

const slotsOf = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll<HTMLInputElement>("input.ef-otp__input");

function mountOtp(props: Record<string, unknown> = {}) {
  return mount(OtpInput, {
    props: { ariaLabel: "口令", ...props },
    attachTo: document.body,
  });
}

describe("OtpInput", () => {
  it("默认六格；格子可访问名称正确，整组只占一个 Tab 停靠点", () => {
    const wrapper = mountOtp({ ariaLabel: "交接口令" });
    const slots = slotsOf(wrapper);
    expect(slots).toHaveLength(6);
    expect(wrapper.get('[role="group"]').attributes("aria-labelledby")).toBeTruthy();
    expect(slots[1]?.attributes("aria-label")).toBe("第 2 位，共 6 位");
    expect(slots[0]?.attributes("tabindex")).toBe("0");
    expect(slots[1]?.attributes("tabindex")).toBe("-1");
  });

  it("打一位跳一格，值随之变化", async () => {
    const wrapper = mountOtp({ length: 4 });
    const slots = slotsOf(wrapper);
    await slots[0]!.setValue("2");
    await flushPromises();
    await nextTick();
    expect(document.activeElement).toBe(slots[1]!.element);

    await slots[1]!.setValue("0");
    await flushPromises();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["20"]);
  });

  it("粘贴一整串分到各格，空白去掉", async () => {
    const wrapper = mountOtp();
    const slots = slotsOf(wrapper);
    const event = new Event("paste", { bubbles: true, cancelable: true });
    Object.assign(event, {
      clipboardData: { getData: () => "204 157" },
    });
    slots[0]!.element.dispatchEvent(event);
    await flushPromises();
    await nextTick();

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["204157"]);
    expect(slots.map((slot) => slot.element.value)).toEqual([
      "2",
      "0",
      "4",
      "1",
      "5",
      "7",
    ]);
  });

  it("Backspace 删当前位并退一格；方向键在格间走", async () => {
    const wrapper = mountOtp({ length: 4, defaultValue: "1234" });
    const slots = slotsOf(wrapper);

    slots[2]!.element.focus();
    await slots[2]!.trigger("keydown", { key: "Backspace" });
    await flushPromises();
    await nextTick();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["124"]);
    expect(document.activeElement).toBe(slots[1]!.element);

    await slots[1]!.trigger("keydown", { key: "ArrowRight" });
    expect(document.activeElement).toBe(slots[2]!.element);
    await slots[2]!.trigger("keydown", { key: "ArrowLeft" });
    expect(document.activeElement).toBe(slots[1]!.element);
  });

  it("填满时只通知一次 complete", async () => {
    const wrapper = mountOtp({ length: 4, defaultValue: "123" });
    await slotsOf(wrapper)[3]!.setValue("4");
    await flushPromises();
    await nextTick();

    expect(wrapper.emitted("complete")).toHaveLength(1);
    expect(wrapper.emitted("complete")?.[0]).toEqual(["1234"]);
  });

  it("已填满时再粘贴完整码，会再通知一次 complete", async () => {
    const wrapper = mountOtp({ defaultValue: "204157" });
    const event = new Event("paste", { bubbles: true, cancelable: true });
    Object.assign(event, {
      clipboardData: { getData: () => "204157" },
    });
    slotsOf(wrapper)[0]!.element.dispatchEvent(event);
    await flushPromises();
    await nextTick();

    expect(wrapper.emitted("complete")).toHaveLength(1);
    expect(wrapper.emitted("complete")?.[0]).toEqual(["204157"]);
  });

  it("numeric 不收字母；alphanumeric 收，uppercase 把值变成大写", async () => {
    const numeric = mountOtp({ length: 4, ariaLabel: "数字" });
    await slotsOf(numeric)[0]!.setValue("a1");
    await flushPromises();
    expect(numeric.emitted("update:modelValue")?.at(-1)).toEqual(["1"]);

    const alpha = mountOtp({
      length: 4,
      type: "alphanumeric",
      uppercase: true,
      ariaLabel: "编号",
    });
    await slotsOf(alpha)[0]!.setValue("n7k");
    await flushPromises();
    expect(alpha.emitted("update:modelValue")?.at(-1)).toEqual(["N7K"]);
  });

  it("mask 用密码框；第一格唤出一次性验证码", () => {
    const wrapper = mountOtp({ length: 3, mask: true });
    const slots = slotsOf(wrapper);
    expect(slots[0]?.attributes("type")).toBe("password");
    expect(slots[0]?.attributes("autocomplete")).toBe("one-time-code");
    expect(slots[1]?.attributes("autocomplete")).toBe("off");
    expect(slots[0]?.attributes("inputmode")).toBe("numeric");
  });

  it("groupSize 每几格加一道短横，读屏不读", () => {
    const wrapper = mountOtp({ length: 6, groupSize: 3 });
    const separators = wrapper.findAll(".ef-otp__separator");
    expect(separators).toHaveLength(1);
    expect(separators[0]?.attributes("aria-hidden")).toBe("true");
    expect(separators[0]?.attributes("data-separator")).toBe("");
  });

  it("错误、禁用、只读三种状态", async () => {
    const invalid = mountOtp({ length: 3, invalid: true, ariaLabel: "错误" });
    expect(invalid.get('[role="group"]').attributes("data-invalid")).toBe("");
    for (const slot of slotsOf(invalid)) {
      expect(slot.attributes("aria-invalid")).toBe("true");
    }

    const disabled = mountOtp({ length: 3, disabled: true, ariaLabel: "禁用" });
    for (const slot of slotsOf(disabled)) {
      expect(slot.attributes("disabled")).toBeDefined();
    }

    const readOnly = mountOtp({
      length: 3,
      readOnly: true,
      defaultValue: "12",
      ariaLabel: "只读",
    });
    for (const slot of slotsOf(readOnly)) {
      expect(slot.attributes("readonly")).toBeDefined();
    }
    await slotsOf(readOnly)[2]!.trigger("keydown", { key: "Backspace" });
    expect(readOnly.emitted("update:modelValue")).toBeUndefined();
  });

  it("放进 Field：标签、帮助、错误、禁用与必填都接上", () => {
    const wrapper = mount(Field, {
      props: {
        label: "交接口令",
        help: "六位数字。",
        error: "口令不对。",
        required: true,
      },
      slots: { default: () => h(OtpInput, { length: 4 }) },
      attachTo: document.body,
    });
    const slots = slotsOf(wrapper);

    expect(slots[0]?.attributes("required")).toBeDefined();
    expect(slots[0]?.attributes("aria-invalid")).toBe("true");
    expect(slots[0]?.attributes("aria-describedby")).toBeTruthy();
    expect(wrapper.get('[role="group"]').attributes("aria-labelledby")).toBeTruthy();
    expect(slots[1]?.attributes("aria-label")).toBe("第 2 位，共 4 位");
  });

  it("带 name 时拼起来的值随表单提交", async () => {
    const wrapper = mount({
      render: () =>
        h("form", [
          h(OtpInput, {
            length: 4,
            name: "code",
            defaultValue: "2041",
            ariaLabel: "口令",
          }),
        ]),
    });
    await flushPromises();

    const data = new FormData(wrapper.get("form").element as HTMLFormElement);
    expect(data.get("code")).toBe("2041");
  });
});
