/*
 * NavMenu 行为测试：开关、结构、当前项、点选关闭、读屏名称、主题作用域。
 * 视觉由演示页与像素审查负责；这里只保证行为不退化。
 */
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";
import { Menu } from "../../icons/Menu";
import NavAction from "./NavAction.vue";
import NavMenu from "./NavMenu.vue";
import NavMenuItem from "./NavMenuItem.vue";

const trigger = () =>
  h("button", { type: "button", "data-trigger": "" }, "打开菜单");

function createMenu(props: Record<string, unknown> = {}) {
  return mount(NavMenu, {
    attachTo: document.body,
    props: { title: "菜单", ...props },
    slots: {
      trigger,
      default: () => [
        h(
          NavMenuItem,
          { href: "#overview" },
          { default: () => "总览", icon: () => h(Menu) },
        ),
        h(
          NavMenuItem,
          { href: "#dispatch", current: true },
          { default: () => "调度" },
        ),
        h(
          NavMenuItem,
          { href: "#settings", disabled: true },
          { default: () => "设置" },
        ),
      ],
      footer: () =>
        h(NavAction, { href: "#console" }, { default: () => "前往控制台" }),
    },
  });
}

async function openMenu(wrapper: ReturnType<typeof createMenu>) {
  await wrapper.get("[data-trigger]").trigger("click");
  await nextTick();
  await vi.waitFor(() => {
    expect(document.body.querySelector('[role="dialog"]')).not.toBeNull();
  });
  return document.body.querySelector('[role="dialog"]') as HTMLElement;
}

afterEach(() => {
  document.body.innerHTML = "";
  delete document.documentElement.dataset.theme;
  vi.restoreAllMocks();
});

describe("NavMenu", () => {
  it("点菜单钮打开：一个有名称的对话框，里面是一个导航地标", async () => {
    const wrapper = createMenu();
    expect(document.body.querySelector('[role="dialog"]')).toBeNull();

    const dialog = await openMenu(wrapper);
    expect(dialog.textContent).toContain("菜单");
    const nav = dialog.querySelector('nav[aria-label="主导航"]');
    expect(nav).not.toBeNull();
    expect(nav!.querySelectorAll("li")).toHaveLength(3);
    expect(nav!.querySelectorAll("li")[0]!.querySelector("svg")).not.toBeNull();
    wrapper.unmount();
  });

  it("当前栏目变黄、输出 aria-current；禁用的栏目去掉地址", async () => {
    const wrapper = createMenu();
    const dialog = await openMenu(wrapper);

    const current = dialog.querySelector('a[href="#dispatch"]');
    expect(current?.getAttribute("aria-current")).toBe("page");
    expect(current?.classList.contains("is-current")).toBe(true);

    const disabled = dialog.querySelector('a[href="#settings"]');
    expect(disabled).toBeNull();
    const disabledLink = Array.from(dialog.querySelectorAll("a")).find(
      (node) => node.textContent?.includes("设置"),
    );
    expect(disabledLink?.hasAttribute("href")).toBe(false);
    expect(disabledLink?.getAttribute("aria-disabled")).toBe("true");
    wrapper.unmount();
  });

  it("点一个栏目先触发它的点击，再把菜单关上", async () => {
    const wrapper = createMenu();
    const dialog = await openMenu(wrapper);
    const first = dialog.querySelector('a[href="#overview"]') as HTMLElement;

    await first.click();
    await vi.waitFor(() => {
      expect(document.body.querySelector('[role="dialog"]')).toBeNull();
    });
    wrapper.unmount();
  });

  it("Esc 关闭；受控时只发出 update:open", async () => {
    const wrapper = createMenu({ open: true });
    await nextTick();
    expect(document.body.querySelector('[role="dialog"]')).not.toBeNull();

    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await nextTick();
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);
    wrapper.unmount();
  });

  it("有标志时品牌和菜单名都在最上面一行；没有标志时只显示菜单名", async () => {
    const plain = createMenu();
    let dialog = await openMenu(plain);
    expect(dialog.querySelector(".ef-nav-menu__title")?.textContent).toBe(
      "菜单",
    );
    plain.unmount();

    const branded = mount(NavMenu, {
      attachTo: document.body,
      props: { title: "菜单" },
      slots: {
        trigger,
        brand: () => h("span", "第七勘探队"),
        default: () => h(NavMenuItem, null, { default: () => "总览" }),
      },
    });
    dialog = await openMenu(branded);
    const bar = dialog.querySelector(".ef-nav-menu__brand");
    expect(bar?.textContent).toContain("第七勘探队");
    expect(bar?.querySelector(".ef-nav-menu__title")?.textContent).toBe("菜单");
    branded.unmount();
  });

  it("底部的主行动块是通宽的；工具带和镂空巨字各在其位", async () => {
    const wrapper = createMenu({ ghost: "Seventh" });
    const dialog = await openMenu(wrapper);

    expect(
      dialog.querySelector('a[href="#console"]')?.getAttribute("data-layout"),
    ).toBe("block");
    const ghost = dialog.querySelector(".ef-nav-menu__ghost");
    expect(ghost?.textContent).toBe("Seventh");
    expect(ghost?.closest("[aria-hidden]")).not.toBeNull();
    wrapper.unmount();
  });

  it("打开时焦点落在第一个栏目上", async () => {
    const wrapper = createMenu();
    const dialog = await openMenu(wrapper);
    await vi.waitFor(() => {
      expect(document.activeElement?.textContent).toContain("总览");
    });
    expect(dialog.contains(document.activeElement)).toBe(true);
    wrapper.unmount();
  });

  it("关闭钮有自己的名称", async () => {
    const wrapper = createMenu({ closeLabel: "收起菜单" });
    const dialog = await openMenu(wrapper);
    const buttons = Array.from(dialog.querySelectorAll("button"));
    expect(
      buttons.some((button) => button.getAttribute("aria-label") === "收起菜单"),
    ).toBe(true);
    wrapper.unmount();
  });

  it("根主题不写到浮层上；打开期间切亮 / 暗继续跟随页面", async () => {
    document.documentElement.dataset.theme = "dark";
    const wrapper = createMenu({ defaultOpen: true });
    await vi.waitFor(() => {
      expect(document.body.querySelector('[role="dialog"]')).not.toBeNull();
    });
    const dialog = document.body.querySelector(
      '[role="dialog"]',
    ) as HTMLElement;

    expect(dialog.hasAttribute("data-theme")).toBe(false);

    document.documentElement.dataset.theme = "light";
    await nextTick();
    expect(dialog.hasAttribute("data-theme")).toBe(false);
    wrapper.unmount();
  });

  it("触发处的局部主题会带到浮层上", async () => {
    const host = document.createElement("div");
    host.dataset.theme = "dark";
    document.body.appendChild(host);

    const wrapper = mount(NavMenu, {
      attachTo: host,
      props: { title: "菜单" },
      slots: {
        trigger,
        default: () => h(NavMenuItem, null, { default: () => "总览" }),
      },
    });
    const dialog = await openMenu(wrapper);
    await vi.waitFor(() => {
      expect(dialog.getAttribute("data-theme")).toBe("dark");
    });
    wrapper.unmount();
  });

  it("局部反色按宿主配色解析，根主题切换不覆盖它", async () => {
    const schemeHost = document.createElement("div");
    const inverse = document.createElement("div");
    inverse.dataset.theme = "inverse";
    schemeHost.appendChild(inverse);
    document.body.appendChild(schemeHost);

    const original = window.getComputedStyle.bind(window);
    vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) =>
      element === schemeHost
        ? ({ colorScheme: "dark" } as CSSStyleDeclaration)
        : original(element, pseudo),
    );

    const wrapper = mount(NavMenu, {
      attachTo: inverse,
      props: { title: "菜单" },
      slots: {
        trigger,
        default: () => h(NavMenuItem, null, { default: () => "总览" }),
      },
    });
    const dialog = await openMenu(wrapper);

    /* 宿主是暗色，inverse 解析成亮色，而不是把 inverse 原样抄过去 */
    await vi.waitFor(() => {
      expect(dialog.getAttribute("data-theme")).toBe("light");
    });

    document.documentElement.dataset.theme = "dark";
    await nextTick();
    expect(dialog.getAttribute("data-theme")).toBe("light");
    wrapper.unmount();
  });
});
