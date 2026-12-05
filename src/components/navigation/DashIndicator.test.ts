/*
 * DashIndicator 行为测试：数量、当前项、名称与属性透传、越界夹回、演示联动。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import DashIndicator from "./DashIndicator.vue";
import dashIndicatorSource from "./DashIndicator.vue?raw";
import DashIndicatorDemo from "./DashIndicator.demo.vue";
import dashIndicatorDemoSource from "./DashIndicator.demo.vue?raw";

describe("DashIndicator", () => {
  it("按数量画短横，只有当前一根带标记", () => {
    const wrapper = mount(DashIndicator, { props: { count: 5, index: 1 } });
    const dashes = wrapper.findAll(".ef-dash-indicator__dash");
    expect(dashes).toHaveLength(5);
    expect(wrapper.findAll("[data-current]")).toHaveLength(1);
    expect(dashes[1]!.attributes("data-current")).toBe("");
    expect(dashes[0]!.attributes("data-current")).toBeUndefined();
    expect(dashes[1]!.classes()).toContain("is-current");
  });

  it("默认名称说出第几项、共几项", () => {
    const wrapper = mount(DashIndicator, { props: { count: 5, index: 1 } });
    expect(wrapper.attributes("role")).toBe("img");
    expect(wrapper.attributes("aria-label")).toBe("第 2 项，共 5 项");
  });

  it("名称可以换掉；role / aria-hidden 仍然透传", () => {
    const wrapper = mount(DashIndicator, {
      props: { count: 3, index: 0 },
      attrs: {
        role: "presentation",
        "aria-label": "1 of 3",
        "aria-hidden": "true",
      },
    });
    expect(wrapper.attributes("role")).toBe("presentation");
    expect(wrapper.attributes("aria-label")).toBe("1 of 3");
    expect(wrapper.attributes("aria-hidden")).toBe("true");
  });

  it("越界的 index 被夹回范围内", async () => {
    const wrapper = mount(DashIndicator, { props: { count: 3, index: 9 } });
    expect(
      wrapper.findAll(".ef-dash-indicator__dash")[2]!.attributes("data-current"),
    ).toBe("");

    await wrapper.setProps({ index: -2 });
    expect(
      wrapper.findAll(".ef-dash-indicator__dash")[0]!.attributes("data-current"),
    ).toBe("");
  });

  it("count 为 0 时一根都不画", () => {
    const wrapper = mount(DashIndicator, { props: { count: 0, index: 0 } });
    expect(wrapper.findAll(".ef-dash-indicator__dash")).toHaveLength(0);
  });

  it("演示的滑块和翻页钮真的驱动短横", async () => {
    const wrapper = mount(DashIndicatorDemo);

    /* 两个 range：数量与位置 */
    const [countInput, indexInput] = wrapper.findAll("input[type='range']");
    await countInput!.setValue("8");
    await indexInput!.setValue("5");
    const tunable = wrapper.findAll(".ef-dash-indicator")[3]!;
    expect(tunable.findAll(".ef-dash-indicator__dash")).toHaveLength(8);
    expect(tunable.findAll("[data-current]")).toHaveLength(1);
    expect(
      tunable.findAll(".ef-dash-indicator__dash")[5]!.attributes(
        "data-current",
      ),
    ).toBe("");

    /* 配一对翻页钮：第一组按钮翻动第三组短横 */
    const [prev, next] = wrapper.findAll("button");
    const pager = wrapper.findAll(".ef-dash-indicator")[4]!;
    expect(pager.findAll("[data-current]")[0]!.attributes("class")).toContain(
      "is-current",
    );
    await next!.trigger("click");
    expect(
      pager.findAll(".ef-dash-indicator__dash")[1]!.attributes("data-current"),
    ).toBe("");
    await prev!.trigger("click");
    expect(
      pager.findAll(".ef-dash-indicator__dash")[0]!.attributes("data-current"),
    ).toBe("");
  });

  it("强制色模式：当前与其余用系统的选中色 / 文字色分开", () => {
    /* 样式在演示页与浏览器检查里看；这里锁住选择器契约 */
    expect(dashIndicatorSource).toContain("@media (forced-colors: active)");
    expect(dashIndicatorSource).toMatch(
      /\.ef-dash-indicator__dash\s*\{\s*background:\s*CanvasText;/,
    );
    expect(dashIndicatorSource).toMatch(
      /\.ef-dash-indicator__dash\.is-current\s*\{\s*background:\s*Highlight;/,
    );
  });

  it("不同数量三组之间的间距和参考 story 的 gap-6 一致", () => {
    /* 参考 apps/docs/stories/DashIndicator.stories.tsx 用 flex-col gap-6 */
    expect(dashIndicatorDemoSource).toContain("gap: 1.5rem");
  });
});
