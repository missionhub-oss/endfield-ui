/*
 * Steps / Step 行为测试：状态、节点、连接线、读屏状态、链接与按钮。
 * 视觉由演示页与像素审查负责；这里只保证行为不退化。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";
import Step from "./Step.vue";
import Steps from "./Steps.vue";

const RouterLink = defineComponent({
  props: { to: { type: String, required: true } },
  setup(props, { slots }) {
    return () => h("a", { href: props.to }, slots.default?.());
  },
});

function createSteps(
  props: Record<string, unknown> = {},
  steps: Array<Record<string, unknown>> = [
    { title: "建站", description: "选址与供电" },
    { title: "测绘" },
    { title: "复核" },
    { title: "归档" },
  ],
) {
  return mount(Steps, {
    props: { ariaLabel: "建站流程", current: 1, ...props },
    slots: {
      default: () => steps.map((step) => h(Step, step)),
    },
  });
}

describe("Steps", () => {
  it("是一张有名称的有序列表，一步一项", () => {
    const wrapper = createSteps();
    expect(wrapper.element.tagName).toBe("DIV");
    expect(wrapper.attributes("data-orientation")).toBe("horizontal");
    expect(wrapper.attributes("data-size")).toBe("md");
    const list = wrapper.get("ol");
    expect(list.attributes("aria-label")).toBe("建站流程");
    expect(list.findAll("li")).toHaveLength(4);
  });

  it("状态由 current 和位置算出来：之前的已完成，当前的带 aria-current", () => {
    const wrapper = createSteps();
    const items = wrapper.findAll(".ef-step");
    expect(items.map((item) => item.attributes("data-status"))).toEqual([
      "done",
      "current",
      "upcoming",
      "upcoming",
    ]);
    expect(items[1]!.attributes("aria-current")).toBe("step");
    expect(items[0]!.attributes("aria-current")).toBeUndefined();
  });

  it("current 等于步数时全部是已完成，没有当前步", () => {
    const wrapper = createSteps({ current: 4 });
    const items = wrapper.findAll(".ef-step");
    expect(items.every((item) => item.attributes("data-status") === "done")).toBe(
      true,
    );
    expect(items.some((item) => item.attributes("aria-current"))).toBe(false);
  });

  it("节点：已完成是墨底勾，当前是黄块序号，未到是空心序号", () => {
    const wrapper = createSteps();
    const nodes = wrapper.findAll(".ef-step__node");
    expect(nodes[0]!.classes()).toContain("is-done");
    expect(nodes[0]!.find("svg").exists()).toBe(true);
    expect(nodes[1]!.classes()).toContain("is-current");
    expect(nodes[1]!.text()).toBe("02");
    expect(nodes[2]!.classes()).toContain("is-upcoming");
    expect(nodes[2]!.text()).toBe("03");
  });

  it("连接线：走过的一段充满，没到的是空的；最后一步没有线", () => {
    const wrapper = createSteps();
    const lines = wrapper.findAll(".ef-step__line");
    expect(lines[0]!.classes()).toContain("is-filled");
    expect(lines[1]!.classes()).not.toContain("is-filled");
    expect(lines).toHaveLength(4);
  });

  it("节点和线对读屏隐藏；状态另有一句读屏才听得到的话", () => {
    const wrapper = createSteps();
    const items = wrapper.findAll(".ef-step");
    expect(items[0]!.get(".ef-step__rail").attributes("aria-hidden")).toBe(
      "true",
    );
    expect(items[0]!.text()).toContain("已完成：建站");
    expect(items[1]!.text()).toContain("当前步骤：测绘");
    expect(items[2]!.text()).not.toContain("未到");
    expect(items[0]!.get(".ef-step__sr").classes()).toContain("ef-step__sr");
  });

  it("statusLabels 换掉那几句话", () => {
    const wrapper = createSteps(
      { current: 1, statusLabels: { done: "做完了", current: "正在做" } },
      [{ title: "建站" }, { title: "测绘" }],
    );
    const items = wrapper.findAll(".ef-step");
    expect(items[0]!.text()).toContain("做完了：建站");
    expect(items[1]!.text()).toContain("正在做：测绘");
  });

  it("invalid：节点换成警示图标，状态多一句「有误」，不改变原状态", () => {
    const wrapper = createSteps(
      { current: 2 },
      [{ title: "建站", invalid: true }, { title: "测绘" }, { title: "复核", invalid: true }],
    );
    const items = wrapper.findAll(".ef-step");
    expect(items[0]!.attributes("data-status")).toBe("done");
    expect(items[0]!.attributes("data-invalid")).toBe("");
    expect(items[0]!.get(".ef-step__node").classes()).toContain("is-invalid");
    expect(items[0]!.text()).toContain("已完成，有误：建站");
    expect(items[2]!.text()).toContain("当前步骤，有误：复核");
  });

  it("默认是纯文字：里面没有链接，也没有按钮", () => {
    const wrapper = createSteps();
    expect(wrapper.find("a").exists()).toBe(false);
    expect(wrapper.find("button").exists()).toBe(false);
  });

  it("href：标题是链接，点击范围铺满这一步", () => {
    const wrapper = createSteps({ current: 1 }, [
      { title: "建站", href: "#site" },
      { title: "测绘" },
    ]);
    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("#site");
    expect(link.classes()).toContain("ef-step__hit--interactive");
    expect(link.classes()).toContain("ef-step__hit");
  });

  it("onClick：标题是按钮，点一下触发", async () => {
    const onClick = vi.fn();
    const wrapper = createSteps({ current: 1 }, [
      { title: "建站", onClick },
      { title: "测绘" },
    ]);
    const button = wrapper.get("button");
    expect(button.attributes("type")).toBe("button");
    await button.trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("as：交给路由库的链接组件，to 透传到链接上", () => {
    const wrapper = createSteps({ current: 1 }, [
      { title: "建站", as: RouterLink, to: "/setup/site" },
      { title: "测绘" },
    ]);
    expect(wrapper.get("a").attributes("href")).toBe("/setup/site");
  });

  it("class 给最外面的量宽容器，其余属性给 <ol>", () => {
    const wrapper = createSteps({ class: "max-w-xl", "data-testid": "list" });
    expect(wrapper.classes()).toContain("max-w-xl");
    expect(wrapper.attributes("data-testid")).toBeUndefined();
    expect(wrapper.get("ol").attributes("data-testid")).toBe("list");
  });

  it("尺寸与竖排：都落在根元素上", () => {
    const wrapper = createSteps({ size: "sm", orientation: "vertical" });
    expect(wrapper.attributes("data-size")).toBe("sm");
    expect(wrapper.attributes("data-orientation")).toBe("vertical");
    expect(wrapper.get(".ef-step__node").classes()).toContain("is-done");
  });
});
