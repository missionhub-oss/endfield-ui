/*
 * IconButton 的行为测试：语义、四变体×三尺寸、圆角契约、图标对读屏隐藏、
 * 禁用点击、强制色规则，以及审计里回归过的 disabled+pressed。
 *
 * 视觉由演示页与像素审查负责；这里锁的是“改错了会静默坏掉”的那几条。
 */
import { mount } from "@vue/test-utils";
import { compileStyle } from "vue/compiler-sfc";
import { defineCustomElement, nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import { Close } from "../../icons/Close";
import type { IconButtonProps } from "../../types/props";
import IconButton, {
  type IconButtonSize,
  type IconButtonVariant,
} from "./IconButton.vue";
import { withHostBridge } from "../../web-host";
/* css: false 时样式不进 DOM，样式契约直接锁在 SFC 源码与编译结果上 */
import source from "./IconButton.vue?raw";
import demoSource from "./IconButton.demo.vue?raw";

const variants = ["plain", "floating", "accent", "inverse"] as const;
const sizes = ["sm", "md", "lg"] as const;

const styleSource = source.slice(
  source.indexOf("<style"),
  source.lastIndexOf("</style>"),
);

/** 把一条规则按 scoped 编译，返回选择器、声明体与完整代码。 */
function compileScopedRule(ruleSource: string) {
  const { code, errors } = compileStyle({
    source: ruleSource,
    filename: "IconButton.vue",
    id: "data-v-icon-test",
    scoped: true,
  });
  expect(errors).toEqual([]);
  const match = code.match(/^([^\n{}]+)\{\s*([^}]*)\}/m);
  expect(match).not.toBeNull();
  return { selector: match![1]!.trim(), body: match![2]!, code };
}

/** 取源码里某条平铺规则（到第一个右花括号为止）。occurrence 从 0 起。 */
function rule(selector: string, occurrence = 0) {
  let start = -1;
  let from = 0;
  for (let index = 0; index <= occurrence; index++) {
    start = styleSource.indexOf(`${selector} {`, from);
    expect(start, `样式缺少第 ${index + 1} 处 ${selector}`).toBeGreaterThanOrEqual(0);
    from = start + selector.length;
  }
  const open = styleSource.indexOf("{", start);
  const close = styleSource.indexOf("}", open);
  return styleSource.slice(start, close + 1);
}

/* 注入真实级联用的几条布局规则：基础几何 + 三档尺寸 + floating 圆角 */
function layoutRuleCode() {
  return [
    ":global(:where(.ef-icon-button))",
    ":global(:where(.ef-icon-button--sm))",
    ":global(:where(.ef-icon-button--md))",
    ":global(:where(.ef-icon-button--lg))",
    ":global(:where(.ef-icon-button--floating))",
  ]
    .map((selector) => compileScopedRule(rule(selector)).code)
    .join("\n");
}

describe("IconButton", () => {
  it("默认 plain md，type 为 button", () => {
    const wrapper = mount(IconButton, {
      props: { "aria-label": "关闭" },
    });
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining([
        "ef-icon-button",
        "ef-icon-button--plain",
        "ef-icon-button--md",
      ]),
    );
    expect(wrapper.attributes("data-variant")).toBe("plain");
    expect(wrapper.attributes("data-size")).toBe("md");
    expect(wrapper.attributes("type")).toBe("button");
    expect(wrapper.attributes("aria-label")).toBe("关闭");
  });

  it("四种变体与三档尺寸都落到类名和 data 属性", () => {
    for (const variant of variants) {
      for (const size of sizes) {
        const wrapper = mount(IconButton, {
          props: { "aria-label": "关闭", variant, size },
        });
        expect(wrapper.classes()).toContain(`ef-icon-button--${variant}`);
        expect(wrapper.classes()).toContain(`ef-icon-button--${size}`);
        expect(wrapper.attributes("data-variant")).toBe(variant);
        expect(wrapper.attributes("data-size")).toBe(size);
      }
    }
  });

  it("公开 Props 类型包含原生 button 属性与 data-*", () => {
    // $props 漏掉原生属性面时，这一段无法通过类型检查。
    const props = {
      "aria-label": "关闭",
      id: "close",
      name: "close",
      form: "dialog",
      value: "cancel",
      tabindex: 0,
      "aria-describedby": "tip",
      "data-testid": "close",
      onClick: () => {},
    } satisfies IconButtonProps;
    const size: IconButtonSize = "md";
    const variant: IconButtonVariant = "plain";
    expect(props.id).toBe("close");
    expect([size, variant]).toEqual(["md", "plain"]);
  });

  it("原生属性经 $attrs 落到按钮", () => {
    const onClick = vi.fn();
    const wrapper = mount(IconButton, {
      props: { "aria-label": "关闭" },
      attrs: {
        id: "close",
        name: "close",
        "aria-describedby": "tip",
        "data-testid": "close",
        onClick,
      },
    });
    expect(wrapper.attributes("id")).toBe("close");
    expect(wrapper.attributes("name")).toBe("close");
    expect(wrapper.attributes("aria-describedby")).toBe("tip");
    expect(wrapper.attributes("data-testid")).toBe("close");
    wrapper.element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("可访问名称来自 aria-label，图标对辅助技术隐藏", () => {
    const wrapper = mount(IconButton, {
      props: { "aria-label": "关闭" },
      slots: { default: Close },
    });
    expect(wrapper.attributes("aria-label")).toBe("关闭");
    expect(wrapper.get("svg").attributes("aria-hidden")).toBe("true");
  });

  it("输出 aria-pressed：true / false / 不是开关时省略", () => {
    const on = mount(IconButton, {
      props: { "aria-label": "加粗", pressed: true },
    });
    expect(on.attributes("aria-pressed")).toBe("true");
    expect(on.classes()).toContain("is-pressed");

    const off = mount(IconButton, {
      props: { "aria-label": "收藏", pressed: false },
    });
    expect(off.attributes("aria-pressed")).toBe("false");
    expect(off.classes()).not.toContain("is-pressed");

    const toggle = mount(IconButton, { props: { "aria-label": "关闭" } });
    expect(toggle.attributes("aria-pressed")).toBeUndefined();
  });

  it("方形的三种是 4px 圆角，floating 是圆，按下与禁用时也一样", () => {
    // 圆角由基础规则给 4px、floating 覆盖成 9999px；状态规则不碰它。
    const base = compileScopedRule(rule(":global(:where(.ef-icon-button))"));
    expect(base.body).toContain(
      "border-radius: var(--ef-radius-sm)",
    );
    expect(base.selector).toBe(":where(.ef-icon-button)");

    const floating = compileScopedRule(
      rule(":global(:where(.ef-icon-button--floating))"),
    );
    expect(floating.body).toContain("border-radius: 9999px");

    for (const selector of styleSource.matchAll(/\.is-disabled[^{]*\{([^}]*)\}/g)) {
      expect(selector[1]).not.toContain("border-radius");
    }
    for (const selector of styleSource.matchAll(/\.is-pressed[^{]*\{([^}]*)\}/g)) {
      expect(selector[1]).not.toContain("border-radius");
    }
  });

  it("尺寸与图标按 :where 给默认值，使用方一个 class 就能覆盖", () => {
    const sm = compileScopedRule(rule(":global(:where(.ef-icon-button--sm))"));
    expect(sm.selector).toBe(":where(.ef-icon-button--sm)");
    // 0 特异性：消费方 .my-icon-button 的 width / height 直接胜出
    expect(sm.code).not.toContain("[data-v-");
    expect(sm.body).toContain("width: 2rem");
    expect(sm.body).toContain("height: 2rem");

    const md = compileScopedRule(rule(":global(:where(.ef-icon-button--md))"));
    expect(md.body).toContain("width: 2.5rem");
    const lg = compileScopedRule(rule(":global(:where(.ef-icon-button--lg))"));
    expect(lg.body).toContain("width: 3rem");

    // 图标跟着尺寸档走 16 / 20 / 24px
    for (const [size, icon] of [
      ["sm", "1rem"],
      ["md", "1.25rem"],
      ["lg", "1.5rem"],
    ] as const) {
      const svg = compileScopedRule(
        rule(`:global(:where(.ef-icon-button--${size}) svg)`),
      );
      expect(svg.body).toContain(`width: ${icon}`);
      expect(svg.body).toContain(`height: ${icon}`);
    }
  });

  it("sm 的命中区用伪元素补 8px，强制色多补 1px", () => {
    const hit = compileScopedRule(
      rule(":global(:where(.ef-icon-button--sm)::after)"),
    );
    expect(hit.body).toContain("inset: -0.25rem");
    // 源文件里高对比模式的那条必须写 -5px（1px 线占掉 1px）
    expect(styleSource).toMatch(
      /forced-colors:\s*active\)[\s\S]*?inset:\s*-0\.3125rem/,
    );
  });

  it("悬停只在 hover 可用的设备上生效", () => {
    // 触屏点按后不能把 accent / inverse 的底色粘住
    expect(styleSource).toMatch(
      /@media\s*\(hover:\s*hover\)\s*\{[\s\S]*?\.ef-icon-button:hover:not\(\.is-disabled\)/,
    );
  });

  it("过渡覆盖参考 transition-colors 的整组属性", () => {
    const base = compileScopedRule(rule(":global(.ef-icon-button)"));
    for (const property of [
      "color",
      "background-color",
      "border-color",
      "outline-color",
      "text-decoration-color",
      "fill",
      "stroke",
    ]) {
      expect(base.body).toContain(property);
    }
    expect(base.body).toContain("transition-duration: var(--ef-duration-fast)");
    expect(base.body).toContain(
      "transition-timing-function: var(--ef-ease-standard)",
    );
  });

  it("消费方一个 class 就能改掉宽高与圆角，不依赖样式表顺序", () => {
    const wrapper = mount(IconButton, {
      props: { "aria-label": "关闭", size: "sm" },
      attrs: { class: "my-icon-button" },
      attachTo: document.body,
    });

    const style = document.createElement("style");
    style.textContent = `${layoutRuleCode()}
.my-icon-button { width: 3.75rem; height: 3.75rem; border-radius: 1.25rem; }`;
    document.head.appendChild(style);
    try {
      const computed = getComputedStyle(wrapper.element);
      expect(computed.width).toBe("3.75rem");
      expect(computed.height).toBe("3.75rem");
      expect(computed.borderRadius).toBe("1.25rem");
    } finally {
      style.remove();
      wrapper.unmount();
    }
  });

  it("配色走变量：消费方改 --ef-icon-button-bg 即可换底，不需要提高权重", () => {
    const wrapper = mount(IconButton, {
      props: { "aria-label": "关闭" },
      attrs: { class: "branded" },
      attachTo: document.body,
    });
    const style = document.createElement("style");
    style.textContent = `.branded { --ef-icon-button-bg: rgb(1, 2, 3); }`;
    document.head.appendChild(style);
    try {
      // 变体的变量块在 :where() 里，0 特异性；消费方单个类直接胜出
      const tokens = compileScopedRule(
        rule(":global(:where(.ef-icon-button--plain))"),
      );
      expect(tokens.code).not.toContain("[data-v-");
      expect(tokens.body).toContain(
        "--ef-icon-button-bg: var(--ef-surface-sunken)",
      );
    } finally {
      style.remove();
      wrapper.unmount();
    }
  });

  it("inverse 在浮层打开时保持墨底，data-state / data-popup-open 都认", () => {
    const open = styleSource.match(
      /\.ef-icon-button--inverse\[data-state="open"\][\s\S]*?\}/,
    )?.[0];
    expect(open).toBeDefined();
    expect(styleSource).toContain(".ef-icon-button--inverse[data-popup-open]");
    expect(open).toContain("var(--ef-icon-button-bg-state");
  });

  it("禁用色规则写在按下与激活规则之后，禁用 + pressed 不闪激活色", () => {
    const pressedAt = styleSource.indexOf(
      ".ef-icon-button.is-pressed:active:not(.is-disabled)",
    );
    const disabledAt = styleSource.indexOf(".ef-icon-button.is-disabled)");
    expect(pressedAt).toBeGreaterThan(-1);
    expect(disabledAt).toBeGreaterThan(pressedAt);

    // 所有 :hover / :active 都排除禁用
    for (const match of styleSource.matchAll(
      /\.ef-icon-button(?::is-pressed)?:(?:hover|active)([^{]*)\{/g,
    )) {
      expect(match[1]).toContain(":not(.is-disabled)");
    }

    for (const variant of variants) {
      const wrapper = mount(IconButton, {
        props: { "aria-label": "收藏", variant, disabled: true, pressed: true },
      });
      expect(wrapper.classes()).toEqual(
        expect.arrayContaining(["is-disabled", "is-pressed"]),
      );
      expect(wrapper.attributes("aria-pressed")).toBe("true");
    }
  });

  it("禁用时按钮带 disabled，原生 click 不触发、不冒泡给监听器", () => {
    const onClick = vi.fn();
    const wrapper = mount(IconButton, {
      props: { "aria-label": "下一页", disabled: true },
      attrs: { onClick },
    });
    const button = wrapper.element as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.matches(":disabled")).toBe(true);
    button.click();
    expect(onClick).not.toHaveBeenCalled();
  });

  it("高对比模式：激活用 Highlight，禁用用 GrayText", () => {
    expect(styleSource).toMatch(
      /@media\s*\(forced-colors:\s*active\)[\s\S]*?\.ef-icon-button\.is-pressed:not\(\.is-disabled\)[^{]*\{[^}]*background:\s*Highlight[^}]*color:\s*HighlightText/,
    );
    expect(styleSource).toMatch(
      /@media\s*\(forced-colors:\s*active\)[\s\S]*?\.ef-icon-button\.is-disabled[^{]*\{[^}]*border-color:\s*GrayText[^}]*color:\s*GrayText/,
    );
  });

  it("原生宿主 <ef-icon-button> 与按钮同高，不再撑出行盒", () => {
    // 宿主默认 inline 时是 40×24；根因在共享 web.ts，这里先守住本组件
    expect(styleSource).toMatch(
      /:global\(:where\(ef-icon-button\)\)\s*\{[^}]*display:\s*inline-flex[^}]*flex-shrink:\s*0/,
    );
  });

  it("原生入口 <ef-icon-button>：插槽、aria-label、变体与 data-* 都落到内层按钮", async () => {
    const tag = "ef-icon-button-r3-probe";
    if (!customElements.get(tag)) {
      customElements.define(
        tag,
        withHostBridge(
          defineCustomElement(IconButton as never, { shadowRoot: false }),
        ),
      );
    }
    const host = document.createElement(tag) as HTMLElement & {
      variant?: string;
      size?: string;
    };
    host.setAttribute("aria-label", "分享");
    host.setAttribute("data-testid", "share");
    host.setAttribute("data-state", "open");
    host.variant = "inverse";
    host.size = "sm";
    host.innerHTML = "<span>↗</span>";
    document.body.append(host);
    for (let i = 0; i < 12; i++) {
      await nextTick();
      await Promise.resolve();
    }

    try {
      const button = host.querySelector<HTMLButtonElement>("button");
      expect(button).not.toBeNull();
      expect(button!.getAttribute("aria-label")).toBe("分享");
      expect(button!.getAttribute("data-variant")).toBe("inverse");
      expect(button!.getAttribute("data-size")).toBe("sm");
      expect(button!.classList.contains("ef-icon-button--inverse")).toBe(true);
      expect(button!.textContent).toContain("↗");
      // data-* 在宿主上保留原名并复制到内层（共享 web-host 的桥）
      expect(button!.getAttribute("data-testid")).toBe("share");
      expect(button!.hasAttribute("datatestid")).toBe(false);
      expect(button!.getAttribute("data-state")).toBe("open");
    } finally {
      host.remove();
      for (let i = 0; i < 4; i++) {
        await nextTick();
        await Promise.resolve();
      }
    }
  });

  it("演示与参考故事同间距：变体 24px、尺寸/开关/禁用 16px、pager 数字不换行", () => {
    expect(demoSource).toMatch(/\.row\s*\{[^}]*gap:\s*1rem/);
    expect(demoSource).toMatch(/\.row--variants\s*\{[^}]*gap:\s*1\.5rem/);
    expect(demoSource).toMatch(/\.pager__value\s*\{[^}]*white-space:\s*nowrap/);
  });
});
