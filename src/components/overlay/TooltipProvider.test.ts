/*
 * TooltipProvider 的组状态测试：初始打开入组、打开中卸载、相邻交接（含即时标记）、超时重置。
 * 浮层挂在 body 下，测试用 attachTo 让 Teleport 有落脚点。
 */
import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";
import Tooltip from "./Tooltip.vue";
import TooltipProvider from "./TooltipProvider.vue";

const mounted: ReturnType<typeof mount>[] = [];

function mountAttached(
  component: Parameters<typeof mount>[0],
  options: Parameters<typeof mount>[1] = {},
) {
  const wrapper = mount(component, { attachTo: document.body, ...options });
  mounted.push(wrapper);
  return wrapper;
}

function trigger(label: string) {
  return h("button", { type: "button" }, label);
}

function openTooltips() {
  return Array.from(document.querySelectorAll<HTMLElement>(".ef-tooltip")).filter(
    (tip) => tip.getAttribute("data-state") !== "closed",
  );
}

function openTooltip(label: string) {
  return openTooltips().find((tip) => tip.textContent?.includes(label));
}

function moveTo(element: Element) {
  element.dispatchEvent(new MouseEvent("pointermove", { bubbles: true }));
}

/* MutationObserver 的回调排在本轮微任务之后，假计时器下要单独放行 */
async function settle() {
  await nextTick();
  await vi.advanceTimersByTimeAsync(0);
  await nextTick();
}

async function advance(ms: number) {
  await vi.advanceTimersByTimeAsync(ms);
  await settle();
}

function mountInitial(kind: "open" | "defaultOpen") {
  const initial = kind === "open" ? { open: true } : { defaultOpen: true };
  return mountAttached(TooltipProvider, {
    props: { delay: 300, timeout: 20 },
    slots: {
      default: () => [
        h(Tooltip, { content: "常驻", ...initial }, { default: () => trigger("常驻") }),
        h(Tooltip, { content: "相邻" }, { default: () => trigger("相邻") }),
      ],
    },
  });
}

function mountThree() {
  return mountAttached(TooltipProvider, {
    props: { delay: 30, timeout: 20 },
    slots: {
      default: () => [
        h(Tooltip, { content: "第一条" }, { default: () => trigger("第一条") }),
        h(Tooltip, { content: "第二条" }, { default: () => trigger("第二条") }),
        h(Tooltip, { content: "第三条" }, { default: () => trigger("第三条") }),
      ],
    },
  });
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  vi.clearAllTimers();
  vi.useRealTimers();
});

describe("TooltipProvider", () => {
  it.each(["open", "defaultOpen"] as const)(
    "初始 %s 的提示立即入组，相邻提示不再等延迟",
    async (kind) => {
      const wrapper = mountInitial(kind);
      await settle();
      expect(openTooltip("常驻")).toBeTruthy();
      /* 参考的首条普通打开不带 data-instant；只有交接时让位的旧条才带 */
      expect(openTooltip("常驻")?.hasAttribute("data-instant")).toBe(false);

      moveTo(wrapper.findAll("button")[1]!.element);
      await settle();

      expect(openTooltip("相邻")).toBeTruthy();
    },
  );

  it("打开中的提示被卸载后，组恢复初始延迟", async () => {
    const showFirst = ref(true);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            TooltipProvider,
            { delay: 30, timeout: 20 },
            {
              default: () => [
                showFirst.value
                  ? h(
                      Tooltip,
                      { content: "临时" },
                      { default: () => trigger("临时") },
                    )
                  : null,
                h(Tooltip, { content: "后续" }, { default: () => trigger("后续") }),
              ],
            },
          );
      },
    });
    const wrapper = mountAttached(Host);
    await settle();

    moveTo(wrapper.findAll("button")[0]!.element);
    await advance(31);
    expect(openTooltip("临时")).toBeTruthy();

    showFirst.value = false;
    await settle();
    expect(openTooltips()).toHaveLength(0);

    moveTo(wrapper.findAll("button")[0]!.element);
    await settle();
    expect(openTooltip("后续")).toBeUndefined();

    await advance(31);
    expect(openTooltip("后续")).toBeTruthy();
  });

  it("相邻交接不重启退场计时，停留超过 timeout 仍是即时", async () => {
    const wrapper = mountThree();
    await settle();
    const [first, second, third] = wrapper.findAll("button");

    moveTo(first!.element);
    await advance(31);
    expect(openTooltip("第一条")).toBeTruthy();

    moveTo(second!.element);
    await settle();
    expect(openTooltip("第一条")).toBeUndefined();
    expect(openTooltip("第二条")?.getAttribute("data-state")).toBe("instant-open");

    await advance(30); // 比 timeout 长，第二条一直开着
    moveTo(third!.element);
    await settle();

    expect(openTooltip("第三条")?.getAttribute("data-state")).toBe("instant-open");
  });

  it("相邻交接时旧提示带即时标记，最后关闭时移除", async () => {
    const wrapper = mountThree();
    await settle();
    const [first, second] = wrapper.findAll("button");

    const closedStates: Array<{ label: string; instant: boolean }> = [];
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type !== "attributes") continue;
        const panel = record.target as HTMLElement;
        if (!panel.classList.contains("ef-tooltip")) continue;
        if (panel.getAttribute("data-state") !== "closed") continue;
        closedStates.push({
          label: panel.textContent?.trim() ?? "",
          instant: panel.hasAttribute("data-instant"),
        });
      }
    });
    observer.observe(document.body, {
      attributes: true,
      subtree: true,
      attributeFilter: ["data-state"],
    });

    try {
      moveTo(first!.element);
      await advance(31);
      expect(openTooltip("第一条")?.hasAttribute("data-instant")).toBe(false);

      moveTo(second!.element);
      await settle();
      expect(
        closedStates.find((entry) => entry.label.includes("第一条"))?.instant,
      ).toBe(true);

      closedStates.length = 0;
      second!.element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await settle();
      expect(
        closedStates.find((entry) => entry.label.includes("第二条"))?.instant,
      ).toBe(false);
    } finally {
      observer.disconnect();
    }
  });

  it("最后一条关闭后，timeout 内仍即时，超时后重新等延迟", async () => {
    const wrapper = mountThree();
    await settle();
    const [first, second, third] = wrapper.findAll("button");

    moveTo(first!.element);
    await advance(31);

    first!.element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle();
    expect(openTooltip("第一条")).toBeUndefined();

    moveTo(second!.element); // timeout 内进入相邻提示，仍应立即出现
    await settle();
    expect(openTooltip("第二条")).toBeTruthy();

    second!.element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle();
    await advance(21); // 超过 timeout，组回到延迟

    moveTo(third!.element);
    await settle();
    expect(openTooltip("第三条")).toBeUndefined();

    await advance(31);
    expect(openTooltip("第三条")).toBeTruthy();
  });

  it("两个独立 Vue app 的 Provider 组 ID 不冲突", async () => {
    const A = defineComponent({
      setup() {
        return () =>
          h(
            TooltipProvider,
            { delay: 200, timeout: 400 },
            {
              default: () =>
                h(
                  Tooltip,
                  { content: "A 组", open: true },
                  { default: () => trigger("A") },
                ),
            },
          );
      },
    });
    const B = defineComponent({
      setup() {
        return () =>
          h(
            TooltipProvider,
            { delay: 200, timeout: 400 },
            {
              default: () => [
                h(Tooltip, { content: "B 组普通" }, { default: () => trigger("B1") }),
                h(Tooltip, { content: "B 组邻居" }, { default: () => trigger("B2") }),
              ],
            },
          );
      },
    });

    /* 两个独立 createApp，各挂一个 Provider；useId 都会从 v-0 开始 */
    const a = mountAttached(A);
    const b = mountAttached(B);
    await settle();

    /* A 组常驻打开不应让 B 组进入即时：B 第一条仍需等 delay */
    const bButtons = b.findAll("button");
    moveTo(bButtons[0]!.element);
    await settle();
    expect(openTooltip("B 组普通")).toBeUndefined();

    await advance(201);
    expect(openTooltip("B 组普通")).toBeTruthy();

    /* 两组面板都在 DOM 里，组属性必须不同；useId 会让它们都是 v-0 */
    const groups = new Set(
      Array.from(
        document.querySelectorAll<HTMLElement>("[data-ef-tooltip-group]"),
      ).map((panel) => panel.getAttribute("data-ef-tooltip-group")),
    );
    expect(groups.size).toBe(2);

    /* 同一段计时里再进 B 的邻居：组内相邻即时 */
    moveTo(bButtons[1]!.element);
    await settle();
    expect(openTooltip("B 组邻居")).toBeTruthy();

    a.unmount();
  });

  it("常驻受控提示还开着时，普通提示关闭后 timeout 仍会重置", async () => {
    const wrapper = mountAttached(TooltipProvider, {
      props: { delay: 30, timeout: 20 },
      slots: {
        default: () => [
          /* 受控常驻：父级不响应 update:open，所以不会自己关 */
          h(
            Tooltip,
            { content: "常驻", open: true },
            { default: () => trigger("常驻") },
          ),
          h(Tooltip, { content: "普通" }, { default: () => trigger("普通") }),
          h(Tooltip, { content: "邻居" }, { default: () => trigger("邻居") }),
        ],
      },
    });
    await settle();
    expect(openTooltip("常驻")).toBeTruthy();

    const buttons = wrapper.findAll("button");
    moveTo(buttons[1]!.element);
    await settle();
    /* 组内已有提示开着：普通条即时出现 */
    expect(openTooltip("普通")).toBeTruthy();

    buttons[1]!.element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle();
    expect(openTooltip("普通")).toBeUndefined();
    /* 常驻提示不属于当前条，不该被交接标记成即时 */
    expect(openTooltip("常驻")?.hasAttribute("data-instant")).toBe(false);

    await advance(21); // 超过 timeout：即使常驻还开着也要恢复初始延迟

    moveTo(buttons[2]!.element);
    await settle();
    expect(openTooltip("邻居")).toBeUndefined();

    await advance(31);
    expect(openTooltip("邻居")).toBeTruthy();
  });
});
