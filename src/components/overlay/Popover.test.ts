/*
 * Popover 的行为测试：点击打开、可访问名称、关闭回焦、焦点移出、受控打开、主题与定位。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";
import Popover from "./Popover.vue";
import PopoverClose from "./PopoverClose.vue";
import Button from "../action/Button.vue";

const mounted: ReturnType<typeof mount>[] = [];
/* 每条用例自己的挂载点：避免上一条用例残留的按钮被按文字查到 */
let host: HTMLElement | null = null;

function mountAttached(
  component: Parameters<typeof mount>[0],
  options: Parameters<typeof mount>[1] = {},
) {
  host = document.createElement("div");
  document.body.appendChild(host);
  const wrapper = mount(component, { attachTo: host, ...options });
  mounted.push(wrapper);
  return wrapper;
}

function panel() {
  return document.querySelector<HTMLElement>(".ef-popover");
}

/* 面板里的按钮被 Teleport 到 body，按文档查；页面按钮优先在当前宿主里查 */
function buttonByText(text: string) {
  const scoped = host?.querySelectorAll<HTMLButtonElement>("button") ?? [];
  return (
    [...scoped].find((button) => button.textContent?.trim() === text) ??
    [...document.querySelectorAll<HTMLButtonElement>("button")].find(
      (button) => button.textContent?.trim() === text,
    )
  );
}

/* Reka 的焦点收尾在宏任务里；flushPromises 只走到微任务，多等两拍才能断最终落点 */
async function settleFocus() {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await new Promise((resolve) => setTimeout(resolve, 0));
}

/* 面板退场是 200ms 的 Presence 动画；等它真正卸载再继续，避免计时器跨用例抢焦点 */
async function waitForPanelGone() {
  for (let i = 0; i < 60; i += 1) {
    if (!panel()) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

/* 点外面走的是 document 上的 pointerdown，监听器在宏任务里才注册 */
async function waitForPanel() {
  for (let i = 0; i < 30; i += 1) {
    if (panel()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

/*
 * DismissableLayer 在挂载后的宏任务里才注册 document 上的 pointerdown 监听，
 * FocusScope 的 mount 自动聚焦也排在 nextTick + 宏任务之后。打开后等这两拍，
 * 再断言焦点或派发“点外面”，落点才是稳定的。
 */
async function waitForOverlayReady() {
  await flushPromises();
  await settleFocus();
}

/* 页面里触发按钮前后都放控件：Shift+Tab 逃出去时能看出落点，而不只是回到 anchor */
function mountPage() {
  return mountAttached(
    defineComponent({
      render: () =>
        h("div", [
          h("button", { type: "button" }, "触发前面的控件"),
          h(
            Popover,
            { title: "显示" },
            {
              trigger: () => h(Button, null, () => "显示设置"),
              default: () => [
                h(Button, null, () => "缩略图"),
                h(PopoverClose, null, () => h(Button, null, () => "完成")),
              ],
            },
          ),
          h("button", { type: "button" }, "触发后面的控件"),
        ]),
    }),
  );
}

afterEach(async () => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  await waitForPanelGone();
  /*
   * Reka 的浮层状态（layer 栈、焦点守卫、卸载后的回焦计时器）是模块级共享的。
   * 未关闭就卸载时，残留的 .ef-popover / popper 包层会让下一条用例的 Esc、
   * 点外面和自动聚焦全部错位，所以这里把残留节点一并清掉，再等收尾计时跑完。
   */
  document
    .querySelectorAll(".ef-popover, [data-reka-popper-content-wrapper]")
    .forEach((node) => node.remove());
  document.body.querySelectorAll("[data-reka-focus-guard]").forEach((node) => node.remove());
  await settleFocus();
  host?.remove();
  host = null;
  document.body.style.pointerEvents = "";
  delete document.documentElement.dataset.theme;
});

/*
 * 真人用键盘/指针打开前，触发按钮一定先拿到焦点。Reka 把“打开前焦点”
 * 记下来用于关闭回焦，所以测试也要先 focus 再 click，不能只派发 click。
 *
 * 挂载后先空一拍：上一条用例的 Reka 计时器可能还在跑，抢在新面板的
 * document 监听注册前触发，会把刚打开的面板判成“点在外面”。
 */
async function openFromTrigger(text = "显示设置") {
  await settleFocus();
  const trigger = buttonByText(text);
  trigger?.focus();
  trigger?.click();
  return trigger;
}

describe("Popover", () => {
  it("点击触发按钮打开，标题是 h2 并作为面板名称", async () => {
    const wrapper = mountAttached(Popover, {
      props: { title: "显示", description: "只影响这一页。" },
      slots: {
        trigger: () => h(Button, null, () => "显示设置"),
        default: () => h("p", null, "缩略图"),
      },
    });

    expect(panel()).toBeNull();
    await wrapper.find("button").trigger("click");
    await flushPromises();

    const heading = panel()?.querySelector("h2");
    expect(heading?.textContent).toContain("显示");
    expect(panel()?.getAttribute("role")).toBe("dialog");
    expect(panel()?.getAttribute("aria-labelledby")).toBe(heading?.id);
    expect(panel()?.hasAttribute("aria-label")).toBe(false);
    expect(
      document.getElementById(panel()?.getAttribute("aria-describedby") ?? "")
        ?.textContent,
    ).toContain("只影响这一页。");
    expect(wrapper.find("button").attributes("aria-expanded")).toBe("true");
  });

  it("没有标题时按作者传的 aria-label 命名，不被触发按钮顶替", async () => {
    const wrapper = mountAttached(Popover, {
      attrs: { "aria-label": "快速编辑" },
      slots: {
        trigger: () => h(Button, null, () => "打开"),
        default: () => h("p", null, "内容"),
      },
    });

    await wrapper.find("button").trigger("click");
    await flushPromises();

    expect(panel()?.getAttribute("aria-label")).toBe("快速编辑");
    expect(panel()?.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("PopoverClose 关闭面板，焦点回到触发按钮", async () => {
    const wrapper = mountAttached(Popover, {
      props: { title: "显示" },
      slots: {
        trigger: () => h(Button, null, () => "显示设置"),
        default: () => h(PopoverClose, null, () => h(Button, null, () => "完成")),
      },
    });

    const trigger = wrapper.find("button").element as HTMLButtonElement;
    await wrapper.find("button").trigger("click");
    await flushPromises();

    buttonByText("完成")?.click();
    await flushPromises();
    await settleFocus();

    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("Tab 从面板末项离开面板并关闭，焦点落到触发按钮之后的控件", async () => {
    mountPage();
    await openFromTrigger();
    await waitForOverlayReady();

    const last = buttonByText("完成");
    last?.focus();
    last?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }),
    );
    await flushPromises();
    await settleFocus();

    /* 参考是非模态：走到边界就离开，面板随之关闭 */
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(buttonByText("触发后面的控件"));
  });

  it("Shift+Tab 从面板首项离开面板并关闭，不跳到触发按钮之前的控件", async () => {
    mountPage();
    await openFromTrigger();
    await waitForOverlayReady();

    const first = buttonByText("缩略图");
    first?.focus();
    first?.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Tab",
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    await flushPromises();
    await settleFocus();

    /* 反向离开时落回触发按钮，而不是越过它跑到页面更前面 */
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(buttonByText("显示设置"));
  });

  it("Esc 关闭后焦点回到触发按钮", async () => {
    mountPage();
    await openFromTrigger();
    await waitForOverlayReady();

    const first = buttonByText("缩略图");
    first?.focus();
    first?.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      }),
    );
    await flushPromises();
    await settleFocus();

    expect(panel()).toBeNull();
    /* 打开时 Reka 会替换触发节点，回焦后要按当前文档里的按钮比较 */
    expect(document.activeElement).toBe(buttonByText("显示设置"));
  });

  it("受控 open 直接渲染，并落在指定方向", async () => {
    mountAttached(Popover, {
      props: { open: true, side: "top", title: "向上" },
      slots: {
        trigger: () => h(Button, null, () => "打开"),
        default: () => h("p", null, "内容"),
      },
    });

    await flushPromises();

    expect(panel()?.textContent).toContain("内容");
    expect(panel()?.getAttribute("data-side")).toBe("top");
  });

  it("点外面关闭", async () => {
    mountAttached(
      defineComponent({
        render: () =>
          h("div", [
            h(
              Popover,
              { title: "显示" },
              {
                trigger: () => h(Button, null, () => "显示设置"),
                default: () => h("p", null, "内容"),
              },
            ),
            h("p", null, "外面"),
          ]),
      }),
    );
    await openFromTrigger();
    await waitForPanel();
    expect(panel()).not.toBeNull();
    await settleFocus();

    const outside = [...document.querySelectorAll("p")].find(
      (node) => node.textContent?.trim() === "外面",
    );
    outside?.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await waitForPanelGone();

    expect(panel()).toBeNull();
  });

  it("受控：关闭请求交给 update:open，面板由父级决定", async () => {
    const onUpdate = vi.fn();
    mountAttached(Popover, {
      props: { open: true, title: "显示", "onUpdate:open": onUpdate },
      slots: {
        trigger: () => h(Button, null, () => "显示设置"),
        default: () => h(PopoverClose, null, () => h(Button, null, () => "完成")),
      },
    });
    await flushPromises();

    buttonByText("完成")?.click();
    await flushPromises();

    /* 受控时只发请求，父级不改 open 面板就保持打开 */
    expect(onUpdate).toHaveBeenLastCalledWith(false);
    expect(panel()).not.toBeNull();
  });

  it("触发处在 html 的全站主题里时不抄 data-theme，页面切主题面板跟着走", async () => {
    document.documentElement.dataset.theme = "dark";
    mountAttached(Popover, {
      props: { defaultOpen: true, title: "显示" },
      slots: {
        trigger: () => h(Button, null, () => "显示设置"),
        default: () => h("p", null, "内容"),
      },
    });
    await flushPromises();

    /* 抄成固定值会在切主题后停在旧色上；挂 body 下继承 <html> 才是活的 */
    expect(panel()?.hasAttribute("data-theme")).toBe(false);

    document.documentElement.dataset.theme = "light";
    await flushPromises();
    expect(panel()?.hasAttribute("data-theme")).toBe(false);
  });

  it("触发处在局部主题里时，面板带走同一份主题", async () => {
    const themed = document.createElement("div");
    themed.dataset.theme = "dark";
    document.body.appendChild(themed);

    const wrapper = mount(Popover, {
      attachTo: themed,
      props: { defaultOpen: true, title: "显示" },
      slots: {
        trigger: () => h(Button, null, () => "显示设置"),
        default: () => h("p", null, "内容"),
      },
    });
    mounted.push(wrapper);
    await flushPromises();

    expect(panel()?.getAttribute("data-theme")).toBe("dark");
  });

  it("纯文字面板打开后焦点落在面板本身，读屏能读到 dialog", async () => {
    mountAttached(Popover, {
      props: { title: "显示" },
      slots: {
        trigger: () => h(Button, null, () => "显示设置"),
        default: () => h("p", null, "只有文字"),
      },
    });
    await openFromTrigger();
    await waitForOverlayReady();

    /* 没有可聚焦项时参考也把焦点交给容器，而不是留在触发按钮上 */
    expect(panel()?.getAttribute("role")).toBe("dialog");
    /* FocusScope 在 nextTick 后聚焦，等它落到面板再断言 */
    for (let i = 0; i < 40 && document.activeElement !== panel(); i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    expect(document.activeElement).toBe(panel());
  });

  it("不是模态：没有 aria-modal，页面其余控件照常存在", async () => {
    mountAttached(
      defineComponent({
        render: () =>
          h("div", [
            h(
              Popover,
              { title: "显示" },
              {
                trigger: () => h(Button, null, () => "显示设置"),
                default: () => h("p", null, "内容"),
              },
            ),
            h("button", { type: "button" }, "页面上的别的按钮"),
          ]),
      }),
    );
    await openFromTrigger();
    await waitForPanel();

    expect(panel()?.hasAttribute("aria-modal")).toBe(false);
    expect(document.body.style.overflow).toBe("");
    expect(buttonByText("页面上的别的按钮")).not.toBeUndefined();
  });

  it("data-testid 与 class 落到面板本身，作者属性不被触发按钮吞掉", async () => {
    mountAttached(Popover, {
      props: { defaultOpen: true, title: "显示" },
      attrs: { "data-testid": "panel", class: "w-64" },
      slots: {
        trigger: () => h(Button, null, () => "显示设置"),
        default: () => h("p", null, "内容"),
      },
    });
    await flushPromises();

    expect(panel()?.getAttribute("data-testid")).toBe("panel");
    expect(panel()?.classList.contains("w-64")).toBe(true);
  });

  it("面板用绝对定位，长内容能把页面撑高而不是被视口裁掉", async () => {
    mountAttached(Popover, {
      props: { defaultOpen: true, title: "显示" },
      slots: {
        trigger: () => h(Button, null, () => "显示设置"),
        default: () => h("p", null, "内容"),
      },
    });
    await flushPromises();

    /* 参考的 Positioner 默认 absolute；fixed 的面板不进入页面滚动区域 */
    const wrapper = panel()?.closest<HTMLElement>(
      "[data-reka-popper-content-wrapper]",
    );
    expect(wrapper?.style.position).toBe("absolute");
  });
});
