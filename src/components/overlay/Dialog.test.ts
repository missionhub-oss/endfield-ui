/*
 * Dialog 的行为测试：打开、标题/说明、关闭按钮、确认角色、尺寸与默认焦点，
 * 以及参考的主要交互路径：Esc 关闭与回焦、遮罩点击、alert 遮罩、受控 open、
 * 自定义 closeLabel、焦点锁定、长内容与窄屏的静态契约。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { flushPromises, mount, type ComponentMountingOptions } from "@vue/test-utils";import { afterEach, describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";
import Dialog from "./Dialog.vue";
import DialogClose from "./DialogClose.vue";
import Button from "../action/Button.vue";

/* vitest 配了 css:false，组件样式不会进 jsdom；直接读 SFC 做动效与布局契约检查 */
const sfc = readFileSync(resolve(process.cwd(), "src/components/overlay/Dialog.vue"), "utf8");
const style = sfc.slice(sfc.indexOf("<style"), sfc.lastIndexOf("</style>"));

const mounted: ReturnType<typeof mount>[] = [];

function mountAttached(component: Parameters<typeof mount>[0], options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(component, { attachTo: document.body, ...options });
  mounted.push(wrapper);
  return wrapper;
}

/* 受控用例要 setProps，单独用一个带 props 类型的入口 */
function mountDialog(options: ComponentMountingOptions<typeof Dialog> = {}) {
  const wrapper = mount(Dialog, { attachTo: document.body, ...options });
  mounted.push(wrapper);
  return wrapper;
}

function panel() {
  return document.querySelector<HTMLElement>(".ef-dialog");
}

function buttonByText(text: string) {
  return [...document.querySelectorAll<HTMLButtonElement>("button")].find(
    (button) => button.textContent?.trim() === text,
  );
}

function pressEscape(target: EventTarget = document) {
  target.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
  );
}

/* 遮罩点击：Reka 的 dismiss 由 pointerdown 触发，再等一个 tick 才关 */
async function clickBackdrop() {
  const backdrop = document.querySelector(".ef-dialog__backdrop");
  backdrop?.dispatchEvent(
    new PointerEvent("pointerdown", {
      bubbles: true,
      cancelable: true,
      pointerId: 1,
      pointerType: "mouse",
      button: 0,
    }),
  );
  await flushPromises();
  await nextTick();
  await flushPromises();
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

  it("Esc 关闭，焦点回到触发按钮", async () => {
    const wrapper = mountAttached(Dialog, {
      props: { title: "Esc 关闭" },
      slots: {
        trigger: () => h(Button, null, () => "打开"),
        default: () => h("button", null, "正文按钮"),
      },
    });

    const trigger = wrapper.find("button").element as HTMLButtonElement;
    trigger.focus();
    await wrapper.find("button").trigger("click");
    await flushPromises();
    expect(panel()).not.toBeNull();

    pressEscape();
    await flushPromises();

    expect(panel()).toBeNull();
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);
    expect(document.activeElement).toBe(trigger);
  });

  it("点遮罩关闭；alert 点遮罩保持，Esc 仍能关", async () => {
    const wrapper = mountAttached(Dialog, {
      props: { title: "遮罩" },
      slots: { trigger: () => h(Button, null, () => "打开") },
    });

    await wrapper.find("button").trigger("click");
    await flushPromises();
    await clickBackdrop();
    expect(panel()).toBeNull();

    /* 同一个测试文件里上一次关闭后，Reka 的 body 指针事件要等一拍才复位 */
    await flushPromises();
    document.body.style.pointerEvents = "";

    const alertWrapper = mountAttached(Dialog, {
      props: { title: "确认", alert: true, defaultOpen: true },
    });
    await flushPromises();
    await clickBackdrop();
    expect(panel()).not.toBeNull();

    pressEscape();
    await flushPromises();
    expect(panel()).toBeNull();
    expect(alertWrapper.emitted("update:open")?.at(-1)).toEqual([false]);
  });

  it("受控 open 跟着父组件的值开关", async () => {
    const wrapper = mountDialog({
      props: { open: false, title: "受控" },
      slots: { default: () => h("p", null, "正文") },
    });

    await flushPromises();
    expect(panel()).toBeNull();

    await wrapper.setProps({ open: true });
    await flushPromises();
    expect(panel()).not.toBeNull();

    document.querySelector<HTMLButtonElement>(".ef-dialog__close")?.click();
    await flushPromises();
    /* 父组件没改值，面板保持打开；关闭请求通过事件交出去 */
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);
    expect(panel()).not.toBeNull();

    await wrapper.setProps({ open: false });
    await flushPromises();
    expect(panel()).toBeNull();
  });

  it("closeLabel 换关闭图标的可访问名称", async () => {
    mountAttached(Dialog, {
      props: { defaultOpen: true, title: "名称", closeLabel: "收起弹窗" },
    });
    await flushPromises();

    expect(
      document.querySelector('button[aria-label="收起弹窗"]'),
    ).not.toBeNull();
    expect(document.querySelector('button[aria-label="关闭"]')).toBeNull();
  });

  it("Tab 在面板内循环，不离开对话框", async () => {
    mountAttached(Dialog, {
      props: { defaultOpen: true, title: "焦点锁定" },
      slots: {
        default: () => [
          h("button", { "data-focus": "first" }, "第一项"),
          h("button", { "data-focus": "last" }, "最后一项"),
        ],
        footer: () => h(DialogClose, null, () => h(Button, null, () => "完成")),
      },
    });
    await flushPromises();

    const first = document.querySelector<HTMLElement>('[data-focus="first"]')!;
    const last = document.querySelector<HTMLElement>('[data-focus="last"]')!;
    last.focus();
    last.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }),
    );
    expect(panel()?.contains(document.activeElement)).toBe(true);

    first.focus();
    first.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Tab",
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(panel()?.contains(document.activeElement)).toBe(true);
  });

  it("说明为空字符串时按没传处理", async () => {
    mountAttached(Dialog, {
      props: { defaultOpen: true, title: "空说明", description: "" },
      slots: { default: () => h("p", null, "正文") },
    });
    await flushPromises();

    expect(document.querySelector(".ef-dialog__description")).toBeNull();
    expect(panel()?.hasAttribute("aria-describedby")).toBe(false);
  });

  it("cornerArt 属性与 #corner-art 插槽等价", async () => {
    mountAttached(Dialog, {
      props: {
        defaultOpen: true,
        title: "线稿",
        cornerArt: h("svg", { "data-probe": "prop" }),
      },
    });
    await flushPromises();

    const art = panel()?.querySelector("[data-corner-art]");
    expect(art).not.toBeNull();
    expect(art?.querySelector('[data-probe="prop"]')).not.toBeNull();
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

  it("装饰暴露参考的 data 钩子，点阵带 data-variant", async () => {
    mountAttached(Dialog, {
      props: { defaultOpen: true, title: "装饰", ornament: true },
      slots: {
        "corner-art": () => h("svg"),
      },
    });

    await flushPromises();

    expect(panel()?.querySelector("[data-ornament]")).not.toBeNull();
    expect(panel()?.querySelector("[data-corner-art]")).not.toBeNull();
    expect(panel()?.querySelector(".ef-dialog__texture")?.getAttribute("data-variant")).toBe("dots");
  });

  it("面板带 data-open / data-closed 状态钩子", async () => {
    mountAttached(Dialog, {
      props: { defaultOpen: true, title: "状态钩子" },
    });
    await flushPromises();

    expect(panel()?.hasAttribute("data-open")).toBe(true);
    expect(panel()?.hasAttribute("data-closed")).toBe(false);
  });

  it("进出场只用过渡驱动，中断时从当前值折返", () => {
    /* 外观由 transition 插值；退场只写终值，起点交给 @starting-style */
    expect(style).toContain("transition:");
    expect(style).toContain("translate var(--ef-duration-base)");
    expect(style).toContain("opacity var(--ef-duration-fast)");
    expect(style).toContain("@starting-style");
    expect(style).toContain("translate: 0 var(--ef-motion-shift-lg)");

    /* 不再有关键帧覆盖当前值 */
    expect(style).not.toContain("ef-dialog-fade-in");
    expect(style).not.toContain("ef-dialog-lift-in");
    expect(style).not.toMatch(/@keyframes ef-dialog-(fade|lift)/);
  });

  it("三档宽度、滚动区与窄屏边距保持参考值", () => {
    expect(style).toContain("max-width: 30rem");
    expect(style).toContain("max-width: 40rem");
    expect(style).toContain("max-width: 65rem");
    expect(style).toContain("width: calc(100% - 2rem)");
    expect(style).toContain("max-height: calc(100% - 2rem)");
    expect(style).toContain("overscroll-behavior: contain");
    expect(style).toContain("overflow-y: auto");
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
