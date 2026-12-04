/*
 * AvatarSwitcherItem 的项级测试：同名 radio、选中/禁用状态钩子、label 属性透传。
 * 透明度和焦点环由 scoped CSS 决定，jsdom 不加载样式表，这里锁住驱动它们的 DOM 结构。
 */
import { mount } from "@vue/test-utils";
import { h, nextTick } from "vue";
import { describe, expect, it } from "vitest";
import AvatarSwitcher from "./AvatarSwitcher.vue";
import AvatarSwitcherItem from "./AvatarSwitcherItem.vue";

function mountItem(
  props: Record<string, unknown> = {},
  itemProps: Record<string, unknown> = {},
) {
  return mount(AvatarSwitcher, {
    props: { "aria-label": "值班人员", defaultValue: "lin", ...props },
    slots: {
      default: () => [
        h(AvatarSwitcherItem, { value: "chen", label: "陈知远", ...itemProps }),
        h(AvatarSwitcherItem, { value: "lin", label: "林澈" }),
      ],
    },
  });
}

describe("AvatarSwitcherItem", () => {
  it("每项是一个同名 radio，只有选中项带 data-current 和 data-selected", () => {
    const wrapper = mountItem();
    const items = wrapper.findAll(".ef-avatar-switcher-item");
    const inputs = wrapper.findAll('input[type="radio"]');

    expect(items).toHaveLength(2);
    expect(inputs[0]!.attributes("name")).toBe(inputs[1]!.attributes("name"));
    expect(inputs[0]!.attributes("aria-label")).toBe("陈知远");
    expect((inputs[1]!.element as HTMLInputElement).checked).toBe(true);

    expect(items[0]!.attributes("data-current")).toBeUndefined();
    expect(items[1]!.attributes("data-current")).toBe("");
    expect(items[0]!.get(".ef-avatar").attributes("data-selected")).toBeUndefined();
    expect(items[1]!.get(".ef-avatar").attributes("data-selected")).toBe("");
  });

  it("透明度和焦点环依赖的结构：input 后紧跟头像", () => {
    const wrapper = mountItem();
    const item = wrapper.findAll(".ef-avatar-switcher-item")[0]!;
    const input = item.get(".ef-avatar-switcher-item__input");
    const avatar = item.get(".ef-avatar-switcher-item__avatar");

    expect(input.element.nextElementSibling).toBe(avatar.element);
    expect(avatar.classes()).toContain("ef-avatar");
  });

  it("禁用项不可选，带 data-disabled 钩子，radio 仍然有名字", () => {
    const wrapper = mountItem({ defaultValue: "chen" }, { disabled: true });
    const item = wrapper.findAll(".ef-avatar-switcher-item")[0]!;

    expect(item.attributes("data-disabled")).toBe("");
    expect(item.get("input").attributes("disabled")).toBeDefined();
    expect(item.get("input").attributes("aria-label")).toBe("陈知远");
  });

  it("label 的其余属性落在根节点，不会透给头像或 radio", () => {
    const wrapper = mountItem(
      {},
      { class: "custom-item", title: "不可选", "data-testid": "guest" },
    );
    const item = wrapper.findAll(".ef-avatar-switcher-item")[0]!;

    expect(item.classes()).toContain("custom-item");
    expect(item.attributes("title")).toBe("不可选");
    expect(item.attributes("data-testid")).toBe("guest");
    expect(item.get(".ef-avatar").attributes("title")).toBeUndefined();
    expect(item.get("input").attributes("title")).toBeUndefined();
  });

  it("点击未选中项会切换选中状态和 v-model", async () => {
    const wrapper = mountItem();
    await wrapper.findAll('input[type="radio"]')[0]!.setValue();
    await nextTick();

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["chen"]);
    expect(wrapper.findAll(".ef-avatar-switcher-item")[0]!.attributes("data-current")).toBe("");
    expect(wrapper.findAll(".ef-avatar-switcher-item")[1]!.attributes("data-current")).toBeUndefined();
  });

  it("默认插槽原样交给头像 fallback", () => {
    const wrapper = mount(AvatarSwitcher, {
      props: { "aria-label": "值班人员" },
      slots: {
        default: () =>
          h(AvatarSwitcherItem, { value: "guest", label: "访客" }, () =>
            h("svg", { class: "guest-icon" }),
          ),
      },
    });

    expect(wrapper.find(".ef-avatar__fallback .guest-icon").exists()).toBe(true);
  });
});
