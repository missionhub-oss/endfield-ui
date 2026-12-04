/*
 * Step 行为测试：序号、状态、插槽文案、链接与按钮。
 * 完整步骤条的状态计算在 Steps.test.ts 里覆盖。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { h } from "vue";
import Step from "./Step.vue";
import Steps from "./Steps.vue";

function mountSingle(current: number, step: Record<string, unknown> = {}) {
  return mount(Steps, {
    props: { ariaLabel: "流程", current },
    slots: {
      default: () => [h(Step, { title: "建站", ...step })],
    },
  });
}

describe("Step", () => {
  it("序号按位置补零；当前步带 aria-current", () => {
    const wrapper = mountSingle(0);
    const item = wrapper.get(".ef-step");
    expect(item.attributes("data-status")).toBe("current");
    expect(item.attributes("aria-current")).toBe("step");
    expect(item.get(".ef-step__node").text()).toBe("01");
    expect(item.text()).toContain("当前步骤：建站");
  });

  it("title / description 插槽优先于属性", () => {
    const wrapper = mountSingle(1, {
      description: "属性说明",
    });
    // 用新的挂载补插槽，避免影响上一个用例
    const withSlots = mount(Steps, {
      props: { ariaLabel: "流程", current: 0 },
      slots: {
        default: () => [
          h(Step, { title: "属性标题", description: "属性说明" }, {
            title: () => "插槽标题",
            description: () => "插槽说明",
          }),
        ],
      },
    });
    expect(wrapper.text()).toContain("属性说明");
    expect(withSlots.get(".ef-step__title").text()).toContain("插槽标题");
    expect(withSlots.get(".ef-step__description").text()).toContain("插槽说明");
  });

  it("href 渲染链接，onClick 渲染按钮", async () => {
    const onClick = vi.fn();
    const link = mountSingle(1, { href: "#site" });
    expect(link.get("a").attributes("href")).toBe("#site");

    const button = mountSingle(1, { onClick });
    await button.get("button").trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
