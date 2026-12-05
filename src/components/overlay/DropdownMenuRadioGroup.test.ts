/*
 * DropdownMenuRadioGroup 的行为测试：标签分支（aria-hidden / 空插槽 / 富标签）、
 * 无标签单层 group、消费者 aria-labelledby 的落点、整组禁用与未选初始值。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { h } from "vue";
import Button from "../action/Button.vue";
import DropdownMenu from "./DropdownMenu.vue";
import DropdownMenuRadioGroup from "./DropdownMenuRadioGroup.vue";
import DropdownMenuRadioItem from "./DropdownMenuRadioItem.vue";

const mounted: ReturnType<typeof mount>[] = [];

function mountAttached(
  component: Parameters<typeof mount>[0],
  options: Parameters<typeof mount>[1] = {},
) {
  const wrapper = mount(component, { attachTo: document.body, ...options });
  mounted.push(wrapper);
  return wrapper;
}

function groups() {
  return [...document.querySelectorAll<HTMLElement>('[role="group"]')];
}

function labels() {
  return [...document.querySelectorAll<HTMLElement>(".ef-menu-group__label")];
}

function radioItems() {
  return [...document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')];
}

/* 直接以打开状态挂载菜单，单选组由调用方给 */
async function openMenu(group: () => ReturnType<typeof h>) {
  mountAttached(DropdownMenu, {
    props: { defaultOpen: true },
    slots: {
      trigger: () => h(Button, null, () => "菜单"),
      default: group,
    },
  });
  await flushPromises();
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  document.body.style.pointerEvents = "";
});

describe("DropdownMenuRadioGroup", () => {
  it("有 label 时外层 group 由隐藏标签命名，内层 group 不重复命名", async () => {
    await openMenu(() =>
      h(DropdownMenuRadioGroup, { label: "排序方式", modelValue: "count" }, () => [
        h(DropdownMenuRadioItem, { value: "count" }, () => "按数量"),
      ]),
    );

    const [outer, inner] = groups();
    const [label] = labels();
    expect(groups()).toHaveLength(2);
    expect(label).not.toBeUndefined();
    /* 可见标签自身隐藏，组名仍由 aria-labelledby 指向它计算 */
    expect(label?.getAttribute("aria-hidden")).toBe("true");
    expect(outer?.getAttribute("aria-labelledby")).toBe(label?.id);
    expect(inner?.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("没有 label 时只渲染一层无名 group", async () => {
    await openMenu(() =>
      h(DropdownMenuRadioGroup, { modelValue: "count" }, () => [
        h(DropdownMenuRadioItem, { value: "count" }, () => "按数量"),
      ]),
    );

    expect(groups()).toHaveLength(1);
    expect(labels()).toHaveLength(0);
    expect(groups()[0]?.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("label=\"\" 不生成标签和空名字的 group", async () => {
    await openMenu(() =>
      h(DropdownMenuRadioGroup, { label: "" }, () => [
        h(DropdownMenuRadioItem, { value: "count" }, () => "按数量"),
      ]),
    );

    expect(groups()).toHaveLength(1);
    expect(labels()).toHaveLength(0);
  });

  it("纯空白的 #label 不生成标签，也不多套一层 group", async () => {
    await openMenu(() =>
      h(DropdownMenuRadioGroup, null, {
        default: () => [h(DropdownMenuRadioItem, { value: "count" }, () => "按数量")],
        label: () => "   ",
      }),
    );

    expect(groups()).toHaveLength(1);
    expect(labels()).toHaveLength(0);
  });

  it("#label 有富内容时按有标签处理", async () => {
    await openMenu(() =>
      h(DropdownMenuRadioGroup, null, {
        default: () => [h(DropdownMenuRadioItem, { value: "count" }, () => "按数量")],
        label: () => h("strong", null, "排序"),
      }),
    );

    const [label] = labels();
    expect(label).not.toBeUndefined();
    expect(groups()).toHaveLength(2);
    expect(label?.querySelector("strong")?.textContent).toBe("排序");
    expect(label?.getAttribute("aria-hidden")).toBe("true");
  });

  it("消费者传 aria-labelledby 时只作用于内层 group", async () => {
    await openMenu(() =>
      h(DropdownMenuRadioGroup, {
        label: "排序方式",
        modelValue: "count",
        "aria-labelledby": "external-name",
      }, () => [h(DropdownMenuRadioItem, { value: "count" }, () => "按数量")]),
    );

    const [outer, inner] = groups();
    const [label] = labels();
    expect(inner?.getAttribute("aria-labelledby")).toBe("external-name");
    expect(outer?.getAttribute("aria-labelledby")).toBe(label?.id);
  });

  it("整组禁用时组根与每个选项都带上禁用状态", async () => {
    await openMenu(() =>
      h(DropdownMenuRadioGroup, { modelValue: "count", disabled: true }, () => [
        h(DropdownMenuRadioItem, { value: "count" }, () => "按数量"),
        h(DropdownMenuRadioItem, { value: "name" }, () => "按名称"),
      ]),
    );

    const [group] = groups();
    expect(group?.getAttribute("aria-disabled")).toBe("true");
    expect(group?.hasAttribute("data-disabled")).toBe(true);

    const items = radioItems();
    expect(items).toHaveLength(2);
    for (const item of items) {
      expect(item.getAttribute("aria-disabled")).toBe("true");
      expect(item.hasAttribute("data-disabled")).toBe(true);
    }
  });

  it("不给初始值时没有选项被选中，value=\"\" 不会冒领", async () => {
    await openMenu(() =>
      h(DropdownMenuRadioGroup, null, () => [
        h(DropdownMenuRadioItem, { value: "" }, () => "无"),
        h(DropdownMenuRadioItem, { value: "a" }, () => "A"),
      ]),
    );

    for (const item of radioItems()) {
      expect(item.getAttribute("aria-checked")).toBe("false");
      expect(item.hasAttribute("data-checked")).toBe(false);
    }
  });

  it("标签样式契约：内边距与 1.25 行高，不只靠 :empty 收口", () => {
    const sfc = readFileSync(
      resolve(process.cwd(), "src/components/overlay/DropdownMenuRadioGroup.vue"),
      "utf8",
    );
    const style = sfc.slice(sfc.indexOf("<style"), sfc.lastIndexOf("</style>"));
    expect(style).toMatch(
      /padding:\s*0\.5rem\s+0\.75rem\s+0\.25rem;/,
    );
    expect(style).toContain("line-height: 1.25");
    /* 空白插槽由渲染层判断，:empty 只兜底没有子节点的情况 */
    expect(sfc).toContain("hasRenderable");
    expect(sfc).toContain('aria-hidden="true"');
  });
});
