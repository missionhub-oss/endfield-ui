/*
 * ResourceChip 的行为测试：数量、图标底托、读屏说明与尺寸。
 * 图标分开测空槽、纯文本和元素三种情况。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { h } from "vue";
import ResourceChip from "./ResourceChip.vue";
/* css: false 时样式不进 DOM，直接锁定 SFC 里的排版声明 */
import source from "./ResourceChip.vue?raw";

describe("ResourceChip", () => {
  it("数量用技术字体与等宽数字", () => {
    const wrapper = mount(ResourceChip, {
      slots: { default: () => "1,280" },
    });
    expect(wrapper.get(".ef-resource-chip").text()).toContain("1,280");
    expect(source).toMatch(/font-family:\s*var\(--ef-font-tech\)/);
    expect(source).toMatch(/font-variant-numeric:\s*tabular-nums/);
  });

  it("渲染数量，有 label 时数字对读屏隐藏", () => {
    const wrapper = mount(ResourceChip, {
      props: { label: "燃料 1,280" },
      slots: { default: () => "1,280" },
    });
    expect(wrapper.text()).toContain("1,280");
    expect(wrapper.get(".ef-resource-chip__value").attributes("aria-hidden")).toBe("true");
    expect(wrapper.get(".ef-resource-chip__sr").text()).toBe("燃料 1,280");
  });

  it("没有 label 时数字正常读出来", () => {
    const wrapper = mount(ResourceChip, {
      slots: { default: () => "12,480" },
    });
    expect(wrapper.get(".ef-resource-chip__value").attributes("aria-hidden")).toBeUndefined();
    expect(wrapper.find(".ef-resource-chip__sr").exists()).toBe(false);
  });

  it("图标放进左端圆形底托", () => {
    const wrapper = mount(ResourceChip, {
      props: { label: "矿样 64" },
      slots: {
        default: () => "64",
        icon: () => h("svg", { "data-icon": "ore" }),
      },
    });
    expect(wrapper.get(".ef-resource-chip__icon").attributes("aria-hidden")).toBe("true");
    expect(wrapper.find("[data-icon='ore']").exists()).toBe(true);
    expect(wrapper.classes()).toContain("ef-resource-chip--with-icon");
  });

  it("没有图标插槽时不输出图标底托", () => {
    const wrapper = mount(ResourceChip, {
      slots: { default: () => "12,480" },
    });
    expect(wrapper.find(".ef-resource-chip__icon").exists()).toBe(false);
    expect(wrapper.classes()).not.toContain("ef-resource-chip--with-icon");
  });

  it("只有空白文本的图标插槽按空槽处理", () => {
    const wrapper = mount(ResourceChip, {
      slots: {
        default: () => "7",
        icon: () => "   ",
      },
    });
    expect(wrapper.find(".ef-resource-chip__icon").exists()).toBe(false);
    expect(wrapper.classes()).not.toContain("ef-resource-chip--with-icon");
  });

  it("纯文本图标可见并撑开底托", () => {
    const wrapper = mount(ResourceChip, {
      props: { label: "样本 42" },
      slots: {
        default: () => "42",
        icon: () => "◆",
      },
    });
    const icon = wrapper.get(".ef-resource-chip__icon");
    expect(icon.attributes("aria-hidden")).toBe("true");
    expect(icon.text()).toBe("◆");
    expect(wrapper.classes()).toContain("ef-resource-chip--with-icon");
  });

  it("有图标时左内边距收窄", () => {
    expect(source).toMatch(
      /\.ef-resource-chip--sm\.ef-resource-chip--with-icon[\s\S]*?padding-left:\s*0\.125rem/,
    );
    expect(source).toMatch(
      /\.ef-resource-chip--md\.ef-resource-chip--with-icon[\s\S]*?padding-left:\s*0\.25rem/,
    );
  });

  it("两档尺寸", () => {
    const small = mount(ResourceChip, {
      props: { size: "sm" },
      slots: { default: () => "1,280" },
    });
    expect(small.classes()).toContain("ef-resource-chip--sm");
    expect(small.attributes("data-size")).toBe("sm");
  });
});
