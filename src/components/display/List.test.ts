/*
 * List / ListRow 的行为测试：静态、容器语义与样式、选中、按钮、链接、完成态、行带主题。
 */
import { mount } from "@vue/test-utils";
import { compileStyle } from "vue/compiler-sfc";
import { h } from "vue";
import { describe, expect, it, vi } from "vitest";
import List from "./List.vue";
import ListRow from "./ListRow.vue";
import listSource from "./List.vue?raw";

function mountList(rows: unknown, props: Record<string, unknown> = {}) {
  return mount(List, {
    props,
    slots: { default: () => rows as never },
  });
}

type Specificity = [ids: number, classes: number, types: number];

/*
 * 只覆盖本测试用到的选择器形状：:where() 计 0，:not() / :is() 取参数，
 * 其余按 id、class/属性/伪类、类型计数。返回 [id, class, type]。
 */
function specificity(selector: string): Specificity {
  const result: Specificity = [0, 0, 0];
  const counted = selector
    .replace(/:where\((?:[^()]|\([^()]*\))*\)/g, " ")
    .replace(/:(?:not|is)\(([^()]*)\)/g, " $1 ");

  for (const [token] of counted.matchAll(
    /#[\w-]+|\.[\w-]+|\[[^\]]+\]|::?[\w-]+|(?<![\w-])[a-zA-Z][\w-]*/g,
  )) {
    if (!token) continue;
    if (token.startsWith("#")) result[0] += 1;
    else if (
      token.startsWith(".") ||
      token.startsWith("[") ||
      token.startsWith(":")
    ) {
      result[1] += 1;
    } else result[2] += 1;
  }
  return result;
}

/** 字典序比较，a 更大返回正数。 */
function compareSpecificity(a: Specificity, b: Specificity) {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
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

  it("列表是 ul，行是直接子级 li，aria-label 与 class 透传", () => {
    const wrapper = mountList(
      [h(ListRow, {}, () => "甲"), h(ListRow, {}, () => "乙")],
      { "aria-label": "采样点", class: "narrow" },
    );
    const list = wrapper.get("ul");
    expect(list.attributes("aria-label")).toBe("采样点");
    expect(list.classes()).toContain("narrow");
    expect(
      Array.from(list.element.children).map((child) => child.tagName),
    ).toEqual(["LI", "LI"]);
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

  it("容器样式与参考一致：行带 12px 画布 / 6px 缝，plain 在行下缘画线", () => {
    // scoped 样式在 jsdom 里不注入；源文件锁参考值，编译结果锁级联。
    expect(listSource).toContain("gap: 0.375rem");
    expect(listSource).toContain("padding: 0.75rem");
    expect(listSource).toContain("background-color: var(--ef-surface-sunken)");
    expect(listSource).toContain(
      ":where(.ef-list--plain) > :deep(:not(:last-child))",
    );
    expect(listSource).not.toContain(
      ":where(.ef-list--plain > :deep(:not(:last-child)))",
    );
    expect(listSource).toContain("border-bottom: 1px solid var(--ef-line)");
    expect(listSource).not.toContain("border-top: 1px solid var(--ef-line)");
    expect(listSource).not.toContain(":deep(li + li)");
    // 原生入口的 <ef-list-row> 宿主也要撑成一行
    expect(listSource).toContain(":where(.ef-list--plain > :deep(:not(li)))");
  });

  it("plain 默认分隔线保留 0,1,0 特异性，压过 reset 且 class 可覆盖", () => {
    const dividerSource = listSource.match(
      /:where\(\.ef-list--plain\) > :deep\(:not\(:last-child\)\)\s*\{[^}]*\}/,
    )?.[0];
    expect(dividerSource).toBeDefined();

    const { code, errors } = compileStyle({
      source: dividerSource!,
      filename: "List.vue",
      id: "data-v-list-test",
      scoped: true,
    });
    expect(errors).toEqual([]);

    const rule = code.match(
      /^([^\n{}]+)\{\s*border-bottom:\s*1px solid var\(--ef-line\);\s*\}/m,
    );
    expect(rule).not.toBeNull();

    const selector = rule![1]!.trim();
    const divider = specificity(selector);
    // reset 的 * { border: 0 solid } 是 0,0,0 且晚于组件样式加载；
    // 分隔线必须保有非零特异性，否则产物里的 1px 线会被清掉。
    expect(compareSpecificity(divider, [0, 0, 0])).toBeGreaterThan(0);
    // 组件类在 :where 里计 0，只剩 :not(:last-child) 的 0,1,0：
    // 使用方单个行级 class 也是 0,1,0，后加载即可覆盖。
    expect(divider).toEqual([0, 1, 0]);
    expect(selector).toMatch(
      /^:where\(\.ef-list--plain\[data-v-[\w-]+\]\) >\s*:not\(:last-child\)$/,
    );

    const wrapper = mountList([
      h(ListRow, { class: "no-divider" }, () => "甲"),
    ]);
    expect(wrapper.get("li").classes()).toContain("no-divider");
  });
});
