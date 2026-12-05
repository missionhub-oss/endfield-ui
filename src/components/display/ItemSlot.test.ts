/*
 * ItemSlot 的行为测试：读屏文字、稀有度、状态、按钮 / 链接 / 静态三种形态，
 * 以及 `as` 根属性分流、禁用导航、原生 light DOM 插槽与 data-* 原名。
 */
import { mount } from "@vue/test-utils";
import {
  createMemoryHistory,
  createRouter,
  RouterLink as VueRouterLink,
} from "vue-router";
import { defineComponent, defineCustomElement, nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import ItemSlot from "./ItemSlot.vue";
/* css: false 时样式不进 jsdom；样式契约直接读 SFC 源码 */
import source from "./ItemSlot.vue?raw";
import type { ItemSlotProps } from "../../types/props";

const style = source.slice(source.indexOf("<style"), source.lastIndexOf("</style>"));

const icon = { template: "<span class=\"icon\" />" };

/* 参考测试里的路由链接替身：to 是必填 prop，渲染成 /app 前缀的链接 */
const LinkStub = defineComponent({
  props: { to: { type: String, required: true } },
  template: "<a :href=\"`/app${to}`\"><slot /></a>",
});

describe("ItemSlot", () => {
  it("把名称、数量、稀有度拼成一句读屏文字", () => {
    const wrapper = mount(ItemSlot, {
      props: { name: "合金锭", count: 128, rarity: 2 },
      slots: { default: icon },
    });
    expect(wrapper.get(".ef-item-slot__spoken").text()).toBe(
      "合金锭，数量 128，稀有度 2",
    );
    expect(wrapper.attributes("data-rarity")).toBe("2");
    expect(wrapper.find(".ef-item-slot__count").text()).toBe("128");
    expect(wrapper.findAll(".ef-item-slot__diamond")).toHaveLength(2);
  });

  it("没有 onClick 时是静态的，不带可点击元素", () => {
    const wrapper = mount(ItemSlot, {
      props: { name: "碎石" },
      slots: { default: icon },
    });
    expect(wrapper.find("button").exists()).toBe(false);
    expect(wrapper.find("[data-slot-control]").exists()).toBe(false);
  });

  it("有 onClick 时整格是一个按钮，并输出 aria-pressed", async () => {
    const onClick = vi.fn();
    const wrapper = mount(ItemSlot, {
      props: { name: "合金锭", selected: true, onClick },
      slots: { default: icon },
    });
    const button = wrapper.get("button");
    expect(button.attributes("aria-pressed")).toBe("true");
    expect(button.attributes("data-slot-control")).toBe("");
    await button.trigger("click");
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("传 href 时渲染成链接，选中用 aria-current", () => {
    const wrapper = mount(ItemSlot, {
      props: { name: "合金锭", href: "/item/1", selected: true },
      slots: { default: icon },
    });
    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/item/1");
    expect(link.attributes("aria-current")).toBe("true");
  });

  it("as 路由链接：to 交给链接组件，class 留在外层盒子", () => {
    const wrapper = mount(ItemSlot, {
      props: {
        name: "合金锭",
        as: LinkStub,
        to: "/items/alloy",
        selected: true,
      },
      attrs: { class: "cell" },
      slots: { default: icon },
    });
    const link = wrapper.get("a");
    expect(link.attributes("href")).toBe("/app/items/alloy");
    expect(link.attributes("aria-current")).toBe("true");
    expect(link.attributes("data-slot-control")).toBe("");
    expect(wrapper.attributes("to")).toBeUndefined();
    expect(wrapper.classes()).toContain("cell");
  });

  it("as 形态：data-*、role、id 仍归根盒子，不落到链接上", () => {
    const wrapper = mount(ItemSlot, {
      props: { name: "合金锭", as: LinkStub, to: "/items/alloy" },
      attrs: {
        "data-testid": "slot",
        role: "gridcell",
        id: "cell-1",
        "aria-label": "第一格",
      },
      slots: { default: icon },
    });
    const link = wrapper.get("a");
    expect(wrapper.attributes("data-testid")).toBe("slot");
    expect(wrapper.attributes("role")).toBe("gridcell");
    expect(wrapper.attributes("id")).toBe("cell-1");
    expect(wrapper.attributes("aria-label")).toBe("第一格");
    expect(link.attributes("data-testid")).toBeUndefined();
    expect(link.attributes("role")).toBeUndefined();
    expect(link.attributes("id")).toBeUndefined();
    expect(link.attributes("aria-label")).toBeUndefined();
  });

  it("公开 Props 类型接受原生 div 属性（id / role / aria-* / data-*）", () => {
    const id: ItemSlotProps["id"] = "cell-1";
    const role: ItemSlotProps["role"] = "gridcell";
    const label: ItemSlotProps["aria-label"] = "第一格";
    const testId: ItemSlotProps["data-testid"] = "slot";

    expect([id, role, label, testId]).toEqual([
      "cell-1",
      "gridcell",
      "第一格",
      "slot",
    ]);
  });

  it("禁用的链接去掉地址，保留 link 角色", () => {
    const wrapper = mount(ItemSlot, {
      props: { name: "合金锭", href: "/item/1", disabled: true },
      slots: { default: icon },
    });
    const link = wrapper.get("a");
    expect(link.attributes("href")).toBeUndefined();
    expect(link.attributes("role")).toBe("link");
    expect(link.attributes("aria-disabled")).toBe("true");
    expect(link.attributes("data-slot-control")).toBe("");
  });

  it("禁用 as 路由链接：地址还在，但点击不导航", async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/", component: { template: "<div />" } },
        { path: "/items/:id", component: { template: "<div />" } },
      ],
    });
    await router.push("/");
    await router.isReady();

    const Host = defineComponent({
      template:
        "<ItemSlot name='合金锭' :as='link' to='/items/alloy' disabled><span /></ItemSlot>",
      components: { ItemSlot },
      setup: () => ({ link: VueRouterLink }),
    });
    const wrapper = mount(Host, { global: { plugins: [router] } });
    const link = wrapper.get("a");

    /* RouterLink 自己算出的 href 还在，这是参考 render 路径共有的限制 */
    expect(link.attributes("href")).toBe("/items/alloy");
    expect(link.attributes("role")).toBe("link");
    expect(link.attributes("aria-disabled")).toBe("true");

    await link.trigger("click");
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(router.currentRoute.value.fullPath).toBe("/");
  });

  it("静态格禁用靠 is-disabled 类给 not-allowed 光标，不需要可点击元素", () => {
    const wrapper = mount(ItemSlot, {
      props: { name: "合金锭", disabled: true },
      slots: { default: icon },
    });
    const face = wrapper.get(".ef-item-slot__face");
    expect(face.classes()).toContain("is-disabled");
    expect(wrapper.find("button").exists()).toBe(false);
    expect(face.attributes("disabled")).toBeUndefined();
    expect(face.attributes("aria-disabled")).toBeUndefined();
  });

  it("样式契约：角括号 200ms ease-out both、选中焦点偏移 6px、主题过渡含底色与文字", () => {
    expect(style).toMatch(
      /animation:\s*ef-bracket-in var\(--ef-duration-fast\) var\(--ef-ease-exit\) both;/,
    );
    expect(style).toMatch(
      /&\.is-selected\.is-interactive:focus-visible\s*\{\s*outline-offset:\s*6px;/,
    );
    expect(style).toMatch(/transition:\s*color var\(--ef-duration-fast\)/);
    expect(style).toMatch(/background-color var\(--ef-duration-fast\)/);
    expect(style).toMatch(/border-color var\(--ef-duration-fast\)/);
    expect(style).toMatch(
      /&\[aria-disabled="true"\],[\s\S]*?&\.is-disabled\s*\{\s*cursor:\s*not-allowed;/,
    );
  });

  it("读屏 span 同时带 sr-only 钩子，参考 browser-check 能选中", () => {
    const wrapper = mount(ItemSlot, {
      props: { name: "合金锭" },
      slots: { default: icon },
    });
    expect(wrapper.get(".ef-item-slot__spoken").classes()).toContain("sr-only");
    expect(wrapper.get(".sr-only").text()).toBe("合金锭");
  });

  it("全部视觉状态都有对应的结构", () => {
    const wrapper = mount(ItemSlot, {
      props: {
        name: "密封货箱",
        rarity: 4,
        count: 2,
        isNew: true,
        locked: true,
        badge: "甲",
        ratio: "4/5",
        selected: true,
      },
      slots: { default: icon },
    });
    expect(wrapper.classes()).toContain("ef-item-slot--portrait");
    expect(wrapper.attributes("data-selected")).toBe("");
    expect(wrapper.get(".ef-item-slot__face").classes()).toContain("is-selected");
    expect(wrapper.find(".ef-item-slot__new").text()).toBe("NEW");
    expect(wrapper.find(".ef-item-slot__lock").exists()).toBe(true);
    expect(wrapper.find(".ef-item-slot__badge").text()).toBe("甲");
    expect(wrapper.find(".ef-item-slot__hatch").exists()).toBe(true);
  });

  it("看得见的数量与 NEW 对读屏隐藏", () => {
    const wrapper = mount(ItemSlot, {
      props: { name: "合金锭", count: 128, isNew: true },
      slots: { default: icon },
    });
    expect(wrapper.get(".ef-item-slot__count").attributes("aria-hidden")).toBe("true");
    expect(wrapper.get(".ef-item-slot__new").attributes("aria-hidden")).toBe("true");
    expect(wrapper.findAll(".ef-item-slot__spoken")).toHaveLength(1);
  });

  it("禁用按钮带 disabled，也不进入可交互态", () => {
    const onClick = vi.fn();
    const wrapper = mount(ItemSlot, {
      props: { name: "合金锭", onClick, disabled: true },
      slots: { default: icon },
    });
    const button = wrapper.get("button");
    expect(button.attributes("disabled")).toBeDefined();
    expect(button.classes()).not.toContain("is-interactive");
    expect(button.attributes("data-slot-control")).toBe("");
  });

  it("未获得换成准星占位符，内容不再画出来", () => {
    const wrapper = mount(ItemSlot, {
      props: { name: "未登记的样本", unowned: true },
      slots: { default: icon },
    });
    expect(wrapper.find(".ef-item-slot__crosshair").exists()).toBe(true);
    expect(wrapper.find(".icon").exists()).toBe(false);
    expect(wrapper.get(".ef-item-slot__spoken").text()).toContain("未获得");
  });

  it("不可用会压一层遮罩；传文字时写在遮罩上", () => {
    const wrapper = mount(ItemSlot, {
      props: { name: "合金锭", unavailable: "售罄" },
      slots: { default: icon },
    });
    expect(wrapper.find(".ef-item-slot__unavailable").exists()).toBe(true);
    expect(wrapper.get(".ef-item-slot__unavailable-text").text()).toBe("售罄");
    expect(wrapper.get(".ef-item-slot__spoken").text()).toContain("售罄");
  });

  it("不可用只传 true 时读作不可用，也能换成自定义节点", () => {
    const plain = mount(ItemSlot, {
      props: { name: "合金锭", unavailable: true },
      slots: { default: icon },
    });
    expect(plain.find(".ef-item-slot__unavailable-text").exists()).toBe(false);
    expect(plain.get(".ef-item-slot__spoken").text()).toContain("不可用");

    const custom = mount(ItemSlot, {
      props: { name: "合金锭", unavailable: true },
      slots: {
        default: icon,
        unavailable: "<span class=\"mark\">封存</span>",
      },
    });
    expect(custom.get(".ef-item-slot__unavailable .mark").text()).toBe("封存");
  });

  it("null / false 边界不产出空数量或假遮罩", () => {
    const wrapper = mount(ItemSlot, {
      props: {
        name: "合金锭",
        count: null as unknown as number,
        unavailable: null as unknown as boolean,
      },
      slots: { default: icon },
    });
    expect(wrapper.find(".ef-item-slot__count").exists()).toBe(false);
    expect(wrapper.find(".ef-item-slot__unavailable").exists()).toBe(false);
    expect(wrapper.get(".ef-item-slot__spoken").text()).toBe("合金锭");

    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const falseCount = mount(ItemSlot, {
      props: { name: "合金锭", count: false as unknown as number },
      slots: { default: icon },
    });
    expect(falseCount.find(".ef-item-slot__count").exists()).toBe(false);
    expect(falseCount.get(".ef-item-slot__spoken").text()).toBe("合金锭");
    warn.mockRestore();
  });

  it("数量与角标可以用插槽替换属性值", () => {
    const wrapper = mount(ItemSlot, {
      props: { name: "合金锭" },
      slots: {
        default: icon,
        count: "<b class=\"chip\">99+</b>",
        badge: "<i class=\"owner\">甲</i>",
      },
    });
    expect(wrapper.get(".ef-item-slot__count .chip").text()).toBe("99+");
    expect(wrapper.get(".ef-item-slot__badge .owner").text()).toBe("甲");
  });
});

/*
 * 原生入口：<ef-item-slot> 用 light DOM 投递插槽。
 * 首次渲染时 $slots 还是空的，出口必须提前渲染出来，否则内容会被静默丢掉。
 */
const NATIVE_TAG = "test-item-slot-r3";

function defineNativeElement() {
  if (customElements.get(NATIVE_TAG)) return;
  customElements.define(
    NATIVE_TAG,
    defineCustomElement(ItemSlot as never, { shadowRoot: false }),
  );
}

async function settle() {
  for (let index = 0; index < 6; index++) {
    await nextTick();
    await Promise.resolve();
  }
}

async function mountNative(markup: string, attrs: Record<string, string> = {}) {
  defineNativeElement();
  const host = document.createElement(NATIVE_TAG);
  for (const [name, value] of Object.entries(attrs)) host.setAttribute(name, value);
  host.innerHTML = markup;
  document.body.append(host);
  await settle();
  return host;
}

describe("ItemSlot 原生入口", () => {
  it("原生 light DOM 的 #count / #badge 插槽能投递进格子里", async () => {
    const host = await mountNative(
      '<span slot="count">7</span><span slot="badge">甲</span>',
      { name: "合金锭" },
    );
    expect(host.querySelector(".ef-item-slot__count")?.textContent).toBe("7");
    expect(host.querySelector(".ef-item-slot__badge")?.textContent).toBe("甲");
    host.remove();
  });

  it("没有值时数量 / 角标出口保持为空，交给样式收掉", async () => {
    const host = await mountNative("", { name: "合金锭" });
    const count = host.querySelector(".ef-item-slot__count");
    const badge = host.querySelector(".ef-item-slot__badge");
    expect(count?.textContent).toBe("");
    expect(count?.hasAttribute("data-filled")).toBe(false);
    expect(badge?.textContent).toBe("");
    expect(badge?.hasAttribute("data-filled")).toBe(false);
    host.remove();
  });

  it("data-* / aria-* 进内层时保持原属性名", async () => {
    const host = await mountNative("", {
      name: "合金锭",
      "data-testid": "slot",
      "data-analytics-id": "a1",
      "aria-label": "物资格",
    });

    const inner = host.querySelector(".ef-item-slot")!;
    expect(inner.getAttribute("data-testid")).toBe("slot");
    expect(inner.getAttribute("data-analytics-id")).toBe("a1");
    expect(inner.getAttribute("aria-label")).toBe("物资格");
    expect(inner.hasAttribute("datatestid")).toBe(false);
    expect(inner.hasAttribute("dataanalyticsid")).toBe(false);
    host.remove();
  });
});
