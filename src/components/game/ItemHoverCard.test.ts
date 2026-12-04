/*
 * ItemHoverCard 行为测试：单个触发 span、聚焦打开、禁用、
 * 与网格版共享的 openChange 事件。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { h, nextTick } from "vue";
import { afterEach, describe, expect, it } from "vitest";
import ItemHoverCard from "./ItemHoverCard.vue";
import type { ItemTooltipItem } from "./ItemTooltipCard.vue";

const item: ItemTooltipItem = {
  name: "赤铜瓶",
  rarity: 3,
  iconUrl: "",
  obtainWays: [{ name: "灌装机" }],
};

const trigger = () => h("button", { type: "button" }, "赤铜瓶");

async function settle() {
  await flushPromises();
  await new Promise((resolve) => window.setTimeout(resolve, 20));
  await flushPromises();
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("ItemHoverCard", () => {
  it("包住触发元素并带 data-item-tooltip-id", () => {
    const wrapper = mount(ItemHoverCard, {
      props: { item },
      slots: { default: trigger },
    });
    const span = wrapper.get(".ef-item-hover-trigger");
    expect(span.attributes("data-item-tooltip-id")).toBeTruthy();
    expect(span.find("button").exists()).toBe(true);
  });

  it("triggerProps 的类、样式和原生属性落到触发 span", () => {
    const wrapper = mount(ItemHoverCard, {
      props: {
        item,
        triggerProps: {
          class: "custom-trigger",
          className: "legacy-trigger",
          style: { paddingTop: "4px" },
          title: "物品预览",
        },
      },
      slots: { default: trigger },
      attachTo: document.body,
    });
    const span = wrapper.get(".ef-item-hover-trigger");
    expect(span.classes()).toContain("custom-trigger");
    expect(span.classes()).toContain("legacy-trigger");
    expect(span.attributes("title")).toBe("物品预览");
    expect((span.element as HTMLElement).style.paddingTop).toBe("4px");
    wrapper.unmount();
  });

  it("挂载后转发一次初始 openChange(false, null)", async () => {
    const wrapper = mount(ItemHoverCard, {
      props: { item },
      slots: { default: trigger },
    });
    await nextTick();
    await nextTick();
    expect(wrapper.emitted("openChange")?.[0]).toEqual([false, null]);
    wrapper.unmount();
  });

  it("聚焦打开，Esc 关闭", async () => {
    const wrapper = mount(ItemHoverCard, {
      props: { item, disableOnMobile: false, openDelay: 0 },
      slots: { default: trigger },
      attachTo: document.body,
    });
    const button = wrapper.get("button");
    await nextTick();
    await nextTick();
    (button.element as HTMLButtonElement).focus();
    await nextTick();
    await settle();
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();

    document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await settle();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    wrapper.unmount();
  });

  it("disabled 时聚焦不打开", async () => {
    const wrapper = mount(ItemHoverCard, {
      props: { item, disabled: true, disableOnMobile: false, openDelay: 0 },
      slots: { default: trigger },
      attachTo: document.body,
    });
    const button = wrapper.get("button");
    (button.element as HTMLButtonElement).focus();
    await settle();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    wrapper.unmount();
  });
});
