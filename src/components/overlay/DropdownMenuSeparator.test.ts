/*
 * DropdownMenuSeparator 的行为测试：role / aria-orientation / data-orientation、
 * 原生属性透传与默认插槽。参考的 Separator 允许 div 属性并渲染 children。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { h } from "vue";
import DropdownMenu from "./DropdownMenu.vue";
import DropdownMenuItem from "./DropdownMenuItem.vue";
import DropdownMenuSeparator from "./DropdownMenuSeparator.vue";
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

function separator() {
  return document.querySelector<HTMLElement>(".ef-menu-separator");
}

async function openWith(content: () => ReturnType<typeof h>) {
  mountAttached(DropdownMenu, {
    props: { open: true },
    slots: {
      trigger: () => h(Button, null, () => "菜单"),
      default: () => [
        h(DropdownMenuItem, null, () => "复制一份"),
        content(),
      ],
    },
  });
  await flushPromises();
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  document.body.style.pointerEvents = "";
});

describe("DropdownMenuSeparator", () => {
  it("默认是横向分隔线，不进入菜单项集合", async () => {
    await openWith(() => h(DropdownMenuSeparator));

    const line = separator()!;
    expect(line).not.toBeNull();
    expect(line.getAttribute("role")).toBe("separator");
    expect(line.getAttribute("aria-orientation")).toBe("horizontal");
    expect(line.getAttribute("data-orientation")).toBe("horizontal");
    expect(line.hasAttribute("tabindex")).toBe(false);
    /* 分隔线不注册成 Reka 的 collection item，方向键不会停在它上面 */
    expect(line.hasAttribute("data-reka-collection-item")).toBe(false);
    expect(line.textContent).toBe("");
  });

  it("原生属性落到线根：id 除外（Class / data-* / aria-* 都透传）", async () => {
    await openWith(() =>
      h(DropdownMenuSeparator, {
        "data-testid": "above-danger",
        "aria-label": "分隔",
        class: "my-2",
      }),
    );

    const line = separator()!;
    expect(line.getAttribute("data-testid")).toBe("above-danger");
    expect(line.getAttribute("aria-label")).toBe("分隔");
    expect(line.classList.contains("my-2")).toBe(true);
    /* 默认类名不能被使用方的 class 顶掉，两个并存 */
    expect(line.classList.contains("ef-menu-separator")).toBe(true);
  });

  it("默认插槽渲染进线里，参考的 children 契约成立", async () => {
    await openWith(() =>
      h(DropdownMenuSeparator, null, () => "或"),
    );

    expect(separator()?.textContent).toBe("或");
  });
});
