/*
 * AnimatedDialog 行为测试：打开、标题、关闭回调、否决关闭。
 * 动画在测试环境里被 CSS 关闭，只看行为。
 */
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import AnimatedDialog from "./AnimatedDialog.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

async function flush() {
  await nextTick();
  await nextTick();
  await new Promise((resolve) => window.setTimeout(resolve, 0));
  await nextTick();
}

describe("AnimatedDialog", () => {
  it("点触发元素打开，标题可见，关闭按钮走 onClose", async () => {
    const onClose = vi.fn();
    mount(AnimatedDialog, {
      props: { title: "物品详情", onClose },
      slots: {
        trigger: '<button id="open">打开</button>',
        default: "<p>弹窗正文</p>",
      },
      attachTo: document.body,
    });

    const trigger = document.body.querySelector("#open") as HTMLButtonElement;
    trigger.click();
    await flush();

    const dialog = document.body.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog?.getAttribute("aria-modal")).toBe("true");
    expect(dialog?.textContent).toContain("物品详情");
    expect(dialog?.textContent).toContain("弹窗正文");

    const close = document.body.querySelector(
      ".ef-animated-dialog__close",
    ) as HTMLButtonElement;
    close.click();
    await flush();

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(document.body.querySelector('[role="dialog"]')).toBeNull();
  });

  it("onClose 返回 false 时保持打开", async () => {
    mount(AnimatedDialog, {
      props: { title: "保留修改", defaultOpen: true, onClose: () => false },
      attachTo: document.body,
    });
    await flush();

    const close = document.body.querySelector(
      ".ef-animated-dialog__close",
    ) as HTMLButtonElement;
    close.click();
    await flush();

    expect(document.body.querySelector('[role="dialog"]')).not.toBeNull();
  });

  it("默认打开时正文第一个控件先获焦", async () => {
    mount(AnimatedDialog, {
      props: { title: "焦点", defaultOpen: true },
      slots: {
        default:
          '<button id="first">第一个</button><button id="second">第二个</button>',
      },
      attachTo: document.body,
    });
    await flush();

    expect(document.activeElement?.id).toBe("first");
  });
});
