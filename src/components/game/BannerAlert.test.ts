/*
 * BannerAlert 行为测试：alertdialog 语义、确认回调、hideCancel、否决、
 * 默认焦点、关闭回焦与受控 v-model:open。
 */
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, nextTick, ref } from "vue";
import BannerAlert from "./BannerAlert.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

async function flush() {
  await nextTick();
  await nextTick();
  await new Promise((resolve) => window.setTimeout(resolve, 0));
  await nextTick();
}

function buttonByText(text: string) {
  return Array.from(document.body.querySelectorAll("button")).find((button) =>
    button.textContent?.includes(text),
  ) as HTMLButtonElement | undefined;
}

describe("BannerAlert", () => {
  it("渲染 alertdialog，确认后跑回调并关闭", async () => {
    const onConfirm = vi.fn();
    mount(BannerAlert, {
      props: { title: "移除物品", defaultOpen: true, onConfirm },
      slots: { default: "<p>确定移除这件物品吗？</p>" },
      attachTo: document.body,
    });
    await flush();

    expect(document.body.querySelector('[role="alertdialog"]')).not.toBeNull();
    expect(
      document.body.querySelector('[role="alertdialog"]')?.getAttribute("aria-modal"),
    ).toBe("true");
    expect(document.body.textContent).toContain("确定移除这件物品吗？");

    buttonByText("确认")?.click();
    await flush();

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(document.body.querySelector('[role="alertdialog"]')).toBeNull();
  });

  it("hideCancel 只留确认按钮", async () => {
    mount(BannerAlert, {
      props: { title: "资料已更新", defaultOpen: true, hideCancel: true },
      attachTo: document.body,
    });
    await flush();

    expect(buttonByText("取消")).toBeUndefined();
    expect(buttonByText("确认")).toBeDefined();
  });

  it("确认返回 false 时保持打开", async () => {
    mount(BannerAlert, {
      props: {
        title: "保持打开",
        defaultOpen: true,
        onConfirm: () => false,
      },
      attachTo: document.body,
    });
    await flush();

    buttonByText("确认")?.click();
    await flush();

    expect(document.body.querySelector('[role="alertdialog"]')).not.toBeNull();
  });

  it("省略 initialFocus 时焦点落在取消按钮", async () => {
    mount(BannerAlert, {
      props: { title: "默认焦点", defaultOpen: true },
      attachTo: document.body,
    });
    await flush();

    expect(document.activeElement).toBe(buttonByText("取消"));
  });

  it("hideCancel 时默认焦点落在确认按钮", async () => {
    mount(BannerAlert, {
      props: { title: "只确认", defaultOpen: true, hideCancel: true },
      attachTo: document.body,
    });
    await flush();

    expect(document.activeElement).toBe(buttonByText("确认"));
  });

  it("关闭后焦点回到触发按钮", async () => {
    mount(BannerAlert, {
      props: { title: "回焦" },
      slots: { trigger: "<button>打开</button>", default: "<p>正文</p>" },
      attachTo: document.body,
    });
    await flush();

    const trigger = buttonByText("打开") as HTMLButtonElement;
    trigger.focus();
    trigger.click();
    await flush();

    expect(document.activeElement).toBe(buttonByText("取消"));

    buttonByText("确认")?.click();
    await flush();

    expect(document.body.querySelector('[role="alertdialog"]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("受控 v-model:open 能在弹窗内确认关闭", async () => {
    const onConfirm = vi.fn();
    const Host = defineComponent({
      components: { BannerAlert },
      setup() {
        const open = ref(true);
        return { open, onConfirm };
      },
      template: `
        <BannerAlert v-model:open="open" title="受控" :on-confirm="onConfirm">
          <p>受控正文</p>
        </BannerAlert>
      `,
    });

    mount(Host, { attachTo: document.body });
    await flush();

    expect(document.body.querySelector('[role="alertdialog"]')).not.toBeNull();

    buttonByText("确认")?.click();
    await flush();

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(document.body.querySelector('[role="alertdialog"]')).toBeNull();
  });

  it("受控 v-model:open 能用 Esc 关闭", async () => {
    const Host = defineComponent({
      components: { BannerAlert },
      setup() {
        const open = ref(true);
        return { open };
      },
      template: `
        <BannerAlert v-model:open="open" title="受控 Esc">
          <p>受控正文</p>
        </BannerAlert>
      `,
    });

    mount(Host, { attachTo: document.body });
    await flush();

    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
    await flush();

    expect(document.body.querySelector('[role="alertdialog"]')).toBeNull();
  });
});
