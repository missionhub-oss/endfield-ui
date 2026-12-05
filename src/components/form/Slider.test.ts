/*
 * Slider 的行为测试：单值、区间、键盘、受控提交、动态精度、指针选择、刻度、格式、Field、表单值。
 * 指针拖动由组件自己接管；这里验证接出来的 API、可访问属性与焦点/层级状态。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";
import Field from "./Field.vue";
import Slider from "./Slider.vue";

const thumbs = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll('[role="slider"]');

/* 把轨道钉成 100px 宽，clientX 就等于百分比 */
function stubTrack(wrapper: ReturnType<typeof mount>) {
  const track = wrapper.get(".ef-slider__track-frame").element as HTMLElement;
  track.getBoundingClientRect = () =>
    ({
      left: 0,
      top: 0,
      right: 100,
      bottom: 10,
      width: 100,
      height: 10,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }) as DOMRect;
  return track;
}

function firePointer(
  target: EventTarget,
  type: string,
  init: PointerEventInit,
) {
  return target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, ...init }),
  );
}

describe("Slider", () => {
  it("单值：一个有名称的滑块，带上下限和当前值", async () => {
    const wrapper = mount(Slider, {
      props: {
        modelValue: 40,
        min: 0,
        max: 100,
        step: 5,
        "aria-label": "音量",
      },
    });
    await nextTick();
    const thumb = thumbs(wrapper)[0];
    expect(thumb?.attributes("aria-valuenow")).toBe("40");
    expect(thumb?.attributes("aria-valuemin")).toBe("0");
    expect(thumb?.attributes("aria-valuemax")).toBe("100");
    expect(thumb?.attributes("aria-label")).toBe("音量");
    // 单值没传 format 时不要重复念数值
    expect(thumb?.attributes("aria-valuetext")).toBeUndefined();
    // 单值只在拇指上挂一次名称；分组保留 role，但不再重复命名
    expect(wrapper.findAll('[aria-label="音量"]')).toHaveLength(1);
    expect(wrapper.attributes("role")).toBe("group");
    expect(wrapper.find(".ef-slider__range").exists()).toBe(true);
  });

  it("键盘：方向键走一步，PageUp / PageDown 走一大步", async () => {
    const wrapper = mount(Slider, {
      props: {
        defaultValue: 40,
        step: 5,
        largeStep: 20,
        "aria-label": "音量",
      },
    });
    await nextTick();
    const thumb = thumbs(wrapper)[0];
    await thumb?.trigger("keydown", { key: "ArrowRight" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([45]);
    expect(wrapper.emitted("valueCommitted")?.at(-1)).toEqual([45]);

    await thumb?.trigger("keydown", { key: "PageUp" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([65]);
    await thumb?.trigger("keydown", { key: "PageDown" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([45]);
    await thumb?.trigger("keydown", { key: "End" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([100]);
    await thumb?.trigger("keydown", { key: "Home" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([0]);
  });

  it("受控：值由外面给，外部不更新时保持原值；提交用刚应用的新值", async () => {
    const wrapper = mount(Slider, {
      props: { modelValue: 10, "aria-label": "缩放" },
    });
    await nextTick();
    const thumb = thumbs(wrapper)[0];
    await thumb?.trigger("keydown", { key: "ArrowRight" });
    expect(wrapper.emitted("valueChange")?.at(-1)).toEqual([11]);
    // 父组件还没回写，拇指仍显示旧值，但提交事件不能慢一档
    expect(wrapper.emitted("valueCommitted")?.at(-1)).toEqual([11]);
    expect(thumbs(wrapper)[0]?.attributes("aria-valuenow")).toBe("10");
  });

  it("受控区间键盘：提交的是应用后的新数组", async () => {
    const wrapper = mount(Slider, {
      props: {
        modelValue: [20, 60] as [number, number],
        "aria-label": "载重范围",
      },
    });
    await nextTick();
    await thumbs(wrapper)[1]?.trigger("keydown", { key: "ArrowLeft" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([[20, 59]]);
    expect(wrapper.emitted("valueCommitted")?.at(-1)).toEqual([[20, 59]]);
  });

  it("动态 step：运行时换精度，键盘按新的步长走", async () => {
    const wrapper = mount(Slider, {
      props: { defaultValue: 10, step: 1, "aria-label": "精度" },
    });
    await nextTick();
    await wrapper.setProps({ step: 0.1 });
    const thumb = thumbs(wrapper)[0];
    await thumb?.trigger("keydown", { key: "ArrowRight" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([10.1]);
    expect(wrapper.emitted("valueCommitted")?.at(-1)).toEqual([10.1]);
    expect(thumbs(wrapper)[0]?.attributes("aria-valuenow")).toBe("10.1");
  });

  it("指针：buttons 归零结束拖动，捕获丢失也会提交应用后的值", async () => {
    const wrapper = mount(Slider, {
      // 受控且父组件不回写：提交不能读旧的 props
      props: { modelValue: 0, step: 10, "aria-label": "音量" },
    });
    await nextTick();
    const control = wrapper.get(".ef-slider__control").element as HTMLElement;
    stubTrack(wrapper);

    const fire = (type: string, init: PointerEventInit) =>
      control.dispatchEvent(new PointerEvent(type, { bubbles: true, ...init }));

    fire("pointerdown", {
      button: 0,
      buttons: 1,
      isPrimary: true,
      pointerId: 1,
      clientX: 50,
    });
    await nextTick();
    expect(wrapper.emitted("valueChange")?.at(-1)).toEqual([50]);

    fire("pointermove", { buttons: 1, pointerId: 1, clientX: 80 });
    await nextTick();
    expect(wrapper.emitted("valueChange")?.at(-1)).toEqual([80]);

    // 按键在别处松开：不再跟随移动，按最后应用的值提交
    fire("pointermove", { buttons: 0, pointerId: 1, clientX: 20 });
    await nextTick();
    expect(wrapper.emitted("valueChange")?.at(-1)).toEqual([80]);
    expect(wrapper.emitted("valueCommitted")?.at(-1)).toEqual([80]);

    // 捕获被系统收走：同样收尾
    fire("pointerdown", {
      button: 0,
      buttons: 1,
      isPrimary: true,
      pointerId: 2,
      clientX: 25,
    });
    await nextTick();
    fire("lostpointercapture", { pointerId: 2 });
    expect(wrapper.emitted("valueCommitted")?.at(-1)).toEqual([30]);
  });

  it("区间等值：点轨道右侧选上限，不会被下限夹住", async () => {
    const wrapper = mount(Slider, {
      props: {
        defaultValue: [50, 50] as [number, number],
        step: 1,
        "aria-label": "载重范围",
      },
    });
    await nextTick();
    stubTrack(wrapper);
    const control = wrapper.get(".ef-slider__control").element as HTMLElement;

    firePointer(control, "pointerdown", {
      button: 0,
      buttons: 1,
      isPrimary: true,
      pointerId: 11,
      clientX: 75,
    });
    await nextTick();
    expect(thumbs(wrapper)[0]?.attributes("aria-valuenow")).toBe("50");
    expect(thumbs(wrapper)[1]?.attributes("aria-valuenow")).toBe("75");

    firePointer(control, "pointerup", {
      buttons: 0,
      pointerId: 11,
      clientX: 75,
    });
  });

  it("区间都到顶：按右侧拇指往左拖，回退到同值的下限", async () => {
    const wrapper = mount(Slider, {
      props: {
        defaultValue: [100, 100] as [number, number],
        step: 1,
        "aria-label": "载重范围",
      },
    });
    await nextTick();
    stubTrack(wrapper);
    const control = wrapper.get(".ef-slider__control").element as HTMLElement;
    const upper = thumbs(wrapper)[1]?.element as HTMLElement;

    firePointer(upper, "pointerdown", {
      button: 0,
      buttons: 1,
      isPrimary: true,
      pointerId: 12,
      clientX: 100,
    });
    await nextTick();
    // 选中的是下限：两个都在 max 时，拖左要动得了
    expect(thumbs(wrapper)[0]?.attributes("data-active")).toBe("");
    expect(thumbs(wrapper)[1]?.attributes("data-active")).toBeUndefined();

    firePointer(control, "pointermove", {
      buttons: 1,
      pointerId: 12,
      clientX: 40,
    });
    await nextTick();
    expect(thumbs(wrapper)[0]?.attributes("aria-valuenow")).toBe("40");
    expect(thumbs(wrapper)[1]?.attributes("aria-valuenow")).toBe("100");

    firePointer(control, "pointerup", {
      buttons: 0,
      pointerId: 12,
      clientX: 40,
    });
  });

  it("active 层级：初始为空，失焦/松手清 active，last used 保留", async () => {
    const wrapper = mount(Slider, {
      props: {
        defaultValue: [20, 60] as [number, number],
        "aria-label": "载重范围",
      },
    });
    await nextTick();
    const [lower, upper] = thumbs(wrapper);
    expect(lower?.attributes("data-active")).toBeUndefined();
    expect(upper?.attributes("data-active")).toBeUndefined();
    expect(lower?.attributes("data-last-used")).toBeUndefined();

    await lower?.trigger("focus");
    expect(lower?.attributes("data-active")).toBe("");
    expect(lower?.attributes("data-last-used")).toBe("");
    expect(upper?.attributes("data-active")).toBeUndefined();

    await lower?.trigger("blur");
    expect(lower?.attributes("data-active")).toBeUndefined();
    // 失焦只清 active，last used 留着，等值时仍能压在另一个上面
    expect(lower?.attributes("data-last-used")).toBe("");

    stubTrack(wrapper);
    const control = wrapper.get(".ef-slider__control").element as HTMLElement;
    firePointer(control, "pointerdown", {
      button: 0,
      buttons: 1,
      isPrimary: true,
      pointerId: 13,
      clientX: 20,
    });
    await nextTick();
    expect(lower?.attributes("data-active")).toBe("");

    firePointer(control, "pointerup", {
      buttons: 0,
      pointerId: 13,
      clientX: 20,
    });
    await nextTick();
    expect(lower?.attributes("data-active")).toBeUndefined();
    expect(lower?.attributes("data-last-used")).toBe("");
  });

  it("键盘：指针聚焦后按方向键会补回 focus-visible", async () => {
    const wrapper = mount(Slider, {
      props: { defaultValue: 40, "aria-label": "音量" },
    });
    await nextTick();
    const thumb = thumbs(wrapper)[0]!;
    const element = thumb.element as HTMLElement;
    const originalMatches = Element.prototype.matches;
    const matches = vi
      .spyOn(Element.prototype, "matches")
      .mockImplementation(function (this: Element, selector: string) {
        if (selector === ":focus-visible") return false;
        return originalMatches.call(this, selector);
      });
    const blur = vi.spyOn(element, "blur").mockImplementation(() => {});
    const focus = vi.spyOn(element, "focus").mockImplementation(() => {});

    try {
      await thumb.trigger("keydown", { key: "ArrowRight" });
      expect(blur).toHaveBeenCalledTimes(1);
      expect(focus).toHaveBeenCalledWith(
        expect.objectContaining({ focusVisible: true }),
      );
    } finally {
      matches.mockRestore();
      blur.mockRestore();
      focus.mockRestore();
    }
  });

  it("showValue：右侧显示当前值，format 决定怎么写", () => {
    const wrapper = mount(Slider, {
      props: {
        defaultValue: 0.4,
        min: 0,
        max: 1,
        step: 0.05,
        showValue: true,
        format: { style: "percent" },
        "aria-label": "透明度",
      },
    });
    expect(wrapper.get("output").text()).toBe("40%");
    // 单值带 format 才写 valuetext
    expect(thumbs(wrapper)[0]?.attributes("aria-valuetext")).toBe("40%");
  });

  it("范围 aria-valuetext：带 format 也保留 start / end", () => {
    const wrapper = mount(Slider, {
      props: {
        defaultValue: [0.2, 0.6] as [number, number],
        min: 0,
        max: 1,
        step: 0.05,
        format: { style: "percent" },
        "aria-label": "范围",
      },
    });
    expect(thumbs(wrapper)[0]?.attributes("aria-valuetext")).toBe(
      "20% start range",
    );
    expect(thumbs(wrapper)[1]?.attributes("aria-valuetext")).toBe(
      "60% end range",
    );
  });

  it("区间：两个滑块，值是两个数", async () => {
    const wrapper = mount(Slider, {
      props: {
        defaultValue: [20, 60] as [number, number],
        showValue: true,
        "aria-label": "载重范围",
      },
    });
    await nextTick();
    const rangeThumbs = thumbs(wrapper);
    expect(rangeThumbs).toHaveLength(2);
    expect(wrapper.attributes("role")).toBe("group");
    expect(wrapper.attributes("aria-label")).toBe("载重范围");
    expect(rangeThumbs[0]?.attributes("aria-label")).toBe("最小值");
    expect(rangeThumbs[1]?.attributes("aria-label")).toBe("最大值");
    expect(rangeThumbs[0]?.attributes("aria-valuenow")).toBe("20");
    expect(rangeThumbs[1]?.attributes("aria-valuenow")).toBe("60");
    expect(rangeThumbs[0]?.attributes("aria-valuetext")).toBe("20 start range");
    expect(rangeThumbs[1]?.attributes("aria-valuetext")).toBe("60 end range");
    expect(wrapper.get("output").text()).toBe("20 – 60");

    await rangeThumbs[1]?.trigger("focus");
    await rangeThumbs[1]?.trigger("keydown", { key: "ArrowLeft" });
    expect(wrapper.emitted("valueChange")?.at(-1)).toEqual([[20, 59]]);
  });

  it("区间：两个滑块互相推不过去", async () => {
    const wrapper = mount(Slider, {
      props: {
        defaultValue: [58, 60] as [number, number],
        minStepsBetweenValues: 1,
        thumbLabels: ["下限", "上限"] as [string, string],
        "aria-label": "载重范围",
      },
    });
    await nextTick();
    const rangeThumbs = thumbs(wrapper);
    await rangeThumbs[0]?.trigger("keydown", { key: "ArrowRight" });
    await rangeThumbs[0]?.trigger("keydown", { key: "ArrowRight" });
    await rangeThumbs[0]?.trigger("keydown", { key: "ArrowRight" });
    expect(thumbs(wrapper)[0]?.attributes("aria-valuenow")).toBe("59");
    expect(thumbs(wrapper)[1]?.attributes("aria-valuenow")).toBe("60");
  });

  it("刻度：按值落位，是装饰", () => {
    const wrapper = mount(Slider, {
      props: {
        defaultValue: 50,
        min: 0,
        max: 100,
        marks: [
          { value: 0, label: "静音" },
          { value: 50, label: "50" },
          { value: 100, label: "最大" },
        ],
        "aria-label": "音量",
      },
    });
    const marks = wrapper.findAll(".ef-slider__mark");
    expect(marks).toHaveLength(3);
    expect(marks[1]?.text()).toBe("50");
    expect(marks[1]?.classes()).toContain("is-middle");
    expect(wrapper.get(".ef-slider__marks").attributes("aria-hidden")).toBe("true");
  });

  it("两档尺寸与禁用", async () => {
    const wrapper = mount(Slider, {
      props: { size: "sm", defaultValue: 30, showValue: true, disabled: true },
      attrs: { "aria-label": "紧凑" },
    });
    await nextTick();
    expect(wrapper.attributes("data-size")).toBe("sm");
    expect(wrapper.classes()).toContain("is-disabled");
    expect(thumbs(wrapper)[0]?.attributes("aria-disabled")).toBe("true");
    expect(wrapper.get("output").text()).toBe("30");
  });

  it("带 name 时值随表单提交；区间提交两个同名值", () => {
    const wrapper = mount(Slider, {
      props: {
        defaultValue: [20, 60] as [number, number],
        name: "range",
        "aria-label": "范围",
      },
    });
    const hidden = wrapper.findAll('input[type="hidden"]');
    expect(hidden).toHaveLength(2);
    expect(hidden.map((item) => (item.element as HTMLInputElement).value)).toEqual([
      "20",
      "60",
    ]);
    expect(hidden[0]?.attributes("name")).toBe("range");
  });

  it("放进 Field：名称来自标签，帮助文字与禁用跟着字段", async () => {
    const wrapper = mount(Field, {
      props: { label: "界面缩放", help: "只影响这台终端。" },
      slots: {
        default: () => h(Slider, { defaultValue: 100, min: 80, max: 140 }),
      },
    });
    await nextTick();
    const thumb = wrapper.get('[role="slider"]');
    const label = wrapper.get("label.ef-field__label");
    expect(thumb.attributes("aria-labelledby")).toBe(label.attributes("id"));
    expect(thumb.attributes("aria-describedby")).toBeTruthy();
  });

  it("放进禁用的 Field：滑块也禁用", async () => {
    const wrapper = mount(Field, {
      props: { label: "界面缩放", disabled: true },
      slots: {
        default: () => h(Slider, { defaultValue: 100 }),
      },
    });
    await nextTick();
    expect(wrapper.get('[role="slider"]').attributes("aria-disabled")).toBe("true");
  });

  it("RTL：滑块根拿到 dir=rtl，指针与键盘才会和逻辑方向一致", async () => {
    const wrapper = mount(Slider, {
      props: { defaultValue: 30, dir: "rtl" },
      attachTo: document.body,
    });
    const root = wrapper.get(".ef-slider__root");
    expect(root.attributes("dir")).toBe("rtl");
    wrapper.unmount();
  });
});
