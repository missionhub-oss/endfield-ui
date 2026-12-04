/*
 * ToastProvider / useToast 的行为测试：队列、语气、操作、自动消失、悬停暂停、
 * 关闭与无障碍标记。视觉由演示页与像素审查负责。
 */
import { mount, type VueWrapper } from "@vue/test-utils";
import { defineComponent, h, nextTick } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import ToastProvider from "./ToastProvider.vue";
import { useToast, type ToastInput } from "./useToast";

const wrappers: VueWrapper[] = [];

function triggersFor(inputs: ToastInput[]) {
  return defineComponent({
    name: "ToastTrigger",
    setup() {
      const toast = useToast();
      return () =>
        h(
          "div",
          inputs.map((input, index) =>
            h(
              "button",
              {
                type: "button",
                "data-index": index,
                onClick: () => toast(input),
              },
              `弹出 ${index + 1}`,
            ),
          ),
        );
    },
  });
}

function setupMany(inputs: ToastInput[], props: Record<string, unknown> = {}) {
  const Trigger = triggersFor(inputs);
  const wrapper = mount(ToastProvider, {
    props,
    slots: { default: () => h(Trigger) },
    attachTo: document.body,
  });
  wrappers.push(wrapper);

  return {
    wrapper,
    async click(index = 0) {
      const button = wrapper.findAll("button")[index];
      if (!button) throw new Error(`没有第 ${index + 1} 个触发按钮`);
      await button.trigger("click");
      await nextTick();
    },
  };
}

function setup(input: ToastInput, props: Record<string, unknown> = {}) {
  return setupMany([input], props);
}

function toastNode(type?: string) {
  const all = [...document.querySelectorAll<HTMLElement>(".ef-toast")];
  return type ? all.find((node) => node.dataset.type === type) ?? null : all[0] ?? null;
}

/* 退场的 DOM 会多留 200ms；测试里把这段走完 */
async function settleLeave() {
  await nextTick();
  vi.advanceTimersByTime(500);
  await nextTick();
  await nextTick();
}

afterEach(() => {
  for (const wrapper of wrappers) wrapper.unmount();
  wrappers.length = 0;
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("ToastProvider", () => {
  it("弹出的一句话放在有名称、带 aria-live 的区域里，并 Teleport 到 body", async () => {
    const { wrapper, click } = setup("已保存");

    const viewport = document.querySelector(".ef-toast__viewport");
    expect(viewport).not.toBeNull();
    expect(viewport?.getAttribute("role")).toBe("region");
    expect(viewport?.getAttribute("aria-label")).toBe("通知");
    expect(viewport?.getAttribute("aria-live")).toBe("polite");
    expect(toastNode()).toBeNull();

    await click();

    const toast = toastNode();
    expect(toast).not.toBeNull();
    expect(toast?.textContent).toContain("已保存");
    // 黑底白字不随主题变
    expect(toast?.getAttribute("data-theme")).toBe("dark");
    expect(toast?.getAttribute("role")).toBe("dialog");
    // 它在 Teleport 的目标里，不在组件的挂载点里
    expect(document.body.contains(toast)).toBe(true);
    expect(wrapper.element.contains(toast)).toBe(false);
  });

  it("四种语气各配一个小图形；警告与失败用 alertdialog", async () => {
    const success = setup({ message: "已归档", tone: "success" });
    await success.click();
    const successToast = toastNode("success");
    expect(successToast).not.toBeNull();
    expect(successToast?.getAttribute("role")).toBe("dialog");
    expect(successToast?.querySelector(".ef-toast__icon--success")).not.toBeNull();

    const danger = setup({ message: "保存失败", tone: "danger" });
    await danger.click();
    const dangerToast = toastNode("danger");
    expect(dangerToast).not.toBeNull();
    expect(dangerToast?.getAttribute("role")).toBe("alertdialog");
    expect(dangerToast?.getAttribute("aria-live")).toBe("assertive");
    expect(dangerToast?.querySelector(".ef-toast__icon--danger")).not.toBeNull();

    const neutral = setup("已保存");
    await neutral.click();
    expect(toastNode("neutral")?.querySelector(".ef-toast__icon")).toBeNull();
  });

  it("带操作：点了执行并关掉这一条", async () => {
    vi.useFakeTimers();
    const onUndo = vi.fn();
    const { click } = setup({
      message: "已销毁 3 件物资",
      action: { label: "撤销", onClick: onUndo },
    });

    await click();
    const action = document.querySelector<HTMLButtonElement>(".ef-toast__action");
    expect(action?.textContent).toBe("撤销");
    // 带操作的提示同时出现关闭图标
    expect(document.querySelector(".ef-toast__close")).not.toBeNull();

    action?.click();
    await nextTick();
    expect(onUndo).toHaveBeenCalledTimes(1);
    await settleLeave();
    expect(toastNode()).toBeNull();
  });

  it("到时间自己消失；指针停上去暂停计时", async () => {
    vi.useFakeTimers();
    const { click } = setup("已保存", { duration: 2000 });
    await click();

    vi.advanceTimersByTime(1500);
    await nextTick();
    expect(toastNode()).not.toBeNull();

    const toast = toastNode();
    toast?.dispatchEvent(new MouseEvent("mouseenter"));
    vi.advanceTimersByTime(5000);
    await nextTick();
    expect(toastNode()).not.toBeNull();

    toast?.dispatchEvent(new MouseEvent("mouseleave"));
    vi.advanceTimersByTime(600);
    await nextTick();
    await settleLeave();
    expect(toastNode()).toBeNull();
  });

  it("duration 为 0 时一直留着，关闭图标可以手动关掉", async () => {
    vi.useFakeTimers();
    const { click } = setup({ message: "连接已断开", tone: "warning", duration: 0 });
    await click();
    expect(toastNode()?.getAttribute("role")).toBe("alertdialog");

    vi.advanceTimersByTime(10000);
    await nextTick();
    expect(toastNode()).not.toBeNull();

    document.querySelector<HTMLButtonElement>(".ef-toast__close")?.click();
    await settleLeave();
    expect(toastNode()).toBeNull();
  });

  it("同时只显示一条：新的替换旧的", async () => {
    vi.useFakeTimers();
    const { click } = setupMany(["第一条", "第二条"]);
    await click(0);
    expect(toastNode()?.textContent).toContain("第一条");

    await click(1);
    await nextTick();

    expect(toastNode("neutral")?.textContent).toContain("第二条");
    await settleLeave();
    expect(document.querySelectorAll(".ef-toast")).toHaveLength(1);
  });

  it("max 控制同时显示的上限，多出来的先替换最旧的", async () => {
    vi.useFakeTimers();
    const { click } = setupMany(["第一条", "第二条", "第三条"], {
      max: 2,
      duration: 0,
    });

    await click(0);
    await click(1);
    await click(2);
    await settleLeave();

    const toasts = [...document.querySelectorAll(".ef-toast")];
    expect(toasts).toHaveLength(2);
    expect(toasts.map((node) => node.textContent)).toEqual(["第二条", "第三条"]);
  });

  it("F6 把焦点送到最新一条提示上", async () => {
    vi.useFakeTimers();
    const { click } = setupMany(["第一条", "第二条"], { duration: 0 });
    await click(0);
    await click(1);
    await settleLeave();

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "F6" }));
    await nextTick();
    expect(document.activeElement).toBe(toastNode("neutral"));

    // 焦点落在提示上时暂停计时，操作和关闭都还来得及按
    vi.advanceTimersByTime(10000);
    await nextTick();
    expect(toastNode()).not.toBeNull();
  });

  it("在 ToastProvider 外面用 useToast 会直接报错", () => {
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const Orphan = defineComponent({
      setup() {
        useToast();
        return () => h("div");
      },
    });

    expect(() => mount(Orphan)).toThrow(/ToastProvider/);
    spy.mockRestore();
  });
});
