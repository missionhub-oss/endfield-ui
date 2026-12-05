/*
 * ContextMenu 的行为测试：右键打开、禁用交回浏览器、深色面板、页面/局部主题、
 * 触屏长按的 10px 抖动、每次打开的锚点偏移，子菜单跟随页面主题，
 * 以及指针处定位、Home/End 与禁用项端点、复选不关菜单。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineCustomElement, h, nextTick } from "vue";
import { withHostBridge } from "../../web-host";
import ContextMenu from "./ContextMenu.vue";
import DropdownMenuCheckboxItem from "./DropdownMenuCheckboxItem.vue";
import DropdownMenuItem from "./DropdownMenuItem.vue";
import DropdownMenuSeparator from "./DropdownMenuSeparator.vue";
import DropdownMenuSub from "./DropdownMenuSub.vue";

const mounted: ReturnType<typeof mount>[] = [];

function mountAttached(
  component: Parameters<typeof mount>[0],
  options: Parameters<typeof mount>[1] = {},
) {
  const wrapper = mount(component, { attachTo: document.body, ...options });
  mounted.push(wrapper);
  return wrapper;
}

function menu() {
  return document.querySelector<HTMLElement>(".ef-menu");
}

function submenu() {
  return document.querySelector<HTMLElement>(".ef-menu--sub");
}

function itemByText(text: string) {
  return [...document.querySelectorAll<HTMLElement>('[role^="menuitem"]')].find(
    (node) => node.textContent?.trim().startsWith(text),
  );
}

function press(element: Element, key: string) {
  element.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  );
}

function pointer(
  type: "pointerdown" | "pointermove" | "pointerup",
  init: PointerEventInit,
) {
  return new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    pointerId: 1,
    pointerType: "touch",
    isPrimary: true,
    ...init,
  });
}

/* 方向键打开子菜单：focus 之后发 →，和用户路径一致 */
async function openSubmenu(label: string) {
  const trigger = itemByText(label);
  expect(trigger).not.toBeUndefined();
  trigger?.focus();
  press(trigger!, "ArrowRight");
  await flushPromises();
}

const area = () => h("div", { "data-test": "area" }, "在这块区域上点右键");

afterEach(() => {
  vi.useRealTimers();
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  document.body.style.pointerEvents = "";
  delete document.documentElement.dataset.theme;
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

  it("页面主题不抄到面板，局部主题才写死", async () => {
    document.documentElement.dataset.theme = "dark";

    mountAttached(ContextMenu, {
      props: { open: true },
      slots: {
        trigger: area,
        default: () => h(DropdownMenuItem, null, () => "复制链接"),
      },
    });

    await flushPromises();

    /* 面板跟着 <html>，打开期间换主题不会留下旧值 */
    expect(menu()?.hasAttribute("data-theme")).toBe(false);
    document.documentElement.dataset.theme = "light";
    await flushPromises();
    expect(menu()?.hasAttribute("data-theme")).toBe(false);

    for (const wrapper of mounted.splice(0)) wrapper.unmount();
    document.body.innerHTML = "";

    mountAttached(ContextMenu, {
      props: { open: true },
      slots: {
        trigger: () =>
          h("div", { "data-test": "area", "data-theme": "dark" }, "这块区域"),
        default: () => h(DropdownMenuItem, null, () => "复制链接"),
      },
    });

    await flushPromises();

    expect(menu()?.getAttribute("data-theme")).toBe("dark");
  });

  it("触屏长按允许 10px 抖动，pointermove 仍到达触发区", async () => {
    vi.useFakeTimers();

    const wrapper = mountAttached(ContextMenu, {
      slots: {
        trigger: area,
        default: () => h(DropdownMenuItem, null, () => "复制链接"),
      },
    });
    const target = wrapper.find('[data-test="area"]').element;
    const moved = vi.fn();
    target.addEventListener("pointermove", moved);

    target.dispatchEvent(pointer("pointerdown", { clientX: 40, clientY: 40 }));
    target.dispatchEvent(pointer("pointermove", { clientX: 45, clientY: 44 }));

    /* 10px 内的抖动不能让区域里的拖拽 / 滑块收不到事件 */
    expect(moved).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(500);
    await nextTick();
    await vi.advanceTimersByTimeAsync(0);
    await nextTick();

    expect(menu()).not.toBeNull();
    /* 触屏用 10×10 虚拟锚点 + sideOffset -5，落在指针下方 5px */
    expect(menu()?.getAttribute("data-side-offset")).toBe("-5");
    expect(menu()?.getAttribute("data-pointer")).toBe("touch");
  });

  it("移动超过 10px 才取消长按", async () => {
    vi.useFakeTimers();

    const wrapper = mountAttached(ContextMenu, {
      slots: {
        trigger: area,
        default: () => h(DropdownMenuItem, null, () => "复制链接"),
      },
    });
    const target = wrapper.find('[data-test="area"]').element;

    target.dispatchEvent(pointer("pointerdown", { clientX: 40, clientY: 40 }));
    target.dispatchEvent(pointer("pointermove", { clientX: 55, clientY: 40 }));

    await vi.advanceTimersByTimeAsync(500);
    await nextTick();

    expect(menu()).toBeNull();
  });

  it("定点打开：每次重新判断，程序化打开回到鼠标锚点", async () => {
    vi.useFakeTimers();

    const wrapper = mountAttached(ContextMenu, {
      slots: {
        trigger: area,
        default: () => h(DropdownMenuItem, null, () => "复制链接"),
      },
    });
    const target = wrapper.find('[data-test="area"]').element;

    target.dispatchEvent(pointer("pointerdown", { clientX: 40, clientY: 40 }));
    target.dispatchEvent(pointer("pointermove", { clientX: 45, clientY: 42 }));

    await vi.advanceTimersByTimeAsync(500);
    await nextTick();
    await vi.advanceTimersByTimeAsync(0);
    await nextTick();

    expect(menu()?.getAttribute("data-pointer")).toBe("touch");

    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await vi.advanceTimersByTimeAsync(0);
    await nextTick();
    expect(menu()).toBeNull();

    /* 没有新的触屏按下，程序化打开必须用鼠标锚点，不能沿用上一次的触屏虚拟锚点 */
    await (wrapper.setProps as (props: Record<string, unknown>) => Promise<void>)({
      open: true,
    });
    await nextTick();
    await vi.advanceTimersByTimeAsync(0);
    await nextTick();

    expect(menu()?.getAttribute("data-pointer")).toBe("mouse");
  });

  it("右键在指针处定位：面板挂在 Reka 的定位 wrapper 里", async () => {
    const wrapper = mountAttached(ContextMenu, {
      slots: {
        trigger: () => h("div", { "data-test": "area" }, "这块区域"),
        default: () => h(DropdownMenuItem, null, () => "复制链接"),
      },
    });

    const event = new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
      clientX: 120,
      clientY: 96,
    });
    wrapper.find('[data-test="area"]').element.dispatchEvent(event);
    await flushPromises();

    /*
     * 面板由 Reka 的定位 wrapper 托管（指针处零尺寸锚点），
     * 对齐方式固定 start；翻面方向取决于视口，jsdom 里没有真实高度，不断言。
     */
    const wrapperEl = menu()?.parentElement as HTMLElement | null;
    expect(wrapperEl?.hasAttribute("data-reka-popper-content-wrapper")).toBe(true);
    expect(menu()?.getAttribute("data-align")).toBe("start");
  });

  it("Home / End 走得到禁用项，末项回绕也不跳过", async () => {
    mountAttached(ContextMenu, {
      props: { open: true },
      slots: {
        trigger: area,
        default: () => [
          h(DropdownMenuItem, { disabled: true }, () => "移动到…"),
          h(DropdownMenuItem, null, () => "复制链接"),
          h(DropdownMenuItem, null, () => "打印单据"),
          h(DropdownMenuItem, { disabled: true }, () => "撤回"),
        ],
      },
    });
    await flushPromises();

    const first = itemByText("移动到…")!;
    const second = itemByText("复制链接")!;
    const last = itemByText("撤回")!;

    /* 从普通项 Home → 首项（禁用也要能停） */
    second.focus();
    press(second, "Home");
    await flushPromises();
    expect(document.activeElement).toBe(first);

    /* End → 末项（禁用也要能停） */
    press(first, "End");
    await flushPromises();
    expect(document.activeElement).toBe(last);

    /* 末项 ↓ 回绕到首项，而不是跳过禁用的 A 落到 B */
    press(last, "ArrowDown");
    await flushPromises();
    expect(document.activeElement).toBe(first);
  });

  it("页面主题下子菜单不保留打开时的快照", async () => {
    mountAttached(ContextMenu, {
      props: { open: true },
      slots: {
        trigger: area,
        default: () =>
          h(DropdownMenuSub, { label: "改派到" }, () =>
            h(DropdownMenuItem, null, () => "北区"),
          ),
      },
    });
    await flushPromises();
    await openSubmenu("改派到");

    expect(submenu()).not.toBeNull();
    expect(submenu()?.hasAttribute("data-theme")).toBe(false);

    document.documentElement.dataset.theme = "dark";
    await flushPromises();

    /* 摘掉快照后它跟 <html> 走，打开期间换主题也一致 */
    expect(submenu()?.hasAttribute("data-theme")).toBe(false);
  });

  it("局部主题下子菜单保留写死的值", async () => {
    mountAttached(ContextMenu, {
      props: { open: true },
      slots: {
        trigger: () =>
          h("div", { "data-test": "area", "data-theme": "dark" }, "这块区域"),
        default: () =>
          h(DropdownMenuSub, { label: "改派到" }, () =>
            h(DropdownMenuItem, null, () => "北区"),
          ),
      },
    });
    await flushPromises();
    await openSubmenu("改派到");

    expect(submenu()?.getAttribute("data-theme")).toBe("dark");
  });

  it("复选项不关菜单，禁用项点击不执行", async () => {
    const onClick = vi.fn();

    mountAttached(ContextMenu, {
      props: { open: true },
      slots: {
        trigger: area,
        default: () => [
          h(DropdownMenuItem, { disabled: true, onClick }, () => "移动到…"),
          h(DropdownMenuCheckboxItem, null, () => "置顶"),
        ],
      },
    });
    await flushPromises();

    const disabled = itemByText("移动到…")!;
    expect(disabled.getAttribute("aria-disabled")).toBe("true");

    disabled.click();
    await flushPromises();

    expect(onClick).not.toHaveBeenCalled();
    expect(menu()).not.toBeNull();

    /* 复选项切换后菜单留着，可以连着改几项 */
    const check = itemByText("置顶")!;
    check.click();
    await flushPromises();

    expect(check.getAttribute("aria-checked")).toBe("true");
    expect(menu()).not.toBeNull();
  });

  it("根 disabled 打开时面板整组不可用", async () => {
    mountAttached(ContextMenu, {
      props: { open: true, disabled: true },
      slots: {
        trigger: area,
        default: () => h(DropdownMenuItem, null, () => "复制链接"),
      },
    });
    await flushPromises();

    /* 参考把根 disabled 传成每个 item 的 disabled；这里退回整块面板 */
    expect(menu()?.getAttribute("aria-disabled")).toBe("true");
    expect(menu()?.hasAttribute("inert")).toBe(true);
    expect(menu()?.getAttribute("data-disabled")).toBe("");
  });

  it("面板带 aria-labelledby：触发区有 id 时指向它", async () => {
    mountAttached(ContextMenu, {
      props: { open: true },
      slots: {
        trigger: () =>
          h("div", { "data-test": "area", id: "row-2041" }, "运输批次"),
        default: () => h(DropdownMenuItem, null, () => "复制链接"),
      },
    });
    await flushPromises();

    expect(menu()?.getAttribute("aria-labelledby")).toBe("row-2041");
    expect(menu()?.getAttribute("data-open")).toBe("");
  });

  it("触发区带上 Base UI 的打开钩子", async () => {
    const wrapper = mountAttached(ContextMenu, {
      slots: {
        trigger: area,
        default: () => h(DropdownMenuItem, null, () => "复制链接"),
      },
    });

    const trigger = wrapper.find('[data-test="area"]').element;
    expect(trigger.getAttribute("data-popup-open")).toBeNull();

    await wrapper.find('[data-test="area"]').trigger("contextmenu");
    await flushPromises();

    expect(trigger.getAttribute("data-popup-open")).toBe("");
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
  });
});

/*
 * 原生入口：Reka 的触发区监听合并进触发插槽的 <slot> 占位符，
 * light DOM 重投后占位符被替换，真实触发区收不到事件。
 * 组件自己认回宿主下 [slot="trigger"] 的子元素，并用宿主当 Portal 目标，
 * 让面板里的 <ef-dropdown-menu-item> 仍能沿 DOM 祖先链拿到 Reka 上下文。
 */
describe("ContextMenu 原生入口", () => {
  let defined = false;

  function defineElements() {
    if (defined) return;
    defined = true;

    customElements.define(
      "ef-dropdown-menu-item",
      withHostBridge(
        defineCustomElement(DropdownMenuItem, { shadowRoot: false }),
      ),
    );
    customElements.define(
      "ef-context-menu",
      withHostBridge(defineCustomElement(ContextMenu, { shadowRoot: false })),
    );
  }

  /* 每个自定义元素是独立 app，挂载和插槽重投都要几拍 */
  async function settle() {
    for (let i = 0; i < 25; i++) {
      await nextTick();
      await Promise.resolve();
    }
  }

  it("右键触发区能拦下并打开菜单", async () => {
    defineElements();
    document.body.innerHTML = `
      <ef-context-menu id="host">
        <div slot="trigger" id="area">区域</div>
        <ef-dropdown-menu-item id="nitem">复制链接</ef-dropdown-menu-item>
      </ef-context-menu>
    `;
    await settle();

    const area = document.querySelector("#area") as HTMLElement;
    const event = new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
      clientX: 40,
      clientY: 60,
    });
    area.dispatchEvent(event);
    await settle();

    const menu = document.querySelector<HTMLElement>(".ef-menu");

    /* 触发区必须真的拿到事件：默认行为被拦掉，菜单出现 */
    expect(event.defaultPrevented).toBe(true);
    expect(menu).not.toBeNull();
    expect(menu?.getAttribute("role")).toBe("menu");

    /* 子项是独立 app，面板留在宿主内部，祖先链完整才会有内容 */
    expect(menu?.textContent).toContain("复制链接");
    expect(document.querySelector("#nitem")?.isConnected).toBe(true);

    /* 触发区补齐 Base UI / Reka 的状态钩子和名称关联 */
    expect(area.getAttribute("data-popup-open")).toBe("");
    expect(area.getAttribute("aria-expanded")).toBe("true");
    expect(menu?.getAttribute("aria-labelledby")).toBe("area");
  });

  it("disabled 时交回浏览器自己的菜单", async () => {
    defineElements();
    document.body.innerHTML = `
      <ef-context-menu id="host" disabled>
        <div slot="trigger" id="area">区域</div>
        <ef-dropdown-menu-item>复制链接</ef-dropdown-menu-item>
      </ef-context-menu>
    `;
    await settle();

    const area = document.querySelector("#area") as HTMLElement;
    const event = new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
    });
    area.dispatchEvent(event);
    await settle();

    expect(event.defaultPrevented).toBe(false);
    expect(document.querySelector(".ef-menu")).toBeNull();
  });
});
