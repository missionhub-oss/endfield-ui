/*
 * CornerBrackets 的行为测试：渲染、可见性、档位，
 * 以及参考视觉常量、高对比降级和演示宿主。
 * 视觉由演示页与像素审查负责；这里锁住状态与关键样式不退化。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import CornerBrackets from "./CornerBrackets.vue";

/* vitest 配了 css:false，组件样式不会进 jsdom；直接读 SFC 的样式源做契约检查。 */
const sfc = readFileSync(resolve(process.cwd(), "src/components/motif/CornerBrackets.vue"), "utf8");
const style = sfc.slice(sfc.indexOf("<style"), sfc.lastIndexOf("</style>"));
const demo = readFileSync(resolve(process.cwd(), "src/components/motif/CornerBrackets.demo.vue"), "utf8");

describe("CornerBrackets", () => {
  it("默认画括号，内容照常渲染", () => {
    const wrapper = mount(CornerBrackets, {
      slots: { default: "内容" },
      attrs: { "data-testid": "box" },
    });
    expect(wrapper.text()).toContain("内容");
    expect(wrapper.classes()).toContain("ef-corner-brackets");
    expect(wrapper.attributes("data-visible")).toBe("");
    expect(wrapper.attributes("data-size")).toBe("sm");
  });

  it("visible 关掉后不标记可见，盒子还在", async () => {
    const wrapper = mount(CornerBrackets, {
      props: { visible: false },
      slots: { default: "内容" },
    });
    expect(wrapper.attributes("data-visible")).toBeUndefined();
    expect(wrapper.text()).toContain("内容");

    await wrapper.setProps({ visible: true });
    expect(wrapper.attributes("data-visible")).toBe("");
  });

  it("两档臂长", async () => {
    const wrapper = mount(CornerBrackets);
    expect(wrapper.classes()).toContain("ef-corner-brackets--sm");

    await wrapper.setProps({ size: "md" });
    expect(wrapper.classes()).toContain("ef-corner-brackets--md");
    expect(wrapper.attributes("data-size")).toBe("md");
  });

  it("臂长固定 12/16px，入场动画用快档令牌", () => {
    // 参考用固定 px；找回 rem 会让 12/16 随根字号漂移
    expect(style).toMatch(/--bracket-arm:\s*12px/);
    expect(style).toMatch(/&--md\s*\{[^}]*--bracket-arm:\s*16px/);
    expect(style).toContain(
      "animation: ef-bracket-in var(--ef-duration-fast) var(--ef-ease-exit) both",
    );
  });

  it("高对比模式：可见括号换成一圈系统色描边", () => {
    expect(style).toContain("@media (forced-colors: active)");
    // 正常模式仍不占 outline，描边只给 forced-colors
    expect(
      style.slice(0, style.indexOf("@media (forced-colors: active)")),
    ).not.toMatch(/\boutline(?:-offset)?\s*:/);

    const media = style.slice(style.indexOf("@media (forced-colors: active)"));
    expect(media).toMatch(/&\[data-visible\]\s*\{[^}]*outline:\s*2px solid Highlight/);
    expect(media).toMatch(/outline-offset:\s*4px/);
  });

  it("演示的 Playground 用普通块包住 inline-block 宿主，不被 grid 拉伸", () => {
    // section 是 grid；根直接当 grid item 会被块化并 stretch，括号就会框住整列
    expect(demo).toMatch(/<div class="playground">\s*<CornerBrackets class="inline-host">/);
    expect(demo).toMatch(/\.playground\s*\{\s*display:\s*block;/);
    expect(demo).toMatch(/\.inline-host\s*\{\s*display:\s*inline-block;/);
    // 条目保持 96px（默认根字号下的 6rem），括号才框得住它
    expect(demo).toMatch(/\.entry\s*\{[^}]*width:\s*6rem;[^}]*height:\s*6rem/);
  });
});
