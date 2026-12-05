/*
 * DataRowList 的容器测试：画布属性透传、列头插槽、列模板与 24/32rem 断点规则。
 *
 * jsdom 不做布局，列宽和左右边界仍由浏览器检查确认；这里锁定生成列模板的
 * DOM 契约和 SFC 里的容器查询声明，防止断点或 subgrid 被悄悄删掉。
 */
import { mount } from "@vue/test-utils";
import { defineCustomElement, h, nextTick } from "vue";
import { describe, expect, it } from "vitest";
import DataRow from "./DataRow.vue";
import DataRowList from "./DataRowList.vue";
import { hostStyleText, withHostBridge } from "../../web-host";/* css: false 时样式不进 DOM，直接锁定 SFC 里的排版声明 */
import source from "./DataRowList.vue?raw";

const columns = {
  name: "项目",
  trend: "走势",
  value: "当前",
  reference: "理论",
};

describe("DataRowList", () => {
  it("class、data-* 和原生属性都落在画布根元素", () => {
    const wrapper = mount(DataRowList, {
      props: { label: "本周收支", columns },
      attrs: {
        class: "p-0 bg-transparent",
        "data-testid": "canvas",
        id: "ledger",
      },
      slots: { default: () => h(DataRow, { name: "钢材", value: "+128" }) },
    });

    expect(wrapper.classes()).toContain("ef-data-rows");
    expect(wrapper.classes()).toContain("p-0");
    expect(wrapper.classes()).toContain("bg-transparent");
    expect(wrapper.attributes("data-testid")).toBe("canvas");
    expect(wrapper.attributes("id")).toBe("ledger");
    expect(
      wrapper.get('[role="table"]').attributes("data-testid"),
    ).toBeUndefined();
  });

  it("画布的 padding / 背景 / 正文色都在 :where 里，使用方的 class 能盖过来", () => {
    expect(source).toMatch(
      /:where\(\.ef-data-rows\)\s*\{[^}]*padding:\s*0\.75rem[^}]*background:\s*var\(--ef-surface-sunken\)/,
    );
    /* 正文色也在 :where：text-red 这类 0,1,0 的类能覆盖 */
    expect(source).toMatch(
      /:where\(\.ef-data-rows\)\s*\{[^}]*color:\s*var\(--ef-ink\)/,
    );
    // 根上不再留任何属性规则：padding / 背景 / 行高 / 容器类型都能被 class 覆盖
    expect(source).not.toMatch(/\.ef-data-rows\s*\{/);
    expect(source).toMatch(
      /:where\(\.ef-data-rows\)\s*\{[^}]*container-type:\s*inline-size/,
    );
  });

  it("列头顺序与 columns 一致，表格带收列用的 has-* 标记", () => {
    const wrapper = mount(DataRowList, {
      props: { label: "本周收支", columns },
      slots: {
        default: () =>
          h(DataRow, { name: "钢材", value: "+128", reference: "+140" }),
      },
    });
    const table = wrapper.get('[role="table"]');

    expect(table.attributes("aria-label")).toBe("本周收支");
    expect(table.classes()).toContain("has-trend");
    expect(table.classes()).toContain("has-reference");
    expect(
      wrapper.findAll('[role="columnheader"]').map((header) => header.text()),
    ).toEqual(["项目", "走势", "当前", "理论"]);
    expect(
      wrapper.get(".ef-data-rows__header-cell.is-value").classes(),
    ).toContain("is-value");
    expect(
      wrapper.get(".ef-data-rows__header-cell.is-reference").classes(),
    ).toContain("is-reference");
  });

  it("列头插槽可以放图标和组合内容，并且优先于 columns 的文字", () => {
    const wrapper = mount(DataRowList, {
      props: { label: "本周收支", columns },
      slots: {
        default: () => h(DataRow, { name: "钢材", value: "+128" }),
        name: () => [
          h("svg", { "data-icon": "box", "aria-hidden": "true" }),
          "材料",
        ],
        value: () => [
          h("span", "当前"),
          h("span", { "data-unit": "t" }, " 吨"),
        ],
      },
    });
    const headers = wrapper.findAll('[role="columnheader"]');

    expect(headers[0]!.find('[data-icon="box"]').exists()).toBe(true);
    expect(headers[0]!.text()).toBe("材料");
    expect(headers[0]!.text()).not.toContain("项目");
    expect(headers[2]!.find('[data-unit="t"]').exists()).toBe(true);
    expect(headers[2]!.text()).toContain("当前");
    expect(headers[2]!.text()).toContain("吨");

    // 富内容也放在里层，截断和省略号不会连短竖线一起裁掉
    for (const header of headers) {
      expect(header.element.firstElementChild?.tagName).toBe("SPAN");
    }
  });

  it("没有走势 / 参考值时列头和数据行一起少一列", () => {
    const wrapper = mount(DataRowList, {
      props: { label: "库存", columns: { name: "物资", value: "库存" } },
      slots: {
        default: () => h(DataRow, { name: "钢材", value: "1,280" }),
        // 插槽只换内容，不会把 columns 里没有的列变出来
        trend: () => "走势",
        reference: () => "理论",
      },
    });
    const table = wrapper.get('[role="table"]');

    expect(table.classes()).not.toContain("has-trend");
    expect(table.classes()).not.toContain("has-reference");
    expect(
      wrapper.findAll('[role="columnheader"]').map((header) => header.text()),
    ).toEqual(["物资", "库存"]);
    expect(wrapper.findAll('[role="rowheader"]')).toHaveLength(1);
    expect(wrapper.findAll('[role="cell"]')).toHaveLength(1);
  });

  it("列头和每一行都是表里的直接子元素，共用同一组 subgrid 列", () => {
    const wrapper = mount(DataRowList, {
      props: { label: "本周收支", columns },
      slots: {
        default: () =>
          h(DataRow, { name: "钢材", value: "+128", reference: "+140" }),
      },
    });
    const table = wrapper.get('[role="table"]');

    expect(table.element.children).toHaveLength(2);
    expect(table.element.children[0]?.getAttribute("role")).toBe("row");
    expect(table.element.children[1]?.getAttribute("role")).toBe("row");
    expect(source).toMatch(
      /\.ef-data-rows__header\s*\{[^}]*grid-column:\s*1 \/ -1[^}]*grid-template-columns:\s*subgrid/,
    );
  });

  it("列头文字可截断，值列仍然右对齐", () => {
    expect(source).toMatch(
      /\.ef-data-rows__header-cell\s*\{[^}]*min-width:\s*0/,
    );
    expect(source).toMatch(
      /> span\s*\{[^}]*overflow:\s*hidden[^}]*text-overflow:\s*ellipsis[^}]*white-space:\s*nowrap/,
    );
    expect(source).toMatch(
      /&\.is-value,\s*&\.is-reference\s*\{\s*text-align:\s*right/,
    );
    /* 行高 1.25 落在列头（text-xs），不再由画布固定 */
    expect(source).toMatch(
      /\.ef-data-rows__header\s*\{[^}]*font-size:\s*var\(--ef-text-xs\)[^}]*line-height:\s*var\(--ef-text-xs--line-height\)/,
    );
  });

  it("columns 可以传节点，模板里不会变成字符串", () => {
    const wrapper = mount(DataRowList, {
      props: {
        label: "本周收支",
        columns: {
          name: h("span", { "data-icon": "box" }, "项目"),
          value: h("span", { "data-unit": "t" }, "当前"),
        },
      },
      slots: {
        default: () => h(DataRow, { name: "钢材", value: "+128" }),
      },
    });
    const headers = wrapper.findAll('[role="columnheader"]');
    expect(headers[0]!.find('[data-icon="box"]').text()).toBe("项目");
    expect(headers[1]!.find('[data-unit="t"]').text()).toBe("当前");
    expect(headers[0]!.text()).not.toContain("[object Object]");
  });

  it("24rem 收参考值、32rem 收走势的容器查询还在", () => {
    expect(source).toMatch(
      /\.ef-data-rows__header-cell\.is-trend,\s*\.ef-data-rows__header-cell\.is-reference\s*\{\s*display:\s*none/,
    );

    expect(source).toMatch(
      /@container \(min-width: 24rem\)\s*\{[\s\S]*?\.ef-data-rows__table\.has-reference\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1fr\) auto auto/,
    );
    expect(source).toMatch(
      /@container \(min-width: 24rem\)\s*\{[\s\S]*?\.ef-data-rows__header-cell\.is-reference\s*\{\s*display:\s*block/,
    );

    expect(source).toMatch(
      /@container \(min-width: 32rem\)\s*\{[\s\S]*?\.ef-data-rows__table\.has-trend\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1\.2fr\)/,
    );
    expect(source).toMatch(
      /\.ef-data-rows__table\.has-trend\.has-reference\s*\{\s*grid-template-columns:\s*minmax\(0, 1\.2fr\) minmax\(0, 1fr\) auto auto/,
    );
    expect(source).toMatch(
      /@container \(min-width: 32rem\)\s*\{[\s\S]*?\.ef-data-rows__header-cell\.is-trend\s*\{\s*display:\s*block/,
    );
  });

  it("原生宿主没有 web-host 样式时也是块级；装了宿主样式由 web-host 统一给", () => {
    expect(source).toMatch(
      /:global\(:where\(ef-data-row-list\)\)\s*\{\s*display:\s*block/,
    );
    expect(hostStyleText("ef")).toContain("ef-data-row-list { display: block; }");
  });

  it("原生组合：行宿主落在表格里，宿主样式是 contents，列布局跨 app 传进", async () => {
    const listTag = "ef-data-row-list-test-native";
    const rowTag = "ef-data-row-test-native";
    if (!customElements.get(listTag)) {
      customElements.define(
        listTag,
        withHostBridge(defineCustomElement(DataRowList, { shadowRoot: false })),
      );
    }
    if (!customElements.get(rowTag)) {
      customElements.define(
        rowTag,
        withHostBridge(defineCustomElement(DataRow, { shadowRoot: false })),
      );
    }

    /* 升级前不设 columns：原生元素会先渲染一次，缺省不能抛错 */
    const stage = document.createElement("div");
    stage.innerHTML = `<${listTag} label="本周收支"><${rowTag} name="钢材" value="+128" reference="+140"></${rowTag}></${listTag}>`;
    const list = stage.firstElementChild as HTMLElement & {
      columns?: unknown;
    };
    const row = list.querySelector(rowTag) as HTMLElement & {
      series: readonly number[];
    };
    row.series = [42, 58, 51, 77];
    document.body.append(stage);
    for (let i = 0; i < 3; i++) await nextTick();

    /* 缺省两列空表头，不抛错 */
    expect(list.querySelectorAll('[role="columnheader"]')).toHaveLength(2);

    /* property 后到：补成四列 */
    list.columns = {
      name: "项目",
      trend: "走势",
      value: "当前",
      reference: "理论",
    };
    for (let i = 0; i < 3; i++) await nextTick();
    expect(list.querySelectorAll('[role="columnheader"]')).toHaveLength(4);

    const table = list.querySelector('[role="table"]')!;
    /* 宿主是表格的直接子项，不使用 slot 时也能被认领 */
    expect(row.parentElement).toBe(table);
    expect(list.querySelector(".ef-data-rows")!.contains(row)).toBe(true);
    /* 装了宿主样式：结构件不生成盒子，内层行根直接成为网格项 */
    expect(hostStyleText("ef")).toContain("ef-data-row { display: contents; }");

    const cells = row.querySelectorAll('[role="cell"]');
    expect(cells).toHaveLength(3);
    expect(row.querySelector(".ef-data-row__spark")).not.toBeNull();

    stage.remove();
    for (let i = 0; i < 3; i++) await nextTick();
  });
});
