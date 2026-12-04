/*
 * SideRail 的行为测试：导航地标、当前项、收起、分组、二级展开与收起菜单。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, type PropType } from "vue";
import { describe, expect, it, vi } from "vitest";
import SideRail from "./SideRail.vue";
import SideRailGroup from "./SideRailGroup.vue";
import SideRailItem from "./SideRailItem.vue";
import SideRailSub from "./SideRailSub.vue";
import SideRailSubItem from "./SideRailSubItem.vue";

const icon = () => h("svg", { "data-test": "icon" });

const Harness = defineComponent({
  props: {
    collapsed: { type: Boolean, default: false },
    current: {
      type: String as PropType<string | null>,
      default: null,
    },
  },
  setup(props) {
    return () =>
      h(
        SideRail,
        { "aria-label": "主导航", collapsed: props.collapsed },
        {
          brand: () => h("a", { href: "#home" }, "第七勘探队"),
          tools: () => h("button", { type: "button" }, "切换主题"),
          action: () => h("a", { href: "#console" }, "控制台"),
          footer: () => h("span", "v0.1"),
          default: () => [
            h(
              SideRailItem,
              { href: "#overview" },
              { default: () => "总览", icon },
            ),
            h(
              SideRailItem,
              {
                href: "#dispatch",
                current: props.current === "dispatch",
              },
              {
                default: () => "调度",
                icon,
                end: () => h("span", { class: "end-count" }, "12"),
              },
            ),
            h(
              SideRailGroup,
              { label: "作业" },
              {
                default: () => [
                  h(
                    SideRailItem,
                    {
                      href: "#settings",
                      disabled: true,
                    },
                    { default: () => "设置", icon },
                  ),
                  h(
                    SideRailSub,
                    { label: "档案" },
                    {
                      icon,
                      default: () => [
                        h(
                          SideRailSubItem,
                          {
                            href: "#people",
                            current: props.current === "people",
                          },
                          { default: () => "人员" },
                        ),
                        h(
                          SideRailSubItem,
                          {
                            href: "#stations",
                            current: props.current === "stations",
                          },
                          {
                            default: () => "站点",
                            end: () => h("span", { class: "end-count" }, "26"),
                          },
                        ),
                        h(
                          SideRailSubItem,
                          { href: "#routes", disabled: true },
                          { default: () => "线路" },
                        ),
                      ],
                    },
                  ),
                ],
              },
            ),
          ],
        },
      );
  },
});

describe("SideRail", () => {
  it("是一个有名称的导航地标，栏目排成一个列表", () => {
    const wrapper = mount(Harness);
    const nav = wrapper.get("nav");
    expect(nav.attributes("aria-label")).toBe("主导航");
    expect(nav.find("ul").exists()).toBe(true);
    expect(wrapper.findAll(".ef-side-rail-item").length).toBe(3);
  });

  it("自上而下：标志、栏目、工具组、主行动块、次要入口", () => {
    const wrapper = mount(Harness);
    const nav = wrapper.get("nav");
    const order = [
      wrapper.get('a[href="#home"]'),
      wrapper.get('a[href="#overview"]'),
      wrapper.get(".ef-side-rail__tools button"),
      wrapper.get('a[href="#console"]'),
      wrapper.get(".ef-side-rail__footer"),
    ];
    for (const element of order) expect(nav.element.contains(element.element)).toBe(true);
    for (let index = 1; index < order.length; index++) {
      expect(
        order[index - 1]!.element.compareDocumentPosition(order[index]!.element) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });

  it("当前栏目输出 aria-current=page，带当前项的样式；禁用项去掉地址", () => {
    const wrapper = mount(Harness, { props: { current: "dispatch" } });
    const current = wrapper.get('a[href="#dispatch"]');
    expect(current.attributes("aria-current")).toBe("page");
    expect(current.classes()).toContain("ef-rail-item--current");

    const disabled = wrapper.get(".ef-rail-item--disabled");
    expect(disabled.attributes("href")).toBeUndefined();
    expect(disabled.attributes("aria-disabled")).toBe("true");
    expect(disabled.attributes("role")).toBe("link");
  });

  it("默认展开；收起时文字只留给读屏，行尾的补充不显示", () => {
    const expanded = mount(Harness);
    expect(expanded.get("nav").attributes("data-collapsed")).toBeUndefined();
    expect(expanded.get(".ef-side-rail-item__label").classes()).not.toContain(
      "ef-side-rail-item__label--hidden",
    );
    expect(expanded.find(".end-count").exists()).toBe(true);

    const collapsed = mount(Harness, { props: { collapsed: true } });
    expect(collapsed.get("nav").attributes("data-collapsed")).toBe("");
    expect(collapsed.get(".ef-side-rail-item__label").classes()).toContain(
      "ef-side-rail-item__label--hidden",
    );
    expect(collapsed.find(".end-count").exists()).toBe(false);
    expect(collapsed.get('a[href="#overview"]').text()).toBe("总览");
  });

  it("分组：一个有名称的子列表；展开时有一行小标题", async () => {
    const wrapper = mount(Harness, { props: { current: "people" } });
    await nextTick();
    await flushPromises();
    const list = wrapper.get('ul[aria-label="档案"]');
    expect(list.findAll("li").length).toBe(3);
    expect(wrapper.get(".ef-side-rail-group__label").text()).toBe("// 作业");
    expect(wrapper.get(".ef-side-rail-group__label").attributes("aria-hidden")).toBe(
      "true",
    );
  });

  it("二级：当前项在里面时默认展开，点父项收起后父项替它显示当前", async () => {
    const wrapper = mount(Harness, { props: { current: "people" } });
    await nextTick();
    await flushPromises();
    const parent = wrapper.get('button[aria-expanded]');
    expect(parent.attributes("aria-expanded")).toBe("true");
    expect(parent.attributes("aria-current")).toBeUndefined();
    expect(wrapper.get('a[href="#people"]').attributes("aria-current")).toBe(
      "page",
    );

    await parent.trigger("click");
    await nextTick();
    expect(parent.attributes("aria-expanded")).toBe("false");
    expect(parent.classes()).toContain("ef-rail-item--current");
    expect(wrapper.find('a[href="#people"]').exists()).toBe(false);
  });

  it("当前项后来换到了里面：自己展开", async () => {
    const wrapper = mount(Harness, { props: { current: null } });
    const parent = wrapper.get('button[aria-expanded]');
    expect(parent.attributes("aria-expanded")).toBe("false");

    await wrapper.setProps({ current: "stations" });
    await flushPromises();
    await nextTick();
    await flushPromises();
    expect(wrapper.get('button[aria-expanded]').attributes("aria-expanded")).toBe(
      "true",
    );
    expect(wrapper.get('a[href="#stations"]').attributes("aria-current")).toBe(
      "page",
    );
  });

  it("收起时二级变成弹出菜单：当前菜单项带 aria-current", async () => {
    const wrapper = mount(Harness, {
      props: { collapsed: true, current: "people" },
      attachTo: document.body,
    });
    const parent = wrapper.get('button[aria-haspopup="menu"]');
    expect(parent.classes()).toContain("ef-rail-item--current");

    await parent.trigger("click");
    await flushPromises();

    const menu = document.body.querySelector<HTMLElement>('[role="menu"]');
    expect(menu).not.toBeNull();
    const items = [...document.body.querySelectorAll<HTMLElement>('[role="menuitem"]')];
    expect(items.map((item) => item.textContent?.trim())).toEqual([
      "人员",
      "站点26",
      "线路",
    ]);
    expect(items[0]!.getAttribute("aria-current")).toBe("page");
    expect(items[0]!.getAttribute("href")).toBe("#people");
    expect(items[2]!.getAttribute("aria-disabled")).toBe("true");
    expect(items[2]!.getAttribute("href")).toBeNull();

    wrapper.unmount();
  });

  it("没有地址的栏目传 onClick，是按钮", async () => {
    const onClick = vi.fn();
    const wrapper = mount(SideRail, {
      props: { "aria-label": "主导航" },
      slots: {
        default: () =>
          h(
            SideRailItem,
            { onClick },
            { default: () => "打开设置", icon },
          ),
      },
    });
    const button = wrapper.get('button[type="button"]');
    await button.trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
