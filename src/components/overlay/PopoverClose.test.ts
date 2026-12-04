/*
 * PopoverClose 的集成测试：点了关闭面板，子按钮自己的 click 仍执行一次，
 * 且 as-child 不生成额外的包裹节点。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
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

function findButton(label: string) {
  return [...document.querySelectorAll<HTMLButtonElement>("button")].find(
    (button) => button.textContent?.trim() === label,
  );
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  document.body.style.pointerEvents = "";
});

describe("PopoverClose", () => {
  it("点击后关闭面板，并保留子按钮自己的 click", async () => {
    const onDone = vi.fn();
    const wrapper = mountAttached(Popover, {
      props: { defaultOpen: true, title: "显示" },
      slots: {
        trigger: () => h(Button, null, () => "显示设置"),
        default: () =>
          h(PopoverClose, null, () =>
            h(Button, { onClick: onDone }, () => "完成"),
          ),
      },
    });

    await flushPromises();
    const done = findButton("完成");
    expect(done).toBeTruthy();
    /* as-child 不生成额外包裹：按钮直接挂在面板里 */
    expect(done?.parentElement).toBe(panel());

    done?.click();
    await flushPromises();

    expect(onDone).toHaveBeenCalledTimes(1);
    expect(panel()).toBeNull();
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);
  });
});
