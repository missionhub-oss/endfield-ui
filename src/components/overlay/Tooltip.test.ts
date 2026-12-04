/*
 * Tooltip 的行为测试：聚焦打开、禁用不出现、受控打开、Provider 组。
 * 浮层挂在 body 下，测试用 attachTo 让 Teleport 有落脚点。
 */
import { flushPromises, mount } from "@vue/test-utils";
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
