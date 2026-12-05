/*
 * SelectItem 的行为测试：选中钩子、文字容器、禁用项可达性、原生属性透传。
 * 选项要活在 Reka 的 SelectRoot/Content 里，所以用 Select 的自定义面板挂载；
 * 这里只断言组件自己的契约，面板级行为在 Select.test.ts。
 */
import { mount, enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { h, nextTick } from "vue";
import Select from "./Select.vue";
import SelectItem from "./SelectItem.vue";

enableAutoUnmount(afterEach);

const items = [
  { value: "valley", label: "四号谷地" },
  { value: "ridge", label: "北岭" },
  { value: "delta", label: "三角洲", disabled: true },
];

async function settle() {
  await flushPromises();
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
}

/* 自定义面板：三个 SelectItem 直接给组件，不走 items 自动生成 */
function mountItems(
  options: { strong?: boolean; defaultValue?: string } = {},
) {
  return mount(Select, {
    props: {
      items,
      defaultValue: options.defaultValue,
      panelVariant: options.strong ? "strong" : "plain",
      "aria-label": "地区",
    },
    slots: {
      default: () => [
        h(SelectItem, { value: "valley" }, () => "四号谷地"),
        h(SelectItem, { value: "ridge" }, () => "北岭"),
        h(SelectItem, { value: "delta", disabled: true }, () => "三角洲"),
      ],
    },
    attachTo: document.body,
  });
}

async function open(wrapper: ReturnType<typeof mount>) {
  await wrapper.get('[role="combobox"]').trigger("keydown", { key: "Enter" });
  await settle();
}

const options = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));

describe("SelectItem", () => {
  it("选中项带 data-selected，文字容器是 div", async () => {
    const wrapper = mountItems({ defaultValue: "ridge" });
    await open(wrapper);

    const [valley, ridge] = options();
    expect(valley?.hasAttribute("data-selected")).toBe(false);
    expect(ridge?.getAttribute("data-selected")).toBe("");
    expect(ridge?.getAttribute("data-state")).toBe("checked");

    const text = ridge?.querySelector(".ef-select__item-text");
    expect(text?.tagName).toBe("DIV");
    expect(text?.textContent).toBe("北岭");
  });

  it("禁用项有 tabindex，方向键能停上去，回车不选中", async () => {
    const wrapper = mountItems();
    await open(wrapper);

    const delta = options().find((item) => item.textContent?.includes("三角洲"));
    expect(delta?.getAttribute("tabindex")).toBe("-1");
    expect(delta?.getAttribute("aria-disabled")).toBe("true");

    const listbox = document.querySelector<HTMLElement>('[role="listbox"]')!;
    for (let index = 0; index < 3; index += 1) {
      listbox.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowDown",
          bubbles: true,
          cancelable: true,
        }),
      );
      await settle();
    }
    expect(document.activeElement?.textContent?.trim()).toBe("三角洲");

    (document.activeElement as HTMLElement).dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        bubbles: true,
        cancelable: true,
      }),
    );
    await settle();
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("strong 面板里“已选且禁用”的当前项同时带 checked 与 disabled", async () => {
    const wrapper = mountItems({ strong: true, defaultValue: "delta" });
    await open(wrapper);

    const delta = options().find((item) => item.textContent?.includes("三角洲"));
    expect(delta?.getAttribute("data-state")).toBe("checked");
    expect(delta?.getAttribute("data-disabled")).toBe("");
  });

  it("原生属性与 data-* 透传到选项根节点", async () => {
    const wrapper = mount(Select, {
      props: { items, "aria-label": "地区" },
      slots: {
        default: () => [
          h(
            SelectItem,
            {
              value: "valley",
              "aria-label": "四号谷地（选项）",
              "data-testid": "valley-option",
            },
            () => "四号谷地",
          ),
        ],
      },
      attachTo: document.body,
    });
    await open(wrapper);

    const [valley] = options();
    expect(valley?.getAttribute("aria-label")).toBe("四号谷地（选项）");
    expect(valley?.getAttribute("data-testid")).toBe("valley-option");
  });
});
