/*
 * ItemTooltipCard 行为测试：标题、正文、获取途径、链接与非链接行、
 * 空 href、renderLink、空主图、稀有度规范化、主图抑制底板/角标、富文本插槽、
 * className/style/fontFamily、#image 及其动态增删、详情入口图标、
 * 获取回退插槽、HTML 转义、Infinity/0/负数、脏图层、卡片自身关图。
 */
import { mount } from "@vue/test-utils";
import {
  defineComponent,
  defineCustomElement,
  h,
  nextTick,
  ref,
} from "vue";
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

    await wrapper.setProps({ item: { ...item, rarity: Infinity } });
    expect(wrapper.attributes("data-rarity")).toBe("1");

    await wrapper.setProps({ item: { ...item, rarity: 0 } });
    expect(wrapper.attributes("data-rarity")).toBe("1");

    await wrapper.setProps({ item: { ...item, rarity: -2 } });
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

  it("renderLink 接管详情与获取途径链接，并拿到 href、类名、可访问名与节点内容", () => {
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
            link.children,
          );
        },
      },
    });

    expect(calls.map((call) => call.href)).toEqual(["/item", "/shop"]);
    expect(calls[0]!["aria-label"]).toBe(item.name);
    expect(calls[1]!["aria-label"]).toBeUndefined();
    /* children 是节点数组，不是工厂：参考的 ReactNode 形状 */
    expect(Array.isArray(calls[0]!.children)).toBe(true);
    expect(calls[0]!.children.length).toBeGreaterThan(0);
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

  it("className 合并到根，style 与 fontFamily 一起生效", () => {
    const wrapper = mount(ItemTooltipCard, {
      props: { item, className: "custom-card", fontFamily: "Georgia" },
      attrs: { class: "via-class", style: "width: 320px" },
    });
    const root = wrapper.get("article");
    expect(root.classes()).toEqual(
      expect.arrayContaining(["ef-item-tooltip-card", "custom-card", "via-class"]),
    );
    const style = root.attributes("style") ?? "";
    expect(style).toContain("font-family: Georgia");
    expect(style).toContain("width: 320px");
  });

  it("正文里的 HTML 按文本转义，不生成标签", () => {
    const wrapper = mount(ItemTooltipCard, {
      props: {
        item: {
          ...item,
          description: '<img src=x onerror="alert(1)"> & 文本',
          obtainWays: [{ id: "x", name: "<b>不是粗体</b>" }],
        },
      },
    });
    expect(wrapper.find(".ef-item-tooltip-card__description img").exists()).toBe(false);
    expect(wrapper.find(".ef-item-tooltip-card__obtain-name b").exists()).toBe(false);
    expect(wrapper.get(".ef-item-tooltip-card__description").text()).toContain(
      '<img src=x onerror="alert(1)">',
    );
    expect(wrapper.get(".ef-item-tooltip-card__obtain-name").text()).toBe(
      "<b>不是粗体</b>",
    );
  });

  it("脏图层数据不抛错：非字符串层退化为空", () => {
    const dirty = {
      ...item,
      iconUrl: undefined,
      iconOverlayUrl: 5,
      iconContentUrl: null,
      iconTrans: "unknown",
    } as unknown as ItemTooltipItem;
    const wrapper = mount(ItemTooltipCard, { props: { item: dirty } });
    expect(wrapper.get("h2").text()).toBe("协议棱柱组");
    expect(wrapper.find(".ef-item-tooltip-card__icon img").exists()).toBe(false);
    expect(wrapper.findAll(".ef-item-tooltip-card__icon .ef-composite-item-icon__layer")).toHaveLength(0);
  });

  it("#image 插槽接管主图与获取图标，并拿到 src/alt/role", () => {
    const roles: Array<{ src: string; alt: string; role: string }> = [];
    const wrapper = mount(ItemTooltipCard, {
      props: {
        item: {
          ...item,
          obtainWays: [{ id: "shop", name: "采购中心", iconUrl: "/shop.webp" }],
        },
      },
      slots: {
        image: (image: { src: string; alt: string; role: string }) => {
          roles.push({ src: image.src, alt: image.alt, role: image.role });
          return h("span", { class: "custom-image", "data-src": image.src });
        },
      },
    });
    expect(roles.map((entry) => entry.role)).toEqual(["art", "art"]);
    expect(roles[0]).toMatchObject({ src: "/prism.webp", alt: "协议棱柱组" });
    expect(roles[1]).toMatchObject({ src: "/shop.webp", alt: "" });
    expect(wrapper.findAll(".custom-image")).toHaveLength(2);
    expect(wrapper.find(".ef-item-tooltip-card__icon img").exists()).toBe(false);
  });

  it("动态增删 #image 时适配器立即启用或退出", async () => {
    const showImage = ref(false);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            ItemTooltipCard,
            { item },
            showImage.value
              ? {
                  image: (image: { src: string }) =>
                    h("span", { class: "custom-image", "data-src": image.src }),
                }
              : {},
          );
      },
    });
    const wrapper = mount(Host);
    expect(wrapper.find(".custom-image").exists()).toBe(false);
    expect(wrapper.get(".ef-item-tooltip-card__icon img").attributes("src")).toBe(
      "/prism.webp",
    );

    showImage.value = true;
    await nextTick();
    expect(wrapper.get(".custom-image").attributes("data-src")).toBe("/prism.webp");
    expect(wrapper.find(".ef-item-tooltip-card__icon img").exists()).toBe(false);

    showImage.value = false;
    await nextTick();
    expect(wrapper.find(".custom-image").exists()).toBe(false);
    expect(wrapper.get(".ef-item-tooltip-card__icon img").attributes("src")).toBe(
      "/prism.webp",
    );
  });

  it("#header-link-icon 与 #obtain-fallback 替换入口图标和回退", () => {
    const wrapper = mount(ItemTooltipCard, {
      props: {
        item: { ...item, obtainWays: [{ id: "none", name: "无图标来源" }] },
      },
      slots: {
        "header-link-icon": () => h("span", { class: "custom-entry" }, "↗"),
        "obtain-fallback": ({ way }: { way: { name: string } }) =>
          h("span", { class: "custom-fallback" }, way.name),
      },
    });
    expect(wrapper.get(".ef-item-tooltip-card__detail-link .custom-entry").text()).toBe("↗");
    expect(wrapper.get(".ef-item-tooltip-card__obtain-icon .custom-fallback").text()).toBe(
      "无图标来源",
    );
    expect(wrapper.find(".ef-item-tooltip-card__obtain-icon svg").exists()).toBe(false);
  });

  it("linkAs 接收链接组件，href/class/aria-label 能落到它的根节点", () => {
    const RouterLike = defineComponent({
      name: "RouterLike",
      props: { href: { type: String, required: true } },
      setup(linkProps, { slots }) {
        return () =>
          h(
            "a",
            { href: `#routed${linkProps.href}`, "data-link-as": "" },
            slots.default?.(),
          );
      },
    });
    const wrapper = mount(ItemTooltipCard, {
      props: { item, linkAs: RouterLike },
    });
    const link = wrapper.get("a[data-link-as]");
    expect(link.attributes("href")).toBe("#routed/item");
    expect(link.classes()).toContain("ef-item-tooltip-card__detail-link");
    expect(link.attributes("aria-label")).toBe(item.name);
  });

  it("原生自定义元素：property 赋值后渲染卡片，晚到插槽也能补上", async () => {
    const tag = "ef-item-tooltip-card-test";
    if (!customElements.get(tag)) {
      customElements.define(
        tag,
        defineCustomElement(ItemTooltipCard, { shadowRoot: false }),
      );
    }

    const host = document.createElement(tag) as HTMLElement & {
      item?: ItemTooltipItem;
    };
    /* 对象只能走 property，字符串属性会在升级前丢失 */
    host.item = item;
    document.body.append(host);
    await nextTick();

    expect(host.querySelector("h2")?.textContent).toBe("协议棱柱组");
    expect(host.querySelector(".ef-item-tooltip-card__icon img")?.getAttribute("src")).toBe(
      "/prism.webp",
    );
    expect(host.querySelector("a")?.getAttribute("href")).toBe("/item");

    /* light DOM 的具名插槽晚到，Vue 会重投模板 */
    const entry = document.createElement("span");
    entry.className = "native-entry";
    entry.setAttribute("slot", "header-link-icon");
    entry.textContent = "↗";
    host.append(entry);
    await nextTick();
    expect(host.querySelector(".native-entry")?.textContent).toBe("↗");

    host.remove();
    await nextTick();
  });

  it("卡片自身的 data-ef-game-images=off 也落成关图属性", () => {
    const wrapper = mount(ItemTooltipCard, {
      props: { item },
      attrs: { "data-ef-game-images": "off" },
    });
    expect(wrapper.get("article").attributes("data-ef-game-images")).toBe("off");
    expect(wrapper.find(".ef-item-tooltip-card__header-texture").exists()).toBe(true);
    expect(wrapper.find(".ef-item-tooltip-card__detail-texture").exists()).toBe(true);
  });
});
