/*
 * Tab 的单组件测试：运行时 props 生成、Enter / Space 的激活时机、
 * 只输出参考有的 data-* 钩子，以及几条只能从源码锁定的样式契约。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";
import Tab from "./Tab.vue";
import type { TabProps } from "./Tab.vue";
import TabList from "./TabList.vue";
import TabPanel from "./TabPanel.vue";
import Tabs from "./Tabs.vue";

enableAutoUnmount(afterEach);

/* 样式在测试里不编译（vitest css:false），只能读源码锁住参考里的规则。 */
const source = readFileSync(
  resolve(process.cwd(), "src/components/display/Tab.vue"),
  "utf8",
);

const sections = [
  { value: "news", label: "新闻" },
  { value: "notice", label: "公告" },
  { value: "locked", label: "封存" },
];

/** 三个页签：新闻、公告、选中的禁用项。 */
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
                disabled: section.value === "locked",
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

describe("Tab", () => {
  it("运行时注册 value / disabled，页签才能生成 id 与 ARIA 关联", async () => {
    /*
     * 回归：defineProps 的泛型一旦 extends 导入类型，@vue/compiler-sfc 不再生成
     * 运行时 props，value 会是 undefined，idFor 直接抛错。这里先从组件选项锁住。
     */
    const options = Tab as unknown as {
      props?: Record<string, unknown>;
    };
    expect(options.props).toBeTypeOf("object");
    expect(Object.keys(options.props ?? {})).toEqual(
      expect.arrayContaining(["value", "disabled"]),
    );

    const wrapper = mount(Tabs, {
      attachTo: document.body,
      props: { defaultValue: "news" },
      slots: tabsSlots(),
    });
    await nextTick();

    const news = tabAt(wrapper, 0);
    const panel = visiblePanel(wrapper);
    expect(news.text()).toBe("新闻");
    expect(news.attributes("id")).toContain("news");
    expect(news.attributes("id")).not.toContain("undefined");
    expect(news.attributes("aria-controls")).toBe(panel.attributes("id"));
    expect(panel.attributes("aria-labelledby")).toBe(news.attributes("id"));
    wrapper.unmount();
  });

  it("Enter 在 keydown 激活", async () => {
    const onUpdate = vi.fn();
    const wrapper = mount(Tabs, {
      attachTo: document.body,
      props: { defaultValue: "news", "onUpdate:modelValue": onUpdate },
      slots: tabsSlots(),
    });

    await tabAt(wrapper, 1).trigger("keydown", { key: "Enter" });
    await nextTick();

    expect(tabAt(wrapper, 1).attributes("aria-selected")).toBe("true");
    expect(visiblePanel(wrapper).text()).toContain("公告内容");
    expect(onUpdate).toHaveBeenLastCalledWith("notice");
    wrapper.unmount();
  });

  it("Space 在 keyup 才激活，按住不放不切换", async () => {
    const onUpdate = vi.fn();
    const wrapper = mount(Tabs, {
      attachTo: document.body,
      props: { defaultValue: "news", "onUpdate:modelValue": onUpdate },
      slots: tabsSlots(),
    });

    /* 按住 Space：只发 keydown，跟原生 button 一样要等松开 */
    await tabAt(wrapper, 1).trigger("keydown", { key: " " });
    await tabAt(wrapper, 1).trigger("keydown", { key: " " });
    await nextTick();
    expect(tabAt(wrapper, 0).attributes("aria-selected")).toBe("true");
    expect(onUpdate).not.toHaveBeenCalled();

    await tabAt(wrapper, 1).trigger("keyup", { key: " " });
    await nextTick();
    expect(tabAt(wrapper, 1).attributes("aria-selected")).toBe("true");
    expect(visiblePanel(wrapper).text()).toContain("公告内容");
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledWith("notice");
    wrapper.unmount();
  });

  it("使用方的 @click.prevent 同时取消 Enter 与 Space 激活", async () => {
    const onUpdate = vi.fn();
    const wrapper = mount(Tabs, {
      attachTo: document.body,
      props: { defaultValue: "news", "onUpdate:modelValue": onUpdate },
      slots: {
        default: () => [
          h(TabList, null, {
            default: () => [
              h(Tab, { value: "news" }, { default: () => "新闻" }),
              h(
                Tab,
                {
                  value: "notice",
                  onClick: (event: MouseEvent) => event.preventDefault(),
                },
                { default: () => "公告" },
              ),
            ],
          }),
        ],
      },
    });

    await tabAt(wrapper, 1).trigger("keydown", { key: "Enter" });
    await tabAt(wrapper, 1).trigger("keyup", { key: " " });
    await nextTick();

    expect(onUpdate).not.toHaveBeenCalled();
    expect(tabAt(wrapper, 0).attributes("aria-selected")).toBe("true");
    wrapper.unmount();
  });

  it("只输出参考有的 data-selected，不写 data-state / data-disabled / data-orientation", () => {
    const wrapper = mount(Tabs, {
      props: { defaultValue: "news" },
      slots: tabsSlots(),
    });

    const news = tabAt(wrapper, 0);
    expect(news.attributes("data-selected")).toBe("");
    expect(news.attributes("data-state")).toBeUndefined();
    expect(news.attributes("data-disabled")).toBeUndefined();
    expect(news.attributes("data-orientation")).toBeUndefined();

    const locked = tabAt(wrapper, 2);
    expect(locked.attributes("data-selected")).toBeUndefined();
    expect(locked.attributes("data-disabled")).toBeUndefined();
    wrapper.unmount();
  });

  it("使用方自己的同名 data-* 不被组件改写", () => {
    const wrapper = mount(Tabs, {
      props: { defaultValue: "news" },
      slots: {
        default: () => [
          h(TabList, null, {
            default: () =>
              h(Tab, {
                value: "news",
                "data-state": "custom",
                "data-orientation": "vertical",
              }, { default: () => "新闻" }),
          }),
        ],
      },
    });

    const news = tabAt(wrapper, 0);
    expect(news.attributes("data-state")).toBe("custom");
    expect(news.attributes("data-orientation")).toBe("vertical");
    wrapper.unmount();
  });

  it("选中且禁用的页签保留选中语义，点击与键盘都不切换", async () => {
    const onUpdate = vi.fn();
    const wrapper = mount(Tabs, {
      attachTo: document.body,
      props: { defaultValue: "locked", "onUpdate:modelValue": onUpdate },
      slots: tabsSlots(),
    });

    const locked = tabAt(wrapper, 2);
    expect(locked.attributes("aria-selected")).toBe("true");
    expect(locked.attributes("data-selected")).toBe("");
    expect(locked.attributes("disabled")).toBeDefined();

    await locked.trigger("click");
    await locked.trigger("keydown", { key: "Enter" });
    await locked.trigger("keyup", { key: " " });
    await nextTick();

    expect(onUpdate).not.toHaveBeenCalled();
    expect(tabAt(wrapper, 2).attributes("aria-selected")).toBe("true");
    wrapper.unmount();
  });

  it("指针默认箭头：基础规则不再写 pointer / user-select", () => {
    const base = source.match(/\.ef-tab\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
    expect(base).not.toContain("cursor: pointer");
    expect(base).not.toContain("user-select: none");
    /* 禁止指针只留给未选中的禁用项；选中且禁用跟参考一样是默认箭头 */
    expect(source).toMatch(
      /\.ef-tab:disabled:not\(\[data-selected\]\)\s*\{[^}]*cursor:\s*not-allowed;/,
    );
  });

  it("定位：block / wedge 是 relative，capsule 是 static", () => {
    const block = source.match(/\.ef-tab--block\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
    const wedge = source.match(/\.ef-tab--wedge\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
    const capsule =
      source.match(/\.ef-tab--capsule\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";

    expect(block).toContain("position: relative");
    expect(wedge).toContain("position: relative");
    expect(capsule).not.toMatch(/position:\s*(relative|absolute|fixed)/);
  });

  it("三种变体都能显示数量，0 也显示", () => {
    for (const variant of ["block", "capsule", "wedge"] as const) {
      const wrapper = mount(Tabs, {
        props: { defaultValue: "news", variant },
        slots: {
          default: () =>
            h(TabList, null, () => [
              h(Tab, { value: "news", count: 0 }, () => "新闻"),
              h(Tab, { value: "notice" }, () => "公告"),
            ]),
        },
      });
      const [news, notice] = wrapper.findAll('[role="tab"]');
      expect(news?.get(".ef-tab__count").text()).toBe("0");
      expect(notice?.find(".ef-tab__count").exists()).toBe(false);
    }
  });

  it("高对比模式不再给 block 整块高亮", () => {
    const forced =
      source.match(/@media \(forced-colors: active\)\s*\{([\s\S]*?)\n\}/)?.[1] ??
      "";
    /* 参考没有给格子式写任何 forced-colors 覆盖：文字让位和箭头本来就看得出来 */
    expect(forced).not.toContain("--block");
    /* 胶囊与楔形的覆盖仍保留，并且各自有强制色豁免 */
    expect(forced).toContain(".ef-tab--capsule[data-selected]");
    expect(forced).toContain(".ef-tab--wedge[data-selected]");
    expect(forced).toContain("forced-color-adjust: none");
  });
});

/*
 * 类型层：公开的 TabProps 必须接受原生 button 属性与 data-*，
 * 这样 TSX / 严格模板里传 title、aria-*、data-* 不需要额外断言。
 * 只在编译期检查，运行时不产生任何代码。
 */
function typeContract() {
  const sample: TabProps = {
    value: "news",
    disabled: false,
    title: "新闻",
    "aria-label": "新闻页签",
    "data-testid": "tab-news",
    onClick: () => {},
  };
  return sample;
}
void typeContract;
