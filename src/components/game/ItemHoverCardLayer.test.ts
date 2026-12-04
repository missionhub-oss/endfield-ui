/*
 * ItemHoverCardLayer 行为测试：聚焦打开、↓ 进链接、Esc 归位、
 * resolveItem 为空不打开、disabled 关闭。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { defineComponent, nextTick, ref } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import ItemHoverCardLayer from "./ItemHoverCardLayer.vue";
import type { ItemTooltipItem } from "./ItemTooltipCard.vue";

const item: ItemTooltipItem = {
  name: "协议棱柱组",
  rarity: 4,
  iconUrl: "",
  category: "干员培养素材",
  obtainWays: [{ id: "skill", name: "技能提升", href: "#skills" }],
};

const Fixture = defineComponent({
  components: { ItemHoverCardLayer },
  props: { disabled: Boolean, empty: Boolean },
  setup(props) {
    const root = ref<HTMLElement | null>(null);
    const resolveItem = () => (props.empty ? null : item);
    return { root, resolveItem };
  },
  template: `
    <div>
      <div ref="root">
        <button type="button" data-item-tooltip-id="prism">物品</button>
      </div>
      <ItemHoverCardLayer
        :root="root"
        :resolve-item="resolveItem"
        :disabled="disabled"
        :disable-on-mobile="false"
        :open-delay="0"
        :close-delay="0"
      />
    </div>
  `,
});

async function settle() {
  await nextTick();
  await flushPromises();
  await new Promise((resolve) => window.setTimeout(resolve, 20));
  await flushPromises();
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("ItemHoverCardLayer", () => {
  it("聚焦宿主立即打开；↓ 进入第一条链接；Esc 关闭并还焦点", async () => {
    const wrapper = mount(Fixture, { attachTo: document.body });
    const host = document.querySelector<HTMLButtonElement>(
      '[data-item-tooltip-id="prism"]',
    )!;
    host.focus();
    host.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();

    const panel = document.querySelector<HTMLElement>('[role="dialog"]');
    expect(panel).not.toBeNull();
    expect(panel?.getAttribute("aria-label")).toBe("协议棱柱组");
    expect(host.getAttribute("aria-expanded")).toBe("true");

    host.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    const link = document.querySelector<HTMLAnchorElement>('a[href="#skills"]');
    expect(document.activeElement).toBe(link);

    document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await settle();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(host);

    const events = wrapper.findComponent(ItemHoverCardLayer).emitted("openChange");
    expect(events?.at(-1)).toEqual([false, null]);
    wrapper.unmount();
  });

  it("resolveItem 为空时不渲染面板", async () => {
    const wrapper = mount(Fixture, {
      props: { empty: true },
      attachTo: document.body,
    });
    const host = document.querySelector<HTMLButtonElement>("button")!;
    host.focus();
    host.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    wrapper.unmount();
  });

  it("disabled 后关闭，重新启用可再次聚焦打开", async () => {
    const wrapper = mount(Fixture, { attachTo: document.body });
    const host = document.querySelector<HTMLButtonElement>("button")!;
    host.focus();
    host.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();

    await wrapper.setProps({ disabled: true });
    await settle();
    expect(document.querySelector('[role="dialog"]')).toBeNull();

    await wrapper.setProps({ disabled: false });
    host.focus();
    host.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    wrapper.unmount();
  });
});
