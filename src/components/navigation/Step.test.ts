/*
 * Step 行为测试：序号、状态、插槽文案、链接与按钮、as 属性落点、动态顺序。
 * 完整步骤条的状态计算在 Steps.test.ts 里覆盖。
 */
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, defineCustomElement, h, nextTick, ref } from "vue";
import Step from "./Step.vue";
import Steps from "./Steps.vue";
import stepSource from "./Step.vue?raw";
import type { StepProps } from "./Step.vue";
import { registrationOrder, installHostStyles, withHostBridge } from "../../web-host";

function mountSingle(current: number, step: Record<string, unknown> = {}) {
  return mount(Steps, {
    props: { ariaLabel: "流程", current },
    slots: {
      default: () => [h(Step, { title: "建站", ...step })],
    },
  });
}

/* MutationObserver 的回调排在当前微任务之后 */
const flushMutations = () => new Promise((resolve) => setTimeout(resolve, 0));

const RouterLink = defineComponent({
  props: { to: { type: String, required: true } },
  setup(props, { slots }) {
    return () => h("a", { href: props.to }, slots.default?.());
  },
});

describe("Step", () => {
  /* 首个步骤的 onMounted 早于后面的兄弟，列表要等本轮渲染收尾才数得全 */
  const settle = async () => {
    await nextTick();
    await flushMutations();
    await nextTick();
  };

  it("序号按位置补零；当前步带 aria-current", () => {
    const wrapper = mountSingle(0);
    const item = wrapper.get(".ef-step");
    expect(item.attributes("data-status")).toBe("current");
    expect(item.attributes("aria-current")).toBe("step");
    expect(item.get(".ef-step__node").text()).toBe("01");
    expect(item.text()).toContain("当前步骤：建站");
  });

  it("title / description 插槽优先于属性", () => {
    const wrapper = mountSingle(1, {
      description: "属性说明",
    });
    // 用新的挂载补插槽，避免影响上一个用例
    const withSlots = mount(Steps, {
      props: { ariaLabel: "流程", current: 0 },
      slots: {
        default: () => [
          h(Step, { title: "属性标题", description: "属性说明" }, {
            title: () => "插槽标题",
            description: () => "插槽说明",
          }),
        ],
      },
    });
    expect(wrapper.text()).toContain("属性说明");
    expect(withSlots.get(".ef-step__title").text()).toContain("插槽标题");
    expect(withSlots.get(".ef-step__description").text()).toContain("插槽说明");
  });

  it("title / description 也能直接放节点", () => {
    const wrapper = mountSingle(0, {
      title: h("strong", { class: "heavy" }, "重要一步"),
      description: h("em", null, "带强调的说明"),
    });
    expect(wrapper.get(".ef-step__title strong.heavy").text()).toBe("重要一步");
    expect(wrapper.get(".ef-step__description em").text()).toBe("带强调的说明");
  });

  it("href 渲染链接，onClick 渲染按钮", async () => {
    const onClick = vi.fn();
    const link = mountSingle(1, { href: "#site" });
    expect(link.get("a").attributes("href")).toBe("#site");

    const button = mountSingle(1, { onClick });
    await button.get("button").trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("as 组件：路由参数只落链接，不重复写到 li", () => {
    const wrapper = mountSingle(1, {
      as: RouterLink,
      to: "/setup/site",
      id: "step-1",
      "data-testid": "probe",
      "aria-label": "回到测绘",
    });
    const link = wrapper.get("a");
    const item = wrapper.get(".ef-step");

    expect(link.attributes("href")).toBe("/setup/site");
    expect(item.attributes("to")).toBeUndefined();
    /* 元素身份与无障碍钩子留在 li，和参考把其余 props 展开到 li 上一致 */
    expect(item.attributes("id")).toBe("step-1");
    expect(item.attributes("data-testid")).toBe("probe");
    expect(item.attributes("aria-label")).toBe("回到测绘");
    expect(link.attributes("aria-label")).toBeUndefined();
  });

  it("as 是字符串自定义元素时也收到路由参数", () => {
    const wrapper = mountSingle(1, { as: "my-link", to: "/setup/site" });
    const link = wrapper.get("my-link");
    expect(link.attributes("to")).toBe("/setup/site");
    expect(wrapper.get(".ef-step").attributes("to")).toBeUndefined();
  });

  it("顺序变化后序号、状态、最后一项标记都跟着 DOM 走", async () => {
    const items = ref([
      { key: "a", title: "甲" },
      { key: "b", title: "乙" },
      { key: "c", title: "丙" },
    ]);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              Steps,
              { ariaLabel: "动态流程", current: 1 },
              {
                default: () =>
                  items.value.map((item) =>
                    h(Step, { key: item.key, title: item.title }),
                  ),
              },
            );
        },
      }),
    );

    const read = () =>
      wrapper.findAll(".ef-step").map((item) => ({
        title: item.get(".ef-step__title").text().replace(/^.*：/, ""),
        status: item.attributes("data-status"),
        node: item.get(".ef-step__node").text(),
        last: item.classes().includes("is-last"),
      }));

    await settle();

    expect(read()).toEqual([
      { title: "甲", status: "done", node: "", last: false },
      { title: "乙", status: "current", node: "02", last: false },
      { title: "丙", status: "upcoming", node: "03", last: true },
    ]);

    /* 前面插一项：原来三步各自往后挪一格 */
    items.value = [{ key: "x", title: "序" }, ...items.value];
    await nextTick();
    await flushMutations();
    expect(read()).toEqual([
      { title: "序", status: "done", node: "", last: false },
      { title: "甲", status: "current", node: "02", last: false },
      { title: "乙", status: "upcoming", node: "03", last: false },
      { title: "丙", status: "upcoming", node: "04", last: true },
    ]);

    /* 前两项换位：序号按新位置重算，当前步仍是第二项 */
    const [first, second, ...rest] = items.value;
    items.value = [second!, first!, ...rest];
    await nextTick();
    await flushMutations();
    expect(read()).toEqual([
      { title: "甲", status: "done", node: "", last: false },
      { title: "序", status: "current", node: "02", last: false },
      { title: "乙", status: "upcoming", node: "03", last: false },
      { title: "丙", status: "upcoming", node: "04", last: true },
    ]);

    /* 删到只剩一项：位置对了，但它已经排在 current 之后 */
    items.value = [{ key: "b", title: "乙" }];
    await nextTick();
    await flushMutations();
    expect(read()).toEqual([
      { title: "乙", status: "done", node: "", last: true },
    ]);
  });

  it("焦点环跟着任一后代 focus-visible 亮，能覆盖 as 组件内部的链接", () => {
    /* 样式由演示页和浏览器检查负责，这里锁住选择器契约 */
    expect(stepSource).toContain(".ef-step.is-interactive:has(:focus-visible)");
    expect(stepSource).not.toContain(
      ".ef-step:has(.ef-step__hit--interactive:focus-visible)",
    );
  });

  it("手型光标只给链接，按钮保持默认箭头", () => {
    expect(stepSource).toMatch(
      /a\.ef-step__hit--interactive\s*\{\s*cursor:\s*pointer;/,
    );
    /* 无标签前缀的通用规则不该再写 cursor */
    expect(stepSource).not.toMatch(
      /^\.ef-step__hit--interactive\s*\{\s*cursor:\s*pointer;/m,
    );
  });

  it("公开类型带上 li 原生属性：id、data-*、aria-* 都有补全", () => {
    /* 类型面只在编译期生效，这里用一个真实赋值让 vue-tsc 兜住退化 */
    const props: StepProps = {
      title: h("strong", null, "建站"),
      id: "step-1",
      "data-testid": "probe",
      "aria-label": "第一步",
      onClick: () => {},
    };
    expect(props.id).toBe("step-1");
    expect(props["data-testid"]).toBe("probe");
  });
});

describe("Step · 原生 ef-steps / ef-step", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  /* 自定义元素每个是独立 app；按 web.ts 的父先子后顺序注册 */
  function defineNative(tagPrefix: string) {
    installHostStyles(tagPrefix);
    let instance = 0;
    for (const { name, component } of registrationOrder([
      { name: "Step", component: Step },
      { name: "Steps", component: Steps },
    ])) {
      const tag = `${tagPrefix}-${name.toLowerCase()}`;
      if (customElements.get(tag)) continue;
      customElements.define(
        tag,
        withHostBridge(
          defineCustomElement(component as never, {
            shadowRoot: false,
            configureApp(app) {
              app.config.idPrefix = `${tagPrefix}${++instance}`;
            },
          }),
        ),
      );
    }
  }

  it("父先子后注册 + 整树 provides，组合不再抛错，序号按列表顺序算", async () => {
    const prefix = "tstep";
    defineNative(prefix);
    document.body.innerHTML = `
      <${prefix}-steps aria-label="建站流程" current="1">
        <${prefix}-step title="建站"></${prefix}-step>
        <${prefix}-step title="测绘"></${prefix}-step>
        <${prefix}-step title="复核"></${prefix}-step>
      </${prefix}-steps>`;
    for (let i = 0; i < 6; i++) {
      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 0));
    }

    const items = Array.from(document.querySelectorAll<HTMLElement>("li.ef-step"));
    expect(items).toHaveLength(3);
    expect(items.map((item) => item.getAttribute("data-status"))).toEqual([
      "done",
      "current",
      "upcoming",
    ]);
    /* li 被宿主包着；序号仍按 <ol> 里的顺序算 */
    expect(items.map((item) => item.querySelector(".ef-step__node")?.textContent)).toEqual([
      "",
      "02",
      "03",
    ]);
    expect(items[1]!.getAttribute("aria-current")).toBe("step");
    /* 最后一步的 is-last 钩子：宿主让 :last-child 对每一根都成立 */
    expect(items.map((item) => item.classList.contains("is-last"))).toEqual([
      false,
      false,
      true,
    ]);
    expect(getComputedStyle(document.querySelector(`${prefix}-step`)!).display).toBe(
      "contents",
    );
  });
});
