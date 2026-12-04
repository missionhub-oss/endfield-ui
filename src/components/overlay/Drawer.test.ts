/*
 * Drawer 的行为测试：三个方向、标题、关闭图标与行动区。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { h } from "vue";
import Drawer from "./Drawer.vue";
import DialogClose from "./DialogClose.vue";
import Button from "../action/Button.vue";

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
});
