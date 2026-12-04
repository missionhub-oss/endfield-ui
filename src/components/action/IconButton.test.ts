import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import IconButton from "./IconButton.vue";
import source from "./IconButton.vue?raw";

const variants = ["plain", "floating", "accent", "inverse"] as const;
const sizes = ["sm", "md", "lg"] as const;

describe("IconButton", () => {
  it("默认 plain md，type 为 button", () => {
    const wrapper = mount(IconButton, {
      props: { "aria-label": "关闭" },
    });
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining([
        "ef-icon-button",
        "ef-icon-button--plain",
        "ef-icon-button--md",
      ]),
    );
    expect(wrapper.attributes("data-variant")).toBe("plain");
    expect(wrapper.attributes("data-size")).toBe("md");
    expect(wrapper.attributes("type")).toBe("button");
    expect(wrapper.attributes("aria-label")).toBe("关闭");
  });

  it("四种变体与三档尺寸都落到类名和 data 属性", () => {
    for (const variant of variants) {
      for (const size of sizes) {
        const wrapper = mount(IconButton, {
          props: { "aria-label": "关闭", variant, size },
        });
        expect(wrapper.classes()).toContain(`ef-icon-button--${variant}`);
        expect(wrapper.classes()).toContain(`ef-icon-button--${size}`);
        expect(wrapper.attributes("data-variant")).toBe(variant);
        expect(wrapper.attributes("data-size")).toBe(size);
      }
    }
  });

  it("输出 aria-label 与 aria-pressed", () => {
    const wrapper = mount(IconButton, {
      props: { "aria-label": "加粗", pressed: true },
    });
    expect(wrapper.attributes("aria-label")).toBe("加粗");
    expect(wrapper.attributes("aria-pressed")).toBe("true");
    expect(wrapper.classes()).toContain("is-pressed");
  });

  it("pressed=false 输出 \"false\" 且不带 is-pressed", () => {
    const wrapper = mount(IconButton, {
      props: { "aria-label": "收藏", pressed: false },
    });
    expect(wrapper.attributes("aria-pressed")).toBe("false");
    expect(wrapper.classes()).not.toContain("is-pressed");
  });

  it("不是开关时不输出 aria-pressed", () => {
    const wrapper = mount(IconButton, {
      props: { "aria-label": "关闭" },
    });
    expect(wrapper.attributes("aria-pressed")).toBeUndefined();
  });

  it("浮层打开态把 data-state 透传到按钮", () => {
    const wrapper = mount(IconButton, {
      props: { "aria-label": "分享", variant: "inverse" },
      attrs: { "data-state": "open" },
    });
    expect(wrapper.attributes("data-state")).toBe("open");
  });

  it("强制色与浮层打开态的关键样式不被改掉", () => {
    expect(source).toContain('[data-state="open"]');
    expect(source).toContain("[data-popup-open]");
    expect(source).toContain(".ef-icon-button--sm::after { inset: -0.3125rem; }");
    expect(source).toContain(".ef-icon-button.is-pressed:not(.is-disabled)");
    expect(source).toContain(".ef-icon-button.is-pressed:not(.is-disabled):active");
  });

  /* 本文件的 :active 规则都是单行选择器；取出选择器部分，供禁用/正常按下两组断言共用 */
  const activeSelectors = Array.from(
    source.matchAll(/^[^{}\n]*:active[^{}\n]*(?=\s*\{)/gm),
    (match) => match[0].trim(),
  );

  it("所有 :active 规则都排除 .is-disabled", () => {
    expect(activeSelectors.length).toBeGreaterThanOrEqual(variants.length);
    for (const selector of activeSelectors) {
      expect(selector).toContain(":not(.is-disabled)");
    }
  });

  it("四个变体都保留未禁用的按下规则，pressed 变体还有独立的激活按下规则", () => {
    for (const variant of variants) {
      expect(activeSelectors).toContain(
        `.ef-icon-button--${variant}:not(.is-disabled):active`,
      );
    }
    for (const variant of ["plain", "floating", "accent"] as const) {
      expect(activeSelectors).toContain(
        `.ef-icon-button--${variant}.is-pressed:not(.is-disabled):active`,
      );
    }
  });

  it("禁用且 pressed 的按钮不命中任何按下规则", () => {
    for (const variant of variants) {
      const wrapper = mount(IconButton, {
        props: { "aria-label": "收藏", variant, disabled: true, pressed: true },
      });
      const button = wrapper.element;
      expect(button.classList.contains("is-disabled")).toBe(true);
      expect(button.classList.contains("is-pressed")).toBe(true);
      for (const selector of activeSelectors) {
        /* jsdom 不会进入 :active，去掉它验证其余条件即可 */
        expect(button.matches(selector.replace(":active", ""))).toBe(false);
      }
    }
  });

  it("未禁用时按下规则照常命中", () => {
    for (const variant of variants) {
      const wrapper = mount(IconButton, {
        props: { "aria-label": "收藏", variant, pressed: true },
      });
      const own = activeSelectors.filter((selector) =>
        selector.includes(`ef-icon-button--${variant}`),
      );
      expect(own.length).toBeGreaterThan(0);
      for (const selector of own) {
        expect(wrapper.element.matches(selector.replace(":active", ""))).toBe(true);
      }
    }
  });

  it("每个变体的禁用色规则都还在", () => {
    for (const variant of variants) {
      expect(source).toMatch(
        new RegExp(
          `\\.ef-icon-button--${variant}\\.is-disabled[^{]*\\{[^}]*background:`,
        ),
      );
    }
  });

  it("禁用时按钮带 disabled、is-disabled 且原生处于 :disabled", () => {
    const wrapper = mount(IconButton, {
      props: { "aria-label": "关闭", disabled: true },
    });
    const button = wrapper.element as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.matches(":disabled")).toBe(true);
    expect(wrapper.classes()).toContain("is-disabled");
  });

  it("禁用且激活时两个状态类同时存在", () => {
    const wrapper = mount(IconButton, {
      props: { "aria-label": "收藏", disabled: true, pressed: true },
    });
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(["is-disabled", "is-pressed"]),
    );
    expect(wrapper.attributes("aria-pressed")).toBe("true");
  });
});
