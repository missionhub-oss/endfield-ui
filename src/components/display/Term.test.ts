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

  it("色调颜色保持 0,1,0：压过元素规则，调用方单类仍可覆盖", () => {
    const { selector, body } = compiledRule(/:global\(\.ef-term\)\s*\{[^}]*\}/);
    // :global 让规则不带 data-v，编译后正好是参考 text-* 的 0,1,0。
    expect(selector).toBe(".ef-term");
    expect(specificity(selector)).toEqual([0, 1, 0]);
    // 排版/重置里的 strong { color } 是 0,0,1，语义色必须赢。
    expect(compareSpecificity(specificity(selector), [0, 0, 1])).toBeGreaterThan(0);
    // 使用方单个 class 也是 0,1,0，同分后加载即可覆盖。
    expect(compareSpecificity(specificity(selector), [0, 1, 0])).toBe(0);
    // 颜色只读变量，不写死令牌，也不用 !important。
    expect(body.replace(/\s+/g, " ").trim()).toBe("color: var(--ef-term-color);");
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

  it("图标 1em 跟随文字，右侧留 0.2em 并贴基线", () => {
    expect(source).toMatch(/margin-right:\s*0\.2em/);
    expect(source).toMatch(/vertical-align:\s*-0\.125em/);
    expect(source).toMatch(/width:\s*1em/);
    expect(source).toMatch(/height:\s*1em/);
  });
});
