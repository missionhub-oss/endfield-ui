/*
 * PageHeader 行为测试：标题层级、槽位顺序、分隔与吸顶、入场、布尔属性、类型面。
 * 视觉由演示页与像素审查负责；这里只保证结构、状态和会受构建顺序影响的样式声明不退化。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { defineCustomElement, h, nextTick } from "vue";
import PageHeader from "./PageHeader.vue";
import PageHeaderBack from "./PageHeaderBack.vue";
/* css: false 时样式不进 DOM，层叠契约直接锁在 SFC 上 */
import source from "./PageHeader.vue?raw";

function createHeader(props: Record<string, unknown> = {}, extraSlots = {}) {
  return mount(PageHeader, {
    props: { title: "档案", ...props },
    slots: {
      actions: () => h("button", { type: "button" }, "新建记录"),
      ...extraSlots,
    },
  });
}

describe("PageHeader", () => {
  it("是一个 header，标题默认是一级标题", () => {
    const wrapper = createHeader();
    expect(wrapper.element.tagName).toBe("HEADER");
    expect(wrapper.get("h1").text()).toBe("档案");
  });

  it("level 换标题的层级", () => {
    const wrapper = createHeader({ level: 2 });
    expect(wrapper.find("h1").exists()).toBe(false);
    expect(wrapper.get("h2").text()).toBe("档案");
  });

  it("各格按顺序排：面包屑、微文字行、返回、标题、说明、行动、下面的一行", () => {
    const wrapper = createHeader(
      {
        meta: "// ARCHIVE",
        description: "按站点和月份归档。",
      },
      {
        breadcrumb: () =>
          h("nav", { "aria-label": "面包屑" }, "站点 / 档案"),
        back: () => h(PageHeaderBack, { ariaLabel: "返回档案" }),
        default: () => h("p", "下面的一行"),
      },
    );

    const order = [
      wrapper.get('nav[aria-label="面包屑"]').element,
      wrapper.get(".ef-page-header__meta").element,
      wrapper.get("button[aria-label='返回档案']").element,
      wrapper.get("h1").element,
      wrapper.get(".ef-page-header__description").element,
      wrapper.get("[data-actions]").element,
      wrapper.findAll("p").at(-1)!.element,
    ];

    for (let index = 1; index < order.length; index += 1) {
      expect(
        order[index - 1]!.compareDocumentPosition(order[index]!) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });

  it("没给的格子为空：容器还在，但不放内容", () => {
    const wrapper = mount(PageHeader, { props: { title: "档案" } });
    expect(wrapper.get("[data-actions]").text()).toBe("");
    expect(wrapper.get(".ef-page-header__meta").text()).toBe("");
    expect(wrapper.get(".ef-page-header__description").text()).toBe("");
    expect(wrapper.get(".ef-page-header__back").text()).toBe("");
  });

  it("breadcrumb 属性在没有插槽时直接显示", () => {
    const wrapper = createHeader({ breadcrumb: "站点 / 档案" });
    expect(wrapper.text()).toContain("站点 / 档案");
  });

  it("标题三行接受节点，不变成 [object Object]", () => {
    const wrapper = createHeader({
      title: h("span", { class: "title-node" }, "档案"),
      meta: h("span", { class: "meta-node" }, "// ARCHIVE"),
      description: h("span", { class: "description-node" }, "按站点归档。"),
    });
    expect(wrapper.get("h1 .title-node").text()).toBe("档案");
    expect(wrapper.get(".ef-page-header__meta .meta-node").text()).toBe(
      "// ARCHIVE",
    );
    expect(
      wrapper.get(".ef-page-header__description .description-node").text(),
    ).toBe("按站点归档。");
    expect(wrapper.text()).not.toContain("[object Object]");
  });

  it("原生属性照常落到 header 上", () => {
    const wrapper = mount(PageHeader, {
      props: { title: "档案" },
      attrs: { id: "page", "aria-label": "档案页" },
    });
    expect(wrapper.attributes("id")).toBe("page");
    expect(wrapper.attributes("aria-label")).toBe("档案页");
  });

  it("调用方传 data-sticky 也盖不掉组件自己的固定值", async () => {
    const wrapper = mount(PageHeader, {
      props: { title: "档案", sticky: true },
      attrs: { "data-sticky": "custom" },
    });
    expect(wrapper.attributes("data-sticky")).toBe("");

    await wrapper.setProps({ sticky: false });
    expect(wrapper.attributes("data-sticky")).toBeUndefined();
  });

  it("divider 加一条底线；sticky 吸顶并自带实底和底线", async () => {
    const wrapper = createHeader({ divider: true });
    expect(wrapper.classes()).toContain("ef-page-header--divider");
    expect(wrapper.classes()).not.toContain("ef-page-header--sticky");

    await wrapper.setProps({ divider: false, sticky: true });
    expect(wrapper.classes()).toContain("ef-page-header--sticky");
    expect(wrapper.attributes("data-sticky")).toBe("");
  });

  it('原生 attribute 形态 divider="false" / sticky="false" 视为关闭', async () => {
    const wrapper = createHeader({ divider: "false", sticky: "false" });
    expect(wrapper.classes()).not.toContain("ef-page-header--divider");
    expect(wrapper.classes()).not.toContain("ef-page-header--sticky");
    expect(wrapper.attributes("data-sticky")).toBeUndefined();

    /* 裸 attribute（空字符串）按 HTML 语义是开启；divider 在 sticky 时本来就不生效 */
    await wrapper.setProps({ divider: "", sticky: "false" });
    expect(wrapper.classes()).toContain("ef-page-header--divider");

    await wrapper.setProps({ divider: "false", sticky: "" });
    expect(wrapper.classes()).toContain("ef-page-header--sticky");
    expect(wrapper.classes()).not.toContain("ef-page-header--divider");
  });

  it("入场：三行字都挂动画，能点的不参加", () => {
    const wrapper = createHeader(
      { meta: "// ARCHIVE", description: "按站点和月份归档。" },
      { back: () => h(PageHeaderBack) },
    );
    expect(wrapper.get(".ef-page-header__meta").classes()).toContain(
      "ef-page-header__enter",
    );
    expect(wrapper.get("h1").classes()).toContain("ef-page-header__enter");
    expect(
      wrapper.get(".ef-page-header__description").classes(),
    ).toContain("ef-page-header__enter");

    expect(wrapper.get("[data-actions]").classes()).not.toContain(
      "ef-page-header__enter",
    );
    expect(wrapper.get(".ef-page-header__back").classes()).not.toContain(
      "ef-page-header__enter",
    );
  });

  it("三拍延迟按微文字行的实际内容算，空槽位/空字符串都不推后", () => {
    /* 延迟写在样式里，用 :has(.ef-page-header__meta:not(:empty)) 判断：
       本文件 css:false，样式不进 DOM，所以锁 SFC 里的规则 */
    expect(source).toMatch(
      /\.ef-page-header:has\(\.ef-page-header__meta:not\(:empty\)\) \.ef-page-header__title\s*\{[^}]*animation-delay:\s*100ms/,
    );
    expect(source).toMatch(
      /\.ef-page-header:has\(\.ef-page-header__meta:not\(:empty\)\)\s*\.ef-page-header__description\s*\{[^}]*animation-delay:\s*200ms/,
    );
    expect(source).toMatch(
      /\.ef-page-header:not\(:has\(\.ef-page-header__meta:not\(:empty\)\)\)\s*\.ef-page-header__description\s*\{[^}]*animation-delay:\s*100ms/,
    );

    /* 空 meta 插槽渲染成注释节点，容器 :empty，不参与推后 */
    const emptySlot = mount(PageHeader, {
      props: { title: "档案", description: "说明" },
      slots: { meta: () => [] },
    });
    expect(emptySlot.get(".ef-page-header__meta").text()).toBe("");

    /* meta="" 与没给 meta 都是空壳 */
    const emptyProp = createHeader({ meta: "", description: "说明" });
    expect(emptyProp.get(".ef-page-header__meta").text()).toBe("");
  });

  it("吸顶的页头、animate=false 的页头不播", async () => {
    const wrapper = createHeader({
      meta: "// ARCHIVE",
      description: "说明",
      sticky: true,
    });
    expect(wrapper.html()).not.toContain("ef-page-header__enter");

    await wrapper.setProps({ sticky: false, animate: false });
    expect(wrapper.html()).not.toContain("ef-page-header__enter");
    expect(wrapper.attributes("animate")).toBeUndefined();
  });

  it('原生 attribute 形态 animate="false" 关得掉入场', async () => {
    const wrapper = createHeader({ animate: "false" });
    expect(wrapper.html()).not.toContain("ef-page-header__enter");

    await wrapper.setProps({ animate: "" });
    expect(wrapper.html()).toContain("ef-page-header__enter");
  });

  it("title 插槽优先于 title 属性", () => {
    const wrapper = mount(PageHeader, {
      props: { title: "属性标题" },
      slots: { title: () => h("span", "插槽标题") },
    });
    expect(wrapper.get("h1").text()).toBe("插槽标题");
  });

  it("默认布局、吸顶 top 与线色放在低权重规则里，class 能覆盖", () => {
    /* Tailwind 的 utilities 在更靠后的 @layer；组件默认值放进 @layer components
       的 :where，使用方一个普通 class 就能改 gap / display / top / 底色 */
    expect(source).toMatch(
      /@layer components\s*\{[\s\S]*?:where\(\.ef-page-header\)/,
    );
    expect(source).toMatch(
      /:where\(\.ef-page-header--sticky\)\s*\{[^}]*top:\s*var\(--ef-page-header-top,\s*0\)/,
    );
    expect(source).toMatch(
      /:where\(\.ef-page-header--sticky\)\s*\{[^}]*background:\s*var\(--ef-surface\)/,
    );
    expect(source).not.toMatch(
      /\.ef-page-header--sticky\s*\{[^}]*position:\s*sticky/,
    );

    /* 线色留在未分层、0,1,0：压得过 reset 的 `* { border: 0 solid }`；
       变量给 Tailwind utilities（在层里压不过未分层规则）留覆盖入口 */
    expect(source).toMatch(
      /:global\(\.ef-page-header--divider\),\s*:global\(\.ef-page-header--sticky\)\s*\{[^}]*border-bottom:\s*var\(--ef-page-header-border,\s*1px solid var\(--ef-line\)\)/,
    );
  });

  it("原生宿主 display:contents，吸顶不被块化宿主挡住", () => {
    expect(source).toMatch(
      /:global\(:where\(ef-page-header\)\)\s*\{[^}]*display:\s*contents/,
    );
  });

  it("公开 Props 类型并入原生 header 属性", () => {
    /* PageHeaderProps 漏掉原生属性时这几句无法通过类型检查 */
    const props = {
      title: "档案",
      level: 2 as const,
      divider: "false" as const,
      id: "page",
      "aria-label": "档案页",
      "data-testid": "page-header",
    } satisfies import("./PageHeader.vue").PageHeaderProps;
    expect(props.id).toBe("page");
  });

  it("原生 <ef-page-header> 的初始命名插槽能归位", async () => {
    const tag = "ef-page-header-r3-probe";
    if (!customElements.get(tag)) {
      customElements.define(
        tag,
        defineCustomElement(PageHeader as never, { shadowRoot: false }),
      );
    }
    const host = document.createElement(tag);
    host.innerHTML = `
      <span slot="meta">// ARCHIVE</span>
      <span slot="title">档案</span>
      <span slot="description">按站点归档。</span>
      <button slot="actions" type="button">新建记录</button>
    `;
    document.body.append(host);
    for (let index = 0; index < 6; index += 1) {
      await nextTick();
      await Promise.resolve();
    }

    expect(host.querySelector(".ef-page-header__meta")?.textContent).toBe(
      "// ARCHIVE",
    );
    expect(host.querySelector("h1")?.textContent).toBe("档案");
    expect(
      host.querySelector("[data-actions] button")?.textContent,
    ).toBe("新建记录");

    host.remove();
  });
});
