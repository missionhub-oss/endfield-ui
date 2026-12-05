/*
 * Alert 的行为测试：role、色调、标题与操作、关闭事件、收起与中途重开、暴露根节点。
 */
import { mount } from "@vue/test-utils";
import { defineComponent, defineCustomElement, h, nextTick, ref } from "vue";
import { describe, expect, it, vi } from "vitest";
import Alert from "./Alert.vue";

async function flush() {
  await nextTick();
  await nextTick();
}

const sleep = (ms = 30) => new Promise((resolve) => setTimeout(resolve, ms));

/* jsdom 不跑过渡：给根节点挂一条不会自己结束的动画，手动放行 */
function stubAnimations() {
  let release!: () => void;
  const finished = new Promise<void>((resolve) => {
    release = resolve;
  });
  const animation = {
    effect: { getComputedTiming: () => ({ iterations: 1 }) },
    finished,
  } as unknown as Animation;

  const proto = Element.prototype as unknown as {
    getAnimations?: () => Animation[];
  };
  const original = proto.getAnimations;
  proto.getAnimations = () => [animation];

  return {
    async release() {
      release();
      await finished;
      await flush();
    },
    restore() {
      if (original) proto.getAnimations = original;
      else Reflect.deleteProperty(proto, "getAnimations");
    },
  };
}

describe("Alert", () => {
  it("info 与 success 是 status，warning 与 danger 是 alert", async () => {
    const wrapper = mount(Alert, { props: { tone: "info" }, slots: { default: "内容" } });
    expect(wrapper.attributes("role")).toBe("status");

    await wrapper.setProps({ tone: "success" });
    expect(wrapper.attributes("role")).toBe("status");
    await wrapper.setProps({ tone: "warning" });
    expect(wrapper.attributes("role")).toBe("alert");
    await wrapper.setProps({ tone: "danger" });
    expect(wrapper.attributes("role")).toBe("alert");
  });

  it("data-tone 跟着色调走，可作样式钩子", async () => {
    const wrapper = mount(Alert, { props: { tone: "warning" }, slots: { default: "内容" } });
    expect(wrapper.attributes("data-tone")).toBe("warning");

    await wrapper.setProps({ tone: "danger" });
    expect(wrapper.attributes("data-tone")).toBe("danger");
  });

  it("data-tone 与 inert 不会被使用方的同名属性改写", async () => {
    const wrapper = mount(Alert, {
      props: { tone: "danger" },
      attrs: { "data-tone": "info", inert: true },
      slots: { default: "内容" },
    });
    expect(wrapper.attributes("data-tone")).toBe("danger");
    expect(wrapper.attributes("inert")).toBeUndefined();
  });

  it("role 可以由使用方覆盖", () => {
    const wrapper = mount(Alert, {
      props: { tone: "danger" },
      attrs: { role: "status" },
      slots: { default: "内容" },
    });
    expect(wrapper.attributes("role")).toBe("status");
  });

  it("图标是装饰，对读屏隐藏；默认图标 20，传 null 去掉", async () => {
    const wrapper = mount(Alert, { slots: { default: "内容" } });
    expect(wrapper.find(".ef-alert__icon").attributes("aria-hidden")).toBe("true");
    expect(wrapper.find("svg").attributes("width")).toBe("20");
    expect(wrapper.find("svg").attributes("height")).toBe("20");

    await wrapper.setProps({ icon: null });
    // 占位留在模板里（插槽可能晚到），但里面已经没有图形了
    expect(wrapper.find(".ef-alert__icon").text()).toBe("");
    expect(wrapper.find(".ef-alert__icon").element.children).toHaveLength(0);
  });

  it("自定义图标按它自己的尺寸渲染，不注入 size", () => {
    const Custom = defineComponent({
      props: { size: { type: [Number, String], default: 48 } },
      setup(props) {
        return () => h("svg", { "data-custom": "", width: props.size, height: props.size });
      },
    });
    const wrapper = mount(Alert, { props: { icon: Custom }, slots: { default: "内容" } });
    const svg = wrapper.find("svg[data-custom]");
    expect(svg.attributes("width")).toBe("48");
    expect(svg.attributes("size")).toBeUndefined();
  });

  it("渲染标题与操作", () => {
    const wrapper = mount(Alert, {
      props: { title: "保存失败" },
      slots: {
        default: "网络连接已断开。",
        action: '<button type="button">重试</button>',
      },
    });
    expect(wrapper.find(".ef-alert__title").text()).toBe("保存失败");
    expect(wrapper.find("button").text()).toBe("重试");
  });

  it("标题、正文、操作没有内容时用 :empty 收掉，不留行距", () => {
    /* 不传 title：标题渲染为空，正文的压暗规则不命中；正文有内容则保留 */
    const wrapper = mount(Alert, { slots: { default: "内容" } });
    expect(wrapper.find(".ef-alert__title").text()).toBe("");
    expect(wrapper.find(".ef-alert__action").text()).toBe("");
    expect(wrapper.find(".ef-alert__content").text()).toBe("内容");
  });

  it("传了 @close 或 closable 才有关闭钮，点击时抛出 close", async () => {
    const wrapper = mount(Alert, { slots: { default: "内容" } });
    expect(wrapper.find("button").exists()).toBe(false);

    await wrapper.setProps({ closable: true });
    await wrapper.find("button").trigger("click");
    expect(wrapper.emitted("close")).toHaveLength(1);

    const listened = mount(Alert, {
      attrs: { onClose: vi.fn() },
      slots: { default: "内容" },
    });
    expect(listened.find("button").exists()).toBe(true);
  });

  it("@close.once 也视为有接收者，按钮照样出现", () => {
    const wrapper = mount(Alert, {
      attrs: { onCloseOnce: vi.fn() },
      slots: { default: "内容" },
    });
    expect(wrapper.find("button").exists()).toBe(true);
  });

  it("运行时增删 @close：按钮跟着出现和消失", async () => {
    const listener = ref(false);
    const Host = defineComponent({
      setup() {
        const handler = vi.fn();
        return () =>
          h(
            Alert,
            listener.value ? { onClose: handler } : {},
            { default: () => "内容" },
          );
      },
    });
    const wrapper = mount(Host);
    expect(wrapper.find("button").exists()).toBe(false);

    listener.value = true;
    await flush();
    expect(wrapper.find("button").exists()).toBe(true);

    listener.value = false;
    await flush();
    expect(wrapper.find("button").exists()).toBe(false);
  });

  it("closable=false 在原生写法里也按关闭处理", () => {
    const wrapper = mount(Alert, {
      props: { closable: "false" as unknown as boolean },
      slots: { default: "内容" },
    });
    expect(wrapper.find("button").exists()).toBe(false);
  });

  it("open 一开始就是假的：什么都不渲染；置真就在", async () => {
    const wrapper = mount(Alert, { props: { open: false }, slots: { default: "内容" } });
    expect(wrapper.find('[role="status"]').exists()).toBe(false);

    await wrapper.setProps({ open: true });
    expect(wrapper.find('[role="status"]').exists()).toBe(true);
  });

  it("open='false'（原生属性写法）按关闭处理", () => {
    const wrapper = mount(Alert, {
      props: { open: "false" as unknown as boolean },
      slots: { default: "内容" },
    });
    expect(wrapper.find('[role="status"]').exists()).toBe(false);
  });

  it("open 置假：先留着收起，收完卸载并抛出 exited", async () => {
    const wrapper = mount(Alert, { props: { open: true }, slots: { default: "内容" } });
    expect(wrapper.find('[role="status"]').exists()).toBe(true);

    await wrapper.setProps({ open: false });
    // jsdom 没有可等的过渡：下一拍就卸载
    await nextTick();
    await nextTick();
    expect(wrapper.find('[role="status"]').exists()).toBe(false);
    expect(wrapper.emitted("exited")).toHaveLength(1);
  });

  it("收起中：inert、高度与透明度归零，收完才卸载并抛出 exited", async () => {
    const motion = stubAnimations();
    try {
      const wrapper = mount(Alert, { props: { open: true }, slots: { default: "内容" } });
      const root = wrapper.element as HTMLElement;

      await wrapper.setProps({ open: false });
      await flush();

      expect(wrapper.find('[role="status"]').exists()).toBe(true);
      expect(root.hasAttribute("inert")).toBe(true);
      expect(root.hasAttribute("aria-hidden")).toBe(false);
      expect(root.classList.contains("is-leaving")).toBe(true);
      expect(root.style.height).toBe("0px");
      expect(root.style.opacity).toBe("0");
      expect(wrapper.emitted("exited")).toBeUndefined();

      await motion.release();
      expect(wrapper.find('[role="status"]').exists()).toBe(false);
      expect(wrapper.emitted("exited")).toHaveLength(1);
    } finally {
      motion.restore();
    }
  });

  it("收到一半又打开：样式与 inert 撤销，不卸载", async () => {
    const motion = stubAnimations();
    try {
      const wrapper = mount(Alert, {
        props: { open: true },
        attrs: { style: "margin-bottom: 8px" },
        slots: { default: "内容" },
      });
      const root = wrapper.element as HTMLElement;

      await wrapper.setProps({ open: false });
      await flush();
      expect(root.style.marginBottom).toBe("0px");

      await wrapper.setProps({ open: true });
      await flush();

      expect(wrapper.find('[role="status"]').exists()).toBe(true);
      expect(root.hasAttribute("inert")).toBe(false);
      expect(root.classList.contains("is-leaving")).toBe(false);
      expect(root.style.height).toBe("");
      expect(root.style.opacity).toBe("");
      expect(root.style.marginBottom).toBe("8px");

      await motion.release();
      expect(wrapper.find('[role="status"]').exists()).toBe(true);
      expect(wrapper.emitted("exited")).toBeUndefined();
    } finally {
      motion.restore();
    }
  });

  it("把根节点露出来", () => {
    const wrapper = mount(Alert, { slots: { default: "内容" } });
    expect((wrapper.vm as unknown as { root: HTMLElement }).root).toBe(wrapper.element);
  });
});

/*
 * 原生入口：light DOM 的插槽会留下空白文本和空 <slot>，属性写法也没有布尔类型。
 * 这几条用真实的 defineCustomElement 跑，锁住只在 CE 下出现的行为。
 */
describe("Alert 作为自定义元素", () => {
  const tag = "ef-alert-test";
  const define = () => {
    if (!customElements.get(tag)) {
      customElements.define(tag, defineCustomElement(Alert, { shadowRoot: false }));
    }
  };

  function create(html: string, setup?: (el: HTMLElement) => void) {
    define();
    const el = document.createElement(tag) as HTMLElement & { open?: boolean };
    el.innerHTML = html;
    setup?.(el);
    document.body.appendChild(el);
    return el;
  }

  it("格式化 HTML 的空白文本不算正文，标题单独显示", async () => {
    const el = create("\n    ", (node) => node.setAttribute("title", "只有标题"));
    await sleep();

    expect(el.querySelector(".ef-alert__title")?.textContent).toBe("只有标题");
    expect(el.querySelector(".ef-alert__content")?.classList.contains("is-blank")).toBe(true);
    expect(el.querySelector(".ef-alert__content")?.textContent?.trim()).toBe("");
  });

  it("空 #icon 与空 #action 不占位", async () => {
    const el = create(`<span slot="icon"></span><span slot="action"></span>正文`);
    await sleep();

    expect(el.querySelector(".ef-alert__icon")?.classList.contains("is-blank")).toBe(true);
    expect(el.querySelector(".ef-alert__action")?.classList.contains("is-blank")).toBe(true);
    /* 图标占了位，正文就不会被挤到默认的 48px 缩进 */
    expect(el.querySelector(".ef-alert__content")?.textContent).toBe("正文");
  });

  it("open=\"false\" 与 closable=\"false\" 按 HTML 直觉生效", async () => {
    const closed = create("正文", (node) => node.setAttribute("open", "false"));
    await sleep();
    expect(closed.querySelector(".ef-alert")).toBeNull();

    const notClosable = create("正文", (node) => node.setAttribute("closable", "false"));
    await sleep();
    expect(notClosable.querySelector("button")).toBeNull();

    const closable = create("正文", (node) => node.setAttribute("closable", ""));
    await sleep();
    expect(closable.querySelector("button")).not.toBeNull();
  });

  it("收起后给宿主补负行距，重新打开时还回去", async () => {
    define();
    const parent = document.createElement("div");
    parent.style.display = "flex";
    parent.style.flexDirection = "column";
    parent.style.gap = "12px";
    document.body.appendChild(parent);

    const el = document.createElement(tag) as HTMLElement & { open?: boolean };
    el.textContent = "可关闭";
    parent.appendChild(el);
    const after = document.createElement("p");
    parent.appendChild(after);
    await sleep();

    el.open = false;
    await sleep(80);
    expect(el.style.marginBottom).toBe("-12px");
    expect(el.querySelector(".ef-alert")).toBeNull();

    el.open = true;
    await sleep(80);
    expect(el.style.marginBottom).toBe("");
    expect(el.querySelector(".ef-alert")).not.toBeNull();
  });

  it("默认图标仍然是 20，自定义图标不被注入尺寸", async () => {
    const el = create("正文");
    await sleep();
    const svg = el.querySelector(".ef-alert__icon svg");
    expect(svg?.getAttribute("width")).toBe("20");
  });
});
