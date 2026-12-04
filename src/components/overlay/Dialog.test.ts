/*
 * Dialog 的行为测试：打开、标题/说明、关闭按钮、确认角色、尺寸与默认焦点。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { h } from "vue";
import Dialog from "./Dialog.vue";
import DialogClose from "./DialogClose.vue";
import Button from "../action/Button.vue";

const mounted: ReturnType<typeof mount>[] = [];

function mountAttached(component: Parameters<typeof mount>[0], options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(component, { attachTo: document.body, ...options });
  mounted.push(wrapper);
  return wrapper;
}

function panel() {
  return document.querySelector<HTMLElement>(".ef-dialog");
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  document.body.style.pointerEvents = "";
});

describe("Dialog", () => {
  it("点击触发按钮打开，标题、说明与行动区都在", async () => {
    const wrapper = mountAttached(Dialog, {
      props: {
        title: "归档这份报告",
        description: "归档后仍可在档案室找到。",
      },
      slots: {
        trigger: () => h(Button, null, () => "归档"),
        default: () => h("p", null, "正文"),
        footer: () =>
          h(DialogClose, null, () => h(Button, null, () => "取消")),
      },
    });

    expect(panel()).toBeNull();
    await wrapper.find("button").trigger("click");
    await flushPromises();

    expect(panel()?.textContent).toContain("归档这份报告");
    expect(panel()?.textContent).toContain("归档后仍可在档案室找到。");
    expect(panel()?.textContent).toContain("正文");
    expect(panel()?.getAttribute("role")).toBe("dialog");
    expect(panel()?.querySelector("h2")?.textContent).toContain("归档这份报告");
  });

  it("关闭图标可访问、点击即关", async () => {
    const wrapper = mountAttached(Dialog, {
      props: { defaultOpen: true, title: "关闭测试" },
    });

    await flushPromises();
    const close = document.querySelector<HTMLButtonElement>(
      'button[aria-label="关闭"]',
    );
    expect(close).not.toBeNull();

    close?.click();
    await flushPromises();
    expect(panel()).toBeNull();
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);
  });

  it("alert 使用 alertdialog 角色", async () => {
    mountAttached(Dialog, {
      props: { defaultOpen: true, alert: true, size: "sm", title: "销毁 3 件" },
    });

    await flushPromises();

    expect(panel()?.getAttribute("role")).toBe("alertdialog");
    expect(panel()?.getAttribute("data-size")).toBe("sm");
  });

  it("没有正文时焦点落在行动区第一个按钮", async () => {
    mountAttached(Dialog, {
      props: { defaultOpen: true, title: "确认" },
      slots: {
        footer: () => h(DialogClose, null, () => h(Button, null, () => "取消")),
      },
    });

    await flushPromises();

    expect(document.activeElement?.textContent).toContain("取消");
  });
});
