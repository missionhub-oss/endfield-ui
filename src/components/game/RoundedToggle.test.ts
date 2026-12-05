/*
 * RoundedToggle 行为测试：单选、禁用、键盘、Field 继承与表单语义。
 */
import { mount, type VueWrapper } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";
import Field from "../form/Field.vue";
import RoundedToggle, { type RoundedToggleProps } from "./RoundedToggle.vue";

const options = [
  { value: "map", label: "地图" },
  { value: "list", label: "列表" },
  { value: "detail", label: "详情", disabled: true },
];

/* keydown 从按钮冒泡到组根；直接派发才能检查默认行为是否被拦下 */
function press(wrapper: VueWrapper, index: number, key: string) {
  const button = wrapper.findAll('[role="radio"]')[index]!;
  const event = new KeyboardEvent("keydown", {
    key,
    bubbles: true,
    cancelable: true,
  });
  button.element.dispatchEvent(event);
  return event;
}

describe("RoundedToggle", () => {
  it("渲染一组 radio，点击切换并通知外部", async () => {
    const wrapper = mount(RoundedToggle, {
      props: { options, defaultValue: "map", label: "显示模式" },
    });
    const radios = wrapper.findAll('[role="radio"]');
    expect(radios).toHaveLength(3);
    expect(radios[0]?.attributes("aria-checked")).toBe("true");

    await radios[1]?.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual(["list"]);
    expect(wrapper.emitted("valueChange")?.[0]).toEqual(["list"]);
  });

  it("禁用选项不可选", async () => {
    const wrapper = mount(RoundedToggle, {
      props: { options, defaultValue: "map" },
    });
    const disabled = wrapper.findAll('[role="radio"]')[2];
    expect(disabled?.attributes("disabled")).toBeDefined();
    await disabled?.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("受控值只通知父级，父级更新后才切换", async () => {
    const wrapper = mount(RoundedToggle, {
      props: { options, modelValue: "map" },
    });
    const radios = wrapper.findAll('[role="radio"]');
    await radios[1]?.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual(["list"]);
    expect(radios[0]?.attributes("aria-checked")).toBe("true");

    await wrapper.setProps({ modelValue: "list" });
    expect(radios[1]?.attributes("aria-checked")).toBe("true");
  });

  it("方向键跳过禁用项，Home / End 到可用两端，Tab 只进当前项", async () => {
    const keyboardOptions = [
      { value: "map", label: "地图" },
      { value: "list", label: "列表", disabled: true },
      { value: "detail", label: "详情" },
    ];
    const wrapper = mount(RoundedToggle, {
      props: { options: keyboardOptions, defaultValue: "map" },
    });
    const radios = wrapper.findAll('[role="radio"]');
    const tabbable = radios.filter((radio) => radio.attributes("tabindex") === "0");
    expect(tabbable).toHaveLength(1);
    expect(tabbable[0]?.attributes("aria-checked")).toBe("true");

    press(wrapper, 0, "ArrowRight");
    await nextTick();
    expect(radios[2]?.attributes("aria-checked")).toBe("true");
    expect(radios[2]?.attributes("tabindex")).toBe("0");

    press(wrapper, 2, "Home");
    await nextTick();
    expect(radios[0]?.attributes("aria-checked")).toBe("true");

    press(wrapper, 0, "End");
    await nextTick();
    expect(radios[2]?.attributes("aria-checked")).toBe("true");
  });

  it("Enter 不激活 radio，并阻止默认行为", async () => {
    const wrapper = mount(RoundedToggle, {
      props: { options, defaultValue: "map" },
    });
    const event = press(wrapper, 0, "Enter");
    expect(event.defaultPrevented).toBe(true);
    await nextTick();
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("使用方的 onKeydown 先执行，可用 defaultPrevented 拦下组内键盘处理", async () => {
    const onKeydown = vi.fn((event: KeyboardEvent) => {
      if (event.key === "ArrowRight") event.preventDefault();
    });
    const wrapper = mount(RoundedToggle, {
      props: { options, defaultValue: "map" },
      attrs: { onKeydown },
    });
    press(wrapper, 0, "ArrowRight");
    await nextTick();
    expect(onKeydown).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("Field 的 disabled / required 会继承，显式 false 仍可覆盖", async () => {
    const wrapper = mount(Field, {
      props: { label: "显示方式", disabled: true, required: true },
      slots: {
        default: () =>
          h(RoundedToggle, { options, defaultValue: "map", name: "view" }),
      },
    });
    const group = wrapper.get('[role="radiogroup"]');
    expect(group.attributes("aria-disabled")).toBe("true");
    expect(group.attributes("aria-required")).toBe("true");
    for (const radio of wrapper.findAll('[role="radio"]')) {
      expect(radio.attributes("disabled")).toBeDefined();
    }
    for (const input of wrapper.findAll('input[type="radio"]')) {
      expect(input.attributes("disabled")).toBeDefined();
    }
    await wrapper.findAll('[role="radio"]')[1]?.trigger("click");
    expect(
      wrapper.findComponent(RoundedToggle).emitted("update:modelValue"),
    ).toBeUndefined();

    await wrapper.setProps({ disabled: false, required: false });
    expect(wrapper.get('[role="radiogroup"]').attributes("aria-disabled")).toBeUndefined();
    expect(wrapper.get('[role="radiogroup"]').attributes("aria-required")).toBeUndefined();
    expect(wrapper.findAll('[role="radio"]')[0]?.attributes("disabled")).toBeUndefined();

    const overridden = mount(Field, {
      props: { label: "显示方式", disabled: true, required: true },
      slots: {
        default: () =>
          h(RoundedToggle, {
            options,
            defaultValue: "map",
            disabled: false,
            required: false,
          }),
      },
    });
    expect(
      overridden.get('[role="radiogroup"]').attributes("aria-disabled"),
    ).toBeUndefined();
    expect(
      overridden.get('[role="radiogroup"]').attributes("aria-required"),
    ).toBeUndefined();
    expect(
      overridden.findAll('[role="radio"]')[0]?.attributes("disabled"),
    ).toBeUndefined();
  });

  it("Field 的 label / help / error 关联到组根", () => {
    const wrapper = mount(Field, {
      props: {
        label: "显示方式",
        help: "只影响这台终端。",
        error: "请选择一种显示方式。",
      },
      slots: {
        default: () => h(RoundedToggle, { options, defaultValue: "map" }),
      },
    });
    const group = wrapper.get('[role="radiogroup"]');
    expect(group.attributes("aria-labelledby")).toBe(
      wrapper.get(".ef-field__label").attributes("id"),
    );
    const describedBy = group.attributes("aria-describedby") ?? "";
    expect(describedBy).toContain(wrapper.get(".ef-field__help").attributes("id"));
    expect(describedBy).toContain(wrapper.get(".ef-field__error").attributes("id"));
    expect(group.attributes("aria-invalid")).toBe("true");
  });

  it("Field required + name：空值无法通过校验，选中后值进入 FormData", async () => {
    const wrapper = mount({
      render: () =>
        h("form", [
          h(
            Field,
            { label: "显示方式", required: true },
            {
              default: () =>
                h(RoundedToggle, { options, name: "view" }),
            },
          ),
        ]),
    });
    const form = wrapper.get("form").element as HTMLFormElement;
    expect(form.checkValidity()).toBe(false);
    expect(new FormData(form).getAll("view")).toEqual([]);
    for (const input of wrapper.findAll('input[type="radio"]')) {
      expect(input.attributes("required")).toBeDefined();
    }

    await wrapper.findAll('[role="radio"]')[1]?.trigger("click");
    expect(form.checkValidity()).toBe(true);
    expect(new FormData(form).getAll("view")).toEqual(["list"]);
  });

  it("整组禁用时不提交选中的值", () => {
    const wrapper = mount({
      render: () =>
        h("form", [
          h(RoundedToggle, {
            options,
            name: "view",
            defaultValue: "map",
            required: true,
            disabled: true,
          }),
        ]),
    });
    const form = wrapper.get("form").element as HTMLFormElement;
    expect(form.checkValidity()).toBe(true);
    expect(new FormData(form).getAll("view")).toEqual([]);
  });

  it("form 属性可关联到表单外的 form", () => {
    const form = document.createElement("form");
    form.id = "toggle-form";
    document.body.appendChild(form);
    const wrapper = mount(RoundedToggle, {
      attachTo: document.body,
      props: {
        options,
        name: "view",
        form: "toggle-form",
        defaultValue: "map",
        required: true,
      },
    });
    try {
      expect(form.checkValidity()).toBe(true);
      expect(new FormData(form).getAll("view")).toEqual(["map"]);
    } finally {
      wrapper.unmount();
      form.remove();
    }
  });

  it("未知值与空选项不画高亮，也不写入 Infinity / NaN", () => {
    const unknown = mount(RoundedToggle, {
      props: { options, modelValue: "unknown" },
    });
    expect(
      unknown.get(".ef-rounded-toggle__highlight").attributes("hidden"),
    ).toBeDefined();
    expect(
      unknown
        .findAll('[role="radio"]')
        .every((radio) => radio.attributes("aria-checked") === "false"),
    ).toBe(true);
    expect(
      unknown
        .findAll('[role="radio"]')
        .filter((radio) => radio.attributes("tabindex") === "0"),
    ).toHaveLength(1);

    const empty = mount(RoundedToggle, { props: { options: [] } });
    expect(empty.findAll('[role="radio"]')).toHaveLength(0);
    expect(
      empty.get(".ef-rounded-toggle__highlight").attributes("style") ?? "",
    ).not.toMatch(/Infinity|NaN/);
  });

  it("输出 data-checked / data-unchecked / data-disabled / data-required 状态钩子", () => {
    const wrapper = mount(RoundedToggle, {
      props: { options, defaultValue: "list", required: true },
    });
    const radios = wrapper.findAll('[role="radio"]');
    expect(radios[1]?.attributes("data-checked")).toBe("");
    expect(radios[1]?.attributes("data-unchecked")).toBeUndefined();
    expect(radios[0]?.attributes("data-unchecked")).toBe("");
    expect(radios[0]?.attributes("data-checked")).toBeUndefined();
    expect(radios[2]?.attributes("data-disabled")).toBe("");
    expect(radios[0]?.attributes("data-disabled")).toBeUndefined();
    expect(radios[0]?.attributes("data-required")).toBe("");
    const group = wrapper.get('[role="radiogroup"]');
    expect(group.attributes("data-required")).toBe("");
    expect(group.attributes("data-disabled")).toBeUndefined();
  });

  it("隐藏 radio 获得焦点时转回对应的可见按钮", () => {
    const wrapper = mount(RoundedToggle, {
      attachTo: document.body,
      props: { options, name: "view" },
    });
    try {
      const input = wrapper.findAll('input[type="radio"]')[1]
        ?.element as HTMLInputElement;
      input.focus();
      expect(document.activeElement).toBe(
        wrapper.findAll('[role="radio"]')[1]?.element,
      );
    } finally {
      wrapper.unmount();
    }
  });

  it("公开 Props 类型包含原生 div 属性", () => {
    // RoundedToggleProps 漏掉原生属性时，这一句无法通过类型检查。
    const props = {
      options,
      id: "view-toggle",
      role: "radiogroup",
      "aria-label": "显示方式",
      "data-testid": "view-toggle",
      style: { marginTop: "1rem" },
      onClick: () => {},
    } satisfies RoundedToggleProps;
    expect(props.id).toBe("view-toggle");
  });

  it("class / style / id 等原生属性落在组根上", () => {
    const wrapper = mount(RoundedToggle, {
      props: { options },
      attrs: {
        class: "demo-toggle",
        id: "view-toggle",
        "data-testid": "view-toggle",
        "aria-label": "显示方式",
        style: "margin-top: 1rem;",
      },
    });
    expect(wrapper.classes()).toContain("ef-rounded-toggle");
    expect(wrapper.classes()).toContain("demo-toggle");
    expect(wrapper.attributes("id")).toBe("view-toggle");
    expect(wrapper.attributes("data-testid")).toBe("view-toggle");
    expect(wrapper.attributes("aria-label")).toBe("显示方式");
    expect(wrapper.attributes("style")).toContain("margin-top");
  });
});
