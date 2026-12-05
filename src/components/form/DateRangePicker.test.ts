/*
 * DateRangePicker 的行为测试：两下选区、显示、清除、表单、Field 关联、键盘、
 * 非模态 Tab 边界、主题跟随与原生入口的属性路由。
 */
import { enableAutoUnmount, flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { h, nextTick } from "vue";
import { afterEach, describe, expect, it } from "vitest";
import DateRangePicker from "./DateRangePicker.vue";
import Field from "./Field.vue";
import pickerSource from "./DateRangePicker.vue?raw";

enableAutoUnmount(afterEach);

/* 根主题是全局状态：每个用例收拾干净，别把暗色留给下一个 */
afterEach(() => {
  delete document.documentElement.dataset.theme;
});

const TODAY = "2026-10-09";

function Picker(props: Record<string, unknown> = {}) {
  return mount(DateRangePicker, {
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

describe("DateRangePicker", () => {
  it("是一个有名称的按钮，没选时显示提示", () => {
    Picker();
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    expect(trigger().getAttribute("aria-label")).toBe("发车日期");
    expect(trigger().textContent).toContain("选择起止日期");
    expect(dialog()).toBeNull();
  });

  it("有值时写成 2026.10.03 – 2026.10.12；读屏听到的是「至」", () => {
    Picker({ defaultValue: ["2026-10-03", "2026-10-12"] });
    expect(trigger().textContent).toContain("2026.10.03");
    expect(trigger().textContent).toContain("2026.10.12");
    expect(trigger().querySelector(".ef-date-field__dash")?.getAttribute("aria-hidden")).toBe("true");
    expect(trigger().querySelector(".ef-date-field__sr")?.textContent).toBe("至");
  });

  it("起止是同一天时只写一个日期", () => {
    Picker({ defaultValue: ["2026-10-09", "2026-10-09"] });
    expect(trigger().textContent?.trim()).toBe("2026.10.09");
  });

  it("format 换每个日期的写法", () => {
    Picker({
      defaultValue: ["2026-10-03", "2026-10-12"],
      format: (date: string) => date.slice(5).replace("-", "/"),
    });
    expect(trigger().textContent).toContain("10/03");
    expect(trigger().textContent).toContain("10/12");
  });

  it("format 可以返回标记，不只是一段文字", () => {
    Picker({
      defaultValue: ["2026-10-03", "2026-10-12"],
      format: (date: string) => h("em", { class: "date-mark" }, date.slice(5)),
    });
    expect([...trigger().querySelectorAll(".date-mark")].map((node) => node.textContent)).toEqual([
      "10-03",
      "10-12",
    ]);
  });

  it("点开是一块有名称的面板，里面是能选一段的月历；焦点落在起始日", async () => {
    const wrapper = Picker({ defaultValue: ["2026-10-13", "2026-10-16"] });
    await open(wrapper);
    expect(dialog()?.getAttribute("aria-label")).toBe("选择起止日期");
    expect(dialog()?.querySelector('[role="grid"]')?.getAttribute("aria-multiselectable")).toBe("true");
    expect(document.activeElement).toBe(day("2026-10-13"));
    expect(day("2026-10-14").getAttribute("data-in-range")).toBeDefined();
  });

  it("面板名称跟着 panelLabel 改", async () => {
    const wrapper = Picker({ defaultOpen: true });
    await flush();
    expect(dialog()?.getAttribute("aria-label")).toBe("选择起止日期");
    await wrapper.setProps({ panelLabel: "检修窗口" });
    await flush();
    expect(dialog()?.getAttribute("aria-label")).toBe("检修窗口");
  });

  it("点第一下面板不关，也不通知；第二下选完才通知、关上，焦点回到触发按钮", async () => {
    const wrapper = Picker();
    await open(wrapper);

    await clickDay("2026-10-13");
    expect(wrapper.emitted("change")).toBeUndefined();
    expect(dialog()).not.toBeNull();
    expect(day("2026-10-13").getAttribute("data-range-start")).toBeDefined();

    await clickDay("2026-10-16");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["2026-10-13", "2026-10-16"]]);
    expect(wrapper.emitted("change")?.at(-1)).toEqual([["2026-10-13", "2026-10-16"]]);
    expect(dialog()).toBeNull();
    expect(trigger().textContent).toContain("2026.10.13");
    expect(trigger().textContent).toContain("2026.10.16");
    expect(document.activeElement).toBe(trigger());
  });

  it("键盘：打开，回车定起始日，方向键走，回车定结束日", async () => {
    const wrapper = Picker();
    await open(wrapper);
    expect(document.activeElement).toBe(day(TODAY));

    day(TODAY).click();
    await flush();
    expect(day(TODAY).getAttribute("data-range-start")).toBeDefined();

    day(TODAY).dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await flush();
    expect(document.activeElement).toBe(day("2026-10-16"));

    (document.activeElement as HTMLElement).click();
    await flush();
    expect(wrapper.emitted("change")?.at(-1)).toEqual([["2026-10-09", "2026-10-16"]]);
    expect(dialog()).toBeNull();
  });

  it("只定了起始日就按 Esc：面板关上，值不变", async () => {
    const wrapper = Picker({ defaultValue: ["2026-10-13", "2026-10-16"] });
    await open(wrapper);
    await clickDay("2026-10-20");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await flush();
    expect(dialog()).toBeNull();
    expect(wrapper.emitted("change")).toBeUndefined();
    expect(trigger().textContent).toContain("2026.10.13");
    expect(trigger().textContent).toContain("2026.10.16");
  });

  it("面板底下是一句提示和清除；没有「今天」", async () => {
    const wrapper = Picker({ defaultValue: ["2026-10-13", "2026-10-16"] });
    await open(wrapper);
    expect(dialog()?.querySelector(".ef-date-panel__hint")?.textContent).toContain("先选起始日，再选结束日");
    const buttons = [...dialog()!.querySelectorAll<HTMLButtonElement>(".ef-date-panel__action")];
    expect(buttons.some((button) => button.textContent?.trim() === "今天")).toBe(false);

    const clearButton = buttons.find((button) => button.textContent?.trim() === "清除")!;
    clearButton.click();
    await flush();
    expect(wrapper.emitted("change")?.at(-1)).toEqual([null]);
    expect(dialog()).toBeNull();
    expect(trigger().textContent).toContain("选择起止日期");
  });

  it("没有值时清除是禁用的；必填的字段没有清除", async () => {
    const wrapper = Picker();
    await open(wrapper);
    const clearButton = [...dialog()!.querySelectorAll<HTMLButtonElement>(".ef-date-panel__action")].find(
      (button) => button.textContent?.trim() === "清除",
    )!;
    expect(clearButton.disabled).toBe(true);

    await wrapper.setProps({ required: true });
    await flush();
    expect(
      [...dialog()!.querySelectorAll<HTMLButtonElement>(".ef-date-panel__action")].some(
        (button) => button.textContent?.trim() === "清除",
      ),
    ).toBe(false);
    expect(trigger().getAttribute("aria-required")).toBe("true");
  });

  it("min / max 交给月历：范围外的日子定不了端点", async () => {
    const wrapper = Picker({ min: "2026-10-05", max: "2026-10-25" });
    await open(wrapper);
    await clickDay("2026-10-02");
    expect(document.querySelector("[data-range-start]")).toBeNull();
    await clickDay("2026-10-06");
    await clickDay("2026-10-28");
    expect(wrapper.emitted("change")).toBeUndefined();
    expect(dialog()).not.toBeNull();
  });

  it("startName / endName：起止两天各一个表单字段；没选时是空串", async () => {
    const wrapper = mount(
      {
        render: () =>
          h("form", { "data-testid": "form" }, [
            h(DateRangePicker, {
              today: TODAY,
              startName: "from",
              endName: "to",
              defaultValue: ["2026-10-13", "2026-10-16"],
            }),
            h(DateRangePicker, { today: TODAY, startName: "from2", endName: "to2" }),
          ]),
      },
      { attachTo: document.body },
    );
    const data = new FormData(wrapper.get("form").element as HTMLFormElement);
    expect(data.get("from")).toBe("2026-10-13");
    expect(data.get("to")).toBe("2026-10-16");
    expect(data.get("from2")).toBe("");
    expect(data.get("to2")).toBe("");
  });

  it("放进 Field：标签、帮助文字和错误态都关联上", () => {
    mount(
      {
        render: () =>
          h(Field, { label: "发车日期", help: "两头都算。", error: "请选起止日期。" }, () =>
            h(DateRangePicker, { today: TODAY }),
          ),
      },
      { attachTo: document.body },
    );
    const button = trigger();
    expect(button.getAttribute("aria-invalid")).toBe("true");
    const describedBy = button.getAttribute("aria-describedby")!;
    expect(document.getElementById(describedBy.split(" ")[0]!)?.textContent).toContain("请选起止日期。");
    expect(document.getElementById(describedBy.split(" ")[1]!)?.textContent).toContain("两头都算。");
  });

  it("禁用时打不开，隐藏字段也不提交", async () => {
    const wrapper = mount(
      {
        render: () =>
          h("form", [
            h(DateRangePicker, {
              today: TODAY,
              disabled: true,
              startName: "from",
              endName: "to",
              defaultValue: ["2026-10-13", "2026-10-16"],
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

  it("受控：值由外面决定；打开时跟到那个月", async () => {
    const wrapper = Picker({ modelValue: null });
    await wrapper.setProps({ modelValue: ["2026-11-01", "2026-11-03"] });
    await flush();
    expect(trigger().textContent).toContain("2026.11.01");
    await open(wrapper);
    expect(dialog()?.querySelector(".ef-calendar__title")?.textContent).toBe("2026年11月");
  });

  it("两种外框、三档尺寸写在外框上", async () => {
    const wrapper = Picker();
    const box = () => trigger().parentElement!;
    expect(box().getAttribute("data-variant")).toBe("sunken");
    expect(box().classList.contains("ef-date-field--md")).toBe(true);
    await wrapper.setProps({ variant: "outline", size: "sm" });
    expect(box().getAttribute("data-variant")).toBe("outline");
    expect(box().classList.contains("ef-date-field--sm")).toBe(true);
  });

  it("打开时触发按钮带上 data-popup-open，关上就摘掉", async () => {
    const wrapper = Picker();
    expect(trigger().hasAttribute("data-popup-open")).toBe(false);
    await open(wrapper);
    expect(trigger().getAttribute("data-popup-open")).toBe("");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await flush();
    expect(trigger().hasAttribute("data-popup-open")).toBe(false);
  });

  it("焦点在面板最后一个停靠点时按 Tab：面板关上，焦点交给页面上下一个控件", async () => {
    const wrapper = mount(
      {
        render: () =>
          h("div", [
            h(DateRangePicker, {
              today: TODAY,
              defaultValue: ["2026-10-13", "2026-10-16"],
            }),
            h("button", { class: "after", type: "button" }, "之后"),
          ]),
      },
      { attachTo: document.body },
    );
    await wrapper.get(".ef-date-field__trigger").trigger("click");
    await flush();

    const clearButton = [...dialog()!.querySelectorAll<HTMLButtonElement>(".ef-date-panel__action")].find(
      (button) => button.textContent?.trim() === "清除",
    )!;
    clearButton.focus();
    clearButton.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    await flush();

    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(document.querySelector(".after"));
  });

  it("焦点在面板第一个停靠点时按 Shift+Tab：同样关掉，焦点回到触发按钮前", async () => {
    const wrapper = mount(
      {
        render: () =>
          h("div", [
            h("button", { class: "before", type: "button" }, "之前"),
            h(DateRangePicker, { today: TODAY }),
          ]),
      },
      { attachTo: document.body },
    );
    await wrapper.get(".ef-date-field__trigger").trigger("click");
    await flush();

    const previous = dialog()!.querySelector<HTMLButtonElement>(".ef-calendar__nav")!;
    previous.focus();
    previous.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true }),
    );
    await flush();

    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(document.querySelector(".before"));
  });

  it("根主题不写到面板上；打开期间切亮 / 暗继续跟随页面", async () => {
    document.documentElement.dataset.theme = "dark";
    const wrapper = Picker();
    await open(wrapper);
    expect(dialog()?.hasAttribute("data-theme")).toBe(false);

    document.documentElement.dataset.theme = "light";
    await flush();
    expect(dialog()?.hasAttribute("data-theme")).toBe(false);
  });

  it("触发处的局部主题和符号方案会带到面板上", async () => {
    const host = document.createElement("div");
    host.dataset.theme = "dark";
    host.dataset.choice = "diamond";
    document.body.appendChild(host);

    const wrapper = mount(DateRangePicker, {
      props: { today: TODAY },
      attrs: { "aria-label": "发车日期" },
      attachTo: host,
    });
    await open(wrapper);

    expect(dialog()?.getAttribute("data-theme")).toBe("dark");
    expect(dialog()?.getAttribute("data-choice")).toBe("diamond");
    host.remove();
  });

  it("高对比模式下 sunken 不补整圈边框", () => {
    expect(pickerSource).toContain("@media (forced-colors: active)");
    expect(pickerSource).not.toContain("border: 1px solid Canvas");
    expect(pickerSource).toContain("border-bottom: 2px solid var(--ef-line-strong)");
  });

  it("placeholder 与 hint 可以直接给标记，不只文字", async () => {
    const wrapper = Picker({
      placeholder: h("em", { class: "placeholder-mark" }, "哪天"),
      hint: h("strong", { class: "hint-mark" }, "两天"),
    });
    expect(trigger().querySelector(".placeholder-mark")?.textContent).toBe("哪天");
    await open(wrapper);
    expect(dialog()?.querySelector(".hint-mark")?.textContent).toBe("两天");
  });

  it("原生入口的驼峰化 aria-* 也落到按钮上，不留在装饰外框", () => {
    mount(DateRangePicker, {
      props: { today: TODAY },
      attrs: { ariaLabel: "发车日期", ariaDescribedby: "ext-help" },
      attachTo: document.body,
    });
    const button = trigger();
    expect(button.getAttribute("aria-label")).toBe("发车日期");
    expect(button.getAttribute("aria-describedby")).toBe("ext-help");
    expect(button.parentElement?.hasAttribute("ariaLabel")).toBe(false);
    expect(button.parentElement?.hasAttribute("ariaDescribedby")).toBe(false);
  });

  it("id 落在触发按钮上；inputId 优先，给原生入口避开宿主 id", async () => {
    const wrapper = Picker({ id: "window-start" });
    expect(trigger().id).toBe("window-start");
    expect(trigger().parentElement?.hasAttribute("id")).toBe(false);

    await wrapper.setProps({ inputId: "window-start-inner" });
    expect(trigger().id).toBe("window-start-inner");
  });
});

/* 原生入口：每个 <ef-*> 是独立 app，Field 的 provide 跨不过 app 边界 */
describe("DateRangePicker 原生入口", () => {
  const settle = async () => {
    for (let i = 0; i < 8; i++) {
      await nextTick();
      await Promise.resolve();
    }
  };

  it("Field 晚于控件升级时，按钮仍拿到 id / 描述 / 必填 / 禁用", async () => {
    const { defineCustomElement } = await import("vue");
    const { installFieldBridge, registerFieldTag } = await import("../../web-field");
    installFieldBridge();
    registerFieldTag("ef-drp-field");

    const define = (tag: string, component: unknown) => {
      if (customElements.get(tag)) return;
      customElements.define(
        tag,
        defineCustomElement(component as never, {
          shadowRoot: false,
          configureApp: (app) => {
            app.config.idPrefix = "drp-test";
          },
        }),
      );
    };

    /* 控件先升级：模拟 components/index.ts 里 DateRangePicker 排在 Field 前面 */
    define("ef-drp-picker", DateRangePicker);
    document.body.innerHTML = `
      <ef-drp-field label="发车日期" help="两头都算。" error="请选起止日期。" required disabled>
        <ef-drp-picker></ef-drp-picker>
      </ef-drp-field>
    `;
    await settle();
    define("ef-drp-field", Field);
    await settle();

    const field = document.querySelector("ef-drp-field")!;
    const button = field.querySelector<HTMLButtonElement>(".ef-date-field__trigger")!;
    const label = field.querySelector<HTMLElement>(".ef-field__label")!;
    expect(button.id).toBe(label.getAttribute("for"));
    const describedBy = button.getAttribute("aria-describedby")!;
    expect(document.getElementById(describedBy.split(" ")[0]!)?.textContent).toContain("请选起止日期。");
    expect(document.getElementById(describedBy.split(" ")[1]!)?.textContent).toContain("两头都算。");
    expect(button.getAttribute("aria-required")).toBe("true");
    expect(button.disabled).toBe(true);

    /* 先拆宿主再清 body：面板 Teleport 的锚点要在卸载时还在 */
    field.remove();
    await settle();
    document.body.innerHTML = "";
  });
});
