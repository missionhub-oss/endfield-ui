/*
 * Accordion 的行为测试：标题层级、开合、单选 / 多选、受控、禁用、页内查找。
 */
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";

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

  it("searchable：第一次收起之后，hidden 仍然是 until-found", async () => {
    const wrapper = mount(Accordion, { attachTo: document.body,
      props: { searchable: true },
      slots: accordionSlots(),
    });
    const button = triggerAt(wrapper, 0);
    const panel = wrapper.find('[role="region"]');

    await button.trigger("click");
    await nextTick();
    expect(panel.attributes("hidden")).toBeUndefined();

    await button.trigger("click");
    await nextTick();
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(panel.attributes("hidden")).toBe("until-found");

    /* 第二次开合也不能再丢 */
    await button.trigger("click");
    await nextTick();
    await button.trigger("click");
    await nextTick();
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(panel.attributes("hidden")).toBe("until-found");
  });

  it("#extra 插槽挂载后加上、移除都跟得上", async () => {
    const showExtra = ref(false);
    const Host = defineComponent({
      setup() {
        return () =>
          h(Accordion, null, {
            default: () => [
              h(
                AccordionItem,
                { value: "route", title: "路线" },
                {
                  default: () => "正文",
                  extra: showExtra.value ? () => "3 条" : undefined,
                },
              ),
            ],
          });
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    const extra = () => wrapper.find(".ef-accordion-item__extra");
    /* jsdom 的选择器引擎不把零长度文本节点当空，真实浏览器会；这里直接看有没有可见内容 */
    const isEmpty = () =>
      Array.from(extra().element.childNodes).every(
        (node) =>
          node.nodeType === Node.COMMENT_NODE ||
          (node.nodeType === Node.TEXT_NODE && node.nodeValue === ""),
      );

    expect(extra().exists()).toBe(true);
    expect(extra().text()).toBe("");
    expect(isEmpty()).toBe(true);

    showExtra.value = true;
    await nextTick();
    expect(extra().text()).toContain("3 条");
    expect(isEmpty()).toBe(false);

    showExtra.value = false;
    await nextTick();
    expect(extra().exists()).toBe(true);
    expect(extra().text()).toBe("");
    expect(isEmpty()).toBe(true);
  });

  it("方向键继续冒泡给祖先，焦点不动、也不拦页面滚动", async () => {
    const wrapper = mount(Accordion, { attachTo: document.body, slots: accordionSlots() });
    const first = triggerAt(wrapper, 0);
    const second = triggerAt(wrapper, 1);
    first.element.focus();
    await nextTick();

    const onAncestorKeydown = vi.fn();
    document.addEventListener("keydown", onAncestorKeydown);
    try {
      const event = new KeyboardEvent("keydown", {
        key: "ArrowDown",
        bubbles: true,
        cancelable: true,
      });
      first.element.dispatchEvent(event);

      expect(document.activeElement).toBe(first.element);
      expect(document.activeElement).not.toBe(second.element);
      expect(event.defaultPrevented).toBe(false);
      expect(onAncestorKeydown).toHaveBeenCalledTimes(1);
    } finally {
      document.removeEventListener("keydown", onAncestorKeydown);
    }
  });

  it("切到另一项时，用收起前的当前高度当动画起点", async () => {
    const wrapper = mount(Accordion, { attachTo: document.body,
      props: { defaultValue: ["route"] },
      slots: accordionSlots(),
    });
    const panel = wrapper.find('[role="region"]');
    const el = panel.element as HTMLElement;
    /* 只在收起前的旧状态量到 120；更新后再量会是 0，能证明测量发生在更新前 */
    const rect = vi.spyOn(el, "getBoundingClientRect").mockImplementation(
      () =>
        ({
          height: el.getAttribute("data-state") !== "closed" ? 120 : 0,
          width: 320,
          top: 0,
          left: 0,
          bottom: 120,
          right: 320,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        }) as DOMRect,
    );

    try {
      await triggerAt(wrapper, 1).trigger("click");
      await nextTick();
      await nextTick();
      expect((panel.element as HTMLElement).style.getPropertyValue(
        "--ef-accordion-start-height",
      )).toBe("120px");
    } finally {
      rect.mockRestore();
    }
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

  it("方向键 / Home / End 不阻止默认行为，也不移动焦点", async () => {
    const wrapper = mount(Accordion, { attachTo: document.body, slots: accordionSlots() });
    const first = triggerAt(wrapper, 0);
    const second = triggerAt(wrapper, 1);
    first.element.focus();

    for (const key of [
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "Home",
      "End",
    ]) {
      const event = new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
      });
      first.element.dispatchEvent(event);
      expect(event.defaultPrevented, key).toBe(false);
      expect(document.activeElement, key).toBe(first.element);
      expect(document.activeElement, key).not.toBe(second.element);
    }
  });

  it("空格长按：重复 keydown 不切换，松开时只切换一次", async () => {
    const onUpdate = vi.fn();
    const wrapper = mount(Accordion, { attachTo: document.body,
      props: { "onUpdate:modelValue": onUpdate },
      slots: accordionSlots(),
    });
    const button = triggerAt(wrapper, 0);
    button.element.focus();

    await button.trigger("keydown", { key: " " });
    await button.trigger("keydown", { key: " " });
    await button.trigger("keydown", { key: " " });
    expect(button.attributes("aria-expanded")).toBe("false");
    expect(onUpdate).not.toHaveBeenCalled();

    await button.trigger("keyup", { key: " " });
    await nextTick();
    await nextTick();
    expect(button.attributes("aria-expanded")).toBe("true");
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });

  it("根 disabled：所有标题都禁用，点不开", async () => {
    const onUpdate = vi.fn();
    const wrapper = mount(Accordion, { attachTo: document.body,
      props: { disabled: true, "onUpdate:modelValue": onUpdate },
      slots: accordionSlots(),
    });

    for (const button of wrapper.findAll("button")) {
      expect(button.attributes("aria-disabled")).toBe("true");
    }

    const button = triggerAt(wrapper, 0);
    await button.trigger("click");
    await nextTick();
    expect(button.attributes("aria-expanded")).toBe("false");
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("data 钩子：trigger 的 data-panel-open，item / content 的 data-open", async () => {
    const wrapper = mount(Accordion, { attachTo: document.body,
      props: { defaultValue: ["route"] },
      slots: accordionSlots(),
    });
    await nextTick();

    const items = wrapper.findAll(".ef-accordion-item");
    const openTrigger = triggerAt(wrapper, 0);
    const closedTrigger = triggerAt(wrapper, 1);
    const openContent = wrapper.findAll(".ef-accordion-item__content")[0]!;

    expect(items[0]!.attributes("data-open")).toBe("");
    expect(openTrigger.attributes("data-panel-open")).toBe("");
    expect(openContent.attributes("data-open")).toBe("");
    expect(items[1]!.attributes("data-open")).toBeUndefined();
    expect(closedTrigger.attributes("data-panel-open")).toBeUndefined();

    await openTrigger.trigger("click");
    await nextTick();
    await nextTick();
    expect(items[0]!.attributes("data-open")).toBeUndefined();
    expect(openTrigger.attributes("data-panel-open")).toBeUndefined();
  });

  it("外部程序化收起也从当前高度起算", async () => {
    const wrapper = mount(Accordion, { attachTo: document.body,
      props: { modelValue: ["route"] },
      slots: accordionSlots(),
    });
    await nextTick();

    const content = wrapper.find(".ef-accordion-item__content");
    const el = content.element as HTMLElement;
    el.getBoundingClientRect = () =>
      ({
        height: el.getAttribute("data-state") !== "closed" ? 32 : 0,
      }) as DOMRect;

    await wrapper.setProps({ modelValue: [] });
    await nextTick();

    expect(el.style.getPropertyValue("--ef-accordion-start-height")).toBe("32px");
  });
});
