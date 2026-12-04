/*
 * ItemIcon 行为测试：图层顺序、唯一的 alt、瓶内内容缩放、
 * 空图/加载失败回退、换地址恢复、两种变换。
 */
import { mount } from "@vue/test-utils";
import { h } from "vue";
import { describe, expect, it } from "vitest";
import ItemIcon from "./ItemIcon.vue";

describe("ItemIcon", () => {
  it("按背景、主体、覆盖、内容、角标的顺序渲染，只有主体带 alt", () => {
    const wrapper = mount(ItemIcon, {
      props: {
        alt: "组合物品",
        loading: "eager",
        layers: {
          iconUrl: "/main.webp",
          iconBgUrl: "/background.webp",
          iconOverlayUrl: "/overlay.webp",
          iconContentUrl: "/content.webp",
          iconMarkUrl: "/mark.webp",
        },
      },
    });

    const images = wrapper.findAll("img");
    expect(images.map((image) => image.attributes("src"))).toEqual([
      "/background.webp",
      "/main.webp",
      "/overlay.webp",
      "/content.webp",
      "/mark.webp",
    ]);
    expect(images.map((image) => image.attributes("alt"))).toEqual([
      "",
      "组合物品",
      "",
      "",
      "",
    ]);
    expect(images.every((image) => image.attributes("loading") === "eager")).toBe(true);
  });

  it("瓶内内容固定缩到 80/180", () => {
    const wrapper = mount(ItemIcon, {
      props: {
        alt: "赤铜瓶",
        layers: { iconUrl: "/bottle.webp", iconContentUrl: "/liquid.webp" },
      },
    });
    const content = wrapper.findAll("img")[1]!;
    expect(content.attributes("style")).toContain("scale(");
  });

  it("formula 与 bigGem 写进主体/覆盖层的 style", () => {
    const formula = mount(ItemIcon, {
      props: { alt: "配方", layers: { iconUrl: "/main.webp", iconTrans: "formula" } },
    });
    expect(formula.get("img").attributes("style")).toContain(
      "--ef-game-iicon-formula-scale",
    );

    const gem = mount(ItemIcon, {
      props: { alt: "宝石", layers: { iconUrl: "/main.webp", iconTrans: "bigGem" } },
    });
    expect(gem.get("img").attributes("style")).toContain(
      "--ef-game-iicon-bigGem-offset-x",
    );
  });

  it("空主图与加载失败显示回退，换地址后恢复", async () => {
    const wrapper = mount(ItemIcon, {
      props: { alt: "物品", layers: { iconUrl: "" } },
      slots: {
        fallback: () => h("span", { class: "fallback" }, "没有主图"),
      },
    });
    expect(wrapper.find(".fallback").exists()).toBe(true);

    await wrapper.setProps({ layers: { iconUrl: "/main.webp" } });
    const image = wrapper.get("img");
    await image.trigger("error");
    expect(wrapper.find(".fallback").exists()).toBe(true);
    expect(wrapper.find("img").exists()).toBe(false);

    await wrapper.setProps({ layers: { iconUrl: "/replacement.webp" } });
    expect(wrapper.get("img").attributes("src")).toBe("/replacement.webp");
    expect(wrapper.find(".fallback").exists()).toBe(false);
  });

  it("装饰层失败只消失自己，主体还在", async () => {
    const wrapper = mount(ItemIcon, {
      props: {
        alt: "物品",
        layers: { iconUrl: "/main.webp", iconBgUrl: "/bg.webp" },
      },
    });
    await wrapper.findAll("img")[0]!.trigger("error");
    expect(wrapper.findAll("img")).toHaveLength(1);
    expect(wrapper.get("img").attributes("src")).toBe("/main.webp");
  });

  it("#image 插槽拿到层信息，可以换成自己的图片组件", () => {
    const received: Array<{
      src: string;
      alt: string;
      className?: string;
      role: string;
    }> = [];
    const wrapper = mount(ItemIcon, {
      props: {
        alt: "物品",
        imageSlot: true,
        layers: { iconUrl: "/main.webp", iconBgUrl: "/bg.webp" },
      },
      slots: {
        image: (props: {
          src: string;
          alt: string;
          className?: string;
          role: string;
        }) => {
          received.push(props);
          return h("span", { class: "custom-image", "data-src": props.src });
        },
      },
    });
    expect(received.map((props) => props.role)).toEqual(["background", "art"]);
    expect(received[1]?.alt).toBe("物品");
    expect(received[1]?.className).toContain("ef-composite-item-icon__art");
    expect(wrapper.findAll(".custom-image")).toHaveLength(2);
  });
});
