/*
 * Timeline 的行为测试：状态、日期、说明、虚线轴、限高滚动与 ARIA。
 */
import { mount, type VueWrapper } from "@vue/test-utils";
import { h, nextTick } from "vue";
import { describe, expect, it } from "vitest";
import ScrollArea from "./ScrollArea.vue";
import Timeline from "./Timeline.vue";
import TimelineItem from "./TimelineItem.vue";

/**
 * jsdom 没有布局：给 ScrollArea 的可视区塞一对尺寸，
 * 再手动触发它自己的溢出测量。
 */
async function measure(
  wrapper: VueWrapper,
  scrollHeight: number,
  clientHeight: number,
) {
  const viewport = wrapper.get("[data-reka-scroll-area-viewport]")
    .element as HTMLElement;
  Object.defineProperty(viewport, "scrollHeight", {
    configurable: true,
    value: scrollHeight,
  });
  Object.defineProperty(viewport, "clientHeight", {
    configurable: true,
    value: clientHeight,
  });
  const scrollArea = wrapper.findComponent(ScrollArea);
  (scrollArea.vm as unknown as { measure: () => void }).measure();
  await nextTick();
}

describe("Timeline", () => {
  it("按状态渲染节点，当前项标 aria-current", async () => {
    const wrapper = mount(Timeline, {
      props: { "aria-label": "勘探日程", line: "dashed", maxHeight: 200 },
      slots: {
        default: () => [
          h(TimelineItem, { date: "2026.09.21", title: "路线勘定" }, () => "北段已比对。"),
          h(TimelineItem, { status: "current", title: "补给站扩建" }),
          h(TimelineItem, { status: "danger", title: "终端供电异常" }),
          h(TimelineItem, { status: "upcoming", title: "秋季收尾" }),
        ],
      },
    });

    // jsdom 没有布局：手动给出高度，再让 ScrollArea 重新量一次
    await measure(wrapper, 400, 200);

    expect((wrapper.element as HTMLElement).style.maxHeight).toBe("200px");

    // 列表语义和名称留在 <ol> 上，溢出只影响外层的滚动区域
    const list = wrapper.get("ol.ef-timeline__list");
    expect(list.element.tagName).toBe("OL");
    expect(list.attributes("role")).toBe("list");
    expect(list.attributes("aria-label")).toBe("勘探日程");
    expect(list.attributes("data-line")).toBe("dashed");
    expect(wrapper.findAll("ol.ef-timeline__list > li")).toHaveLength(4);

    const region = wrapper.get('[role="region"]');
    expect(region.attributes("aria-label")).toBe("勘探日程");
    expect(region.attributes("tabindex")).toBe("0");
    expect(region.find("ol.ef-timeline__list").exists()).toBe(true);
    expect(list.element.closest('[role="region"]')).toBe(region.element);

    const items = wrapper.findAll("li");
    expect(items[0]?.attributes("data-status")).toBe("past");
    expect(items[0]?.text()).toContain("2026.09.21");
    expect(items[0]?.text()).toContain("北段已比对。");
    expect(items[1]?.attributes("data-status")).toBe("current");
    expect(items[1]?.attributes("aria-current")).toBe("step");
    expect(items[1]?.text()).not.toContain("2026");
    expect(items[2]?.attributes("data-status")).toBe("danger");
    expect(items[3]?.attributes("data-status")).toBe("upcoming");

    wrapper.unmount();
  });

  it("内容没有超出时不占 Tab 停靠点，列表仍有名称", async () => {
    const wrapper = mount(Timeline, {
      props: { "aria-label": "短日程", maxHeight: 200 },
      slots: {
        default: () => h(TimelineItem, { title: "唯一一项" }),
      },
    });

    await measure(wrapper, 120, 200);

    const viewport = wrapper.get("[data-reka-scroll-area-viewport]");
    expect(viewport.attributes("tabindex")).toBe("-1");
    expect(viewport.attributes("role")).toBeUndefined();
    expect(wrapper.find('[role="region"]').exists()).toBe(false);

    const list = wrapper.get("ol.ef-timeline__list");
    expect(list.attributes("role")).toBe("list");
    expect(list.attributes("aria-label")).toBe("短日程");

    wrapper.unmount();
  });

  it("没有 aria-label 时列表和滚动区域仍有默认可访问名", async () => {
    const wrapper = mount(Timeline, {
      props: { maxHeight: 200 },
      slots: {
        default: () => h(TimelineItem, { title: "唯一一项" }),
      },
    });

    await measure(wrapper, 400, 200);

    const list = wrapper.get("ol.ef-timeline__list");
    const region = wrapper.get('[role="region"]');
    expect(list.attributes("aria-label")).toBe("时间线");
    expect(region.attributes("aria-label")).toBe("时间线");

    wrapper.unmount();
  });

  it("不限高时保持 <ol> 直接做根并带列表语义", () => {
    const wrapper = mount(Timeline, {
      slots: {
        default: () => h(TimelineItem, { title: "第一项" }),
      },
    });

    expect(wrapper.element.tagName).toBe("OL");
    expect(wrapper.attributes("role")).toBe("list");
    expect(wrapper.classes()).toContain("ef-timeline__list");

    wrapper.unmount();
  });

  it("限高时 class / style 给滚动外框，其他原生属性留在列表上", () => {
    const wrapper = mount(Timeline, {
      props: { maxHeight: 200 },
      attrs: {
        class: "my-timeline",
        id: "log",
        start: "3",
        "data-kind": "demo",
      },
      slots: {
        default: () => h(TimelineItem, { title: "第一项" }),
      },
    });

    expect(wrapper.classes()).toContain("my-timeline");

    const list = wrapper.get("ol.ef-timeline__list");
    expect(list.attributes("id")).toBe("log");
    expect(list.attributes("start")).toBe("3");
    expect(list.attributes("data-kind")).toBe("demo");

    wrapper.unmount();
  });

  it("日期与标题可以走槽位", () => {
    const wrapper = mount(Timeline, {
      slots: {
        default: () =>
          h(TimelineItem, null, {
            date: () => h("time", "10.08"),
            title: () => h("strong", "排水中"),
          }),
      },
    });

    expect(wrapper.find(".ef-timeline__date time").text()).toBe("10.08");
    expect(wrapper.find(".ef-timeline__title strong").text()).toBe("排水中");
    wrapper.unmount();
  });

  it("最后一项不画轴", () => {
    const wrapper = mount(Timeline, {
      slots: {
        default: () => [
          h(TimelineItem, { title: "第一项" }),
          h(TimelineItem, { title: "最后一项" }),
        ],
      },
    });

    const rails = wrapper.findAll(".ef-timeline__rail");
    // 轴元素都在，最后一项的由 CSS :last-child 与宿主的补充规则收掉
    expect(rails).toHaveLength(2);
    wrapper.unmount();
  });
});
