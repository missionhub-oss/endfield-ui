/*
 * ListRow 的主题属性：调用方 data-theme 优先，未传时用行带内部主题。
 */
import { mount } from "@vue/test-utils";
import { h } from "vue";
import { describe, expect, it } from "vitest";
import List from "./List.vue";
import ListRow from "./ListRow.vue";

function mountRows(rows: unknown, props: Record<string, unknown> = {}) {
  return mount(List, {
    props,
    slots: { default: () => rows as never },
  });
}

describe("ListRow data-theme", () => {
  it("普通列表：调用方的 data-theme 生效，未传时不写属性", () => {
    const wrapper = mountRows([
      h(ListRow, {}, () => "管廊北段"),
      h(ListRow, { "data-theme": "dark" }, () => "第三岩层"),
    ]);
    const rows = wrapper.findAll("li");
    expect(rows[0]!.attributes("data-theme")).toBeUndefined();
    expect(rows[1]!.attributes("data-theme")).toBe("dark");
  });

  it("行带：未传时深色行 dark、选中行 light", () => {
    const wrapper = mountRows(
      [
        h(ListRow, {}, () => "管廊北段"),
        h(ListRow, { selected: true }, () => "第三岩层"),
      ],
      { variant: "band" },
    );
    const rows = wrapper.findAll("li");
    expect(rows[0]!.attributes("data-theme")).toBe("dark");
    expect(rows[1]!.attributes("data-theme")).toBe("light");
  });

  it("行带：调用方 data-theme 覆盖内部深浅", () => {
    const wrapper = mountRows(
      [
        h(ListRow, { "data-theme": "light" }, () => "管廊北段"),
        h(
          ListRow,
          { selected: true, "data-theme": "dark" },
          () => "第三岩层",
        ),
      ],
      { variant: "band" },
    );
    const rows = wrapper.findAll("li");
    expect(rows[0]!.attributes("data-theme")).toBe("light");
    expect(rows[1]!.attributes("data-theme")).toBe("dark");
  });

  it("链接行：data-theme 留在行容器，不落到控件", () => {
    const wrapper = mountRows([
      h(ListRow, { href: "#north", "data-theme": "light" }, () => "管廊北段"),
    ]);
    expect(wrapper.get("li").attributes("data-theme")).toBe("light");
    expect(wrapper.get("a").attributes("data-theme")).toBeUndefined();
  });
});
