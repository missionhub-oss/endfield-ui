/*
 * Accordion 的行为测试：标题层级、开合、单选 / 多选、受控、禁用、页内查找。
 */
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";

enableAutoUnmount(afterEach);
import Accordion from "./Accordion.vue";
import AccordionItem from "./AccordionItem.vue";

function accordionSlots() {
  return {
    default: () => [
      h(
        AccordionItem,
        { value: "route", title: "怎么改派路线" },
        { default: () => "在调度台里选中批次，再选新的目的站。" },
      ),
      h(
        AccordionItem,
        { value: "delay", title: "延误了怎么办", extra: "3 条" },
        { default: () => "延误超过两小时的批次会自动上报。" },
      ),
      h(
        AccordionItem,
        { value: "archive", title: "归档之后还能看吗", disabled: true },
        { default: () => "可以，在档案里。" },
      ),
    ],
  };
}

function triggerAt(wrapper: ReturnType<typeof mount>, index: number) {
  const buttons = wrapper.findAll("button");
  const button = buttons[index];
  if (!button) throw new Error(`没有第 ${index} 个标题按钮`);
  return button;
}

describe("Accordion", () => {
  it("每一节的标题是一个标题元素里的按钮，默认都收着", () => {
    const wrapper = mount(Accordion, { attachTo: document.body, slots: accordionSlots() });
    const headings = wrapper.findAll("h3");
    expect(headings).toHaveLength(3);
    expect(headings[0]!.find("button").exists()).toBe(true);

    for (const button of wrapper.findAll("button")) {
      expect(button.attributes("aria-expanded")).toBe("false");
    }
    expect(wrapper.text()).not.toContain("在调度台里选中批次");
  });

  it("level 换标题的层级", () => {
    const wrapper = mount(Accordion, { attachTo: document.body,
      props: { level: 4 },
      slots: accordionSlots(),
    });
    expect(wrapper.findAll("h4")).toHaveLength(3);
  });

  it("点标题展开：内容出现，按钮报告展开并指向内容区", async () => {
    const wrapper = mount(Accordion, { attachTo: document.body, slots: accordionSlots() });
    const button = triggerAt(wrapper, 0);
    await button.trigger("click");
    await nextTick();

    expect(button.attributes("aria-expanded")).toBe("true");
    const panel = wrapper.find('[role="region"]');
    expect(panel.text()).toContain("在调度台里选中批次");
    expect(button.attributes("aria-controls")).toBe(panel.attributes("id"));
  });

  it("默认只开一个：开了这个，那个就收起来；再点一次可以收起", async () => {
    const onUpdate = vi.fn();
    const wrapper = mount(Accordion, { attachTo: document.body,
      props: {
        defaultValue: ["route"],
        "onUpdate:modelValue": onUpdate,
      },
      slots: accordionSlots(),
    });
    expect(triggerAt(wrapper, 0).attributes("aria-expanded")).toBe("true");

    await triggerAt(wrapper, 1).trigger("click");
    await nextTick();
    await nextTick();
    expect(onUpdate).toHaveBeenLastCalledWith(["delay"]);
    expect(triggerAt(wrapper, 1).attributes("aria-expanded")).toBe("true");
    expect(triggerAt(wrapper, 0).attributes("aria-expanded")).toBe("false");

    await triggerAt(wrapper, 1).trigger("click");
    await nextTick();
    await nextTick();
    expect(onUpdate).toHaveBeenLastCalledWith([]);
    expect(triggerAt(wrapper, 1).attributes("aria-expanded")).toBe("false");
  });

  it("multiple：可以同时开几个", async () => {
    const onUpdate = vi.fn();
    const wrapper = mount(Accordion, { attachTo: document.body,
      props: {
        multiple: true,
        defaultValue: ["route"],
        "onUpdate:modelValue": onUpdate,
      },
      slots: accordionSlots(),
    });
    await triggerAt(wrapper, 1).trigger("click");
    await nextTick();
    await nextTick();

    expect(onUpdate).toHaveBeenLastCalledWith(["route", "delay"]);
    expect(triggerAt(wrapper, 0).attributes("aria-expanded")).toBe("true");
    expect(triggerAt(wrapper, 1).attributes("aria-expanded")).toBe("true");
  });

  it("受控：展开哪几项由外面决定", async () => {
    const onUpdate = vi.fn();
    const wrapper = mount(Accordion, { attachTo: document.body,
      props: {
        modelValue: ["delay"],
        "onUpdate:modelValue": onUpdate,
      },
      slots: accordionSlots(),
    });
    await triggerAt(wrapper, 0).trigger("click");
    await nextTick();
    await nextTick();

    expect(onUpdate).toHaveBeenLastCalledWith(["route"]);
    /* 外面没改，就还是原来那一项开着 */
    expect(triggerAt(wrapper, 0).attributes("aria-expanded")).toBe("false");
    expect(triggerAt(wrapper, 1).attributes("aria-expanded")).toBe("true");

    await wrapper.setProps({ modelValue: ["route"] });
    await nextTick();
    expect(triggerAt(wrapper, 0).attributes("aria-expanded")).toBe("true");
  });

  it("键盘：回车和空格开合", async () => {
    const wrapper = mount(Accordion, { attachTo: document.body, slots: accordionSlots() });
    const button = triggerAt(wrapper, 0);
    button.element.focus();
    await nextTick();

    await button.trigger("keydown", { key: "Enter" });
    await nextTick();
    expect(button.attributes("aria-expanded")).toBe("true");

    await button.trigger("keyup", { key: " " });
    await nextTick();
    await nextTick();
    expect(button.attributes("aria-expanded")).toBe("false");
  });

  it("方向键不在标题之间移动焦点", async () => {
    const wrapper = mount(Accordion, { attachTo: document.body, slots: accordionSlots() });
    const first = triggerAt(wrapper, 0);
    const second = triggerAt(wrapper, 1);
    first.element.focus();
    await nextTick();

    await first.trigger("keydown", { key: "ArrowDown" });
    /* 参考不用方向键在标题之间走：焦点留在原处，页面才能正常滚动 */
    expect(document.activeElement).toBe(first.element);
    expect(document.activeElement).not.toBe(second.element);
  });

  it("禁用的一节点不开；它仍然能被聚焦，读屏读得到", async () => {
    const wrapper = mount(Accordion, { attachTo: document.body, slots: accordionSlots() });
    const button = triggerAt(wrapper, 2);
    expect(button.attributes("aria-disabled")).toBe("true");
    expect(button.attributes("disabled")).toBeUndefined();

    button.element.focus();
    expect(document.activeElement).toBe(button.element);

    await button.trigger("click");
    await nextTick();
    expect(button.attributes("aria-expanded")).toBe("false");
  });

  it("extra 在按钮里，记号是装饰", () => {
    const wrapper = mount(Accordion, { attachTo: document.body, slots: accordionSlots() });
    const button = triggerAt(wrapper, 1);
    expect(button.text()).toContain("3 条");
    expect(button.find("[aria-hidden='true'] svg").exists()).toBe(true);
  });

  it("searchable：收起的内容留在页面里，等页内查找去找", () => {
    const wrapper = mount(Accordion, { attachTo: document.body,
      props: { searchable: true },
      slots: accordionSlots(),
    });
    const hidden = wrapper.find('[hidden="until-found"]');
    expect(hidden.exists()).toBe(true);
    expect(hidden.text()).toContain("在调度台里选中批次");
  });

  it("两档尺寸", () => {
    const wrapper = mount(Accordion, { attachTo: document.body, slots: accordionSlots() });
    expect(triggerAt(wrapper, 0).classes()).toContain(
      "ef-accordion-item__trigger--md",
    );

    const small = mount(Accordion, { attachTo: document.body,
      props: { size: "sm" },
      slots: accordionSlots(),
    });
    expect(triggerAt(small, 0).classes()).toContain(
      "ef-accordion-item__trigger--sm",
    );
  });
});
