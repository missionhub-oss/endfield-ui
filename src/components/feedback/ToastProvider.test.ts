/*
 * ToastProvider / useToast 的行为测试：队列、语气、操作、自动消失、悬停/焦点暂停、
 * 关闭、F6 焦点链与守卫、Escape、划走与反向取消、多 Provider id、max 上限、
 * 富内容播报、原生入口，以及无障碍标记。视觉由演示页与像素审查负责。
 */
import { mount, type VueWrapper } from "@vue/test-utils";
import { defineComponent, h, nextTick } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import ToastProvider, { useToast, type ToastInput } from "./ToastProvider.vue";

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
    // 静止的单条不写 transform：根节点不建立层叠上下文
    expect(toast?.style.transform).toBe("none");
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
    // 未聚焦时根节点从可访问树里藏起来，另用隐藏的 role=alert 播报
    expect(dangerToast?.getAttribute("aria-hidden")).toBe("true");
    expect(
      document.querySelector(".ef-toast__announcer [role=alert]")?.textContent,
    ).toContain("保存失败");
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

  it("正文和操作标签可以放节点；警告的隐藏副本仍读得出文字", async () => {
    const rich = setup({
      message: h("span", { class: "rich-message" }, [
        "已归档 ",
        h("strong", null, "3 份报告"),
      ]),
      tone: "success",
    });
    await rich.click();

    const message = document.querySelector(".ef-toast__message .rich-message");
    expect(message?.textContent).toContain("已归档 3 份报告");
    expect(message?.querySelector("strong")?.textContent).toBe("3 份报告");

    const label = setup({
      message: "已销毁 1 件物资",
      action: { label: h("em", null, "撤销"), onClick: () => {} },
    });
    await label.click();
    expect(document.querySelector(".ef-toast__action em")?.textContent).toBe("撤销");

    // 直接给节点，不套选项对象
    const bare = setup(h("strong", { class: "bare-message" }, "直接节点"));
    await bare.click();
    const bareNode = [...document.querySelectorAll(".ef-toast__message .bare-message")].at(-1);
    expect(bareNode?.textContent).toBe("直接节点");

    const danger = setup({ message: h("strong", null, "保存失败"), tone: "danger" });
    await danger.click();
    const alerts = [...document.querySelectorAll(".ef-toast__announcer [role=alert]")];
    expect(alerts.some((node) => node.textContent?.includes("保存失败"))).toBe(true);
  });

  it("自定义操作节点拿到 close，自己决定什么时候关", async () => {
    vi.useFakeTimers();
    const onAction = vi.fn();
    const { click } = setup({
      message: "已销毁 1 件物资",
      action: {
        label: (close) =>
          h(
            "button",
            {
              type: "button",
              class: "custom-action",
              onClick: () => {
                onAction();
                close();
              },
            },
            "处理",
          ),
      },
    });

    await click();
    const action = document.querySelector<HTMLButtonElement>(".custom-action");
    expect(action?.textContent).toBe("处理");
    // 自定义节点不再套一层内置按钮
    expect(action?.closest(".ef-toast__action")).toBeNull();

    action?.click();
    await nextTick();
    expect(onAction).toHaveBeenCalledTimes(1);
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

    const viewport = document.querySelector(".ef-toast__viewport");
    viewport?.dispatchEvent(new MouseEvent("mouseenter"));
    vi.advanceTimersByTime(5000);
    await nextTick();
    expect(toastNode()).not.toBeNull();

    viewport?.dispatchEvent(new MouseEvent("mouseleave"));
    vi.advanceTimersByTime(600);
    await nextTick();
    await settleLeave();
    expect(toastNode()).toBeNull();
  });

  it("悬停时替换旧条，新的仍从暂停开始；离开后继续计时", async () => {
    vi.useFakeTimers();
    const { click } = setupMany(["第一条", "第二条"], { duration: 2000 });
    await click(0);

    const viewport = document.querySelector(".ef-toast__viewport");
    viewport?.dispatchEvent(new MouseEvent("mouseenter"));
    vi.advanceTimersByTime(500);

    // 新条替换旧条时，旧的移除会清一次区域状态；暂停要跟着新条走
    await click(1);
    vi.advanceTimersByTime(5000);
    await nextTick();
    const current = [...document.querySelectorAll<HTMLElement>(".ef-toast")].at(-1);
    expect(current?.textContent).toContain("第二条");

    viewport?.dispatchEvent(new MouseEvent("mouseleave"));
    vi.advanceTimersByTime(2000);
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

    // 没有悬停/聚焦时，关闭按钮先不给读屏
    const close = document.querySelector<HTMLButtonElement>(".ef-toast__close");
    expect(close?.getAttribute("aria-hidden")).toBe("true");
    document.querySelector(".ef-toast__viewport")?.dispatchEvent(new MouseEvent("mouseenter"));
    await nextTick();
    expect(close?.getAttribute("aria-hidden")).toBeNull();

    close?.click();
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

    const current = [
      ...document.querySelectorAll<HTMLElement>('.ef-toast[data-type="neutral"]'),
    ].at(-1);
    expect(current?.textContent).toContain("第二条");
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

    const toasts = [...document.querySelectorAll<HTMLElement>(".ef-toast")];
    expect(toasts).toHaveLength(2);
    expect(toasts.map((node) => node.textContent)).toEqual(["第二条", "第三条"]);

    const [older, newer] = toasts;
    if (!older || !newer) throw new Error("两条提示没有排好");
    // 两条不再叠在同一个点上：旧的往上让出一整条的高度
    expect(older.style.transform).toContain("100%");
    expect(older.style.transform).toContain("0.5rem");
    expect(newer.style.transform).not.toContain("100%");
  });

  it("F6 把焦点送到通知区域，提示本身在 Tab 顺序里", async () => {
    vi.useFakeTimers();
    const { click } = setupMany(["第一条", "第二条"], { duration: 0 });
    await click(0);
    await click(1);
    await settleLeave();

    const viewport = document.querySelector<HTMLElement>(".ef-toast__viewport");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "F6" }));
    await nextTick();
    expect(document.activeElement).toBe(viewport);

    const toast = toastNode();
    expect(toast?.getAttribute("tabindex")).toBe("0");
    expect(toast?.getAttribute("aria-modal")).toBe("false");

    // 焦点在区域里时暂停计时，操作和关闭都还来得及按
    vi.advanceTimersByTime(10000);
    await nextTick();
    expect(toastNode()).not.toBeNull();
  });

  it("窗口切走时暂停计时，回来继续", async () => {
    vi.useFakeTimers();
    const { click } = setup("已保存", { duration: 2000 });
    await click();

    vi.advanceTimersByTime(1000);
    window.dispatchEvent(new Event("blur"));
    vi.advanceTimersByTime(5000);
    await nextTick();
    expect(toastNode()).not.toBeNull();

    window.dispatchEvent(new Event("focus"));
    vi.advanceTimersByTime(1200);
    await nextTick();
    await settleLeave();
    expect(toastNode()).toBeNull();
  });

  it("焦点在提示里时按 Escape 收起", async () => {
    vi.useFakeTimers();
    const { click } = setup({ message: "连接已断开", tone: "warning", duration: 0 });
    await click();

    const toast = toastNode();
    toast?.focus();
    toast?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await settleLeave();
    expect(toastNode()).toBeNull();
  });

  it("关掉焦点所在的提示，焦点回到 F6 之前的元素", async () => {
    vi.useFakeTimers();
    const { wrapper, click } = setup({ message: "连接已断开", tone: "warning", duration: 0 });
    const trigger = wrapper.findAll("button")[0];
    if (!trigger) throw new Error("没有触发按钮");
    trigger.element.focus();
    await click();

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "F6" }));
    await nextTick();
    const viewport = document.querySelector<HTMLElement>(".ef-toast__viewport");
    expect(document.activeElement).toBe(viewport);

    const close = document.querySelector<HTMLButtonElement>(".ef-toast__close");
    close?.focus();
    close?.click();
    await settleLeave();

    expect(toastNode()).toBeNull();
    expect(document.activeElement).toBe(trigger.element);
  });

  it("划走：跟手、没划够回原位、划够了收起", async () => {
    vi.useFakeTimers();
    const { click } = setup({ message: "连接已断开", tone: "warning", duration: 0 });
    await click();

    const toast = toastNode();
    if (!toast) throw new Error("提示没有渲染出来");
    const pointer = (type: string, x: number) =>
      toast.dispatchEvent(
        new MouseEvent(type, {
          bubbles: true,
          cancelable: true,
          clientX: x,
          clientY: 100,
          button: 0,
        }),
      );

    pointer("pointerdown", 100);
    pointer("pointermove", 104); // 第一次移动重新起算
    pointer("pointermove", 114);
    pointer("pointermove", 124); // 指针走了 20px
    await nextTick();
    expect(toast.style.transform).toContain("20px");
    expect(toast.hasAttribute("data-swiping")).toBe(true);

    pointer("pointerup", 124);
    await nextTick();
    // 回到原位后 transform 收掉，根节点不继续留一个层叠上下文
    expect(toast.style.transform).toBe("none");
    expect(toast.hasAttribute("data-swiping")).toBe(false);
    expect(toastNode()).not.toBeNull();

    pointer("pointerdown", 100);
    pointer("pointermove", 104);
    pointer("pointermove", 160); // 划够 40px 阈值
    pointer("pointerup", 160);
    await settleLeave();
    expect(toastNode()).toBeNull();
  });

  it("警告的隐藏副本直接渲染节点：组件型正文也有字", async () => {
    const Notice = defineComponent({
      name: "ToastProbeNotice",
      setup: () => () => h("span", null, ["网络", h("strong", null, "中断")]),
    });
    const { click } = setup({ message: h(Notice), tone: "danger" });
    await click();

    const alert = document.querySelector(".ef-toast__announcer [role=alert]");
    expect(alert?.textContent).toContain("网络中断");
    // 副本是独立挂载的一份：不在可见提示里，不会和正文共用同一个 DOM
    expect(toastNode()?.contains(alert ?? null)).toBe(false);
  });

  it("带 message 属性的组件节点仍按正文渲染，不当成选项对象", async () => {
    const MessageLike = defineComponent({
      name: "ToastMessageLike",
      props: { message: { type: String, required: true } },
      setup: (props) => () => h("span", { class: "message-like" }, props.message),
    });

    const { click } = setup(h(MessageLike, { message: "组件正文" }));
    await click();

    const node = document.querySelector(".ef-toast__message .message-like");
    expect(node?.textContent).toBe("组件正文");
    // 被当成 options 的话，这句话会变成字符串 "组件正文" 直接渲染，组件本身不出现
    expect(document.querySelector(".ef-toast__message")?.textContent).toBe("组件正文");
  });

  it("action.label 为空时不渲染空按钮，但关闭图标仍在", async () => {
    const { click } = setup({
      message: "已销毁 1 件物资",
      action: { label: "", onClick: () => {} },
    });
    await click();

    expect(document.querySelector(".ef-toast__action")).toBeNull();
    expect(document.querySelector(".ef-toast__close")).not.toBeNull();
  });

  it("F6 聚焦后隐藏播报副本撤下，离开焦点再放回来仍读得出字", async () => {
    const Notice = defineComponent({
      name: "ToastProbeNotice2",
      setup: () => () => h("span", null, ["磁盘", h("strong", null, "已满")]),
    });
    const { click } = setup({ message: h(Notice), tone: "warning" });
    await click();

    const alertOf = () =>
      document.querySelector(".ef-toast__announcer [role=alert]")?.textContent;
    expect(alertOf()).toContain("磁盘已满");

    // 键盘进入区域：根节点解除 aria-hidden，隐藏副本要让位
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "F6" }));
    await nextTick();
    expect(document.querySelector(".ef-toast__announcer")).toBeNull();
    expect(toastNode()?.getAttribute("aria-hidden")).toBeNull();

    // 焦点离开区域：副本回来，且仍是独立挂载的一份节点
    (document.activeElement as HTMLElement | null)?.blur();
    await nextTick();
    expect(alertOf()).toContain("磁盘已满");
  });

  it("视口与内容输出 data-expanded / data-behind 钩子", async () => {
    const { click } = setup("已保存");
    await click();

    const viewport = document.querySelector<HTMLElement>(".ef-toast__viewport");
    const content = document.querySelector<HTMLElement>(".ef-toast__content");
    // 静止的单条：没有展开，也没有“在后面”
    expect(viewport?.hasAttribute("data-expanded")).toBe(false);
    expect(content?.hasAttribute("data-expanded")).toBe(false);
    expect(content?.hasAttribute("data-behind")).toBe(false);

    viewport?.dispatchEvent(new MouseEvent("mouseenter"));
    await nextTick();
    expect(viewport?.hasAttribute("data-expanded")).toBe(true);
    expect(toastNode()?.hasAttribute("data-expanded")).toBe(true);
    expect(content?.hasAttribute("data-expanded")).toBe(true);
  });

  it("两个 Provider 的提示 id 不重复，aria-labelledby 各指各的", async () => {
    const first = setup("第一份");
    const second = setup("第二份");
    await first.click();
    await second.click();

    const nodes = [...document.querySelectorAll<HTMLElement>(".ef-toast")];
    expect(nodes).toHaveLength(2);
    const ids = nodes.map((node) => node.dataset.toastId);
    expect(new Set(ids).size).toBe(2);

    for (const node of nodes) {
      const labelledBy = node.getAttribute("aria-labelledby");
      const message = document.getElementById(labelledBy ?? "");
      expect(message).not.toBeNull();
      expect(node.contains(message)).toBe(true);
    }
  });

  it("max 超过上限时按 3 条封顶", async () => {
    vi.useFakeTimers();
    const { click } = setupMany(["一", "二", "三", "四", "五"], {
      max: 10,
      duration: 0,
    });
    for (let index = 0; index < 5; index += 1) await click(index);
    await settleLeave();

    const toasts = [...document.querySelectorAll(".ef-toast")];
    expect(toasts).toHaveLength(3);
    expect(toasts.map((node) => node.textContent)).toEqual(["三", "四", "五"]);

    // 越靠后的越新；只有最上面那条不是 behind
    const contents = toasts.map((node) =>
      node.querySelector<HTMLElement>(".ef-toast__content"),
    );
    expect(contents.map((node) => node?.hasAttribute("data-behind"))).toEqual([
      true,
      true,
      false,
    ]);
  });

  it("鼠标焦点不进入键盘展开态，指针移动与离开按参考暂停/恢复", async () => {
    vi.useFakeTimers();
    const { click } = setup("已保存", { duration: 2000 });
    await click();

    const viewport = document.querySelector<HTMLElement>(".ef-toast__viewport");
    expect(viewport?.hasAttribute("data-expanded")).toBe(false);

    viewport?.dispatchEvent(new MouseEvent("mouseenter"));
    await nextTick();
    expect(viewport?.hasAttribute("data-expanded")).toBe(true);
    vi.advanceTimersByTime(5000);
    expect(toastNode()).not.toBeNull();

    // 只发 mousemove 也应维持悬停：替换后的新条不能偷偷开始计时
    viewport?.dispatchEvent(new MouseEvent("mousemove"));
    vi.advanceTimersByTime(5000);
    expect(toastNode()).not.toBeNull();

    viewport?.dispatchEvent(new MouseEvent("mouseleave"));
    vi.advanceTimersByTime(2500);
    await settleLeave();
    expect(toastNode()).toBeNull();
  });

  it("键盘焦点进入区域会暂停计时并展开；焦点移出后继续", async () => {
    vi.useFakeTimers();
    const { click } = setup("已保存", { duration: 2000 });
    await click();

    const toast = toastNode();
    if (!toast) throw new Error("提示没有渲染出来");
    const viewport = document.querySelector<HTMLElement>(".ef-toast__viewport");

    // Tab 进入提示本身：模拟键盘来源
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
    toast.focus();
    await nextTick();
    expect(viewport?.hasAttribute("data-expanded")).toBe(true);

    vi.advanceTimersByTime(5000);
    expect(toastNode()).not.toBeNull();

    (document.activeElement as HTMLElement | null)?.blur();
    vi.advanceTimersByTime(2500);
    await settleLeave();
    expect(toastNode()).toBeNull();
  });

  it("划出阈值后回退 10px 视为反悔，松手不收起", async () => {
    vi.useFakeTimers();
    const { click } = setup({ message: "连接已断开", tone: "warning", duration: 0 });
    await click();

    const toast = toastNode();
    if (!toast) throw new Error("提示没有渲染出来");
    const pointer = (type: string, x: number) =>
      toast.dispatchEvent(
        new MouseEvent(type, {
          bubbles: true,
          cancelable: true,
          clientX: x,
          clientY: 100,
          button: 0,
        }),
      );

    pointer("pointerdown", 100);
    pointer("pointermove", 104); // 第一次移动重新起算
    pointer("pointermove", 164); // 划出 60px，越过阈值
    await nextTick();
    expect(toast.getAttribute("data-swipe-direction")).toBe("right");

    pointer("pointermove", 145); // 回退 19px（松手时仍有 41px），已经算反悔
    pointer("pointerup", 145);
    await settleLeave();

    expect(toastNode()).not.toBeNull();
    expect(toast.style.transform).toBe("none");
    expect(toast.hasAttribute("data-swipe-direction")).toBe(false);
  });

  it("F6 后焦点守卫补齐 Tab 链：转到末尾守卫回到原触发点", async () => {
    vi.useFakeTimers();
    const { wrapper, click } = setupMany(["第一条"], { duration: 0 });
    const trigger = wrapper.findAll("button")[0];
    if (!trigger) throw new Error("没有触发按钮");
    trigger.element.focus();
    await click(0);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "F6" }));
    await nextTick();

    const guard = document.querySelector<HTMLElement>('[data-ef-toast-guard="end"]');
    expect(guard).not.toBeNull();
    guard?.focus();
    await nextTick();

    expect(document.activeElement).toBe(trigger.element);
  });

  it("max 调小时立刻裁掉多出来的旧条", async () => {
    vi.useFakeTimers();
    const { wrapper, click } = setupMany(["一", "二", "三"], {
      max: 3,
      duration: 0,
    });
    for (let index = 0; index < 3; index += 1) await click(index);
    await settleLeave();
    expect(document.querySelectorAll(".ef-toast")).toHaveLength(3);

    await wrapper.setProps({ max: 1 });
    await settleLeave();
    expect(document.querySelectorAll(".ef-toast")).toHaveLength(1);
    expect(toastNode()?.textContent).toContain("三");
  });

  it("max 给非有限数时按默认 1 条处理", async () => {
    vi.useFakeTimers();
    const { click } = setupMany(["一", "二"], {
      max: Number.NaN,
      duration: 0,
    });
    await click(0);
    await click(1);
    await settleLeave();

    const toasts = [...document.querySelectorAll(".ef-toast")];
    expect(toasts).toHaveLength(1);
    expect(toasts[0]?.textContent).toContain("二");
  });

  it("Provider 暴露 toast / dismiss，原生自定义元素也能直接调用", async () => {
    const wrapper = mount(ToastProvider, { attachTo: document.body });
    wrappers.push(wrapper);

    // defineExpose 会挂到 wrapper.vm；defineCustomElement 再把它们镜像到元素上
    const exposed = wrapper.vm as unknown as {
      toast: (input: ToastInput) => string;
      dismiss: (id?: string) => void;
    };
    expect(typeof exposed.toast).toBe("function");
    expect(typeof exposed.dismiss).toBe("function");

    const id = exposed.toast("原生用法");
    await nextTick();
    expect(toastNode()?.textContent).toContain("原生用法");

    exposed.dismiss(id);
    await nextTick();
    expect(toastNode()).toBeNull();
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
