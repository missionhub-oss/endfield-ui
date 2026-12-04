/*
 * AnimatedDialog 行为测试：打开、标题、关闭回调、否决关闭、
 * 非模态嵌入、焦点开关和传送门里的局部主题。
 * 动画在测试环境里被 CSS 关闭，只看行为。
 */
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, nextTick } from "vue";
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

  it("正文没有控件时焦点落在弹窗本身", async () => {
    mount(AnimatedDialog, {
      props: { title: "纯说明", defaultOpen: true },
      slots: { default: "<p>只有说明文字。</p>" },
      attachTo: document.body,
    });
    await flush();

    expect(document.activeElement).toBe(
      document.body.querySelector('[role="dialog"]'),
    );
  });

  it("container + modal=false 时不写 aria-modal，initialFocus=false 不抢焦点", async () => {
    const outside = document.createElement("button");
    outside.id = "outside";
    document.body.appendChild(outside);
    outside.focus();

    const stage = document.createElement("div");
    stage.id = "stage";
    document.body.appendChild(stage);

    mount(AnimatedDialog, {
      props: {
        title: "嵌入",
        open: true,
        modal: false,
        initialFocus: false,
        container: stage,
      },
      slots: { default: '<button id="inside">里面</button>' },
      attachTo: document.body,
    });
    await flush();

    const dialog = stage.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog?.hasAttribute("aria-modal")).toBe(false);
    expect(document.activeElement).toBe(outside);
  });

  it("把触发处的 data-theme / data-choice 带进传送门", async () => {
    const Wrapper = defineComponent({
      components: { AnimatedDialog },
      template: `
        <div data-theme="dark" data-choice="diamond">
          <AnimatedDialog title="主题">
            <template #trigger><button id="open">打开</button></template>
            <p>正文</p>
          </AnimatedDialog>
        </div>
      `,
    });

    mount(Wrapper, { attachTo: document.body });
    await flush();

    (document.body.querySelector("#open") as HTMLButtonElement).click();
    await flush();

    const dialog = document.body.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog?.closest('[data-theme="dark"]')).not.toBeNull();
    expect(dialog?.closest('[data-choice="diamond"]')).not.toBeNull();
  });

  it("分槽类名按顺序加到对应节点", async () => {
    mount(AnimatedDialog, {
      props: {
        title: "类名",
        defaultOpen: true,
        classNames: {
          backdrop: "demo-backdrop",
          alert: "demo-alert",
          header: "demo-header",
          title: "demo-title",
          contentContainer: "demo-content",
          footer: "demo-footer",
          close: "demo-close",
        },
      },
      slots: { default: "<p>正文</p>" },
      attachTo: document.body,
    });
    await flush();

    for (const name of [
      "backdrop",
      "alert",
      "header",
      "title",
      "content",
      "footer",
      "close",
    ])
      expect(
        document.body.querySelector(`.demo-${name}`),
        name,
      ).not.toBeNull();
  });
});
