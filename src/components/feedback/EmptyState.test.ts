/*
 * EmptyState 的行为测试：标题层级、说明、行动、默认图形与描边、入场类，
 * 以及原生 light-DOM 自定义元素的槽与布尔属性语义。
 * 视觉由演示页与像素审查负责；这里锁结构、状态和源码里的可访问性约定。
 */
import { mount } from "@vue/test-utils";
import { defineCustomElement, nextTick } from "vue";
import { describe, expect, it } from "vitest";
import type { EmptyStateProps } from "../../types/props";
import EmptyState from "./EmptyState.vue";
/* css: false 时样式不进 DOM，高对比覆盖直接对 SFC 源码断言 */
import source from "./EmptyState.vue?raw";
import demoSource from "./EmptyState.demo.vue?raw";

/* 按 web.ts 的方式注册 light DOM 自定义元素，标签带后缀避免与其他测试撞名 */
const NATIVE_TAG = "ef-empty-state-r3-probe";
if (!customElements.get(NATIVE_TAG)) {
  customElements.define(
    NATIVE_TAG,
    defineCustomElement(EmptyState as never, { shadowRoot: false }),
  );
}

async function mountNative(
  html = "",
  setup?: (host: HTMLElement) => void,
): Promise<HTMLElement> {
  const host = document.createElement(NATIVE_TAG);
  host.innerHTML = html;
  setup?.(host);
  document.body.append(host);
  await nextTick();
  await nextTick();
  return host;
}

describe("EmptyState", () => {
  it("渲染标题、说明与行动", () => {
    const wrapper = mount(EmptyState, {
      props: {
        title: "暂无记录",
        description: "完成一次任务后，这里会出现记录。",
      },
      slots: {
        action: '<button type="button">新建任务</button>',
      },
    });
    expect(wrapper.find("h3").text()).toBe("暂无记录");
    expect(wrapper.text()).toContain("完成一次任务后，这里会出现记录。");
    expect(wrapper.find("button").text()).toBe("新建任务");
  });

  it("标题层级可调", async () => {
    const wrapper = mount(EmptyState, { props: { title: "暂无记录", level: 2 } });
    expect(wrapper.find("h2").exists()).toBe(true);

    await wrapper.setProps({ level: 5 });
    expect(wrapper.find("h5").exists()).toBe(true);
  });

  it("默认带一个对读屏隐藏的图形，传 null 去掉", async () => {
    const wrapper = mount(EmptyState, { props: { title: "暂无记录" } });
    const graphic = wrapper.find(".ef-empty-state__graphic");
    expect(graphic.attributes("aria-hidden")).toBe("true");
    expect(graphic.find("svg").exists()).toBe(true);

    await wrapper.setProps({ icon: null });
    expect(wrapper.find(".ef-empty-state__graphic").exists()).toBe(false);
  });

  it("没有说明和行动时不渲染空容器", () => {
    const wrapper = mount(EmptyState, { props: { title: "暂无记录" } });
    expect(wrapper.find(".ef-empty-state__description").exists()).toBe(false);
    expect(wrapper.find(".ef-empty-state__action").exists()).toBe(false);
  });

  it("bordered 关掉后没有虚线描边", async () => {
    const wrapper = mount(EmptyState, { props: { title: "暂无记录" } });
    expect(wrapper.classes()).toContain("ef-empty-state--bordered");

    await wrapper.setProps({ bordered: false });
    expect(wrapper.classes()).not.toContain("ef-empty-state--bordered");
  });

  it("入场：挂上时淡入，animate=false 关掉", async () => {
    const wrapper = mount(EmptyState, { props: { title: "暂无记录" } });
    expect(wrapper.classes()).toContain("is-animated");

    await wrapper.setProps({ animate: false });
    expect(wrapper.classes()).not.toContain("is-animated");
  });

  it("title 可以用插槽替换", () => {
    const wrapper = mount(EmptyState, {
      props: { title: "被替换掉" },
      slots: { title: "<strong>自定义标题</strong>" },
    });
    expect(wrapper.find("h3 strong").text()).toBe("自定义标题");
    expect(wrapper.text()).not.toContain("被替换掉");
  });

  it('原生属性形态 bordered="false" / animate="false" 同样关闭', () => {
    // 原生自定义元素的 HTML 属性永远是字符串；Boolean 只能表达“有/无”，
    // 所以组件额外接受 "false"，空字符串与裸属性按 HTML 语义视为开启。
    const off = mount(EmptyState, {
      props: { title: "暂无记录", bordered: "false", animate: "false" },
    });
    expect(off.classes()).not.toContain("ef-empty-state--bordered");
    expect(off.classes()).not.toContain("is-animated");

    const on = mount(EmptyState, {
      props: { title: "暂无记录", bordered: "", animate: "" },
    });
    expect(on.classes()).toContain("ef-empty-state--bordered");
    expect(on.classes()).toContain("is-animated");
  });

  it("原生 <ef-empty-state> 的布尔属性按字符串方式生效", async () => {
    const host = await mountNative("", (element) => {
      element.setAttribute("bordered", "false");
      element.setAttribute("animate", "false");
    });
    const root = host.querySelector(".ef-empty-state");
    expect(root).not.toBeNull();
    expect(root!.classList.contains("ef-empty-state--bordered")).toBe(false);
    expect(root!.classList.contains("is-animated")).toBe(false);
    host.remove();
  });

  it("原生 icon=null + #icon 槽同时使用时，自定义图形不丢", async () => {
    // 原生 light DOM 里 $slots 读不到内容，图形容器的条件必须给 CE 留出口；
    // 否则 icon=null 会连槽里的自定义图形一起关掉。
    // HTML 属性只能给字符串，icon="null" 与 JS 的 :icon="null" 同等处理。
    const host = await mountNative(
      '<span slot="icon" data-mark="custom">图形</span>',
      (element) => element.setAttribute("icon", "null"),
    );
    const graphic = host.querySelector(".ef-empty-state__graphic");
    expect(graphic).not.toBeNull();
    expect(graphic!.querySelector('[data-mark="custom"]')).not.toBeNull();
    expect(graphic!.querySelector("svg")).toBeNull();
    host.remove();
  });

  it("原生 icon=null 且没有图形内容时，图形容器收空", async () => {
    const host = await mountNative("", (element) => {
      element.setAttribute("icon", "null");
    });
    const root = host.querySelector(".ef-empty-state");
    const graphic = host.querySelector(".ef-empty-state__graphic");
    /* 容器可以为空等 :empty 收口，但不能剩下一个 56px 的空白块 */
    expect(graphic?.textContent.trim() ?? "").toBe("");
    expect(root!.querySelector("svg")).toBeNull();
    host.remove();
  });

  it("公开 Props 类型包含原生 div 属性", () => {
    // 参考的 EmptyStateProps 是 Omit<ComponentProps<"div">, "title">；
    // 类型面漏掉时，下面这几句无法通过类型检查。
    const props = {
      title: "暂无记录",
      id: "empty",
      role: "status",
      "aria-live": "polite",
      "data-testid": "empty",
    } satisfies EmptyStateProps;
    const instanceProps = {
      id: "empty",
      role: "status",
      "aria-label": "空状态",
      "data-testid": "empty",
    } satisfies InstanceType<typeof EmptyState>["$props"];
    expect(props.id).toBe(instanceProps.id);
  });

  it("原生属性落到根节点", () => {
    const wrapper = mount(EmptyState, {
      props: { title: "暂无记录" },
      attrs: { id: "empty", role: "status", "aria-live": "polite" },
    });
    expect(wrapper.attributes("id")).toBe("empty");
    expect(wrapper.attributes("role")).toBe("status");
    expect(wrapper.attributes("aria-live")).toBe("polite");
  });

  it("高对比模式不把说明压成 GrayText", () => {
    // 参考没有 forced-colors 覆盖，系统默认给正文 CanvasText；
    // GrayText 看起来像禁用文字，和参考的读法不一致。
    const style = source.slice(
      source.indexOf("@media (forced-colors: active)"),
    );
    expect(style).not.toMatch(/color:\s*GrayText/);
  });

  it("演示的 Cases 不封顶宽度，Borderless 带说明，Entrance 带解释", () => {
    expect(demoSource).not.toMatch(/\.cases\s*\{[^}]*max-width/);
    expect(demoSource).toMatch(
      /<EmptyState[\s\S]*?title="暂无记录"[\s\S]*?description="完成一次测绘后，这里会出现记录。"[\s\S]*?:bordered="false"[\s\S]*?:icon="null"/,
    );
    expect(demoSource).toContain("挂上的时候淡入一次");
  });
});
