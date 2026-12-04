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

  it("不认识的键不动", () => {
    expect(nextSlotIndex(positions, 4, "a")).toBe(4);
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

function layOutInColumns(columns = 3) {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      // 只看当前矩阵里的格子，避免前面测试留下的挂载点干扰列号
      const grid = this.closest('[role="group"]');
      const controls = grid
        ? [...grid.querySelectorAll("[data-slot-control]")]
        : [];
      const index = Math.max(0, controls.indexOf(this));
      return new DOMRect(
        (index % columns) * 80,
        Math.floor(index / columns) * 80,
        72,
        72,
      );
    },
  );
}

/* MutationObserver 的回调排在本轮微任务之后 */
const flushMutations = () => new Promise((resolve) => setTimeout(resolve, 0));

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
    layOutInColumns();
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

    // 走过去的格子成为新的停靠点，但选中状态还是原来那一格
    expect(buttons[5]!.attributes("tabindex")).toBe("0");
    expect(buttons[0]!.attributes("tabindex")).toBe("-1");
    expect(buttons[0]!.attributes("aria-pressed")).toBe("true");
    expect(buttons[5]!.attributes("aria-pressed")).toBe("false");
  });

  it("窄屏重排后，↓ 仍然落在同一列", async () => {
    layOutInColumns(2);
    const wrapper = mountGrid();
    await nextTick();
    const grid = wrapper.get('[role="group"]');
    const buttons = wrapper.findAll("button");
    buttons[0]!.element.focus();

    await grid.trigger("keydown", { key: "ArrowDown" });
    expect(document.activeElement).toBe(buttons[2]!.element);

    await grid.trigger("keydown", { key: "ArrowRight" });
    expect(document.activeElement).toBe(buttons[3]!.element);
  });

  it("停靠的那一格被移走之后，停靠点落到剩下的第一格", async () => {
    const wrapper = mountGrid();
    await nextTick();
    const buttons = wrapper.findAll("button");
    expect(buttons[0]!.attributes("tabindex")).toBe("0");

    buttons[0]!.element.remove();
    await flushMutations();

    expect(wrapper.findAll("button")[0]!.attributes("tabindex")).toBe("0");
  });

  it("格子变成禁用之后，停靠点重新落回可用格", async () => {
    const wrapper = mountGrid(undefined, { selected: "碎石" });
    await nextTick();
    const buttons = wrapper.findAll("button");
    expect(buttons[0]!.attributes("tabindex")).toBe("0");

    buttons[0]!.element.setAttribute("disabled", "");
    await flushMutations();

    expect(buttons[1]!.attributes("tabindex")).toBe("0");
    expect(buttons[0]!.attributes("tabindex")).toBe("-1");
  });

  it("带 Shift / Alt / Meta / Ctrl 的方向键不接管", () => {
    const wrapper = mountGrid();
    const grid = wrapper.get('[role="group"]');
    const buttons = wrapper.findAll("button");
    buttons[0]!.element.focus();

    for (const modifier of [
      { shiftKey: true },
      { altKey: true },
      { metaKey: true },
      { ctrlKey: true },
    ]) {
      const event = new KeyboardEvent("keydown", {
        key: "ArrowRight",
        bubbles: true,
        cancelable: true,
        ...modifier,
      });
      grid.element.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    expect(document.activeElement).toBe(buttons[0]!.element);
  });

  it("禁用的格子走不到", async () => {
    layOutInColumns();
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
