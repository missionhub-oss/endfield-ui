/*
 * Skeleton 的行为测试：对读屏固定隐藏、形状、行数、明度往返，
 * 以及 css:false 下看不到样式的几条契约：class 覆盖默认尺寸、层叠层、高对比轮廓。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { mount } from "@vue/test-utils";
import { defineCustomElement, nextTick } from "vue";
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

  it("默认值放在 @layer components：Tailwind v4 的 utilities 层排得更后，能盖过默认值", () => {
    const layer = style.indexOf("@layer components");
    expect(layer).toBeGreaterThan(-1);
    // 四条默认规则都得在层里；留在层外就会压住 utilities 层，R2 的 :where 修复在 v4 下失效
    for (const rule of [
      ":where(.ef-skeleton)",
      ":where(.ef-skeleton--block)",
      ":where(.ef-skeleton--text)",
      ":where(.ef-skeleton--circle)",
      ":where(.ef-skeleton.is-pulse)",
    ]) {
      expect(style.indexOf(rule)).toBeGreaterThan(layer);
    }
  });

  it("非法或空 variant 回落成 block，不会渲染成 0 高度", async () => {
    const wrapper = mount(Skeleton, { props: { variant: "nope" as never } });
    expect(wrapper.classes()).toContain("ef-skeleton--block");
    expect(wrapper.attributes("data-variant")).toBe("block");

    await wrapper.setProps({ variant: "" as never });
    expect(wrapper.classes()).toContain("ef-skeleton--block");
    expect(wrapper.findAll(".ef-skeleton__line")).toHaveLength(0);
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

describe("Skeleton 原生入口", () => {
  /*
   * light DOM 自定义元素：宿主是用户写的那颗 <ef-skeleton>，模板只能管到它内部的根 span。
   * 这两条锁住宿主的 aria-hidden，以及根不再重复宿主已有的 id / aria-*。
   */
  const tag = "ef-skeleton-test";

  if (!customElements.get(tag)) {
    customElements.define(
      tag,
      defineCustomElement(Skeleton as never, { shadowRoot: false }),
    );
  }

  async function settle() {
    for (let i = 0; i < 6; i++) {
      await nextTick();
      await Promise.resolve();
    }
  }

  it("宿主固定对辅助技术隐藏，用户传 aria-hidden=false 也盖不掉", async () => {
    const host = document.createElement(tag) as HTMLElement & {
      variant?: string;
      lines?: number;
    };
    host.setAttribute("aria-hidden", "false");
    host.setAttribute("aria-label", "正在加载");
    document.body.appendChild(host);
    await settle();

    expect(host.getAttribute("aria-hidden")).toBe("true");
    // 用户写的说明仍在宿主上，留着不丢；只是宿主对读屏不可见
    expect(host.getAttribute("aria-label")).toBe("正在加载");
    host.remove();
  });

  it("宿主的 aria-hidden 在属性变化后仍然固定为 true", async () => {
    const host = document.createElement(tag) as HTMLElement & {
      variant?: string;
      lines?: number;
    };
    document.body.appendChild(host);
    await settle();

    // Vue 每次更新都会把宿主属性重新同步成 props，可能把 aria-hidden 写回去
    host.setAttribute("aria-hidden", "false");
    host.setAttribute("lines", "4");
    await settle();
    expect(host.getAttribute("aria-hidden")).toBe("true");
    host.remove();
  });

  it("id / aria-* 只留在宿主上，根不再写一份；data-* 由宿主保管", async () => {
    const host = document.createElement(tag) as HTMLElement & { variant?: string };
    host.setAttribute("id", "plain");
    host.setAttribute("aria-label", "正在加载");
    host.setAttribute("role", "presentation");
    host.setAttribute("data-test", "skeleton");
    document.body.appendChild(host);
    await settle();

    const root = host.querySelector<HTMLElement>(".ef-skeleton");
    expect(root).not.toBeNull();
    expect(root!.getAttribute("id")).toBeNull();
    expect(root!.getAttribute("aria-label")).toBeNull();
    expect(root!.getAttribute("role")).toBeNull();
    // 自定义元素会把宿主属性 camelize 再传下来，data-test 到根上会变成非法的 datatest
    expect(root!.getAttribute("datatest")).toBeNull();
    expect(host.getAttribute("data-test")).toBe("skeleton");
    // 重复 id 会让 getElementById 先命中宿主，所以根必须让开
    expect(document.querySelectorAll("#plain")).toHaveLength(1);
    host.remove();
  });
});
