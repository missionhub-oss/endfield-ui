/*
 * ItemSlot 的行为测试：读屏文字、稀有度、状态、按钮 / 链接 / 静态三种形态。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import ItemSlot from "./ItemSlot.vue";

const icon = { template: "<span class=\"icon\" />" };

describe("ItemSlot", () => {
  it("把名称、数量、稀有度拼成一句读屏文字", () => {
    const wrapper = mount(ItemSlot, {
      props: { name: "合金锭", count: 128, rarity: 2 },
      slots: { default: icon },
    });
    expect(wrapper.get(".ef-item-slot__spoken").text()).toBe(
      "合金锭，数量 128，稀有度 2",
    );
    expect(wrapper.attributes("data-rarity")).toBe("2");
    expect(wrapper.find(".ef-item-slot__count").text()).toBe("128");
    expect(wrapper.findAll(".ef-item-slot__diamond")).toHaveLength(2);
  });

  it("没有 onClick 时是静态的，不带可点击元素", () => {
    const wrapper = mount(ItemSlot, {
      props: { name: "碎石" },
      slots: { default: icon },
    });
    expect(wrapper.find("button").exists()).toBe(false);
    expect(wrapper.find("[data-slot-control]").exists()).toBe(false);
  });

  it("有 onClick 时整格是一个按钮，并输出 aria-pressed", async () => {
    const onClick = vi.fn();
    const wrapper = mount(ItemSlot, {
      props: { name: "合金锭", selected: true, onClick },
      slots: { default: icon },
    });
    const button = wrapper.get("button");
    expect(button.attributes("aria-pressed")).toBe("true");
    expect(button.attributes("data-slot-control")).toBe("");
    await button.trigger("click");
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("传 href 时渲染成链接，选中用 aria-current", () => {
    const wrapper = mount(ItemSlot, {
      props: { name: "合金锭", href: "/item/1", selected: true },
      slots: { default: icon },
    });
    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/item/1");
    expect(link.attributes("aria-current")).toBe("true");
  });

  it("禁用的链接去掉地址，保留 link 角色", () => {
    const wrapper = mount(ItemSlot, {
      props: { name: "合金锭", href: "/item/1", disabled: true },
      slots: { default: icon },
    });
    const link = wrapper.get("a");
    expect(link.attributes("href")).toBeUndefined();
    expect(link.attributes("role")).toBe("link");
    expect(link.attributes("aria-disabled")).toBe("true");
    expect(link.attributes("data-slot-control")).toBe("");
  });

  it("全部视觉状态都有对应的结构", () => {
    const wrapper = mount(ItemSlot, {
      props: {
        name: "密封货箱",
        rarity: 4,
        count: 2,
        isNew: true,
        locked: true,
        badge: "甲",
        ratio: "4/5",
      },
      slots: { default: icon },
    });
    expect(wrapper.classes()).toContain("ef-item-slot--portrait");
    expect(wrapper.find(".ef-item-slot__new").text()).toBe("NEW");
    expect(wrapper.find(".ef-item-slot__lock").exists()).toBe(true);
    expect(wrapper.find(".ef-item-slot__badge").text()).toBe("甲");
    expect(wrapper.find(".ef-item-slot__hatch").exists()).toBe(true);
  });

  it("未获得换成准星占位符，内容不再画出来", () => {
    const wrapper = mount(ItemSlot, {
      props: { name: "未登记的样本", unowned: true },
      slots: { default: icon },
    });
    expect(wrapper.find(".ef-item-slot__crosshair").exists()).toBe(true);
    expect(wrapper.find(".icon").exists()).toBe(false);
    expect(wrapper.get(".ef-item-slot__spoken").text()).toContain("未获得");
  });

  it("不可用会压一层遮罩；传文字时写在遮罩上", () => {
    const wrapper = mount(ItemSlot, {
      props: { name: "合金锭", unavailable: "售罄" },
      slots: { default: icon },
    });
    expect(wrapper.find(".ef-item-slot__unavailable").exists()).toBe(true);
    expect(wrapper.get(".ef-item-slot__unavailable-text").text()).toBe("售罄");
    expect(wrapper.get(".ef-item-slot__spoken").text()).toContain("售罄");
  });
});
