/*
 * ResourceChip 的行为测试：数量、图标底托、读屏说明、尺寸、
 * 文本图标可见性、使用方 class 的级联契约，以及原生入口的晚到插槽。
 */
import { mount } from "@vue/test-utils";
import { compileStyle } from "vue/compiler-sfc";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { defineCustomElement, h, nextTick } from "vue";
import { afterEach, describe, expect, it } from "vitest";
import ResourceChip from "./ResourceChip.vue";
import type { ResourceChipProps } from "./ResourceChip.vue";
/* css: false 时样式不进 DOM，直接锁定 SFC 里的排版声明 */
import source from "./ResourceChip.vue?raw";

const mixinsSource = readFileSync(
  join(process.cwd(), "src/styles/_mixins.scss"),
  "utf8",
);

const style = source.slice(
  source.indexOf("<style"),
  source.lastIndexOf("</style>"),
);

describe("ResourceChip", () => {
  it("运行时真的注册了 label / size", () => {
    /*
     * 回归：defineProps 的泛型一旦 extends 导入类型且接口体另有自有字段，
     * @vue/compiler-sfc 会整段丢掉运行时 props。这里从组件选项锁住。
     */
    const options = ResourceChip as unknown as { props?: Record<string, unknown> };
    expect(options.props).toBeTypeOf("object");
    expect(Object.keys(options.props ?? {})).toEqual(
      expect.arrayContaining(["label", "size"]),
    );
  });

  it("数量用技术字体与等宽数字", () => {
    const wrapper = mount(ResourceChip, {
      slots: { default: () => "1,280" },
    });
    expect(wrapper.get(".ef-resource-chip").text()).toContain("1,280");
    expect(source).toMatch(/font-family:\s*var\(--ef-font-tech\)/);
    /* 等宽数字由 @include tabular 展开（font-variant + tnum 特性），与参考 font-tech 一致 */
    expect(source).toMatch(
      /:where\(\.ef-resource-chip\)\s*\{[^}]*@include tabular/,
    );
    expect(mixinsSource).toMatch(
      /@mixin tabular \{[\s\S]*?font-variant-numeric: tabular-nums;[\s\S]*?font-feature-settings: "tnum" 1;/,
    );
  });

  it("渲染数量，有 label 时数字对读屏隐藏", () => {
    const wrapper = mount(ResourceChip, {
      props: { label: "燃料 1,280" },
      slots: { default: () => "1,280" },
    });
    expect(wrapper.text()).toContain("1,280");
    expect(wrapper.get(".ef-resource-chip__value").attributes("aria-hidden")).toBe("true");
    expect(wrapper.get(".ef-resource-chip__sr").text()).toBe("燃料 1,280");
  });

  it("没有 label 时数字正常读出来", () => {
    const wrapper = mount(ResourceChip, {
      slots: { default: () => "12,480" },
    });
    expect(wrapper.get(".ef-resource-chip__value").attributes("aria-hidden")).toBeUndefined();
    expect(wrapper.find(".ef-resource-chip__sr").exists()).toBe(false);
  });

  it("图标放进左端圆形底托", () => {
    const wrapper = mount(ResourceChip, {
      props: { label: "矿样 64" },
      slots: {
        default: () => "64",
        icon: () => h("svg", { "data-icon": "ore" }),
      },
    });
    const icon = wrapper.get(".ef-resource-chip__icon");
    expect(icon.attributes("aria-hidden")).toBe("true");
    expect(wrapper.find("[data-icon='ore']").exists()).toBe(true);
    expect(wrapper.classes()).toContain("ef-resource-chip--with-icon");
    expect(icon.classes()).not.toContain("is-empty");
  });

  it("没有图标插槽时不输出图标底托", () => {
    const wrapper = mount(ResourceChip, {
      slots: { default: () => "12,480" },
    });
    expect(wrapper.find(".ef-resource-chip__icon").exists()).toBe(false);
    expect(wrapper.classes()).not.toContain("ef-resource-chip--with-icon");
  });

  it("只有空白文本的图标插槽按空槽处理", () => {
    const wrapper = mount(ResourceChip, {
      slots: {
        default: () => "7",
        icon: () => "   ",
      },
    });
    expect(wrapper.find(".ef-resource-chip__icon").exists()).toBe(false);
    expect(wrapper.classes()).not.toContain("ef-resource-chip--with-icon");
  });

  it("纯文本图标可见并撑开底托，不被空槽兜底藏掉", () => {
    const wrapper = mount(ResourceChip, {
      props: { label: "样本 42" },
      slots: {
        default: () => "42",
        icon: () => "◆",
      },
    });
    const icon = wrapper.get(".ef-resource-chip__icon");
    expect(icon.attributes("aria-hidden")).toBe("true");
    expect(icon.text()).toBe("◆");
    expect(icon.classes()).not.toContain("is-empty");
    expect(wrapper.classes()).toContain("ef-resource-chip--with-icon");

    /* 空槽兜底只能认脚本量出来的 is-empty，不能再按“没有元素子节点”藏文本图标 */
    expect(style).toContain(".ef-resource-chip__icon.is-empty");
    expect(style).not.toContain(":not(:has(> *))");
    expect(style).not.toMatch(/\.ef-resource-chip__icon[^{]*:has\(/);
  });

  it("有图标时左内边距收窄，且规则是 0 特异性", () => {
    expect(style).toMatch(
      /:where\(\.ef-resource-chip--sm\.ef-resource-chip--with-icon\)\s*\{[^}]*padding-left:\s*0\.125rem/,
    );
    expect(style).toMatch(
      /:where\(\.ef-resource-chip--md\.ef-resource-chip--with-icon\)\s*\{[^}]*padding-left:\s*0\.25rem/,
    );
  });

  it("两档尺寸写在 class 上，根节点没有参考之外的 data-size", () => {
    const small = mount(ResourceChip, {
      props: { size: "sm" },
      slots: { default: () => "1,280" },
    });
    expect(small.classes()).toContain("ef-resource-chip--sm");
    expect(small.attributes("data-size")).toBeUndefined();

    const medium = mount(ResourceChip, {
      slots: { default: () => "1,280" },
    });
    expect(medium.classes()).toContain("ef-resource-chip--md");
    expect(medium.attributes("data-size")).toBeUndefined();
  });

  it("公开 Props 类型包含原生 span 属性与 data-*", () => {
    // ResourceChipProps / $props 漏掉 title / aria-* / data-* 时，这几句无法通过类型检查。
    const props = {
      label: "燃料 1,280",
      size: "md",
      title: "燃料",
      "aria-label": "燃料 1,280",
      "data-testid": "fuel",
      "data-state": "ok",
    } satisfies ResourceChipProps;
    const instanceProps = {
      label: "燃料 1,280",
      title: "燃料",
      "aria-label": "燃料 1,280",
      "data-testid": "fuel",
    } satisfies InstanceType<typeof ResourceChip>["$props"];
    expect(props.title).toBe(instanceProps.title);
  });

  it("根节点 class 与原生属性照常透传", () => {
    const wrapper = mount(ResourceChip, {
      attrs: {
        class: "h-8 bg-red-500 text-lg",
        title: "燃料",
        "data-testid": "fuel",
      },
      slots: { default: () => "1,280" },
    });
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(["h-8", "bg-red-500", "text-lg"]),
    );
    expect(wrapper.attributes("title")).toBe("燃料");
    expect(wrapper.attributes("data-testid")).toBe("fuel");
  });

  it("默认的尺寸、颜色、字体、内边距都编译成 0 特异性，使用方 class 能覆盖", () => {
    /* 所有内建类规则都必须包在 :where 里，不能留下 0,2,0 的普通类选择器 */
    expect(style).not.toMatch(/(^|\})\s*\.ef-resource-chip(--(sm|md|with-icon))?\s*\{/m);

    for (const selector of [
      ":where(.ef-resource-chip)",
      ":where(.ef-resource-chip--sm)",
      ":where(.ef-resource-chip--md)",
    ]) {
      expect(style).toContain(selector);
    }

    const root = style.match(/:where\(\.ef-resource-chip\)\s*\{[^}]*\}/)?.[0];
    const { code, errors } = compileStyle({
      source: root!,
      filename: "ResourceChip.vue",
      id: "data-v-resource-chip-test",
      scoped: true,
    });
    expect(errors).toEqual([]);
    /* scoped 属性留在 :where 参数里，整条选择器仍是 0 特异性 */
    expect(code).toMatch(
      /:where\(\.ef-resource-chip\[data-v-resource-chip-test\]\)\s*\{/,
    );
  });
});

/* 原生入口：底托是插槽出口，内容挂载后才搬进来 */
const ResourceChipElement = defineCustomElement(ResourceChip, { shadowRoot: false });
if (!customElements.get("ef-resource-chip-test")) {
  customElements.define("ef-resource-chip-test", ResourceChipElement);
}

/** 自定义元素升级和插槽重投是异步的，等几个微任务周期。 */
async function settle() {
  for (let i = 0; i < 8; i++) {
    await nextTick();
    await Promise.resolve();
  }
}

describe("ResourceChip 原生入口", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("晚到的文本图标：底托显示、左内边距收窄", async () => {
    const host = document.createElement("ef-resource-chip-test");
    host.setAttribute("label", "样本 42");
    const icon = document.createElement("span");
    icon.setAttribute("slot", "icon");
    icon.textContent = "◆";
    host.append(icon, "42");
    document.body.append(host);
    await settle();

    const chip = host.querySelector<HTMLElement>(".ef-resource-chip")!;
    expect(chip).not.toBeNull();
    expect(chip.classList).toContain("ef-resource-chip--with-icon");
    expect(chip.querySelector<HTMLElement>(".ef-resource-chip__icon")!.classList)
      .not.toContain("is-empty");
  });

  it("没有图标：底托保留为出口但隐藏，左内边距不缩", async () => {
    const host = document.createElement("ef-resource-chip-test");
    host.textContent = "12,480";
    document.body.append(host);
    await settle();

    const chip = host.querySelector<HTMLElement>(".ef-resource-chip")!;
    expect(chip.classList).not.toContain("ef-resource-chip--with-icon");
    const icon = chip.querySelector<HTMLElement>(".ef-resource-chip__icon")!;
    expect(icon.classList).toContain("is-empty");
    expect((icon.textContent ?? "").trim()).toBe("");
  });
});
