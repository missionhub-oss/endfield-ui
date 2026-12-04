/*
 * ItemTooltipCard 行为测试：标题、正文、获取途径、链接与非链接行、
 * 空 href、renderLink、空主图、稀有度规范化、主图抑制底板/角标、富文本插槽。
 */
import { mount } from "@vue/test-utils";
import { h } from "vue";
import { describe, expect, it } from "vitest";
import ItemTooltipCard, {
  type ItemTooltipItem,
  type ItemTooltipLinkProps,
} from "./ItemTooltipCard.vue";

const item: ItemTooltipItem = {
  name: "协议棱柱组",
  rarity: 4,
  iconUrl: "/prism.webp",
  category: "干员培养素材",
  usage: "用于干员技能等级提升的素材。",
  description: "以协议技术特制的晶体棱柱组。",
  href: "/item",
  obtainWays: [
    { id: "shop", name: "采购中心", href: "/shop" },
    { id: "explore", name: "冒险探索获取" },
  ],
};

describe("ItemTooltipCard", () => {
  it("渲染标题、分类、说明和获取途径", () => {
    const wrapper = mount(ItemTooltipCard, { props: { item } });
    expect(wrapper.get("h2").text()).toBe("协议棱柱组");
    expect(wrapper.text()).toContain("干员培养素材");
    expect(wrapper.text()).toContain(item.description!);
    expect(wrapper.get("section").attributes("aria-label")).toBe("获取途径");
    expect(wrapper.findAll("li")).toHaveLength(2);
  });

  it("有地址的获取途径是链接，没有地址的是普通行", () => {
    const wrapper = mount(ItemTooltipCard, { props: { item } });
    const shop = wrapper.get('a[href="/shop"]');
    expect(shop.text()).toContain("采购中心");
    expect(wrapper.find('a[href="#"]').exists()).toBe(false);
    const plain = wrapper.findAll(".ef-item-tooltip-card__obtain-row")[1]!;
    expect(plain.element.tagName).toBe("DIV");
    expect(plain.text()).toContain("冒险探索获取");
  });

  it("没有获取信息时整节不出现，只有提示时仍出现", async () => {
    const wrapper = mount(ItemTooltipCard, {
      props: { item: { ...item, obtainWays: [] } },
    });
    expect(wrapper.find("section").exists()).toBe(false);

    await wrapper.setProps({ item: { ...item, obtainWays: [], noObtainWayHint: "设备生产" } });
    expect(wrapper.find("section").exists()).toBe(true);
    expect(wrapper.text()).toContain("设备生产");
  });

  it("稀有度规范化到 1–6", async () => {
    const wrapper = mount(ItemTooltipCard, {
      props: { item: { ...item, rarity: Number.NaN } },
    });
    expect(wrapper.attributes("data-rarity")).toBe("1");

    await wrapper.setProps({ item: { ...item, rarity: 7 } });
    expect(wrapper.attributes("data-rarity")).toBe("6");

    await wrapper.setProps({ item: { ...item, rarity: 3.5 } });
    expect(wrapper.attributes("data-rarity")).toBe("3");
  });

  it("主图区抑制底板与角标，只保留主体、覆盖和内容", () => {
    const wrapper = mount(ItemTooltipCard, {
      props: {
        item: {
          ...item,
          iconBgUrl: "/plate.webp",
          iconMarkUrl: "/mark.webp",
          iconOverlayUrl: "/glyph.webp",
          iconContentUrl: "/content.webp",
        },
      },
    });
    const srcs = wrapper.findAll("img").map((image) => image.attributes("src"));
    expect(srcs).toEqual(["/prism.webp", "/glyph.webp", "/content.webp"]);
  });

  it("获取途径没有图标时显示回退 SVG", () => {
    const wrapper = mount(ItemTooltipCard, {
      props: {
        item: {
          ...item,
          obtainWays: [{ id: "a", name: "精炼炉" }],
        },
      },
    });
    expect(wrapper.findAll(".ef-item-tooltip-card__obtain-icon svg")).toHaveLength(1);
    expect(wrapper.find(".ef-item-tooltip-card__obtain-icon svg circle").exists()).toBe(true);
  });

  it("富文本插槽替换正文，标题链接保留原始地址", () => {
    const wrapper = mount(ItemTooltipCard, {
      props: { item, obtainLabel: "来源" },
      slots: {
        text: ({ text }: { text: string }) => h("strong", text),
      },
    });
    expect(wrapper.findAll("strong").length).toBeGreaterThan(0);
    expect(wrapper.get("section").attributes("aria-label")).toBe("来源");
    expect(wrapper.get('a[aria-label="协议棱柱组"]').attributes("href")).toBe("/item");
  });

  it("renderLink 接管详情与获取途径链接，并拿到 href、类名和可访问名", () => {
    const calls: ItemTooltipLinkProps[] = [];
    const wrapper = mount(ItemTooltipCard, {
      props: {
        item: {
          ...item,
          href: "/item",
          obtainWays: [{ id: "shop", name: "采购中心", href: "/shop" }],
        },
        renderLink: (link: ItemTooltipLinkProps) => {
          calls.push(link);
          return h(
            "a",
            {
              href: `#custom${link.href}`,
              class: link.className,
              "aria-label": link["aria-label"],
              "data-router": "custom",
            },
            link.children(),
          );
        },
      },
    });

    expect(calls.map((call) => call.href)).toEqual(["/item", "/shop"]);
    expect(calls[0]!["aria-label"]).toBe(item.name);
    expect(calls[1]!["aria-label"]).toBeUndefined();
    expect(
      wrapper
        .get(".ef-item-tooltip-card__detail-link")
        .attributes("data-router"),
    ).toBe("custom");
    expect(
      wrapper.get(".ef-item-tooltip-card__obtain-row").attributes("data-router"),
    ).toBe("custom");
  });

  it("空 href 的获取途径是普通 div，不带 href 属性", () => {
    const wrapper = mount(ItemTooltipCard, {
      props: {
        item: {
          ...item,
          obtainWays: [{ id: "empty", name: "无地址", href: "" }],
        },
      },
    });
    const row = wrapper.get(".ef-item-tooltip-card__obtain-row");
    expect(row.element.tagName).toBe("DIV");
    expect(row.attributes("href")).toBeUndefined();
  });

  it("主图为空时仍渲染名称与全部获取途径回退图标", () => {
    const wrapper = mount(ItemTooltipCard, {
      props: {
        item: {
          ...item,
          iconUrl: "",
          obtainWays: [
            { id: "shared", name: "采购中心" },
            { id: "shared", name: "冒险探索" },
          ],
        },
      },
    });
    expect(wrapper.get("h2").text()).toBe("协议棱柱组");
    expect(wrapper.findAll("li")).toHaveLength(2);
    expect(
      wrapper.findAll(".ef-item-tooltip-card__obtain-icon svg"),
    ).toHaveLength(2);
  });
});
