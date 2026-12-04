/*
 * SplashScreen 的行为测试：进度与 CSS 变量、插槽、整页锁定、三段退场、
 * 减少动态效果时的直接终态。
 */
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { h, nextTick } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import SplashScreen from "./SplashScreen.vue";

const wrappers: VueWrapper[] = [];

function setup(
  props: Record<string, unknown> = {},
  slots: Record<string, () => unknown> = {},
) {
  const wrapper = mount(SplashScreen, {
    props,
    slots,
    attachTo: document.body,
  });
  wrappers.push(wrapper);
  return wrapper;
}

const splash = () =>
  document.querySelector<HTMLElement>(".ef-splash");
const bar = () =>
  document.querySelector<HTMLElement>('[role="progressbar"]');

function transition(node: Element, type: "transitionstart" | "transitionend") {
  const event = new Event(type, { bubbles: true });
  Object.defineProperty(event, "propertyName", { value: "opacity" });
  node.dispatchEvent(event);
}

function keydown(node: Element) {
  const event = new KeyboardEvent("keydown", { key: "Tab", cancelable: true });
  node.dispatchEvent(event);
  return event;
}

function reducedMotion() {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: query.includes("prefers-reduced-motion"),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
}

/* jsdom 没有 Web Animations：装一个能手动落定的假过渡，让退场等真实动效结束 */
function holdMotion() {
  let settle!: () => void;
  const finished = new Promise<void>((resolve) => {
    settle = resolve;
  });
  const animation = {
    effect: { getComputedTiming: () => ({ iterations: 1 }) },
    finished,
  } as unknown as Animation;

  Object.defineProperty(Element.prototype, "getAnimations", {
    configurable: true,
    writable: true,
    value: () => [animation],
  });

  return () => settle();
}

afterEach(() => {
  for (const wrapper of wrappers) wrapper.unmount();
  wrappers.length = 0;
  document.body.innerHTML = "";
  document.documentElement.style.overflow = "";
  Reflect.deleteProperty(Element.prototype, "getAnimations");
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("SplashScreen", () => {
  it("进度写在根的两个变量上，读数取整；进度条带名称与当前值", () => {
    setup({ value: 33.6 });

    expect(bar()?.getAttribute("aria-label")).toBe("加载中");
    expect(bar()?.getAttribute("aria-valuenow")).toBe("33.6");
    expect(splash()?.style.getPropertyValue("--ef-splash-progress")).toBe("33.6");
    expect(splash()?.style.getPropertyValue("--ef-splash-percent")).toBe("34");
    // 固定的暗色：是一块局部主题，不跟页面的主题
    expect(splash()?.getAttribute("data-theme")).toBe("dark");
    // 大号读数只是给眼睛看的
    expect(document.querySelector(".ef-splash__percent")?.closest("[aria-hidden]"))
      .not.toBeNull();
  });

  it("值被夹在 0 – 100", async () => {
    const wrapper = setup({ value: 140 });
    expect(bar()?.getAttribute("aria-valuenow")).toBe("100");
    expect(splash()?.style.getPropertyValue("--ef-splash-percent")).toBe("100");

    await wrapper.setProps({ value: -5 });
    expect(bar()?.getAttribute("aria-valuenow")).toBe("0");
    expect(splash()?.style.getPropertyValue("--ef-splash-percent")).toBe("0");
  });

  it("使用方给的 style 留着，进度的两个变量照常写", () => {
    setup({ value: 10, style: { color: "red" } });

    expect(splash()?.style.color).toBe("red");
    expect(splash()?.style.getPropertyValue("--ef-splash-progress")).toBe("10");
  });

  it("不传 value 是不确定进度：没有数字，也没有 aria-valuenow", () => {
    setup();

    expect(bar()?.hasAttribute("aria-valuenow")).toBe(false);
    expect(document.querySelector(".ef-splash__percent")).toBeNull();
    expect(document.querySelector(".ef-splash__indeterminate")).not.toBeNull();
    expect(document.body.textContent).toContain("LOADING");
  });

  it("标志、标语、状态字、底图各就各位；不传就不占地方", async () => {
    const wrapper = setup(
      { value: 10, tagline: "前沿之外", caption: "REV 2026.10", status: "正在同步" },
      {
        logo: () => h("img", { src: "data:image/svg+xml,", alt: "第七勘探队" }),
        backdrop: () => h("div", { "data-test": "scene" }),
      },
    );

    expect(document.querySelector('img[alt="第七勘探队"]')).not.toBeNull();
    expect(document.body.textContent).toContain("前沿之外");
    expect(document.body.textContent).toContain("正在同步");
    // 微文字和底图是氛围，对读屏隐藏
    expect(
      document.querySelector(".ef-splash__caption")?.closest("[aria-hidden]"),
    ).not.toBeNull();
    expect(
      document.querySelector('[data-test="scene"]')?.parentElement?.getAttribute(
        "aria-hidden",
      ),
    ).toBe("true");

    // 不传插槽就不占地方
    const bare = setup({ value: 10 });
    expect(bare.find(".ef-splash__logo").exists()).toBe(false);
    expect(bare.find(".ef-splash__backdrop").exists()).toBe(false);
    await wrapper.setProps({ tagline: undefined, caption: undefined, status: undefined });
    expect(document.querySelector('img[alt="第七勘探队"]')).not.toBeNull(); // 插槽还在
  });

  it("decor：默认代码画一组，可以用插槽替换，传 false 整组不要", async () => {
    const wrapper = setup({ value: 10, caption: "REV 2026.10" });
    // 三角标、带框的加号、方点阵
    expect(document.querySelectorAll(".ef-splash svg")).toHaveLength(3);

    // 传插槽：整组换掉，三角标也不画
    const custom = setup(
      { value: 10, caption: "REV 2026.10" },
      { decor: () => h("i", { "data-test": "own" }) },
    );
    expect(custom.find('[data-test="own"]').exists()).toBe(true);
    expect(
      custom.find('[data-test="own"]').element.parentElement?.getAttribute(
        "aria-hidden",
      ),
    ).toBe("true");
    expect(custom.findAll("svg")).toHaveLength(0);
    expect(custom.find(".ef-splash__caption").exists()).toBe(false);

    await wrapper.setProps({ decor: false });
    expect(document.querySelectorAll(".ef-splash svg")).toHaveLength(0);
    expect(document.querySelector(".ef-splash__caption")).toBeNull();
  });

  it("fullscreen=false：铺满所在的定位容器，不碰页面、不拦 Tab", () => {
    setup({ value: 10, fullscreen: false });

    expect(splash()?.classList.contains("ef-splash--contained")).toBe(true);
    expect(document.documentElement.style.overflow).toBe("");
    expect(keydown(splash()!).defaultPrevented).toBe(false);
  });

  it("整页模式：锁住页面滚动、收走焦点、拦住 Tab", async () => {
    setup({ value: 10 });
    await nextTick();
    await nextTick();

    expect(splash()?.classList.contains("ef-splash--fullscreen")).toBe(true);
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(document.activeElement).toBe(splash());
    expect(keydown(splash()!).defaultPrevented).toBe(true);
  });

  it("open=false：条走满、黄色铺上来，开始淡出才放开，走完才卸载", async () => {
    holdMotion();
    const wrapper = setup({ value: 64 });
    await nextTick();
    expect(document.querySelector(".ef-splash__cover")).toBeNull();

    await wrapper.setProps({ open: false });
    await nextTick();

    expect(splash()?.getAttribute("data-state")).toBe("closing");
    expect(splash()?.classList.contains("is-leaving")).toBe(true);
    expect(bar()?.getAttribute("aria-valuenow")).toBe("100");
    expect(splash()?.style.getPropertyValue("--ef-splash-progress")).toBe("100");
    expect(document.querySelector(".ef-splash__cover")).not.toBeNull();
    // 黄色还盖着：页面仍然锁着
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(keydown(splash()!).defaultPrevented).toBe(true);
    expect(wrapper.emitted("reveal")).toBeUndefined();

    // 进度的过渡、里面别的东西的过渡都不算数
    const other = new Event("transitionstart", { bubbles: true });
    Object.defineProperty(other, "propertyName", { value: "--ef-splash-progress" });
    splash()!.dispatchEvent(other);
    await nextTick();
    expect(wrapper.emitted("reveal")).toBeUndefined();

    transition(splash()!, "transitionstart");
    await nextTick();
    expect(wrapper.emitted("reveal")).toHaveLength(1);
    expect(document.documentElement.style.overflow).toBe("");
    expect(splash()?.classList.contains("is-revealed")).toBe(true);
    expect(keydown(splash()!).defaultPrevented).toBe(false);
    expect(wrapper.emitted("exited")).toBeUndefined();

    transition(splash()!, "transitionend");
    await nextTick();
    expect(wrapper.emitted("exited")).toHaveLength(1);
    expect(splash()).toBeNull();
  });

  it("减少动态效果：关闭时直接走终态，onReveal / onExited 各一次", async () => {
    reducedMotion();
    const wrapper = setup({ value: 64, open: true });
    await nextTick();

    await wrapper.setProps({ open: false });
    await nextTick();
    await nextTick();

    expect(wrapper.emitted("reveal")).toHaveLength(1);
    expect(wrapper.emitted("exited")).toHaveLength(1);
    expect(splash()).toBeNull();
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("没有过渡事件时，等真实的动效落定再卸载，不另抄时长", async () => {
    const settle = holdMotion();
    const wrapper = setup({ value: 10 });
    await wrapper.setProps({ open: false });
    await nextTick();

    // 动效还在跑：不卸载，也不提前放开
    expect(splash()).not.toBeNull();
    expect(wrapper.emitted("reveal")).toBeUndefined();

    settle();
    /* 动效落定后 finishExit 先改状态，Vue 的卸载还要再排一拍 */
    await flushPromises();

    expect(wrapper.emitted("reveal")).toHaveLength(1);
    expect(wrapper.emitted("exited")).toHaveLength(1);
    expect(splash()).toBeNull();
  });

  it("退场途中又打开：回到打开的样子，下一次退场照样报一次 reveal", async () => {
    holdMotion();
    const wrapper = setup({ value: 64 });
    await nextTick();
    await wrapper.setProps({ open: false });
    transition(splash()!, "transitionstart");
    await nextTick();
    expect(wrapper.emitted("reveal")).toHaveLength(1);

    await wrapper.setProps({ open: true });
    await nextTick();
    expect(splash()?.getAttribute("data-state")).toBe("open");
    expect(splash()?.classList.contains("is-revealed")).toBe(false);
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(bar()?.getAttribute("aria-valuenow")).toBe("64");

    await wrapper.setProps({ open: false });
    transition(splash()!, "transitionstart");
    await nextTick();
    expect(wrapper.emitted("reveal")).toHaveLength(2);
  });

  it("一开始就是关的：什么都不渲染，也不锁页面；再打开会挂回来", async () => {
    const wrapper = setup({ open: false });
    expect(splash()).toBeNull();
    expect(document.documentElement.style.overflow).toBe("");

    await wrapper.setProps({ open: true });
    await nextTick();
    expect(splash()?.getAttribute("data-state")).toBe("open");
    expect(document.documentElement.style.overflow).toBe("hidden");
  });
});
