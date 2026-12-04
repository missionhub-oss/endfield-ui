/*
 * AvatarSwitcher 的行为测试：单选组、点击选择、翻页钮、跳过禁用、loop、横排。
 */
import { mount } from "@vue/test-utils";
import { h, nextTick } from "vue";
import { describe, expect, it } from "vitest";
import AvatarSwitcher from "./AvatarSwitcher.vue";
import AvatarSwitcherItem from "./AvatarSwitcherItem.vue";

const people = [
  { value: "chen", label: "陈知远" },
  { value: "lin", label: "林澈" },
  { value: "mira", label: "Mira Kessel" },
  { value: "odile", label: "Odile", disabled: true },
];

function mountSwitcher(
  props: Record<string, unknown> = {},
) {
  return mount(AvatarSwitcher, {
    props: { "aria-label": "值班人员", defaultValue: "lin", ...props },
    slots: {
      default: () =>
        people.map((person) =>
          h(AvatarSwitcherItem, {
            key: person.value,
            value: person.value,
            label: person.label,
            disabled: person.disabled ?? false,
          }),
        ),
    },
  });
}

describe("AvatarSwitcher", () => {
  it("是一个有名称的单选组，每个头像是一个以名字命名的单选按钮", () => {
    const wrapper = mountSwitcher();
    const group = wrapper.get('[role="radiogroup"]');
    expect(group.attributes("aria-label")).toBe("值班人员");
    expect(group.attributes("aria-orientation")).toBe("vertical");
    expect(wrapper.findAll('input[type="radio"]')).toHaveLength(4);
    const checked = wrapper.findAll('input[type="radio"]')[1]!;
    expect((checked.element as HTMLInputElement).checked).toBe(true);
    expect(checked.attributes("aria-label")).toBe("林澈");
    // 头像本身是装饰：名字已经在单选按钮上了
    expect(wrapper.findAll(".ef-avatar[role='img']")).toHaveLength(0);
  });

  it("点头像选中它，并通知 v-model", async () => {
    const wrapper = mountSwitcher();
    await wrapper.findAll('input[type="radio"]')[2]!.setValue();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["mira"]);
    expect(wrapper.emitted("change")?.at(-1)).toEqual(["mira"]);
  });

  it("翻页钮选上一个 / 下一个，不占 Tab 顺序", async () => {
    const wrapper = mountSwitcher({ defaultValue: "chen" });
    await nextTick();
    const previous = wrapper.get('button[aria-label="上一个"]');
    const next = wrapper.get('button[aria-label="下一个"]');
    expect(previous.attributes("disabled")).toBeDefined();
    expect(next.attributes("tabindex")).toBe("-1");

    await next.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["lin"]);
  });

  it("翻页钮跳过禁用的头像，到头时禁用", async () => {
    const wrapper = mountSwitcher({ defaultValue: "lin" });
    await nextTick();
    const next = wrapper.get('button[aria-label="下一个"]');
    await next.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["mira"]);
    expect(wrapper.findAll('input[type="radio"]')[3]!.attributes("disabled")).toBeDefined();
    expect(next.attributes("disabled")).toBeDefined();
  });

  it("loop：到头之后绕回另一头", async () => {
    const wrapper = mountSwitcher({ defaultValue: "mira", loop: true });
    await nextTick();
    const next = wrapper.get('button[aria-label="下一个"]');
    expect(next.attributes("disabled")).toBeUndefined();
    await next.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["chen"]);
  });

  it("横排：方向写在单选组上", () => {
    const wrapper = mountSwitcher({ orientation: "horizontal" });
    expect(wrapper.get('[role="radiogroup"]').attributes("aria-orientation")).toBe(
      "horizontal",
    );
  });

  it("带 name 时 radio 共用同一个表单字段名", () => {
    const wrapper = mountSwitcher({ name: "operator" });
    const inputs = wrapper.findAll('input[type="radio"]');
    for (const input of inputs) {
      expect(input.attributes("name")).toBe("operator");
    }
  });

  it("选中的头像带选中环，其余的退后一档", () => {
    const wrapper = mountSwitcher();
    const items = wrapper.findAll(".ef-avatar-switcher-item");
    expect(items[1]!.attributes("data-current")).toBe("");
    expect(items[0]!.attributes("data-current")).toBeUndefined();
    expect(items[1]!.find(".ef-avatar").attributes("data-selected")).toBe("");
  });
});
