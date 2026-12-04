/*
 * ItemSlot 的行为测试：读屏文字、稀有度、状态、按钮 / 链接 / 静态三种形态。
 */
import { mount } from "@vue/test-utils";
import { defineComponent } from "vue";
import { describe, expect, it, vi } from "vitest";
import ItemSlot from "./ItemSlot.vue";

const icon = { template: "<span class=\"icon\" />" };

/* 参考测试里的路由链接替身：to 是必填 prop，渲染成 /app 前缀的链接 */
const RouterLink = defineComponent({
  props: { to: { type: String, required: true } },
  template: "<a :href=\"`/app${to}`\"><slot /></a>",
});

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

  it("as 路由链接：to 交给链接组件，class 留在外层盒子", () => {
    const wrapper = mount(ItemSlot, {
      props: {
        name: "合金锭",
        as: RouterLink,
        to: "/items/alloy",
        selected: true,
      },
      attrs: { class: "cell" },
      slots: { default: icon },
    });
    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/app/items/alloy");
    expect(link.attributes("aria-current")).toBe("true");
    expect(link.attributes("data-slot-control")).toBe("");
    expect(wrapper.attributes("to")).toBeUndefined();
    expect(wrapper.classes()).toContain("cell");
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
        selected: true,
      },
      slots: { default: icon },
    });
    expect(wrapper.classes()).toContain("ef-item-slot--portrait");
    expect(wrapper.attributes("data-selected")).toBe("");
    expect(wrapper.get(".ef-item-slot__face").classes()).toContain("is-selected");
    expect(wrapper.find(".ef-item-slot__new").text()).toBe("NEW");
    expect(wrapper.find(".ef-item-slot__lock").exists()).toBe(true);
    expect(wrapper.find(".ef-item-slot__badge").text()).toBe("甲");
    expect(wrapper.find(".ef-item-slot__hatch").exists()).toBe(true);
  });

  it("看得见的数量与 NEW 对读屏隐藏", () => {
    const wrapper = mount(ItemSlot, {
      props: { name: "合金锭", count: 128, isNew: true },
      slots: { default: icon },
    });
    expect(wrapper.get(".ef-item-slot__count").attributes("aria-hidden")).toBe("true");
    expect(wrapper.get(".ef-item-slot__new").attributes("aria-hidden")).toBe("true");
    expect(wrapper.findAll(".ef-item-slot__spoken")).toHaveLength(1);
  });

  it("禁用按钮带 disabled，也不进入可交互态", () => {
    const onClick = vi.fn();
    const wrapper = mount(ItemSlot, {
      props: { name: "合金锭", onClick, disabled: true },
      slots: { default: icon },
    });
    const button = wrapper.get("button");
    expect(button.attributes("disabled")).toBeDefined();
    expect(button.classes()).not.toContain("is-interactive");
    expect(button.attributes("data-slot-control")).toBe("");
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

  it("不可用只传 true 时读作不可用，也能换成自定义节点", () => {
    const plain = mount(ItemSlot, {
      props: { name: "合金锭", unavailable: true },
      slots: { default: icon },
    });
    expect(plain.find(".ef-item-slot__unavailable-text").exists()).toBe(false);
    expect(plain.get(".ef-item-slot__spoken").text()).toContain("不可用");

    const custom = mount(ItemSlot, {
      props: { name: "合金锭", unavailable: true },
      slots: {
        default: icon,
        unavailable: "<span class=\"mark\">封存</span>",
      },
    });
    expect(custom.get(".ef-item-slot__unavailable .mark").text()).toBe("封存");
  });

  it("null / false 边界不产出空数量或假遮罩", () => {
    const wrapper = mount(ItemSlot, {
      props: {
        name: "合金锭",
        count: null as unknown as number,
        unavailable: null as unknown as boolean,
      },
      slots: { default: icon },
    });
    expect(wrapper.find(".ef-item-slot__count").exists()).toBe(false);
    expect(wrapper.find(".ef-item-slot__unavailable").exists()).toBe(false);
    expect(wrapper.get(".ef-item-slot__spoken").text()).toBe("合金锭");

    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const falseCount = mount(ItemSlot, {
      props: { name: "合金锭", count: false as unknown as number },
      slots: { default: icon },
    });
    expect(falseCount.find(".ef-item-slot__count").exists()).toBe(false);
    expect(falseCount.get(".ef-item-slot__spoken").text()).toBe("合金锭");
    warn.mockRestore();
  });
});
