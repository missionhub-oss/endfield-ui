/*
 * RecIndicator 的行为测试：文字、装饰隐藏、明灭开关、原生属性透传。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import RecIndicator from "./RecIndicator.vue";
import type { RecIndicatorProps } from "../../types/props";
import source from "./RecIndicator.vue?raw";

/* 公开类型要带上原生 span 属性：aria-label / id / data-* / 事件都能直接写 */
const publicProps: RecIndicatorProps = {
  label: "LIVE",
  blink: false,
  "aria-label": "正在录制",
  id: "rec-indicator",
  "data-testid": "rec",
  class: "text-danger",
  role: "status",
  onClick: () => {},
};
void publicProps;

describe("RecIndicator", () => {
  it("默认写 REC，文字可读", () => {
    const wrapper = mount(RecIndicator);
    expect(wrapper.find(".ef-rec-indicator__label").text()).toBe("REC");
    expect(wrapper.find(".ef-rec-indicator__label").attributes("aria-hidden")).toBeUndefined();
  });

  it("红点与方括号对读屏隐藏", () => {
    const wrapper = mount(RecIndicator);
    expect(wrapper.findAll('[aria-hidden="true"]')).toHaveLength(3);
  });

  it("红点默认明灭，可以关掉", async () => {
    const wrapper = mount(RecIndicator);
    expect(wrapper.find(".ef-rec-indicator__dot").classes()).toContain("is-blinking");

    await wrapper.setProps({ blink: false });
    expect(wrapper.find(".ef-rec-indicator__dot").classes()).not.toContain("is-blinking");
  });

  it("文字可以换成别的进行中状态", () => {
    const wrapper = mount(RecIndicator, { props: { label: "LIVE" } });
    expect(wrapper.text()).toContain("LIVE");
  });

  it("标签可以用插槽", () => {
    const wrapper = mount(RecIndicator, { slots: { default: "<b>ON AIR</b>" } });
    expect(wrapper.find("b").text()).toBe("ON AIR");
  });

  it("原生属性透传到根 span", async () => {
    let clicked = 0;
    const wrapper = mount(RecIndicator, {
      attrs: {
        "aria-label": "正在录制",
        id: "rec-indicator",
        "data-testid": "rec",
        class: "text-danger",
        onClick: () => clicked++,
      },
    });

    const root = wrapper.find(".ef-rec-indicator");
    expect(root.attributes("aria-label")).toBe("正在录制");
    expect(root.attributes("id")).toBe("rec-indicator");
    expect(root.attributes("data-testid")).toBe("rec");
    expect(root.classes()).toContain("text-danger");

    await root.trigger("click");
    expect(clicked).toBe(1);
  });

  it("根级默认值放在 :where 里，调用方单个类可以覆盖", () => {
    /* jsdom 不编译 scoped SCSS，直接核对源码里的根选择器与默认值 */
    expect(source).toMatch(/:where\(\.ef-rec-indicator\)\s*\{/);

    const root = source.match(/:where\(\.ef-rec-indicator\)\s*\{([^}]*)\}/)?.[1];
    expect(root).toContain("color: var(--ef-ink)");
    expect(root).toContain("font-size: var(--ef-text-xs)");
    expect(root).toContain("gap: 0.25rem");
    /* 旧的高特异性根规则不能留着，否则又会压住调用方 class */
    expect(source).not.toMatch(/^\.ef-rec-indicator\s*\{/m);
  });
});
