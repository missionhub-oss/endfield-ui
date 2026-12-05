/*
 * FilterChip 的行为测试：开关、受控、禁用、使用方拦截点击、原生属性透传、
 * 布尔属性归一、样式级联与高对比模式的样式规则。
 */
import { mount } from "@vue/test-utils";
import { compileStyle } from "vue/compiler-sfc";
import { describe, expect, it, vi } from "vitest";
import FilterChip from "./FilterChip.vue";
import type { FilterChipProps } from "./FilterChip.vue";
import chipSource from "./FilterChip.vue?raw";

/* css: false 时样式不进 jsdom，样式契约直接读 SFC 源码 */
const style = chipSource.slice(
  chipSource.indexOf("<style"),
  chipSource.lastIndexOf("</style>"),
);

/** 把一条规则按 scoped 编译，返回选择器与声明体。 */
function compileScopedRule(ruleSource: string) {
  const { code, errors } = compileStyle({
    source: ruleSource,
    filename: "FilterChip.vue",
    id: "data-v-chip-test",
    scoped: true,
  });
  expect(errors).toEqual([]);

  const match = code.match(/^([^\n{}]+)\{\s*([^}]*)\}/m);
  expect(match).not.toBeNull();
  return { selector: match![1]!.trim(), body: match![2]! };
}

describe("FilterChip", () => {
  it("运行时真的注册了自有 props", () => {
    /*
     * 回归：defineProps 的泛型一旦 extends 导入类型且接口体另有自有字段，
     * @vue/compiler-sfc 会整段丢掉运行时 props。这里从组件选项锁住。
     */
    const options = FilterChip as unknown as { props?: Record<string, unknown> };
    expect(options.props).toBeTypeOf("object");
    expect(Object.keys(options.props ?? {})).toEqual(
      expect.arrayContaining([
        "selected",
        "defaultSelected",
        "size",
        "disabled",
        "type",
      ]),
    );
  });

  it("是一个可以独立开关的按钮，连点两次回调依次收到 true / false", async () => {
    const wrapper = mount(FilterChip, { slots: { default: () => "新闻" } });
    const button = wrapper.get("button");
    expect(button.attributes("aria-pressed")).toBe("false");
    expect(button.attributes("data-selected")).toBeUndefined();

    await button.trigger("click");
    expect(button.attributes("aria-pressed")).toBe("true");
    expect(button.attributes("data-selected")).toBe("");
    expect(wrapper.emitted("update:selected")?.at(-1)).toEqual([true]);
    expect(wrapper.emitted("selectedChange")?.at(-1)).toEqual([true]);

    /* 取消选中的回调值单独断言：第二次点击的 false 走另一条分支 */
    await button.trigger("click");
    expect(button.attributes("aria-pressed")).toBe("false");
    expect(wrapper.emitted("update:selected")?.at(-1)).toEqual([false]);
    expect(wrapper.emitted("selectedChange")?.at(-1)).toEqual([false]);
  });

  it("defaultSelected 决定初始状态，再点关掉", async () => {
    const wrapper = mount(FilterChip, {
      props: { defaultSelected: true },
      slots: { default: () => "公告" },
    });
    const button = wrapper.get("button");
    expect(button.attributes("aria-pressed")).toBe("true");
    await button.trigger("click");
    expect(button.attributes("aria-pressed")).toBe("false");
    expect(wrapper.emitted("selectedChange")?.at(-1)).toEqual([false]);
  });

  it("受控：外部不更新时保持原状态", async () => {
    const wrapper = mount(FilterChip, {
      props: { selected: true },
      slots: { default: () => "维护" },
    });
    await wrapper.get("button").trigger("click");
    expect(wrapper.emitted("update:selected")?.at(-1)).toEqual([false]);
    expect(wrapper.get("button").attributes("aria-pressed")).toBe("true");
  });

  it("受控：父级把 emit 的值写回去，按钮跟着变", async () => {
    const wrapper = mount(FilterChip, {
      props: { selected: false },
      slots: { default: () => "公告" },
    });
    const button = wrapper.get("button");
    await button.trigger("click");
    expect(wrapper.emitted("selectedChange")?.at(-1)).toEqual([true]);

    await wrapper.setProps({ selected: true });
    expect(button.attributes("aria-pressed")).toBe("true");
    expect(button.attributes("data-selected")).toBe("");
  });

  it("字符串布尔按原生属性语义归一：selected=\"false\" 不是选中", () => {
    const off = mount(FilterChip, {
      props: { selected: "false" },
      slots: { default: () => "新闻" },
    });
    expect(off.get("button").attributes("aria-pressed")).toBe("false");

    /* 裸属性传进来是空串，语义为 true */
    const on = mount(FilterChip, {
      props: { defaultSelected: "" },
      slots: { default: () => "新闻" },
    });
    expect(on.get("button").attributes("aria-pressed")).toBe("true");
  });

  it("disabled=\"false\" 仍可点击，disabled=\"true\" 才禁用", async () => {
    const enabled = mount(FilterChip, {
      props: { disabled: "false" },
      slots: { default: () => "活动" },
    });
    expect(enabled.get("button").attributes("disabled")).toBeUndefined();
    await enabled.get("button").trigger("click");
    expect(enabled.emitted("selectedChange")?.at(-1)).toEqual([true]);

    const disabled = mount(FilterChip, {
      props: { disabled: "true" },
      slots: { default: () => "活动" },
    });
    expect(disabled.get("button").attributes("disabled")).toBeDefined();
    await disabled.get("button").trigger("click");
    expect(disabled.emitted("selectedChange")).toBeUndefined();
  });

  it("禁用后点击不改变状态", async () => {
    const wrapper = mount(FilterChip, {
      props: { disabled: true },
      slots: { default: () => "活动" },
    });
    const button = wrapper.get("button");
    expect(button.attributes("disabled")).toBeDefined();
    await button.trigger("click");
    expect(wrapper.emitted("update:selected")).toBeUndefined();
  });

  it("使用方在 click 里 preventDefault 时不翻转", async () => {
    const onClick = vi.fn((event: Event) => event.preventDefault());
    const wrapper = mount(FilterChip, {
      attrs: { onClick },
      slots: { default: () => "影像" },
    });
    await wrapper.get("button").trigger("click");
    expect(onClick).toHaveBeenCalled();
    expect(wrapper.emitted("update:selected")).toBeUndefined();
    expect(wrapper.get("button").attributes("aria-pressed")).toBe("false");
  });

  it("尺寸写在外壳上", () => {
    const wrapper = mount(FilterChip, {
      props: { size: "sm" },
      slots: { default: () => "小" },
    });
    expect(wrapper.classes()).toContain("ef-chip--sm");
  });

  it("原生 button 属性照常透传", () => {
    const wrapper = mount(FilterChip, {
      attrs: {
        form: "filters",
        name: "category",
        value: "news",
        "aria-label": "新闻筛选",
      },
      slots: { default: () => "新闻" },
    });
    const button = wrapper.get("button");
    expect(button.attributes("form")).toBe("filters");
    expect(button.attributes("name")).toBe("category");
    expect(button.attributes("value")).toBe("news");
    expect(button.attributes("aria-label")).toBe("新闻筛选");
  });

  it("公开 Props 类型包含原生 button 属性与 onSelectedChange", () => {
    // FilterChipProps / $props 漏掉 form / name / value / onSelectedChange 时，这几句无法通过类型检查。
    const props = {
      form: "filters",
      name: "category",
      value: "news",
      type: "submit",
      onSelectedChange: (selected: boolean) => selected,
    } satisfies FilterChipProps;
    const instanceProps = {
      form: "filters",
      name: "category",
      value: "news",
      disabled: "false",
    } satisfies InstanceType<typeof FilterChip>["$props"];
    expect(props.form).toBe(instanceProps.form);
    expect(props.onSelectedChange(true)).toBe(true);
  });

  it("启用态不用手型光标，悬停底色只给可悬停设备", () => {
    const base = style.match(/^\.ef-chip \{([^}]*)\}/m)?.[1] ?? "";
    expect(base).not.toContain("cursor: pointer");
    /* 指针停在 reset 的 button 默认值上，和参考的 Tailwind v4 preflight 一致 */
    expect(style).not.toMatch(/\.ef-chip\s*\{[^}]*cursor:\s*pointer/);

    const hover = style.match(
      /@media \(hover: hover\) \{\s*(\.ef-chip[^{]*:hover)\s*\{([^}]*)\}/,
    );
    expect(hover, "悬停规则必须包在 @media (hover: hover) 里").not.toBeNull();
    expect(hover![2]).toContain("background: color-mix");

    /* 规则外面不能再有一条裸的 :hover，否则触屏仍会粘住底色 */
    const outside = style.replace(/@media \(hover: hover\) \{[\s\S]*?\n\}\n/, "");
    expect(outside).not.toMatch(/:hover\s*\{/);
  });

  it("高对比模式的四组规则落在正确的选择器上", () => {
    const media = style.slice(style.indexOf("@media (forced-colors: active)"));
    expect(media).toContain("forced-color-adjust: none");

    const selected = compileScopedRule(
      media.match(/(\.ef-chip\.is-selected)\s*\{([^}]*)\}/)![0],
    );
    expect(selected.body).toContain("border-color: Highlight");
    expect(selected.body).toContain("background: Highlight");
    expect(selected.body).toContain("color: HighlightText");

    const selectedDisabled = compileScopedRule(
      media.match(/(\.ef-chip\.is-selected:disabled)\s*\{([^}]*)\}/)![0],
    );
    expect(selectedDisabled.body).toContain("border-color: GrayText");
    expect(selectedDisabled.body).toContain("background: GrayText");
    expect(selectedDisabled.body).toContain("color: Canvas");

    /* 未选的禁用只改字色，不能套上选中态的实心底 */
    const plainDisabled = compileScopedRule(
      media.match(/(\.ef-chip:disabled:not\(\.is-selected\))\s*\{([^}]*)\}/)![0],
    );
    expect(plainDisabled.body).toContain("color: GrayText");
    expect(plainDisabled.body).not.toContain("background");
  });
});
