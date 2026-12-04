/*
 * FullWidthAlert 行为测试：面板语义、按钮、hideCancel。
 */
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import FullWidthAlert from "./FullWidthAlert.vue";

afterEach(() => {
  vi.restoreAllMocks();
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

/* 临时把滚动尺寸换成固定值，返回恢复函数 */
function stubScrollMetrics(scrollHeightValue: number, clientHeightValue: number) {
  const scrollHeight = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    "scrollHeight",
  );
  const clientHeight = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    "clientHeight",
  );

  Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
    configurable: true,
    get: () => scrollHeightValue,
  });
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    configurable: true,
    get: () => clientHeightValue,
  });

  return () => {
    if (scrollHeight) {
      Object.defineProperty(
        HTMLElement.prototype,
        "scrollHeight",
        scrollHeight,
      );
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, "scrollHeight");
    }
    if (clientHeight) {
      Object.defineProperty(
        HTMLElement.prototype,
        "clientHeight",
        clientHeight,
      );
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, "clientHeight");
    }
  };
}

function stubRect(element: Element, height: number) {
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: 200,
    bottom: height,
    width: 200,
    height,
    toJSON: () => ({}),
  } as DOMRect);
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

  it("modal=false 不再宣告 aria-modal", async () => {
    mount(FullWidthAlert, {
      props: { title: "非模态", defaultOpen: true, modal: false },
      attachTo: document.body,
    });
    await flush();

    expect(
      document.body
        .querySelector('[role="alertdialog"]')
        ?.getAttribute("aria-modal"),
    ).toBeNull();
  });

  it("没有 description 时不渲染空描述节点", async () => {
    mount(FullWidthAlert, {
      props: { title: "没有说明", defaultOpen: true },
      attachTo: document.body,
    });
    await flush();

    expect(
      document.body.querySelectorAll(".ef-full-width-alert__sr"),
    ).toHaveLength(1);
    expect(
      document.body
        .querySelector('[role="alertdialog"]')
        ?.hasAttribute("aria-describedby"),
    ).toBe(false);
  });

  it("classNames 按 open 计算并落到遮罩、面板、正文", async () => {
    mount(FullWidthAlert, {
      props: {
        title: "分层类名",
        defaultOpen: true,
        classNames: {
          backdrop: (open: boolean) => `custom-backdrop-${open}`,
          alert: "custom-alert",
          content: "custom-content",
        },
      },
      attachTo: document.body,
    });
    await flush();

    expect(document.body.querySelector(".custom-backdrop-true")).not.toBeNull();
    expect(document.body.querySelector(".custom-alert")).not.toBeNull();
    expect(document.body.querySelector(".custom-content")).not.toBeNull();
  });

  it("trigger 打开后长正文滚动区带 region 语义", async () => {
    const restoreMetrics = stubScrollMetrics(900, 200);

    try {
      mount(FullWidthAlert, {
        props: { title: "记录", height: 320 },
        slots: {
          default: "<p>完整记录</p>",
          trigger: "<button>打开</button>",
        },
        attachTo: document.body,
      });
      await flush();

      buttonByText("打开")?.click();
      await flush();

      const region = document.body.querySelector('[role="region"]');
      expect(region).not.toBeNull();
      expect(region?.getAttribute("tabindex")).toBe("0");
      expect(region?.getAttribute("aria-label")).toBe("内容");
    } finally {
      restoreMetrics();
    }
  });

  it("面板外层带参考的 viewport 包装类", async () => {
    mount(FullWidthAlert, {
      props: { title: "包装层", defaultOpen: true },
      attachTo: document.body,
    });
    await flush();

    const dialog = document.body.querySelector('[role="alertdialog"]');
    const frame = dialog?.parentElement;
    expect(frame?.classList.contains("ef-full-width-alert-viewport")).toBe(true);
    expect(frame?.classList.contains("ef-full-width-alert__frame")).toBe(true);
  });

  it("整块滚动区 hover 时显示滚动条，轨道点击按比例跳转", async () => {
    const restoreMetrics = stubScrollMetrics(900, 200);

    try {
      mount(FullWidthAlert, {
        props: { title: "滚动", defaultOpen: true },
        slots: { default: "<p>滚动内容</p>" },
        attachTo: document.body,
      });
      await flush();

      const area = document.body.querySelector(
        ".ef-full-width-alert-scroll-area",
      );
      const bar = document.body.querySelector(
        ".ef-full-width-alert-scrollbar",
      ) as HTMLElement;
      const viewport = document.body.querySelector(
        ".ef-full-width-alert-viewport-content",
      ) as HTMLElement;

      expect(bar).not.toBeNull();
      expect(bar.hasAttribute("data-hovering")).toBe(false);

      area?.dispatchEvent(new MouseEvent("pointerenter"));
      await nextTick();
      expect(bar.hasAttribute("data-hovering")).toBe(true);

      stubRect(bar, 200);
      bar.dispatchEvent(
        new MouseEvent("pointerdown", {
          bubbles: true,
          button: 0,
          clientY: 100,
        }),
      );
      await nextTick();

      /* 200 高、44 高滑块：点中点应滚到全程的一半 */
      expect(viewport.scrollTop).toBeCloseTo(350, 0);

      area?.dispatchEvent(new MouseEvent("pointerleave"));
      await nextTick();
      expect(bar.hasAttribute("data-hovering")).toBe(false);
    } finally {
      restoreMetrics();
    }
  });

  it("文案极长时滑块保留 16px 下限", async () => {
    const restoreMetrics = stubScrollMetrics(10000, 200);

    try {
      mount(FullWidthAlert, {
        props: { title: "长文", defaultOpen: true },
        slots: { default: "<p>很长的内容</p>" },
        attachTo: document.body,
      });
      await flush();

      const thumb = document.body.querySelector(
        ".ef-full-width-alert-thumb",
      ) as HTMLElement;
      expect(thumb.style.height).toBe("16px");
    } finally {
      restoreMetrics();
    }
  });

  it("initialFocus=false 不移动焦点，true 走默认的取消按钮", async () => {
    const first = mount(FullWidthAlert, {
      props: { title: "初始焦点", defaultOpen: true, initialFocus: false },
      attachTo: document.body,
    });
    await flush();

    expect(document.activeElement).not.toBe(buttonByText("取消"));

    first.unmount();
    document.body.innerHTML = "";

    const second = mount(FullWidthAlert, {
      props: { title: "默认焦点", defaultOpen: true, initialFocus: true },
      attachTo: document.body,
    });
    await flush();

    expect(document.activeElement).toBe(buttonByText("取消"));
    second.unmount();
  });

  it("finalFocus=false 不把焦点还给触发按钮，true 会还回去", async () => {
    const first = mount(FullWidthAlert, {
      props: { title: "结束焦点", finalFocus: false },
      slots: { trigger: "<button>打开</button>", default: "<p>正文</p>" },
      attachTo: document.body,
    });
    await flush();

    const trigger = buttonByText("打开") as HTMLButtonElement;
    trigger.focus();
    trigger.click();
    await flush();
    buttonByText("确认")?.click();
    await flush();

    expect(trigger.isConnected).toBe(true);
    expect(document.activeElement).not.toBe(trigger);

    first.unmount();
    document.body.innerHTML = "";

    const second = mount(FullWidthAlert, {
      props: { title: "结束焦点", finalFocus: true },
      slots: { trigger: "<button>再次打开</button>", default: "<p>正文</p>" },
      attachTo: document.body,
    });
    await flush();

    const secondTrigger = buttonByText("再次打开") as HTMLButtonElement;
    secondTrigger.focus();
    secondTrigger.click();
    await flush();
    buttonByText("确认")?.click();
    await flush();

    expect(document.activeElement).toBe(secondTrigger);
    second.unmount();
  });
});
