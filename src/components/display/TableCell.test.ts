/*
 * TableCell 的行为测试：语义、对齐、表格上下文、reveal 容器、原生属性与跨列。
 * 视觉几何仍由演示页与浏览器检查负责；css:false 下读 SFC 样式源，
 * 锁住 reveal 透明度、冻结底色和展开行边框这些计算样式契约。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToString } from "@vue/server-renderer";
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { computed, createSSRApp, h } from "vue";
import Table from "./Table.vue";
import TableBody from "./TableBody.vue";
import TableCell from "./TableCell.vue";
import TableRow from "./TableRow.vue";
import { TableContextKey, type TableContext } from "./Table.vue";

const cellSfc = readFileSync(
  resolve(process.cwd(), "src/components/display/TableCell.vue"),
  "utf8",
);
const cellStyle = cellSfc.slice(
  cellSfc.indexOf("<style"),
  cellSfc.lastIndexOf("</style>"),
);
const rowSfc = readFileSync(
  resolve(process.cwd(), "src/components/display/TableRow.vue"),
  "utf8",
);
const rowStyle = rowSfc.slice(
  rowSfc.indexOf("<style"),
  rowSfc.lastIndexOf("</style>"),
);

/* 单独挂 TableCell 时给一份表格上下文；不传就用 Table.vue 的默认值 */
function tableContext(overrides: Partial<TableContext> = {}) {
  const context: TableContext = {
    headerVariant: overrides.headerVariant ?? "band",
    size: overrides.size ?? "md",
    sticky: overrides.sticky ?? false,
    stickyHeader: overrides.stickyHeader ?? false,
    ruled: overrides.ruled ?? false,
  };
  return {
    global: {
      provide: {
        [TableContextKey]: computed(() => context),
      },
    },
  };
}

describe("TableCell", () => {
  it("默认渲染 td；rowHeader 渲染 th[scope=row]，scope 可以被覆盖", () => {
    const cell = mount(TableCell, {
      slots: { default: () => "12" },
    });
    expect(cell.element.tagName).toBe("TD");
    expect(cell.attributes("scope")).toBeUndefined();

    const rowHeader = mount(TableCell, {
      props: { rowHeader: true },
      slots: { default: () => "TR-2041" },
    });
    expect(rowHeader.element.tagName).toBe("TH");
    expect(rowHeader.attributes("scope")).toBe("row");

    const overridden = mount(TableCell, {
      props: { rowHeader: true, scope: "rowgroup" },
      slots: { default: () => "分组" },
    });
    expect(overridden.attributes("scope")).toBe("rowgroup");
  });

  it("numeric 默认右对齐并加等宽类；align 显式指定时优先", () => {
    const numeric = mount(TableCell, {
      props: { numeric: true },
      slots: { default: () => "12" },
    });
    expect(numeric.classes()).toContain("ef-table__cell--numeric");
    expect(numeric.classes()).toContain("ef-table__cell--end");

    const centered = mount(TableCell, {
      props: { numeric: true, align: "center" },
      slots: { default: () => "12" },
    });
    expect(centered.classes()).toContain("ef-table__cell--center");
    expect(centered.classes()).not.toContain("ef-table__cell--end");
  });

  it("行高与冻结首列来自表格上下文", () => {
    const compact = mount(TableCell, {
      ...tableContext({ size: "sm", sticky: true }),
      slots: { default: () => "TR-2041" },
    });
    expect(compact.classes()).toContain("ef-table__cell--sm");
    expect(compact.classes()).toContain("ef-table__cell--sticky");

    const comfortable = mount(TableCell, {
      ...tableContext(),
      slots: { default: () => "TR-2041" },
    });
    expect(comfortable.classes()).toContain("ef-table__cell--md");
    expect(comfortable.classes()).not.toContain("ef-table__cell--sticky");
  });

  it("reveal 用一层容器包住行内操作；普通单元格不包", () => {
    const reveal = mount(TableCell, {
      props: { reveal: true },
      slots: {
        default: () => h("button", { type: "button" }, "复制"),
      },
    });
    const wrapper = reveal.get(".ef-table__reveal");
    expect(wrapper.find("button").text()).toBe("复制");

    const plain = mount(TableCell, {
      slots: { default: () => h("button", { type: "button" }, "复制") },
    });
    expect(plain.find(".ef-table__reveal").exists()).toBe(false);
    expect(plain.get("button").text()).toBe("复制");
  });

  it("reveal 平时透明；行悬停或键盘焦点进去才不透明", () => {
    expect(cellStyle).toMatch(
      /\.ef-table__reveal\s*\{[^}]*opacity:\s*var\(--ef-table-reveal,\s*1\);[^}]*transition:\s*opacity/s,
    );
    expect(rowStyle).toMatch(
      /@media\s*\(hover:\s*hover\)\s*\{\s*--ef-table-reveal:\s*0;\s*\}/s,
    );
    expect(rowStyle).toMatch(
      /&:hover,\s*&:focus-within\s*\{\s*--ef-table-reveal:\s*1;\s*\}/s,
    );
  });

  it("冻结首列铺不透明行底色；展开主行把下边线交给明细", () => {
    expect(cellStyle).toMatch(
      /&--sticky:first-child\s*\{[^}]*background:\s*var\(--row-bg,\s*var\(--table-surface,\s*var\(--ef-surface\)\)\)/s,
    );
    expect(rowStyle).toMatch(
      /\.ef-table__row\s*\{[^}]*--row-bg:\s*var\(--table-surface,\s*var\(--ef-surface\)\)/s,
    );
    expect(rowStyle).toMatch(
      /\.ef-table__row--joined\s*\{\s*--row-border:\s*transparent;\s*\}/s,
    );
    expect(rowStyle).toMatch(
      /\.ef-table__detail-cell\s*\{[^}]*border-bottom:\s*1px solid var\(--row-border,\s*var\(--ef-line\)\)/s,
    );
  });

  it("原生单元格属性透传；colSpan 让展开明细按正确列数通栏", () => {
    const cell = mount(TableCell, {
      attrs: {
        colspan: "2",
        rowspan: "2",
        headers: "batch",
        abbr: "批次",
      },
      slots: { default: () => "TR-2041" },
    });
    expect(cell.attributes("colspan")).toBe("2");
    expect(cell.attributes("rowspan")).toBe("2");
    expect(cell.attributes("headers")).toBe("batch");
    expect(cell.attributes("abbr")).toBe("批次");

    const camelCase = mount(TableCell, {
      props: { colSpan: 2 },
      slots: { default: () => "TR-2041" },
    });
    expect(camelCase.attributes("colspan")).toBe("2");

    const table = mount(Table, {
      props: { label: "跨列明细" },
      slots: {
        default: () =>
          h(TableBody, null, {
            default: () =>
              h(
                TableRow,
                { detail: "明细", defaultExpanded: true },
                {
                  default: () => [
                    h(TableCell, { rowHeader: true, colSpan: 2 }, {
                      default: () => "TR-2041",
                    }),
                    h(TableCell, null, { default: () => "滤芯" }),
                  ],
                },
              ),
          }),
      },
    });
    expect(table.get("tr[data-detail] td").attributes("colspan")).toBe("3");
    expect(table.get("tr.ef-table__row").classes()).toContain(
      "ef-table__row--joined",
    );
  });

  it("SSR 首帧按 colSpan、col-span 和小写 colspan 估算明细列数", async () => {
    const detailColspan = async (cellProps: Record<string, unknown>) => {
      const html = await renderToString(
        createSSRApp({
          render: () =>
            h(
              TableRow,
              { detail: "明细", defaultExpanded: true },
              {
                default: () => [
                  h(TableCell, { rowHeader: true, ...cellProps } as never, {
                    default: () => "TR-2041",
                  }),
                  h(TableCell, null, { default: () => "滤芯" }),
                ],
              },
            ),
        }),
      );
      return html
        .slice(html.indexOf("data-detail"))
        .match(/<td[^>]*colspan="(\d+)"/)?.[1];
    };

    expect(await detailColspan({ colSpan: 2 })).toBe("3");
    expect(await detailColspan({ "col-span": 2 })).toBe("3");
    expect(await detailColspan({ colspan: "2" })).toBe("3");
  });
});
