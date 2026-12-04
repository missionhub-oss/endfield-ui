/*
 * Popover 的行为测试：点击打开、标题与说明、关闭按钮、受控打开与方向。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { h } from "vue";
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

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  document.body.style.pointerEvents = "";
});

describe("Popover", () => {
  it("点击触发按钮打开，标题与说明都在", async () => {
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

    expect(panel()?.textContent).toContain("显示");
    expect(panel()?.textContent).toContain("只影响这一页。");
    expect(panel()?.getAttribute("role")).toBe("dialog");
    expect(panel()?.getAttribute("aria-label")).toBe("显示");
    expect(panel()?.hasAttribute("aria-labelledby")).toBe(false);
    expect(wrapper.find("button").attributes("aria-expanded")).toBe("true");
  });

  it("PopoverClose 关闭面板", async () => {
    const wrapper = mountAttached(Popover, {
      props: { title: "显示" },
      slots: {
        trigger: () => h(Button, null, () => "显示设置"),
        default: () => h(PopoverClose, null, () => h(Button, null, () => "完成")),
      },
    });

    await wrapper.find("button").trigger("click");
    await flushPromises();

    const done = [...document.querySelectorAll("button")].find(
      (button) => button.textContent === "完成",
    );
    done?.click();
    await flushPromises();

    expect(panel()).toBeNull();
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
