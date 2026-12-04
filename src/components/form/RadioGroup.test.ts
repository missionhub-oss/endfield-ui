/*
 * RadioGroup 的行为测试：原生单选组语义、受控/非受控、方向、禁用、
 * Field 的 id / 描述传导与公开 Props 类型面。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { h, nextTick } from "vue";
import Field from "./Field.vue";
import Radio from "./Radio.vue";
import RadioGroup, { type RadioGroupProps } from "./RadioGroup.vue";

function example(props: Partial<RadioGroupProps> = {}) {
  return mount(RadioGroup, {
    props: { defaultValue: "standard", ...props },
    attrs: { "aria-label": "测绘精度" },
    slots: {
      default: () => [
        h(Radio, { value: "draft" }, () => "草图"),
        h(Radio, { value: "standard" }, () => "标准"),
        h(Radio, { value: "fine" }, () => "精细"),
      ],
    },
  });
}

describe("RadioGroup", () => {
  it("输出单选组语义，组内的单选共用一个 name", () => {
    const wrapper = example();
    expect(wrapper.attributes("role")).toBe("radiogroup");
    expect(wrapper.attributes("aria-label")).toBe("测绘精度");
    const radios = wrapper.findAll('input[type="radio"]');
    expect(radios).toHaveLength(3);
    const names = radios.map((radio) => radio.attributes("name"));
    expect(new Set(names).size).toBe(1);
    expect(names[0]).toBeTruthy();
  });

  it("defaultValue 决定初始选中", () => {
    const wrapper = example();
    const radios = wrapper.findAll('input[type="radio"]');
    expect((radios[0]?.element as HTMLInputElement).checked).toBe(false);
    expect((radios[1]?.element as HTMLInputElement).checked).toBe(true);
  });

  it("点击换项并通知；再点当前项不重复通知", async () => {
    const wrapper = example();
    const radios = wrapper.findAll('input[type="radio"]');
    await radios[2]?.setValue(true);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["fine"]);
    expect(wrapper.emitted("valueChange")?.at(-1)).toEqual(["fine"]);

    await radios[2]?.setValue(true);
    expect(wrapper.emitted("valueChange")).toHaveLength(1);
  });

  it("受控：值由外面决定", async () => {
    const wrapper = example({ modelValue: "draft", defaultValue: undefined });
    const radios = wrapper.findAll('input[type="radio"]');
    await radios[1]?.setValue(true);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["standard"]);
    // 外部没更新，仍然停在 draft
    expect((radios[0]?.element as HTMLInputElement).checked).toBe(true);
  });

  it("横排用 orientation，整组禁用时每个单选都禁用", () => {
    const horizontal = example({ orientation: "horizontal", disabled: true });
    expect(horizontal.classes()).toContain("ef-radio-group--horizontal");
    expect(horizontal.attributes("aria-disabled")).toBe("true");
    for (const radio of horizontal.findAll('input[type="radio"]')) {
      expect(radio.attributes("disabled")).toBeDefined();
    }
  });

  it("放进 Field：标签、帮助、必填与错误都交给组", () => {
    const wrapper = mount(Field, {
      props: {
        label: "测绘精度",
        help: "只影响这台终端。",
        error: "请选一种精度。",
        group: true,
        required: true,
      },
      slots: {
        default: () =>
          h(RadioGroup, { defaultValue: "draft" }, () => [
            h(Radio, { value: "draft" }, () => "草图"),
            h(Radio, { value: "standard" }, () => "标准"),
          ]),
      },
    });
    const group = wrapper.get('[role="radiogroup"]');
    expect(group.attributes("aria-invalid")).toBe("true");
    expect(group.attributes("aria-required")).toBe("true");
    expect(group.attributes("aria-describedby")).toBeTruthy();
    for (const radio of wrapper.findAll('input[type="radio"]')) {
      expect(radio.attributes("required")).toBeDefined();
      expect(radio.attributes("aria-invalid")).toBe("true");
      // 描述只挂在组和 fieldset 上，不在每个选项重复播报
      expect(radio.attributes("aria-describedby")).toBeUndefined();
    }
  });

  it("普通 Field：只给组名和描述，选项不共用同一个 id", () => {
    const wrapper = mount(Field, {
      props: {
        label: "测绘精度",
        help: "只影响这台终端。",
        error: "请选一种精度。",
      },
      slots: {
        default: () =>
          h(RadioGroup, { defaultValue: "draft" }, () => [
            h(Radio, { value: "draft" }, () => "草图"),
            h(Radio, { value: "standard" }, () => "标准"),
          ]),
      },
    });
    const group = wrapper.get('[role="radiogroup"]');
    const label = wrapper.get(".ef-field__label");
    expect(group.attributes("aria-labelledby")).toBe(label.attributes("id"));
    expect(group.attributes("aria-describedby")).toBeTruthy();
    expect(group.attributes("aria-invalid")).toBe("true");
    for (const radio of wrapper.findAll('input[type="radio"]')) {
      expect(radio.attributes("id")).toBeUndefined();
      expect(radio.attributes("aria-describedby")).toBeUndefined();
    }
  });

  it("显式 name 覆盖自动名，单个禁用只影响该项", () => {
    const wrapper = mount(RadioGroup, {
      props: { name: "precision", defaultValue: "draft" },
      attrs: { "aria-label": "测绘精度" },
      slots: {
        default: () => [
          h(Radio, { value: "draft" }, () => "草图"),
          h(Radio, { value: "standard", disabled: true }, () => "标准"),
          h(Radio, { value: "fine" }, () => "精细"),
        ],
      },
    });
    const radios = wrapper.findAll('input[type="radio"]');
    for (const radio of radios) {
      expect(radio.attributes("name")).toBe("precision");
    }
    expect(radios[1]?.attributes("disabled")).toBeDefined();
    expect(radios[0]?.attributes("disabled")).toBeUndefined();
    expect(radios[2]?.attributes("disabled")).toBeUndefined();
  });

  it("受控回滚只同步本组同名的 radio", async () => {
    const wrapper = mount(RadioGroup, {
      props: { modelValue: "a" },
      attrs: { "aria-label": "外组" },
      slots: {
        default: () => [
          h(Radio, { value: "a" }, () => "甲"),
          h(Radio, { value: "b" }, () => "乙"),
          h("input", { type: "radio", name: "other", checked: true }),
        ],
      },
    });
    const radios = wrapper.findAll('input[type="radio"]');
    await radios[1]?.setValue(true);
    await nextTick();
    expect(wrapper.emitted("valueChange")?.at(-1)).toEqual(["b"]);
    expect((radios[0]?.element as HTMLInputElement).checked).toBe(true);
    expect((radios[1]?.element as HTMLInputElement).checked).toBe(false);
    expect((radios[2]?.element as HTMLInputElement).checked).toBe(true);
  });

  it("公开 Props 类型包含原生 div 属性", () => {
    // RadioGroupProps 漏掉原生属性时，这一句无法通过类型检查。
    const props = {
      id: "precision-group",
      role: "radiogroup",
      "aria-label": "测绘精度",
      "data-testid": "precision",
      style: { marginTop: "1rem" },
      onClick: () => {},
    } satisfies RadioGroupProps;
    expect(props.id).toBe("precision-group");
  });
});
