/*
 * FullWidthAlert 行为测试：面板语义、按钮、hideCancel。
 */
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import FullWidthAlert from "./FullWidthAlert.vue";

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

describe("FullWidthAlert", () => {
  it("渲染 alertdialog，确认后关闭", async () => {
    const onConfirm = vi.fn();
    mount(FullWidthAlert, {
      props: { title: "确认退出", defaultOpen: true, onConfirm },
      slots: { default: "<p>未保存的修改会被放弃。</p>" },
      attachTo: document.body,
    });
    await flush();

    expect(document.body.querySelector('[role="alertdialog"]')).not.toBeNull();
    expect(
      document.body.querySelector('[role="alertdialog"]')?.getAttribute("aria-modal"),
    ).toBe("true");
    expect(document.body.textContent).toContain("未保存的修改会被放弃。");

    buttonByText("确认")?.click();
    await flush();

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(document.body.querySelector('[role="alertdialog"]')).toBeNull();
  });

  it("hideCancel 只留确认按钮", async () => {
    mount(FullWidthAlert, {
      props: { title: "只确认", defaultOpen: true, hideCancel: true },
      attachTo: document.body,
    });
    await flush();

    expect(buttonByText("取消")).toBeUndefined();
    expect(buttonByText("确认")).toBeDefined();
  });

  it("取消走 onCancel", async () => {
    const onCancel = vi.fn();
    mount(FullWidthAlert, {
      props: { title: "取消", defaultOpen: true, onCancel },
      attachTo: document.body,
    });
    await flush();

    buttonByText("取消")?.click();
    await flush();

    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
