/*
 * ItemCard 行为测试：名称/稀有度、选择按钮、禁用原因、链接、
 * 库存数量与外置名称、缺图回退、空 kind、根节点结构、角标空盒、
 * data-ef-game-images 开关与 as 路由链接。
 */
import { mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { describe, expect, it, vi } from "vitest";
import ItemCard, { type ItemCardLinkProps } from "./ItemCard.vue";

const base = {
  kind: "item" as const,
  name: "协议棱柱组",
  imageUrl: "/prism.webp",
  rarity: 4,
};

describe("ItemCard", () => {
  it("渲染名称、稀有度与物品标记", () => {
    const wrapper = mount(ItemCard, {
      props: { ...base, itemId: "prism" },
    });
    expect(wrapper.text()).toContain("协议棱柱组");
    const card = wrapper.get(".ef-item-card");
    expect(card.attributes("data-rarity")).toBe("4");
    expect(card.attributes("data-item-tooltip-id")).toBe("prism");
  });

  it("普通卡的根节点就是 .ef-item-card，没有 display:contents 壳", () => {
    const wrapper = mount(ItemCard, { props: base });
    expect(wrapper.element.classList.contains("ef-item-card")).toBe(true);
    expect(wrapper.element.classList.contains("ef-item-card-shell")).toBe(false);
    expect(wrapper.element.getAttribute("data-kind")).toBe("item");
    expect(
      Array.from(wrapper.element.children).filter((child) =>
        (child as Element).classList.contains("ef-item-card"),
      ),
    ).toHaveLength(0);
  });

  it("没有 #badges 时不输出空角标盒，有内容才输出", () => {
    const plain = mount(ItemCard, { props: base });
    expect(plain.find(".ef-item-card-badges").exists()).toBe(false);

    const withBadges = mount(ItemCard, {
      props: base,
      slots: { badges: () => h("span", { class: "badge" }, "精选") },
    });
    expect(withBadges.get(".ef-item-card-badges").text()).toBe("精选");
  });

  it("默认渲染主图，未提供 #image 时不会吞掉 ItemIcon 的图片层", () => {
    const wrapper = mount(ItemCard, { props: base });
    expect(wrapper.get("img").attributes("src")).toBe("/prism.webp");
  });

  it("data-ef-game-images 开关落在卡片根上，交给 CSS 回退", () => {
    const wrapper = mount(ItemCard, {
      props: base,
      attrs: { "data-ef-game-images": "off" },
    });
    expect(
      wrapper.get(".ef-item-card").attributes("data-ef-game-images"),
    ).toBe("off");
  });

  it("as 路由链接只传 to 也能渲染链接，to 交给链接组件", () => {
    const DemoRouterLink = defineComponent({
      name: "DemoRouterLink",
      props: { to: { type: String, required: true } },
      setup(props, { slots }) {
        return () =>
          h("a", { href: props.to, "data-router": "" }, slots.default?.());
      },
    });
    const wrapper = mount(ItemCard, {
      props: { ...base, as: DemoRouterLink, itemId: "prism" },
      attrs: {
        to: "/entries/协议棱柱组",
        "aria-current-value": "page",
      },
    });
    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/entries/协议棱柱组");
    expect(link.attributes("data-router")).toBeDefined();
    expect(link.classes()).toContain("ef-item-card-link");
    expect(link.attributes("aria-label")).toBe("协议棱柱组");
    expect(link.attributes("data-item-tooltip-id")).toBe("prism");
    expect(link.attributes("aria-current-value")).toBe("page");
    expect(link.find(".ef-item-card").exists()).toBe(true);
    expect(wrapper.get(".ef-item-card").attributes("to")).toBeUndefined();
    expect(
      wrapper.get(".ef-item-card").attributes("aria-current-value"),
    ).toBeUndefined();
  });

  it("action 渲染原生 button，点击后回调并冒 select 事件", async () => {
    const onSelect = vi.fn();
    const wrapper = mount(ItemCard, {
      props: { ...base, action: { onSelect, selected: true } },
    });
    const button = wrapper.get("button");
    expect(button.attributes("type")).toBe("button");
    expect(button.attributes("aria-pressed")).toBe("true");
    await button.trigger("click");
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted("select")).toHaveLength(1);
  });

  it("禁用时带原因、不能选择", async () => {
    const onSelect = vi.fn();
    const wrapper = mount(ItemCard, {
      props: {
        ...base,
        action: { onSelect, disabled: true, disabledReason: "数量不足" },
      },
    });
    const button = wrapper.get("button");
    expect(button.attributes("disabled")).toBeDefined();
    expect(button.attributes("aria-label")).toBe("协议棱柱组 · 数量不足");
    await button.trigger("click");
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("href 渲染链接并保留原始地址", () => {
    const wrapper = mount(ItemCard, {
      props: { ...base, href: "/entries/物品?mode=preview#materials" },
    });
    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/entries/物品?mode=preview#materials");
    expect(link.attributes("aria-label")).toBe("协议棱柱组");
    expect(link.attributes("data-item-tooltip-id")).toBeUndefined();
  });

  it("空串 href 退回普通卡，空串 itemId 仍保留 tooltip 标记", () => {
    const wrapper = mount(ItemCard, {
      props: { ...base, href: "", itemId: "" },
    });
    expect(wrapper.find("a").exists()).toBe(false);
    expect(wrapper.get(".ef-item-card").attributes("data-item-tooltip-id")).toBe(
      "",
    );
  });

  it("renderLink 收到 href、children、class 与 tooltip 属性", () => {
    const renderLink = vi.fn(
      ({ href, className, children }: ItemCardLinkProps) =>
        h("a", { href, class: className }, children),
    );
    const wrapper = mount(ItemCard, {
      props: {
        ...base,
        href: "/entries/协议棱柱组",
        itemId: "prism",
        renderLink,
      },
    });
    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/entries/协议棱柱组");
    expect(link.classes()).toContain("ef-item-card-link");
    expect(link.find(".ef-item-card").exists()).toBe(true);
    expect(renderLink).toHaveBeenCalledWith(
      expect.objectContaining({
        href: "/entries/协议棱柱组",
        className: "ef-item-card-link",
        "aria-label": "协议棱柱组",
        "data-item-tooltip-id": "prism",
      }),
    );
  });

  it("库存卡显示数量和外置名称，showName=false 时两处都不显示", async () => {
    const wrapper = mount(ItemCard, {
      props: { ...base, variant: "inventory", count: 12000 },
    });
    expect(wrapper.get(".ef-item-card-count").text()).toBe("12000");
    expect(wrapper.get(".ef-item-card-caption").text()).toBe("协议棱柱组");

    await wrapper.setProps({ showName: false });
    expect(wrapper.find(".ef-item-card-caption").exists()).toBe(false);
    expect(wrapper.text()).not.toContain("协议棱柱组");
  });

  it("主图缺失显示 NO IMAGE，换地址后恢复", async () => {
    const wrapper = mount(ItemCard, {
      props: { ...base, imageUrl: "" },
    });
    expect(wrapper.text()).toContain("NO IMAGE");

    await wrapper.setProps({ imageUrl: "/prism-recovered.webp" });
    expect(wrapper.text()).not.toContain("NO IMAGE");
    expect(wrapper.get("img").attributes("src")).toBe("/prism-recovered.webp");
  });

  it("稀有度夹到 1–6；0 / NaN / iconShowRarity=false 时不画边框", async () => {
    const wrapper = mount(ItemCard, { props: { ...base, rarity: 9 } });
    const card = wrapper.get(".ef-item-card");
    expect(card.attributes("data-rarity")).toBe("6");

    await wrapper.setProps({ rarity: 0 });
    expect(card.attributes("data-rarity")).toBeUndefined();

    await wrapper.setProps({ rarity: Number.NaN });
    expect(card.attributes("data-rarity")).toBeUndefined();

    await wrapper.setProps({
      rarity: 5,
      icon: { iconUrl: base.imageUrl, iconShowRarity: false },
    });
    expect(card.attributes("data-rarity")).toBeUndefined();
  });

  it("空 kind 不生成卡片", () => {
    const wrapper = mount(ItemCard, { props: { ...base, kind: "" } });
    expect(wrapper.find(".ef-item-card").exists()).toBe(false);
    expect(wrapper.find("img").exists()).toBe(false);
  });

  it("名称与数量插槽可替换富文本", () => {
    const wrapper = mount(ItemCard, {
      props: { ...base, variant: "inventory", count: 12000 },
      slots: {
        name: ({ name }: { name: string }) => `【${name}】`,
        count: ({ count }: { count: number }) => `${count / 1000}k`,
      },
    });
    expect(wrapper.text()).toContain("【协议棱柱组】");
    expect(wrapper.text()).toContain("12k");
  });

  it("#image 插槽透传给 ItemIcon", () => {
    const wrapper = mount(ItemCard, {
      props: base,
      slots: {
        image: (props: { src: string }) =>
          h("span", { class: "custom-image", "data-src": props.src }),
      },
    });
    expect(wrapper.get(".custom-image").attributes("data-src")).toBe(
      "/prism.webp",
    );
  });
});
