/*
 * Select 的行为测试：渲染、单选、分组、多选、禁用、错误态、表单提交。
 * 视觉由演示页负责；这里保证 reka-ui 的焦点与选择语义没有被包装层弄坏。
 */
import { mount, enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { h, nextTick } from "vue";
import Select from "./Select.vue";
import SelectItem from "./SelectItem.vue";
import SelectGroup from "./SelectGroup.vue";
import SelectSeparator from "./SelectSeparator.vue";
import Field from "./Field.vue";

enableAutoUnmount(afterEach);

const regions = [
  { value: "valley", label: "四号谷地" },
  { value: "ridge", label: "北岭" },
  { value: "delta", label: "三角洲", disabled: true },
];

const options = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));

async function open(wrapper: ReturnType<typeof mount>) {
  await wrapper.get('[role="combobox"]').trigger("keydown", { key: "Enter" });
  await flushPromises();
  await nextTick();
  return document.querySelector<HTMLElement>('[role="listbox"]');
}

async function clickOption(label: string) {
  const option = options().find((item) => item.textContent?.includes(label));
  expect(option, `option ${label}`).toBeTruthy();
  option!.dispatchEvent(
    new MouseEvent("click", { bubbles: true, cancelable: true, detail: 0 }),
  );
  await flushPromises();
  await nextTick();
}

describe("Select", () => {
  it("触发器是有名称的 combobox，没选时显示占位文字", () => {
    const wrapper = mount(Select, {
      props: { items: regions, placeholder: "请选择" },
      attrs: { "aria-label": "地区" },
    });

    const trigger = wrapper.get('[role="combobox"]');
    expect(trigger.attributes("aria-label")).toBe("地区");
    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(trigger.text()).toContain("请选择");
  });

  it("打开后选一项：值变化、触发器显示文字、面板关闭", async () => {
    const wrapper = mount(Select, {
      props: { items: regions, placeholder: "请选择" },
      attrs: { "aria-label": "地区" },
    });

    const trigger = wrapper.get('[role="combobox"]');
    const listbox = await open(wrapper);
    expect(listbox).toBeTruthy();
    expect(options()).toHaveLength(3);

    await clickOption("北岭");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["ridge"]);
    expect(trigger.text()).toContain("北岭");
    expect(document.querySelector('[role="listbox"]')).toBeNull();
  });

  it("禁用项选不了", async () => {
    const wrapper = mount(Select, {
      props: { items: regions, defaultValue: "valley" },
      attrs: { "aria-label": "地区" },
    });
    await open(wrapper);

    const delta = options().find((item) => item.textContent?.includes("三角洲"));
    expect(delta?.getAttribute("aria-disabled")).toBe("true");
    delta!.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, detail: 0 }),
    );
    await flushPromises();
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("分组：读屏能读到组名，选项仍然可选中", async () => {
    const wrapper = mount(Select, {
      props: { items: regions },
      attrs: { "aria-label": "地区" },
      slots: {
        default: () => [
          h(
            SelectGroup,
            { label: "已勘探" },
            {
              default: () => [
                h(SelectItem, { value: "valley" }, () => "四号谷地"),
                h(SelectItem, { value: "ridge" }, () => "北岭"),
              ],
            },
          ),
          h(SelectSeparator),
          h(
            SelectGroup,
            { label: "未开放" },
            {
              default: () => [
                h(SelectItem, { value: "delta", disabled: true }, () => "三角洲"),
              ],
            },
          ),
        ],
      },
    });

    await open(wrapper);
    const groups = document.querySelectorAll('[role="group"]');
    expect(groups).toHaveLength(2);
    const groupLabel = groups[0]?.getAttribute("aria-labelledby");
    expect(document.getElementById(groupLabel ?? "")?.textContent).toContain(
      "已勘探",
    );
    expect(options()).toHaveLength(3);

    await clickOption("四号谷地");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["valley"]);
  });

  it("多选：值是数组，选了不关面板，触发器带计数", async () => {
    const wrapper = mount(Select, {
      props: { items: regions, multiple: true, defaultValue: [] },
      attrs: { "aria-label": "地区" },
    });
    const trigger = wrapper.get('[role="combobox"]');
    await open(wrapper);

    await clickOption("北岭");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["ridge"]]);
    expect(document.querySelector('[role="listbox"]')).not.toBeNull();

    await clickOption("四号谷地");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([
      ["ridge", "valley"],
    ]);
    // 触发器按 items 的顺序连起来：谷地在前
    expect(trigger.text()).toContain("四号谷地、北岭");
    expect(trigger.text()).toContain("2 项");
  });

  it("多选：再点一次是取消", async () => {
    const wrapper = mount(Select, {
      props: {
        items: regions,
        multiple: true,
        defaultValue: ["valley", "ridge"],
      },
      attrs: { "aria-label": "地区" },
    });
    await open(wrapper);
    await clickOption("北岭");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["valley"]]);
  });

  it("禁用：打不开，触发器带 disabled", async () => {
    const wrapper = mount(Select, {
      props: { items: regions, disabled: true },
      attrs: { "aria-label": "地区" },
    });
    const trigger = wrapper.get('[role="combobox"]');
    expect(trigger.attributes("disabled")).toBeDefined();
    await open(wrapper);
    expect(document.querySelector('[role="listbox"]')).toBeNull();
  });

  it("放进 Field：错误态、帮助文字与必填都接上", () => {
    const wrapper = mount(Field, {
      props: { label: "地区", help: "决定默认补给线", error: "请选一个地区", required: true },
      slots: { default: () => h(Select, { items: regions, placeholder: "请选择" }) },
    });

    const trigger = wrapper.get('[role="combobox"]');
    expect(trigger.attributes("aria-invalid")).toBe("true");
    expect(trigger.attributes("aria-required")).toBe("true");
    const describedBy = trigger.attributes("aria-describedby") ?? "";
    const description = describedBy
      .split(" ")
      .map(
        (id) =>
          wrapper.element
            .querySelector(`[id="${id}"]`)
            ?.textContent?.trim() ?? "",
      )
      .join(" ");
    expect(description).toContain("请选一个地区");
    expect(description).toContain("决定默认补给线");
    expect(wrapper.get(".ef-select__box").attributes("data-invalid")).toBe("");
  });

  it("受控：父级换值，触发器跟着换", async () => {
    const wrapper = mount(Select, {
      props: { items: regions, modelValue: "valley" },
      attrs: { "aria-label": "地区" },
    });
    const trigger = wrapper.get('[role="combobox"]');
    expect(trigger.text()).toContain("四号谷地");

    await wrapper.setProps({ modelValue: "ridge" });
    expect(trigger.text()).toContain("北岭");
  });

  it("带 name 时选中的值随表单提交", async () => {
    const wrapper = mount({
      render: () =>
        h("form", { id: "region-form" }, [
          h(Select, {
            items: regions,
            name: "region",
            defaultValue: "ridge",
            "aria-label": "地区",
          }),
        ]),
    });
    await flushPromises();
    await nextTick();

    const form = wrapper.get("form").element as HTMLFormElement;
    expect(new FormData(form).get("region")).toBe("ridge");
  });
});
