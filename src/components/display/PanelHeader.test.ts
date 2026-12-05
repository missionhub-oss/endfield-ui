/*
 * PanelHeader 的行为测试：标题层级、band / line 主题、extra 的三种写法、
 * 动态插槽收放、原生属性与公开 Props 类型，以及默认样式可被单类覆盖、
 * line 下边线不会被 reset 抹掉的级联契约。
 * 视觉由演示页与像素审查负责；这里只锁结构、类型和会被构建顺序影响的声明。
 */
import { mount } from "@vue/test-utils";
import { compileStyle } from "vue/compiler-sfc";
import { h, nextTick } from "vue";
import { describe, expect, it } from "vitest";
import type { PanelHeaderProps } from "../../types/props";
import PanelHeader from "./PanelHeader.vue";
import demoSource from "./PanelHeader.demo.vue?raw";

/* css: false 时样式不进 DOM，级联契约直接锁在 SFC 上 */
import source from "./PanelHeader.vue?raw";

const style = source.slice(
  source.indexOf("<style"),
  source.lastIndexOf("</style>"),
);

/** 把源码里的一条规则按 scoped 编译，返回选择器和声明体。 */
function compileRule(ruleSource: string) {
  const { code, errors } = compileStyle({
    source: ruleSource,
    filename: "PanelHeader.vue",
    id: "data-v-header-test",
    scoped: true,
  });
  expect(errors).toEqual([]);
  const match = code.match(/^([^\n{}]+)\{\s*([^}]*)\}/m);
  expect(match).not.toBeNull();
  return { selector: match![1]!.trim(), body: match![2]! };
}

describe("PanelHeader", () => {
  it("默认 band：h3、反转主题、左端竖条；标题与 extra 分开", () => {
    const wrapper = mount(PanelHeader, {
      props: { extra: "04" },
      slots: { default: () => "测绘进度" },
    });
    expect(wrapper.element.tagName).toBe("DIV");
    expect(wrapper.classes()).toEqual([
      "ef-panel-header",
      "ef-panel-header--band",
    ]);
    expect(wrapper.attributes("data-theme")).toBe("inverse");
    expect(wrapper.attributes("data-variant")).toBe("band");
    expect(wrapper.get("h3").text()).toBe("测绘进度");
    expect(wrapper.get("h3").text()).not.toContain("04");
    expect(wrapper.get(".ef-panel-header__extra").text()).toBe("04");
    expect(wrapper.get(".ef-panel-header__tick").attributes("aria-hidden")).toBe(
      "true",
    );
  });

  it("运行时 props 真的注册了自有字段，拆类型层没有把声明丢掉", () => {
    // 接口体里若直接放自有字段再 extends 导入类型，compiler-sfc 会丢掉整份
    // 运行时 props；这里直接看组件选项，防止以后改回去。
    const runtime = (
      PanelHeader as {
        props?: Record<string, { default?: unknown; type?: unknown }>;
      }
    ).props;
    expect(Object.keys(runtime ?? {}).sort()).toEqual([
      "extra",
      "level",
      "variant",
    ]);
    expect(runtime?.variant?.default).toBe("band");
    expect(runtime?.level?.default).toBe(3);
  });

  it("level 决定标题标签，2 到 6 都成立", () => {
    for (const level of [2, 3, 4, 5, 6] as const) {
      const wrapper = mount(PanelHeader, {
        props: { level },
        slots: { default: () => "标题" },
      });
      expect(wrapper.find(`h${level}`).exists(), `h${level}`).toBe(true);
    }
  });

  it("line：没有反转主题，也没有竖条", () => {
    const wrapper = mount(PanelHeader, {
      props: { variant: "line" },
      slots: { default: () => "勘探说明" },
    });
    expect(wrapper.classes()).toContain("ef-panel-header--line");
    expect(wrapper.attributes("data-theme")).toBeUndefined();
    expect(wrapper.attributes("data-variant")).toBe("line");
    expect(wrapper.find(".ef-panel-header__tick").exists()).toBe(false);
  });

  it("extra 可以是节点，不进入标题文字", () => {
    const wrapper = mount(PanelHeader, {
      props: { extra: h("span", { class: "count" }, "04") },
      slots: { default: () => "测绘进度" },
    });
    expect(wrapper.find("h3 .count").exists()).toBe(false);
    expect(wrapper.get(".ef-panel-header__extra .count").text()).toBe("04");
  });

  it("#extra 插槽优先于 extra 属性；动态收起后包装层不占位", async () => {
    const wrapper = mount(PanelHeader, {
      props: { extra: "04" },
      slots: {
        default: () => "测绘进度",
        extra: () => h("span", { class: "slot-count" }, "05"),
      },
    });
    expect(wrapper.get(".ef-panel-header__extra .slot-count").text()).toBe("05");
    expect(wrapper.text()).not.toContain("04");

    /* 空槽不占位由 :empty 收掉，和参考只在有内容时渲染包装层等价 */
    expect(style).toMatch(/:where\(\.ef-panel-header__extra:empty\)\s*\{[^}]*display: none/);
  });

  it('extra 为 0 时仍渲染，0 不算空值', () => {
    const wrapper = mount(PanelHeader, {
      props: { extra: 0 },
      slots: { default: () => "测绘进度" },
    });
    /* 参考的 {extra && ...} 对 0 求值为 0，会显示一个裸 0；这里放进包装层 */
    expect(wrapper.get(".ef-panel-header__extra").text()).toBe("0");
  });

  it("原生属性、class 与 style 落到根节点", () => {
    const wrapper = mount(PanelHeader, {
      attrs: {
        id: "header",
        role: "region",
        "aria-label": "测绘进度",
        "data-testid": "header",
        class: "flat",
        style: "padding-inline: 0",
      },
      slots: { default: () => "测绘进度" },
    });
    expect(wrapper.attributes("id")).toBe("header");
    expect(wrapper.attributes("role")).toBe("region");
    expect(wrapper.attributes("aria-label")).toBe("测绘进度");
    expect(wrapper.attributes("data-testid")).toBe("header");
    expect(wrapper.classes()).toContain("flat");
    expect(wrapper.attributes("style")).toContain("padding-inline: 0");
  });

  it("data-theme 覆盖：调用方传的主题盖过 band 的 inverse", () => {
    const wrapper = mount(PanelHeader, {
      attrs: { "data-theme": "dark" },
      slots: { default: () => "测绘进度" },
    });
    /* 参考把 data-theme 写在 {...props} 之前，调用方同名属性最后落盘 */
    expect(wrapper.attributes("data-theme")).toBe("dark");
  });

  it("公开 Props 类型包含原生 div 属性与 data-*", () => {
    // PanelHeaderProps / $props 漏掉原生属性时，这几句无法通过类型检查。
    const props = {
      variant: "band",
      level: 2,
      extra: "04",
      id: "header",
      role: "region",
      "aria-label": "测绘进度",
      "data-testid": "header",
      "data-state": "open",
    } satisfies PanelHeaderProps;
    const instanceProps = {
      id: "header",
      role: "region",
      "aria-label": "测绘进度",
      "data-testid": "header",
    } satisfies InstanceType<typeof PanelHeader>["$props"];
    expect(props.id).toBe(instanceProps.id);
  });

  it("排版和内边距是 0 特异性，line 的下边线保留非零特异性", () => {
    const rootRule = style.match(/:where\(\.ef-panel-header\)\s*\{[^}]*\}/)?.[0];
    expect(rootRule).toBeDefined();
    const root = compileRule(rootRule!);
    // 参考的 flex / 12px gap / 16px 左右内边距 / 14px 500 可以被子类直接替换
    expect(root.selector).toMatch(/^:where\(\.ef-panel-header\[data-v-[\w-]+\]\)$/);
    expect(root.body).toContain("display: flex");
    expect(root.body).toContain("gap: 0.75rem");
    expect(root.body).toContain("padding-inline: 1rem");
    expect(root.body).toContain("font-size: var(--ef-text-sm)");
    expect(root.body).toContain("font-weight: 500");

    const bandRule = style.match(/:where\(\.ef-panel-header--band\)\s*\{[^}]*\}/)?.[0];
    expect(bandRule).toBeDefined();
    const band = compileRule(bandRule!);
    expect(band.selector).toMatch(
      /^:where\(\.ef-panel-header--band\[data-v-[\w-]+\]\)$/,
    );
    expect(band.body).toContain("min-height: 2rem");
    expect(band.body).toContain(
      "background: var(--ef-panel-header-bg, var(--ef-surface))",
    );

    const lineRule = style.match(/:global\(\.ef-panel-header--line\)\s*\{[^}]*\}/)?.[0];
    expect(lineRule).toBeDefined();
    const line = compileRule(lineRule!);
    // reset 的 `* { border: 0 solid }` 晚于组件样式；0 特异性会清掉下边线
    expect(line.selector).toBe(".ef-panel-header--line");
    expect(line.body).toContain(
      "border-bottom: var(--ef-panel-header-border, 1px solid var(--ef-line))",
    );
    expect(style).not.toMatch(/:where\(\.ef-panel-header--line\)[^{]*\{[^}]*border/);
  });

  it("演示的更多操作使用三块小方块，第一处 04 用 tech 字体", () => {
    expect(demoSource).toContain('createIcon("MoreIcon"');
    expect(demoSource).toContain(
      "M4 10.5h3v3H4zM10.5 10.5h3v3h-3zM17 10.5h3v3h-3z",
    );
    expect(demoSource).not.toContain('from "../../icons/Menu"');
    /* setup 里创建的节点拿不到 demo 的 scoped .tech，字体写进 style */
    expect(demoSource).toMatch(
      /fontFamily:\s*"var\(--ef-font-tech\)"/,
    );
  });

  it("演示覆盖 #label 行与 PanelRows 单类清零内边距", () => {
    expect(demoSource).toContain('<template #label>');
    expect(demoSource).toContain('class="bleed"');
    expect(demoSource).toMatch(/\.bleed\s*\{[^}]*padding-inline: 0/);
  });
});
