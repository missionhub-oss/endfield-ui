/*
 * HoverCard 的行为测试：悬停/聚焦打开、延迟、移开收起、受控与默认打开、
 * 空标题不占位、属性透传、组件触发、读屏关系、Tab 不进卡片、主题与样式契约。
 */
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h } from "vue";
import HoverCard from "./HoverCard.vue";
import source from "./HoverCard.vue?raw";

type HoverCardWrapper = VueWrapper<InstanceType<typeof HoverCard>>;

const mounted: HoverCardWrapper[] = [];

function mountAttached(
  options: Parameters<typeof mount<InstanceType<typeof HoverCard>>>[1] = {},
): HoverCardWrapper {
  const wrapper = mount(HoverCard, {
    attachTo: document.body,
    ...options,
  }) as HoverCardWrapper;
  mounted.push(wrapper);
  return wrapper;
}

function card() {
  return document.querySelector<HTMLElement>(".ef-hover-card");
}

/* 面板内容是异步组件，多等几拍让 Presence 和动态 import 都落地 */
async function settle(ms = 20) {
  for (let round = 0; round < 4; round++) {
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, ms));
  }
  await flushPromises();
}

/* 指针移出后 Reka 要收到一次落在宽限区外的 pointermove 才会真正关闭 */
async function leavePointer() {
  document.body.dispatchEvent(
    new MouseEvent("pointermove", {
      bubbles: true,
      clientX: 5000,
      clientY: 5000,
    }),
  );
  await settle(5);
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  document.body.style.pointerEvents = "";
  delete document.documentElement.dataset.theme;
});

describe("HoverCard", () => {
  it("触发元素还是原来那个链接：地址与文字都在，初始不渲染面板", () => {
    const wrapper = mountAttached({
      props: { title: "三号管廊中继" },
      slots: {
        trigger: () => h("a", { href: "/stations/n-07" }, "N-07 三号管廊中继"),
        default: () => h("p", null, "内容"),
      },
    });

    const link = wrapper.find("a");
    expect(link.attributes("href")).toBe("/stations/n-07");
    expect(link.text()).toBe("N-07 三号管廊中继");
    expect(card()).toBeNull();
  });

  it("聚焦链接后出现，标题与说明都在", async () => {
    const wrapper = mountAttached({
      props: { title: "三号管廊中继", description: "四人值守。", delay: 0 },
      slots: {
        trigger: () => h("a", { href: "#n-07" }, "N-07"),
        default: () => h("p", null, "仓容 62%"),
      },
    });

    expect(card()).toBeNull();
    wrapper.find("a").element.focus();
    await settle();

    expect(card()?.textContent).toContain("三号管廊中继");
    expect(card()?.textContent).toContain("四人值守。");
    expect(card()?.textContent).toContain("仓容 62%");
    expect(card()?.hasAttribute("data-hover-card")).toBe(true);
  });

  it("悬停出现；指针移出链接和卡片后才收起", async () => {
    const wrapper = mountAttached({
      props: { title: "预览", delay: 0, closeDelay: 0 },
      slots: {
        trigger: () => h("a", { href: "#a" }, "链接"),
        default: () => h("p", null, "内容"),
      },
    });

    await wrapper.find("a").trigger("pointerenter");
    await settle();
    expect(card()).not.toBeNull();

    /* 从链接移到卡片是允许的：Reka 的宽限区让卡片继续开着 */
    await wrapper.find("a").trigger("pointerleave");
    await settle(5);
    expect(card()).not.toBeNull();

    await leavePointer();
    expect(card()).toBeNull();
  });

  it("delay 没到之前不出现", async () => {
    const wrapper = mountAttached({
      props: { title: "预览", delay: 200 },
      slots: {
        trigger: () => h("a", { href: "#a" }, "链接"),
        default: () => h("p", null, "内容"),
      },
    });

    await wrapper.find("a").trigger("pointerenter");
    await settle(10);
    expect(card()).toBeNull();

    await new Promise((resolve) => setTimeout(resolve, 250));
    await settle();
    expect(card()).not.toBeNull();
  });

  it("Tab 不进卡片：面板里的可聚焦项都被压到 tabindex=-1", async () => {
    mountAttached({
      props: { open: true, title: "预览" },
      slots: {
        trigger: () => h("a", { href: "#a" }, "链接"),
        default: () => h("a", { href: "#inside" }, "卡片里的链接"),
      },
    });

    await settle();

    const inside = card()?.querySelector<HTMLElement>("a[href='#inside']");
    expect(inside?.getAttribute("tabindex")).toBe("-1");
  });

  it("四个方向都按传入的 side 落到面板上", async () => {
    const sides = ["top", "bottom", "left", "right"] as const;

    for (const side of sides) {
      const wrapper = mountAttached({
        props: { open: true, side, align: "center", title: "预览" },
        slots: {
          trigger: () => h("a", { href: `#${side}` }, side),
          default: () => h("p", null, "内容"),
        },
      });

      await flushPromises();

      expect(card()?.getAttribute("data-side")).toBe(side);
      expect(card()?.getAttribute("data-align")).toBe("center");
      wrapper.unmount();
      mounted.splice(mounted.indexOf(wrapper), 1);
      await flushPromises();
    }
  });

  it("受控 open 直接渲染在指定方向", async () => {
    mountAttached({
      props: { open: true, side: "right", title: "预览" },
      slots: {
        trigger: () => h("a", { href: "#n-07" }, "N-07"),
        default: () => h("p", null, "内容"),
      },
    });

    await flushPromises();

    expect(card()?.getAttribute("data-side")).toBe("right");
    expect(card()?.textContent).toContain("内容");
  });

  it("受控且 open=false 时，悬停只报告 update:open，不自己打开", async () => {
    const wrapper = mountAttached({
      props: { open: false, delay: 0 },
      slots: {
        trigger: () => h("a", { href: "#a" }, "链接"),
        default: () => h("p", null, "内容"),
      },
    });

    await wrapper.find("a").trigger("pointerenter");
    await settle();

    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([true]);
    expect(card()).toBeNull();

    await (wrapper as VueWrapper<{ open?: boolean }>).setProps({
      open: true,
    });
    await settle();
    expect(card()).not.toBeNull();
  });

  it("defaultOpen 一开始就开着", async () => {
    mountAttached({
      props: { defaultOpen: true },
      slots: {
        trigger: () => h("a", { href: "#a" }, "链接"),
        default: () => h("p", null, "内容"),
      },
    });

    await settle();
    expect(card()).not.toBeNull();
  });

  it("Esc 收起，焦点留在链接上", async () => {
    const wrapper = mountAttached({
      props: { delay: 0, closeDelay: 0 },
      slots: {
        trigger: () => h("a", { href: "#a" }, "链接"),
        default: () => h("p", null, "内容"),
      },
    });

    const link = wrapper.find("a").element;
    link.focus();
    await settle();
    expect(card()).not.toBeNull();

    document.body.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
    await settle();

    expect(card()).toBeNull();
    expect(document.activeElement).toBe(link);
  });

  it("不关联给读屏：链接上没有 aria-describedby，卡片也不是 dialog", async () => {
    const wrapper = mountAttached({
      props: { open: true, title: "预览", description: "说明。" },
      slots: {
        trigger: () => h("a", { href: "#a" }, "链接"),
        default: () => h("p", null, "内容"),
      },
    });

    await settle();

    expect(wrapper.find("a").attributes("aria-describedby")).toBeUndefined();
    expect(card()?.getAttribute("role")).toBeNull();
    expect(document.querySelector("[role='dialog']")).toBeNull();
  });

  it("class 与 id 透传到面板", async () => {
    mountAttached({
      props: { open: true },
      attrs: { id: "station-card", class: "w-64" },
      slots: {
        trigger: () => h("a", { href: "#a" }, "链接"),
        default: () => h("p", null, "内容"),
      },
    });

    await settle();

    expect(card()?.id).toBe("station-card");
    expect(card()?.classList.contains("w-64")).toBe(true);
    expect(card()?.classList.contains("ef-hover-card")).toBe(true);
  });

  it("触发元素是渲染成 <a> 的组件也能打开", async () => {
    const RouterLinkLike = defineComponent({
      name: "RouterLinkLike",
      setup(_, { slots }) {
        return () => h("a", { href: "#archive" }, slots.default?.());
      },
    });

    const wrapper = mountAttached({
      props: { delay: 0 },
      slots: {
        trigger: () => h(RouterLinkLike, null, () => "路由库的链接"),
        default: () => h("p", null, "内容"),
      },
    });

    const link = wrapper.find("a");
    expect(link.attributes("href")).toBe("#archive");
    link.element.focus();
    await settle();

    expect(card()?.textContent).toContain("内容");
  });

  it("空字符串标题和说明不留下空 header", async () => {
    mountAttached({
      props: { open: true, title: "", description: "" },
      slots: {
        trigger: () => h("a", { href: "#n-07" }, "N-07"),
        default: () => h("p", null, "内容"),
      },
    });

    await flushPromises();

    expect(card()?.querySelector(".ef-hover-card__head")).toBeNull();
    expect(card()?.textContent).toContain("内容");
  });

  it("页面级主题不抄到卡片上，卡片继续继承 <html>", async () => {
    document.documentElement.dataset.theme = "dark";

    mountAttached({
      props: { open: true },
      slots: {
        trigger: () => h("a", { href: "#n-07" }, "N-07"),
        default: () => h("p", null, "内容"),
      },
    });

    await flushPromises();

    expect(card()?.hasAttribute("data-theme")).toBe(false);
  });

  it("局部主题才抄到卡片上", async () => {
    mountAttached({
      props: { open: true },
      slots: {
        trigger: () =>
          h("div", { "data-theme": "dark" }, [h("a", { href: "#n-07" }, "N-07")]),
        default: () => h("p", null, "内容"),
      },
    });

    await flushPromises();

    expect(card()?.getAttribute("data-theme")).toBe("dark");
  });

  it("默认延迟与方向：600 / 300 / bottom / start，间距 4px、碰撞留 5px", async () => {
    const wrapper = mountAttached({
      slots: {
        trigger: () => h("a", { href: "#a" }, "链接"),
        default: () => h("p", null, "内容"),
      },
    });

    expect(wrapper.props("delay")).toBe(600);
    expect(wrapper.props("closeDelay")).toBe(300);
    expect(wrapper.props("side")).toBe("bottom");
    expect(wrapper.props("align")).toBe("start");

    /* jsdom 没有布局：定位参数的契约直接读模板 */
    expect(source).toContain(':side-offset="4"');
    expect(source).toContain(':collision-padding="5"');
    expect(source).toContain(':side="side"');
    expect(source).toContain(':align="align"');
  });

  it("面板给 160px 下限，并压掉共享外壳的高度上限与滚动", async () => {
    /* css:false 时样式不进 jsdom，契约直接读 SFC 源文件 */
    expect(source).toMatch(
      /:global\(\.ef-hover-card\.ef-hover-card\)\s*\{[^}]*min-width:\s*10rem/,
    );
    expect(source).toMatch(
      /:global\(\.ef-hover-card\.ef-hover-card\)\s*\{[^}]*max-height:\s*none/,
    );
    expect(source).toMatch(
      /:global\(\.ef-hover-card\.ef-hover-card\)\s*\{[^}]*overflow:\s*visible/,
    );
  });

  it("不引用不会生效的 scoped 位移变量", async () => {
    /* 面板被 Teleport 后 scoped 规则不命中：位移统一由 _overlay-roots.scss 提供 */
    expect(source).not.toContain("--ef-hover-shift");
    expect(source).not.toContain('&[data-side="top"]');
  });

  it("不生成没人消费的 title / description id", async () => {
    mountAttached({
      props: { open: true, title: "预览", description: "说明。" },
      slots: {
        trigger: () => h("a", { href: "#a" }, "链接"),
        default: () => h("p", null, "内容"),
      },
    });

    await settle();

    expect(card()?.querySelector(".ef-hover-card__title")?.id).toBe("");
    expect(card()?.querySelector(".ef-hover-card__description")?.id).toBe("");
  });
});
