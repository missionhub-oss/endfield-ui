/*
 * Navigator 的行为测试：计数、当前名称、前后切换、循环、边界与受控位置。
 */
import { mount } from "@vue/test-utils";
import { h } from "vue";
import { describe, expect, it } from "vitest";
import Navigator from "./Navigator.vue";

const zones = ["谷地", "第七勘探区", "荒原", "旧输料口"];

/* 按可访问名称取按钮，等于每次都顺带验证 aria-label 没丢 */
const prev = (wrapper: ReturnType<typeof mount>) =>
  wrapper.get('button[aria-label="上一项"]');
const next = (wrapper: ReturnType<typeof mount>) =>
  wrapper.get('button[aria-label="下一项"]');

function currentName(wrapper: ReturnType<typeof mount>) {
  return wrapper.get("[data-current]");
}

describe("Navigator", () => {
  it("是一个带名称的分组，显示计数和当前条目的名称", () => {
    const wrapper = mount(Navigator, {
      props: { items: zones },
      attrs: { "aria-label": "勘探区" },
    });
    expect(wrapper.attributes("role")).toBe("group");
    expect(wrapper.attributes("aria-label")).toBe("勘探区");
    expect(wrapper.text()).toContain("1/4");
    expect(currentName(wrapper).text()).toBe("谷地");
  });

  it("两个圆钮用可访问名称区分", () => {
    const wrapper = mount(Navigator, {
      props: { items: zones },
      attrs: { "aria-label": "勘探区" },
    });
    expect(prev(wrapper).attributes("aria-label")).toBe("上一项");
    expect(next(wrapper).attributes("aria-label")).toBe("下一项");
  });

  it("条目可以是节点，不只是字符串", () => {
    const wrapper = mount(Navigator, {
      props: {
        items: [h("strong", { class: "zone" }, "谷地"), "荒原"],
      },
    });
    expect(currentName(wrapper).get("strong.zone").text()).toBe("谷地");
    expect(wrapper.findAll(".ef-navigator__name")[1]!.text()).toBe("荒原");
  });

  it("看得见的计数对读屏隐藏，换成一句完整的话", () => {
    const wrapper = mount(Navigator, {
      props: { items: zones, defaultIndex: 1 },
      attrs: { "aria-label": "勘探区" },
    });
    expect(wrapper.get(".ef-navigator__count [aria-hidden]").text()).toBe("2/4");
    expect(wrapper.text()).toContain("第 2 项，共 4 项");
  });

  it("计数与名称在一个 polite 的播报区里", () => {
    const wrapper = mount(Navigator, { props: { items: zones } });
    const live = wrapper.get('[aria-live="polite"]');
    expect(live.text()).toContain("1/4");
    expect(live.text()).toContain("谷地");
  });

  it("只有当前条目的名称可见，其余的只用来占宽度", () => {
    const wrapper = mount(Navigator, { props: { items: zones } });
    expect(wrapper.get("[data-current]").classes()).not.toContain("is-hidden");
    expect(wrapper.findAll(".ef-navigator__name")[1]!.classes()).toContain(
      "is-hidden",
    );
  });

  it("非受控：前后切换，并发出 update:index 与 change", async () => {
    const wrapper = mount(Navigator, { props: { items: zones } });

    await next(wrapper).trigger("click");
    expect(currentName(wrapper).text()).toBe("第七勘探区");
    expect(wrapper.emitted("update:index")).toEqual([[1]]);
    expect(wrapper.emitted("change")).toEqual([[1]]);

    await prev(wrapper).trigger("click");
    expect(currentName(wrapper).text()).toBe("谷地");
    expect(wrapper.emitted("update:index")).toEqual([[1], [0]]);
  });

  it("默认到头时按钮禁用", async () => {
    const wrapper = mount(Navigator, {
      props: { items: zones, defaultIndex: 2 },
    });
    expect(prev(wrapper).attributes("disabled")).toBeUndefined();
    expect(next(wrapper).attributes("disabled")).toBeUndefined();

    await next(wrapper).trigger("click");
    expect(next(wrapper).attributes("disabled")).toBeDefined();
  });

  it("loop：首尾相接", async () => {
    const wrapper = mount(Navigator, { props: { items: zones, loop: true } });
    expect(prev(wrapper).attributes("disabled")).toBeUndefined();

    await prev(wrapper).trigger("click");
    expect(currentName(wrapper).text()).toBe("旧输料口");
    expect(wrapper.text()).toContain("4/4");

    await next(wrapper).trigger("click");
    expect(currentName(wrapper).text()).toBe("谷地");
  });

  it("受控：位置由外面决定", async () => {
    const wrapper = mount(Navigator, {
      props: { items: zones, index: 1 },
    });
    await next(wrapper).trigger("click");
    expect(wrapper.emitted("update:index")).toEqual([[2]]);
    expect(currentName(wrapper).text()).toBe("第七勘探区");

    await wrapper.setProps({ index: 2 });
    expect(currentName(wrapper).text()).toBe("荒原");
  });

  it("只有一项时两个按钮都禁用，开了 loop 也一样", () => {
    const wrapper = mount(Navigator, {
      props: { items: ["谷地"], loop: true },
    });
    expect(prev(wrapper).attributes("disabled")).toBeDefined();
    expect(next(wrapper).attributes("disabled")).toBeDefined();
  });

  it("越界的 index 被夹回范围内", () => {
    const wrapper = mount(Navigator, {
      props: { items: zones, index: 9 },
    });
    expect(currentName(wrapper).text()).toBe("旧输料口");
    expect(wrapper.text()).toContain("4/4");
  });

  it("位置播报与尺寸可以换", () => {
    const wrapper = mount(Navigator, {
      props: {
        items: zones,
        defaultIndex: 1,
        size: "sm",
        positionLabel: (position: number, count: number) =>
          `Item ${position} of ${count}`,
      },
    });
    expect(wrapper.attributes("data-size")).toBe("sm");
    expect(wrapper.text()).toContain("Item 2 of 4");
  });
});
