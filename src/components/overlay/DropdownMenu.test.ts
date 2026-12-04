/*
 * DropdownMenu 的行为测试：打开/选择关闭、复选、单选、深色面板与子菜单。
 */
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

function mountAttached(component: Parameters<typeof mount>[0], options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(component, { attachTo: document.body, ...options });
  mounted.push(wrapper);
  return wrapper;
}

function menu() {
  return document.querySelector<HTMLElement>(".ef-menu");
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
    expect(document.querySelector(".ef-menu-item__check-box[data-checked]")).not.toBeNull();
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
});
