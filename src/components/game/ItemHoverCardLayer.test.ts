/*
 * ItemHoverCardLayer 行为测试：聚焦打开、↓ 进链接、Esc 归位、
 * resolveItem 为空不打开、disabled 关闭，以及待开/待关时序、
 * 面板往返、滚动取消、子元素禁用、ARIA 恢复、Tab 接力、
 * 根范围/rootRef、Portal 主题和初始 openChange。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { computed, defineComponent, h, nextTick, ref } from "vue";
import { afterEach, describe, expect, it } from "vitest";
import ItemHoverCardLayer from "./ItemHoverCardLayer.vue";
import type { ItemTooltipItem } from "./ItemTooltipCard.vue";

const item: ItemTooltipItem = {
  name: "协议棱柱组",
  rarity: 4,
  iconUrl: "",
  category: "干员培养素材",
  obtainWays: [{ id: "skill", name: "技能提升", href: "#skills" }],
};

const noLinkItem: ItemTooltipItem = {
  ...item,
  obtainWays: [{ id: "refine", name: "精炼炉" }],
};

const Fixture = defineComponent({
  components: { ItemHoverCardLayer },
  props: {
    disabled: Boolean,
    empty: Boolean,
    openDelay: { type: Number, default: 0 },
    closeDelay: { type: Number, default: 0 },
    panelClass: { type: String, default: undefined },
    panelStyle: { type: Object, default: undefined },
    width: { type: [Number, String], default: 320 },
    theme: { type: String, default: undefined },
    choice: { type: String, default: undefined },
  },
  setup(props) {
    const root = ref<HTMLElement | null>(null);
    const resolveItem = () => (props.empty ? null : item);
    return { root, resolveItem };
  },
  template: `
    <div :data-theme="theme" :data-choice="choice">
      <div ref="root">
        <button type="button" data-item-tooltip-id="prism">物品</button>
      </div>
      <ItemHoverCardLayer
        :root-ref="root"
        :resolve-item="resolveItem"
        :disabled="disabled"
        :disable-on-mobile="false"
        :open-delay="openDelay"
        :close-delay="closeDelay"
        :class-name="panelClass"
        :style="panelStyle"
        :width="width"
      />
    </div>
  `,
});

const TwoButtonFixture = defineComponent({
  components: { ItemHoverCardLayer },
  setup() {
    const root = ref<HTMLElement | null>(null);
    const resolveItem = () => item;
    return { root, resolveItem };
  },
  template: `
    <div>
      <div ref="root">
        <button type="button" data-item-tooltip-id="prism">第一个</button>
        <button type="button">第二个</button>
      </div>
      <ItemHoverCardLayer
        :root-ref="root"
        :resolve-item="resolveItem"
        :disable-on-mobile="false"
        :open-delay="0"
        :close-delay="0"
      />
    </div>
  `,
});

/* 宿主是容器，内部两个子按钮：对齐参考测试的“容器 + 子元素禁用”路径 */
const ChildHostFixture = defineComponent({
  components: { ItemHoverCardLayer },
  props: { openDelay: { type: Number, default: 0 } },
  setup() {
    const root = ref<HTMLElement | null>(null);
    const resolveItem = () => item;
    return { root, resolveItem };
  },
  template: `
    <div>
      <div ref="root">
        <div data-item-tooltip-id="prism">
          <button type="button" class="first">第一个</button>
          <button type="button" class="second">第二个</button>
        </div>
      </div>
      <ItemHoverCardLayer
        :root-ref="root"
        :resolve-item="resolveItem"
        :disable-on-mobile="false"
        :open-delay="openDelay"
        :close-delay="0"
      />
    </div>
  `,
});

/* 稳定的解析函数 + 外部缓存：模拟网格层只改缓存、不换函数引用的刷新 */
const StableResolveFixture = defineComponent({
  components: { ItemHoverCardLayer },
  setup(_, { expose }) {
    const root = ref<HTMLElement | null>(null);
    const cache = { rarity: 2 };
    const resolve = () => ({ ...item, rarity: cache.rarity });
    expose({
      bump: () => {
        cache.rarity = 5;
      },
    });
    return { root, resolve };
  },
  template: `
    <div>
      <div ref="root">
        <button type="button" data-item-tooltip-id="prism">稳定解析</button>
      </div>
      <ItemHoverCardLayer
        :root-ref="root"
        :resolve-item="resolve"
        :disable-on-mobile="false"
        :open-delay="0"
        :close-delay="0"
      />
    </div>
  `,
});

const NoLinkFixture = defineComponent({
  components: { ItemHoverCardLayer },
  setup() {
    const root = ref<HTMLElement | null>(null);
    const resolveItem = () => noLinkItem;
    return { root, resolveItem };
  },
  template: `
    <div>
      <div ref="root">
        <button type="button" data-item-tooltip-id="prism">无链接物品</button>
      </div>
      <ItemHoverCardLayer
        :root-ref="root"
        :resolve-item="resolveItem"
        :disable-on-mobile="false"
        :open-delay="0"
        :close-delay="0"
      />
    </div>
  `,
});

const TwoHostFixture = defineComponent({
  components: { ItemHoverCardLayer },
  props: { resolve: { type: Function, required: true } },
  setup(props) {
    const root = ref<HTMLElement | null>(null);
    return { root, resolve: props.resolve };
  },
  template: `
    <div>
      <div ref="root">
        <button type="button" data-item-tooltip-id="A">物品 A</button>
        <button type="button" data-item-tooltip-id="B">物品 B</button>
      </div>
      <ItemHoverCardLayer
        :root-ref="root"
        :resolve-item="resolve"
        :disable-on-mobile="false"
        :open-delay="80"
        :close-delay="0"
      />
    </div>
  `,
});

const ChildFocusFixture = defineComponent({
  components: { ItemHoverCardLayer },
  props: { refresh: { type: Number, default: 0 } },
  setup(props) {
    const root = ref<HTMLElement | null>(null);
    /* 每次刷新换一个新的解析函数，模拟 ItemHoverCard 的 item 变化 */
    const resolveItem = computed(() => {
      const name = props.refresh ? "刷新后的物品" : item.name;
      return (_id: string) => ({ ...item, name });
    });
    return { root, resolveItem };
  },
  template: `
    <div>
      <div ref="root">
        <div data-item-tooltip-id="prism">
          <button type="button">子按钮</button>
        </div>
      </div>
      <ItemHoverCardLayer
        :root-ref="root"
        :resolve-item="resolveItem"
        :disable-on-mobile="false"
        :open-delay="0"
        :close-delay="0"
      />
    </div>
  `,
});

const RootRefFixture = defineComponent({
  setup(_, { expose }) {
    const root = ref<HTMLElement | Document | null>(null);
    const container = ref<HTMLElement | null>(null);
    const resolveItem = (id: string) => (id === "inside" ? item : null);
    expose({
      bindRoot: () => {
        root.value = container.value;
      },
    });
    return () =>
      h("div", [
        h("div", { ref: container }, [
          h(
            "button",
            { type: "button", "data-item-tooltip-id": "inside" },
            "根内",
          ),
        ]),
        h(
          "button",
          { type: "button", "data-item-tooltip-id": "outside" },
          "根外",
        ),
        h(ItemHoverCardLayer, {
          rootRef: root,
          resolveItem,
          disableOnMobile: false,
          openDelay: 0,
          closeDelay: 0,
        }),
      ]);
  },
});

async function settle(ms = 30) {
  await nextTick();
  await flushPromises();
  await new Promise((resolve) => window.setTimeout(resolve, ms));
  await flushPromises();
  await nextTick();
}

function pointer(
  node: Element,
  type: string,
  relatedTarget: Element | null = null,
) {
  const event = new MouseEvent(type, { bubbles: true, relatedTarget });
  Object.defineProperty(event, "pointerType", { value: "mouse" });
  node.dispatchEvent(event);
}

function panel() {
  return document.querySelector<HTMLElement>('[role="dialog"]');
}

afterEach(async () => {
  /* 先让上一轮关闭的卸载跑完，直接清 body 会把 Teleport 的锚点拔掉 */
  await nextTick();
  await flushPromises();
  document.body.innerHTML = "";
});

describe("ItemHoverCardLayer", () => {
  it("聚焦宿主立即打开；↓ 进入第一条链接；Esc 关闭并还焦点", async () => {
    const wrapper = mount(Fixture, { attachTo: document.body });
    /* root 模板 ref 要等挂载后的 patch 才落到 prop 上 */
    await nextTick();
    const host = document.querySelector<HTMLButtonElement>(
      '[data-item-tooltip-id="prism"]',
    )!;
    host.focus();
    host.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();

    const card = panel();
    expect(card).not.toBeNull();
    expect(card?.getAttribute("aria-label")).toBe("协议棱柱组");
    expect(host.getAttribute("aria-expanded")).toBe("true");

    host.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    const link = document.querySelector<HTMLAnchorElement>('a[href="#skills"]');
    expect(document.activeElement).toBe(link);

    document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await settle();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(host);
    expect(host.getAttribute("aria-expanded")).toBeNull();
    expect(host.getAttribute("aria-controls")).toBeNull();
    expect(host.getAttribute("aria-haspopup")).toBeNull();

    const events = wrapper.findComponent(ItemHoverCardLayer).emitted("openChange");
    expect(events?.at(-1)).toEqual([false, null]);
    wrapper.unmount();
  });

  it("resolveItem 为空时不渲染面板", async () => {
    const wrapper = mount(Fixture, {
      props: { empty: true },
      attachTo: document.body,
    });
    await nextTick();
    const host = document.querySelector<HTMLButtonElement>("button")!;
    host.focus();
    host.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(panel()).toBeNull();
    wrapper.unmount();
  });

  it("disabled 后关闭，重新启用可再次聚焦打开", async () => {
    const wrapper = mount(Fixture, { attachTo: document.body });
    await nextTick();
    const host = document.querySelector<HTMLButtonElement>("button")!;
    host.focus();
    host.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(panel()).not.toBeNull();

    await wrapper.setProps({ disabled: true });
    await settle();
    expect(panel()).toBeNull();

    await wrapper.setProps({ disabled: false });
    host.focus();
    host.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(panel()).not.toBeNull();
    wrapper.unmount();
  });

  it("待开期间移出宿主，180ms 后不会先弹再收", async () => {
    const wrapper = mount(Fixture, {
      props: { openDelay: 80, closeDelay: 200 },
      attachTo: document.body,
    });
    await nextTick();
    const host = document.querySelector<HTMLButtonElement>("button")!;

    pointer(host, "pointerover");
    await settle(30);
    pointer(host, "pointerout");
    await settle(100);

    expect(panel()).toBeNull();
    wrapper.unmount();
  });

  it("从面板穿过间隙回到宿主，待关取消并保持打开", async () => {
    const wrapper = mount(Fixture, {
      props: { openDelay: 0, closeDelay: 120 },
      attachTo: document.body,
    });
    await nextTick();
    const host = document.querySelector<HTMLButtonElement>("button")!;

    pointer(host, "pointerover");
    await settle();
    expect(panel()).not.toBeNull();

    pointer(host, "pointerout", document.body);
    await settle(20);
    pointer(host, "pointerover");
    pointer(panel()!, "pointerover");
    await settle(160);

    expect(panel()).not.toBeNull();
    wrapper.unmount();
  });

  it("待开期间页面滚动会取消打开", async () => {
    const wrapper = mount(Fixture, {
      props: { openDelay: 80, closeDelay: 0 },
      attachTo: document.body,
    });
    await nextTick();
    const host = document.querySelector<HTMLButtonElement>("button")!;

    pointer(host, "pointerover");
    await settle(20);
    host.parentElement!.dispatchEvent(new Event("scroll"));
    await settle(100);

    expect(panel()).toBeNull();
    wrapper.unmount();
  });

  it("宿主容器内的聚焦子元素被禁用会关闭面板并把焦点交给下一个子元素", async () => {
    const wrapper = mount(ChildHostFixture, { attachTo: document.body });
    await nextTick();
    const [first, second] = Array.from(
      document.querySelectorAll<HTMLButtonElement>(".first, .second"),
    );

    first!.focus();
    first!.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(panel()).not.toBeNull();
    expect(first!.getAttribute("aria-expanded")).toBe("true");

    first!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
    );
    expect(document.activeElement).toBe(
      document.querySelector('a[href="#skills"]'),
    );

    first!.disabled = true;
    await settle(40);

    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(second);
    expect(first!.getAttribute("aria-expanded")).toBeNull();
    expect(first!.getAttribute("aria-controls")).toBeNull();
    wrapper.unmount();
  });

  it("宿主子元素被设为 inert 或 aria-disabled 也会关闭面板", async () => {
    for (const name of ["inert", "aria-disabled"] as const) {
      const wrapper = mount(ChildHostFixture, { attachTo: document.body });
      await nextTick();
      const first = document.querySelector<HTMLButtonElement>(".first")!;
      first.focus();
      first.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
      await settle();
      expect(panel()).not.toBeNull();

      first.setAttribute(name, name === "inert" ? "" : "true");
      await settle(40);

      expect(panel()).toBeNull();
      expect(first.getAttribute("aria-expanded")).toBeNull();
      wrapper.unmount();
    }
  });

  it("待开期间子元素被禁用，延迟结束也不会弹出", async () => {
    const wrapper = mount(ChildHostFixture, {
      props: { openDelay: 80 },
      attachTo: document.body,
    });
    await nextTick();
    const first = document.querySelector<HTMLButtonElement>(".first")!;

    pointer(first, "pointerover");
    await settle(20);
    first.disabled = true;
    await settle(100);

    expect(panel()).toBeNull();
    wrapper.unmount();
  });

  it("宿主被移出 root 或从文档移除后立即收起", async () => {
    for (const detach of ["root", "document"] as const) {
      const wrapper = mount(ChildHostFixture, { attachTo: document.body });
      await nextTick();
      /* 只看本次挂载的根，避免上一轮移到 body 的宿主被误取 */
      const mounted = wrapper.element as HTMLElement;
      const host = mounted.querySelector<HTMLElement>(
        '[data-item-tooltip-id="prism"]',
      )!;
      const first = mounted.querySelector<HTMLButtonElement>(".first")!;
      first.focus();
      first.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
      await settle();
      expect(panel()).not.toBeNull();

      if (detach === "root") document.body.appendChild(host);
      else host.remove();
      await settle(40);

      expect(panel()).toBeNull();
      host.remove();
      wrapper.unmount();
    }
  });

  it("切到新宿主时立即恢复旧宿主 ARIA，新宿主打开后再写", async () => {
    const resolve = (id: string) => ({ ...item, name: `物品 ${id}` });
    const wrapper = mount(TwoHostFixture, {
      props: { resolve },
      attachTo: document.body,
    });
    await nextTick();
    const [a, b] = Array.from(
      document.querySelectorAll<HTMLButtonElement>("[data-item-tooltip-id]"),
    );

    a!.focus();
    a!.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(panel()?.getAttribute("aria-label")).toBe("物品 A");
    expect(a!.getAttribute("aria-expanded")).toBe("true");
    expect(a!.getAttribute("aria-controls")).toBe(panel()!.id);

    pointer(b!, "pointerover");
    expect(a!.getAttribute("aria-expanded")).toBeNull();
    expect(a!.getAttribute("aria-controls")).toBeNull();

    await settle(120);
    expect(panel()?.getAttribute("aria-label")).toBe("物品 B");
    expect(b!.getAttribute("aria-expanded")).toBe("true");
    wrapper.unmount();
  });

  it("className 落在面板上；style.width 覆盖 width", async () => {
    const wrapper = mount(Fixture, {
      props: {
        panelClass: "custom-panel",
        panelStyle: { width: "200px" },
        width: 240,
      },
      attachTo: document.body,
    });
    await nextTick();
    const host = document.querySelector<HTMLButtonElement>("button")!;
    host.focus();
    host.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();

    const card = panel()!;
    expect(card.classList.contains("ef-item-hover-panel")).toBe(true);
    expect(card.classList.contains("ef-item-hover-content")).toBe(true);
    expect(card.classList.contains("custom-panel")).toBe(true);

    /* 宽度写在实际定位容器上；style 不再重复落到面板 */
    const positioner = card.closest<HTMLElement>(
      ".ef-item-hover-positioner",
    )!;
    expect(positioner).not.toBe(card);
    expect(positioner.style.width).toBe("200px");
    expect(card.style.width).toBe("");
    wrapper.unmount();
  });

  it("面板与参考 Popup 同层带 data-state / data-side / data-item-tooltip-panel", async () => {
    const wrapper = mount(Fixture, { attachTo: document.body });
    await nextTick();
    const host = document.querySelector<HTMLButtonElement>("button")!;
    host.focus();
    host.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();

    const card = panel()!;
    expect(card.hasAttribute("data-item-tooltip-panel")).toBe(true);
    expect(card.dataset.state).toBe("open");
    expect(card.dataset.side).toBe("right");
    expect(card.dataset.align).toBe("start");
    wrapper.unmount();
  });

  it("点击/触摸面板外部立即关闭，不等 closeDelay", async () => {
    const wrapper = mount(Fixture, {
      props: { openDelay: 0, closeDelay: 500 },
      attachTo: document.body,
    });
    await nextTick();
    const host = document.querySelector<HTMLButtonElement>("button")!;
    host.focus();
    host.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(panel()).not.toBeNull();

    document.body.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    await settle();

    expect(panel()).toBeNull();
    wrapper.unmount();
  });

  it("resize 会关闭面板", async () => {
    const wrapper = mount(Fixture, { attachTo: document.body });
    await nextTick();
    const host = document.querySelector<HTMLButtonElement>("button")!;
    host.focus();
    host.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(panel()).not.toBeNull();

    window.dispatchEvent(new Event("resize"));
    await settle();

    expect(panel()).toBeNull();
    wrapper.unmount();
  });

  it("面板里没有可聚焦项时，Tab 会先收掉面板", async () => {
    const wrapper = mount(NoLinkFixture, { attachTo: document.body });
    await nextTick();
    const host = document.querySelector<HTMLButtonElement>("button")!;
    host.focus();
    host.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(panel()).not.toBeNull();

    host.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    await settle();
    expect(panel()).toBeNull();
    wrapper.unmount();
  });

  it("子控件 preventDefault 的 Esc / 方向键不被本层截走", async () => {
    const wrapper = mount(Fixture, { attachTo: document.body });
    await nextTick();
    const host = document.querySelector<HTMLButtonElement>("button")!;
    host.focus();
    host.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(panel()).not.toBeNull();

    const hostGuard = (event: KeyboardEvent) => {
      if (event.key === "ArrowDown") event.preventDefault();
    };
    host.addEventListener("keydown", hostGuard);
    host.dispatchEvent(
      /* 合成事件默认不可取消，preventDefault 要真生效必须显式 cancelable */
      new KeyboardEvent("keydown", {
        key: "ArrowDown",
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(document.activeElement).toBe(host);

    const link = document.querySelector<HTMLAnchorElement>('a[href="#skills"]')!;
    const panelGuard = (event: KeyboardEvent) => {
      if (event.key === "Escape") event.preventDefault();
    };
    link.addEventListener("keydown", panelGuard);

    link.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      }),
    );
    await settle();
    expect(panel()).not.toBeNull();
    wrapper.unmount();
  });

  it("挂载时先报一次 openChange(false, null)", () => {
    const wrapper = mount(Fixture, { attachTo: document.body });
        const events = wrapper
      .findComponent(ItemHoverCardLayer)
      .emitted("openChange");
    expect(events?.[0]).toEqual([false, null]);
    wrapper.unmount();
  });

  it("待开时数据短暂为空，恢复后不用移出宿主就能重开", async () => {
    const wrapper = mount(Fixture, {
      props: { openDelay: 60, closeDelay: 0 },
      attachTo: document.body,
    });
    await nextTick();
    const host = document.querySelector<HTMLButtonElement>("button")!;

    pointer(host, "pointerover");
    await settle(20);
    await wrapper.setProps({ empty: true });
    await settle(80);
    expect(panel()).toBeNull();

    await wrapper.setProps({ empty: false });
    pointer(host, "pointerover");
    await settle(120);
    expect(panel()).not.toBeNull();
    wrapper.unmount();
  });

  it("焦点进面板后，指针扫回宿主不把 ARIA 搬回 wrapper", async () => {
    const wrapper = mount(ChildFocusFixture, { attachTo: document.body });
    await nextTick();
    const trigger = document.querySelector<HTMLButtonElement>("button")!;
    const host = trigger.parentElement!;

    trigger.focus();
    trigger.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    trigger.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
    );
    const link = document.querySelector<HTMLAnchorElement>('a[href="#skills"]')!;
    expect(document.activeElement).toBe(link);

    pointer(host, "pointerover");
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.getAttribute("aria-controls")).toBe(panel()!.id);
    expect(host.getAttribute("aria-expanded")).toBeNull();
    wrapper.unmount();
  });

  it("面板聚焦时数据刷新，ARIA 仍留在触发子元素上", async () => {
    const wrapper = mount(ChildFocusFixture, { attachTo: document.body });
    await nextTick();
    const trigger = document.querySelector<HTMLButtonElement>("button")!;
    const host = trigger.parentElement!;

    trigger.focus();
    trigger.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    trigger.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
    );
    expect(document.activeElement).toBe(
      document.querySelector('a[href="#skills"]'),
    );

    await wrapper.setProps({ refresh: 1 });
    await settle();

    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(host.getAttribute("aria-expanded")).toBeNull();
    expect(panel()?.getAttribute("aria-label")).toBe("刷新后的物品");
    wrapper.unmount();
  });

  it("resolveItem 函数引用不变时，缓存内容变化也会刷新面板", async () => {
    const wrapper = mount(StableResolveFixture, { attachTo: document.body });
    await nextTick();
    const host = document.querySelector<HTMLButtonElement>(
      '[data-item-tooltip-id="prism"]',
    )!;
    host.focus();
    host.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(panel()?.querySelector('[data-rarity="2"]')).not.toBeNull();

    (wrapper.vm as unknown as { bump: () => void }).bump();
    /* 触发一次被观察的 DOM 变更，让监听层重新解析同一宿主 */
    const probe = document.createElement("span");
    probe.setAttribute("inert", "");
    document.body.appendChild(probe);
    await settle();

    expect(panel()?.querySelector('[data-rarity="5"]')).not.toBeNull();
    wrapper.unmount();
  });

  it("rootRef 接受 ref 对象；根为空时一个宿主都不响应", async () => {
    const wrapper = mount(RootRefFixture, { attachTo: document.body });
    await nextTick();
    const inside = document.querySelector<HTMLButtonElement>(
      '[data-item-tooltip-id="inside"]',
    )!;
    const outside = document.querySelector<HTMLButtonElement>(
      '[data-item-tooltip-id="outside"]',
    )!;

    inside.focus();
    inside.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(panel()).toBeNull();

    outside.focus();
    outside.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(panel()).toBeNull();

    (wrapper.vm as unknown as { bindRoot: () => void }).bindRoot();
    await nextTick();
    inside.focus();
    inside.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();
    expect(panel()).not.toBeNull();
    wrapper.unmount();
  });

  it("有链接时接力位把 Tab 送进面板，面板末尾送回宿主之后", async () => {
    const wrapper = mount(TwoButtonFixture, { attachTo: document.body });
    await nextTick();
    const [host, after] = Array.from(
      document.querySelectorAll<HTMLButtonElement>("button"),
    );

    host!.focus();
    host!.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();

    const link = document.querySelector<HTMLAnchorElement>('a[href="#skills"]')!;
    expect(link.getAttribute("tabindex")).toBeNull();

    const lead = document.querySelector<HTMLElement>(
      '[data-item-hover-guard="lead"]',
    )!;
    expect(lead.previousElementSibling).toBe(host);
    lead.focus();
    expect(document.activeElement).toBe(link);

    const end = document.querySelector<HTMLElement>(
      '[data-item-hover-guard="end"]',
    )!;
    end.focus();
    await settle();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(after);
    wrapper.unmount();
  });

  it("Portal 面板继承触发处的 data-theme 与 data-choice", async () => {
    const wrapper = mount(Fixture, {
      props: { theme: "dark", choice: "diamond" },
      attachTo: document.body,
    });
    await nextTick();
    const host = document.querySelector<HTMLButtonElement>("button")!;
    host.focus();
    host.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    await settle();

    const positioner = document.querySelector<HTMLElement>(
      ".ef-item-hover-content",
    )!;
    expect(positioner.closest('[data-theme="dark"]')).not.toBeNull();
    expect(positioner.closest('[data-choice="diamond"]')).not.toBeNull();
    wrapper.unmount();
  });
});
