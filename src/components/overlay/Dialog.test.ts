/*
 * Dialog 的行为测试：打开、标题/说明、关闭按钮、确认角色、尺寸与默认焦点。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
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
  delete document.documentElement.dataset.theme;
  vi.restoreAllMocks();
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

  it("initialFocus 可以指定打开后的焦点", async () => {
    mountAttached(Dialog, {
      props: {
        defaultOpen: true,
        title: "交接",
        initialFocus: () =>
          document.querySelector<HTMLButtonElement>("[data-focus='save']"),
      },
      slots: {
        default: () => [
          h("button", { "data-focus": "cancel" }, "取消"),
          h("button", { "data-focus": "save" }, "保存"),
        ],
      },
    });

    await flushPromises();

    expect(document.activeElement?.getAttribute("data-focus")).toBe("save");
  });

  it("initialFocus 为 false 时不自动聚焦", async () => {
    mountAttached(Dialog, {
      props: { defaultOpen: true, title: "不聚焦", initialFocus: false },
      slots: { default: () => h("button", null, "正文按钮") },
    });

    await flushPromises();

    expect(document.activeElement).toBe(document.body);
  });

  it("finalFocus 决定关闭后的焦点", async () => {
    const target = document.createElement("button");
    target.textContent = "工具条";
    document.body.appendChild(target);

    mountAttached(Dialog, {
      props: { defaultOpen: true, title: "关闭后", finalFocus: () => target },
      slots: { default: () => h("p", null, "正文") },
    });
    await flushPromises();

    document.querySelector<HTMLButtonElement>(".ef-dialog__close")?.click();
    await flushPromises();

    expect(document.activeElement).toBe(target);
  });

  it("省略说明时不输出悬空的描述引用", async () => {
    mountAttached(Dialog, {
      props: { defaultOpen: true, title: "只有标题" },
    });

    await flushPromises();

    expect(panel()?.getAttribute("aria-labelledby")).toBeTruthy();
    expect(panel()?.hasAttribute("aria-describedby")).toBe(false);
  });

  it("标题与说明都渲染时保留 ARIA 关联", async () => {
    mountAttached(Dialog, {
      props: { defaultOpen: true, title: "可访问", description: "说明" },
    });

    await flushPromises();

    const labelledBy = panel()?.getAttribute("aria-labelledby");
    const describedBy = panel()?.getAttribute("aria-describedby");
    expect(labelledBy).toBeTruthy();
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(labelledBy!)).not.toBeNull();
    expect(document.getElementById(describedBy!)).not.toBeNull();
  });

  it("省略标题和说明时不输出悬空引用", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    mountAttached(Dialog, {
      props: { defaultOpen: true },
      slots: { default: () => h("p", null, "正文") },
    });

    await flushPromises();

    expect(panel()?.hasAttribute("aria-labelledby")).toBe(false);
    expect(panel()?.hasAttribute("aria-describedby")).toBe(false);
  });

  it("装饰暴露参考的 data 钩子", async () => {
    mountAttached(Dialog, {
      props: { defaultOpen: true, title: "装饰", ornament: true },
      slots: {
        "corner-art": () => h("svg"),
      },
    });

    await flushPromises();

    expect(panel()?.querySelector("[data-ornament]")).not.toBeNull();
    expect(panel()?.querySelector("[data-corner-art]")).not.toBeNull();
  });

  it("根主题不写到浮层上，打开期间跟随页面切换", async () => {
    document.documentElement.dataset.theme = "dark";
    mountAttached(Dialog, {
      props: { defaultOpen: true, title: "主题" },
    });
    await flushPromises();
    expect(panel()?.hasAttribute("data-theme")).toBe(false);
    expect(
      document.querySelector(".ef-dialog__backdrop")?.hasAttribute("data-theme"),
    ).toBe(false);

    document.documentElement.dataset.theme = "light";
    await flushPromises();
    expect(panel()?.hasAttribute("data-theme")).toBe(false);
  });

  it("触发处的局部主题会带到浮层上", async () => {
    const host = document.createElement("div");
    host.dataset.theme = "dark";
    document.body.appendChild(host);

    const wrapper = mount(Dialog, {
      attachTo: host,
      props: { title: "局部主题" },
      slots: { trigger: () => h("button", null, "打开") },
    });
    mounted.push(wrapper);

    await wrapper.find("button").trigger("click");
    await flushPromises();

    expect(panel()?.getAttribute("data-theme")).toBe("dark");
  });
});
