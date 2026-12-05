/*
 * SideRailItem 的回归测试。
 *
 * 覆盖四类问题：
 *   1. 路由：as + to 时 href 与 role / aria-current / target / rel 不被 undefined 覆盖；
 *   2. 根属性：id / data-* / aria-* 留在 <li>，to 等路由参数落到控件；
 *   3. 状态：当前项、禁用、展开态不套浮层钩子；
 *   4. 收起浮层：文本只出现一次、带触发处主题、原生入口也有文字。
 *
 * 收起浮层用 HoverCard 承载：它不追加 reka 的隐藏描述，
 * 浮层里也不再渲染一遍默认插槽，所以 textContent 就是栏目名本身。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { defineCustomElement, defineComponent, h, nextTick } from "vue";
import { describe, expect, it } from "vitest";
import SideRail from "./SideRail.vue";
import SideRailItem from "./SideRailItem.vue";
import source from "./SideRailItem.vue?raw";
import { withHostBridge } from "../../web-host";

const icon = () => h("svg", { "data-test": "icon" });

/* 等浮层挂载、定位与状态落定 */
async function settle(ms = 160) {
  for (let i = 0; i < 12; i++) {
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, ms / 12));
  }
}

function pointerEvent(type: string, pointerType = "mouse") {
  const event = new Event(type, { bubbles: false, cancelable: true });
  Object.defineProperty(event, "pointerType", { value: pointerType });
  return event;
}

/*
 * 模拟 RouterLink：href 和 role / aria-current / target / rel 都由它自己算。
 * attrs 放在最后合并，和 Vue 的 fallthrough 顺序一致：父级传 undefined 会盖掉它们。
 */
const RouterLink = defineComponent({
  props: { to: { type: String, required: true } },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        "a",
        {
          href: `/app${props.to}`,
          target: "_blank",
          rel: "prefetch",
          role: "link",
          "aria-current": "page",
          ...attrs,
        },
        slots.default?.(),
      );
  },
});

function mountCollapsed(itemProps: Record<string, unknown> = {}, theme?: string) {
  const host = document.createElement("div");
  if (theme) host.setAttribute("data-theme", theme);
  document.body.append(host);

  const wrapper = mount(SideRail, {
    props: { "aria-label": "主导航", collapsed: true },
    attachTo: host,
    slots: {
      default: () => [
        h(SideRailItem, itemProps, { default: () => "总览", icon }),
      ],
    },
  });
  return { wrapper, host };
}

describe("SideRailItem", () => {
  it("as + to：href 由路由组件自己算，列表项不留下 to", () => {
    const wrapper = mount(SideRailItem, {
      props: { as: RouterLink },
      attrs: { to: "/archive" },
      slots: { default: "档案", icon },
    });

    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/app/archive");
    expect(link.classes()).toContain("ef-rail-item");
    expect(wrapper.get("li").attributes("to")).toBeUndefined();
  });

  it("没有显式值时，不覆盖链接组件自己的 href 和 role / aria-current / target / rel", () => {
    const wrapper = mount(SideRailItem, {
      props: { as: RouterLink },
      attrs: { to: "/archive" },
      slots: { default: "档案", icon },
    });

    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/app/archive");
    expect(link.attributes("role")).toBe("link");
    expect(link.attributes("aria-current")).toBe("page");
    expect(link.attributes("target")).toBe("_blank");
    expect(link.attributes("rel")).toBe("prefetch");
  });

  it("根属性落在列表项上，路由参数落到链接", () => {
    const wrapper = mount(SideRailItem, {
      props: { as: RouterLink },
      attrs: {
        to: "/archive",
        id: "nav-archive",
        class: "order-first",
        "data-testid": "rail-archive",
        "aria-describedby": "rail-help",
        title: "档案",
      },
      slots: { default: "档案", icon },
    });

    const item = wrapper.get("li");
    expect(item.attributes("id")).toBe("nav-archive");
    expect(item.classes()).toContain("ef-side-rail-item");
    expect(item.classes()).toContain("order-first");
    expect(item.attributes("data-testid")).toBe("rail-archive");
    expect(item.attributes("aria-describedby")).toBe("rail-help");
    expect(item.attributes("title")).toBe("档案");
    expect(item.attributes("to")).toBeUndefined();

    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/app/archive");
    expect(link.attributes("id")).toBeUndefined();
    expect(link.attributes("data-testid")).toBeUndefined();
    expect(link.attributes("aria-describedby")).toBeUndefined();
  });

  it("只有显式传了 target / rel，才把它们交给链接", () => {
    const wrapper = mount(SideRailItem, {
      props: { as: RouterLink, target: "_self", rel: "noopener" },
      attrs: { to: "/archive" },
      slots: { default: "档案", icon },
    });

    const link = wrapper.get("a");
    expect(link.attributes("target")).toBe("_self");
    expect(link.attributes("rel")).toBe("noopener");
  });

  it("当前项输出 aria-current；按钮形态不带链接属性", () => {
    const current = mount(SideRailItem, {
      props: { current: true },
      slots: { default: "总览", icon },
    });
    const button = current.get("button");
    expect(button.attributes("type")).toBe("button");
    expect(button.attributes("aria-current")).toBe("page");
    expect(button.attributes("href")).toBeUndefined();
    expect(button.attributes("role")).toBeUndefined();
  });

  it("当前 + 禁用：短竖条留着标位置，文字退回禁用色、不加粗", () => {
    const wrapper = mount(SideRailItem, {
      props: { current: true, disabled: true },
      slots: { default: "总览", icon },
    });
    const button = wrapper.get("button");
    /* 当前条的规则不挂在 disabled 分支里，位置提示保留 */
    expect(button.classes()).toContain("ef-rail-item--current");
    expect(button.classes()).toContain("ef-rail-item--disabled");
    expect(button.attributes("aria-current")).toBe("page");
    expect(source).toContain(".ef-rail-item--current::before");
    /* 禁用时文字态由 --disabled 压回去：灰字、常规字重 */
    expect(source).toMatch(
      /\.ef-rail-item--current\.ef-rail-item--disabled\s*\{[^}]*color: var\(--ef-ink-disabled\)/,
    );
    expect(source).toMatch(
      /\.ef-rail-item--current\.ef-rail-item--disabled\s*\{[^}]*font-weight: 500/,
    );
  });

  it("展开态不套浮层：控件上没有 data-state、data-grace-area-trigger", () => {
    const wrapper = mount(SideRail, {
      props: { "aria-label": "主导航" },
      slots: {
        default: () => [
          h(SideRailItem, { href: "#overview" }, { default: () => "总览", icon }),
        ],
      },
    });
    const link = wrapper.get("a");
    expect(link.attributes("data-state")).toBeUndefined();
    expect(link.attributes("data-grace-area-trigger")).toBeUndefined();
  });

  it("收起：聚焦后浮出栏目名，文本只出现一次，且不关联 aria-describedby", async () => {
    const { wrapper, host } = mountCollapsed({ href: "#overview" });
    const link = wrapper.get("a");
    (link.element as HTMLElement).focus();
    await settle();

    const tip = document.querySelector<HTMLElement>(".ef-side-rail-item__tip");
    expect(tip).not.toBeNull();
    expect(tip!.textContent?.trim()).toBe("总览");
    /* 参考的浮层只有文字，没有第二份隐藏描述 */
    expect(tip!.querySelector('[role="tooltip"]')).toBeNull();
    expect(link.attributes("aria-describedby")).toBeUndefined();
    /* 浮层挂在 body 下、对读屏隐藏 */
    expect(tip!.getAttribute("aria-hidden")).toBe("true");

    wrapper.unmount();
    host.remove();
    await settle();
  });

  it("收起：浮层带触发处的 data-theme，跟着局部主题走", async () => {
    const { wrapper, host } = mountCollapsed({ href: "#overview" }, "dark");
    const link = wrapper.get("a");
    (link.element as HTMLElement).focus();
    await settle();

    const tip = document.querySelector<HTMLElement>(".ef-side-rail-item__tip");
    expect(tip?.getAttribute("data-theme")).toBe("dark");

    wrapper.unmount();
    host.remove();
    await settle();
  });

  it("收起：悬停打开、移开关闭；触屏不打开", async () => {
    const { wrapper, host } = mountCollapsed({ href: "#overview" });
    const link = wrapper.get("a");

    link.element.dispatchEvent(pointerEvent("pointerenter", "touch"));
    await settle();
    expect(document.querySelector(".ef-side-rail-item__tip")).toBeNull();

    link.element.dispatchEvent(pointerEvent("pointerenter"));
    await settle();
    expect(document.querySelector(".ef-side-rail-item__tip")?.textContent?.trim()).toBe(
      "总览",
    );
    expect(link.attributes("data-popup-open")).toBe("");

    wrapper.unmount();
    host.remove();
    await settle();
  });

  it("收起浮层的样式写在 :global 里：Teleport 后元素没有 scope 标记", () => {
    /*
     * 浮层内容由 reka 渲染并 Teleport 到 body，元素不带本组件的 data-v：
     * 写成普通 scoped 规则时，浏览器里一条都不会命中（高度、底色、裁切全丢）。
     */
    expect(source).toContain(":global(.ef-side-rail-item__tip)");
    expect(source).not.toMatch(/^\s*\.ef-side-rail-item__tip\s*\{/m);
    /* 进场用 transition，退场留一个无视觉的 Presence 动画，可中途折返 */
    expect(source).toContain("@starting-style");
    expect(source).toContain("transition: clip-path");
    expect(source).toContain("ef-rail-tip-presence");
    expect(source).not.toContain("ef-rail-tip-in");
  });

  it("原生 <ef-side-rail-item>：收起浮层有文字，不是空灰条", async () => {
    const railTag = "ef-probe-rail";
    const itemTag = "ef-probe-rail-item";
    if (!customElements.get(railTag)) {
      customElements.define(
        railTag,
        withHostBridge(defineCustomElement(SideRail, { shadowRoot: false })),
      );
    }
    if (!customElements.get(itemTag)) {
      customElements.define(
        itemTag,
        withHostBridge(
          defineCustomElement(SideRailItem, { shadowRoot: false }),
        ),
      );
    }

    const rail = document.createElement(railTag);
    rail.setAttribute("aria-label", "主导航");
    rail.setAttribute("collapsed", "");
    rail.innerHTML = `<${itemTag} href="#overview">总览</${itemTag}>`;
    document.body.append(rail);
    await settle();

    const link = rail.querySelector("a");
    (link as HTMLElement | null)?.focus();
    await settle();

    const tip = document.querySelector<HTMLElement>(".ef-side-rail-item__tip");
    expect(tip?.textContent?.trim()).toBe("总览");

    rail.remove();
    await settle();
  });
});
