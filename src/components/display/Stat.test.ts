/*
 * Stat 的行为测试：渲染顺序、// 对读屏隐藏、数字排版、增量两种走法、尺寸、
 * 晚到插槽、空字符串占位、消费方 class 覆盖。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { mount, type VueWrapper } from "@vue/test-utils";
import { compileStyle } from "vue/compiler-sfc";
import { describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";
import Stat, { type StatProps } from "./Stat.vue";
/* css: false 时样式不进 DOM，直接锁定 SFC 里的排版声明 */
import source from "./Stat.vue?raw";

const styleSource = source.slice(
  source.indexOf("<style"),
  source.lastIndexOf("</style>"),
);

/* 有意偏离参考的一处：label 可省略，只用 #label 插槽也能通过类型检查 */
const slotOnly: StatProps = { value: "1", unit: "" };
void slotOnly;

type Specificity = [ids: number, classes: number, types: number];

/* 只覆盖本测试用到的选择器形状：:where() 计 0，:not() / :is() 取参数。 */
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

/* 取一条平铺规则到第一个右花括号为止；对本文件已经够用。 */
function styleBody(scss: string, selector: string) {
  const start = scss.indexOf(`${selector} {`);
  expect(start, `样式缺少 ${selector}`).toBeGreaterThanOrEqual(0);
  const open = scss.indexOf("{", start);
  const close = scss.indexOf("}", open);
  return scss.slice(open + 1, close);
}

function declaration(scss: string, selector: string, property: string) {
  const body = styleBody(scss, selector);
  const match = body.match(
    new RegExp(`(?:^|[;\\s])${property}\\s*:\\s*([^;]+);`),
  );
  expect(match, `${selector} 缺少 ${property}`).not.toBeNull();
  return match![1]!.trim();
}

/* 令牌以 16px 为基准：测试把 rem 换算回像素，锁报告的实测值。 */
const tokens = readFileSync(
  resolve(process.cwd(), "src/styles/_tokens.scss"),
  "utf8",
);
function tokenPx(name: string) {
  const match = tokens.match(new RegExp(`--${name}:\\s*([\\d.]+)rem`));
  expect(match, `令牌缺少 ${name}`).not.toBeNull();
  return Number(match![1]) * 16;
}

/** 把源码里的一条规则按 scoped 编译，返回选择器、声明体与完整代码。 */
function compileScopedRule(ruleSource: string, id = "data-v-stat-test") {
  const { code, errors } = compileStyle({
    source: ruleSource,
    filename: "Stat.vue",
    id,
    scoped: true,
  });
  expect(errors).toEqual([]);
  const match = code.match(/^([^\n{}]+)\{\s*([^}]*)\}/m);
  expect(match).not.toBeNull();
  return { selector: match![1]!.trim(), body: match![2]!, code };
}

/* 取出收空容器的规则：三条选择器写在一起，注入时整条用。 */
function emptyRule() {
  const rule = styleSource.match(/\.ef-stat__unit:empty[\s\S]*?\n\}/)?.[0];
  expect(rule, "样式缺少收空容器的规则").toBeDefined();
  return rule!;
}

/** 挂载后从根节点读真实的 scope id；编译规则时沿用，选择器才匹配。 */
function scopeIdOf(wrapper: VueWrapper) {
  const scopeId = Object.keys(wrapper.get(".ef-stat").attributes()).find((key) =>
    key.startsWith("data-v-"),
  );
  expect(scopeId, "根节点没有 scoped 标记").toBeDefined();
  return scopeId!;
}

/*
 * 组件样式在 vitest 里不注入；把编译后的规则临时塞进 <head>，
 * 再用 getComputedStyle 验可见性与级联。测试结束一定移除，避免互相污染。
 */
function withInjectedStyle(ruleSource: string, id: string, run: () => void) {
  const { code } = compileScopedRule(ruleSource, id);
  const style = document.createElement("style");
  style.textContent = code;
  document.head.appendChild(style);
  try {
    run();
  } finally {
    style.remove();
  }
}

/* jsdom 会把空插槽留下的零长度文本节点当成子节点；复制一份 DOM 再 normalize，
   与 Chrome 的 :empty 行为一致，也不会碰 Vue 正在管理的节点。 */
function displaySnapshot(wrapper: VueWrapper) {
  const clone = wrapper.get(".ef-stat").element.cloneNode(true) as HTMLElement;
  clone.normalize();
  document.body.appendChild(clone);
  try {
    return {
      unit: getComputedStyle(clone.querySelector(".ef-stat__unit")!).display,
      tag: getComputedStyle(clone.querySelector(".ef-tag")!).display,
    };
  } finally {
    clone.remove();
  }
}

describe("Stat", () => {
  it("按微标 → 数字 → 单位渲染，// 对读屏隐藏", () => {
    const wrapper = mount(Stat, {
      props: { label: "TOTAL", value: "1,280", unit: "件" },
    });

    expect(wrapper.text()).toContain("TOTAL");
    expect(wrapper.text()).toContain("1,280");
    expect(wrapper.text()).toContain("件");
    const marker = wrapper.get(".ef-stat__label span");
    expect(marker.text()).toBe("//");
    expect(marker.attributes("aria-hidden")).toBe("true");
  });

  it("只用 #label 插槽时不需要 label 属性，也没有必填警告", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const wrapper = mount(Stat, {
      props: { value: "1,280", unit: "件" },
      slots: { label: () => "SLOT LABEL" },
    });

    expect(wrapper.get(".ef-stat__label").text()).toBe("// SLOT LABEL");
    expect(warn.mock.calls.flat().join("\n")).not.toContain(
      'Missing required prop: "label"',
    );
    warn.mockRestore();
  });

  it("数字和微标用技术字体与等宽数字", () => {
    const wrapper = mount(Stat, {
      props: { label: "SAMPLE 01", value: "1,280" },
    });
    expect(wrapper.get(".ef-stat").attributes("data-size")).toBe("md");
    expect(source).toMatch(/\.ef-stat__value\s*\{[^}]*font-family:\s*var\(--ef-font-tech\)/);
    expect(source).toMatch(/\.ef-stat__value\s*\{[^}]*@include tabular/);
    expect(source).toMatch(/\.ef-stat__label\s*\{[^}]*@include tabular/);
  });

  it("排版锁：md 52px、lg 72px、单位 14px/1.4、微标 12px/0.05em", () => {
    /* 参考 Stat.tsx：value 用 text-4xl / text-5xl，unit、delta、label 各按一档 */
    expect(declaration(styleSource, ".ef-stat__value", "font-size")).toBe(
      "var(--ef-text-4xl)",
    );
    expect(tokenPx("ef-text-4xl")).toBe(52);
    expect(declaration(styleSource, ".ef-stat__value", "line-height")).toBe(
      "1",
    );
    expect(declaration(styleSource, ".ef-stat__value", "font-weight")).toBe(
      "500",
    );

    const large = styleBody(
      styleSource,
      '.ef-stat[data-size="lg"] .ef-stat__value',
    );
    expect(large).toMatch(/font-size:\s*var\(--ef-text-5xl\)/);
    expect(tokenPx("ef-text-5xl")).toBe(72);

    expect(declaration(styleSource, ".ef-stat__label", "font-size")).toBe(
      "var(--ef-text-xs)",
    );
    expect(tokenPx("ef-text-xs")).toBe(12);
    expect(
      parseFloat(declaration(styleSource, ".ef-stat__label", "letter-spacing")) *
        12,
    ).toBeCloseTo(0.6, 5);

    expect(declaration(styleSource, ".ef-stat__unit", "font-size")).toBe(
      "var(--ef-text-sm)",
    );
    expect(tokenPx("ef-text-sm")).toBe(14);
    expect(
      14 * Number(declaration(styleSource, ".ef-stat__unit", "line-height")),
    ).toBeCloseTo(19.6, 5);

    /* figure 上外边距 8px、列/行 gap 8/4px */
    expect(declaration(styleSource, ".ef-stat__figure", "margin")).toBe(
      "0.5rem 0 0",
    );
    expect(declaration(styleSource, ".ef-stat__figure", "column-gap")).toBe(
      "0.5rem",
    );
    expect(declaration(styleSource, ".ef-stat__figure", "row-gap")).toBe(
      "0.25rem",
    );
  });

  it("增量默认渲染为增益签", () => {
    const wrapper = mount(Stat, {
      props: { label: "TOTAL", value: "1,280", delta: "+6%" },
    });
    const tag = wrapper.get(".ef-tag");
    expect(tag.attributes("data-variant")).toBe("gain");
    expect(tag.attributes("data-trend")).toBe("up");
    expect(tag.text()).toBe("+6%");
  });

  it("下降渲染为危险色文字，不是增益签", () => {
    const wrapper = mount(Stat, {
      props: { label: "TOTAL", value: "1,280", delta: "−2%", trend: "down" },
    });
    expect(wrapper.find(".ef-tag").exists()).toBe(false);
    const delta = wrapper.get(".ef-stat__delta-down");
    expect(delta.text()).toBe("−2%");
    expect(delta.attributes("data-trend")).toBe("down");
    expect(source).toMatch(/\.ef-stat__delta-down\s*\{[^}]*line-height:\s*1\.4/);
  });

  it("lg 用更大的字阶", () => {
    const wrapper = mount(Stat, {
      props: { label: "TOTAL", value: "96", size: "lg" },
    });
    expect(wrapper.get(".ef-stat").attributes("data-size")).toBe("lg");
    expect(source).toMatch(
      /\.ef-stat\[data-size="lg"\] \.ef-stat__value\s*\{[^}]*font-size:\s*var\(--ef-text-5xl\)/,
    );
  });

  it("value 槽优先于属性，可以放滚动数字", () => {
    const wrapper = mount(Stat, {
      props: { label: "TOTAL", value: "忽略" },
      slots: { value: () => "128" },
    });
    expect(wrapper.get(".ef-stat__value").text()).toBe("128");
  });

  it("unit / delta 插槽晚到时出现，移除后重新收掉", async () => {
    const show = ref(false);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            Stat,
            { label: "TOTAL", value: "1,280" },
            show.value ? { unit: () => "件", delta: () => "+6%" } : {},
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    const scopeId = scopeIdOf(wrapper);

    withInjectedStyle(emptyRule(), scopeId, () => {
      const unit = wrapper.get(".ef-stat__unit").element;
      const tag = wrapper.get(".ef-tag").element;
      const display = displaySnapshot(wrapper);
      expect(unit.textContent).toBe("");
      expect(tag.textContent).toBe("");
      expect(display.unit).toBe("none");
      expect(display.tag).toBe("none");
    });

    show.value = true;
    await nextTick();

    withInjectedStyle(emptyRule(), scopeId, () => {
      const unit = wrapper.get(".ef-stat__unit").element;
      const tag = wrapper.get(".ef-tag").element;
      expect(unit.textContent).toBe("件");
      expect(tag.textContent).toBe("+6%");
      const display = displaySnapshot(wrapper);
      expect(display.unit).not.toBe("none");
      expect(display.tag).not.toBe("none");
    });

    show.value = false;
    await nextTick();

    withInjectedStyle(emptyRule(), scopeId, () => {
      const display = displaySnapshot(wrapper);
      expect(display.unit).toBe("none");
      expect(display.tag).toBe("none");
    });

    wrapper.unmount();
  });

  it("null 的 unit / delta 收掉容器，不占位", () => {
    const wrapper = mount(Stat, {
      props: { label: "TOTAL", value: "1", unit: null, delta: null },
      attachTo: document.body,
    });
    const scopeId = scopeIdOf(wrapper);
    const unit = wrapper.get(".ef-stat__unit").element;
    const tag = wrapper.get(".ef-tag").element;

    withInjectedStyle(emptyRule(), scopeId, () => {
      expect(unit.hasAttribute("data-blank")).toBe(false);
      expect(tag.hasAttribute("data-blank")).toBe(false);
      const display = displaySnapshot(wrapper);
      expect(display.unit).toBe("none");
      expect(display.tag).toBe("none");
    });

    wrapper.unmount();
  });

  it('unit="" / delta="" 按参考保留空单位与空增益签', () => {
    const wrapper = mount(Stat, {
      props: { label: "TOTAL", value: "1", unit: "", delta: "" },
      attachTo: document.body,
    });
    const scopeId = scopeIdOf(wrapper);
    const unit = wrapper.get(".ef-stat__unit").element;
    const tag = wrapper.get(".ef-tag").element;

    withInjectedStyle(emptyRule(), scopeId, () => {
      /* 参考只排除 undefined / null：空字符串仍然占位，数据到达时布局不跳 */
      expect(unit.hasAttribute("data-blank")).toBe(true);
      expect(tag.hasAttribute("data-blank")).toBe(true);
      const display = displaySnapshot(wrapper);
      expect(display.unit).not.toBe("none");
      expect(display.tag).not.toBe("none");
      expect(tag.classList.contains("ef-tag--sm")).toBe(true);
    });

    wrapper.unmount();
  });

  it("消费方单个 class 能盖掉左墨线与内边距", () => {
    const rule = styleSource.match(
      /:global\(div:where\(\.ef-stat\)\)\s*\{[\s\S]*?\n\}/,
    )?.[0];
    expect(rule, "根规则必须是 div:where(.ef-stat)").toBeDefined();
    const compiled = compileScopedRule(rule!);

    /* 0,0,1：压得过后置 reset 的 `* { border: 0 solid }`（0,0,0），
       又低于消费方单个 class（0,1,0），border-0 / pl-0 才能生效 */
    expect(compiled.selector).toBe("div:where(.ef-stat)");
    expect(compiled.code).not.toContain("[data-v-");
    expect(specificity(compiled.selector)).toEqual([0, 0, 1]);
    expect(
      compareSpecificity(specificity(compiled.selector), [0, 0, 0]),
    ).toBeGreaterThan(0);
    expect(
      compareSpecificity(specificity(compiled.selector), [0, 1, 0]),
    ).toBeLessThan(0);

    const plain = mount(Stat, {
      props: { label: "TOTAL", value: "1" },
      attachTo: document.body,
    });
    const overridden = mount(Stat, {
      props: { label: "TOTAL", value: "1" },
      attrs: { class: "border-0 pl-0" },
      attachTo: document.body,
    });

    const style = document.createElement("style");
    style.textContent = `${compiled.code}.border-0{border-left-width:0}.pl-0{padding-left:0}`;
    document.head.appendChild(style);
    try {
      const plainStyle = getComputedStyle(plain.get(".ef-stat").element);
      expect(plainStyle.borderLeftWidth).toBe("4px");
      expect(plainStyle.paddingLeft).toBe("1rem");

      const overriddenStyle = getComputedStyle(
        overridden.get(".ef-stat").element,
      );
      expect(overriddenStyle.borderLeftWidth).toBe("0px");
      expect(overriddenStyle.paddingLeft).toBe("0px");
    } finally {
      style.remove();
      plain.unmount();
      overridden.unmount();
    }
  });
});
