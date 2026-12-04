/*
 * ItemIcon 行为测试：图层顺序、唯一的 alt、瓶内内容缩放、
 * 空图/加载失败回退、换地址恢复、两种变换、显式 imageSlot、适配器 fallback、
 * 空白地址与原生自定义元素。
 */
import { mount } from "@vue/test-utils";
import {
  defineComponent,
  defineCustomElement,
  h,
  nextTick,
  type PropType,
} from "vue";
import { describe, expect, it } from "vitest";
import ItemIcon, {
  type ItemIconImageProps,
  type ItemIconLayers,
} from "./ItemIcon.vue";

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

  it("显式 imageSlot 时，空主图也交给适配器，并把 #fallback 传过去", () => {
    const received: Array<{
      src: string;
      fallback?: () => unknown;
      role: string;
    }> = [];
    const wrapper = mount(ItemIcon, {
      props: { alt: "物品", imageSlot: true, layers: { iconUrl: "" } },
      slots: {
        fallback: () => h("span", { class: "fallback" }, "没有主图"),
        image: (props: {
          src: string;
          fallback?: () => unknown;
          role: string;
        }) => {
          received.push(props);
          return h("span", { class: "custom-image" });
        },
      },
    });

    expect(received).toHaveLength(1);
    expect(received[0]?.src).toBe("");
    expect(received[0]?.role).toBe("art");
    expect(received[0]?.fallback).toBeTypeOf("function");
    expect(wrapper.find(".fallback").exists()).toBe(false);
    expect(wrapper.find(".custom-image").exists()).toBe(true);
  });

  it("没有 #image 时默认主图与回退都走内置渲染", async () => {
    const wrapper = mount(ItemIcon, {
      props: { alt: "物品", layers: { iconUrl: "/main.webp" } },
      slots: {
        fallback: () => h("span", { class: "fallback" }, "没有主图"),
      },
    });
    expect(wrapper.get("img").attributes("src")).toBe("/main.webp");
    expect(wrapper.find(".fallback").exists()).toBe(false);

    await wrapper.setProps({ layers: { iconUrl: "" } });
    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.find(".fallback").exists()).toBe(true);
  });

  it("imageSlot=false 不被 #image 插槽覆盖，仍走内置主图与回退", async () => {
    const received: string[] = [];
    const wrapper = mount(ItemIcon, {
      props: {
        alt: "物品",
        imageSlot: false,
        layers: { iconUrl: "/main.webp" },
      },
      slots: {
        image: (props: { src: string }) => {
          received.push(props.src);
          return h("span", { class: "custom-image" });
        },
        fallback: () => h("span", { class: "fallback" }, "没有主图"),
      },
    });

    expect(received).toHaveLength(0);
    expect(wrapper.find(".custom-image").exists()).toBe(false);
    expect(wrapper.get("img").attributes("src")).toBe("/main.webp");

    await wrapper.setProps({ layers: { iconUrl: "" } });
    expect(received).toHaveLength(0);
    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.find(".fallback").exists()).toBe(true);
  });

  it("包装层的空转发 #image 不覆盖显式 false", async () => {
    /* ItemCard / ItemTooltipCard 会无条件声明 #image，再根据使用方插槽传 imageSlot */
    const Wrapper = defineComponent({
      props: {
        layers: { type: Object as PropType<ItemIconLayers>, required: true },
      },
      setup(props, { slots }) {
        return () =>
          h(
            ItemIcon,
            { layers: props.layers, alt: "物品", imageSlot: false },
            {
              image: (image: ItemIconImageProps) => slots.image?.(image),
              fallback: () => h("span", { class: "fallback" }, "NO IMAGE"),
            },
          );
      },
    });

    const wrapper = mount(Wrapper, {
      props: { layers: { iconUrl: "/main.webp" } },
    });
    expect(wrapper.get("img").attributes("src")).toBe("/main.webp");

    await wrapper.setProps({ layers: { iconUrl: "" } });
    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.get(".fallback").text()).toBe("NO IMAGE");
  });

  it("原生自定义元素默认渲染 <img>，失败时显示 light DOM 回退", async () => {
    const tag = "ef-item-icon-test-default";
    if (!customElements.get(tag)) {
      customElements.define(
        tag,
        defineCustomElement(ItemIcon, { shadowRoot: false }),
      );
    }

    const host = document.createElement(tag) as HTMLElement & {
      alt: string;
      layers: ItemIconLayers;
    };
    host.alt = "物品";
    host.layers = { iconUrl: "/native.webp" };
    const fallback = document.createElement("span");
    fallback.className = "fallback";
    fallback.setAttribute("slot", "fallback");
    fallback.textContent = "没有主图";
    host.append(fallback);

    document.body.append(host);
    await nextTick();
    expect(host.querySelector("img")?.getAttribute("src")).toBe("/native.webp");
    expect(host.querySelector(".fallback")).toBeNull();

    host.layers = { iconUrl: "" };
    await nextTick();
    expect(host.querySelector("img")).toBeNull();
    expect(host.querySelector(".fallback")?.textContent).toBe("没有主图");

    host.remove();
    await nextTick();
  });

  it("原生自定义元素用 image-slot 属性显式开启 #image 适配器", async () => {
    const tag = "ef-item-icon-test-adapter";
    if (!customElements.get(tag)) {
      customElements.define(
        tag,
        defineCustomElement(ItemIcon, { shadowRoot: false }),
      );
    }

    const host = document.createElement(tag) as HTMLElement & {
      alt: string;
      layers: ItemIconLayers;
    };
    host.alt = "物品";
    host.layers = { iconUrl: "/native.webp" };
    host.setAttribute("image-slot", "");
    const custom = document.createElement("span");
    custom.className = "custom-image";
    custom.setAttribute("slot", "image");
    host.append(custom);

    document.body.append(host);
    await nextTick();
    expect(host.querySelector(".custom-image")).not.toBeNull();
    expect(host.querySelector("img")).toBeNull();

    host.remove();
    await nextTick();
  });

  it("只含空白的地址按缺失处理，不生成破图", () => {
    const wrapper = mount(ItemIcon, {
      props: {
        alt: "物品",
        layers: { iconUrl: "  ", iconBgUrl: "  " },
      },
    });
    expect(wrapper.find("img").exists()).toBe(false);
  });
});
