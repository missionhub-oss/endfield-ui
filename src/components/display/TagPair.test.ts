/*
 * TagPair 的行为与样式契约。
 *
 * 样式断言读 SFC 源码：vitest 默认 css: false，jsdom 里拿不到组件样式。
 * 根布局的 0 特异性与原生宿主盒这两条是外部覆盖能力的关键，需要在源码层锁定。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import TagPair from "./TagPair.vue";
import source from "./TagPair.vue?raw";

const style = source.slice(
  source.indexOf("<style"),
  source.lastIndexOf("</style>"),
);

function declarations(selector: string) {
  const start = style.indexOf(`${selector} {`);
  expect(start, `样式缺少 ${selector}`).toBeGreaterThanOrEqual(0);
  const open = style.indexOf("{", start);
  const close = style.indexOf("}", open);
  return style.slice(open + 1, close);
}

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

  it("size 透传给两半，默认 md", async () => {
    const wrapper = mount(TagPair, {
      props: { name: "阵营", value: "罗德岛" },
    });
    expect(wrapper.findAll(".ef-tag--md")).toHaveLength(2);

    await wrapper.setProps({ size: "sm" });
    expect(wrapper.findAll(".ef-tag--sm")).toHaveLength(2);
    expect(wrapper.findAll(".ef-tag--md")).toHaveLength(0);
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

  it("name / value 接受数字，按原样显示", () => {
    const wrapper = mount(TagPair, {
      props: { name: 12, value: 34 },
    });
    expect(wrapper.findAll(".ef-tag")[0]!.text()).toBe("12");
    expect(wrapper.findAll(".ef-tag")[1]!.text()).toBe("34");
  });

  it("两半都空时开发期提示一次", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mount(TagPair);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("[TagPair]"));
    warn.mockRestore();
  });

  it("只缺一半时提示缺的那一半", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mount(TagPair, { props: { name: "阵营" } });
    await new Promise((resolve) => setTimeout(resolve, 0));
    const message = warn.mock.calls.at(0)?.[0] as string;
    expect(message).toContain('"value"');
    expect(message).not.toContain('"name"');
    warn.mockRestore();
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

  it("运行时 props 没有被类型层拖丢", () => {
    /* 同 Tag：运行时类型只要 extends 了带自有字段的导入接口，props 就会整份消失 */
    const runtime = (TagPair as unknown as { props?: Record<string, unknown> }).props;
    expect(Object.keys(runtime ?? {})).toEqual([
      "name",
      "value",
      "emphasis",
      "size",
    ]);
  });

  it("根布局保持零特异性，原生宿主盒补 inline-flex", () => {
    /* 参考用 cn() 把 inline-flex / shrink-0 放在最前：外部单类能改 display / shrink */
    expect(style).toContain(":where(.ef-tag-pair)");
    expect(declarations(":where(.ef-tag-pair)")).toMatch(/display:\s*inline-flex;/);
    expect(declarations(":where(.ef-tag-pair)")).toMatch(/flex-shrink:\s*0;/);

    /* 原生入口的宿主由元素选择器兜底，24px 行盒不会把标签上下各挤出 1px */
    expect(style).toContain(":global(:where(ef-tag-pair))");
    expect(declarations(":global(:where(ef-tag-pair))")).toMatch(
      /display:\s*inline-flex;/,
    );
    expect(declarations(":global(:where(ef-tag-pair))")).toMatch(
      /flex-shrink:\s*0;/,
    );
  });
});
