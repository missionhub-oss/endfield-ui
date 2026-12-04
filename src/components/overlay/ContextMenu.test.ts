/*
 * ContextMenu 的行为测试：右键打开、禁用交回浏览器、深色面板。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { h } from "vue";
import ContextMenu from "./ContextMenu.vue";
import DropdownMenuItem from "./DropdownMenuItem.vue";
import DropdownMenuSeparator from "./DropdownMenuSeparator.vue";

const mounted: ReturnType<typeof mount>[] = [];

function mountAttached(component: Parameters<typeof mount>[0], options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(component, { attachTo: document.body, ...options });
  mounted.push(wrapper);
  return wrapper;
}

function menu() {
  return document.querySelector<HTMLElement>(".ef-menu");
}

const area = () => h("div", { "data-test": "area" }, "在这块区域上点右键");

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  document.body.style.pointerEvents = "";
});

describe("ContextMenu", () => {
  it("右键区域打开菜单", async () => {
    const wrapper = mountAttached(ContextMenu, {
      slots: {
        trigger: area,
        default: () => [
          h(DropdownMenuItem, null, () => "复制链接"),
          h(DropdownMenuSeparator),
          h(DropdownMenuItem, { tone: "danger" }, () => "撤回"),
        ],
      },
    });

    expect(menu()).toBeNull();
    await wrapper.find('[data-test="area"]').trigger("contextmenu");
    await flushPromises();

    expect(menu()?.textContent).toContain("复制链接");
    expect(menu()?.textContent).toContain("撤回");
    expect(document.querySelector('[role="menuitem"]')).not.toBeNull();
  });

  it("disabled 时不拦右键，也不出菜单", async () => {
    const wrapper = mountAttached(ContextMenu, {
      props: { disabled: true },
      slots: {
        trigger: area,
        default: () => h(DropdownMenuItem, null, () => "复制链接"),
      },
    });

    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    wrapper.find('[data-test="area"]').element.dispatchEvent(event);
    await flushPromises();

    expect(event.defaultPrevented).toBe(false);
    expect(menu()).toBeNull();
  });

  it("strong 面板固定深色", async () => {
    mountAttached(ContextMenu, {
      props: { open: true, variant: "strong" },
      slots: {
        trigger: area,
        default: () => h(DropdownMenuItem, null, () => "复制链接"),
      },
    });

    await flushPromises();

    expect(menu()?.getAttribute("data-theme")).toBe("dark");
    expect(menu()?.getAttribute("data-variant")).toBe("strong");
  });
});
