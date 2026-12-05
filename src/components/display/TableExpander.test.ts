/*
 * TableExpander 的行为测试：原生按钮语义、展开/收起、ARIA、外部 click 拦截、
 * 40px 点击区、在表头/明细里不渲染，以及样式特异性契约。
 * 视觉由演示页与浏览器检查负责；css:false 下用 Vue 编译器看 scoped 后的真实选择器，
 * 锁住使用方单类可覆盖的契约。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { compileStyle } from "vue/compiler-sfc";
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { h } from "vue";
import TableCell from "./TableCell.vue";
import TableExpander from "./TableExpander.vue";
import TableHead from "./TableHead.vue";
import TableHeaderCell from "./TableHeaderCell.vue";
import TableRow from "./TableRow.vue";
import type { TableExpanderProps } from "../../types/props";

const file = resolve(
  process.cwd(),
  "src/components/display/TableExpander.vue",
);
const sfc = readFileSync(file, "utf8");
const style = sfc.slice(sfc.indexOf("<style"), sfc.lastIndexOf("</style>"));

/*
 * css:false 下运行时拿不到样式，源文件文本又看不到 scoped 的真实产物。
 * 用 Vue 自己的编译器跑一遍，直接断言最终选择器的特异性。
 */
function compiledStyle(): string {
  const source = sfc.slice(
    sfc.indexOf(">", sfc.indexOf("<style")) + 1,
    sfc.lastIndexOf("</style>"),
  );
  const result = compileStyle({
    source,
    filename: "TableExpander.vue",
    id: "data-v-test",
    scoped: true,
    preprocessLang: "scss",
  });
  expect(result.errors).toEqual([]);
  return result.code;
}

/* 只挂 Row + 一个格子里的展开钮；明细文字挂在 Row 上 */
function mountRow(rowProps: Record<string, unknown> = {}) {
  return mount(TableRow, {
    props: { detail: "滤芯 12 件", ...rowProps },
    slots: {
      default: () =>
        h(TableCell, null, {
          default: () => h(TableExpander, { label: "TR-2041 的明细" }),
        }),
    },
  });
}

describe("TableExpander", () => {
  it("是原生按钮：默认名“明细”，收起时没有 aria-controls", () => {
    const wrapper = mountRow();
    const toggle = wrapper.get("button");

    expect(toggle.attributes("type")).toBe("button");
    expect(toggle.attributes("aria-label")).toBe("TR-2041 的明细");
    expect(toggle.attributes("aria-expanded")).toBe("false");
    expect(toggle.attributes("aria-controls")).toBeUndefined();
    /* 不额外接管 Tab：保持原生按钮的键盘激活与焦点顺序 */
    expect(toggle.attributes("tabindex")).toBeUndefined();
  });

  it("点一下展开，再点一下收起，aria-controls 跟着状态来去", async () => {
    const wrapper = mountRow();
    const toggle = wrapper.get("button");

    await toggle.trigger("click");
    expect(toggle.attributes("aria-expanded")).toBe("true");
    const detail = wrapper.get("tr[data-detail]");
    expect(toggle.attributes("aria-controls")).toBe(detail.attributes("id"));

    await toggle.trigger("click");
    expect(toggle.attributes("aria-expanded")).toBe("false");
    expect(toggle.attributes("aria-controls")).toBeUndefined();
  });

  it("Enter / Space 走原生激活：每次只切换一次", async () => {
    const wrapper = mountRow();
    const toggle = wrapper.get("button");

    /*
     * jsdom 不会把 Enter / Space 变成 click；浏览器会。这里照 Button 测试的
     * 做法补上激活那一步，确认 keydown 本身不额外切换、响应只在 click 上。
     */
    for (const key of ["Enter", " "]) {
      await toggle.trigger("keydown", { key });
      expect(toggle.attributes("aria-expanded")).toBe("false");
      await toggle.trigger("click");
      await toggle.trigger("keyup", { key });
      expect(toggle.attributes("aria-expanded")).toBe("true");
      await toggle.trigger("click");
    }
    expect(toggle.attributes("aria-expanded")).toBe("false");
  });

  it("外部 onClick 先跑；它 preventDefault 了就不切换", async () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    const wrapper = mount(TableRow, {
      props: { detail: "明细" },
      slots: {
        default: () =>
          h(TableCell, null, {
            default: () =>
              h(TableExpander, { onClick, label: "明细开关" }),
          }),
      },
    });

    const toggle = wrapper.get("button");
    await toggle.trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(toggle.attributes("aria-expanded")).toBe("false");
  });

  it("公开类型含原生按钮属性：TSX / h() 里传 disabled、onClick、data-* 有类型", () => {
    /*
     * 纯类型断言：这行不成立时 vue-tsc 会直接报错，运行时只是把属性透传一遍。
     * 同时核对公开的 TableExpanderProps 别名也带上了这些原生属性。
     */
    const nativeProps: Partial<TableExpanderProps> = {
      disabled: true,
      "data-testid": "toggle",
      onClick: () => {},
    };
    expect(nativeProps.disabled).toBe(true);
  });

  it("原生按钮属性透传：disabled、data-*、aria-describedby、class", () => {
    const wrapper = mount(TableRow, {
      props: { detail: "明细" },
      slots: {
        default: () =>
          h(TableCell, null, {
            default: () =>
              h(TableExpander, {
                disabled: true,
                "data-testid": "row-toggle",
                "aria-describedby": "hint",
                class: "my-toggle",
              }),
          }),
      },
    });

    const toggle = wrapper.get("button");
    expect(toggle.attributes("disabled")).toBeDefined();
    expect(toggle.attributes("data-testid")).toBe("row-toggle");
    expect(toggle.attributes("aria-describedby")).toBe("hint");
    expect(toggle.classes()).toContain("my-toggle");
  });

  it("aria-label 优先于 label prop", () => {
    const wrapper = mount(TableRow, {
      props: { detail: "明细" },
      slots: {
        default: () =>
          h(TableCell, null, {
            default: () =>
              h(TableExpander, {
                label: "默认名",
                "aria-label": "TR-2041 的明细",
              }),
          }),
      },
    });
    expect(wrapper.get("button").attributes("aria-label")).toBe(
      "TR-2041 的明细",
    );
  });

  it("没有行上下文就不渲染：不在 TableRow 里、表头行里、明细插槽里", () => {
    const standalone = mount(TableExpander);
    expect(standalone.find("button").exists()).toBe(false);

    const header = mount(TableHead, {
      slots: {
        default: () =>
          h(TableRow, null, {
            default: () =>
              h(TableHeaderCell, null, {
                default: () => h(TableExpander),
              }),
          }),
      },
    });
    expect(header.find("button").exists()).toBe(false);

    const detail = mount(TableRow, {
      props: { detail: "明细", defaultExpanded: true },
      slots: {
        default: () =>
          h(TableCell, null, { default: () => "TR-2041" }),
        detail: () => h(TableExpander),
      },
    });
    expect(detail.findAll("button")).toHaveLength(0);
  });

  it("24px 按钮用伪元素补到 40px 点击区，宿主留作定位锚点", () => {
    expect(style).toMatch(
      /&::after\s*\{[^}]*position:\s*absolute;[^}]*inset:\s*-0\.5rem;/s,
    );
    expect(style).toMatch(
      /:where\(\.ef-table__expander\)\s*\{[^}]*position:\s*relative;/s,
    );
    /* 1.5rem + 0.5rem × 2 = 2.5rem = 40px */
    expect(style).toMatch(/width:\s*1\.5rem;/);
    expect(style).toMatch(/height:\s*1\.5rem;/);
  });

  it("默认值降到使用方单类可覆盖的权重：伪态不带 [data-v]、尺寸在 :where 里", () => {
    const css = compiledStyle();

    /* 尺寸与布局零特异性：编译后的 [data-v] 也一起待在 :where 里 */
    expect(css).toMatch(
      /:where\(\.ef-table__expander\[data-v-test\]\)\s*\{[^}]*width:\s*1\.5rem;/s,
    );

    /*
     * 默认色、hover、focus-visible、disabled 编译后都不能带 [data-v]：
     * 使用方传 text-ink / hover:bg-* / focus-visible:outline-none
     * 这些同权单类，后加载即可覆盖。
     */
    for (const selector of [
      ".ef-table__expander {",
      ".ef-table__expander:hover {",
      ".ef-table__expander:focus-visible {",
      ".ef-table__expander:disabled {",
      ".ef-table__expander-icon {",
      ".ef-table__expander-icon.is-expanded {",
    ]) {
      expect(css).toContain(selector);
    }
    /* 除零特异性的尺寸块外，其余选择器一个 [data-v] 都不该带 */
    const withoutWhere = css.replace(/:where\([^)]*\)/g, "");
    expect(withoutWhere).not.toContain("[data-v-test]");

    /* 过渡在零特异性的 :where 规则里，使用方传 transition-none 总能盖过 */
    expect(css).toMatch(
      /:where\(\.ef-table__expander\[data-v-test\]\)\s*\{[^}]*transition:/s,
    );
    /* 字色单独留在 0,1,0，压过 reset 的 color: inherit */
    const base = css.slice(
      css.indexOf(".ef-table__expander {"),
      css.indexOf(".ef-table__expander:hover {"),
    );
    expect(base).toContain("color: var(--ef-ink-secondary)");
  });
});
