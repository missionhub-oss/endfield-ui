/*
 * BannerAlert 行为测试：alertdialog 语义、确认回调、hideCancel、否决。
 */
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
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
});
