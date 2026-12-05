/*
 * ButtonGroup 的行为测试：语义分组、默认布局、方向/对齐/间距、公开类型、
 * 0 特异性覆盖，以及原生入口的 data-* 钩子。
 * 布局值用编译后的 scoped CSS + getComputedStyle 锁，不依赖类名本身。
 */
import { mount } from "@vue/test-utils";
import { defineCustomElement, nextTick } from "vue";
import { compileStyle } from "vue/compiler-sfc";
import { describe, expect, it } from "vitest";
import ButtonGroup, {
  type ButtonGroupAlign,
  type ButtonGroupGap,
  type ButtonGroupOrientation,
} from "./ButtonGroup.vue";
import type { ButtonGroupProps } from "../../types/props";
import { withHostBridge } from "../../web-host";
/* css: false 时样式不进 DOM，布局契约直接锁在 SFC 上 */
import source from "./ButtonGroup.vue?raw";
import demoSource from "./ButtonGroup.demo.vue?raw";

const styleSource = source.slice(
  source.indexOf("<style"),
  source.lastIndexOf("</style>"),
);

/** 从 selector 起点取一整段平衡花括号，返回规则文本。 */
function ruleSource(selector: string) {
  const start = styleSource.indexOf(`${selector} {`);
  expect(start, `样式缺少 ${selector}`).toBeGreaterThanOrEqual(0);
  const open = styleSource.indexOf("{", start);
  let depth = 0;
  for (let index = open; index < styleSource.length; index++) {
    if (styleSource[index] === "{") depth++;
    else if (styleSource[index] === "}") {
      depth--;
      if (depth === 0) return styleSource.slice(start, index + 1);
    }
  }
  throw new Error(`规则没有闭合：${selector}`);
}

/** 取一条平铺规则，按 scoped 编译后返回选择器与声明体。 */
function compiledBody(selector: string) {
  const { code, errors } = compileStyle({
    source: ruleSource(selector),
    filename: "ButtonGroup.vue",
    id: "data-v-group-test",
    scoped: true,
  });
  expect(errors).toEqual([]);
  const match = code.match(/^([^\n{}]+)\{\s*([^}]*)\}/m);
  expect(match).not.toBeNull();
  return { selector: match![1]!.trim(), body: match![2]!, code };
}

const layoutRules = [
  ":global(:where(.ef-button-group))",
  ":global(:where(.ef-button-group--horizontal))",
  ":global(:where(.ef-button-group--vertical))",
  ":global(:where(.ef-button-group--align-start))",
  ":global(:where(.ef-button-group--align-end))",
  ":global(:where(.ef-button-group--align-between))",
  ":global(:where(.ef-button-group--gap-sm))",
  ":global(:where(.ef-button-group--gap-md))",
];

/* 布局在 vitest 里不注入；把编译后的规则塞进 <head>，用 getComputedStyle 验值。 */
function withGroupStyle<T>(className: string, run: (element: HTMLElement) => T) {
  const style = document.createElement("style");
  style.textContent = layoutRules
    .map((selector) => compiledBody(selector).code)
    .join("\n");
  document.head.appendChild(style);
  const element = document.createElement("div");
  element.className = className;
  document.body.appendChild(element);
  try {
    return run(element);
  } finally {
    element.remove();
    style.remove();
  }
}

describe("ButtonGroup", () => {
  it("是带名称的分组，attrs 透传到根节点", () => {
    const wrapper = mount(ButtonGroup, {
      attrs: { "aria-label": "表单操作" },
      slots: { default: "<button>取消</button><button>确认</button>" },
    });
    expect(wrapper.attributes("role")).toBe("group");
    expect(wrapper.attributes("aria-label")).toBe("表单操作");
    expect(wrapper.findAll("button")).toHaveLength(2);
  });

  it("默认横排、靠右、间距 12px", () => {
    const wrapper = mount(ButtonGroup);
    expect(wrapper.attributes("data-orientation")).toBe("horizontal");
    expect(wrapper.classes()).toContain("ef-button-group--horizontal");
    expect(wrapper.classes()).toContain("ef-button-group--align-end");
    expect(wrapper.classes()).toContain("ef-button-group--gap-md");
  });

  it("对齐与间距可以换", () => {
    const wrapper = mount(ButtonGroup, {
      props: { align: "between", gap: "sm" },
    });
    expect(wrapper.classes()).toContain("ef-button-group--align-between");
    expect(wrapper.classes()).toContain("ef-button-group--gap-sm");
    expect(wrapper.classes()).not.toContain("ef-button-group--gap-md");
  });

  it("竖排时按钮等宽，且不套用横排对齐", () => {
    const wrapper = mount(ButtonGroup, {
      props: { orientation: "vertical", align: "between" },
    });
    expect(wrapper.attributes("data-orientation")).toBe("vertical");
    expect(wrapper.classes()).toContain("ef-button-group--vertical");
    expect(wrapper.classes()).not.toContain("ef-button-group--align-between");
    expect(wrapper.classes()).not.toContain("ef-button-group--horizontal");
  });

  it("原生 data-* 与 aria-* 直接落到根上", () => {
    const wrapper = mount(ButtonGroup, {
      props: { orientation: "vertical" },
      attrs: {
        "data-testid": "group",
        "aria-label": "窄栏里的操作",
      },
    });
    expect(wrapper.attributes("data-orientation")).toBe("vertical");
    expect(wrapper.attributes("data-testid")).toBe("group");
    expect(wrapper.attributes("aria-label")).toBe("窄栏里的操作");
  });

  it("横排真实布局：flex、换行、纵向居中、12px 缝", () => {
    const wrapper = mount(ButtonGroup, {
      props: { align: "between", gap: "md" },
    });
    const computed = withGroupStyle(wrapper.element.className, (element) => {
      const style = getComputedStyle(element);
      return {
        display: style.display,
        wrap: style.flexWrap,
        align: style.alignItems,
        justify: style.justifyContent,
        gap: style.gap,
      };
    });
    wrapper.unmount();
    expect(computed).toEqual({
      display: "flex",
      wrap: "wrap",
      align: "center",
      justify: "space-between",
      gap: "0.75rem",
    });
  });

  it("竖排真实布局：列方向、拉伸等宽、8px 缝、不写 justify", () => {
    const wrapper = mount(ButtonGroup, {
      props: { orientation: "vertical", gap: "sm" },
    });
    const computed = withGroupStyle(wrapper.element.className, (element) => {
      const style = getComputedStyle(element);
      return {
        direction: style.flexDirection,
        align: style.alignItems,
        justify: style.justifyContent,
        gap: style.gap,
      };
    });
    wrapper.unmount();
    // 参考竖排分支只有 flex-col + items-stretch，没有 justify
    expect(computed).toEqual({
      direction: "column",
      align: "stretch",
      justify: "",
      gap: "0.5rem",
    });
  });

  it("布局选择器是 0 特异性，使用方 class 不靠顺序就能覆盖", () => {
    for (const selector of layoutRules) {
      const compiled = compiledBody(selector);
      // :global(:where()) 编译后不带 scoped 属性，权重为 0,0,0
      expect(compiled.selector.startsWith(":where(")).toBe(true);
      expect(compiled.code).not.toContain("[data-v-");
    }
    expect(compiledBody(":global(:where(.ef-button-group))").body).toContain(
      "display: flex",
    );
  });

  it("公开 Props 类型包含 div 属性与 data-*", () => {
    const props = {
      align: "between",
      orientation: "horizontal",
      gap: "sm",
      id: "actions",
      role: "group",
      "aria-label": "表单操作",
      "data-testid": "actions",
      "data-state": "open",
      onClick: () => {},
    } satisfies ButtonGroupProps;
    const align: ButtonGroupAlign = props.align;
    const orientation: ButtonGroupOrientation = props.orientation;
    const gap: ButtonGroupGap = props.gap;
    expect([align, orientation, gap]).toEqual([
      "between",
      "horizontal",
      "sm",
    ]);
  });

  it("原生入口 <ef-button-group>：aria-label 与 data-* 落到内层分组", async () => {
    const tag = "ef-button-group-r3-probe";
    if (!customElements.get(tag)) {
      customElements.define(
        tag,
        withHostBridge(
          defineCustomElement(ButtonGroup as never, { shadowRoot: false }),
        ),
      );
    }
    const host = document.createElement(tag) as HTMLElement & {
      align?: string;
      gap?: string;
    };
    host.setAttribute("aria-label", "表单操作");
    host.setAttribute("data-testid", "actions");
    host.align = "start";
    host.gap = "sm";
    host.innerHTML = "<button>取消</button><button>确认</button>";
    document.body.append(host);
    for (let i = 0; i < 12; i++) {
      await nextTick();
      await Promise.resolve();
    }

    try {
      const group = host.querySelector<HTMLElement>("div[role='group']");
      expect(group).not.toBeNull();
      expect(group!.getAttribute("aria-label")).toBe("表单操作");
      // Vue 的 _setAttr 会 camelize，未修正时这里是 datatestid
      expect(group!.getAttribute("data-testid")).toBe("actions");
      expect(group!.hasAttribute("datatestid")).toBe(false);
      expect(group!.getAttribute("data-orientation")).toBe("horizontal");
      expect(group!.classList.contains("ef-button-group--align-start")).toBe(
        true,
      );
      expect(group!.classList.contains("ef-button-group--gap-sm")).toBe(true);
      expect(group!.querySelectorAll("button")).toHaveLength(2);
    } finally {
      host.remove();
      for (let i = 0; i < 4; i++) {
        await nextTick();
        await Promise.resolve();
      }
    }
  });

  it("演示与参考 Group 故事逐条对应", () => {
    for (const label of [
      "表单操作",
      "向导步骤",
      "领取数量",
      "窄栏里的操作",
    ]) {
      expect(demoSource).toContain(`aria-label="${label}"`);
    }
    expect(demoSource).toContain(">取消<");
    expect(demoSource).toContain(">确认<");
    expect(demoSource).toContain(">上一步<");
    expect(demoSource).toContain(">下一步<");
    expect(demoSource).toContain(">稍后再说<");
    expect(demoSource).toContain(">立即前往<");
    expect(demoSource).toContain("通宽按钮");
    expect(demoSource).toMatch(/max-width:\s*28rem/);
  });
});
