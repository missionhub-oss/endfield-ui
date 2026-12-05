/*
 * TableRow 的专项测试：表头行的 ref、收起中的 data-leaving、hover 能力门控、
 * joined 行的直接子格边线，以及原生 <tr> 属性的公开类型。
 * 时间轴与列数归 Table.test.ts；这里只锁 R3 审计里的 TableRow 缺口。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { h } from "vue";
import TableCell from "./TableCell.vue";
import TableExpander from "./TableExpander.vue";
import TableRow from "./TableRow.vue";
import { TableSectionKey } from "./Table.vue";

const rowSfc = readFileSync(
  resolve(process.cwd(), "src/components/display/TableRow.vue"),
  "utf8",
);
const rowStyle = rowSfc.slice(
  rowSfc.indexOf("<style"),
  rowSfc.lastIndexOf("</style>"),
);

type RowProps = InstanceType<typeof TableRow>["$props"];

describe("TableRow", () => {
  it("表头行的组件 ref 也指向真实 <tr>，和表身行一样能测量、聚焦", () => {
    const wrapper = mount(TableRow, {
      global: { provide: { [TableSectionKey]: "head" } },
      slots: { default: () => h("th", { scope: "col" }, "批次") },
    });

    const row = wrapper.get("tr");
    expect(wrapper.vm.row).toBe(row.element);
    expect(row.element.tagName).toBe("TR");
    expect(() => wrapper.vm.focus()).not.toThrow();
    expect(() => wrapper.vm.scrollIntoView()).not.toThrow();
  });

  it("收起中的明细带 data-leaving；收完卸载、钩子一起消失", async () => {
    vi.useFakeTimers();
    try {
      const wrapper = mount(TableRow, {
        props: { detail: "明细内容", defaultExpanded: true },
        slots: {
          default: () =>
            h(TableCell, null, {
              default: () => h(TableExpander, { label: "明细开关" }),
            }),
        },
      });

      const grid = () => wrapper.get("tr[data-detail] td > div");
      expect(grid().attributes("data-leaving")).toBeUndefined();

      await wrapper.get("button").trigger("click");
      expect(grid().classes()).toContain("is-leaving");
      expect(grid().attributes("data-leaving")).toBe("");

      vi.advanceTimersByTime(300);
      await wrapper.vm.$nextTick();
      expect(wrapper.find("tr[data-detail]").exists()).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("行悬停底色只在有悬停能力的设备上出现；触屏不残留灰底", () => {
    /* 未门控的裸 :hover 会落在 media 外面，等于所有设备都吃 */
    expect(rowStyle).toMatch(
      /@media\s*\(hover:\s*hover\)\s*\{\s*&:hover\s*\{[^}]*--row-bg:[^}]*background-color:/s,
    );
    /* 选中行的悬停覆盖同样要在门控里 */
    expect(rowStyle).toMatch(
      /\.ef-table__row--selected\s*\{[\s\S]*?@media\s*\(hover:\s*hover\)\s*\{\s*&:hover\s*\{[^}]*--row-bg:\s*var\(--ef-surface-muted\)/s,
    );
    /* 行内操作的显隐不依赖悬停能力：焦点进入这一行仍要能看到按钮 */
    expect(rowStyle).toMatch(
      /&:hover,\s*&:focus-within\s*\{\s*--ef-table-reveal:\s*1;\s*\}/s,
    );
  });

  it("joined 行直接给所有子格消掉下边线，原生 td 也吃得到", () => {
    expect(rowStyle).toMatch(
      /\.ef-table__row:has\(\+\s*tr\[data-detail\]\)\s*:deep\(>\s*\*\)\s*\{\s*border-bottom-color:\s*transparent;\s*\}/s,
    );
  });

  it("原生 <tr> 属性透传到行上；公开 props 类型接收它们", () => {
    /* 类型层：id、aria-*、事件处理器都该在 $props 里，TSX/包装组件才有提示 */
    const typed: RowProps = {
      id: "row-2041",
      "aria-label": "运输批次 TR-2041",
      onContextmenu: () => {},
    };
    expect(typed.id).toBe("row-2041");

    const onContextmenu = vi.fn();
    const wrapper = mount(TableRow, {
      attrs: {
        id: "row-2041",
        "aria-label": "运输批次 TR-2041",
        onContextmenu,
      },
      slots: { default: () => h(TableCell, null, { default: () => "TR-2041" }) },
    });

    expect(wrapper.get("tr").attributes("id")).toBe("row-2041");
    expect(wrapper.get("tr").attributes("aria-label")).toBe("运输批次 TR-2041");
    expect(wrapper.get("tr").attributes("aria-selected")).toBeUndefined();
    wrapper.get("tr").element.dispatchEvent(new MouseEvent("contextmenu"));
    expect(onContextmenu).toHaveBeenCalledTimes(1);
  });

  it("selected 显式 false 输出 \"false\"；detail 为 null / false 时不可展开", () => {
    const explicitFalse = mount(TableRow, {
      props: { selected: false },
      slots: { default: () => h(TableCell, null, { default: () => "TR-2041" }) },
    });
    expect(explicitFalse.get("tr").attributes("aria-selected")).toBe("false");
    expect(explicitFalse.get("tr").attributes("data-selected")).toBeUndefined();

    for (const detail of [null, false] as const) {
      const row = mount(TableRow, {
        props: { detail },
        slots: {
          default: () =>
            h(TableCell, null, {
              default: () => h(TableExpander, { label: "明细开关" }),
            }),
        },
      });
      expect(row.find("button").exists()).toBe(false);
      expect(row.find("tr[data-detail]").exists()).toBe(false);
    }
  });
});
