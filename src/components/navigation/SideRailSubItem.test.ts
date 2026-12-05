/*
 * SideRailSubItem 的回归测试：路由组件的 href/aria-current 不被 undefined 覆盖、
 * 根属性留在 <li>、禁用链接、按钮形态、行尾内容和菜单态的链接。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { describe, expect, it, vi } from "vitest";
import SideRail from "./SideRail.vue";
import SideRailSub from "./SideRailSub.vue";
import SideRailSubItem from "./SideRailSubItem.vue";
import source from "./SideRailSubItem.vue?raw";
import subSource from "./SideRailSub.vue?raw";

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

describe("SideRailSubItem", () => {
  it("as + to：href 由路由组件自己算，列表项不留下 to", () => {
    const wrapper = mount(SideRailSubItem, {
      props: { as: RouterLink },
      attrs: { to: "/logs" },
      slots: { default: "日志" },
    });

    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/app/logs");
    expect(link.classes()).toContain("ef-side-rail-subitem");
    expect(wrapper.get("li").attributes("to")).toBeUndefined();
  });

  it("没有显式值时，不覆盖链接组件自己的 href 和 aria-current / target / rel", () => {
    const wrapper = mount(SideRailSubItem, {
      props: { as: RouterLink },
      attrs: { to: "/logs" },
      slots: { default: "日志" },
    });

    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/app/logs");
    expect(link.attributes("aria-current")).toBe("page");
    expect(link.attributes("target")).toBe("_blank");
    expect(link.attributes("rel")).toBe("prefetch");
  });

  it("as + 显式 href：地址交给链接；target / rel 只传有值的", () => {
    const wrapper = mount(SideRailSubItem, {
      props: { as: RouterLink, href: "/explicit", target: "_self" },
      attrs: { to: "/logs" },
      slots: { default: "日志" },
    });

    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/explicit");
    expect(link.attributes("target")).toBe("_self");
    expect(link.attributes("rel")).toBe("prefetch");
  });

  it("根属性落在列表项上，路由参数落到链接", () => {
    const wrapper = mount(SideRailSubItem, {
      props: { as: RouterLink },
      attrs: {
        to: "/logs",
        id: "nav-logs",
        class: "row-x",
        "data-testid": "logs",
        "aria-describedby": "logs-help",
        title: "日志",
      },
      slots: { default: "日志" },
    });

    const item = wrapper.get("li");
    expect(item.attributes("id")).toBe("nav-logs");
    expect(item.classes()).toContain("row-x");
    expect(item.attributes("data-testid")).toBe("logs");
    expect(item.attributes("aria-describedby")).toBe("logs-help");
    expect(item.attributes("title")).toBe("日志");
    expect(item.attributes("to")).toBeUndefined();

    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/app/logs");
    expect(link.attributes("id")).toBeUndefined();
    expect(link.attributes("data-testid")).toBeUndefined();
    expect(link.attributes("aria-describedby")).toBeUndefined();
    expect(link.classes()).not.toContain("row-x");
  });

  it("禁用的链接去掉地址，保留 link 角色；当前项的粗条不因禁用丢掉", () => {
    const wrapper = mount(SideRailSubItem, {
      props: { href: "#routes", disabled: true, current: true },
      slots: { default: "线路" },
    });

    const link = wrapper.get("a");
    expect(link.attributes("href")).toBeUndefined();
    expect(link.attributes("role")).toBe("link");
    expect(link.attributes("aria-disabled")).toBe("true");
    expect(link.classes()).toContain("ef-side-rail-subitem--current");
    expect(link.classes()).toContain("ef-side-rail-subitem--disabled");
    expect(link.attributes("aria-current")).toBe("page");
  });

  it("没有地址时是按钮：点击回调、禁用后不触发", async () => {
    const onClick = vi.fn();
    const wrapper = mount(SideRailSubItem, {
      props: { onClick },
      slots: { default: "打开设置" },
    });
    const button = wrapper.get("button");
    expect(button.attributes("type")).toBe("button");
    await button.trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);

    const disabled = mount(SideRailSubItem, {
      props: { disabled: true, onClick },
      slots: { default: "打开设置" },
    });
    const disabledButton = disabled.get("button");
    expect(disabledButton.attributes("disabled")).toBeDefined();
    await disabledButton.trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("行尾内容：end prop 与 #end 插槽都渲染", () => {
    const withProp = mount(SideRailSubItem, {
      props: { href: "#stations", end: "26" },
      slots: { default: "站点" },
    });
    expect(withProp.get(".ef-side-rail-subitem__end").text()).toBe("26");
    /* end 是 prop，不该作为无效属性漏到链接上 */
    expect(withProp.get("a").attributes("end")).toBeUndefined();

    const withNode = mount(SideRailSubItem, {
      props: {
        href: "#stations",
        end: h("span", { class: "badge" }, "3"),
      },
      slots: { default: "站点" },
    });
    expect(withNode.get(".ef-side-rail-subitem__end .badge").text()).toBe("3");

    const withSlot = mount(SideRailSubItem, {
      props: { href: "#stations" },
      slots: {
        default: "站点",
        end: () => h("span", { class: "badge" }, "26"),
      },
    });
    expect(withSlot.get(".ef-side-rail-subitem__end .badge").text()).toBe("26");
  });

  it("收起菜单里 as + to 仍然落在菜单项的 href 上", async () => {
    /* to 写在组件参数上，和 SFC 模板里写在组件上等价，会进 $attrs */
    const wrapper = mount(
      {
        render: () =>
          h(
            SideRail,
            { "aria-label": "主导航", collapsed: true },
            {
              default: () =>
                h(
                  SideRailSub,
                  { label: "档案" },
                  {
                    default: () =>
                      h(
                        SideRailSubItem,
                        { as: RouterLink, to: "/logs" } as Record<
                          string,
                          unknown
                        >,
                        { default: () => "日志" },
                      ),
                  },
                ),
            },
          ),
      },
      { attachTo: document.body },
    );

    await wrapper.get('button[aria-haspopup="menu"]').trigger("click");
    await flushPromises();

    const item = document.body.querySelector<HTMLElement>(
      '[role="menuitem"]',
    );
    expect(item).not.toBeNull();
    expect(item!.tagName).toBe("A");
    expect(item!.getAttribute("href")).toBe("/app/logs");

    wrapper.unmount();
  });

  it("菜单项样式撑满面板、文字靠左", () => {
    const start = source.indexOf(".ef-side-rail-subitem--menu {");
    const menuBlock = source.slice(start, source.indexOf("}", start) + 1);
    expect(menuBlock).toContain("width: 100%;");
    expect(menuBlock).toContain("text-align: left;");
  });

  it("子项缩进 = 父项 20px 内边距 + 24px 图标位 + 12px 间隔", () => {
    /* css:false，几何契约直接锁在 SFC 上：父项 1.25rem + 图标 1.5rem + gap 0.75rem = 3.5rem */
    const listStart = source.indexOf(".ef-side-rail-subitem {");
    const listBlock = source.slice(listStart, source.indexOf("}", listStart) + 1);
    expect(listBlock).toContain("padding-left: 3.5rem;");

    expect(subSource).toContain("padding-left: 1.25rem;");
    expect(subSource).toContain("gap: 0.75rem;");
    expect(subSource).toContain("width: 1.5rem;");
  });
});
