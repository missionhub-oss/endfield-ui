/*
 * PageHeaderBack 行为测试：按钮 / 链接 / 禁用 / 路由链接 / 原生入口。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { defineComponent, defineCustomElement, h, nextTick } from "vue";
import PageHeaderBack from "./PageHeaderBack.vue";
/* css: false 时样式不进 DOM，层叠契约直接锁在 SFC 上 */
import source from "./PageHeaderBack.vue?raw";

const RouterLink = defineComponent({
  props: { to: { type: String, required: true } },
  setup(props, { slots }) {
    return () => h("a", { href: props.to }, slots.default?.());
  },
});

describe("PageHeaderBack", () => {
  it("默认是一个名为「返回」的按钮，点了触发点击", async () => {
    const onClick = vi.fn();
    const wrapper = mount(PageHeaderBack, { props: { onClick } });
    const button = wrapper.get("button");
    expect(button.attributes("type")).toBe("button");
    expect(button.attributes("aria-label")).toBe("返回");
    await button.trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("按钮形态固定为 button，传 submit 也不会提交表单", () => {
    const wrapper = mount(PageHeaderBack, {
      props: { type: "submit" },
    });
    const button = wrapper.get("button");
    expect(button.attributes("type")).toBe("button");
  });

  it("attrs 里的 type 也盖不掉锁死的 button", () => {
    /* TSX / 模板里没声明过的 type 落在 $attrs，手动合并时排在组件固定值之后 */
    const wrapper = mount(PageHeaderBack, {
      attrs: { type: "submit" },
    });
    expect(wrapper.get("button").attributes("type")).toBe("button");
  });

  it("aria-label 换名称", () => {
    const wrapper = mount(PageHeaderBack, {
      props: { ariaLabel: "返回档案" },
    });
    expect(wrapper.get("button").attributes("aria-label")).toBe("返回档案");
  });

  it("模板里的 aria-label 写法同样改名，不被默认值盖掉", () => {
    /* Vue 会把 aria-label 归一成已声明的 ariaLabel prop；
       手写 attrs 合并后必须确认默认“返回”不会盖掉调用方的名称 */
    const Host = defineComponent({
      setup: () => () => h(PageHeaderBack, { "aria-label": "返回档案" }),
    });
    const wrapper = mount(Host);
    expect(wrapper.get("button").attributes("aria-label")).toBe("返回档案");
  });

  it("传了 href 就是链接", () => {
    const wrapper = mount(PageHeaderBack, {
      props: { href: "#archive", ariaLabel: "返回档案" },
    });
    expect(wrapper.element.tagName).toBe("A");
    expect(wrapper.attributes("href")).toBe("#archive");
    expect(wrapper.attributes("aria-label")).toBe("返回档案");
  });

  it("as 换成路由库链接，to 透传过去", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(PageHeaderBack, { as: RouterLink, to: "/archive", ariaLabel: "返回档案" }),
    });
    const wrapper = mount(Host);
    expect(wrapper.get("a").attributes("href")).toBe("/archive");
    expect(wrapper.get("a").classes()).toContain("ef-page-header-back");
  });

  it("原生属性 id / form / data-* / aria-* 落到根元素", () => {
    const wrapper = mount(PageHeaderBack, {
      attrs: {
        id: "back",
        form: "archive-form",
        "data-testid": "back",
        "aria-describedby": "hint",
      },
    });
    const button = wrapper.get("button");
    expect(button.attributes("id")).toBe("back");
    expect(button.attributes("form")).toBe("archive-form");
    expect(button.attributes("data-testid")).toBe("back");
    expect(button.attributes("aria-describedby")).toBe("hint");
    expect(button.classes()).toContain("ef-page-header-back");
  });

  it("禁用的按钮点不动", async () => {
    const onClick = vi.fn();
    const wrapper = mount(PageHeaderBack, {
      props: { disabled: true, onClick },
    });
    const button = wrapper.get("button");
    expect(button.attributes("disabled")).toBeDefined();
    await button.trigger("click");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("禁用的链接去掉地址，仍然读得出是一个不可用的链接", async () => {
    const wrapper = mount(PageHeaderBack, {
      props: { href: "#archive", disabled: true },
    });
    const link = wrapper.get("a");
    expect(link.attributes("href")).toBeUndefined();
    expect(link.attributes("role")).toBe("link");
    expect(link.attributes("aria-disabled")).toBe("true");
    await link.trigger("click");
  });

  it("箭头只是画的，对读屏隐藏", () => {
    const wrapper = mount(PageHeaderBack);
    expect(wrapper.find("svg").attributes("aria-hidden")).toBe("true");
  });

  it("公开 Props 类型并入原生 button 属性，不再接受 type", () => {
    /* PageHeaderBackProps 漏掉原生属性时这句无法通过类型检查 */
    const props = {
      href: "#archive",
      disabled: false,
      id: "back",
      form: "archive-form",
      name: "back",
      value: "archive",
      tabindex: 0,
      "data-testid": "back",
      "aria-describedby": "hint",
    } satisfies import("./PageHeaderBack.vue").PageHeaderBackProps;
    expect(props.id).toBe("back");

    /* type 已从公开类型里去掉：参考 Omit 了它，运行时固定 button */
    type Props = import("./PageHeaderBack.vue").PageHeaderBackProps;
    const typeIsGone: "type" extends keyof Props ? false : true = true;
    expect(typeIsGone).toBe(true);
  });

  it("尺寸/圆角放在低权重规则里，class 能覆盖；底色留在未分层", () => {
    /* 参考用 cn() + tailwind-merge：class="size-12 rounded-xl" 会替换默认值。
       本项目不引 tailwind-merge：尺寸进 @layer components 的 :where，
       Tailwind 的 utilities 或普通后加载 class 都能换掉。 */
    expect(source).toMatch(
      /@layer components\s*\{[\s\S]*?:where\(\.ef-page-header-back\)\s*\{[^}]*width:\s*2\.5rem[^}]*height:\s*2\.5rem/,
    );
    expect(source).toMatch(
      /:where\(\.ef-page-header-back\)\s*\{[^}]*border-radius:\s*var\(--ef-radius-sm\)/,
    );
    /* 底色不能进层：reset 的 `button { background: transparent }` 是未分层的，
       进层会被整条压掉，方块变透明 */
    expect(source).toMatch(
      /:global\(\.ef-page-header-back\)\s*\{[^}]*background-color:\s*var\(--ef-page-header-back-bg,\s*var\(--ef-control\)\)/,
    );
    /* 状态仍然是更高权重，不会被普通底色规则误伤 */
    expect(source).toMatch(
      /:global\(\.ef-page-header-back:hover:not\(\.is-disabled\)\)\s*\{[^}]*background-color:\s*var\(--ef-neutral-600\)/,
    );
  });

  describe("原生自定义元素", () => {
    const tag = "ef-page-header-back-r3-probe";

    function defineNative() {
      if (!customElements.get(tag)) {
        customElements.define(
          tag,
          defineCustomElement(PageHeaderBack as never, { shadowRoot: false }),
        );
      }
    }

    async function settle() {
      for (let index = 0; index < 6; index += 1) {
        await nextTick();
        await Promise.resolve();
      }
    }

    it("宿主 click 只收到一次：自定义元素下不再 emit CustomEvent", async () => {
      defineNative();
      const host = document.createElement(tag);
      document.body.append(host);
      await settle();

      const onClick = vi.fn();
      host.addEventListener("click", onClick);
      host.querySelector("button")!.click();
      await settle();

      expect(onClick).toHaveBeenCalledTimes(1);
      host.remove();
    });

    it("禁用链接时宿主 click 仍会冒泡，但默认行为已被拦下", async () => {
      defineNative();
      const host = document.createElement(tag);
      host.setAttribute("href", "#archive");
      host.setAttribute("disabled", "");
      document.body.append(host);
      await settle();

      const onClick = vi.fn((event: Event) => event.defaultPrevented);
      host.addEventListener("click", onClick);
      const link = host.querySelector("a")!;
      expect(link.hasAttribute("href")).toBe(false);
      link.click();
      await settle();

      expect(onClick).toHaveBeenCalledTimes(1);
      expect(onClick.mock.results[0]!.value).toBe(true);
      host.remove();
    });
  });
});
