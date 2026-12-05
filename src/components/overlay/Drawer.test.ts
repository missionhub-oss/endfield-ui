/*
 * Drawer 的行为测试：三个方向、标题、关闭图标与行动区，
 * 默认焦点、关闭回焦与可中断的进出场契约。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { h } from "vue";
import Drawer from "./Drawer.vue";
import DialogClose from "./DialogClose.vue";
import Button from "../action/Button.vue";

/* vitest 配了 css:false，组件样式不会进 jsdom；直接读 SFC 做动效契约检查 */
const sfc = readFileSync(resolve(process.cwd(), "src/components/overlay/Drawer.vue"), "utf8");
const style = sfc.slice(sfc.indexOf("<style"), sfc.lastIndexOf("</style>"));

const mounted: ReturnType<typeof mount>[] = [];

function mountAttached(component: Parameters<typeof mount>[0], options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(component, { attachTo: document.body, ...options });
  mounted.push(wrapper);
  return wrapper;
}

function panel() {
  return document.querySelector<HTMLElement>(".ef-drawer");
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  document.body.style.pointerEvents = "";
});

describe("Drawer", () => {
  it("点击打开右侧抽屉，标题与正文都在", async () => {
    const wrapper = mountAttached(Drawer, {
      props: { title: "合金锭", description: "查看一个条目。" },
      slots: {
        trigger: () => h(Button, null, () => "查看详情"),
        default: () => h("p", null, "数量 128"),
      },
    });

    expect(panel()).toBeNull();
    await wrapper.find("button").trigger("click");
    await flushPromises();

    expect(panel()?.textContent).toContain("合金锭");
    expect(panel()?.textContent).toContain("数量 128");
    expect(panel()?.getAttribute("data-side")).toBe("right");
    expect(panel()?.getAttribute("role")).toBe("dialog");
  });

  it("关闭图标点击后卸载", async () => {
    const wrapper = mountAttached(Drawer, {
      props: { defaultOpen: true, title: "关闭测试" },
    });

    await flushPromises();
    document.querySelector<HTMLButtonElement>('button[aria-label="关闭"]')?.click();
    await flushPromises();

    expect(panel()).toBeNull();
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);
  });

  it("底部抽屉带行动色细条与行动区", async () => {
    mountAttached(Drawer, {
      props: { defaultOpen: true, side: "bottom", accent: true, title: "更多操作" },
      slots: {
        footer: () =>
          h(DialogClose, null, () => h(Button, null, () => "完成")),
      },
    });

    await flushPromises();

    expect(panel()?.getAttribute("data-side")).toBe("bottom");
    expect(panel()?.hasAttribute("data-accent")).toBe(true);
    expect(panel()?.textContent).toContain("完成");
  });

  it("省略 initialFocus 时焦点落在正文第一个可聚焦元素", async () => {
    const wrapper = mountAttached(Drawer, {
      props: { title: "焦点" },
      slots: {
        trigger: () => h(Button, null, () => "打开"),
        default: () => [
          h("p", null, "说明"),
          h("input", { id: "name" }),
          h("button", null, "保存"),
        ],
      },
    });

    await wrapper.find("button").trigger("click");
    await flushPromises();

    expect(document.activeElement?.id).toBe("name");
    expect(panel()?.contains(document.activeElement)).toBe(true);
  });

  it("关闭后焦点回到触发按钮", async () => {
    const wrapper = mountAttached(Drawer, {
      props: { title: "回焦" },
      slots: {
        trigger: () => h(Button, null, () => "打开"),
        default: () => h("input", { id: "name" }),
      },
    });

    const trigger = wrapper.find("button");
    (trigger.element as HTMLButtonElement).focus();
    await trigger.trigger("click");
    await flushPromises();

    expect(document.activeElement?.id).toBe("name");

    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
    await flushPromises();

    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(trigger.element);
  });

  it("关闭图标与 footer DialogClose 都把焦点还给触发按钮", async () => {
    for (const slot of ["close-icon", "footer"] as const) {
      const wrapper = mountAttached(Drawer, {
        props: { title: slot },
        slots: {
          trigger: () => h(Button, null, () => "打开"),
          default: () => h("p", null, "正文"),
          ...(slot === "footer"
            ? {
                footer: () =>
                  h(DialogClose, null, () => h(Button, null, () => "完成")),
              }
            : {}),
        },
      });

      const trigger = wrapper.find("button");
      (trigger.element as HTMLButtonElement).focus();
      await trigger.trigger("click");
      await flushPromises();

      expect(panel()).not.toBeNull();
      expect(panel()?.contains(document.activeElement)).toBe(true);

      if (slot === "close-icon") {
        document.querySelector<HTMLButtonElement>('button[aria-label="关闭"]')?.click();
      } else {
        [...document.querySelectorAll<HTMLButtonElement>(".ef-drawer button")]
          .find((button) => button.textContent?.trim() === "完成")
          ?.click();
      }
      await flushPromises();

      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(trigger.element);
    }
  });

  it("initialFocus=false 不抢焦点，显式元素仍可指定", async () => {
    const outside = document.createElement("button");
    outside.id = "outside";
    document.body.appendChild(outside);
    outside.focus();

    const first = mountAttached(Drawer, {
      props: { defaultOpen: true, title: "不聚焦", initialFocus: false },
      slots: { default: () => h("input", { id: "name" }) },
    });
    await flushPromises();

    expect(document.activeElement).toBe(outside);

    first.unmount();
    document.body.innerHTML = "";

    const target = document.createElement("button");
    target.id = "target";
    document.body.appendChild(target);

    mountAttached(Drawer, {
      props: { defaultOpen: true, title: "指定元素", initialFocus: target },
      slots: { default: () => h("input", { id: "name" }) },
    });
    await flushPromises();

    expect(document.activeElement).toBe(target);
  });

  it("进出场只用过渡驱动，中途反向不跳回起点", () => {
    /* 面板位移由 transition 插值；退场只写终值，起点交给当前渲染值 */
    expect(style).toContain("transition: translate");
    expect(style).toContain('&[data-side="right"][data-state="closed"]');
    expect(style).toContain("translate: 100% 0");
    expect(style).toContain('&[data-side="left"][data-state="closed"]');
    expect(style).toContain("translate: -100% 0");
    expect(style).toContain('&[data-side="bottom"][data-state="closed"]');
    expect(style).toContain("translate: 0 100%");

    /* 进场起点只写在 @starting-style，不再有 from 关键帧覆盖当前值 */
    const starting = style.slice(style.indexOf("@starting-style"));
    expect(starting).toContain('.ef-drawer[data-side="right"][data-state="open"]');
    expect(starting).toContain("translate: 100% 0");
    expect(style).not.toContain("ef-drawer-in-right");
    expect(style).not.toContain("ef-drawer-out-right");
    expect(style).not.toMatch(/@keyframes ef-drawer-(in|out)-/);
  });
});
