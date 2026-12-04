/*
 * Term 的行为测试：strong 语义、色调标记、图标对读屏隐藏。
 */
import { mount } from "@vue/test-utils";
import { h } from "vue";
import { describe, expect, it } from "vitest";
import Term from "./Term.vue";

describe("Term", () => {
  it("是一个加粗并着色的 strong，默认 accent", () => {
    const wrapper = mount(Term, { slots: { default: "120%" } });
    expect(wrapper.element.tagName).toBe("STRONG");
    expect(wrapper.attributes("data-tone")).toBe("accent");
    expect(wrapper.text()).toBe("120%");
  });

  it("色调用 data-tone 交给样式层", () => {
    const wrapper = mount(Term, {
      props: { tone: "danger" },
      slots: { default: "灼烧" },
    });
    expect(wrapper.attributes("data-tone")).toBe("danger");
  });

  it("图标对读屏隐藏，文字照常读出来", () => {
    const wrapper = mount(Term, {
      props: { tone: "warning" },
      slots: {
        default: () => "过载",
        icon: () => h("svg", { "data-testid": "icon" }),
      },
    });
    expect(wrapper.get('[data-testid="icon"]').element.parentElement?.getAttribute(
      "aria-hidden",
    )).toBe("true");
    expect(wrapper.text()).toContain("过载");
  });
});
