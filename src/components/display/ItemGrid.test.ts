/*
 * ItemGrid 的行为测试：方向键落点的纯函数、漫游 tabindex、键盘移动。
 */
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";
import ItemGrid, { nextSlotIndex } from "./ItemGrid.vue";
import ItemSlot from "./ItemSlot.vue";

/* 三列的网格，第三行只有两格：
 *   0 1 2
 *   3 4 5
 *   6 7
 */
const positions = Array.from({ length: 8 }, (_, index) => ({
  top: Math.floor(index / 3) * 80,
  left: (index % 3) * 80,
}));

describe("nextSlotIndex", () => {
  it("左右在同一行里移动，到头不折行", () => {
    expect(nextSlotIndex(positions, 0, "ArrowRight")).toBe(1);
    expect(nextSlotIndex(positions, 2, "ArrowRight")).toBe(2);
    expect(nextSlotIndex(positions, 4, "ArrowLeft")).toBe(3);
    expect(nextSlotIndex(positions, 3, "ArrowLeft")).toBe(3);
  });

  it("上下落在相邻一行的同一列", () => {
    expect(nextSlotIndex(positions, 1, "ArrowDown")).toBe(4);
    expect(nextSlotIndex(positions, 4, "ArrowUp")).toBe(1);
    expect(nextSlotIndex(positions, 0, "ArrowUp")).toBe(0);
    expect(nextSlotIndex(positions, 7, "ArrowDown")).toBe(7);
  });

  it("下一行没有这一列时，落在水平位置最近的那一格", () => {
    expect(nextSlotIndex(positions, 5, "ArrowDown")).toBe(7);
  });

  it("Home / End 到行首行尾，带 Ctrl 到第一格和最后一格", () => {
    expect(nextSlotIndex(positions, 4, "Home")).toBe(3);
    expect(nextSlotIndex(positions, 4, "End")).toBe(5);
    expect(nextSlotIndex(positions, 4, "Home", true)).toBe(0);
    expect(nextSlotIndex(positions, 4, "End", true)).toBe(7);
  });

  it("顶边差一两个小数像素的仍然算同一行", () => {
    const uneven = [
      { top: 0, left: 0 },
      { top: 0.4, left: 80 },
      { top: 80, left: 0 },
    ];
    expect(nextSlotIndex(uneven, 0, "ArrowRight")).toBe(1);
    expect(nextSlotIndex(uneven, 1, "ArrowDown")).toBe(2);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

function mountGrid(
  names = ["碎石", "滤芯", "合金锭", "备用电池", "冷却液", "高能燃料"],
  options: { selected?: string; disabled?: string[] } = {},
) {
  return mount(
    {
      render() {
        return h(
          ItemGrid,
          { "aria-label": "物资" },
          {
            default: () =>
              names.map((name) =>
                h(
                  ItemSlot,
                  {
                    key: name,
                    name,
                    selected: name === options.selected,
                    disabled: options.disabled?.includes(name) ?? false,
                    onClick: () => {},
                  },
                  { default: () => h("span", { class: "icon" }) },
                ),
              ),
          },
        );
      },
    },
    { attachTo: document.body },
  );
}

function layOutInThreeColumns() {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      const controls = [...document.querySelectorAll("[data-slot-control]")];
      const index = Math.max(0, controls.indexOf(this));
      return new DOMRect((index % 3) * 80, Math.floor(index / 3) * 80, 72, 72);
    },
  );
}

describe("ItemGrid", () => {
  it("是一个有名称的分组，整个矩阵只占一个 Tab 停靠点", async () => {
    const wrapper = mountGrid();
    await nextTick();
    expect(wrapper.get('[role="group"]').attributes("aria-label")).toBe("物资");
    const buttons = wrapper.findAll("button");
    expect(buttons[0]!.attributes("tabindex")).toBe("0");
    for (const button of buttons.slice(1)) {
      expect(button.attributes("tabindex")).toBe("-1");
    }
  });

  it("有选中的格子时，停靠点是它", async () => {
    const wrapper = mountGrid(undefined, { selected: "合金锭" });
    await nextTick();
    const buttons = wrapper.findAll("button");
    expect(buttons[2]!.attributes("tabindex")).toBe("0");
    expect(buttons[0]!.attributes("tabindex")).toBe("-1");
  });

  it("方向键移动焦点；Home / End 与 Ctrl+End 也生效", async () => {
    layOutInThreeColumns();
    const wrapper = mountGrid(undefined, { selected: "碎石" });
    await nextTick();
    const grid = wrapper.get('[role="group"]');
    const buttons = wrapper.findAll("button");
    buttons[0]!.element.focus();

    await grid.trigger("keydown", { key: "ArrowRight" });
    expect(document.activeElement).toBe(buttons[1]!.element);

    await grid.trigger("keydown", { key: "ArrowDown" });
    expect(document.activeElement).toBe(buttons[4]!.element);

    await grid.trigger("keydown", { key: "Home" });
    expect(document.activeElement).toBe(buttons[3]!.element);

    await grid.trigger("keydown", { key: "End", ctrlKey: true });
    expect(document.activeElement).toBe(buttons[5]!.element);
  });

  it("禁用的格子走不到", async () => {
    layOutInThreeColumns();
    const wrapper = mountGrid(undefined, { disabled: ["滤芯"] });
    await nextTick();
    const grid = wrapper.get('[role="group"]');
    const buttons = wrapper.findAll("button");
    buttons[0]!.element.focus();

    await grid.trigger("keydown", { key: "ArrowRight" });
    expect(document.activeElement).toBe(buttons[2]!.element);
  });

  it("不放在矩阵里的静态格子不参与方向键", () => {
    const wrapper = mount(ItemGrid, {
      slots: { default: h(ItemSlot, { name: "未登记的样本" }) },
    });
    expect(wrapper.find("[data-slot-control]").exists()).toBe(false);
  });
});
