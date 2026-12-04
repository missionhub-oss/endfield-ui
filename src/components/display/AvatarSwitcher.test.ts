/*
 * AvatarSwitcher 的行为测试：单选组、点击选择、翻页钮、跳过禁用、loop、横排、
 * 重排、同值不通知、受控、表单、图片和滚动。
 */
import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, ref } from "vue";
import { describe, expect, it, vi } from "vitest";
import AvatarSwitcher from "./AvatarSwitcher.vue";
import AvatarSwitcherItem from "./AvatarSwitcherItem.vue";

const people = [
  { value: "chen", label: "陈知远" },
  { value: "lin", label: "林澈" },
  { value: "mira", label: "Mira Kessel" },
  { value: "odile", label: "Odile", disabled: true },
];

function mountSwitcher(
  props: Record<string, unknown> = {},
) {
  return mount(AvatarSwitcher, {
    props: { "aria-label": "值班人员", defaultValue: "lin", ...props },
    slots: {
      default: () =>
        people.map((person) =>
          h(AvatarSwitcherItem, {
            key: person.value,
            value: person.value,
            label: person.label,
            disabled: person.disabled ?? false,
          }),
        ),
    },
  });
}

describe("AvatarSwitcher", () => {
  it("是一个有名称的单选组，每个头像是一个以名字命名的单选按钮", () => {
    const wrapper = mountSwitcher();
    const group = wrapper.get('[role="radiogroup"]');
    expect(group.attributes("aria-label")).toBe("值班人员");
    expect(group.attributes("aria-orientation")).toBe("vertical");
    expect(wrapper.findAll('input[type="radio"]')).toHaveLength(4);
    const checked = wrapper.findAll('input[type="radio"]')[1]!;
    expect((checked.element as HTMLInputElement).checked).toBe(true);
    expect(checked.attributes("aria-label")).toBe("林澈");
    // 头像本身是装饰：名字已经在单选按钮上了
    expect(wrapper.findAll(".ef-avatar[role='img']")).toHaveLength(0);
  });

  it("点头像选中它，并通知 v-model", async () => {
    const wrapper = mountSwitcher();
    await wrapper.findAll('input[type="radio"]')[2]!.setValue();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["mira"]);
    expect(wrapper.emitted("change")?.at(-1)).toEqual(["mira"]);
  });

  it("翻页钮选上一个 / 下一个，不占 Tab 顺序", async () => {
    const wrapper = mountSwitcher({ defaultValue: "chen" });
    await nextTick();
    const previous = wrapper.get('button[aria-label="上一个"]');
    const next = wrapper.get('button[aria-label="下一个"]');
    expect(previous.attributes("disabled")).toBeDefined();
    expect(next.attributes("tabindex")).toBe("-1");

    await next.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["lin"]);
  });

  it("翻页钮跳过禁用的头像，到头时禁用", async () => {
    const wrapper = mountSwitcher({ defaultValue: "lin" });
    await nextTick();
    const next = wrapper.get('button[aria-label="下一个"]');
    await next.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["mira"]);
    expect(wrapper.findAll('input[type="radio"]')[3]!.attributes("disabled")).toBeDefined();
    expect(next.attributes("disabled")).toBeDefined();
  });

  it("loop：到头之后绕回另一头", async () => {
    const wrapper = mountSwitcher({ defaultValue: "mira", loop: true });
    await nextTick();
    const next = wrapper.get('button[aria-label="下一个"]');
    expect(next.attributes("disabled")).toBeUndefined();
    await next.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["chen"]);
  });

  it("横排：方向写在单选组上", () => {
    const wrapper = mountSwitcher({ orientation: "horizontal" });
    expect(wrapper.get('[role="radiogroup"]').attributes("aria-orientation")).toBe(
      "horizontal",
    );
  });

  it("带 name 时 radio 共用同一个表单字段名", () => {
    const wrapper = mountSwitcher({ name: "operator" });
    const inputs = wrapper.findAll('input[type="radio"]');
    for (const input of inputs) {
      expect(input.attributes("name")).toBe("operator");
    }
  });

  it("选中的头像带选中环，其余的退后一档", () => {
    const wrapper = mountSwitcher();
    const items = wrapper.findAll(".ef-avatar-switcher-item");
    expect(items[1]!.attributes("data-current")).toBe("");
    expect(items[0]!.attributes("data-current")).toBeUndefined();
    expect(items[1]!.find(".ef-avatar").attributes("data-selected")).toBe("");
  });

  it("透传的 role / aria-orientation 不会覆盖单选组语义", () => {
    const wrapper = mountSwitcher({
      role: "list",
      "aria-orientation": "horizontal",
    });
    const group = wrapper.get('[role="radiogroup"]');
    expect(group.attributes("role")).toBe("radiogroup");
    expect(group.attributes("aria-orientation")).toBe("vertical");
  });

  it("子项重排后，翻页顺序跟着 DOM 走", async () => {
    const order = ref(["chen", "lin", "mira"]);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            AvatarSwitcher,
            { "aria-label": "值班人员", defaultValue: "chen" },
            {
              default: () =>
                order.value.map((value) =>
                  h(AvatarSwitcherItem, {
                    key: value,
                    value,
                    label: value,
                  }),
                ),
            },
          );
      },
    });
    const wrapper = mount(Host);
    await nextTick();
    const previous = wrapper.get('button[aria-label="上一个"]');
    expect(previous.attributes("disabled")).toBeDefined();

    // chen 从第一个挪到中间：上一个不再到头
    order.value = ["mira", "chen", "lin"];
    await nextTick();
    await nextTick();
    await nextTick();
    expect(previous.attributes("disabled")).toBeUndefined();

    await previous.trigger("click");
    await nextTick();
    const checked = wrapper
      .findAll('input[type="radio"]')
      .find((input) => (input.element as HTMLInputElement).checked);
    expect((checked?.element as HTMLInputElement).value).toBe("mira");
  });

  it("值没变时点翻页钮不重复触发 change", async () => {
    const wrapper = mount(AvatarSwitcher, {
      props: {
        "aria-label": "值班人员",
        defaultValue: "only",
        loop: true,
      },
      slots: {
        default: () =>
          h(AvatarSwitcherItem, { value: "only", label: "唯一" }),
      },
    });
    await nextTick();
    await wrapper.get('button[aria-label="下一个"]').trigger("click");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    expect(wrapper.emitted("change")).toBeUndefined();
  });

  it("受控：勾选跟着 modelValue，重复点当前项不发事件", async () => {
    const wrapper = mountSwitcher({ modelValue: "lin" });
    const inputs = wrapper.findAll('input[type="radio"]');
    expect((inputs[1]!.element as HTMLInputElement).checked).toBe(true);

    await inputs[2]!.setValue();
    expect(wrapper.emitted("update:modelValue")).toHaveLength(1);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["mira"]);

    await inputs[1]!.setValue();
    expect(wrapper.emitted("update:modelValue")).toHaveLength(1);

    await wrapper.setProps({ modelValue: "mira" });
    await nextTick();
    expect((inputs[2]!.element as HTMLInputElement).checked).toBe(true);
  });

  it("name 让选中的 radio 进入表单提交", async () => {
    const form = document.createElement("form");
    document.body.appendChild(form);
    const wrapper = mount(AvatarSwitcher, {
      attachTo: form,
      props: {
        "aria-label": "值班人员",
        defaultValue: "lin",
        name: "operator",
      },
      slots: {
        default: () =>
          people.map((person) =>
            h(AvatarSwitcherItem, {
              key: person.value,
              value: person.value,
              label: person.label,
              disabled: person.disabled ?? false,
            }),
          ),
      },
    });
    await nextTick();
    expect(new FormData(form).get("operator")).toBe("lin");
    wrapper.unmount();
    form.remove();
  });

  it("图片加载成功后改用 img 显示头像", async () => {
    class MockImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      #src = "";
      set src(value: string) {
        this.#src = value;
        queueMicrotask(() => this.onload?.());
      }
      get src() {
        return this.#src;
      }
    }
    vi.stubGlobal("Image", MockImage as unknown as typeof Image);
    try {
      const wrapper = mount(AvatarSwitcher, {
        props: { "aria-label": "值班人员", defaultValue: "chen" },
        slots: {
          default: () =>
            h(AvatarSwitcherItem, {
              value: "chen",
              label: "陈知远",
              src: "/portrait.png",
            }),
        },
      });
      await nextTick();
      await nextTick();
      expect(wrapper.find(".ef-avatar__image").exists()).toBe(true);
      expect(wrapper.get(".ef-avatar__image").attributes("src")).toBe(
        "/portrait.png",
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("选中的头像滚进自己的容器", async () => {
    const wrapper = mountSwitcher({ defaultValue: "chen" });
    await nextTick();
    const scroller = wrapper.get(".ef-avatar-switcher__scroller")
      .element as HTMLElement;
    wrapper.findAll(".ef-avatar-switcher-item").forEach((item, index) => {
      Object.defineProperty(item.element, "offsetTop", {
        configurable: true,
        value: index * 80,
      });
      Object.defineProperty(item.element, "offsetHeight", {
        configurable: true,
        value: 56,
      });
    });
    Object.defineProperty(scroller, "clientHeight", {
      configurable: true,
      value: 120,
    });
    scroller.scrollTop = 0;
    const scrollTo = vi.fn();
    Object.defineProperty(scroller, "scrollTo", {
      configurable: true,
      value: scrollTo,
    });

    await wrapper.findAll('input[type="radio"]')[2]!.setValue();
    await nextTick();
    await nextTick();
    // 第三项 160 + 56 + 12 的余量 - 120 的视口
    expect(scrollTo).toHaveBeenCalledWith({ top: 108 });
  });
});
