/*
 * SideRail 的行为测试：导航地标、当前项、收起、分组、二级展开与收起菜单。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, type PropType } from "vue";
import { describe, expect, it, vi } from "vitest";
import NavAction from "./NavAction.vue";
import SideRail from "./SideRail.vue";
import SideRailGroup from "./SideRailGroup.vue";
import SideRailItem from "./SideRailItem.vue";
import SideRailSub from "./SideRailSub.vue";
import SideRailSubItem from "./SideRailSubItem.vue";
import sideRailSubSource from "./SideRailSub.vue?raw";

const icon = () => h("svg", { "data-test": "icon" });

/* 合成 pointer 事件：jsdom 的 PointerEvent 不能直接写 pointerType */
function pointerEvent(type: string, pointerType: string) {
  const event = new Event(type, { bubbles: false, cancelable: true });
  Object.defineProperty(event, "pointerType", { value: pointerType });
  return event;
}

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

  it("行动块听侧轨的：展开时通栏，收起时竖排", async () => {
    const wrapper = mount(SideRail, {
      props: { "aria-label": "主导航" },
      slots: {
        action: () => h(NavAction, { href: "#console" }, () => "前往控制台"),
      },
    });
    expect(wrapper.get("[data-layout]").attributes("data-layout")).toBe("block");

    await wrapper.setProps({ collapsed: true });
    expect(wrapper.get("[data-layout]").attributes("data-layout")).toBe(
      "stacked",
    );
  });

  it("分组：一个有名称的子列表；展开时有一行小标题，收起时标题消失", async () => {
    const wrapper = mount(Harness, { props: { current: "people" } });
    await nextTick();
    await flushPromises();
    const group = wrapper.get('ul[aria-label="作业"]');
    /* 禁用项按约定去掉 href，仍是可读到的链接；这里只验证分组里还是这条栏目 */
    expect(group.get(".ef-rail-item--disabled").text()).toBe("设置");
    const list = wrapper.get('ul[aria-label="档案"]');
    expect(list.findAll("li").length).toBe(3);
    expect(wrapper.get(".ef-side-rail-group__label").text()).toBe("// 作业");
    expect(wrapper.get(".ef-side-rail-group__label").attributes("aria-hidden")).toBe(
      "true",
    );

    const collapsed = mount(Harness, { props: { collapsed: true } });
    expect(collapsed.find(".ef-side-rail-group__label").exists()).toBe(false);
    expect(collapsed.find(".ef-side-rail-group__rule").exists()).toBe(true);
    expect(collapsed.find('ul[aria-label="作业"]').exists()).toBe(true);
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

  it("展开态的父项不进入打开态着色；只有收起菜单的触发项带 data-popup-open", async () => {
    /* 当前项在二级里：父项首帧即展开，reka 会给它 data-state="open" */
    const expanded = mount(Harness, { props: { current: "people" } });
    const parent = expanded.get('button[aria-expanded="true"]');
    expect(parent.attributes("data-state")).toBe("open");
    expect(parent.attributes("data-popup-open")).toBeUndefined();

    const collapsed = mount(Harness, {
      props: { collapsed: true },
      attachTo: document.body,
    });
    const trigger = collapsed.get('button[aria-haspopup="menu"]');
    expect(trigger.attributes("data-popup-open")).toBeUndefined();

    await trigger.trigger("click");
    await flushPromises();
    expect(trigger.attributes("data-popup-open")).toBe("");

    collapsed.unmount();
  });

  it("打开态底色的选择器只认 data-popup-open，不认 data-state", () => {
    expect(sideRailSubSource).toContain(".ef-rail-item[data-popup-open]");
    expect(sideRailSubSource).not.toContain('.ef-rail-item[data-state="open"]');
  });

  it("展开面板静止时高度是 auto，不会被 reka 的高度变量裁成 0", () => {
    const baseRule =
      sideRailSubSource.match(/\.ef-side-rail-sub__panel \{([\s\S]*?)\}/)?.[1] ??
      "";
    expect(baseRule).not.toContain("height:");
    expect(sideRailSubSource).toContain("ef-side-rail-sub-panel-open");
    expect(sideRailSubSource).toContain("ef-side-rail-sub-panel-close");
    expect(sideRailSubSource).toContain(
      "var(--reka-collapsible-content-height)",
    );
  });

  it("收起菜单用可中断的 transition 进场，退场另留一个 Presence 探针动画", () => {
    expect(sideRailSubSource).toContain("@starting-style");
    expect(sideRailSubSource).toContain("ef-side-rail-sub-menu-presence");
    expect(sideRailSubSource).not.toContain("ef-side-rail-sub-menu-fade-in");
  });

  it("初始展开在渲染期扫描插槽，不在 setup 里调用默认插槽", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      mount(Harness, { props: { current: "people" } });
      const messages = warn.mock.calls.map((call) => String(call[0]));
      expect(
        messages.some((message) =>
          message.includes('Slot "default" invoked outside of the render function'),
        ),
      ).toBe(false);
    } finally {
      warn.mockRestore();
    }
  });

  it("触摸点按能打开收起菜单：pointerenter 不会先打开再被点击关掉", async () => {
    const wrapper = mount(Harness, {
      props: { collapsed: true },
      attachTo: document.body,
    });
    const trigger = wrapper.get('button[aria-haspopup="menu"]');

    trigger.element.dispatchEvent(pointerEvent("pointerenter", "touch"));
    await nextTick();
    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(document.body.querySelector('[role="menu"]')).toBeNull();

    await trigger.trigger("click");
    await flushPromises();
    expect(trigger.attributes("aria-expanded")).toBe("true");
    expect(document.body.querySelector('[role="menu"]')).not.toBeNull();

    wrapper.unmount();
  });

  it("悬停打开菜单后的 500ms 内点击不会立刻关掉", async () => {
    const wrapper = mount(Harness, {
      props: { collapsed: true },
      attachTo: document.body,
    });
    const trigger = wrapper.get('button[aria-haspopup="menu"]');

    trigger.element.dispatchEvent(pointerEvent("pointerenter", "mouse"));
    await flushPromises();
    expect(trigger.attributes("aria-expanded")).toBe("true");

    await trigger.trigger("click");
    await flushPromises();
    expect(trigger.attributes("aria-expanded")).toBe("true");
    expect(document.body.querySelector('[role="menu"]')).not.toBeNull();

    wrapper.unmount();
  });

  it("键盘：Enter 打开收起菜单并把焦点放到第一项，Esc 关闭后回到父项", async () => {
    const wrapper = mount(Harness, {
      props: { collapsed: true },
      attachTo: document.body,
    });
    const trigger = wrapper.get('button[aria-haspopup="menu"]');
    (trigger.element as HTMLElement).focus();

    await trigger.trigger("keydown", { key: "Enter" });
    await flushPromises();
    const items = [
      ...document.body.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    ];
    expect(items.length).toBe(3);
    expect(document.activeElement).toBe(items[0]);

    items[0]!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(document.body.querySelector('[role="menu"]')).toBeNull();
    expect(document.activeElement).toBe(trigger.element);

    wrapper.unmount();
  });

  it("收起菜单跟随触发处的 data-theme", async () => {
    const host = document.createElement("div");
    host.setAttribute("data-theme", "dark");
    document.body.appendChild(host);

    const wrapper = mount(Harness, {
      props: { collapsed: true },
      attachTo: host,
    });
    const trigger = wrapper.get('button[aria-haspopup="menu"]');
    await trigger.trigger("click");
    await flushPromises();

    const menu = document.body.querySelector<HTMLElement>('[role="menu"]');
    expect(menu?.getAttribute("data-theme")).toBe("dark");

    wrapper.unmount();
    host.remove();
  });

  it("icon prop 可以代替 #icon 插槽；根节点承接 li 原生属性", () => {
    const wrapper = mount(SideRail, {
      props: { "aria-label": "主导航" },
      slots: {
        default: () =>
          h(
            SideRailSub,
            { label: "档案", icon, id: "archive-sub", "data-test": "sub" },
            {
              default: () => [
                h(SideRailSubItem, { href: "#people" }, () => "人员"),
              ],
            },
          ),
      },
    });
    const root = wrapper.get("li.ef-side-rail-sub");
    expect(root.attributes("id")).toBe("archive-sub");
    expect(root.attributes("data-test")).toBe("sub");
    expect(wrapper.find(".ef-side-rail-sub__icon svg").exists()).toBe(true);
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
