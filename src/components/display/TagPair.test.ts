import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import TagPair from "./TagPair.vue";

describe("TagPair", () => {
  it("默认“名”反色、“值”浅灰，两半之间没有空白节点", () => {
    const wrapper = mount(TagPair, {
      props: { name: "阵营", value: "罗德岛" },
    });
    const tags = wrapper.findAll(".ef-tag");
    expect(tags).toHaveLength(2);
    expect(tags[0]!.classes()).toContain("ef-tag--inverse");
    expect(tags[1]!.classes()).toContain("ef-tag--muted");

    const el = wrapper.element as Element;
    const textNodes = Array.from(el.childNodes).filter(
      (node) => node.nodeType === Node.TEXT_NODE,
    );
    expect(textNodes).toHaveLength(0);
  });

  it("emphasis 时“名”用黄底", () => {
    const wrapper = mount(TagPair, {
      props: { name: "编号", value: "A-042", emphasis: true },
    });
    const tags = wrapper.findAll(".ef-tag");
    expect(tags).toHaveLength(2);
    expect(tags[0]!.classes()).toContain("ef-tag--accent");
    expect(tags[1]!.classes()).toContain("ef-tag--muted");
  });

  it("name / value 插槽优先，可放图标和局部强调", () => {
    const wrapper = mount(TagPair, {
      props: { name: "旧名", value: "旧值" },
      slots: {
        name: '<span class="slot-name"><svg data-icon="lock"></svg>新名</span>',
        value: '<strong class="slot-value">新值</strong>',
      },
    });
    const tags = wrapper.findAll(".ef-tag");
    expect(tags[0]!.find(".slot-name").exists()).toBe(true);
    expect(tags[0]!.find("svg[data-icon]").exists()).toBe(true);
    expect(tags[1]!.find("strong.slot-value").text()).toBe("新值");
    expect(wrapper.text()).not.toContain("旧名");
    expect(wrapper.text()).not.toContain("旧值");
  });

  it("原生属性落到根 span", () => {
    const wrapper = mount(TagPair, {
      props: { name: "阵营", value: "罗德岛" },
      attrs: {
        id: "pair-1",
        "aria-label": "阵营：罗德岛",
        "data-testid": "pair",
      },
    });
    expect(wrapper.attributes("id")).toBe("pair-1");
    expect(wrapper.attributes("aria-label")).toBe("阵营：罗德岛");
    expect(wrapper.attributes("data-testid")).toBe("pair");
  });
});
