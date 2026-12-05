/*
 * TabList 的行为测试：tablist 语义与属性透传、公开的 .el ref 契约、
 * 容器不进入 Tab 序列、胶囊页签保持静态定位、高对比模式下楔形底线跟随页面边框。
 * 滑动底测量与键盘主路径由 Tabs.test.ts 覆盖。
 */
import { mount, enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";
import Tab from "./Tab.vue";
import TabList from "./TabList.vue";
import Tabs from "./Tabs.vue";
import source from "./TabList.vue?raw";

enableAutoUnmount(afterEach);

/* vitest 配了 css:false，scoped 样式不进 jsdom；直接核对 SFC 的样式源 */
const style = source.slice(source.indexOf("<style"), source.lastIndexOf("</style>"));

function renderList(
  variant: "block" | "capsule" | "wedge" = "block",
  listProps: Record<string, unknown> = {},
) {
  return mount(Tabs, {
    attachTo: document.body,
    props: { defaultValue: "news", variant },
    slots: {
      default: () => [
        h(TabList, listProps, {
          default: () => [
            h(Tab, { value: "news" }, { default: () => "新闻" }),
            h(Tab, { value: "notice" }, { default: () => "公告" }),
          ],
        }),
      ],
    },
  });
}

describe("TabList", () => {
  it("根节点是 tablist，外部属性落在它上面", async () => {
    const wrapper = renderList("capsule", {
      "aria-label": "情报分类",
      "data-test": "list",
      class: "custom-list",
    });
    await nextTick();

    const list = wrapper.find('[role="tablist"]');
    expect(list.element.tagName).toBe("DIV");
    expect(list.attributes("aria-orientation")).toBe("horizontal");
    expect(list.attributes("aria-label")).toBe("情报分类");
    expect(list.attributes("data-test")).toBe("list");
    expect(list.classes()).toEqual(
      expect.arrayContaining(["ef-tab-list", "ef-tab-list--capsule", "custom-list"]),
    );
    /* 列表不自己当焦点停靠点，只有选中的页签是 0 */
    expect(list.attributes("tabindex")).toBeUndefined();
    expect(wrapper.findAll('[role="tab"]')[0]?.attributes("tabindex")).toBe("0");
  });

  it("组件 ref 的 .el 是 tablist 根元素", async () => {
    const list = ref<{ el: HTMLDivElement | null } | null>(null);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            Tabs,
            { defaultValue: "news" },
            {
              default: () =>
                h(TabList, { ref: list }, {
                  default: () => h(Tab, { value: "news" }, { default: () => "新闻" }),
                }),
            },
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    await nextTick();

    expect(list.value?.el).toBe(wrapper.find('[role="tablist"]').element);
  });

  it("胶囊页签在栏里不建立定位上下文，墨底仍由栏画", () => {
    const capsuleBase = style.slice(
      style.indexOf(".ef-tab-list--capsule"),
      style.indexOf(".ef-tab-list--capsule::after"),
    );
    expect(capsuleBase).toMatch(
      /\.ef-tab-list--capsule\s+:deep\(\.ef-tab--capsule\)\s*\{[^}]*position:\s*static/,
    );
    /* 标签页的选中底仍让给栏上的滑动块 */
    expect(style).toMatch(
      /\.ef-tab-list--capsule\[data-indicator="on"\]\s+:deep\(\.ef-tab\[data-selected\]\)/,
    );
  });

  it("高对比模式下楔形底线用 CanvasText，不用按钮字色", () => {
    const forced = style.slice(style.indexOf("@media (forced-colors: active)"));
    const wedge = forced.match(/\.ef-tab-list--wedge\s*\{([^}]*)\}/)?.[1];
    expect(wedge).toContain("border-color: CanvasText");
    expect(wedge).not.toContain("ButtonText");
  });
});
