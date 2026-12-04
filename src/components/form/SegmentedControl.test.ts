/*
 * SegmentedControl 的行为测试：单选组语义、切换、受控、禁用、Field。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";
import Field from "./Field.vue";
import Segment from "./Segment.vue";
import SegmentedControl from "./SegmentedControl.vue";

function example() {
  return mount(SegmentedControl, {
    props: { defaultValue: "24" },
    attrs: { "aria-label": "时间显示" },
    slots: {
      default: () => [
        h(Segment, { value: "24" }, () => "24 小时"),
        h(Segment, { value: "12" }, () => "12 小时"),
        h(Segment, { value: "auto" }, () => "跟随系统"),
      ],
    },
  });
}

describe("SegmentedControl", () => {
  it("语义是单选组，每一段共用一个 name", () => {
    const wrapper = example();
    expect(wrapper.attributes("role")).toBe("radiogroup");
    expect(wrapper.attributes("aria-label")).toBe("时间显示");
    const radios = wrapper.findAll('input[type="radio"]');
    expect(radios).toHaveLength(3);
    expect(new Set(radios.map((radio) => radio.attributes("name"))).size).toBe(1);
  });

  it("defaultValue 决定初始选中", () => {
    const wrapper = example();
    const radios = wrapper.findAll('input[type="radio"]');
    expect((radios[0]?.element as HTMLInputElement).checked).toBe(true);
    expect((radios[1]?.element as HTMLInputElement).checked).toBe(false);
    expect(wrapper.findAll(".ef-segment")[0]?.attributes("data-selected")).toBe("");
  });

  it("点击换值；再点当前段不重复通知", async () => {
    const wrapper = example();
    const radios = wrapper.findAll('input[type="radio"]');
    await radios[1]?.setValue(true);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["12"]);
    expect(wrapper.emitted("valueChange")?.at(-1)).toEqual(["12"]);

    await radios[1]?.setValue(true);
    expect(wrapper.emitted("valueChange")).toHaveLength(1);
  });

  it("受控：外部不更新时保持原值", async () => {
    const wrapper = example();
    await wrapper.setProps({ modelValue: "24" });
    const radios = wrapper.findAll('input[type="radio"]');
    await radios[2]?.setValue(true);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["auto"]);
    expect((radios[0]?.element as HTMLInputElement).checked).toBe(true);
  });

  it("尺寸、变体与禁用写在轨道上", () => {
    const wrapper = mount(SegmentedControl, {
      props: { defaultValue: "a", size: "lg", variant: "outline", disabled: true },
      attrs: { "aria-label": "视图" },
      slots: {
        default: () => [
          h(Segment, { value: "a" }, () => "网格"),
          h(Segment, { value: "b" }, () => "列表"),
        ],
      },
    });
    expect(wrapper.attributes("data-size")).toBe("lg");
    expect(wrapper.attributes("data-variant")).toBe("outline");
    expect(wrapper.attributes("aria-disabled")).toBe("true");
    expect(wrapper.classes()).toContain("ef-segmented--outline");
    for (const radio of wrapper.findAll('input[type="radio"]')) {
      expect(radio.attributes("disabled")).toBeDefined();
    }
  });

  it("没给初始值时一个都不选", () => {
    const wrapper = mount(SegmentedControl, {
      attrs: { "aria-label": "视图" },
      slots: {
        default: () => [
          h(Segment, { value: "a" }, () => "网格"),
          h(Segment, { value: "b" }, () => "列表"),
        ],
      },
    });
    for (const radio of wrapper.findAll('input[type="radio"]')) {
      expect((radio.element as HTMLInputElement).checked).toBe(false);
    }
    expect(wrapper.find("[data-selected]").exists()).toBe(false);
  });

  it("ref 暴露轨道 DOM", () => {
    const wrapper = example();
    const vm = wrapper.vm as unknown as { track: HTMLElement };
    expect(vm.track).toBe(wrapper.get('[role="radiogroup"]').element);
  });

  it("指示器变量：位置、尺寸和轨道自身的滚动偏移", async () => {
    const rect = (left: number, top: number, width: number, height: number) =>
      ({
        left,
        top,
        width,
        height,
        right: left + width,
        bottom: top + height,
        x: left,
        y: top,
        toJSON: () => ({}),
      }) as DOMRect;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function (this: Element) {
        if (this.getAttribute("role") === "radiogroup") return rect(0, 0, 300, 40);
        if (this.hasAttribute("data-selected")) return rect(100, 2, 100, 36);
        return rect(0, 0, 0, 0);
      },
    );

    let resize: (() => void) | undefined;
    const original = globalThis.ResizeObserver;
    class FakeResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        resize = () => callback([], {} as ResizeObserver);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);

    try {
      const wrapper = example();
      const track = wrapper.get('[role="radiogroup"]').element as HTMLElement;
      await nextTick();
      expect(track.dataset.indicator).toBe("on");
      expect(track.style.getPropertyValue("--indicator-x")).toBe("100px");
      expect(track.style.getPropertyValue("--indicator-y")).toBe("2px");
      expect(track.style.getPropertyValue("--indicator-w")).toBe("100px");
      expect(track.style.getPropertyValue("--indicator-h")).toBe("36px");

      // 轨道自己滚过之后，墨块坐标要跟内容走，而不是跟着外框
      Object.defineProperty(track, "scrollLeft", { value: 20 });
      Object.defineProperty(track, "scrollTop", { value: 5 });
      resize?.();
      expect(track.style.getPropertyValue("--indicator-x")).toBe("120px");
      expect(track.style.getPropertyValue("--indicator-y")).toBe("7px");
      wrapper.unmount();
    } finally {
      vi.stubGlobal("ResizeObserver", original);
      vi.restoreAllMocks();
    }
  });

  it("name：选中的值随表单提交", async () => {
    const wrapper = mount({
      render: () =>
        h("form", [
          h(
            SegmentedControl,
            { name: "clock", defaultValue: "24" },
            () => [
              h(Segment, { value: "24" }, () => "24 小时"),
              h(Segment, { value: "12" }, () => "12 小时"),
            ],
          ),
        ]),
    });
    const form = wrapper.get("form").element as HTMLFormElement;
    expect(new FormData(form).get("clock")).toBe("24");

    await wrapper.findAll('input[type="radio"]')[1]?.setValue(true);
    expect(new FormData(form).get("clock")).toBe("12");
  });

  it("放进 Field：错误、必填与帮助都关联到组", () => {
    const wrapper = mount(Field, {
      props: {
        label: "视图",
        help: "只影响这台终端。",
        error: "请选一种。",
        group: true,
        required: true,
      },
      slots: {
        default: () =>
          h(SegmentedControl, { defaultValue: "a" }, () => [
            h(Segment, { value: "a" }, () => "网格"),
            h(Segment, { value: "b" }, () => "列表"),
          ]),
      },
    });
    const group = wrapper.get('[role="radiogroup"]');
    expect(group.attributes("aria-invalid")).toBe("true");
    expect(group.attributes("aria-required")).toBe("true");
    expect(group.attributes("aria-describedby")).toBeTruthy();
    expect(wrapper.get('input[type="radio"]').attributes("required")).toBeDefined();
  });
});
