/*
 * DialogClose 的集成测试：子按钮自己的 click 不被吞、弹窗与抽屉能关闭、
 * AnimatedDialog 的 onClose 否决和 keepMounted 都走同一条关闭链路。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";
import Dialog from "./Dialog.vue";
import Drawer from "./Drawer.vue";
import DialogClose from "./DialogClose.vue";
import AnimatedDialog from "../game/AnimatedDialog.vue";
import Button from "../action/Button.vue";

const mounted: ReturnType<typeof mount>[] = [];

function mountAttached(component: Parameters<typeof mount>[0], options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(component, { attachTo: document.body, ...options });
  mounted.push(wrapper);
  return wrapper;
}

function findButton(root: ParentNode | null, label: string) {
  return [...(root?.querySelectorAll<HTMLButtonElement>("button") ?? [])].find(
    (button) => button.textContent?.trim() === label,
  );
}

/* AnimatedDialog 的关闭守则是异步的，等两轮 tick 再加一个宏任务 */
async function flush() {
  await nextTick();
  await nextTick();
  await new Promise((resolve) => window.setTimeout(resolve, 0));
  await nextTick();
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  document.body.style.pointerEvents = "";
});

describe("DialogClose", () => {
  it("点击关闭按钮：子按钮自己的 click 执行，弹窗随即关闭", async () => {
    const onCancel = vi.fn();
    const wrapper = mountAttached(Dialog, {
      props: { defaultOpen: true, title: "归档" },
      slots: {
        footer: () =>
          h(DialogClose, null, () =>
            h(Button, { onClick: onCancel }, () => "取消"),
          ),
      },
    });

    await flushPromises();
    const button = findButton(document.querySelector(".ef-dialog"), "取消");

    /* as-child 不生成额外包裹：按钮直接挂在 footer 里 */
    expect(button?.parentElement?.classList.contains("ef-dialog__footer")).toBe(true);

    button?.click();
    await flushPromises();

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(document.querySelector(".ef-dialog")).toBeNull();
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);
  });

  it("抽屉 footer 的 DialogClose 触发 update:open(false) 并卸载抽屉", async () => {
    const wrapper = mountAttached(Drawer, {
      props: { defaultOpen: true, title: "合金锭" },
      slots: {
        footer: () =>
          h(DialogClose, null, () => h(Button, null, () => "完成")),
      },
    });

    await flushPromises();
    const button = findButton(document.querySelector(".ef-drawer"), "完成");
    button?.click();
    await flushPromises();

    expect(document.querySelector(".ef-drawer")).toBeNull();
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);
  });

  it("AnimatedDialog 里点 DialogClose 会走 onClose，返回 false 时保持打开", async () => {
    const onClose = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true);
    mountAttached(AnimatedDialog, {
      props: { title: "阶段记录", defaultOpen: true, onClose },
      slots: {
        default: () => [
          h("p", null, "正文"),
          h(DialogClose, null, () => h(Button, null, () => "关闭")),
        ],
      },
    });

    await flush();
    let button = findButton(document.querySelector(".ef-animated-dialog"), "关闭");
    button?.click();
    await flush();

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(document.querySelector(".ef-animated-dialog")).not.toBeNull();

    button = findButton(document.querySelector(".ef-animated-dialog"), "关闭");
    button?.click();
    await flush();

    expect(onClose).toHaveBeenCalledTimes(2);
    expect(document.querySelector(".ef-animated-dialog")).toBeNull();
  });

  it("AnimatedDialog 关闭后 keepMounted 保留正文里的输入", async () => {
    mountAttached(AnimatedDialog, {
      props: {
        title: "保留修改",
        defaultOpen: true,
        keepMounted: true,
        onClose: () => true,
      },
      slots: {
        default: () => [
          h("input", { id: "draft" }),
          h(DialogClose, null, () => h(Button, null, () => "关闭")),
        ],
      },
    });

    await flush();
    const input = document.querySelector<HTMLInputElement>("#draft");
    if (input) input.value = "还没提交";

    findButton(document.querySelector(".ef-animated-dialog"), "关闭")?.click();
    await flush();

    expect(document.querySelector(".ef-animated-dialog")).not.toBeNull();
    expect(document.querySelector<HTMLInputElement>("#draft")?.value).toBe(
      "还没提交",
    );
  });
});
