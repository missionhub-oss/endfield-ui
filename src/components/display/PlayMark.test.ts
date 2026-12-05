/*
 * PlayMark 的行为测试：记号语义、三档尺寸、视觉常量、原生属性透传，
 * 以及基础样式可被普通 class / Tailwind 工具类覆盖的契约。
 */
import { mount } from "@vue/test-utils";
import { defineCustomElement, nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import PlayMark from "./PlayMark.vue";
import markSource from "./PlayMark.vue?raw";
import { withHostBridge } from "../../web-host";

/* 原生入口按 web.ts 的方式注册 light DOM 自定义元素；标签避开真实组件名 */
const NATIVE_TAG = "test-mark";

function defineNative() {
  if (customElements.get(NATIVE_TAG)) return;
  customElements.define(
    NATIVE_TAG,
    withHostBridge(defineCustomElement(PlayMark as never, { shadowRoot: false })),
  );
}

async function settle() {
  for (let i = 0; i < 10; i++) {
    await nextTick();
    await Promise.resolve();
  }
}

describe("PlayMark", () => {
  it("是一个对读屏隐藏的 span，三角也不聚焦", () => {
    const wrapper = mount(PlayMark);
    expect(wrapper.element.tagName).toBe("SPAN");
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    const icon = wrapper.get("svg");
    expect(icon.attributes("aria-hidden")).toBe("true");
    expect(icon.attributes("focusable")).toBe("false");
  });

  it("默认 md，三档尺寸写在 data-size 上", async () => {
    const wrapper = mount(PlayMark);
    expect(wrapper.attributes("data-size")).toBe("md");

    await wrapper.setProps({ size: "sm" });
    expect(wrapper.attributes("data-size")).toBe("sm");

    await wrapper.setProps({ size: "lg" });
    expect(wrapper.attributes("data-size")).toBe("lg");
  });

  it("手写 data-size 不会盖掉 size", () => {
    const wrapper = mount(PlayMark, {
      props: { size: "lg" },
      attrs: { "data-size": "sm" },
    });
    expect(wrapper.attributes("data-size")).toBe("lg");
  });

  it("尺寸、三角、圆角与颜色保持参考值", () => {
    /* 样式在 jsdom 里不编译，直接看源码里的变量与规则：
     * 三档尺寸 => 自定义属性；三角读同一个变量；颜色/圆角用令牌。 */
    expect(markSource).toMatch(/--ef-play-mark-size:\s*1\.5rem/); // sm 24px
    expect(markSource).toMatch(/--ef-play-mark-size:\s*2rem/); // md 32px
    expect(markSource).toMatch(/--ef-play-mark-size:\s*2\.5rem/); // lg 40px
    expect(markSource).toMatch(/--ef-play-mark-icon-size:\s*0\.75rem/); // 三角 12px
    expect(markSource).toMatch(/--ef-play-mark-icon-size:\s*1rem/); // 16px
    expect(markSource).toMatch(/--ef-play-mark-icon-size:\s*1\.25rem/); // 20px
    expect(markSource).toContain("width: var(--ef-play-mark-icon-size, 1rem)");
    expect(markSource).toContain("border-radius: var(--ef-radius-xs)"); // 2px
    expect(markSource).toContain("background: var(--ef-action)"); // 行动黄
    expect(markSource).toContain("color: var(--ef-on-action)"); // 墨色
  });

  it("默认样式零特异性、可被普通 class 覆盖，且没有多出来的高对比边框", () => {
    /* 基础规则放在 @layer components + :where：Tailwind v4 的 utilities 层
     * 和普通 class 都能盖掉内建尺寸/底色/圆角，和参考 cn() 一致。 */
    expect(markSource).toContain("@layer components");
    expect(markSource).toContain(":where(.ef-play-mark)");
    expect(markSource).toContain("width: var(--ef-play-mark-size)");
    expect(markSource).toContain(":where(.ef-play-mark) :deep(svg)");
    expect(markSource).not.toContain("forced-colors");

    const wrapper = mount(PlayMark, { attrs: { class: "custom-mark" } });
    expect(wrapper.classes()).toContain("custom-mark");
  });

  it("class、id、title、data-* 和事件都落在根 span 上", async () => {
    const onClick = vi.fn();
    const wrapper = mount(PlayMark, {
      attrs: {
        class: "custom-mark",
        id: "mark-1",
        title: "秋季勘探计划 · 预告",
        "data-testid": "mark",
        onClick,
      },
    });

    expect(wrapper.classes()).toContain("custom-mark");
    expect(wrapper.attributes("id")).toBe("mark-1");
    expect(wrapper.attributes("title")).toBe("秋季勘探计划 · 预告");
    expect(wrapper.attributes("data-testid")).toBe("mark");

    await wrapper.trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("原生自定义元素：id / tabindex 留宿主，data-* 保持原名进内层", async () => {
    defineNative();
    document.body.innerHTML = `
      <test-mark
        id="native-mark"
        role="img"
        tabindex="0"
        data-testid="mark-native"
        data-analytics-id="7"
        size="lg"
      ></test-mark>
    `;
    await settle();

    const host = document.querySelector(NATIVE_TAG) as HTMLElement;
    const mark = host.firstElementChild as HTMLElement;
    expect(mark.classList.contains("ef-play-mark")).toBe(true);
    expect(mark.getAttribute("data-size")).toBe("lg");
    expect(mark.getAttribute("data-testid")).toBe("mark-native");
    expect(mark.getAttribute("data-analytics-id")).toBe("7");
    expect(mark.hasAttribute("datatestid")).toBe(false);
    expect(mark.getAttribute("role")).toBe("img");
    expect(mark.id).toBe("");
    expect(mark.hasAttribute("tabindex")).toBe(false);
    expect(document.querySelectorAll("[id='native-mark']")).toHaveLength(1);
  });
});
