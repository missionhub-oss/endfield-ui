/*
 * DropdownMenu 的行为测试：打开/选择关闭、复选、单选、深色面板、子菜单、
 * 禁用项的键盘序列与强调条动效契约。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { h, ref } from "vue";
import DropdownMenu from "./DropdownMenu.vue";
import DropdownMenuItem from "./DropdownMenuItem.vue";
import DropdownMenuGroup from "./DropdownMenuGroup.vue";
import DropdownMenuSeparator from "./DropdownMenuSeparator.vue";
import DropdownMenuCheckboxItem from "./DropdownMenuCheckboxItem.vue";
import DropdownMenuRadioGroup from "./DropdownMenuRadioGroup.vue";
import DropdownMenuRadioItem from "./DropdownMenuRadioItem.vue";
import DropdownMenuSub from "./DropdownMenuSub.vue";
import Button from "../action/Button.vue";

const mounted: ReturnType<typeof mount>[] = [];

/* vitest 配了 css:false，组件样式不会进 jsdom；直接读 SFC 做动效契约检查 */
const sfc = readFileSync(resolve(process.cwd(), "src/components/overlay/DropdownMenu.vue"), "utf8");
const style = sfc.slice(sfc.indexOf("<style"), sfc.lastIndexOf("</style>"));

function mountAttached(component: Parameters<typeof mount>[0], options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(component, { attachTo: document.body, ...options });
  mounted.push(wrapper);
  return wrapper;
}

function menu() {
  return document.querySelector<HTMLElement>(".ef-menu");
}

function menuItems() {
  return [...(menu()?.querySelectorAll<HTMLElement>("[data-reka-collection-item]") ?? [])];
}

function press(element: HTMLElement, key: string) {
  element.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  );
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  document.body.style.pointerEvents = "";
});

describe("DropdownMenu", () => {
  it("点击触发打开，分组、禁用项与危险项都在", async () => {
    const wrapper = mountAttached(DropdownMenu, {
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () => [
          h(DropdownMenuGroup, { label: "条目" }, () => [
            h(DropdownMenuItem, null, () => "复制一份"),
            h(DropdownMenuItem, { disabled: true }, () => "移动到…"),
          ]),
          h(DropdownMenuSeparator),
          h(DropdownMenuItem, { tone: "danger" }, () => "销毁"),
        ],
      },
    });

    await wrapper.find("button").trigger("click");
    await flushPromises();

    expect(menu()?.textContent).toContain("条目");
    expect(menu()?.textContent).toContain("复制一份");
    expect(menu()?.textContent).toContain("销毁");
    /* Teleport 后 scoped 标记在 wrapper 上，动效样式靠这个专属类命中 */
    expect(menu()?.classList.contains("ef-dropdown-menu")).toBe(true);
    expect(document.querySelector('[role="menuitem"][data-disabled]')).not.toBeNull();
    expect(document.querySelector('[role="menuitem"][data-tone="danger"]')).not.toBeNull();
  });

  it("点操作项后关闭菜单", async () => {
    const wrapper = mountAttached(DropdownMenu, {
      props: { open: undefined },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () => h(DropdownMenuItem, null, () => "复制一份"),
      },
    });

    await wrapper.find("button").trigger("click");
    await flushPromises();

    const item = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
      (node) => node.textContent === "复制一份",
    );
    item?.click();
    await flushPromises();

    expect(menu()).toBeNull();
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);
  });

  it("复选项切换 v-model，且默认不关菜单", async () => {
    const checked = ref(false);
    mountAttached(DropdownMenu, {
      props: { open: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () =>
          h(
            DropdownMenuCheckboxItem,
            {
              modelValue: checked.value,
              "onUpdate:modelValue": (next: boolean) => (checked.value = next),
            },
            () => "缩略图",
          ),
      },
    });

    await flushPromises();
    const item = document.querySelector<HTMLElement>('[role="menuitemcheckbox"]');
    item?.click();
    await flushPromises();

    expect(checked.value).toBe(true);
    expect(menu()).not.toBeNull();
    /* data-checked 挂在根与定位盒上，内层方格不再重复（参考也是两份） */
    expect(item?.hasAttribute("data-checked")).toBe(true);
    expect(item?.querySelector(".ef-menu-item__check[data-checked]")).not.toBeNull();
    expect(item?.querySelector(".ef-menu-item__check-box[data-checked]")).toBeNull();
  });

  it("方向键走到禁用复选项，再继续走到下一项", async () => {
    mountAttached(DropdownMenu, {
      props: { open: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () => [
          h(DropdownMenuCheckboxItem, null, () => "缩略图"),
          h(DropdownMenuCheckboxItem, null, () => "紧凑行距"),
          h(DropdownMenuCheckboxItem, { disabled: true }, () => "按类别分组"),
          h(DropdownMenuSub, { label: "导出为" }, () => [
            h(DropdownMenuItem, null, () => "表格（CSV）"),
          ]),
          h(DropdownMenuItem, null, () => "复制链接"),
        ],
      },
    });

    await flushPromises();

    const items = menuItems();
    expect(items).toHaveLength(5);
    expect(items[2]?.hasAttribute("data-disabled")).toBe(true);

    items[1]?.focus();
    press(items[1]!, "ArrowDown");
    expect(document.activeElement).toBe(items[2]);

    /* 禁用项自己的键盘处理器不会跑，父级要能把焦点接着送到下一行 */
    press(items[2]!, "ArrowDown");
    expect(document.activeElement).toBe(items[3]);
  });

  it("Home / End 停在禁用的首末项上", async () => {
    mountAttached(DropdownMenu, {
      props: { open: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () => [
          h(DropdownMenuItem, { disabled: true }, () => "首项"),
          h(DropdownMenuItem, null, () => "中间"),
          h(DropdownMenuCheckboxItem, { disabled: true }, () => "末项"),
        ],
      },
    });

    await flushPromises();

    const items = menuItems();
    expect(items).toHaveLength(3);

    items[1]?.focus();
    press(items[1]!, "End");
    expect(document.activeElement).toBe(items[2]);

    press(items[2]!, "Home");
    expect(document.activeElement).toBe(items[0]);
  });

  it("单选组更新 v-model，当前项带 is-current", async () => {
    const sort = ref("count");
    mountAttached(DropdownMenu, {
      props: { open: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () =>
          h(
            DropdownMenuRadioGroup,
            {
              modelValue: sort.value,
              "onUpdate:modelValue": (next: string) => (sort.value = next),
            },
            () => [
              h(DropdownMenuRadioItem, { value: "count" }, () => "按数量"),
              h(DropdownMenuRadioItem, { value: "name" }, () => "按名称"),
            ],
          ),
      },
    });

    await flushPromises();

    const target = [...document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')].find(
      (node) => node.textContent === "按名称",
    );
    target?.click();
    await flushPromises();

    expect(sort.value).toBe("name");
    const current = document.querySelector<HTMLElement>(".ef-menu-item.is-current");
    expect(current?.textContent).toContain("按名称");
  });

  it("strong 面板固定深色", async () => {
    mountAttached(DropdownMenu, {
      props: { open: true, variant: "strong" },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () => h(DropdownMenuItem, null, () => "简体中文"),
      },
    });

    await flushPromises();
    expect(menu()?.getAttribute("data-theme")).toBe("dark");
    expect(menu()?.getAttribute("data-variant")).toBe("strong");
  });

  it("子菜单按 → 展开", async () => {
    mountAttached(DropdownMenu, {
      props: { open: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () =>
          h(DropdownMenuSub, { label: "导出为" }, () => [
            h(DropdownMenuItem, null, () => "表格（CSV）"),
          ]),
      },
    });

    await flushPromises();

    const subTrigger = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
      (node) => node.textContent?.includes("导出为"),
    );
    expect(subTrigger).not.toBeUndefined();

    subTrigger?.focus();
    subTrigger?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
    );
    await flushPromises();

    const sub = document.querySelector<HTMLElement>(".ef-menu--sub");
    expect(sub?.textContent).toContain("表格（CSV）");
  });

  it("强调条只由 transform 过渡驱动，退场不瞬间收成 0", () => {
    /* scoped data-v 在 Reka 的定位 wrapper 上，动效必须挂到带专属类的 :global 规则 */
    expect(style).toContain(":global(.ef-menu.ef-dropdown-menu)");

    /* 全局 ef-overlay-bar-in 关键帧必须关掉，否则 scale 与 transform 两条曲线相乘 */
    const barStart = style.indexOf(":global(.ef-menu.ef-dropdown-menu::before)");
    const bar = style.slice(barStart, style.indexOf("}", barStart));
    expect(bar).toContain("animation: none");
    expect(bar).toContain("transition: transform");
    expect(style).not.toMatch(/animation:[^;]*ef-overlay-bar-in/);

    /* 共享关闭规则会把 scale 压成 0；这里覆盖掉，退场才和参考一样只淡出 */
    const closedStart = style.indexOf(
      ':global(.ef-menu.ef-dropdown-menu[data-state="closed"]::before)',
    );
    const closedBar = style.slice(closedStart, style.indexOf("}", closedStart));
    expect(closedBar).toContain("scale: none");
    expect(closedBar).toContain("animation: none");

    /* 进场起点也只写 transform，和过渡同一条驱动 */
    const starting = style.slice(style.indexOf("@starting-style"));
    expect(starting).toContain("transform: scaleX(0)");
  });
});
