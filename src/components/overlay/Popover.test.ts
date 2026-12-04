/*
 * Popover 的行为测试：点击打开、可访问名称、关闭回焦、Tab 循环、受控打开与方向。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h } from "vue";
import Popover from "./Popover.vue";
import PopoverClose from "./PopoverClose.vue";
import Button from "../action/Button.vue";

const mounted: ReturnType<typeof mount>[] = [];

function mountAttached(component: Parameters<typeof mount>[0], options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(component, { attachTo: document.body, ...options });
  mounted.push(wrapper);
  return wrapper;
}

function panel() {
  return document.querySelector<HTMLElement>(".ef-popover");
}

function buttonByText(text: string) {
  return [...document.querySelectorAll<HTMLButtonElement>("button")].find(
    (button) => button.textContent?.trim() === text,
  );
}

/* 页面里触发按钮前后都放控件：Shift+Tab 逃出去时能看出落点，而不只是回到 anchor */
function mountPage() {
  return mountAttached(
    defineComponent({
      render: () =>
        h("div", [
          h("button", { type: "button" }, "触发前面的控件"),
          h(
            Popover,
            { title: "显示" },
            {
              trigger: () => h(Button, null, () => "显示设置"),
              default: () => [
                h(Button, null, () => "缩略图"),
                h(PopoverClose, null, () => h(Button, null, () => "完成")),
              ],
            },
          ),
          h("button", { type: "button" }, "触发后面的控件"),
        ]),
    }),
  );
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  document.body.style.pointerEvents = "";
});

describe("Popover", () => {
  it("点击触发按钮打开，标题是 h2 并作为面板名称", async () => {
    const wrapper = mountAttached(Popover, {
      props: { title: "显示", description: "只影响这一页。" },
      slots: {
        trigger: () => h(Button, null, () => "显示设置"),
        default: () => h("p", null, "缩略图"),
      },
    });

    expect(panel()).toBeNull();
    await wrapper.find("button").trigger("click");
    await flushPromises();

    const heading = panel()?.querySelector("h2");
    expect(heading?.textContent).toContain("显示");
    expect(panel()?.getAttribute("role")).toBe("dialog");
    expect(panel()?.getAttribute("aria-labelledby")).toBe(heading?.id);
    expect(panel()?.hasAttribute("aria-label")).toBe(false);
    expect(
      document.getElementById(panel()?.getAttribute("aria-describedby") ?? "")
        ?.textContent,
    ).toContain("只影响这一页。");
    expect(wrapper.find("button").attributes("aria-expanded")).toBe("true");
  });

  it("没有标题时按作者传的 aria-label 命名，不被触发按钮顶替", async () => {
    const wrapper = mountAttached(Popover, {
      attrs: { "aria-label": "快速编辑" },
      slots: {
        trigger: () => h(Button, null, () => "打开"),
        default: () => h("p", null, "内容"),
      },
    });

    await wrapper.find("button").trigger("click");
    await flushPromises();

    expect(panel()?.getAttribute("aria-label")).toBe("快速编辑");
    expect(panel()?.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("PopoverClose 关闭面板，焦点回到触发按钮", async () => {
    const wrapper = mountAttached(Popover, {
      props: { title: "显示" },
      slots: {
        trigger: () => h(Button, null, () => "显示设置"),
        default: () => h(PopoverClose, null, () => h(Button, null, () => "完成")),
      },
    });

    const trigger = wrapper.find("button").element as HTMLButtonElement;
    await wrapper.find("button").trigger("click");
    await flushPromises();

    buttonByText("完成")?.click();
    await flushPromises();

    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("Tab 从面板末项绕回首项，不离开面板", async () => {
    mountPage();
    buttonByText("显示设置")?.click();
    await flushPromises();

    const first = buttonByText("缩略图");
    const last = buttonByText("完成");
    last?.focus();
    last?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }),
    );

    expect(document.activeElement).toBe(first);
    expect(panel()).not.toBeNull();
  });

  it("Shift+Tab 从面板首项绕到末项，不跳到触发按钮之前的控件", async () => {
    mountPage();
    buttonByText("显示设置")?.click();
    await flushPromises();

    const first = buttonByText("缩略图");
    const last = buttonByText("完成");
    first?.focus();
    first?.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Tab",
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );

    expect(document.activeElement).toBe(last);
    expect(document.activeElement).not.toBe(buttonByText("触发前面的控件"));
    expect(panel()).not.toBeNull();
  });

  it("Esc 关闭后焦点回到触发按钮", async () => {
    mountPage();
    const trigger = buttonByText("显示设置");
    trigger?.click();
    await flushPromises();

    const first = buttonByText("缩略图");
    first?.focus();
    first?.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      }),
    );
    await flushPromises();

    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("受控 open 直接渲染，并落在指定方向", async () => {
    mountAttached(Popover, {
      props: { open: true, side: "top", title: "向上" },
      slots: {
        trigger: () => h(Button, null, () => "打开"),
        default: () => h("p", null, "内容"),
      },
    });

    await flushPromises();

    expect(panel()?.textContent).toContain("内容");
    expect(panel()?.getAttribute("data-side")).toBe("top");
  });
});
