/*
 * EndfieldSplashScreen 行为测试：进度变量与读屏值、固定暗色、
 * 整页锁定、无过渡环境下的退场回调、自定义标志/标语、插槽，
 * 以及 css:false 下用 SFC 源检查的噪点、none 变量与微标尺寸契约。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { flushPromises, mount } from "@vue/test-utils";
import { h } from "vue";
import { afterEach, describe, expect, it } from "vitest";
import EndfieldSplashScreen from "./EndfieldSplashScreen.vue";

/* vitest 配了 css:false，组件样式不会进 jsdom；直接读 SFC 的样式源做契约检查 */
const sfc = readFileSync(
  resolve(process.cwd(), "src/components/game/EndfieldSplashScreen.vue"),
  "utf8",
);
const style = sfc.slice(sfc.indexOf("<style"), sfc.lastIndexOf("</style>"));

afterEach(() => {
  document.documentElement.style.overflow = "";
  document.body.innerHTML = "";
});

describe("EndfieldSplashScreen", () => {
  it("进度写进两个 CSS 变量，读屏值取夹紧后的数", () => {
    const wrapper = mount(EndfieldSplashScreen, {
      props: { value: 33.6 },
      attachTo: document.body,
    });
    expect(wrapper.attributes("data-theme")).toBe("dark");
    expect(wrapper.element.style.getPropertyValue("--ef-splash-progress")).toBe("33.6");
    expect(wrapper.element.style.getPropertyValue("--ef-splash-percent")).toBe("34");
    expect(wrapper.get('[role="progressbar"]').attributes("aria-valuenow")).toBe("33.6");
    wrapper.unmount();
  });

  it("默认标语、状态字与原创标志都在", () => {
    const wrapper = mount(EndfieldSplashScreen, {
      props: { value: 10 },
      attachTo: document.body,
    });
    expect(wrapper.text()).toContain("OVER THE FRONTIER / INTO THE FRONT");
    expect(wrapper.text()).toContain("Updating...");
    expect(wrapper.get('.ef-splash__logo-mark').attributes("role")).toBe("img");
    wrapper.unmount();
  });

  it("整页模式锁滚动并收焦点；非整页模式不碰页面", async () => {
    const wrapper = mount(EndfieldSplashScreen, {
      props: { value: 10 },
      attachTo: document.body,
    });
    expect(wrapper.attributes("data-fullscreen")).toBe("true");
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(document.activeElement).toBe(wrapper.element);

    await wrapper.setProps({ fullscreen: false });
    expect(wrapper.attributes("data-fullscreen")).toBe("false");
    expect(document.documentElement.style.overflow).toBe("");
    wrapper.unmount();
  });

  it("open=false 在没有过渡的环境里当场卸载并各报一次回调", async () => {
    const wrapper = mount(EndfieldSplashScreen, {
      props: { value: 64 },
      attachTo: document.body,
    });
    await wrapper.setProps({ open: false });
    await flushPromises();
    expect(wrapper.find(".ef-splash").exists()).toBe(false);
    expect(wrapper.emitted("reveal")).toHaveLength(1);
    expect(wrapper.emitted("exited")).toHaveLength(1);
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("一开始就是关的不渲染，也不锁页面", () => {
    const wrapper = mount(EndfieldSplashScreen, {
      props: { open: false },
      attachTo: document.body,
    });
    expect(wrapper.find(".ef-splash").exists()).toBe(false);
    expect(document.documentElement.style.overflow).toBe("");
    wrapper.unmount();
  });

  it("标志、标语、状态字可以换，使用方类名保留", () => {
    const wrapper = mount(EndfieldSplashScreen, {
      props: {
        fullscreen: false,
        tagline: "前沿之外",
        status: "正在同步",
        logoAlt: "第七勘探队",
        class: "mine",
      },
      slots: {
        logo: () =>
          h("img", { src: "/mark.svg", alt: "第七勘探队", class: "own-logo" }),
      },
    });
    expect(wrapper.get(".own-logo").attributes("alt")).toBe("第七勘探队");
    expect(wrapper.text()).toContain("前沿之外");
    expect(wrapper.text()).toContain("正在同步");
    expect(wrapper.classes()).toContain("mine");
    wrapper.unmount();
  });

  it("不确定进度没有数字与 aria-valuenow", () => {
    const wrapper = mount(EndfieldSplashScreen, {
      props: { fullscreen: false },
    });
    expect(wrapper.get('[role="progressbar"]').attributes("aria-valuenow")).toBeUndefined();
    expect(wrapper.find(".ef-splash__percent").exists()).toBe(false);
    expect(wrapper.find(".ef-splash__indeterminate").exists()).toBe(true);
    wrapper.unmount();
  });

  it("#tagline / #status / #backdrop 插槽原样渲染", () => {
    const wrapper = mount(EndfieldSplashScreen, {
      props: { fullscreen: false },
      slots: {
        tagline: () => h("em", { class: "own-tagline" }, "自定标语"),
        status: () => h("b", { class: "own-status" }, "正在同步"),
        backdrop: () =>
          h("img", { src: "/scene.jpg", alt: "", class: "own-backdrop" }),
      },
    });
    expect(wrapper.get(".own-tagline").text()).toBe("自定标语");
    expect(wrapper.get(".own-status").text()).toBe("正在同步");
    expect(wrapper.get(".own-backdrop").attributes("src")).toBe("/scene.jpg");
    wrapper.unmount();
  });

  it("默认噪点保持旧的 0.16 × 0.16 叠加，换底图时整组撤掉", () => {
    // 旧实现外层 opacity 0.16 × 图内 0.16；合进图案后没有外层可乘，把乘积写进 SVG
    expect(style).toMatch(/opacity='\.0256'/);
    expect(style).toMatch(/background-blend-mode:[^;]*overlay/);
    // 噪点只能留在默认图案里，不能再叠一层伪元素，否则又会双重叠加
    expect(style).not.toMatch(/\.ef-splash__backdrop::after/);
    expect(style).toMatch(
      /\.ef-splash__backdrop:has\(>\s*\*\)\s*\{[^}]*background-image:\s*none/,
    );
  });

  it("变量写 none 时微标与三角标整块不画", () => {
    /*
     * display 直接吃变量：none 时整块隐藏；写图片时 display 的值无效，
     * 计算值回到初始的 inline，再由绝对定位块化，布局不变。
     */
    expect(style).toMatch(
      /\.ef-splash__deco\s*\{[^}]*display:\s*var\(--ef-game-splash-deco,\s*block\)/,
    );
    expect(style).toMatch(
      /\.ef-splash__deco-mark\s*\{[^}]*display:\s*var\(--ef-game-splash-mark,\s*block\)/,
    );

    // 竖排仍然只收三角标
    const portrait = style.slice(
      style.indexOf("@container (orientation: portrait)"),
    );
    expect(portrait).toMatch(/\.ef-splash__deco-mark\s*\{[^}]*display:\s*none/);
  });

  it("微标固定 4u，加号外框按官方 0.86u", () => {
    expect(style).toMatch(
      /\.ef-splash__deco\s*\{[^}]*height:\s*calc\(var\(--ef-game-splash-unit\)\s*\*\s*4\)/,
    );
    expect(style).not.toMatch(/\.ef-splash__deco\s*\{[^}]*min-height/);
    expect(style).toMatch(
      /\.ef-splash__deco-plus\s*\{[^}]*width:\s*calc\(var\(--ef-game-splash-unit\)\s*\*\s*0\.86\)/,
    );
    expect(style).toMatch(
      /\.ef-splash__deco-plus\s*\{[^}]*height:\s*calc\(var\(--ef-game-splash-unit\)\s*\*\s*0\.86\)/,
    );
  });

  it("总开关 off 撤掉底图、默认标志和微标图", () => {
    expect(style).toMatch(
      /\[data-ef-game-images="off"\] \.ef-splash__backdrop\s*\{[^}]*background-image:\s*none/,
    );
    expect(style).toMatch(
      /\[data-ef-game-images="off"\] \.ef-splash__logo-mark\s*\{[^}]*display:\s*none/,
    );
    expect(style).toMatch(
      /\[data-ef-game-images="off"\] \.ef-splash__deco-text::after\s*\{[^}]*content:\s*none/,
    );
  });
});
