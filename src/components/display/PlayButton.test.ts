/*
 * PlayButton / PlayMark 的行为测试：可访问名称、尺寸、禁用、焦点与键盘、
 * 属性透传、原生自定义元素的属性路由，以及样式源码里的关键契约。
 */
import { mount } from "@vue/test-utils";
import { defineCustomElement, nextTick } from "vue";
import { describe, expect, it } from "vitest";
import PlayButton from "./PlayButton.vue";
import PlayMark from "./PlayMark.vue";
import buttonSource from "./PlayButton.vue?raw";
import { withHostBridge } from "../../web-host";

const NATIVE_BUTTON = "test-play-button";
const NATIVE_MARK = "test-play-mark";

function defineNative() {
  if (!customElements.get(NATIVE_BUTTON)) {
    customElements.define(
      NATIVE_BUTTON,
      withHostBridge(
        defineCustomElement(PlayButton as never, { shadowRoot: false }),
      ),
    );
  }
  if (!customElements.get(NATIVE_MARK)) {
    customElements.define(
      NATIVE_MARK,
      withHostBridge(
        defineCustomElement(PlayMark as never, { shadowRoot: false }),
      ),
    );
  }
}

async function settle() {
  for (let i = 0; i < 10; i++) {
    await nextTick();
    await Promise.resolve();
  }
}

describe("PlayButton", () => {
  it("默认的可访问名称是“播放”，尺寸写在 data-size 上", () => {
    const wrapper = mount(PlayButton);
    const button = wrapper.get("button");
    expect(button.attributes("aria-label")).toBe("播放");
    expect(button.attributes("type")).toBe("button");
    expect(button.attributes("data-size")).toBe("md");
    const svg = button.find("svg");
    expect(svg.exists()).toBe(true);
    expect(svg.attributes("aria-hidden")).toBe("true");
    expect(svg.attributes("focusable")).toBe("false");
  });

  it("可以换成更具体的名称；点击照常发出", async () => {
    const wrapper = mount(PlayButton, {
      props: { "aria-label": "播放：秋季勘探计划 · 预告", size: "lg" },
    });
    expect(wrapper.get("button").attributes("aria-label")).toBe(
      "播放：秋季勘探计划 · 预告",
    );
    expect(wrapper.get("button").attributes("data-size")).toBe("lg");
    await wrapper.get("button").trigger("click");
    expect(wrapper.emitted("click")).toHaveLength(1);
  });

  it("显式传 null 时不出可访问名称，和参考一致", () => {
    const wrapper = mount(PlayButton, {
      props: { "aria-label": null as unknown as string },
    });
    expect(wrapper.get("button").attributes("aria-label")).toBeUndefined();
  });

  it("是原生按钮：默认可聚焦，不拦截 Enter", () => {
    const wrapper = mount(PlayButton, { attachTo: document.body });
    const button = wrapper.get("button");
    expect(button.attributes("tabindex")).toBeUndefined();
    (button.element as HTMLElement).focus();
    expect(document.activeElement).toBe(button.element);
    const enter = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    button.element.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(false);
    /* 键盘激活由原生 button 自己转成 click；这里补一次 click 验证事件出口。
     * jsdom 不会像浏览器那样把 Enter 合成 click，所以不断言合成行为。 */
    (button.element as HTMLElement).click();
    expect(wrapper.emitted("click")).toHaveLength(1);
    wrapper.unmount();
  });

  it("id、name、value、form、title、data-* 和 class 都落到按钮上", () => {
    const wrapper = mount(PlayButton, {
      attrs: {
        id: "play-cover",
        name: "play",
        value: "episode-1",
        form: "player",
        title: "播放预告",
        class: "custom-play",
        "data-testid": "play",
      },
    });
    const button = wrapper.get("button");
    expect(button.attributes("id")).toBe("play-cover");
    expect(button.attributes("name")).toBe("play");
    expect(button.attributes("value")).toBe("episode-1");
    expect(button.attributes("form")).toBe("player");
    expect(button.attributes("title")).toBe("播放预告");
    expect(button.attributes("data-testid")).toBe("play");
    expect(button.classes()).toContain("custom-play");
  });

  it("调用方手写的 data-size 不会改掉 size", () => {
    const wrapper = mount(PlayButton, {
      props: { size: "sm" },
      attrs: { "data-size": "lg" },
    });
    expect(wrapper.get("button").attributes("data-size")).toBe("sm");
  });

  it("禁用时不可点击", async () => {
    const wrapper = mount(PlayButton, { props: { disabled: true } });
    const button = wrapper.get("button");
    expect(button.attributes("disabled")).toBeDefined();
    await button.trigger("click");
    expect(wrapper.emitted("click")).toBeUndefined();
  });

  it("三档尺寸、2px 圆角、行动色、焦点环和 sm 扩展点击区", () => {
    // scoped 样式在 jsdom 里不注入，直接检查源文件里的规则。
    const css = buttonSource.replace(/\s+/g, " ");
    expect(css).toContain("--ef-play-button-size: 1.5rem");
    expect(css).toContain("--ef-play-button-size: 2rem");
    expect(css).toContain("--ef-play-button-size: 2.5rem");
    expect(css).toContain("--ef-play-button-icon-size: 0.75rem");
    expect(css).toContain("--ef-play-button-icon-size: 1rem");
    expect(css).toContain("--ef-play-button-icon-size: 1.25rem");
    expect(css).toContain("border-radius: var(--ef-radius-xs)");
    expect(css).toContain("background: var(--ef-action)");
    expect(css).toContain("color: var(--ef-on-action)");
    expect(css).toContain("background: var(--ef-disabled)");
    expect(css).toContain("color: var(--ef-on-disabled)");
    expect(css).toContain("outline: 2px solid var(--ef-focus)");
    expect(css).toContain("inset: -0.5rem");
    expect(css).toContain("translate: 0.125rem 0");
    expect(css).toContain(
      "transition-property: color, background-color, border-color, outline-color, fill, stroke, text-decoration-color",
    );
  });

  it("基础几何可被普通 class 覆盖，悬停隔离触屏", () => {
    const css = buttonSource.replace(/\s+/g, " ");
    /* 几何在层叠层 + :where 里，普通 class 不用 !important 就能改 */
    expect(css).toContain("@layer components");
    expect(css).toContain(":where(.ef-play-button)");
    /* 悬停位移只在有指针的设备上生效 */
    expect(css).toContain("@media (hover: hover)");
    /* 对齐参考：没有 forced-colors 多出来的 1px 边框 */
    expect(css).not.toContain("forced-colors");
  });
});

describe("PlayButton 原生自定义元素", () => {
  it("ARIA 引用进内层按钮，data-size 仍由 size 决定", async () => {
    defineNative();
    document.body.innerHTML = `
      <p id="pb-title">秋季勘探计划</p>
      <p id="pb-desc">预告片</p>
      <test-play-button
        id="pb-native"
        aria-labelledby="pb-title"
        aria-describedby="pb-desc"
        data-size="lg"
        size="sm"
        class="native-cover"
        data-testid="pb"
      ></test-play-button>
    `;
    await settle();

    const host = document.querySelector(NATIVE_BUTTON) as HTMLElement;
    const button = host.querySelector("button") as HTMLButtonElement;
    expect(button).not.toBeNull();
    expect(button.getAttribute("aria-labelledby")).toBe("pb-title");
    expect(button.getAttribute("aria-describedby")).toBe("pb-desc");
    expect(button.getAttribute("data-size")).toBe("sm");
    expect(button.classList.contains("native-cover")).toBe(true);
    expect(button.getAttribute("data-testid")).toBe("pb");
    expect(button.hasAttribute("datatestid")).toBe(false);
    /* 宿主 id 只留一份，不复制到按钮 */
    expect(document.querySelectorAll("[id='pb-native']")).toHaveLength(1);
    expect(button.id).toBe("");
  });
});

describe("PlayMark", () => {
  it("只是一个读屏隐藏的记号，三档尺寸", () => {
    const wrapper = mount(PlayMark, { props: { size: "sm" } });
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.attributes("data-size")).toBe("sm");
    expect(wrapper.find("svg").exists()).toBe(true);
  });

  it("原生自定义元素：id 只留宿主，data-* 和 role 进内层根", async () => {
    defineNative();
    document.body.innerHTML = `
      <test-play-mark
        id="pm-native"
        role="img"
        tabindex="0"
        data-testid="mark-x"
        data-analytics-id="42"
        size="md"
      ></test-play-mark>
    `;
    await settle();

    const host = document.querySelector(NATIVE_MARK) as HTMLElement;
    const mark = host.firstElementChild as HTMLElement;
    expect(mark.classList.contains("ef-play-mark")).toBe(true);
    expect(mark.getAttribute("data-testid")).toBe("mark-x");
    expect(mark.getAttribute("data-analytics-id")).toBe("42");
    expect(mark.hasAttribute("datatestid")).toBe(false);
    expect(mark.getAttribute("role")).toBe("img");
    /* id / tabindex 属于宿主：内层不再出现第二个键盘停点或重复 id */
    expect(mark.id).toBe("");
    expect(mark.hasAttribute("tabindex")).toBe(false);
    expect(document.querySelectorAll("[id='pm-native']")).toHaveLength(1);
  });
});
