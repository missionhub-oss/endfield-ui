/*
 * TocItem 的行为测试：脱离 Toc 的降级、点击拦截、as 链接组件的地址与小节、
 * 根属性落点、RouterLink 的点击顺序、粗条只认 is-current，以及样式回归。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, ref } from "vue";
import { describe, expect, it, vi } from "vitest";
import type { TocItemProps } from "./TocItem.vue";
import Toc from "./Toc.vue";
import TocItem from "./TocItem.vue";
import itemSource from "./TocItem.vue?raw";

const mixinsSource = readFileSync(
  resolve(process.cwd(), "src/styles/_mixins.scss"),
  "utf8",
);

/*
 * 假 RouterLink：和真的 vue-router 一样，在根 <a> 上用冒泡阶段的 onClick 导航，
 * 并在路由精确匹配时写 aria-current="page"。attrs 走 Vue 的 fallthrough 合并，
 * 所以 TocItem 的 onClickCapture 会先于导航处理器运行。
 */
function makeRouterLink(options: { push?: (to: string) => void; page?: boolean } = {}) {
  const push = options.push ?? vi.fn();
  return defineComponent({
    name: "FakeRouterLink",
    props: { to: { type: String, required: true } },
    setup(props, { slots }) {
      return () =>
        h(
          "a",
          {
            href: props.to,
            "aria-current": options.page ? "page" : undefined,
            onClick: (event: MouseEvent) => {
              // vue-router 的 guardEvent：已经拦掉、或不是普通左键就不导航
              if (event.defaultPrevented || event.button !== 0) return;
              event.preventDefault();
              push(props.to);
            },
          },
          slots.default?.(),
        );
    },
  });
}

/* 自己写死了地址的链接元素（参考里 render={<a href="/routed" />} 的用法） */
const OwnHrefLink = defineComponent({
  inheritAttrs: false,
  setup(_props, { slots, attrs }) {
    return () => h("a", { href: "/own", ...attrs }, slots.default?.());
  },
});

const rect = (top: number, height = 20) =>
  ({
    top,
    bottom: top + height,
    height,
    left: 0,
    right: 100,
    width: 100,
    x: 0,
    y: top,
    toJSON: () => ({}),
  }) as DOMRect;

describe("TocItem", () => {
  it("没有 Toc 时照常画成链接，只是不会亮", () => {
    const wrapper = mount(TocItem, {
      props: { href: "#bulletin", level: 2 },
      attrs: { class: "custom", "data-test": "item" },
      slots: { default: () => "最新情报" },
    });

    const root = wrapper.get("li");
    const link = wrapper.get("a");
    expect(root.classes()).toContain("custom");
    expect(root.attributes("data-test")).toBe("item");
    expect(link.attributes("data-test")).toBeUndefined();
    expect(link.attributes("href")).toBe("#bulletin");
    expect(link.attributes("data-toc-section")).toBe("bulletin");
    expect(link.attributes("data-level")).toBe("2");
    expect(link.classes()).toContain("ef-toc__link--level-2");
    expect(link.classes()).not.toContain("is-current");
    expect(link.attributes("aria-current")).toBeUndefined();
    expect(link.text()).toBe("最新情报");

    wrapper.unmount();
  });

  it("li 的原生属性留在根节点，链接参数才交给 as 组件", () => {
    const wrapper = mount(TocItem, {
      props: { as: makeRouterLink(), to: "/archive", section: "archive" },
      attrs: {
        id: "toc-archive",
        role: "listitem",
        title: "档案",
        "data-test": "item",
        "aria-label": "档案",
        target: "_blank",
        rel: "noopener",
      },
      slots: { default: () => "档案" },
    });

    const root = wrapper.get("li");
    expect(root.attributes("id")).toBe("toc-archive");
    expect(root.attributes("role")).toBe("listitem");
    expect(root.attributes("title")).toBe("档案");
    expect(root.attributes("data-test")).toBe("item");
    expect(root.attributes("aria-label")).toBe("档案");
    expect(root.attributes("to")).toBeUndefined();

    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/archive");
    expect(link.attributes("id")).toBeUndefined();
    expect(link.attributes("role")).toBeUndefined();
    expect(link.attributes("title")).toBeUndefined();
    expect(link.attributes("data-test")).toBeUndefined();
    expect(link.attributes("aria-label")).toBeUndefined();
    expect(link.attributes("target")).toBe("_blank");
    expect(link.attributes("rel")).toBe("noopener");

    wrapper.unmount();
  });

  it("onClick 拦下之后不算点了这一项", async () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    const wrapper = mount(Toc, {
      slots: {
        default: () =>
          h(
            TocItem,
            { href: "#bulletin", onClick },
            () => "最新情报",
          ),
      },
    });

    await wrapper.get("a").trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(wrapper.get("a").classes()).not.toContain("is-current");
    expect(wrapper.get("a").attributes("aria-current")).toBeUndefined();

    wrapper.unmount();
  });

  it("as 的链接组件拿到自己的 to，section 照旧点亮", async () => {
    const push = vi.fn();
    const RouterLink = makeRouterLink({ push });
    const wrapper = mount(Toc, {
      slots: {
        default: () =>
          h(
            TocItem,
            { as: RouterLink, to: "/routed", section: "fieldwork" },
            () => "路由的",
          ),
      },
    });

    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/routed");
    expect(link.attributes("data-toc-section")).toBe("fieldwork");

    await link.trigger("click");
    // RouterLink 自己的处理器会 preventDefault，但不该挡住这次钉住
    expect(push).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith("/routed");
    expect(link.classes()).toContain("is-current");
    expect(link.attributes("aria-current")).toBe("location");

    wrapper.unmount();
  });

  it("to 变化后链接立刻更新，不缓存旧的 attrs", async () => {
    const RouterLink = makeRouterLink();
    const to = ref("/one");
    const Host = defineComponent({
      setup: () => () =>
        h(
          TocItem,
          { as: RouterLink, section: "archive", to: to.value },
          () => "档案",
        ),
    });
    const wrapper = mount(Host);

    expect(wrapper.get("a").attributes("href")).toBe("/one");
    to.value = "/two";
    await nextTick();
    expect(wrapper.get("a").attributes("href")).toBe("/two");

    wrapper.unmount();
  });

  it("使用方 preventDefault 能拦住路由链接的导航和钉住", async () => {
    const push = vi.fn();
    const RouterLink = makeRouterLink({ push, page: true });
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    const wrapper = mount(Toc, {
      slots: {
        default: () =>
          h(
            TocItem,
            { as: RouterLink, to: "/guarded", section: "guarded", onClick },
            () => "需要确认",
          ),
      },
    });

    await wrapper.get("a").trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(push).not.toHaveBeenCalled();
    const link = wrapper.get("a");
    expect(link.classes()).not.toContain("is-current");
    // RouterLink 自己的 page 还在，但不是 Toc 的 location
    expect(link.attributes("aria-current")).toBe("page");

    wrapper.unmount();
  });

  it("RouterLink 自带的 aria-current=page 不会亮成当前项", async () => {
    const RouterLink = makeRouterLink({ page: true });
    const wrapper = mount(Toc, {
      slots: {
        default: () =>
          h(
            TocItem,
            { as: RouterLink, to: "/archive", section: "archive" },
            () => "档案",
          ),
      },
    });
    await nextTick();

    const link = wrapper.get("a");
    expect(link.attributes("aria-current")).toBe("page");
    expect(link.classes()).not.toContain("is-current");
    expect(wrapper.get(".ef-toc__list").attributes("data-indicator")).toBe("off");

    wrapper.unmount();
  });

  it("没有 href 时不覆盖链接元素自己的地址", () => {
    const wrapper = mount(Toc, {
      slots: {
        default: () =>
          h(
            TocItem,
            { as: OwnHrefLink, section: "crew" },
            () => "队员",
          ),
      },
    });

    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/own");
    expect(link.attributes("data-toc-section")).toBe("crew");

    wrapper.unmount();
  });

  it("Toc 的滑动粗条只认 is-current，不认路由组件自己的 aria-current", async () => {
    const RouterLink = makeRouterLink({ page: true });
    const wrapper = mount(Toc, {
      slots: {
        default: () => [
          h(
            TocItem,
            { as: RouterLink, to: "/archive", section: "archive" },
            () => "档案",
          ),
          h(TocItem, { href: "#fieldwork" }, () => "日常作业"),
        ],
      },
    });
    await nextTick();

    const list = wrapper.get(".ef-toc__list").element as HTMLElement;
    const [routerLink, active] = wrapper
      .findAll("a")
      .map((item) => item.element as HTMLElement);
    vi.spyOn(list, "getBoundingClientRect").mockReturnValue(rect(0));
    // 路由链接排在前、又自带 aria-current，旧选择器会先抓到它
    vi.spyOn(routerLink!, "getBoundingClientRect").mockReturnValue(rect(100));
    vi.spyOn(active!, "getBoundingClientRect").mockReturnValue(rect(40));

    await wrapper.findAll("a")[1]!.trigger("click");
    await nextTick();
    await nextTick();

    expect(active!.classList.contains("is-current")).toBe(true);
    expect(routerLink!.classList.contains("is-current")).toBe(false);
    expect(list.style.getPropertyValue("--ef-toc-indicator-y")).toBe("40px");
    expect(list.dataset.indicator).toBe("on");

    wrapper.unmount();
  });

  it("公开 Props 类型包含 li 原生属性", () => {
    // 漏掉 LiHTMLAttributes 时，这一段无法通过类型检查
    const props = {
      href: "#toc-x",
      id: "toc-x",
      role: "listitem",
      tabindex: -1,
      title: "一节",
      "aria-label": "一节",
    } satisfies TocItemProps;
    expect(props.id).toBe("toc-x");
  });

  it("焦点环画在内侧，强制色用 Highlight，长标题正常折行", () => {
    // scoped 样式在 jsdom 里不注入，直接检查源文件里的规则
    const css = itemSource.slice(itemSource.indexOf("<style"));
    const inset = mixinsSource.slice(
      mixinsSource.indexOf("@mixin focus-ring-inset"),
      mixinsSource.indexOf("@mixin focus-ring-within"),
    );

    expect(css).toContain("@include focus-ring-inset;");
    expect(inset).toContain("outline: 2px solid var(--ef-focus)");
    expect(inset).toContain("outline-offset: -2px");

    expect(css).toContain("@media (forced-colors: active)");
    const forced = css.slice(css.indexOf("@media (forced-colors: active)"));
    expect(forced).toContain(".ef-toc__link.is-current::before");
    expect(forced).toContain("background: Highlight");

    expect(css).toContain("white-space: normal");
    expect(css).toContain("text-overflow: clip");
    expect(css).toContain("overflow-wrap: anywhere");
    expect(css).not.toContain("text-overflow: ellipsis");
    expect(css).not.toContain("white-space: nowrap");

    // 当前项样式只认 is-current，不能再被 RouterLink 的 aria-current 带走
    expect(css).toContain("&.is-current");
    expect(css).toContain(".ef-toc__link.is-current::before");
    expect(css).not.toContain("[aria-current]");
  });

  it("缩进和左右留白用物理方向，RTL 下仍贴着左侧引线", () => {
    const css = itemSource.slice(itemSource.indexOf("<style"));

    // 参考是 pl-4/7/10、pr-2：逻辑属性会在 RTL 下翻边，和左侧引线脱开
    expect(css).toContain("padding-left: 1rem;");
    expect(css).toContain("padding-left: 1.75rem;");
    expect(css).toContain("padding-left: 2.5rem;");
    expect(css).toContain("padding-right: 0.5rem;");
    expect(css).not.toContain("padding-inline-start");
    expect(css).not.toContain("padding-inline-end");

    // 兜底粗条和列表引线都钉在左边，缩进也按左边算，两者始终同一条竖线
    const before = css.slice(
      css.indexOf(".ef-toc__link.is-current::before"),
      css.indexOf(".ef-toc__list[data-indicator]"),
    );
    expect(before).toContain("left: 0;");
    expect(before).not.toContain("inset-inline-start");
  });

  it("颜色过渡覆盖 outline-color 和渐变变量", () => {
    const css = itemSource.slice(itemSource.indexOf("<style"));
    const transition = css.slice(
      css.indexOf("transition-property:"),
      css.indexOf("@include focus-ring-inset;"),
    );

    // 参考的 transition-colors 是这一整组：少了 outline-color 焦点环会瞬间变色
    for (const property of [
      "color",
      "background-color",
      "border-color",
      "outline-color",
      "text-decoration-color",
      "fill",
      "stroke",
      "--tw-gradient-from",
      "--tw-gradient-via",
      "--tw-gradient-to",
    ]) {
      expect(transition).toContain(property);
    }
    expect(css).toContain("transition-duration: var(--ef-duration-fast);");
    expect(css).toContain("transition-timing-function: var(--ef-ease-standard);");
  });
});
