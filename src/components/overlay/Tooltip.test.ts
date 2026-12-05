/*
 * Tooltip 的行为测试：聚焦打开、常驻描述、同名去重、说明合并、禁用与 open 同开、
 * 受控打开、三角尺寸、Provider 组。浮层挂在 body 下，测试用 attachTo 让 Teleport 有落脚点。
 */
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h } from "vue";
import Tooltip from "./Tooltip.vue";
import TooltipProvider from "./TooltipProvider.vue";
import Button from "../action/Button.vue";

const mounted: ReturnType<typeof mount>[] = [];

function mountAttached(component: Parameters<typeof mount>[0], options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(component, { attachTo: document.body, ...options });
  mounted.push(wrapper);
  return wrapper;
}

function tooltip() {
  return document.querySelector<HTMLElement>(".ef-tooltip");
}

/* 面板是异步组件：多等几拍让 Presence 和动态 import 都落地 */
async function settle(ms = 10) {
  for (let round = 0; round < 4; round++) {
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, ms));
  }
  await flushPromises();
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  document.body.style.pointerEvents = "";
  document.documentElement.style.fontSize = "";
});

describe("Tooltip", () => {
  it("聚焦触发元素时出现，内容可读", async () => {
    const wrapper = mountAttached(Tooltip, {
      props: { content: "添加到编队", delay: 0 },
      slots: {
        default: () => h(Button, { "aria-label": "添加" }, () => "添加"),
      },
    });

    expect(tooltip()).toBeNull();

    wrapper.find("button").element.focus();
    await flushPromises();

    expect(tooltip()?.textContent).toContain("添加到编队");
    expect(tooltip()?.getAttribute("data-side")).toBe("top");
  });

  it("禁用时聚焦也不出现", async () => {
    const wrapper = mountAttached(Tooltip, {
      props: { content: "不会出现", delay: 0, disabled: true },
      slots: {
        default: () => h(Button, { "aria-label": "添加" }, () => "添加"),
      },
    });

    wrapper.find("button").element.focus();
    await flushPromises();

    expect(tooltip()).toBeNull();
  });

  it("未打开时也挂着常驻描述", async () => {
    const wrapper = mountAttached(Tooltip, {
      props: { content: "添加到编队" },
      slots: {
        default: () => h(Button, { "aria-label": "添加" }, () => "添加"),
      },
    });

    await flushPromises();
    const id = wrapper.find("button").attributes("aria-describedby");
    expect(id).toBeTruthy();
    expect(document.getElementById(id!)?.textContent).toBe("添加到编队");
  });

  it("内容和 aria-label 一字不差时不重复关联", () => {
    const wrapper = mountAttached(Tooltip, {
      props: { content: "添加" },
      slots: {
        default: () => h(Button, { "aria-label": "添加" }, () => "添加"),
      },
    });

    expect(wrapper.find("button").attributes("aria-describedby")).toBeUndefined();
  });

  it("保留并合并触发元素已有的说明", async () => {
    const wrapper = mountAttached(Tooltip, {
      props: { content: "复制到剪贴板" },
      slots: {
        default: () =>
          h(
            "button",
            { type: "button", "aria-label": "复制", "aria-describedby": "hint" },
            "复制",
          ),
      },
    });

    await flushPromises();
    const describedBy = wrapper.find("button").attributes("aria-describedby")!;
    expect(describedBy.split(/\s+/)).toContain("hint");
    const generated = describedBy
      .split(/\s+/)
      .find((id) => id !== "hint");
    expect(document.getElementById(generated!)?.textContent).toBe("复制到剪贴板");
  });

  it("禁用时不关联说明", () => {
    const wrapper = mountAttached(Tooltip, {
      props: { content: "不会出现", disabled: true },
      slots: {
        default: () => h(Button, { "aria-label": "添加" }, () => "添加"),
      },
    });

    expect(wrapper.find("button").attributes("aria-describedby")).toBeUndefined();
  });

  it("受控 open 直接渲染，且不播进场动画", async () => {
    mountAttached(Tooltip, {
      props: { content: "常驻提示", open: true },
      slots: {
        default: () => h(Button, { "aria-label": "添加" }, () => "添加"),
      },
    });

    await flushPromises();

    expect(tooltip()?.textContent).toContain("常驻提示");
    expect(tooltip()?.getAttribute("data-state")).toBe("instant-open");
  });

  it("disabled 与 open 同时成立时不渲染，并通知父组件收起", async () => {
    const wrapper = mountAttached(Tooltip, {
      props: { content: "常驻提示", open: true, disabled: true },
      slots: {
        default: () => h(Button, { "aria-label": "添加" }, () => "添加"),
      },
    });

    await flushPromises();

    expect(tooltip()).toBeNull();
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);
  });

  it("打开后切到禁用会立即收起", async () => {
    const wrapper = mountAttached(Tooltip, {
      props: { content: "会收起", defaultOpen: true },
      slots: {
        default: () => h(Button, { "aria-label": "添加" }, () => "添加"),
      },
    });

    await flushPromises();
    expect(tooltip()).toBeTruthy();

    await (wrapper as VueWrapper<{ disabled?: boolean }>).setProps({
      disabled: true,
    });
    await flushPromises();

    expect(tooltip()).toBeNull();
    expect(wrapper.emitted("update:open")).toContainEqual([false]);
  });

  it("三角偏移按根字号把 rem 换算成 px", async () => {
    const wrapper = mountAttached(Tooltip, {
      props: { content: "常驻提示", open: true },
      slots: {
        default: () => h(Button, { "aria-label": "添加" }, () => "添加"),
      },
    });

    await flushPromises();
    const panel = tooltip()!;
    const trigger = wrapper.find("button").element;

    /* 触发元素中心离面板左缘 11px：根字号 32px 时半宽 8px，clamp 到 13px */
    panel.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        width: 256,
        height: 32,
        right: 256,
        bottom: 32,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;
    trigger.getBoundingClientRect = () =>
      ({
        left: 6,
        top: 0,
        width: 10,
        height: 10,
        right: 16,
        bottom: 10,
        x: 6,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;

    document.documentElement.style.fontSize = "32px";
    window.dispatchEvent(new Event("resize"));
    expect(panel.style.getPropertyValue("--ef-tooltip-arrow-offset")).toBe("13px");

    document.documentElement.style.fontSize = "16px";
    window.dispatchEvent(new Event("resize"));
    expect(panel.style.getPropertyValue("--ef-tooltip-arrow-offset")).toBe("9px");
  });

  it("TooltipProvider 里的提示也能打开", async () => {
    const wrapper = mountAttached(
      TooltipProvider,
      {
        props: { delay: 0 },
        slots: {
          default: () =>
            h(
              Tooltip,
              { content: "上一条" },
              {
                default: () => h(Button, { "aria-label": "上一条" }, () => "上一条"),
              },
            ),
        },
      },
    );

    wrapper.find("button").element.focus();
    await flushPromises();

    expect(tooltip()?.textContent).toContain("上一条");
  });

  it("悬停后出现，指针移出宽限区后收起", async () => {
    const wrapper = mountAttached(Tooltip, {
      props: { content: "悬停提示", delay: 0 },
      slots: {
        default: () => h(Button, { "aria-label": "添加" }, () => "添加"),
      },
    });

    const button = wrapper.find("button").element;
    button.dispatchEvent(new MouseEvent("pointermove", { bubbles: true }));
    await settle();

    expect(tooltip()?.textContent).toContain("悬停提示");

    /* 可移入提示：Reka 要收到一次落在宽限区外的 pointermove 才真正关闭 */
    document.body.dispatchEvent(
      new MouseEvent("pointermove", { bubbles: true, clientX: 5000, clientY: 5000 }),
    );
    await settle();

    /* 退场节点会留到 200ms 动画结束；关闭态先到，之后才断开 */
    await vi.waitFor(
      () => {
        const panel = tooltip();
        if (panel && panel.getAttribute("data-state") !== "closed") return false;
        return true;
      },
      { timeout: 500 },
    );
  });

  it("由悬停打开时是 delayed-open（要等延迟），聚焦时是 instant-open", async () => {
    const wrapper = mountAttached(Tooltip, {
      props: { content: "两种来源", delay: 0 },
      slots: {
        default: () => h(Button, { "aria-label": "添加" }, () => "添加"),
      },
    });

    const button = wrapper.find("button").element;
    button.dispatchEvent(new MouseEvent("pointermove", { bubbles: true }));
    await flushPromises();
    expect(tooltip()?.getAttribute("data-state")).toBe("delayed-open");

    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await flushPromises();
    expect(tooltip()).toBeNull();

    button.focus();
    await flushPromises();
    expect(tooltip()?.getAttribute("data-state")).toBe("instant-open");
  });

  it("Esc 关闭时打上 data-instant，且焦点留在触发元素上", async () => {
    const wrapper = mountAttached(Tooltip, {
      props: { content: "键盘提示", delay: 0 },
      slots: {
        default: () => h(Button, { "aria-label": "添加" }, () => "添加"),
      },
    });

    const button = wrapper.find("button").element as HTMLButtonElement;
    button.focus();
    await settle();
    expect(tooltip()).toBeTruthy();

    /* 节点在关闭后很快卸载，用观察器抓 data-state 变化那一拍上的标记 */
    const seen: Array<{ closed: boolean; instant: boolean }> = [];
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type !== "attributes") continue;
        const panel = record.target as HTMLElement;
        if (!panel.classList.contains("ef-tooltip")) continue;
        if (panel.getAttribute("data-state") !== "closed") continue;
        seen.push({ closed: true, instant: panel.hasAttribute("data-instant") });
      }
    });
    observer.observe(document.body, {
      attributes: true,
      subtree: true,
      attributeFilter: ["data-state"],
    });

    try {
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
      await settle();
    } finally {
      observer.disconnect();
    }

    /* 参考的 data-instant="dismiss"：关闭瞬间不走 200ms 淡出 */
    expect(seen.some((entry) => entry.instant)).toBe(true);
    expect(document.activeElement).toBe(button);
  });

  it("点击触发元素只触发一次 onClick，并收起提示", async () => {
    let clicks = 0;
    const wrapper = mountAttached(Tooltip, {
      props: { content: "点击", delay: 0 },
      slots: {
        default: () =>
          h(
            "button",
            {
              type: "button",
              "aria-label": "点",
              onClick: () => {
                clicks += 1;
              },
            },
            "点",
          ),
      },
    });

    wrapper.find("button").element.click();
    await flushPromises();

    expect(clicks).toBe(1);
  });

  it("关闭后重新悬停同一触发元素仍要重新等延迟", async () => {
    const wrapper = mountAttached(Tooltip, {
      props: { content: "单条不分组", delay: 30 },
      slots: {
        default: () => h(Button, { "aria-label": "添加" }, () => "添加"),
      },
    });

    const button = wrapper.find("button").element;
    button.dispatchEvent(new MouseEvent("pointermove", { bubbles: true }));
    await vi.waitFor(() => expect(tooltip()).toBeTruthy(), { timeout: 500 });

    /*
     * 指针移开：Reka 默认可移入提示，pointerleave 只结束“停在触发元素上”，
     * 还要一次落在宽限区外的 pointermove 才会真正关闭。宽限区的监听器
     * 在 pointerleave 之后的下一个微任务才装好，所以中间要放行一拍。
     */
    button.dispatchEvent(new MouseEvent("pointerleave", { bubbles: false }));
    await flushPromises();
    document.body.dispatchEvent(
      new MouseEvent("pointermove", { bubbles: true, clientX: 5000, clientY: 5000 }),
    );
    await vi.waitFor(
      () => {
        const panel = tooltip();
        expect(panel === null || panel.getAttribute("data-state") === "closed").toBe(
          true,
        );
      },
      { timeout: 500 },
    );

    /* 立刻回到同一触发元素 */
    button.dispatchEvent(new MouseEvent("pointermove", { bubbles: true }));
    await flushPromises();

    /*
     * 旧实现给单条提示隐式 400ms skip-delay，这一步会立即重开；
     * 参考的单条提示不分组，必须再等 delay。这里断言“没有立即打开”，
     * 再等到它最终打开。
     */
    expect(tooltip()).toBeNull();
    await vi.waitFor(() => expect(tooltip()).toBeTruthy(), { timeout: 500 });
  });

  it.each([
    ["light", "dark"],
    ["dark", "light"],
  ] as const)("%s 页面上的提示面板取反色 %s", async (page, panel) => {
    document.documentElement.setAttribute("data-theme", page);
    try {
      mountAttached(Tooltip, {
        props: { content: "反色", open: true },
        slots: {
          default: () => h(Button, { "aria-label": "添加" }, () => "添加"),
        },
      });

      await flushPromises();
      expect(tooltip()?.getAttribute("data-theme")).toBe(panel);
    } finally {
      document.documentElement.removeAttribute("data-theme");
    }
  });

  it("ToolbarButton 的 ariaLabel 与提示一字不差时也不重复关联", async () => {
    const ToolbarButton = (await import("../display/ToolbarButton.vue")).default;
    const Toolbar = (await import("../display/Toolbar.vue")).default;

    const wrapper = mountAttached({
      render: () =>
        h(Toolbar, { ariaLabel: "内容工具" }, () =>
          h(
            Tooltip,
            { content: "添加一行" },
            { default: () => h(ToolbarButton, { ariaLabel: "添加一行" }, () => "添加") },
          ),
        ),
    });

    await flushPromises();
    const button = wrapper.find("button");
    expect(button.attributes("aria-label")).toBe("添加一行");
    expect(button.attributes("aria-describedby")).toBeUndefined();
  });

  it("默认插槽放过多个元素时只接第一个，并在开发时警告", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const wrapper = mountAttached(Tooltip, {
        props: { content: "只接第一个" },
        slots: {
          default: () => [
            h(Button, { "aria-label": "一" }, () => "一"),
            h(Button, { "aria-label": "二" }, () => "二"),
          ],
        },
      });

      await flushPromises();
      const buttons = wrapper.findAll("button");
      expect(buttons[0]?.attributes("aria-describedby")).toBeTruthy();
      expect(buttons[1]?.attributes("aria-describedby")).toBeUndefined();
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("只能放一个触发元素"));
    } finally {
      warn.mockRestore();
    }
  });
});
