/*
 * Tooltip 的行为测试：聚焦打开、常驻描述、同名去重、说明合并、禁用与 open 同开、
 * 受控打开、三角尺寸、Provider 组。浮层挂在 body 下，测试用 attachTo 让 Teleport 有落脚点。
 */
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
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
});
