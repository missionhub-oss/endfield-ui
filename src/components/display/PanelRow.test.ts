/*
 * PanelRow 的行为测试：结构、插槽优先级、原生属性、原生入口的末行判定，
 * 以及默认样式可被单类覆盖、分隔线不会被 reset 抹掉的级联契约。
 * 视觉由演示页与像素审查负责；这里只锁结构、类型和会被构建顺序影响的声明。
 */
import { mount } from "@vue/test-utils";
import { compileStyle } from "vue/compiler-sfc";
import { defineCustomElement, h, nextTick } from "vue";
import { describe, expect, it } from "vitest";
import type { PanelRowProps } from "../../types/props";
import PanelRow from "./PanelRow.vue";
import PanelRows from "./PanelRows.vue";

/* css: false 时样式不进 DOM，级联契约直接锁在 SFC 上 */
import source from "./PanelRow.vue?raw";

const style = source.slice(
  source.indexOf("<style"),
  source.lastIndexOf("</style>"),
);

/** 把源码里的一条规则按 scoped 编译，返回选择器和声明体。 */
function compileRule(ruleSource: string) {
  const { code, errors } = compileStyle({
    source: ruleSource,
    filename: "PanelRow.vue",
    id: "data-v-row-test",
    scoped: true,
  });
  expect(errors).toEqual([]);
  const match = code.match(/^([^\n{}]+)\{\s*([^}]*)\}/m);
  expect(match).not.toBeNull();
  return { selector: match![1]!.trim(), body: match![2]! };
}

/** 原生自定义元素升级和插槽渲染是异步的，等几个微任务周期。 */
async function settle() {
  for (let i = 0; i < 8; i++) {
    await nextTick();
    await Promise.resolve();
  }
}

describe("PanelRow", () => {
  it("输出 div > dt + dd，标签用 label 属性", () => {
    const wrapper = mount(PanelRow, {
      props: { label: "生命值" },
      slots: { default: () => "5,495" },
    });
    expect(wrapper.element.tagName).toBe("DIV");
    expect(wrapper.classes()).toContain("ef-panel-row");
    expect(wrapper.get("dt").text()).toBe("生命值");
    expect(wrapper.get("dd").text()).toBe("5,495");
  });

  it("运行时 props 真的注册了 label，拆类型层没有把声明丢掉", () => {
    // 接口体里若直接放自有字段再 extends 导入类型，compiler-sfc 会丢掉整份
    // 运行时 props；这里直接看组件选项，防止以后改回去。
    const runtime = (PanelRow as { props?: Record<string, { default?: unknown }> })
      .props;
    expect(Object.keys(runtime ?? {})).toContain("label");
    expect(runtime?.label?.default).toBe("");
  });

  it("#label 插槽优先于 label 属性", () => {
    const wrapper = mount(PanelRow, {
      props: { label: "旧标签" },
      slots: {
        label: () => h("span", { class: "custom" }, "攻击力"),
        default: () => "312",
      },
    });
    expect(wrapper.get("dt .custom").text()).toBe("攻击力");
    expect(wrapper.get("dt").text()).not.toContain("旧标签");
  });

  it("原生属性、class 与 style 落到根节点", () => {
    const wrapper = mount(PanelRow, {
      props: { label: "采样点" },
      attrs: {
        id: "row-sample",
        role: "group",
        "aria-label": "采样点",
        "data-testid": "row-sample",
        class: "tight",
        style: "padding-block: 0",
      },
      slots: { default: () => "128" },
    });
    expect(wrapper.attributes("id")).toBe("row-sample");
    expect(wrapper.attributes("role")).toBe("group");
    expect(wrapper.attributes("aria-label")).toBe("采样点");
    expect(wrapper.attributes("data-testid")).toBe("row-sample");
    expect(wrapper.classes()).toContain("tight");
    expect(wrapper.attributes("style")).toContain("padding-block: 0");
  });

  it("公开 Props 类型包含原生 div 属性与 data-*", () => {
    // PanelRowProps / $props 漏掉原生属性时，这几句无法通过类型检查。
    const props = {
      label: "采样点",
      id: "row-sample",
      role: "group",
      "aria-label": "采样点",
      "data-testid": "row-sample",
      "data-state": "open",
    } satisfies PanelRowProps;
    const instanceProps = {
      id: "row-sample",
      role: "group",
      "aria-label": "采样点",
      "data-testid": "row-sample",
    } satisfies InstanceType<typeof PanelRow>["$props"];
    expect(props.id).toBe(instanceProps.id);
  });

  it("布局与间距是 0 特异性，分隔线保留非零特异性", () => {
    const layoutRule = style.match(/:where\(\.ef-panel-row\)\s*\{[^}]*\}/)?.[0];
    expect(layoutRule).toBeDefined();
    const layout = compileRule(layoutRule!);
    // 参考的 flex / baseline / 16px gap / 10px 纵向内边距可以被子类直接替换
    expect(layout.selector).toMatch(/^:where\(\.ef-panel-row\[data-v-[\w-]+\]\)$/);
    expect(layout.body).toContain("display: flex");
    expect(layout.body).toContain("align-items: baseline");
    expect(layout.body).toContain("justify-content: space-between");
    expect(layout.body).toContain("gap: 1rem");
    expect(layout.body).toContain("padding-block: 0.625rem");

    const borderRule = style.match(/:global\(\.ef-panel-row\)\s*\{[^}]*\}/)?.[0];
    expect(borderRule).toBeDefined();
    const border = compileRule(borderRule!);
    // 构建产物里 reset 的 `* { border: 0 solid }` 晚于组件样式；
    // 边框若落进 :where（0 特异性）会被清掉，必须留在单类上。
    expect(border.selector).toBe(".ef-panel-row");
    expect(border.body).toContain(
      "border-bottom: var(--ef-panel-row-border, 1px solid var(--ef-line))",
    );
    expect(style).not.toMatch(/:where\(\.ef-panel-row\)[^{]*\{[^}]*border/);
  });

  it("最后一行去线，原生入口按宿主位置补回行间线", () => {
    expect(style).toContain(":global(.ef-panel-row:last-child)");
    expect(style).toMatch(
      /:global\(ef-panel-row:not\(:last-child\) > \.ef-panel-row\)/,
    );
    // 不能靠宿主里的根 div 判断末行：每个宿主内部它都是 :last-child。
    expect(style).not.toMatch(
      /:global\(ef-panel-row:last-child\)\s*>\s*\.ef-panel-row/,
    );
  });

  it("原生入口：三行的宿主都在 dl 里，行间线规则命中前两行", async () => {
    /* 每个测试文件独立 jsdom，可以放心用真实的元素名 */
    if (!customElements.get("ef-panel-rows")) {
      customElements.define(
        "ef-panel-rows",
        defineCustomElement(PanelRows, { shadowRoot: false }),
      );
    }
    if (!customElements.get("ef-panel-row")) {
      customElements.define(
        "ef-panel-row",
        defineCustomElement(PanelRow, { shadowRoot: false }),
      );
    }

    const host = document.createElement("ef-panel-rows");
    for (const [label, value] of [
      ["采样点", "128"],
      ["已完成", "96"],
      ["最近更新", "2026.10.08"],
    ]) {
      const row = document.createElement("ef-panel-row");
      row.setAttribute("label", label!);
      row.textContent = value!;
      host.append(row);
    }
    document.body.append(host);
    await settle();

    try {
      const dl = host.querySelector("dl.ef-panel-rows")!;
      const hosts = Array.from(dl.children);
      expect(hosts.map((child) => child.tagName)).toEqual([
        "EF-PANEL-ROW",
        "EF-PANEL-ROW",
        "EF-PANEL-ROW",
      ]);
      // 每个宿主里只有一个根 div，它永远是宿主内的 :last-child；
      // 组件的行间规则改用宿主自身的位置，才能只留下最后一条线。
      const matched = Array.from(
        host.querySelectorAll(
          "ef-panel-row:not(:last-child) > .ef-panel-row",
        ),
      );
      expect(matched).toHaveLength(2);
      expect(matched[0]!.parentElement).toBe(hosts[0]);
      expect(matched[1]!.parentElement).toBe(hosts[1]);
    } finally {
      host.remove();
      await settle();
    }
  });
});
