/*
 * Tabs 的行为测试：语义关联、点击与键盘切换、受控、面板淡入、胶囊滑动底。
 */
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";

enableAutoUnmount(afterEach);
import Tab from "./Tab.vue";
import TabList from "./TabList.vue";
import TabPanel from "./TabPanel.vue";
import Tabs from "./Tabs.vue";

const sections = [
  { value: "news", label: "新闻" },
  { value: "notice", label: "公告" },
  { value: "event", label: "活动" },
  { value: "media", label: "影像" },
];

function tabsSlots() {
  return {
    default: () => [
      h(TabList, { "aria-label": "情报分类" }, {
        default: () =>
          sections.map((section) =>
            h(
              Tab,
              {
                value: section.value,
                disabled: section.value === "event",
              },
              { default: () => section.label },
            ),
          ),
      }),
      ...sections.map((section) =>
        h(
          TabPanel,
          { value: section.value },
          { default: () => `${section.label}内容` },
        ),
      ),
    ],
  };
}

function tabAt(wrapper: ReturnType<typeof mount>, index: number) {
  const tabs = wrapper.findAll('[role="tab"]');
  const tab = tabs[index];
  if (!tab) throw new Error(`没有第 ${index} 个页签`);
  return tab;
}

function visiblePanel(wrapper: ReturnType<typeof mount>) {
  const panel = wrapper
    .findAll('[role="tabpanel"]')
    .find((node) => node.attributes("hidden") === undefined);
  if (!panel) throw new Error("没有可见的页签面板");
  return panel;
}

describe("Tabs", () => {
  it("输出 tablist / tab / tabpanel 语义并互相关联", async () => {
    const wrapper = mount(Tabs, { attachTo: document.body,
      props: { defaultValue: "news" },
      slots: tabsSlots(),
    });
    await nextTick();

    expect(wrapper.find('[role="tablist"]').attributes("aria-label")).toBe(
      "情报分类",
    );
    const news = tabAt(wrapper, 0);
    const panel = visiblePanel(wrapper);
    expect(news.attributes("aria-selected")).toBe("true");
    expect(news.attributes("aria-controls")).toBe(panel.attributes("id"));
    expect(panel.attributes("aria-labelledby")).toBe(news.attributes("id"));
    expect(panel.text()).toContain("新闻内容");
  });

  it("只有选中的页签在 Tab 序列里", () => {
    const wrapper = mount(Tabs, { attachTo: document.body,
      props: { defaultValue: "news" },
      slots: tabsSlots(),
    });
    expect(tabAt(wrapper, 0).attributes("tabindex")).toBe("0");
    expect(tabAt(wrapper, 1).attributes("tabindex")).toBe("-1");
  });

  it("点击切换页签并通知 update:modelValue", async () => {
    const onUpdate = vi.fn();
    const wrapper = mount(Tabs, { attachTo: document.body,
      props: {
        defaultValue: "news",
        "onUpdate:modelValue": onUpdate,
      },
      slots: tabsSlots(),
    });

    await tabAt(wrapper, 1).trigger("click");
    await nextTick();

    expect(tabAt(wrapper, 1).attributes("aria-selected")).toBe("true");
    expect(visiblePanel(wrapper).text()).toContain("公告内容");
    expect(onUpdate).toHaveBeenCalledWith("notice");
  });

  it("方向键移动并切换，跳过禁用项，首尾循环", async () => {
    const wrapper = mount(Tabs, { attachTo: document.body,
      props: { defaultValue: "news" },
      slots: tabsSlots(),
    });

    const news = tabAt(wrapper, 0);
    (news.element as HTMLElement).focus();
    await nextTick();

    await news.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(tabAt(wrapper, 1).element);
    expect(tabAt(wrapper, 1).attributes("aria-selected")).toBe("true");

    /* 活动是禁用的，下一站直接到影像 */
    await tabAt(wrapper, 1).trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(tabAt(wrapper, 3).element);

    /* 从最后一个再往右绕回第一个 */
    await tabAt(wrapper, 3).trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(tabAt(wrapper, 0).element);
  });

  it("Home / End 跳到首尾", async () => {
    const wrapper = mount(Tabs, { attachTo: document.body,
      props: { defaultValue: "notice" },
      slots: tabsSlots(),
    });

    const notice = tabAt(wrapper, 1);
    (notice.element as HTMLElement).focus();
    await nextTick();

    await notice.trigger("keydown", { key: "End" });
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(tabAt(wrapper, 3).element);

    await tabAt(wrapper, 3).trigger("keydown", { key: "Home" });
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(tabAt(wrapper, 0).element);
  });

  it("禁用的页签点不动", async () => {
    const wrapper = mount(Tabs, { attachTo: document.body,
      props: { defaultValue: "news" },
      slots: tabsSlots(),
    });
    await tabAt(wrapper, 2).trigger("click");
    await nextTick();
    expect(visiblePanel(wrapper).text()).toContain("新闻内容");
  });

  it("受控用法由外部决定当前页签", async () => {
    const wrapper = mount(Tabs, { attachTo: document.body,
      props: { modelValue: "news" },
      slots: tabsSlots(),
    });
    await tabAt(wrapper, 1).trigger("click");
    await nextTick();
    /* 父组件没改，当前页签不动 */
    expect(visiblePanel(wrapper).text()).toContain("新闻内容");

    await wrapper.setProps({ modelValue: "notice" });
    await nextTick();
    await nextTick();
    expect(visiblePanel(wrapper).text()).toContain("公告内容");
  });

  it("面板：一开始选中的那一块不淡入，切过来的才淡入，切回去也是", async () => {
    const wrapper = mount(Tabs, { attachTo: document.body,
      props: { defaultValue: "news" },
      slots: tabsSlots(),
    });
    expect(visiblePanel(wrapper).classes()).not.toContain(
      "ef-tab-panel--fade",
    );

    await tabAt(wrapper, 1).trigger("click");
    await nextTick();
    expect(visiblePanel(wrapper).classes()).toContain("ef-tab-panel--fade");

    await tabAt(wrapper, 0).trigger("click");
    await nextTick();
    expect(visiblePanel(wrapper).text()).toContain("新闻内容");
    expect(visiblePanel(wrapper).classes()).toContain("ef-tab-panel--fade");

    /* 藏起来的那一块不带着动画的类：下次再出来才会重新播 */
    const hidden = wrapper
      .findAll('[role="tabpanel"]')
      .find((node) => node.attributes("hidden") !== undefined);
    expect(hidden?.classes()).not.toContain("ef-tab-panel--fade");
  });

  it("页签值里的特殊字符不会破坏 id 关联", async () => {
    const wrapper = mount(Tabs, {
      attachTo: document.body,
      props: { defaultValue: "a b/c" },
      slots: {
        default: () => [
          h(TabList, null, {
            default: () =>
              h(Tab, { value: "a b/c" }, { default: () => "甲" }),
          }),
          h(TabPanel, { value: "a b/c" }, { default: () => "内容" }),
        ],
      },
    });
    await nextTick();
    const tab = wrapper.find('[role="tab"]');
    expect(tab.attributes("id")).not.toMatch(/[\s/]/);
    expect(wrapper.find('[role="tabpanel"]').attributes("aria-labelledby")).toBe(
      tab.attributes("id"),
    );
  });

  it("胶囊：量得到时写下选中项的位置和宽度", async () => {
    const spy = vi
      .spyOn(Element.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: Element) {
        const rect = (
          left: number,
          top: number,
          width: number,
          height: number,
        ) => ({
          left,
          top,
          width,
          height,
          right: left + width,
          bottom: top + height,
          x: left,
          y: top,
          toJSON: () => ({}),
        });
        if (this.getAttribute("role") === "tablist") return rect(20, 10, 400, 40);
        if (this.textContent === "新闻") return rect(24, 14, 60, 32);
        if (this.textContent === "公告") return rect(92, 14, 116, 32);
        return rect(0, 0, 0, 0);
      });

    const wrapper = mount(Tabs, {
      attachTo: document.body,
      props: { defaultValue: "news", variant: "capsule" },
      slots: tabsSlots(),
    });
    await nextTick();
    await nextTick();

    const list = wrapper.find('[role="tablist"]');
    expect(list.attributes("data-indicator")).toBe("on");
    expect((list.element as HTMLElement).style.getPropertyValue("--indicator-x")).toBe("4px");
    expect((list.element as HTMLElement).style.getPropertyValue("--indicator-w")).toBe("60px");

    await tabAt(wrapper, 1).trigger("click");
    await nextTick();
    await nextTick();
    expect((list.element as HTMLElement).style.getPropertyValue("--indicator-x")).toBe("72px");
    expect((list.element as HTMLElement).style.getPropertyValue("--indicator-w")).toBe("116px");
    spy.mockRestore();
    wrapper.unmount();
  });
});
