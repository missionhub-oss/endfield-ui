/*
 * Kbd 的行为测试：语义元素、两档尺寸、属性透传，以及公开类型和原生宿主的样式契约。
 * 视觉由演示页与像素审查负责；这里只保证结构、类型和会被构建顺序影响的声明不退化。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import type { KbdProps } from "../../types/props";
import Kbd, { type KbdSize } from "./Kbd.vue";
import source from "./Kbd.vue?raw";
import demoSource from "./Kbd.demo.vue?raw";

describe("Kbd", () => {
  it("渲染成 <kbd>，默认 sm", () => {
    const wrapper = mount(Kbd, { slots: { default: "F" } });
    expect(wrapper.element.tagName).toBe("KBD");
    expect(wrapper.classes()).toContain("ef-kbd--sm");
  });

  it("两档尺寸", () => {
    const wrapper = mount(Kbd, {
      props: { size: "md" },
      slots: { default: "F" },
    });
    expect(wrapper.classes()).toContain("ef-kbd--md");
  });

  it("其余属性落在 <kbd> 上", () => {
    const wrapper = mount(Kbd, {
      slots: { default: "Enter" },
      attrs: { class: "ml-2", title: "确认", "aria-label": "确认键" },
    });
    expect(wrapper.classes()).toContain("ml-2");
    expect(wrapper.attributes("title")).toBe("确认");
    expect(wrapper.attributes("aria-label")).toBe("确认键");
  });

  it("公开 Props 类型包含原生 kbd 属性", () => {
    // KbdProps 漏掉原生属性时，下面两句无法通过类型检查。
    const props = {
      size: "md",
      id: "kbd-enter",
      title: "确认",
      "aria-label": "确认键",
      "data-testid": "kbd",
    } satisfies KbdProps;
    const instanceProps = {
      id: "kbd-enter",
      title: "确认",
      "aria-label": "确认键",
      "data-testid": "kbd",
    } satisfies InstanceType<typeof Kbd>["$props"];
    const size: KbdSize = props.size;
    expect(size).toBe("md");
    expect(props.id).toBe(instanceProps.id);
  });

  it("原生宿主的 ef-kbd 与键帽同高，不再被页面行高撑开", () => {
    // 宿主默认 inline 时会按行高撑出 24/32px 的行盒，把 20/24px 的键帽包在里面；
    // 宿主改成 inline-flex 并禁止收缩后，父级 flex 行量到的就是键帽本身的高度。
    expect(source).toMatch(
      /:global\(:where\(ef-kbd\)\)\s*\{[^}]*display:\s*inline-flex[^}]*flex-shrink:\s*0/,
    );
    // 键帽本体仍是 inline-flex，尺寸规则不变
    expect(source).toMatch(/:where\(\.ef-kbd\)\s*\{[^}]*display:\s*inline-flex/);
  });

  it("演示的组合键补上 text-sm 的 1.4 行高，尺寸两排之间是 1rem", () => {
    expect(demoSource).toMatch(
      /\.combination\s*\{[^}]*line-height:\s*var\(--ef-text-sm--line-height\)/,
    );
    expect(demoSource).toMatch(/\.sizes\s*\{\s*gap:\s*1rem/);
  });
});
