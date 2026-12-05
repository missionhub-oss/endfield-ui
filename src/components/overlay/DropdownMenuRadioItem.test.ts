/*
 * DropdownMenuRadioItem 行为测试：当前项/未选项的状态属性、行尾、禁用、键盘序列、
 * 禁用项高亮、strong 当前项、选后关闭与样式契约。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h, ref, type VNode } from "vue";
import Button from "../action/Button.vue";
import DropdownMenu from "./DropdownMenu.vue";
import DropdownMenuRadioGroup from "./DropdownMenuRadioGroup.vue";
import DropdownMenuRadioItem from "./DropdownMenuRadioItem.vue";

const mounted: ReturnType<typeof mount>[] = [];

/* vitest 配了 css:false，组件样式不会进 jsdom；直接读 SFC 与共享 mixin 做契约检查 */
const sfc = readFileSync(resolve(process.cwd(), "src/components/overlay/DropdownMenuRadioItem.vue"), "utf8");
const style = sfc.slice(sfc.indexOf("<style"), sfc.lastIndexOf("</style>"));
const sharedStyle = readFileSync(resolve(process.cwd(), "src/components/overlay/_overlay-shared.scss"), "utf8");

function mountAttached(component: Parameters<typeof mount>[0], options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(component, { attachTo: document.body, ...options });
  mounted.push(wrapper);
  return wrapper;
}

function radioItems() {
  return [...document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')];
}

function menu() {
  return document.querySelector<HTMLElement>(".ef-menu");
}

function radioItem(text: string) {
  return radioItems().find((item) => item.textContent?.includes(text));
}

/*
 * 模拟 defineCustomElement：Vue 在创建实例时先调 vnode.ce、后跑 setup，
 * 这里把实例标成 isCE，setup 里读到的就是自定义元素路径。
 */
function asCustomElement(vnode: VNode): VNode {
  (vnode as VNode & { ce?: (instance: { isCE?: boolean }) => void }).ce = (
    instance,
  ) => {
    instance.isCE = true;
  };
  return vnode;
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  document.body.style.pointerEvents = "";
});

describe("DropdownMenuRadioItem", () => {
  it("当前项带 checked 状态，未选项带 unchecked 状态", async () => {
    mountAttached(DropdownMenu, {
      props: { open: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () =>
          h(
            DropdownMenuRadioGroup,
            { modelValue: "count" },
            () => [
              h(DropdownMenuRadioItem, { value: "count" }, () => "按数量"),
              h(DropdownMenuRadioItem, { value: "name" }, () => "按名称"),
            ],
          ),
      },
    });

    await flushPromises();

    const current = radioItem("按数量");
    const other = radioItem("按名称");
    expect(current?.getAttribute("aria-checked")).toBe("true");
    expect(current?.hasAttribute("data-checked")).toBe(true);
    expect(current?.hasAttribute("data-unchecked")).toBe(false);
    expect(current?.classList.contains("is-current")).toBe(true);

    expect(other?.getAttribute("aria-checked")).toBe("false");
    expect(other?.hasAttribute("data-checked")).toBe(false);
    expect(other?.hasAttribute("data-unchecked")).toBe(true);
  });

  it("没有行尾内容时不生成行尾节点", async () => {
    mountAttached(DropdownMenu, {
      props: { open: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () =>
          h(
            DropdownMenuRadioGroup,
            { modelValue: "count" },
            () => [
              h(DropdownMenuRadioItem, { value: "count" }, () => "按数量"),
              h(DropdownMenuRadioItem, { value: "name", end: 12 }, () => "按名称"),
            ],
          ),
      },
    });

    await flushPromises();

    const ends = document.querySelectorAll(".ef-menu-item__end");
    expect(ends).toHaveLength(1);
    expect(ends[0]?.textContent?.trim()).toBe("12");
  });

  it("原生自定义元素读不到插槽时仍保留行尾容器", async () => {
    mountAttached(DropdownMenu, {
      props: { open: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () =>
          h(DropdownMenuRadioGroup, { modelValue: "count" }, () => [
            asCustomElement(
              h(DropdownMenuRadioItem, { value: "count" }, () => "按数量"),
            ),
          ]),
      },
    });

    await flushPromises();

    /* 自定义元素把插槽编译成 <slot> 占位，容器留给样式里的 :empty 收口 */
    expect(
      radioItem("按数量")?.querySelector(".ef-menu-item__end"),
    ).not.toBeNull();
  });

  it("禁用项有 aria-disabled 与 data-disabled，点了不改值", async () => {
    const value = ref("count");
    mountAttached(DropdownMenu, {
      props: { open: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () =>
          h(
            DropdownMenuRadioGroup,
            {
              modelValue: value.value,
              "onUpdate:modelValue": (next: string) => (value.value = next),
            },
            () => [
              h(DropdownMenuRadioItem, { value: "count" }, () => "按数量"),
              h(DropdownMenuRadioItem, { value: "name", disabled: true }, () => "按名称"),
            ],
          ),
      },
    });

    await flushPromises();

    const disabled = radioItem("按名称");
    expect(disabled?.getAttribute("aria-disabled")).toBe("true");
    expect(disabled?.hasAttribute("data-disabled")).toBe(true);

    disabled?.click();
    await flushPromises();
    expect(value.value).toBe("count");
  });

  it("方向键仍会停在禁用项上，读屏能读到它", async () => {
    mountAttached(DropdownMenu, {
      props: { open: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () =>
          h(
            DropdownMenuRadioGroup,
            { modelValue: "count" },
            () => [
              h(DropdownMenuRadioItem, { value: "count" }, () => "按数量"),
              h(DropdownMenuRadioItem, { value: "name", disabled: true }, () => "按名称"),
              h(DropdownMenuRadioItem, { value: "rarity" }, () => "按稀有度"),
            ],
          ),
      },
    });

    await flushPromises();

    const items = radioItems();
    items[0]?.focus();
    await flushPromises();
    expect(items[0]?.hasAttribute("data-highlighted")).toBe(true);

    items[0]?.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowDown",
        bubbles: true,
        cancelable: true,
      }),
    );
    await flushPromises();

    expect(document.activeElement).toBe(items[1]);
    /* 高亮与焦点一起走：上一项不能留着 data-highlighted */
    expect(items[1]?.hasAttribute("data-highlighted")).toBe(true);
    expect(items[0]?.hasAttribute("data-highlighted")).toBe(false);
  });

  it("Home / End 也会停在禁用项上", async () => {
    mountAttached(DropdownMenu, {
      props: { open: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () =>
          h(
            DropdownMenuRadioGroup,
            { modelValue: "name" },
            () => [
              h(DropdownMenuRadioItem, { value: "count", disabled: true }, () => "按数量"),
              h(DropdownMenuRadioItem, { value: "name" }, () => "按名称"),
              h(DropdownMenuRadioItem, { value: "rarity", disabled: true }, () => "按稀有度"),
            ],
          ),
      },
    });

    await flushPromises();

    const items = radioItems();
    items[1]?.focus();
    items[1]?.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "End",
        bubbles: true,
        cancelable: true,
      }),
    );
    await flushPromises();
    expect(document.activeElement).toBe(items[2]);
    expect(items[2]?.hasAttribute("data-highlighted")).toBe(true);
    expect(items[1]?.hasAttribute("data-highlighted")).toBe(false);

    items[2]?.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Home",
        bubbles: true,
        cancelable: true,
      }),
    );
    await flushPromises();
    expect(document.activeElement).toBe(items[0]);
    expect(items[0]?.hasAttribute("data-highlighted")).toBe(true);
    expect(items[2]?.hasAttribute("data-highlighted")).toBe(false);
  });

  it("当前项获焦时，焦点与高亮都在当前项上", async () => {
    mountAttached(DropdownMenu, {
      props: { open: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () =>
          h(
            DropdownMenuRadioGroup,
            { modelValue: "count" },
            () => [
              h(DropdownMenuRadioItem, { value: "count" }, () => "按数量"),
              h(DropdownMenuRadioItem, { value: "name" }, () => "按名称"),
            ],
          ),
      },
    });

    await flushPromises();

    const current = radioItem("按数量");
    current?.focus();
    await flushPromises();

    expect(document.activeElement).toBe(current);
    expect(current?.classList.contains("is-current")).toBe(true);
    expect(current?.hasAttribute("data-highlighted")).toBe(true);
  });

  it("strong 面板的当前项用 is-current-strong，禁用当前项仍保留当前项标记", async () => {
    mountAttached(DropdownMenu, {
      props: { open: true, variant: "strong" },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () =>
          h(
            DropdownMenuRadioGroup,
            { modelValue: "ja" },
            () => [
              h(DropdownMenuRadioItem, { value: "zh" }, () => "简体中文"),
              h(DropdownMenuRadioItem, { value: "ja", disabled: true }, () => "日本語"),
            ],
          ),
      },
    });

    await flushPromises();

    const current = radioItem("日本語");
    const other = radioItem("简体中文");
    expect(current?.classList.contains("is-current-strong")).toBe(true);
    expect(current?.classList.contains("is-current")).toBe(false);
    expect(current?.getAttribute("aria-checked")).toBe("true");
    expect(current?.hasAttribute("data-checked")).toBe(true);
    expect(current?.getAttribute("aria-disabled")).toBe("true");
    expect(current?.hasAttribute("data-disabled")).toBe(true);

    expect(other?.classList.contains("is-current-strong")).toBe(false);
    expect(other?.hasAttribute("data-checked")).toBe(false);

    /* 禁用的当前项也能获焦，高亮和当前项标记都保留 */
    current?.focus();
    await flushPromises();
    expect(document.activeElement).toBe(current);
    expect(current?.hasAttribute("data-highlighted")).toBe(true);
    expect(current?.classList.contains("is-current-strong")).toBe(true);
  });

  it("选中后关闭菜单；closeOnClick=false 时保留菜单", async () => {
    const closedValue = ref("count");
    mountAttached(DropdownMenu, {
      props: { defaultOpen: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () =>
          h(
            DropdownMenuRadioGroup,
            {
              modelValue: closedValue.value,
              "onUpdate:modelValue": (next: string) => (closedValue.value = next),
            },
            () => [
              h(DropdownMenuRadioItem, { value: "count" }, () => "按数量"),
              h(DropdownMenuRadioItem, { value: "name" }, () => "按名称"),
            ],
          ),
      },
    });

    await flushPromises();
    radioItem("按数量")?.click();
    await flushPromises();
    expect(document.querySelector('[role="menu"]')).toBeNull();

    const keptValue = ref("zh");
    mountAttached(DropdownMenu, {
      props: { defaultOpen: true, variant: "strong" },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () =>
          h(
            DropdownMenuRadioGroup,
            {
              modelValue: keptValue.value,
              "onUpdate:modelValue": (next: string) => (keptValue.value = next),
            },
            () => [
              h(DropdownMenuRadioItem, { value: "zh", closeOnClick: false }, () => "简体中文"),
              h(DropdownMenuRadioItem, { value: "en", closeOnClick: false }, () => "English"),
            ],
          ),
      },
    });

    await flushPromises();
    radioItem("English")?.click();
    await flushPromises();
    expect(keptValue.value).toBe("en");
    expect(document.querySelector('[role="menu"]')).not.toBeNull();
    expect(radioItem("English")?.getAttribute("aria-checked")).toBe("true");
  });

  it("当前项状态类留在 :where 内，非高亮态交给使用方 class", () => {
    expect(style).toMatch(
      /:where\(\.ef-menu-item\.is-current\)\s*\{\s*@include menu-item-current;/,
    );
    expect(style).toMatch(
      /:where\(\.ef-menu-item\.is-current-strong\)\s*\{\s*@include menu-item-current-strong;/,
    );
    /* 基础 mixin 的 [data-highlighted] 经 scoped 后是 0,2,0；高亮态另守当前项自己的底 */
    expect(style).toContain(":where(.ef-menu-item.is-current)[data-highlighted]");
    expect(style).toContain(":where(.ef-menu-item.is-current-strong)[data-highlighted]");
    expect(style).not.toMatch(/(^|\n)\.ef-menu-item\.is-current\s*\{/);
    expect(style).not.toMatch(/(^|\n)\.ef-menu-item\.is-current-strong\s*\{/);
    /* 禁用色仍压在 strong 当前项之上 */
    expect(style).toMatch(
      /\.ef-menu-item\.is-current-strong\[data-disabled\]\s*\{\s*color:\s*var\(--ef-ink-disabled\);/,
    );
  });

  it("禁用项获焦后按空格与回车会阻止默认行为", async () => {
    mountAttached(DropdownMenu, {
      props: { open: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () =>
          h(DropdownMenuRadioGroup, { modelValue: "name" }, () => [
            h(DropdownMenuRadioItem, { value: "count", disabled: true }, () => "按数量"),
            h(DropdownMenuRadioItem, { value: "name" }, () => "按名称"),
          ]),
      },
    });

    await flushPromises();

    const disabled = radioItem("按数量")!;
    disabled.focus();
    await flushPromises();

    for (const key of [" ", "Enter"]) {
      const event = new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
      });
      disabled.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    }
  });

  it("导航接管只 preventDefault，不吞掉祖先的 keydown", async () => {
    mountAttached(DropdownMenu, {
      props: { open: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () =>
          h(DropdownMenuRadioGroup, { modelValue: "count" }, () => [
            h(DropdownMenuRadioItem, { value: "count" }, () => "按数量"),
            h(DropdownMenuRadioItem, { value: "name", disabled: true }, () => "按名称"),
          ]),
      },
    });

    await flushPromises();

    const items = radioItems();
    const spy = vi.fn();
    menu()?.addEventListener("keydown", spy);

    items[0]?.focus();
    items[0]?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }),
    );
    await flushPromises();

    expect(document.activeElement).toBe(items[1]);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("行尾行高按参考 text-xs 的 1.25，不再继承 1.4", () => {
    expect(style).toContain("line-height: 1.25");
    expect(style).toMatch(
      /\.ef-menu-item__end\s*\{[^}]*font-size:\s*var\(--ef-text-xs\);[^}]*line-height:\s*1\.25/,
    );
  });

  it("公开属性面允许原生 aria-* / data-* 与 title", async () => {
    mountAttached(DropdownMenu, {
      props: { open: true },
      slots: {
        trigger: () => h(Button, null, () => "菜单"),
        default: () =>
          h(DropdownMenuRadioGroup, { modelValue: "count" }, () => [
            h(
              DropdownMenuRadioItem,
              {
                value: "count",
                "aria-label": "按数量排序",
                "data-testid": "sort-count",
                title: "计数",
              },
              () => "按数量",
            ),
          ]),
      },
    });

    await flushPromises();

    const item = radioItem("按数量");
    expect(item?.getAttribute("aria-label")).toBe("按数量排序");
    expect(item?.getAttribute("data-testid")).toBe("sort-count");
    expect(item?.getAttribute("title")).toBe("计数");
  });

  it("焦点环画在内侧，strong 当前项用 on-action 色并保留高对比左缘", () => {
    expect(style).toContain("@include menu-item;");
    expect(style).toContain("@include menu-item-current-strong;");
    expect(sharedStyle).toMatch(
      /@mixin menu-item \{[\s\S]*?@include focus-ring-inset;/,
    );
    expect(sharedStyle).toMatch(
      /@mixin menu-item-current-strong \{[\s\S]*?outline-color:\s*var\(--ef-on-action\)/,
    );
    expect(sharedStyle).toMatch(
      /@mixin menu-item-current-strong \{[\s\S]*?outline-offset:\s*-4px/,
    );
    expect(sharedStyle).toMatch(
      /@mixin menu-item-current-strong \{[\s\S]*?forced-colors: active[\s\S]*?background:\s*Highlight/,
    );
    expect(sharedStyle).toMatch(
      /@mixin menu-item-current \{[\s\S]*?&::before \{[\s\S]*?background:\s*Highlight/,
    );
  });
});
