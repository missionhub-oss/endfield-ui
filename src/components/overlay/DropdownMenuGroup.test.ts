/*
 * DropdownMenuGroup 的行为测试：组语义、可见但隐藏的标签、空标题不占位，
 * 以及原生自定义元素里 slot="label" 的出口必须真实存在。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { h } from "vue";
import DropdownMenu from "./DropdownMenu.vue";
import DropdownMenuGroup from "./DropdownMenuGroup.vue";
import DropdownMenuItem from "./DropdownMenuItem.vue";
import Button from "../action/Button.vue";

const mounted: ReturnType<typeof mount>[] = [];

function mountAttached(
  component: Parameters<typeof mount>[0],
  options: Parameters<typeof mount>[1] = {},
) {
  const wrapper = mount(component, { attachTo: document.body, ...options });
  mounted.push(wrapper);
  return wrapper;
}

/* 打开态菜单里只有一组，直接取第一个 role=group */
function group() {
  return document.querySelector<HTMLElement>('[role="group"]');
}

function labelOf(node: HTMLElement) {
  const id = node.getAttribute("aria-labelledby");
  return id ? document.getElementById(id) : null;
}

async function openGroup(groupVNode: ReturnType<typeof h>) {
  mountAttached(DropdownMenu, {
    props: { open: true },
    slots: {
      trigger: () => h(Button, null, () => "菜单"),
      default: () => groupVNode,
    },
  });
  await flushPromises();
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  document.body.style.pointerEvents = "";
});

describe("DropdownMenuGroup", () => {
  it("组是 role=group，组名来自可见但 aria-hidden 的标签", async () => {
    await openGroup(
      h(DropdownMenuGroup, { label: "条目" }, () => [
        h(DropdownMenuItem, null, () => "复制一份"),
      ]),
    );

    const root = group()!;
    expect(root).not.toBeNull();

    const label = labelOf(root)!;
    expect(label).not.toBeNull();
    expect(label.textContent?.trim()).toBe("条目");
    expect(label.getAttribute("aria-hidden")).toBe("true");
  });

  it("标题插槽里的富内容也进标签，组名跟着它走", async () => {
    await openGroup(
      h(DropdownMenuGroup, null, {
        label: () => [h("span", { "data-mark": "new" }, "新"), " 本日更新"],
        default: () => h(DropdownMenuItem, null, () => "复制一份"),
      }),
    );

    const root = group()!;
    const label = labelOf(root)!;
    expect(label.querySelector('[data-mark="new"]')).not.toBeNull();
    expect(label.textContent?.replace(/\s+/g, " ").trim()).toBe("新 本日更新");
  });

  it("没有标题时不写 aria-labelledby，使用方的 aria-label 不被压掉", async () => {
    await openGroup(
      h(
        DropdownMenuGroup,
        { "aria-label": "自定义组" },
        () => h(DropdownMenuItem, null, () => "复制一份"),
      ),
    );

    const root = group()!;
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(root.getAttribute("aria-label")).toBe("自定义组");
  });

  it("空白标题不占位：标签出口留着但判空，组名回落", async () => {
    await openGroup(
      h(
        DropdownMenuGroup,
        { label: "   ", "aria-label": "空组" },
        () => h(DropdownMenuItem, null, () => "复制一份"),
      ),
    );

    const root = group()!;
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(root.getAttribute("aria-label")).toBe("空组");

    const label = root.querySelector<HTMLElement>(".ef-menu-group__label")!;
    expect(label).not.toBeNull();
    expect(label.classList.contains("is-blank")).toBe(true);
    /* 样式里两条兜底都在：无节点用 :empty，空白文本用 is-blank */
    const sfc = readFileSync(
      resolve(process.cwd(), "src/components/overlay/DropdownMenuGroup.vue"),
      "utf8",
    );
    const style = sfc.slice(sfc.indexOf("<style"), sfc.lastIndexOf("</style>"));
    expect(style).toContain("&:empty");
    expect(style).toContain("&.is-blank");
    expect(style).toContain("display: none");
  });

  it("标签出口始终渲染（原生 slot 依赖它），空白时只靠样式收口", async () => {
    await openGroup(
      h(DropdownMenuGroup, null, () => h(DropdownMenuItem, null, () => "复制一份")),
    );

    const label = group()!.querySelector<HTMLElement>(".ef-menu-group__label");
    /* 原生自定义元素里 useSlots() 看不到 slot="label"；出口不存在就永远投不回来 */
    expect(label).not.toBeNull();
    expect(label?.classList.contains("is-blank")).toBe(true);
  });
});
