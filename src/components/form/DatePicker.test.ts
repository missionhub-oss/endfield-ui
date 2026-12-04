/*
 * DatePicker 的行为测试：开合、选择、清除、表单、Field 关联、键盘与状态。
 * 面板走 reka-ui 的真实浮层逻辑，测试里只等它挂载完。
 */
import { enableAutoUnmount, flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { h, nextTick } from "vue";
import { afterEach, describe, expect, it } from "vitest";
import DatePicker from "./DatePicker.vue";
import Field from "./Field.vue";

enableAutoUnmount(afterEach);

const TODAY = "2026-10-09";

function Picker(props: Record<string, unknown> = {}) {
  return mount(DatePicker, {
    props: { today: TODAY, ...props },
    attrs: { "aria-label": "发车日期" },
    attachTo: document.body,
  });
}

async function flush() {
  await flushPromises();
  await nextTick();
  await flushPromises();
  await nextTick();
}

const trigger = () =>
  document.querySelector<HTMLButtonElement>(".ef-date-field__trigger")!;
const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
const day = (date: string) =>
  document.querySelector<HTMLButtonElement>(`[data-date="${date}"]`)!;

async function open(wrapper: VueWrapper) {
  await wrapper.get(".ef-date-field__trigger").trigger("click");
  await flush();
}

async function clickDay(date: string) {
  day(date).click();
  await flush();
}

describe("DatePicker", () => {
  it("是一个有名称的按钮，没选时显示提示", () => {
    Picker({ placeholder: "哪天发车" });
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    expect(trigger().getAttribute("aria-label")).toBe("发车日期");
    expect(trigger().textContent).toContain("哪天发车");
    expect(dialog()).toBeNull();
  });

  it("有值时写成 2026.10.09；format 可以换", async () => {
    const wrapper = Picker({ defaultValue: "2026-10-09" });
    expect(trigger().textContent).toContain("2026.10.09");

    await wrapper.setProps({
      format: (date: string) => `${Number(date.slice(5, 7))} 月 ${Number(date.slice(8))} 日`,
    });
    expect(trigger().textContent).toContain("10 月 9 日");
  });

  it("点开是一块有名称的面板，里面是月历；焦点落在选中的那一天", async () => {
    const wrapper = Picker({ defaultValue: "2026-10-20" });
    await open(wrapper);
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    expect(dialog()?.getAttribute("aria-label")).toBe("选择日期");
    expect(dialog()?.querySelector('[role="grid"]')?.getAttribute("aria-labelledby")).toBeTruthy();
    expect(document.activeElement).toBe(day("2026-10-20"));
  });

  it("没选时焦点落在今天", async () => {
    const wrapper = Picker();
    await open(wrapper);
    expect(document.activeElement).toBe(day(TODAY));
  });

  it("defaultOpen：一开始就展开，焦点落在选中的那一天", async () => {
    Picker({ defaultOpen: true, defaultValue: "2026-10-20" });
    await flush();
    expect(dialog()).not.toBeNull();
    expect(document.activeElement).toBe(day("2026-10-20"));
  });

  it("选一天：通知 v-model 与 change，面板关上，焦点回到触发按钮", async () => {
    const wrapper = Picker();
    await open(wrapper);
    await clickDay("2026-10-15");

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["2026-10-15"]);
    expect(wrapper.emitted("change")?.at(-1)).toEqual(["2026-10-15"]);
    expect(dialog()).toBeNull();
    expect(trigger().textContent).toContain("2026.10.15");
    expect(document.activeElement).toBe(trigger());
  });

  it("键盘：打开，方向键走到别的日子，回车选中", async () => {
    const wrapper = Picker();
    await open(wrapper);
    expect(document.activeElement).toBe(day(TODAY));

    const target = day(TODAY);
    target.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await flush();
    expect(document.activeElement).toBe(day("2026-10-16"));

    // 焦点在按钮上，回车由浏览器换成一次点击
    document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    (document.activeElement as HTMLElement).click();
    await flush();
    expect(wrapper.emitted("change")?.at(-1)).toEqual(["2026-10-16"]);
    expect(dialog()).toBeNull();
  });

  it("Esc 关闭，不改值", async () => {
    const wrapper = Picker({ defaultValue: "2026-10-09" });
    await open(wrapper);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await flush();
    expect(dialog()).toBeNull();
    expect(wrapper.emitted("change")).toBeUndefined();
    expect(trigger().textContent).toContain("2026.10.09");
  });

  it("面板里的今天和清除", async () => {
    const wrapper = Picker({ defaultValue: "2026-10-20" });
    await open(wrapper);
    const todayButton = [...dialog()!.querySelectorAll<HTMLButtonElement>("button")].find(
      (button) => button.textContent?.trim() === "今天",
    )!;
    todayButton.click();
    await flush();
    expect(wrapper.emitted("change")?.at(-1)).toEqual([TODAY]);
    expect(dialog()).toBeNull();

    await open(wrapper);
    const clearButton = [...dialog()!.querySelectorAll<HTMLButtonElement>("button")].find(
      (button) => button.textContent?.trim() === "清除",
    )!;
    expect(clearButton.disabled).toBe(false);
    clearButton.click();
    await flush();
    expect(wrapper.emitted("change")?.at(-1)).toEqual([null]);
    expect(trigger().textContent).toContain("选择日期");
  });

  it("没有值时清除是禁用的；必填的字段没有清除", async () => {
    const wrapper = Picker();
    await open(wrapper);
    const clearButton = [...dialog()!.querySelectorAll<HTMLButtonElement>("button")].find(
      (button) => button.textContent?.trim() === "清除",
    )!;
    expect(clearButton.disabled).toBe(true);

    await wrapper.setProps({ required: true });
    await flush();
    expect(
      [...dialog()!.querySelectorAll<HTMLButtonElement>("button")].some(
        (button) => button.textContent?.trim() === "清除",
      ),
    ).toBe(false);
    expect(trigger().getAttribute("aria-required")).toBe("true");
  });

  it("今天不在可选范围里时，今天那个钮禁用", async () => {
    const wrapper = Picker({ min: "2026-10-12" });
    await open(wrapper);
    const todayButton = [...dialog()!.querySelectorAll<HTMLButtonElement>("button")].find(
      (button) => button.textContent?.trim() === "今天",
    )!;
    expect(todayButton.disabled).toBe(true);
    expect(document.activeElement).toBe(day("2026-10-12"));
  });

  it("min / max 交给月历：范围外的日子选不了", async () => {
    const wrapper = Picker({ min: "2026-10-05", max: "2026-10-25" });
    await open(wrapper);
    expect(day("2026-10-04").getAttribute("aria-disabled")).toBe("true");
    await clickDay("2026-10-02");
    expect(wrapper.emitted("change")).toBeUndefined();
    expect(dialog()).not.toBeNull();
  });

  it("isDateDisabled：周末不可选", async () => {
    const wrapper = Picker({
      isDateDisabled: (date: string) => ["2026-10-10", "2026-10-11"].includes(date),
    });
    await open(wrapper);
    expect(day("2026-10-10").getAttribute("aria-disabled")).toBe("true");
    await clickDay("2026-10-10");
    expect(wrapper.emitted("change")).toBeUndefined();
  });

  it("受控：值由外面决定", async () => {
    const wrapper = Picker({ modelValue: "2026-10-09" });
    await wrapper.setProps({ modelValue: "2026-10-30" });
    await flush();
    expect(trigger().textContent).toContain("2026.10.30");
  });

  it("带 name 时值随表单提交；没选时是空串", () => {
    const wrapper = mount(
      {
        render: () =>
          h("form", { "data-testid": "form" }, [
            h(DatePicker, { today: TODAY, name: "depart", defaultValue: "2026-10-09" }),
            h(DatePicker, { today: TODAY, name: "arrive" }),
          ]),
      },
      { attachTo: document.body },
    );
    const form = wrapper.get("form").element as HTMLFormElement;
    const data = new FormData(form);
    expect(data.get("depart")).toBe("2026-10-09");
    expect(data.get("arrive")).toBe("");
  });

  it("放进 Field：标签、帮助文字和错误态都关联上", () => {
    mount(
      {
        render: () =>
          h(Field, { label: "发车日期", help: "只能选今天之后", error: "这一天已经排满了" }, () =>
            h(DatePicker, { today: TODAY, defaultValue: "2026-10-09" }),
          ),
      },
      { attachTo: document.body },
    );
    const button = trigger();
    expect(button.getAttribute("aria-invalid")).toBe("true");
    const describedBy = button.getAttribute("aria-describedby")!;
    expect(describedBy.split(" ")).toHaveLength(2);
    expect(document.getElementById(describedBy.split(" ")[0]!)?.textContent).toContain("这一天已经排满了");
    expect(document.getElementById(describedBy.split(" ")[1]!)?.textContent).toContain("只能选今天之后");
  });

  it("禁用时打不开，隐藏字段也不提交", async () => {
    const wrapper = mount(
      {
        render: () =>
          h("form", { "data-testid": "form" }, [
            h(DatePicker, {
              today: TODAY,
              disabled: true,
              name: "depart",
              defaultValue: "2026-10-09",
            }),
          ]),
      },
      { attachTo: document.body },
    );
    expect(trigger().disabled).toBe(true);
    await wrapper.get(".ef-date-field__trigger").trigger("click");
    await flush();
    expect(dialog()).toBeNull();
    expect([...new FormData(wrapper.get("form").element as HTMLFormElement)]).toEqual([]);
  });

  it("两种外框、三档尺寸写在外框上", async () => {
    const wrapper = Picker();
    const box = () => trigger().parentElement!;
    expect(box().getAttribute("data-variant")).toBe("sunken");
    expect(box().classList.contains("ef-date-field--md")).toBe(true);
    await wrapper.setProps({ variant: "outline", size: "lg" });
    expect(box().getAttribute("data-variant")).toBe("outline");
    expect(box().classList.contains("ef-date-field--lg")).toBe(true);
  });
});
