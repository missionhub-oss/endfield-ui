import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Spinner from "./Spinner.vue";
import source from "./Spinner.vue?raw";

describe("Spinner", () => {
  it("默认带 role=status 与读屏文字", () => {
    const wrapper = mount(Spinner);
    expect(wrapper.attributes("role")).toBe("status");
    expect(wrapper.text()).toContain("加载中");
  });

  it("读屏文案可以换掉", () => {
    const wrapper = mount(Spinner, { props: { label: "正在同步" } });
    expect(wrapper.attributes("role")).toBe("status");
    expect(wrapper.text()).toBe("正在同步");
  });

  it("旋转的方块本身对读屏隐藏", () => {
    const wrapper = mount(Spinner);
    const square = wrapper.find(".ef-spinner__box");
    expect(square.exists()).toBe(true);
    expect(square.attributes("aria-hidden")).toBe("true");
  });

  it("label 传 null 时整个是装饰，根元素就是方块", () => {
    const wrapper = mount(Spinner, { props: { label: null } });
    expect(wrapper.attributes("role")).toBeUndefined();
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(["ef-spinner--bare", "ef-spinner__box"]),
    );
    expect(wrapper.text()).toBe("");
  });

  it("label 为空串时沿用原来的装饰写法", () => {
    const wrapper = mount(Spinner, { props: { label: "" } });
    expect(wrapper.attributes("role")).toBeUndefined();
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.classes()).toContain("ef-spinner--bare");
    expect(wrapper.text()).toBe("");
  });

  it("使用方的 class 落在根元素上，装饰态能直接改方块", () => {
    const wrapper = mount(Spinner, {
      props: { label: null },
      attrs: { class: "size-2 bg-action" },
    });
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(["ef-spinner--bare", "size-2", "bg-action"]),
    );
  });

  it("两档尺寸落到类名上", () => {
    const sm = mount(Spinner, { props: { size: "sm" } });
    expect(sm.classes()).toContain("ef-spinner--sm");
    const md = mount(Spinner);
    expect(md.classes()).toContain("ef-spinner--md");
  });

  it("尺寸用 rem，跟根字号一起缩放", () => {
    expect(source).toContain("width: 0.75rem");
    expect(source).toContain("height: 0.75rem");
    expect(source).toContain("width: 1rem");
    expect(source).toContain("height: 1rem");
    expect(source).not.toContain("width: 12px");
    expect(source).not.toContain("width: 16px");
  });

  it("旋转、高对比和减少动态效果都写在样式里", () => {
    expect(source).toContain("animation: ef-spin 1s linear infinite");
    expect(source).toContain("@media (forced-colors: active)");
    expect(source).toContain("background: CanvasText");
    expect(source).toContain("@media (prefers-reduced-motion: reduce)");
    expect(source).toContain("rotate: 45deg");
    expect(source).toContain("animation: none");
  });

  it("内建样式压在 :where 里，使用方的 class 能盖过尺寸与底色", () => {
    expect(source).toContain(":where(.ef-spinner)");
    expect(source).toContain(":where(.ef-spinner--sm)");
    expect(source).toContain(":where(.ef-spinner--md)");
    expect(source).toContain(":where(.ef-spinner__box)");
    expect(source).toContain(":where(.ef-spinner--bare)");
  });
});
