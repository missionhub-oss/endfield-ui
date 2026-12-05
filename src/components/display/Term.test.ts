/*
 * Term 的行为测试：strong 语义、色调映射与级联特异性、图标几何与读屏隐藏。
 */
import { mount } from "@vue/test-utils";
import { compileStyle } from "vue/compiler-sfc";
import { h } from "vue";
import { describe, expect, it } from "vitest";
import Term from "./Term.vue";
/* css: false 时样式不进 DOM，直接锁定 SFC 里的字重、色调与图标几何 */
import source from "./Term.vue?raw";
import demoSource from "./Term.demo.vue?raw";
import type { TermProps } from "../../types/props";

/* 公开 Props 必须覆盖原生 strong 属性；字段缺失时 vue-tsc 会在这里报错 */
const publicProps: TermProps = {
  tone: "danger",
  id: "damage",
  title: "伤害",
  "aria-label": "伤害",
  "data-testid": "damage",
};

/* 运行时 props 真的注册了；编译器丢掉整份声明时这里会是空对象 */
const runtimeProps = (Term as { props?: Record<string, unknown> }).props;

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

const styleSource = source.slice(
  source.indexOf("<style"),
  source.lastIndexOf("</style>"),
);

/*
 * 从样式块取一条平铺规则，按 scoped 方式编译，返回编译后的选择器与声明。
 * 色调与颜色规则都不夹 SCSS 嵌套，可以单独抽出来过一遍真实编译。
 */
function compiledRule(pattern: RegExp) {
  const match = styleSource.match(pattern);
  expect(match, `样式缺少规则 ${pattern}`).not.toBeNull();

  const { code, errors } = compileStyle({
    source: match![0],
    filename: "Term.vue",
    id: "data-v-term-test",
    scoped: true,
  });
  expect(errors).toEqual([]);

  const rule = code.trim();
  return {
    selector: rule.slice(0, rule.indexOf("{")).trim(),
    body: rule.slice(rule.indexOf("{") + 1, rule.lastIndexOf("}")).trim(),
  };
}

describe("Term", () => {
  it("是一个加粗并着色的 strong，默认 accent", () => {
    const wrapper = mount(Term, { slots: { default: "120%" } });
    expect(wrapper.element.tagName).toBe("STRONG");
    expect(wrapper.attributes("data-tone")).toBe("accent");
    expect(wrapper.text()).toBe("120%");
  });

  it("只用 700 字重和语义色强调，没有下划线", () => {
    /* 字重落在 :global(.ef-term)，和使用方 font-normal（0,1,0）同分 */
    expect(source).toMatch(/font-weight:\s*700/);
    expect(source).not.toContain("text-decoration");
    expect(source).not.toContain("underline");
    expect(source).not.toContain("!important");
  });

  it("五种 tone 各自以 0 特异性写入颜色变量，映射到语义色令牌", () => {
    const danger = mount(Term, {
      props: { tone: "danger" },
      slots: { default: "灼烧" },
    });
    expect(danger.attributes("data-tone")).toBe("danger");

    const tones = {
      accent: "--ef-accent-ink",
      info: "--ef-info",
      success: "--ef-success",
      warning: "--ef-warning",
      danger: "--ef-danger",
    } as const;

    for (const [tone, token] of Object.entries(tones)) {
      const { selector, body } = compiledRule(
        new RegExp(
          `:global\\(:where\\(\\.ef-term\\[data-tone="${tone}"\\]\\)\\)\\s*\\{[^}]*\\}`,
        ),
      );
      // 每条色调都得自带 :global，编译后不带 scoped 属性，避免单条退回高特异性。
      expect(selector).toBe(`:where(.ef-term[data-tone="${tone}"])`);
      expect(specificity(selector)).toEqual([0, 0, 0]);
      // 0 特异性规则只写变量，正式颜色交给下面 0,1,0 的 .ef-term。
      expect(body).toMatch(new RegExp(`--ef-term-color:\\s*var\\(${token}\\)`));
      expect(body).not.toMatch(/(?:^|[;{])\s*color\s*:/);
    }
  });

  it("字重与颜色同为 0,1,0：压过元素规则，调用方单类仍可覆盖", () => {
    const { selector, body } = compiledRule(/:global\(\.ef-term\)\s*\{[^}]*\}/);
    // :global 让规则不带 data-v，编译后正好是参考 font-bold / text-* 的 0,1,0。
    expect(selector).toBe(".ef-term");
    expect(specificity(selector)).toEqual([0, 1, 0]);
    // 排版/重置里的 strong { color } / strong { font-weight } 是 0,0,1，必须赢。
    expect(compareSpecificity(specificity(selector), [0, 0, 1])).toBeGreaterThan(0);
    // 使用方单个 class（font-normal / text-*）也是 0,1,0，同分后加载即可覆盖。
    expect(compareSpecificity(specificity(selector), [0, 1, 0])).toBe(0);
    // 颜色只读变量，字重就是参考的 font-bold，不用 !important。
    expect(body.replace(/\s+/g, " ").trim()).toBe(
      "font-weight: 700; color: var(--ef-term-color);",
    );
  });

  it("公开类型能接受原生 strong 属性", () => {
    expect(publicProps.tone).toBe("danger");
    expect(publicProps.id).toBe("damage");
    /* 自有 tone 必须真的注册成运行时 prop；丢了就会永远读默认 accent */
    expect(Object.keys(runtimeProps ?? {})).toEqual(["tone"]);
  });

  it("调用方 class 透传到根节点", () => {
    const wrapper = mount(Term, {
      attrs: { class: "custom-tone" },
      slots: { default: "120%" },
    });
    expect(wrapper.classes()).toContain("custom-tone");
  });

  it("图标对读屏隐藏，文字照常读出来", () => {
    const wrapper = mount(Term, {
      props: { tone: "warning" },
      slots: {
        default: () => "过载",
        icon: () => h("svg", { "data-testid": "icon" }),
      },
    });
    expect(wrapper.get('[data-testid="icon"]').element.parentElement?.getAttribute(
      "aria-hidden",
    )).toBe("true");
    expect(wrapper.text()).toContain("过载");
  });

  it("文件头与演示的文字紧贴图标标签，不把格式化空白带进插槽", () => {
    /* 多行插槽会在图标后多出近一个字的空隙，并在中文标点前加空格 */
    expect(source).toContain(
      '<Term tone="warning"><template #icon><StatusWarning /></template>燃料 30</Term>',
    );
    /* 每一处 #icon 的结束标签后面必须紧跟文字，不能换行或留空格 */
    for (const line of demoSource.split("\n")) {
      if (!line.includes("<template #icon>")) continue;
      expect(line, `图标插槽后紧跟文字：${line.trim()}`).toMatch(/<\/template>\S/);
    }
  });

  it("演示用真实的 Panel 母体，正文与说明行高对齐参考", () => {
    /* 参考故事是 Panel > PanelHeader + PanelBody，不是自建 .panel 盒子 */
    expect(demoSource).toMatch(/<Panel\b/);
    expect(demoSource).toMatch(/<PanelHeader\b/);
    expect(demoSource).toMatch(/<PanelBody\b/);
    expect(demoSource).not.toContain(".panel__title");
    /* PanelBody 继承 text-sm leading-relaxed：1.625；说明 text-xs 是 1.333 */
    expect(demoSource).toMatch(/line-height:\s*1\.625/);
    expect(demoSource).toMatch(/line-height:\s*1\.333/);
    /* 参考 max-w-md = 28rem */
    expect(demoSource).toMatch(/max-width:\s*28rem/);
  });

  it("图标 1em 跟随文字，右侧留 0.2em 并贴基线", () => {
    expect(source).toMatch(/margin-right:\s*0\.2em/);
    expect(source).toMatch(/vertical-align:\s*-0\.125em/);
    expect(source).toMatch(/width:\s*1em/);
    expect(source).toMatch(/height:\s*1em/);
  });
});
