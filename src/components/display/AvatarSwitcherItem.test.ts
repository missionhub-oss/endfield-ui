/*
 * AvatarSwitcherItem 的项级测试：同名 radio、选中/禁用状态钩子、label 属性透传，
 * 以及原生 Web Components（light DOM）下首字兜底和图标插槽的实际投递。
 * 透明度和焦点环由 scoped CSS 决定，jsdom 不加载样式表，这里锁住驱动它们的 DOM 结构和样式契约。
 */
import { mount } from "@vue/test-utils";
import { defineCustomElement, h, nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import AvatarSwitcher from "./AvatarSwitcher.vue";
import AvatarSwitcherItem from "./AvatarSwitcherItem.vue";
/* css: false 时样式不进 jsdom；项级样式契约直接读 SFC 源码 */
import itemSource from "./AvatarSwitcherItem.vue?raw";
import type { AvatarSwitcherItemProps } from "../../types/props";

const itemStyle = itemSource.slice(
  itemSource.indexOf("<style"),
  itemSource.lastIndexOf("</style>"),
);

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

/* 原生入口按 web.ts 的方式注册 light DOM 自定义元素；标签名避开真实组件的 ef-* */
const NATIVE_GROUP = "test-avatar-switcher";
const NATIVE_ITEM = "test-avatar-switcher-item";

function defineNativeElements() {
  if (customElements.get(NATIVE_GROUP)) return;
  customElements.define(
    NATIVE_GROUP,
    defineCustomElement(AvatarSwitcher as never, { shadowRoot: false }),
  );
  customElements.define(
    NATIVE_ITEM,
    defineCustomElement(AvatarSwitcherItem as never, { shadowRoot: false }),
  );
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

  it("禁用项不可选，用 is-disabled 类表达禁用，不写参考没有的 data-disabled", () => {
    const wrapper = mountItem({ defaultValue: "chen" }, { disabled: true });
    const item = wrapper.findAll(".ef-avatar-switcher-item")[0]!;

    expect(item.classes()).toContain("is-disabled");
    expect(item.attributes("data-disabled")).toBeUndefined();
    expect(item.get("input").attributes("disabled")).toBeDefined();
    expect(item.get("input").attributes("aria-label")).toBe("陈知远");
  });

  it("调用方自己的 data-disabled 属性不会被组件改写", () => {
    const wrapper = mountItem({}, { "data-disabled": "false" });
    const item = wrapper.findAll(".ef-avatar-switcher-item")[0]!;

    expect(item.attributes("data-disabled")).toBe("false");
    expect(item.classes()).not.toContain("is-disabled");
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

  it("公开 Props 类型接受原生 label 属性（title / aria-* / data-*）", () => {
    const title: AvatarSwitcherItemProps["title"] = "不可选";
    const describedBy: AvatarSwitcherItemProps["aria-describedby"] = "guest-help";
    const testId: AvatarSwitcherItemProps["data-testid"] = "guest";

    expect(title).toBe("不可选");
    expect(describedBy).toBe("guest-help");
    expect(testId).toBe("guest");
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

  it("没有图片和插槽时显示名字首字，不会被空 slot 压掉", () => {
    const wrapper = mountItem();
    const fallbacks = wrapper.findAll(".ef-avatar__fallback");

    expect(fallbacks[0]!.text()).toBe("陈");
    expect(fallbacks[1]!.text()).toBe("林");
  });

  it("原生自定义元素：没有图片和插槽时仍然显示名字首字", async () => {
    defineNativeElements();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const group = document.createElement(NATIVE_GROUP);
    group.setAttribute("aria-label", "值班人员");
    group.setAttribute("default-value", "chen");

    const bare = document.createElement(NATIVE_ITEM);
    bare.setAttribute("value", "chen");
    bare.setAttribute("label", "陈知远");

    const withIcon = document.createElement(NATIVE_ITEM);
    withIcon.setAttribute("value", "lin");
    withIcon.setAttribute("label", "林澈");
    withIcon.innerHTML = '<svg class="guest-icon"></svg>';

    group.append(bare, withIcon);
    document.body.appendChild(group);
    await nextTick();
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 0));

    try {
      expect(bare.querySelector(".ef-avatar__fallback")?.textContent?.trim()).toBe("陈");
      expect(withIcon.querySelector(".ef-avatar__fallback .guest-icon")).not.toBeNull();
      expect(withIcon.querySelector(".ef-avatar__fallback")?.textContent?.trim()).toBe("");
    } finally {
      group.remove();
      warn.mockRestore();
    }
  });

  it("基础布局和禁用光标放在 :where 里，调用方 class 可以覆盖", () => {
    expect(itemStyle).toContain(":where(.ef-avatar-switcher-item)");
    expect(itemStyle).toContain(":where(.ef-avatar-switcher-item.is-disabled)");
    /* 裸类选择器（0,2,0）会把调用方的 rounded-none / cursor-default 压住 */
    expect(itemStyle).not.toMatch(/^\.ef-avatar-switcher-item\s*\{/m);
    expect(itemStyle).not.toContain("[data-disabled]");
  });

  it("透明度与焦点环的样式契约：0.6 / 1 / 0.3、2px 环和 7px 偏移", () => {
    expect(itemStyle).toContain("opacity: 0.6");
    expect(itemStyle).toContain("opacity: 0.3");
    expect(itemStyle).toContain(".ef-avatar-switcher-item.is-disabled:hover .ef-avatar-switcher-item__avatar");
    expect(itemStyle).toContain("outline: 2px solid var(--ef-focus)");
    expect(itemStyle).toContain("outline-offset: 7px");
    expect(itemStyle).not.toMatch(/outline:\s*2px solid Highlight/);
  });
});
