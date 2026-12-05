/*
 * ItemGrid 的行为测试：方向键落点的纯函数、漫游 tabindex、键盘移动、
 * 真实 Tab 序列、Enter 选中、原生属性透传、原生自定义元素入口与样式契约。
 */
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, defineCustomElement, h, nextTick, ref } from "vue";
import type { ItemGridProps } from "../../types/props";
import ItemGrid, { nextSlotIndex } from "./ItemGrid.vue";
import ItemSlot from "./ItemSlot.vue";
import { withHostBridge } from "../../web-host";
/* css: false 时样式不进 jsdom，网格默认值与宿主块级规则直接锁在 SFC 上 */
import source from "./ItemGrid.vue?raw";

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

const mounted: ReturnType<typeof mount>[] = [];

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

/** 所有挂载都记下来，测试之间不留下游离的矩阵和 MutationObserver。 */
function mountAttached(
  component: Parameters<typeof mount>[0],
  options: Parameters<typeof mount>[1] = {},
) {
  const wrapper = mount(component, { attachTo: document.body, ...options });
  mounted.push(wrapper);
  return wrapper;
}

function mountGrid(
  names = ["碎石", "滤芯", "合金锭", "备用电池", "冷却液", "高能燃料"],
  options: {
    selected?: string;
    disabled?: string[];
    onKeydown?: (event: KeyboardEvent) => void;
    onKeyDown?: (event: KeyboardEvent) => void;
  } = {},
) {
  return mountAttached({
    render() {
      return h(
        ItemGrid,
        {
          "aria-label": "物资",
          onKeydown: options.onKeydown,
          onKeyDown: options.onKeyDown,
        },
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
  });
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
    const wrapper = mountAttached(ItemGrid, {
      slots: { default: h(ItemSlot, { name: "未登记的样本" }) },
    });
    expect(wrapper.find("[data-slot-control]").exists()).toBe(false);
  });

  it("外部 onKeydown 先执行，且能用 preventDefault 取消网格移动", async () => {
    layOutInColumns();
    const seen: string[] = [];
    const wrapper = mountGrid(undefined, {
      onKeydown: (event) => {
        seen.push(event.key);
        // 空格键不是网格键，方向键才拦；这里验证“外部先跑、能阻断”
        if (event.key === "ArrowRight") event.preventDefault();
      },
    });
    await nextTick();
    const grid = wrapper.get('[role="group"]');
    const buttons = wrapper.findAll("button");
    buttons[0]!.element.focus();

    await grid.trigger("keydown", { key: "ArrowRight" });
    expect(seen).toEqual(["ArrowRight"]);
    // 被外部取消：焦点不动，但网格也不再 preventDefault 之外的任何事
    expect(document.activeElement).toBe(buttons[0]!.element);
  });

  it("参考拼写 onKeyDown 也能收到键盘事件", async () => {
    layOutInColumns();
    const seen: string[] = [];
    const wrapper = mountGrid(undefined, {
      onKeyDown: (event) => seen.push(event.key),
    });
    await nextTick();
    const grid = wrapper.get('[role="group"]');
    const buttons = wrapper.findAll("button");
    buttons[0]!.element.focus();

    await grid.trigger("keydown", { key: "ArrowRight" });
    expect(seen).toEqual(["ArrowRight"]);
    // 别名只旁听，不阻断：网格照常移动焦点
    expect(document.activeElement).toBe(buttons[1]!.element);
  });

  it("原生属性传进来的字符串处理函数不调用、也不打断键盘导航", async () => {
    layOutInColumns();
    const wrapper = mountGrid();
    await nextTick();
    const grid = wrapper.get('[role="group"]');
    const buttons = wrapper.findAll("button");
    // 原生 <ef-item-grid onkeydown="..."> 到组件里就是字符串
    (grid.element as unknown as { onkeydown: unknown }).onkeydown = "alert(1)";
    buttons[0]!.element.focus();

    await grid.trigger("keydown", { key: "ArrowRight" });
    expect(document.activeElement).toBe(buttons[1]!.element);
  });

  it("点进某一格后，Tab 停靠点跟到那一格", async () => {
    const wrapper = mountGrid(undefined, { selected: "碎石" });
    await nextTick();
    const buttons = wrapper.findAll("button");
    buttons[3]!.element.focus();
    await nextTick();

    expect(buttons[3]!.attributes("tabindex")).toBe("0");
    expect(buttons[0]!.attributes("tabindex")).toBe("-1");
  });
});

/*
 * jsdom 不实现 Tab 的焦点漫游，这里按浏览器的顺序：文档序里所有 tabindex >= 0
 * 的可聚焦元素，Tab 去下一个，Shift+Tab 回上一个。用它锁住“整个矩阵一个停靠点”。
 */
const FOCUSABLE = [
  "a[href]",
  "button:not(:disabled)",
  "input:not(:disabled)",
  "select:not(:disabled)",
  "textarea:not(:disabled)",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

function tabbables() {
  return [...document.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (element) => element.tabIndex >= 0 && !element.closest("[inert]"),
  );
}

function pressTab(shift = false) {
  const list = tabbables();
  const index = list.indexOf(document.activeElement as HTMLElement);
  list[index + (shift ? -1 : 1)]?.focus();
}

describe("ItemGrid Tab 序列与选中", () => {
  it("Tab 从前面按钮进来、再出去；Shift+Tab 回到同一格", async () => {
    const selected = ref<string | null>("合金锭");
    const Host = defineComponent({
      setup() {
        return () =>
          h("div", [
            h("button", { id: "before" }, "前面的按钮"),
            h(
              ItemGrid,
              { "aria-label": "物资" },
              {
                default: () =>
                  ["碎石", "滤芯", "合金锭", "备用电池"].map((name) =>
                    h(
                      ItemSlot,
                      {
                        key: name,
                        name,
                        selected: selected.value === name,
                        onClick: () => {
                          selected.value = name;
                        },
                      },
                      { default: () => h("span", { class: "icon" }) },
                    ),
                  ),
              },
            ),
            h("button", { id: "after" }, "后面的按钮"),
          ]);
      },
    });
    const wrapper = mountAttached(Host);
    await nextTick();
    const before = wrapper.get("#before").element as HTMLElement;
    const after = wrapper.get("#after").element as HTMLElement;
    const buttons = wrapper.findAll("button");
    const selectedCell = buttons.find(
      (button) => button.attributes("aria-pressed") === "true",
    )!;

    before.focus();
    pressTab();
    expect(document.activeElement).toBe(selectedCell.element);
    pressTab();
    expect(document.activeElement).toBe(after);

    pressTab(true);
    expect(document.activeElement).toBe(selectedCell.element);
    pressTab(true);
    expect(document.activeElement).toBe(before);
  });

  it("Enter 交给按钮本身完成点击，选中随后更新", async () => {
    const selected = ref<string | null>(null);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            ItemGrid,
            { "aria-label": "物资" },
            {
              default: () =>
                ["碎石", "滤芯", "合金锭"].map((name) =>
                  h(
                    ItemSlot,
                    {
                      key: name,
                      name,
                      selected: selected.value === name,
                      onClick: () => {
                        selected.value = name;
                      },
                    },
                    { default: () => h("span", { class: "icon" }) },
                  ),
                ),
            },
          );
      },
    });
    const wrapper = mountAttached(Host);
    await nextTick();
    const buttons = wrapper.findAll("button");
    const grid = wrapper.get('[role="group"]');
    buttons[0]!.element.focus();

    // Enter 不是网格接管的键：不拦默认行为，交给按钮合成 click
    const enter = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    grid.element.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(false);

    buttons[0]!.element.click();
    await nextTick();
    expect(buttons[0]!.attributes("aria-pressed")).toBe("true");
    expect(buttons[1]!.attributes("aria-pressed")).toBe("false");
  });
});

describe("ItemGrid 属性面", () => {
  it("公开 Props 类型包含原生 div 属性与两个键盘拼写", () => {
    // ItemGridProps 漏掉原生属性或别名时，这个对象无法通过类型检查。
    const props = {
      id: "inventory",
      role: "group",
      tabindex: -1,
      "aria-label": "物资",
      "data-testid": "grid",
      onKeydown: () => {},
      onKeyDown: () => {},
      onFocus: () => {},
    } satisfies ItemGridProps;
    expect(props["data-testid"]).toBe("grid");
  });

  it("原生属性落到根节点，class 也留在根上", () => {
    const wrapper = mountAttached(ItemGrid, {
      attrs: {
        id: "inventory",
        "aria-label": "物资",
        "data-testid": "grid",
        class: "consumer-grid",
      },
      slots: { default: () => h(ItemSlot, { name: "碎石" }) },
    });

    expect(wrapper.attributes("id")).toBe("inventory");
    expect(wrapper.attributes("role")).toBe("group");
    expect(wrapper.attributes("aria-label")).toBe("物资");
    expect(wrapper.attributes("data-testid")).toBe("grid");
    expect(wrapper.classes()).toContain("consumer-grid");
    expect(wrapper.classes()).toContain("ef-item-grid");
  });

  it("expose 的 el 就是根 div，量尺寸不用再绕 $el", async () => {
    const wrapper = mountAttached(ItemGrid, {
      slots: { default: () => h(ItemSlot, { name: "碎石" }) },
    });
    await nextTick();
    /* ref 本身是组件实例，这是 Vue 模板 ref 的固有形态；测量入口走 el */
    const exposed = wrapper.vm as unknown as { el: HTMLElement };
    expect(exposed.el).toBe(wrapper.get('[role="group"]').element);
    expect(exposed.el.tagName).toBe("DIV");
  });
});

describe("ItemGrid 样式契约", () => {
  it("默认 72px 最小列宽、8px 间距、4px 留白，且压在零特异性里", () => {
    expect(source).toMatch(
      /:where\(\.ef-item-grid\)\s*\{[^}]*grid-template-columns:\s*repeat\(auto-fill,\s*minmax\(4\.5rem,\s*1fr\)\)/,
    );
    expect(source).toMatch(/:where\(\.ef-item-grid\)[^{]*\{[^}]*gap:\s*0\.5rem/);
    expect(source).toMatch(/:where\(\.ef-item-grid\)[^{]*\{[^}]*padding:\s*0\.25rem/);
  });

  it("原生宿主 <ef-item-grid> 兜底为块级，特异性低于使用方 class", () => {
    expect(source).toMatch(
      /:global\(:where\(ef-item-grid\)\)\s*\{\s*display:\s*block;/,
    );
    expect(source).not.toContain("!important");
  });

  it("网格自己不上色也不画焦点环：颜色与焦点环都由格子负责", () => {
    const style = source.slice(source.indexOf("<style"));
    expect(style).not.toMatch(/(^|[^-])outline\s*:/);
    expect(style).not.toMatch(/(^|[^-])background\s*:/);
    expect(style).not.toMatch(/(^|[^-])border\s*:/);
  });

  it("参考 browser-check 的 .sr-only 钩子能读到每格名称", () => {
    // 参考的 itemgrid.check.ts 用 `.sr-only` 取格子名称；样式数值在全局工具类里
    const wrapper = mountAttached(ItemGrid, {
      slots: {
        default: () =>
          ["碎石", "滤芯"].map((name) =>
            h(ItemSlot, { key: name, name }, {
              default: () => h("span", { class: "icon" }),
            }),
          ),
      },
    });
    const spoken = wrapper
      .findAll(".ef-item-grid .sr-only")
      .map((node) => node.text());
    expect(spoken).toEqual(["碎石", "滤芯"]);
  });
});

/*
 * 原生入口：静态声明式的 <ef-item-slot> 在连接时投影进内部网格。
 * 连接后再追加子节点属于共享层（web.ts 的 _parseSlots 时机）限制，不在这里锁。
 */
const GRID_TAG = "ef-item-grid";
const SLOT_TAG = "ef-item-slot";

function defineNativeElements() {
  // 与 src/web.ts 一样套宿主桥：data-* 原名、id 只留宿主都靠它
  if (!customElements.get(GRID_TAG)) {
    customElements.define(
      GRID_TAG,
      withHostBridge(defineCustomElement(ItemGrid as never, { shadowRoot: false })),
    );
  }
  if (!customElements.get(SLOT_TAG)) {
    customElements.define(
      SLOT_TAG,
      withHostBridge(defineCustomElement(ItemSlot as never, { shadowRoot: false })),
    );
  }
}

/* 自定义元素挂载后插槽投递、tabindex 同步都在后续微任务里 */
async function settle() {
  for (let index = 0; index < 6; index++) {
    await nextTick();
    await Promise.resolve();
  }
}

describe("ItemGrid 原生入口", () => {
  it("声明式子节点投影进网格，整组一个 Tab 停靠点", async () => {
    defineNativeElements();
    document.body.innerHTML = `
      <ef-item-grid aria-label="物资">
        <ef-item-slot name="碎石" href="/item/ore" data-kind="ore"></ef-item-slot>
        <ef-item-slot name="滤芯" href="/item/filter" data-kind="filter"></ef-item-slot>
      </ef-item-grid>
    `;
    await settle();

    const host = document.querySelector(GRID_TAG)!;
    const grid = host.querySelector(".ef-item-grid");
    expect(grid).not.toBeNull();
    expect(grid!.getAttribute("role")).toBe("group");
    expect(grid!.getAttribute("aria-label")).toBe("物资");
    expect(grid!.children).toHaveLength(2);

    const controls = [...grid!.querySelectorAll<HTMLElement>("[data-slot-control]")];
    expect(controls).toHaveLength(2);
    expect(controls.filter((control) => control.tabIndex === 0)).toHaveLength(1);
  });

  it("data-* / aria-* 进内层时保持原属性名", async () => {
    defineNativeElements();
    document.body.innerHTML = `
      <ef-item-grid aria-label="物资" data-testid="grid" data-analytics-id="g1">
        <ef-item-slot name="碎石" href="/item/ore"></ef-item-slot>
      </ef-item-grid>
    `;
    await settle();

    const inner = document.querySelector(`${GRID_TAG} .ef-item-grid`)!;
    expect(inner.getAttribute("data-testid")).toBe("grid");
    expect(inner.getAttribute("data-analytics-id")).toBe("g1");
    expect(inner.hasAttribute("datatestid")).toBe(false);
    expect(inner.hasAttribute("dataanalyticsid")).toBe(false);
  });
});

