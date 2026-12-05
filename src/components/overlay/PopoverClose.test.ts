/*
 * PopoverClose 的集成测试：点了关闭面板，子按钮自己的 click 仍执行一次，
 * 且 as-child 不生成额外的包裹节点；多根节点会给出运行期告警。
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

  it("纯文本 / 多根节点在运行期告警，不只让第一个节点静默生效", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mountAttached(Popover, {
      props: { defaultOpen: true, title: "显示" },
      slots: {
        trigger: () => h(Button, null, () => "显示设置"),
        default: () =>
          h("div", null, [
            h(PopoverClose, null, () => "完成"),
            h(PopoverClose, null, () => [
              h(Button, null, () => "取消"),
              h(Button, null, () => "保存"),
            ]),
          ]),
      },
    });

    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, 0));

    /*
     * 参考在编译期就拒绝这种写法；Vue 插槽没有节点数类型，至少要在运行期
     * 明确提示，而不是让用户疑惑“为什么点一半没反应”。
     */
    expect(warn).toHaveBeenCalled();
    const messages = warn.mock.calls.map((call) => String(call[0]));
    expect(messages.some((message) => message.includes("只接受一个可交互子元素"))).toBe(true);
    warn.mockRestore();
  });
});
