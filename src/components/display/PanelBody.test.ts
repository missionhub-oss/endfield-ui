/*
 * PanelBody 的行为测试：根节点的 class 与原生属性透传、data-* 的公开类型，
 * 默认 1rem 的 0 特异性级联契约，以及两个演示页正文的 1.4 行高。
 * 视觉由演示页与像素审查负责；这里只锁结构、类型和会被样式表顺序影响的声明。
 */
import { mount } from "@vue/test-utils";
import { compileStyle } from "vue/compiler-sfc";
import { describe, expect, it } from "vitest";
import type { PanelBodyProps } from "../../types/props";
import PanelBody from "./PanelBody.vue";
/* css: false 时样式不进 DOM，默认内边距契约直接锁在 SFC 上 */
import source from "./PanelBody.vue?raw";
import panelHeaderDemo from "./PanelHeader.demo.vue?raw";
import hazardStripeDemo from "../motif/HazardStripe.demo.vue?raw";

const style = source.slice(
  source.indexOf("<style"),
  source.lastIndexOf("</style>"),
);

describe("PanelBody", () => {
  it("根节点是带 ef-panel-body 的 div，插槽原样渲染", () => {
    const wrapper = mount(PanelBody, { slots: { default: "面板正文" } });
    expect(wrapper.element.tagName).toBe("DIV");
    expect(wrapper.classes()).toContain("ef-panel-body");
    expect(wrapper.text()).toBe("面板正文");
  });

  it("原生属性、class 与 style 落到根节点", () => {
    const wrapper = mount(PanelBody, {
      attrs: {
        id: "body",
        role: "region",
        "aria-label": "正文",
        "data-testid": "body",
        class: "tight",
        style: "padding: 0",
      },
    });
    expect(wrapper.attributes("id")).toBe("body");
    expect(wrapper.attributes("role")).toBe("region");
    expect(wrapper.attributes("aria-label")).toBe("正文");
    expect(wrapper.attributes("data-testid")).toBe("body");
    expect(wrapper.classes()).toContain("tight");
    expect(wrapper.attributes("style")).toContain("padding: 0");
  });

  it("公开 Props 类型包含 div 属性与 data-*", () => {
    // PanelBodyProps / $props 漏掉 data-* 时，这两句无法通过类型检查。
    const props = {
      id: "body",
      role: "region",
      "aria-label": "正文",
      "data-testid": "body",
      "data-state": "open",
    } satisfies PanelBodyProps;
    const instanceProps = {
      id: "body",
      role: "region",
      "aria-label": "正文",
      "data-testid": "body",
      "data-state": "open",
    } satisfies InstanceType<typeof PanelBody>["$props"];
    expect(props.id).toBe(instanceProps.id);
  });

  it("默认内边距是 1rem，且选择器 0 特异性让使用方 class 覆盖", () => {
    const base = style.match(/:where\(\.ef-panel-body\)\s*\{[^}]*\}/)?.[0];
    expect(base).toBeDefined();
    expect(base).toContain("padding: 1rem");
    // 默认规则不能退回普通 class，否则覆盖又变成样式表顺序依赖。
    expect(style).not.toMatch(/^\.ef-panel-body\s*\{/m);
    expect(style).not.toMatch(/:global\(\.ef-panel-body\)\s*\{[^}]*padding/);

    const { code, errors } = compileStyle({
      source: base!,
      filename: "PanelBody.vue",
      id: "data-v-body-test",
      scoped: true,
    });
    expect(errors).toEqual([]);

    const selector = code.match(/^([^\n{}]+)\{/m)?.[1]?.trim();
    expect(selector).toMatch(/^:where\(\.ef-panel-body\[data-v-[\w-]+\]\)$/);
  });

  it("经 PanelBody 渲染的演示正文使用参考 text-sm 的 1.4 行高", () => {
    const demos = [
      ["PanelHeader.demo.vue", panelHeaderDemo, ".copy"],
      ["HazardStripe.demo.vue", hazardStripeDemo, ".danger__copy"],
    ] as const;

    for (const [name, demoSource, className] of demos) {
      const rule = demoSource.match(
        new RegExp(`${className.replace(".", "\\.")}\\s*\\{([^}]*)\\}`),
      )?.[1];
      expect(rule, name).toContain("line-height: 1.4");
    }
  });
});
