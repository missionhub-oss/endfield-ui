/*
 * Tag 的行为与样式契约。
 *
 * 样式断言读 SFC 源码：vitest 默认 css: false，jsdom 里拿不到组件样式；
 * 这些值决定了外部单个 class 能否覆盖（0 特异性）以及行高是否跟字号走，
 * 回归时必须在源码层面锁住。
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Tag from "./Tag.vue";
import source from "./Tag.vue?raw";

const mixinsSource = readFileSync(
  join(process.cwd(), "src/styles/_mixins.scss"),
  "utf8",
);

const style = source.slice(
  source.indexOf("<style"),
  source.lastIndexOf("</style>"),
);

function declarations(selector: string) {
  const start = style.indexOf(`${selector} {`);
  expect(start, `样式缺少 ${selector}`).toBeGreaterThanOrEqual(0);
  const open = style.indexOf("{", start);
  const close = style.indexOf("}", open);
  return style.slice(open + 1, close);
}

describe("Tag", () => {
  it("默认 solid / md，不加数字与标记", () => {
    const wrapper = mount(Tag, { slots: { default: "PV" } });
    expect(wrapper.attributes("data-variant")).toBe("solid");
    expect(wrapper.attributes("data-marked")).toBeUndefined();
    expect(wrapper.classes()).toContain("ef-tag--solid");
    expect(wrapper.classes()).toContain("ef-tag--md");
    expect(wrapper.classes()).not.toContain("ef-tag--numeric");
    expect(wrapper.classes()).not.toContain("ef-tag--marked");
  });

  it("按变体、尺寸、数字与标记输出状态", () => {
    const wrapper = mount(Tag, {
      props: { variant: "accent", size: "sm", numeric: true, marked: true },
      slots: { default: "NEW" },
    });
    expect(wrapper.text()).toBe("NEW");
    expect(wrapper.attributes("data-variant")).toBe("accent");
    expect(wrapper.attributes("data-marked")).toBe("");
    expect(wrapper.classes()).toContain("ef-tag--accent");
    expect(wrapper.classes()).toContain("ef-tag--sm");
    expect(wrapper.classes()).toContain("ef-tag--numeric");
    expect(wrapper.classes()).toContain("ef-tag--marked");
  });

  it("数字带等宽字体类，标记可开可关", async () => {
    const wrapper = mount(Tag, { props: { numeric: true }, slots: { default: "042" } });
    expect(wrapper.classes()).toContain("ef-tag--numeric");
    expect(wrapper.attributes("data-marked")).toBeUndefined();

    await wrapper.setProps({ marked: true });
    expect(wrapper.attributes("data-marked")).toBe("");
    expect(wrapper.classes()).toContain("ef-tag--marked");

    await wrapper.setProps({ marked: false });
    expect(wrapper.attributes("data-marked")).toBeUndefined();
    expect(wrapper.classes()).not.toContain("ef-tag--marked");
  });

  it("原生 span 属性落到唯一的根节点", () => {
    const wrapper = mount(Tag, {
      attrs: {
        id: "tag-1",
        role: "note",
        tabindex: 0,
        "aria-label": "类型：PV",
        "data-testid": "tag",
        title: "类型",
      },
      slots: { default: "PV" },
    });
    expect(wrapper.attributes("id")).toBe("tag-1");
    expect(wrapper.attributes("role")).toBe("note");
    expect(wrapper.attributes("tabindex")).toBe("0");
    expect(wrapper.attributes("aria-label")).toBe("类型：PV");
    expect(wrapper.attributes("data-testid")).toBe("tag");
    expect(wrapper.attributes("title")).toBe("类型");
  });

  it("运行时 props 没有被类型层拖丢", () => {
    /*
     * 回归锁：defineProps 的类型一旦写成“接口体里既有自有字段、又 extends
     * 导入类型”，@vue/compiler-sfc 会整段丢掉运行时 props，取值永远是
     * undefined。这里直接读组件选项上的运行时声明。
     */
    const runtime = (Tag as unknown as { props?: Record<string, unknown> }).props;
    expect(Object.keys(runtime ?? {})).toEqual([
      "variant",
      "size",
      "numeric",
      "marked",
    ]);
  });

  it("内建样式保持零特异性，行高不随外部字号漂移", () => {
    /* 参考把 className 合并在工具类之后：单类覆盖靠 0 特异性 + 源码顺序 */
    expect(declarations(":where(.ef-tag)")).toMatch(/line-height:\s*1;/);
    expect(declarations(":where(.ef-tag)")).toMatch(/display:\s*inline-flex;/);
    expect(declarations(":where(.ef-tag--md)")).toMatch(/height:\s*1\.75rem;/);
    expect(declarations(":where(.ef-tag--sm)")).toMatch(/height:\s*1\.25rem;/);

    /* 细边是单类（0,1,0），与参考的 border 工具类同级且压过 reset */
    expect(style).toContain(":global(.ef-tag--outline)");
    expect(declarations(":global(.ef-tag--outline)")).toMatch(
      /border:\s*var\(--ef-tag-outline-border,\s*1px solid var\(--ef-line-strong\)\);/,
    );

    /* 红角同样保持单类，颜色可用变量覆盖 */
    expect(style).toContain(":global(.ef-tag--marked)");
    expect(declarations(":global(.ef-tag--marked::before)")).toMatch(
      /background:\s*var\(--ef-tag-marked-color,\s*var\(--ef-alert\)\);/,
    );
  });

  it("数字体用技术字体、700 字重与等宽数字", () => {
    const numeric = declarations(":where(.ef-tag--numeric)");
    expect(numeric).toMatch(/font-family:\s*var\(--ef-font-tech\);/);
    expect(numeric).toMatch(/font-weight:\s*700;/);
    /* 等宽数字由 @include tabular 展开，防止有人把它换成普通 font-variant */
    expect(numeric).toMatch(/@include tabular;/);
    expect(mixinsSource).toMatch(/@mixin tabular \{[\s\S]*?font-variant-numeric: tabular-nums;[\s\S]*?font-feature-settings: "tnum" 1;/);
  });
});
