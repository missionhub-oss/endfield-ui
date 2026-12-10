/*
 * Prose 的行为测试：HTML 属性渲染、默认插槽渲染与 lang 属性透传。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Prose from "./Prose.vue";

describe("Prose", () => {
  it("传入 html 时渲染消毒后的正文 HTML 并附带 lang", () => {
    const wrapper = mount(Prose, {
      props: {
        html: "<h2>章节标题</h2><p>正文段落</p>",
        lang: "zh-CN",
      },
    });
    const root = wrapper.get(".ef-prose");
    expect(root.attributes("lang")).toBe("zh-CN");
    expect(root.get("h2").text()).toBe("章节标题");
    expect(root.get("p").text()).toBe("正文段落");
  });

  it("未传 html 时渲染默认插槽内容", () => {
    const wrapper = mount(Prose, {
      props: { lang: "en" },
      slots: {
        default: "<h3>Slot heading</h3><p>Slot body</p>",
      },
    });
    const root = wrapper.get(".ef-prose");
    expect(root.attributes("lang")).toBe("en");
    expect(root.get("h3").text()).toBe("Slot heading");
    expect(root.get("p").text()).toBe("Slot body");
  });
});
