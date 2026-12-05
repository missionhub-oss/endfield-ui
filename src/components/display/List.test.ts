/*
 * List / ListRow 的行为测试：静态、容器语义与样式、选中、按钮、链接、完成态、行带主题。
 */
import { mount } from "@vue/test-utils";
import { compileStyle } from "vue/compiler-sfc";
import { defineCustomElement, h, nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import List, { type ListProps } from "./List.vue";
import ListRow from "./ListRow.vue";
import demoSource from "./List.demo.vue?raw";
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

/** 把源码里的一条规则按 scoped 编译，返回选择器和声明体。 */
function compileScopedRule(ruleSource: string) {
  const { code, errors } = compileStyle({
    source: ruleSource,
    filename: "List.vue",
    id: "data-v-list-test",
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

  it("列表是 ul，行是直接子级 li，原生属性与 class 透传", () => {
    const wrapper = mountList(
      [h(ListRow, {}, () => "甲"), h(ListRow, {}, () => "乙")],
      {
        id: "sites",
        role: "list",
        "aria-label": "采样点",
        "data-testid": "sites",
        class: "narrow",
      },
    );
    const list = wrapper.get("ul");
    expect(list.attributes("id")).toBe("sites");
    expect(list.attributes("role")).toBe("list");
    expect(list.attributes("aria-label")).toBe("采样点");
    expect(list.attributes("data-testid")).toBe("sites");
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
    expect(listSource).toContain("var(--ef-list-gap, 0.375rem)");
    expect(listSource).toContain("var(--ef-list-band-padding, 0.75rem)");
    expect(listSource).toContain("var(--ef-list-bg, var(--ef-surface-sunken))");
    expect(listSource).toContain(
      ":where(.ef-list--plain) > :deep(:not(:last-child):where(:not(ef-list-row)))",
    );
    expect(listSource).not.toContain(
      ":where(.ef-list--plain > :deep(:not(:last-child)))",
    );
    expect(listSource).toContain("border-bottom: 1px solid var(--ef-line)");
    expect(listSource).not.toContain("border-top: 1px solid var(--ef-line)");
    expect(listSource).not.toContain(":deep(li + li)");
    // 原生入口的 <ef-list-row> 宿主是 display:contents，线要落到宿主里的行上
    expect(listSource).toContain(
      ":where(.ef-list--plain) > :deep(:where(ef-list-row:not(:last-child)) > .ef-list-row)",
    );
    // 宿主样式缺失时的块级兜底：0 特异性，不会压过 web-host 的 contents
    expect(listSource).toContain(
      ":global(:where(.ef-list--plain > ef-list-row))",
    );
  });

  it("根与画布的默认样式可被消费方单个 class 覆盖，画布内边距压过 reset", () => {
    const rootRule = listSource.match(/:where\(\.ef-list\)\s*\{[^}]*\}/)?.[0];
    expect(rootRule).toBeDefined();
    const root = compileScopedRule(rootRule!);
    // 根盒清理与正文色都不参与和消费方 class 的竞争（0,0,0），
    // reset 的 ul 规则给同样的 0 值，先后加载都不改变默认外观。
    expect(root.selector).toMatch(/^:where\(\.ef-list\[data-v-[\w-]+\]\)$/);
    expect(specificity(root.selector)).toEqual([0, 0, 0]);
    expect(root.body).toContain("margin: 0");
    expect(root.body).toContain("padding: 0");
    expect(root.body).toContain("list-style: none");
    expect(root.body).toContain("color: var(--ef-list-ink, var(--ef-ink))");

    const canvasRule = listSource.match(
      /:where\(\.ef-list--band\)\s*\{[^}]*\}/,
    )?.[0];
    expect(canvasRule).toBeDefined();
    const canvas = compileScopedRule(canvasRule!);
    // 排列、缝、底色与参考里可被 tailwind-merge 替换的 utility 等价：
    // 消费方一个普通 class 就能覆盖，reset 不碰这三项。
    expect(canvas.selector).toMatch(
      /^:where\(\.ef-list--band\[data-v-[\w-]+\]\)$/,
    );
    expect(specificity(canvas.selector)).toEqual([0, 0, 0]);
    expect(canvas.body).toContain("display: flex");
    expect(canvas.body).toContain("background-color: var(--ef-list-bg");
    expect(canvas.body).toContain("gap: var(--ef-list-gap");

    const bandPadRule = listSource.match(
      /:global\(\.ef-list--band\)\s*\{[^}]*\}/,
    )?.[0];
    expect(bandPadRule).toBeDefined();
    const bandPad = compileScopedRule(bandPadRule!);
    expect(bandPad.selector).toBe(".ef-list--band");
    expect(specificity(bandPad.selector)).toEqual([0, 1, 0]);
    // reset 的 ul { padding: 0 } 是 0,0,1，低于画布规则，不会清掉 12px 内边距；
    // 消费方单个 class 与画布规则同档，后加载即可覆盖 padding。
    expect(compareSpecificity([0, 1, 0], [0, 0, 1])).toBeGreaterThan(0);
    expect(bandPad.body).toContain("padding: var(--ef-list-band-padding");
  });

  it("公开 Props 类型包含原生 ul 属性", () => {
    // ListProps / $props 漏掉原生属性时，这两句无法通过类型检查。
    const props = {
      variant: "band",
      id: "sites",
      role: "list",
      "aria-label": "站点",
      "data-testid": "sites",
    } satisfies ListProps;
    const instanceProps = {
      id: "sites",
      role: "list",
      "aria-label": "站点",
      "data-testid": "sites",
    } satisfies InstanceType<typeof List>["$props"];
    expect(props.id).toBe(instanceProps.id);
  });

  it("原生入口：ef-list 的内层 ul 带上变体与可访问名称，行内容仍在 li 里", async () => {
    const listTag = "ef-list-r3-probe";
    const rowTag = "ef-list-row-r3-probe";
    if (!customElements.get(listTag)) {
      customElements.define(
        listTag,
        defineCustomElement(List, { shadowRoot: false }),
      );
    }
    if (!customElements.get(rowTag)) {
      customElements.define(
        rowTag,
        defineCustomElement(ListRow, { shadowRoot: false }),
      );
    }

    const host = document.createElement(listTag);
    host.setAttribute("variant", "band");
    host.setAttribute("aria-label", "采样点");
    const row = document.createElement(rowTag);
    row.textContent = "管廊北段";
    host.append(row);
    document.body.append(host);
    await settle();

    try {
      const ul = host.querySelector<HTMLUListElement>("ul.ef-list");
      expect(ul).not.toBeNull();
      expect(ul!.classList.contains("ef-list--band")).toBe(true);
      expect(ul!.getAttribute("data-variant")).toBe("band");
      expect(ul!.getAttribute("aria-label")).toBe("采样点");
      expect(ul!.querySelector("li")?.textContent).toContain("管廊北段");
    } finally {
      host.remove();
      await settle();
    }
  });

  it("演示覆盖 Drawer、ScrollArea、Panel 组合与单类满宽", () => {
    expect(demoSource).toContain('from "../overlay/Drawer.vue"');
    expect(demoSource).toContain('from "./ScrollArea.vue"');
    expect(demoSource).toContain('from "./Panel.vue"');
    expect(demoSource).toContain("list-bleed");
  });

  it("plain 默认分隔线保留 0,1,0 特异性，压过 reset 且 class 可覆盖", () => {
    const dividerSource = listSource.match(
      /:where\(\.ef-list--plain\) > :deep\(:not\(:last-child\):where\(:not\(ef-list-row\)\)\)\s*\{[^}]*\}/,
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
    // 原生宿主 ef-list-row 也被 :where 排除，不参与特异性
    expect(selector).toMatch(
      /^:where\(\.ef-list--plain\[data-v-[\w-]+\]\) >\s*:not\(:last-child\):where\(:not\(ef-list-row\)\)$/,
    );

    const wrapper = mountList([
      h(ListRow, { class: "no-divider" }, () => "甲"),
    ]);
    expect(wrapper.get("li").classes()).toContain("no-divider");
  });
});
