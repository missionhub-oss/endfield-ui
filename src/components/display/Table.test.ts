/*
 * Table 的行为测试：原生语义、排序、选中、展开、列数、属性落点。
 * 视觉由演示页与像素审查负责；这里只保证行为不退化。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";
import Table from "./Table.vue";
import TableBody from "./TableBody.vue";
import TableCell from "./TableCell.vue";
import TableExpander from "./TableExpander.vue";
import TableHead from "./TableHead.vue";
import TableHeaderCell from "./TableHeaderCell.vue";
import TableRow from "./TableRow.vue";

function head(cells: string[]) {
  return h(TableHead, null, {
    default: () =>
      h(TableRow, null, {
        default: () =>
          cells.map((text) => h(TableHeaderCell, null, { default: () => text })),
      }),
  });
}

function bodyRow(
  cells: { text: string; rowHeader?: boolean; numeric?: boolean }[],
  rowProps: Record<string, unknown> = {},
  rowSlots: Record<string, () => unknown> = {},
) {
  return h(TableBody, null, {
    default: () =>
      h(TableRow, rowProps, {
        ...rowSlots,
        default: () =>
          cells.map((cell) =>
            h(
              TableCell,
              { rowHeader: cell.rowHeader, numeric: cell.numeric },
              { default: () => cell.text },
            ),
          ),
      }),
  });
}

describe("Table", () => {
  it("是一个有名称的原生表格：列头 scope=col，行名 scope=row", () => {
    const wrapper = mount(Table, {
      props: { label: "运输批次" },
      slots: {
        default: () => [
          head(["批次", "件数"]),
          bodyRow([
            { text: "TR-2041", rowHeader: true },
            { text: "12", numeric: true },
          ]),
        ],
      },
    });

    const table = wrapper.get("table");
    expect(table.attributes("aria-label")).toBe("运输批次");
    expect(table.attributes("data-size")).toBe("md");

    const headers = wrapper.findAll("thead th");
    expect(headers).toHaveLength(2);
    expect(wrapper.get("thead").attributes("data-theme")).toBe("inverse");
    for (const header of headers) {
      expect(header.attributes("scope")).toBe("col");
    }

    const rowHeader = wrapper.get("tbody th");
    expect(rowHeader.attributes("scope")).toBe("row");
    expect(rowHeader.text()).toBe("TR-2041");
  });

  it("数字列右对齐、等宽；对齐也可以单独指定", () => {
    const wrapper = mount(Table, {
      props: { label: "运输批次" },
      slots: {
        default: () => [
          h(TableHead, null, {
            default: () =>
              h(TableRow, null, {
                default: () => [
                  h(TableHeaderCell, { numeric: true }, { default: () => "件数" }),
                  h(TableHeaderCell, { align: "center" }, { default: () => "状态" }),
                ],
              }),
          }),
          bodyRow([{ text: "12", numeric: true }]),
        ],
      },
    });

    const cell = wrapper.get("tbody td");
    expect(cell.classes()).toContain("ef-table__cell--numeric");
    expect(cell.classes()).toContain("ef-table__cell--end");
    expect(wrapper.findAll("thead th")[0]?.classes()).toContain("ef-table__header-cell--end");
    expect(wrapper.findAll("thead th")[1]?.classes()).toContain("ef-table__header-cell--center");
  });

  it("两种表头、两档行高、冻结首列与吸顶表头", () => {
    const wrapper = mount(Table, {
      props: {
        label: "运输批次",
        headerVariant: "muted",
        size: "sm",
        stickyFirstColumn: true,
        stickyHeader: true,
        ruled: true,
      },
      slots: {
        default: () => [
          head(["批次"]),
          bodyRow([{ text: "TR-2041", rowHeader: true }]),
        ],
      },
    });

    expect(wrapper.get("thead").attributes("data-theme")).toBeUndefined();
    const headerCell = wrapper.get("thead th");
    expect(headerCell.classes()).toContain("ef-table__header-cell--muted");
    expect(headerCell.classes()).toContain("ef-table__header-cell--sticky");
    expect(headerCell.classes()).toContain("ef-table__header-cell--sticky-head");

    const cell = wrapper.get("tbody .ef-table__cell");
    expect(cell.classes()).toContain("ef-table__cell--sm");
    expect(cell.classes()).toContain("ef-table__cell--sticky");
    expect(wrapper.get("tbody").classes()).toContain("ef-table__body--ruled");
  });

  it("className 给外面的滚动容器，其余属性给 table", () => {
    const wrapper = mount(Table, {
      props: { label: "运输批次" },
      attrs: { class: "demo-table", "data-testid": "table" },
      slots: {
        default: () => [head(["批次"]), bodyRow([{ text: "TR-2041" }])],
      },
    });

    expect(wrapper.classes()).toContain("demo-table");
    const table = wrapper.get('[data-testid="table"]');
    expect(table.element.tagName).toBe("TABLE");
    expect(wrapper.element.tagName).toBe("DIV");
  });

  it("排序：列名是按钮，点了告诉使用方下一个方向；aria-sort 只写在当前列", async () => {
    const onSort = vi.fn();
    const wrapper = mount(TableHeaderCell, {
      props: { sort: "ascending" },
      attrs: { onSort },
    });

    expect(wrapper.attributes("aria-sort")).toBe("ascending");
    await wrapper.get("button").trigger("click");
    expect(onSort).toHaveBeenCalledWith("descending");

    const unsorted = mount(TableHeaderCell, { attrs: { onSort } });
    expect(unsorted.attributes("aria-sort")).toBeUndefined();
    await unsorted.get("button").trigger("click");
    expect(onSort).toHaveBeenLastCalledWith("ascending");

    const plain = mount(TableHeaderCell);
    expect(plain.find("button").exists()).toBe(false);
  });

  it("排序的三角是装饰，不进列头的名称", () => {
    const wrapper = mount(TableHeaderCell, {
      props: { sort: "descending" },
      attrs: { onSort: () => {} },
    });
    const icon = wrapper.get("button svg");
    expect(icon.attributes("aria-hidden")).toBe("true");
  });

  it("选中行输出 aria-selected；表头的行不受影响", () => {
    const wrapper = mount(Table, {
      props: { label: "运输批次" },
      slots: {
        default: () => [
          head(["批次"]),
          bodyRow([{ text: "TR-2041", rowHeader: true }], { selected: true }),
        ],
      },
    });

    const [headerRow, bodyRowEl] = wrapper.findAll("tr");
    expect(headerRow?.attributes("aria-selected")).toBeUndefined();
    expect(bodyRowEl?.attributes("aria-selected")).toBe("true");
    expect(bodyRowEl?.attributes("data-selected")).toBe("");
  });

  it("行展开：展开钮说得清开没开；展开时多出一行通栏明细", async () => {
    const wrapper = mount(Table, {
      props: { label: "运输批次" },
      slots: {
        default: () => [
          head(["批次", "物资"]),
          h(TableBody, null, {
            default: () =>
              h(
                TableRow,
                { detail: "滤芯 12 件，分两箱" },
                {
                  default: () => [
                    h(TableCell, { rowHeader: true }, {
                      default: () =>
                        h(TableExpander, { label: "TR-2041 的明细" }),
                    }),
                    h(TableCell, null, { default: () => "滤芯" }),
                  ],
                },
              ),
          }),
        ],
      },
    });

    const toggle = wrapper.get("tbody button");
    expect(toggle.attributes("aria-expanded")).toBe("false");
    expect(toggle.attributes("aria-controls")).toBeUndefined();
    expect(wrapper.text()).not.toContain("滤芯 12 件");

    await toggle.trigger("click");
    expect(toggle.attributes("aria-expanded")).toBe("true");

    const detail = wrapper.get("tr[data-detail]");
    expect(toggle.attributes("aria-controls")).toBe(detail.attributes("id"));
    expect(detail.get("td").attributes("colspan")).toBe("2");
    expect(detail.text()).toContain("滤芯 12 件");
    expect(wrapper.find("tbody tr").attributes("data-expanded")).toBe("");
  });

  it("行展开：收起时状态当场变，明细走完收起才卸载", async () => {
    vi.useFakeTimers();
    try {
      const wrapper = mount(Table, {
        props: { label: "运输批次" },
        slots: {
          default: () => [
            head(["批次"]),
            h(TableBody, null, {
              default: () =>
                h(TableRow, { detail: "明细内容", defaultExpanded: true }, {
                  default: () => [
                    h(TableCell, null, {
                      default: () => h(TableExpander, { label: "明细开关" }),
                    }),
                  ],
                }),
            }),
          ],
        },
      });

      const toggle = wrapper.get("tbody button");
      expect(toggle.attributes("aria-expanded")).toBe("true");
      await toggle.trigger("click");
      expect(toggle.attributes("aria-expanded")).toBe("false");
      expect(wrapper.find("tr[data-detail]").exists()).toBe(true);
      expect(wrapper.find("tr[data-detail]").attributes("inert")).toBeDefined();

      vi.advanceTimersByTime(300);
      await wrapper.vm.$nextTick();
      expect(wrapper.find("tr[data-detail]").exists()).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("不能展开的行里，展开钮不渲染", () => {
    const wrapper = mount(Table, {
      props: { label: "运输批次" },
      slots: {
        default: () => [
          head(["批次"]),
          bodyRow([
            { text: "TR-2050", rowHeader: true },
          ]),
        ],
      },
    });
    expect(wrapper.find("tbody button").exists()).toBe(false);
  });

  it("滚动的容器：只在溢出时成为有名称、可聚焦的区域；data-overflowing 只标横向", async () => {
    const scrollWidth = vi.spyOn(HTMLElement.prototype, "scrollWidth", "get");
    const clientWidth = vi.spyOn(HTMLElement.prototype, "clientWidth", "get");
    const scrollHeight = vi.spyOn(HTMLElement.prototype, "scrollHeight", "get");
    const clientHeight = vi.spyOn(HTMLElement.prototype, "clientHeight", "get");

    const table = () =>
      mount(Table, {
        props: { label: "运输批次" },
        slots: {
          default: () => [head(["批次"]), bodyRow([{ text: "TR-2041" }])],
        },
      });

    try {
      scrollWidth.mockReturnValue(400);
      clientWidth.mockReturnValue(400);
      scrollHeight.mockReturnValue(200);
      clientHeight.mockReturnValue(200);
      const plain = table();
      await nextTick();
      expect(plain.element.getAttribute("role")).toBeNull();
      expect(plain.element.hasAttribute("tabindex")).toBe(false);
      expect(plain.element.hasAttribute("data-overflowing")).toBe(false);

      clientWidth.mockReturnValue(320);
      scrollWidth.mockReturnValue(640);
      const horizontal = table();
      await nextTick();
      expect(horizontal.element.getAttribute("role")).toBe("region");
      expect(horizontal.element.getAttribute("aria-label")).toBe("运输批次");
      expect(horizontal.element.getAttribute("tabindex")).toBe("0");
      expect(horizontal.element.hasAttribute("data-overflowing")).toBe(true);

      scrollWidth.mockReturnValue(400);
      clientWidth.mockReturnValue(400);
      scrollHeight.mockReturnValue(900);
      clientHeight.mockReturnValue(320);
      const vertical = table();
      await nextTick();
      expect(vertical.element.getAttribute("role")).toBe("region");
      expect(vertical.element.getAttribute("tabindex")).toBe("0");
      expect(vertical.element.hasAttribute("data-overflowing")).toBe(false);
    } finally {
      vi.restoreAllMocks();
    }
  });

  it("明细钉在容器左缘：挂载时把可视宽写进 --table-viewport；ruled 与展开共存", async () => {
    const clientWidth = vi
      .spyOn(HTMLElement.prototype, "clientWidth", "get")
      .mockReturnValue(320);

    try {
      const wrapper = mount(Table, {
        props: { label: "运输批次", ruled: true, stickyFirstColumn: true },
        slots: {
          default: () => [
            head(["批次", "物资"]),
            h(TableBody, null, {
              default: () =>
                h(
                  TableRow,
                  { detail: "明细内容", defaultExpanded: true },
                  {
                    default: () => [
                      h(TableCell, { rowHeader: true }, {
                        default: () => "TR-2041",
                      }),
                      h(TableCell, null, { default: () => "滤芯" }),
                    ],
                  },
                ),
            }),
          ],
        },
      });
      await nextTick();

      expect(wrapper.element.style.getPropertyValue("--table-viewport")).toBe(
        "320px",
      );
      expect(wrapper.get("tbody").classes()).toContain("ef-table__body--ruled");
      const detail = wrapper.get("tr[data-detail]");
      expect(detail.get("td").attributes("colspan")).toBe("2");
      expect(detail.find(".ef-table__detail").exists()).toBe(true);
    } finally {
      clientWidth.mockRestore();
    }
  });

  it("受控展开：只报告，开不开看传进来的值", async () => {
    const onExpandedChange = vi.fn();
    const wrapper = mount(TableRow, {
      props: { detail: "明细", expanded: false },
      attrs: { onExpandedChange },
      slots: {
        default: () =>
          h(TableCell, null, {
            default: () => h(TableExpander, { label: "明细开关" }),
          }),
      },
    });

    await wrapper.get("button").trigger("click");
    expect(onExpandedChange).toHaveBeenCalledWith(true);
    expect(wrapper.get("button").attributes("aria-expanded")).toBe("false");
  });
});
