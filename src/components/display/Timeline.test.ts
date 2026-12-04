/*
 * Timeline 的行为测试：状态、日期、说明、虚线轴、限高滚动。
 */
import { mount } from "@vue/test-utils";
import { h } from "vue";
import { describe, expect, it } from "vitest";
import Timeline from "./Timeline.vue";
import TimelineItem from "./TimelineItem.vue";

describe("Timeline", () => {
  it("按状态渲染节点，当前项标 aria-current", () => {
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

    expect(wrapper.element.tagName).toBe("OL");
    expect(wrapper.attributes("aria-label")).toBe("勘探日程");
    expect(wrapper.attributes("data-line")).toBe("dashed");
    expect(wrapper.attributes("tabindex")).toBe("0");
    expect(wrapper.attributes("style")).toContain("max-height: 200px");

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
    // 轴元素都在，最后一项的由 CSS :last-child 收掉
    expect(rails).toHaveLength(2);
    wrapper.unmount();
  });
});
