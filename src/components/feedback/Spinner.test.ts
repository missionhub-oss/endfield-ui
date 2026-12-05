import { mount } from "@vue/test-utils";
import { defineCustomElement, nextTick } from "vue";
import { describe, expect, it } from "vitest";
import type { SpinnerSize } from "./Spinner.vue";
import Spinner from "./Spinner.vue";
import source from "./Spinner.vue?raw";

/* 公开类型面：两档尺寸是命名导出，业务侧能单独 import */
const publicSize: SpinnerSize = "sm";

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

  it("使用方传同名 role / aria-hidden 也改不掉状态区语义", () => {
    const live = mount(Spinner, { attrs: { role: "presentation", "aria-live": "assertive" } });
    expect(live.attributes("role")).toBe("status");
    // 其余 aria 属性照常透传，只有固定语义不让
    expect(live.attributes("aria-live")).toBe("assertive");

    const bare = mount(Spinner, {
      props: { label: null },
      attrs: { "aria-hidden": "false" },
    });
    expect(bare.attributes("aria-hidden")).toBe("true");
  });

  it("装饰态也接住 fallthrough：id / data-* / 事件都落在根上", () => {
    const onClick = () => {};
    const wrapper = mount(Spinner, {
      props: { label: null },
      attrs: { id: "spin", "data-test": "spinner", onClick },
    });
    expect(wrapper.attributes("id")).toBe("spin");
    expect(wrapper.attributes("data-test")).toBe("spinner");
  });

  it("两档尺寸落到类名上", () => {
    const sm = mount(Spinner, { props: { size: publicSize } });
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

  it("固定语义写在 fallthrough 之后，不是靠模板属性顺序碰运气", () => {
    // 参考先 {...props} 再写 role / aria-hidden；模板里 rootAttrs 必须排在固定属性之前
    const bare = source.slice(source.indexOf("v-if=\"decorative\""));
    const ariaIndex = bare.indexOf('aria-hidden="true"');
    expect(bare.indexOf("v-bind=\"rootAttrs\"")).toBeLessThan(ariaIndex);
    const live = source.slice(source.indexOf('<span v-else'));
    expect(live.indexOf("v-bind=\"rootAttrs\"")).toBeLessThan(live.indexOf('role="status"'));
  });
});

describe("Spinner 原生入口", () => {
  /*
   * light DOM 自定义元素：宿主是用户写的 <ef-spinner>，模板只画它内部的根 span。
   * Vue 会把宿主属性 camelize 再传给内层，data-test 会变成非法的 datatest。
   */
  const tag = "ef-spinner-test";

  if (!customElements.get(tag)) {
    customElements.define(
      tag,
      defineCustomElement(Spinner as never, { shadowRoot: false }),
    );
  }

  async function settle() {
    for (let i = 0; i < 6; i++) {
      await nextTick();
      await Promise.resolve();
    }
  }

  it("宿主的 id 与 data-* 不被复制成非法属性，class 仍合到根上", async () => {
    const host = document.createElement(tag) as HTMLElement;
    host.setAttribute("id", "spin");
    host.setAttribute("data-test", "spinner");
    host.setAttribute("class", "size-2");
    document.body.appendChild(host);
    await settle();

    const root = host.querySelector<HTMLElement>(".ef-spinner");
    expect(root).not.toBeNull();
    expect(root!.getAttribute("id")).toBeNull();
    expect(root!.getAttribute("datatest")).toBeNull();
    expect(root!.classList.contains("size-2")).toBe(true);
    expect(host.getAttribute("data-test")).toBe("spinner");
    // 只留宿主这一个 id，getElementById 不会先命中外层
    expect(document.querySelectorAll("#spin")).toHaveLength(1);
    host.remove();
  });
});
