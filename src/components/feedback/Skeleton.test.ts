/*
 * Skeleton 的行为测试：对读屏固定隐藏、形状、行数、明度往返，
 * 以及 css:false 下看不到样式的两条契约：class 覆盖默认尺寸、高对比轮廓。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Skeleton from "./Skeleton.vue";

/* vitest 配了 css:false，组件样式不会进 jsdom；直接读 SFC 的样式源做契约检查 */
const sfc = readFileSync(resolve(process.cwd(), "src/components/feedback/Skeleton.vue"), "utf8");
const style = sfc.slice(sfc.indexOf("<style"), sfc.lastIndexOf("</style>"));

describe("Skeleton", () => {
  it("对辅助技术隐藏，默认是大色块", () => {
    const wrapper = mount(Skeleton);
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.attributes("data-variant")).toBe("block");
    expect(wrapper.classes()).toContain("ef-skeleton--block");
  });

  it("使用方传 aria-hidden=false 也盖不掉，其他属性照常透传", () => {
    const wrapper = mount(Skeleton, {
      attrs: { "aria-hidden": "false", "data-test": "skeleton" },
    });
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.attributes("data-test")).toBe("skeleton");
  });

  it("默认不动，pulse 时才有明度往返", async () => {
    const wrapper = mount(Skeleton);
    expect(wrapper.classes()).not.toContain("is-pulse");

    await wrapper.setProps({ pulse: true });
    expect(wrapper.classes()).toContain("is-pulse");
  });

  it("text 按行数渲染，末行短一截", () => {
    const wrapper = mount(Skeleton, { props: { variant: "text", lines: 4 } });
    const lines = wrapper.findAll(".ef-skeleton__line");
    expect(lines).toHaveLength(4);
    expect(lines[0]!.classes()).not.toContain("is-short");
    expect(lines[3]!.classes()).toContain("is-short");
  });

  it("只有一行时不缩短", () => {
    const wrapper = mount(Skeleton, { props: { variant: "text", lines: 1 } });
    expect(wrapper.findAll(".ef-skeleton__line")).toHaveLength(1);
    expect(wrapper.find(".ef-skeleton__line").classes()).not.toContain("is-short");
  });

  it("circle 是圆形的一档", () => {
    const wrapper = mount(Skeleton, { props: { variant: "circle" } });
    expect(wrapper.classes()).toContain("ef-skeleton--circle");
    expect(wrapper.findAll(".ef-skeleton__line")).toHaveLength(0);
  });

  it("使用方 class 合到根上，默认尺寸与底色可被普通 class 覆盖", () => {
    const wrapper = mount(Skeleton, { attrs: { class: "h-40 w-40 bg-surface" } });
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(["ef-skeleton", "ef-skeleton--block", "h-40", "w-40", "bg-surface"]),
    );
    // scoped 选择器带 [data-v]；默认值放进 :where 才是 0 优先级，普通 .h-40 / .bg-* 才压得过
    expect(style).toMatch(/:where\(\.ef-skeleton\)\s*\{[^}]*background:\s*var\(--ef-surface-muted\)/);
    expect(style).toMatch(/:where\(\.ef-skeleton--block\)\s*\{[^}]*height:\s*4rem/);
    expect(style).toMatch(/:where\(\.ef-skeleton--circle\)\s*\{[^}]*width:\s*2\.5rem/);
  });

  it("高对比模式：色块和每行文字各剩一圈 GrayText 轮廓", () => {
    expect(style).toContain("@media (forced-colors: active)");
    const media = style.slice(style.indexOf("@media (forced-colors: active)"));
    expect(media).toMatch(
      /\.ef-skeleton--block,\s*\.ef-skeleton--circle,\s*\.ef-skeleton__line\s*\{[^}]*outline:\s*1px solid GrayText/,
    );
    // 轮廓只画在填充块上；text 外层不画，否则整段文字被框成一块
    expect(media).not.toMatch(/\.ef-skeleton\s*[,{]/);
  });
});
