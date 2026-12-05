/*
 * ItemHoverCard 行为测试：单个触发 span、聚焦打开、禁用、
 * 子元素禁用/ARIA 恢复、Tab 接力、弹窗内 Esc、点击外部，
 * 与网格版共享的 openChange 事件。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { compileStyle } from "vue/compiler-sfc";
import { defineComponent, defineCustomElement, h, nextTick } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import AnimatedDialog from "./AnimatedDialog.vue";
import ItemHoverCard from "./ItemHoverCard.vue";
import type { ItemTooltipItem } from "./ItemTooltipCard.vue";
import source from "./ItemHoverCard.vue?raw";

/* css:false 时样式不进 jsdom；触发 span 的级联契约直接按编译结果检查特异性 */
const style = source.slice(
  source.indexOf(">", source.indexOf("<style")) + 1,
  source.lastIndexOf("</style>"),
);

const item: ItemTooltipItem = {
  name: "赤铜瓶",
  rarity: 3,
  iconUrl: "",
  obtainWays: [{ id: "refine", name: "灌装机", href: "#refine" }],
};

const trigger = () => h("button", { type: "button" }, "赤铜瓶");

async function settle(ms = 20) {
  await flushPromises();
  await new Promise((resolve) => window.setTimeout(resolve, ms));
  await flushPromises();
  await nextTick();
}

function panel() {
  return document.querySelector<HTMLElement>('[role="dialog"]');
}

function pointer(node: Element, type: string) {
  const event = new MouseEvent(type, { bubbles: true });
  Object.defineProperty(event, "pointerType", { value: "mouse" });
  node.dispatchEvent(event);
}

const TabFixture = defineComponent({
  components: { ItemHoverCard },
  props: { item: { type: Object, required: true } },
  template: `
    <div>
      <ItemHoverCard :item="item" :disable-on-mobile="false" :open-delay="0">
        <button type="button" class="trigger">物品</button>
      </ItemHoverCard>
      <button type="button" class="after">后面的按钮</button>
    </div>
  `,
});

const DialogFixture = defineComponent({
  components: { AnimatedDialog, ItemHoverCard },
  props: { item: { type: Object, required: true } },
  template: `
    <AnimatedDialog title="物品列表">
      <template #trigger><button type="button" class="open">打开列表</button></template>
      <ItemHoverCard :item="item" :disable-on-mobile="false" :open-delay="0">
        <button type="button" class="trigger">物品</button>
      </ItemHoverCard>
    </AnimatedDialog>
  `,
});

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

  it("触发 span 的基础布局编译成 0 特异性，消费方普通类可覆盖", () => {
    const result = compileStyle({
      source: style,
      filename: "ItemHoverCard.vue",
      id: "data-v-test",
      scoped: true,
    });
    /* :where(.ef-item-hover-trigger) 编译后只剩 :where(...[data-v])，类与属性都在 :where 内 */
    expect(result.code).toContain(":where(.ef-item-hover-trigger[data-v-test])");
    /* 选择器里没有落在 :where 外的类/属性，才不会被 0,2,0 的默认值压住 */
    expect(result.code).not.toContain(".ef-item-hover-trigger[data-v-test] {");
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

  it("Esc 关闭后恢复触发按钮原有的 aria-controls / aria-haspopup", async () => {
    const wrapper = mount(ItemHoverCard, {
      props: { item, disableOnMobile: false, openDelay: 0 },
      slots: {
        default: () =>
          h(
            "button",
            {
              type: "button",
              "aria-controls": "existing",
              "aria-haspopup": "menu",
            },
            "原触发器",
          ),
      },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();
    const button = wrapper.get("button");
    (button.element as HTMLButtonElement).focus();
    await settle();

    const card = panel()!;
    expect(card).not.toBeNull();
    expect(button.attributes("aria-expanded")).toBe("true");
    expect(button.attributes("aria-controls")).toBe(card.id);

    button.element.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
    );
    const link = document.querySelector<HTMLAnchorElement>('a[href="#refine"]');
    expect(document.activeElement).toBe(link);

    document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await settle();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(button.element);
    expect(button.attributes("aria-controls")).toBe("existing");
    expect(button.attributes("aria-haspopup")).toBe("menu");
    expect(button.attributes("aria-expanded")).toBeUndefined();
    wrapper.unmount();
  });

  it("宿主容器里的触发子元素被禁用后关闭面板，焦点交给下一个子元素", async () => {
    const wrapper = mount(ItemHoverCard, {
      props: { item, disableOnMobile: false, openDelay: 0 },
      slots: {
        default: () => [
          h("button", { type: "button", class: "first" }, "第一个"),
          h("button", { type: "button", class: "second" }, "第二个"),
        ],
      },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();
    const first = wrapper.get(".first").element as HTMLButtonElement;
    const second = wrapper.get(".second").element as HTMLButtonElement;

    first.focus();
    await settle();
    expect(panel()).not.toBeNull();
    expect(first.getAttribute("aria-expanded")).toBe("true");

    first.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
    );
    expect(document.activeElement).toBe(
      document.querySelector('a[href="#refine"]'),
    );

    first.disabled = true;
    await settle(40);

    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(second);
    expect(first.getAttribute("aria-expanded")).toBeNull();
    expect(first.getAttribute("aria-controls")).toBeNull();
    wrapper.unmount();
  });

  it("待开期间子元素被禁用，延迟结束也不会弹出", async () => {
    const wrapper = mount(ItemHoverCard, {
      props: { item, disableOnMobile: false, openDelay: 80, closeDelay: 0 },
      slots: {
        default: () => [
          h("button", { type: "button", class: "first" }, "第一个"),
          h("button", { type: "button", class: "second" }, "第二个"),
        ],
      },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();
    const first = wrapper.get(".first").element as HTMLButtonElement;

    pointer(first, "pointerover");
    await settle(20);
    first.disabled = true;
    await settle(100);

    expect(panel()).toBeNull();
    wrapper.unmount();
  });

  it("Tab 接力位把焦点送进面板，面板末尾交回宿主之后的控件", async () => {
    const wrapper = mount(TabFixture, {
      props: { item },
      attachTo: document.body,
    });
    await nextTick();
    const triggerButton = document.querySelector<HTMLButtonElement>(".trigger")!;
    triggerButton.focus();
    await settle();

    const link = document.querySelector<HTMLAnchorElement>('a[href="#refine"]')!;
    expect(link.getAttribute("tabindex")).toBeNull();

    const lead = document.querySelector<HTMLElement>(
      '[data-item-hover-guard="lead"]',
    )!;
    expect(lead.previousElementSibling).toBe(
      triggerButton.closest(".ef-item-hover-trigger"),
    );
    lead.focus();
    expect(document.activeElement).toBe(link);

    const end = document.querySelector<HTMLElement>(
      '[data-item-hover-guard="end"]',
    )!;
    end.focus();
    await settle();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(
      document.querySelector<HTMLButtonElement>(".after"),
    );
    wrapper.unmount();
  });

  it("点击面板外的空白立即关闭", async () => {
    const wrapper = mount(ItemHoverCard, {
      props: { item, disableOnMobile: false, openDelay: 0, closeDelay: 500 },
      slots: { default: trigger },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();
    const button = wrapper.get("button");
    (button.element as HTMLButtonElement).focus();
    await settle();
    expect(panel()).not.toBeNull();

    document.body.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    await settle();

    expect(panel()).toBeNull();
    wrapper.unmount();
  });

  it("弹窗内按一次 Esc 只关预览，弹窗和触发按钮焦点保留", async () => {
    const wrapper = mount(DialogFixture, {
      props: { item },
      attachTo: document.body,
    });
    await nextTick();
    const openButton = document.querySelector<HTMLButtonElement>(".open")!;
    openButton.click();
    await settle(60);

    const dialog = document.querySelector<HTMLElement>(".ef-animated-dialog");
    expect(dialog).not.toBeNull();

    const triggerButton = document.querySelector<HTMLButtonElement>(".trigger")!;
    triggerButton.focus();
    await settle();
    const card = document.querySelector<HTMLElement>("[data-item-tooltip-panel]");
    expect(card).not.toBeNull();
    expect(card?.closest(".ef-animated-dialog")).toBe(dialog);

    triggerButton.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
    );
    const link = document.querySelector<HTMLAnchorElement>('a[href="#refine"]');
    expect(document.activeElement).toBe(link);

    document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await settle();

    expect(document.querySelector("[data-item-tooltip-panel]")).toBeNull();
    expect(document.querySelector(".ef-animated-dialog")).not.toBeNull();
    expect(document.activeElement).toBe(triggerButton);
    wrapper.unmount();
  });

  it("className 落在面板、style 落在实际定位容器", async () => {
    const wrapper = mount(ItemHoverCard, {
      props: {
        item,
        className: "custom-panel",
        style: { width: "200px" },
        disableOnMobile: false,
        openDelay: 0,
      },
      slots: { default: trigger },
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();
    (wrapper.get("button").element as HTMLButtonElement).focus();
    await settle();

    const card = panel()!;
    expect(card.classList.contains("ef-item-hover-panel")).toBe(true);
    expect(card.classList.contains("custom-panel")).toBe(true);

    const positioner = card.closest<HTMLElement>(".ef-item-hover-positioner");
    expect(positioner).not.toBeNull();
    expect(positioner).not.toBe(card);
    expect(positioner?.style.width).toBe("200px");
    wrapper.unmount();
  });

  it("局部主题带到 Portal 后的面板上", async () => {
    const wrapper = mount(
      defineComponent({
        components: { ItemHoverCard },
        props: { item: { type: Object, required: true } },
        template: `
          <div data-theme="dark" data-choice="diamond">
            <ItemHoverCard :item="item" :disable-on-mobile="false" :open-delay="0">
              <button type="button">暗色带里的物品</button>
            </ItemHoverCard>
          </div>
        `,
      }),
      { props: { item }, attachTo: document.body },
    );
    await nextTick();
    (wrapper.get("button").element as HTMLButtonElement).focus();
    await settle();

    const card = panel();
    expect(card).not.toBeNull();
    expect(card?.closest('[data-theme="dark"]')).not.toBeNull();
    expect(card?.closest('[data-choice="diamond"]')).not.toBeNull();
    wrapper.unmount();
  });

  it("原生自定义元素静态 light DOM 能聚焦打开面板", async () => {
    /* 每个自定义元素实例独立应用；固定 idPrefix 让告警稳定、可断言 */
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const tag = "ef-item-hover-card-test";
    if (!customElements.get(tag)) {
      customElements.define(
        tag,
        defineCustomElement(ItemHoverCard as never, {
          shadowRoot: false,
          configureApp(app) {
            app.config.idPrefix = "ef-native-test";
          },
        }),
      );
    }
    const host = document.createElement(tag) as HTMLElement & {
      item: ItemTooltipItem;
      disableOnMobile: boolean;
      openDelay: number;
    };
    host.item = item;
    host.disableOnMobile = false;
    host.openDelay = 0;

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "原生触发";
    host.append(button);
    document.body.append(host);
    await nextTick();
    await nextTick();

    const span = host.querySelector<HTMLElement>(".ef-item-hover-trigger");
    expect(span).not.toBeNull();
    expect(span?.contains(button)).toBe(true);

    button.focus();
    await settle();
    const card = document.querySelector<HTMLElement>("[data-item-tooltip-panel]");
    expect(card).not.toBeNull();
    expect(card?.getAttribute("aria-label")).toBe(item.name);

    host.remove();
    await nextTick();
    warn.mockRestore();
  });
});
