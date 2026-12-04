/*
 * List / ListRow 的行为测试：静态、选中、按钮、链接、完成态、行带主题。
 */
import { mount } from "@vue/test-utils";
import { h } from "vue";
import { describe, expect, it, vi } from "vitest";
import List from "./List.vue";
import ListRow from "./ListRow.vue";

function mountList(rows: unknown, props: Record<string, unknown> = {}) {
  return mount(List, {
    props,
    slots: { default: () => rows as never },
  });
}

describe("List", () => {
  it("静态行：标题、说明与行尾数值", () => {
    const wrapper = mountList([
      h(ListRow, { end: "42.5 m" }, () => "管廊北段"),
      h(ListRow, { end: "118.0 m", description: "// 采样" }, () => "第三岩层"),
    ]);
    expect(wrapper.findAll("li")).toHaveLength(2);
    expect(wrapper.text()).toContain("管廊北段");
    expect(wrapper.text()).toContain("42.5 m");
    expect(wrapper.text()).toContain("// 采样");
    expect(wrapper.attributes("data-variant")).toBe("plain");
  });

  it("可点选的行是一个按钮，点击后调外部处理", async () => {
    const onClick = vi.fn();
    const wrapper = mountList([
      h(ListRow, { selected: true, onClick }, () => "第三岩层"),
    ]);
    const button = wrapper.get("button");
    expect(button.attributes("aria-pressed")).toBe("true");
    await button.trigger("click");
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("链接行与禁用行", () => {
    const wrapper = mountList([
      h(ListRow, { href: "#north", end: "42.5 m" }, () => "管廊北段"),
      h(ListRow, { href: "#layer", disabled: true }, () => "第三岩层"),
    ]);
    const links = wrapper.findAll("a");
    expect(links[0]!.attributes("href")).toBe("#north");
    expect(links[1]!.attributes("href")).toBeUndefined();
    expect(links[1]!.attributes("role")).toBe("link");
    expect(links[1]!.attributes("aria-disabled")).toBe("true");
  });

  it("完成态：整行降一档，读屏多一句，行尾前有描边词", () => {
    const wrapper = mountList([
      h(ListRow, { completed: true, end: "2026.10.05" }, () => "校准传感器"),
      h(ListRow, { completed: true, completedWord: null }, () => "归档"),
    ]);
    const rows = wrapper.findAll("li");
    expect(rows[0]!.attributes("data-completed")).toBe("");
    expect(rows[0]!.text()).toContain("（已完成）");
    expect(rows[0]!.find(".ef-list-row__word").text()).toBe("DONE");
    expect(rows[1]!.find(".ef-list-row__word").exists()).toBe(false);
  });

  it("行带：深色行是 dark，本地主题；选中的行反转成 light", () => {
    const wrapper = mountList(
      [
        h(ListRow, {}, () => "管廊北段"),
        h(ListRow, { selected: true }, () => "第三岩层"),
      ],
      { variant: "band" },
    );
    const rows = wrapper.findAll("li");
    expect(wrapper.attributes("data-variant")).toBe("band");
    expect(rows[0]!.attributes("data-theme")).toBe("dark");
    expect(rows[1]!.attributes("data-theme")).toBe("light");
    expect(rows[1]!.attributes("data-selected")).toBe("");
  });

  it("紧凑行高与行首插槽", () => {
    const wrapper = mountList([
      h(
        ListRow,
        { size: "sm" },
        {
          default: () => "沉降观测点",
          start: () => h("span", { class: "start-mark" }, "10.08"),
          end: () => "0.6 m",
        },
      ),
    ]);
    expect(wrapper.get(".ef-list-row__start").text()).toBe("10.08");
    expect(wrapper.get(".ef-list-row__control").attributes("data-size")).toBe(
      "sm",
    );
    expect(wrapper.get(".ef-list-row__end").text()).toBe("0.6 m");
  });
});
