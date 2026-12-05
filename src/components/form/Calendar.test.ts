/*
 * Calendar 的行为测试：单日、区间、范围限制、禁用日、翻月与键盘。
 * 视觉由演示页与像素审查负责；这里只保证行为不退化。
 */
import { enableAutoUnmount, mount, type VueWrapper } from "@vue/test-utils";
import { nextTick } from "vue";
import { afterEach, describe, expect, it } from "vitest";
import Calendar from "./Calendar.vue";
import calendarSource from "./Calendar.vue?raw";

enableAutoUnmount(afterEach);

const TODAY = "2026-10-09";

function October(props: Record<string, unknown> = {}) {
  return mount(Calendar, {
    props: { today: TODAY, ...props },
    attachTo: document.body,
  });
}

/** 键盘移动后焦点要等两帧：状态一帧，DOM 一帧。 */
async function flush() {
  await nextTick();
  await nextTick();
}

const day = (wrapper: VueWrapper, date: string) =>
  wrapper.get<HTMLButtonElement>(`[data-date="${date}"]`);

const title = (wrapper: VueWrapper) => wrapper.get(".ef-calendar__title");

const tabStops = (wrapper: VueWrapper) =>
  wrapper
    .findAll("[data-date]")
    .filter((button) => button.attributes("tabindex") === "0");

const selected = (wrapper: VueWrapper) =>
  wrapper
    .findAll("[role=gridcell][aria-selected=true]")
    .map((cell) => cell.get("[data-date]").attributes("data-date"));

async function press(wrapper: VueWrapper, key: string, shiftKey = false) {
  await wrapper.get("tbody").trigger("keydown", { key, shiftKey });
  await flush();
}

describe("Calendar", () => {
  it("是一张以月份命名的网格：一行星期，六行日期", () => {
    const wrapper = October();
    const grid = wrapper.get('[role="grid"]');
    expect(grid.attributes("aria-labelledby")).toBe(title(wrapper).attributes("id"));
    expect(title(wrapper).text()).toBe("2026年10月");
    expect(wrapper.findAll("th").map((header) => header.text())).toEqual([
      "一", "二", "三", "四", "五", "六", "日",
    ]);
    expect(wrapper.findAll("th")[0]!.attributes("abbr")).toBe("星期一");
    expect(wrapper.findAll("[role=gridcell]")).toHaveLength(42);
  });

  it("每个日子是一个按钮，名称是完整的日期", () => {
    const wrapper = October();
    const ninth = day(wrapper, TODAY);
    expect(ninth.attributes("aria-label")).toBe("2026年10月9日星期五");
    expect(ninth.text()).toBe("9");
  });

  it("今天带 aria-current=date；不在本月的日子标出来", () => {
    const wrapper = October();
    expect(day(wrapper, TODAY).attributes("aria-current")).toBe("date");
    expect(day(wrapper, "2026-10-10").attributes("aria-current")).toBeUndefined();
    expect(day(wrapper, "2026-09-30").attributes("data-outside")).toBeDefined();
    expect(day(wrapper, "2026-10-01").attributes("data-outside")).toBeUndefined();
  });

  it("点一天选中它：那一格带 aria-selected，并通知 v-model 与 change", async () => {
    const wrapper = October();
    await day(wrapper, "2026-10-15").trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["2026-10-15"]);
    expect(wrapper.emitted("change")?.at(-1)).toEqual(["2026-10-15"]);
    expect(day(wrapper, "2026-10-15").element.closest("[role=gridcell]")?.getAttribute("aria-selected")).toBe("true");
    expect(day(wrapper, TODAY).element.closest("[role=gridcell]")?.getAttribute("aria-selected")).toBe("false");
  });

  it("重复点已经选中的单日：等值短路，不再多发 change 与 v-model", async () => {
    const wrapper = October({ defaultValue: TODAY });
    await day(wrapper, TODAY).trigger("click");
    expect(wrapper.emitted("change")).toBeUndefined();
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("默认显示选中那一天所在的月份；整个网格只有一个 Tab 停靠点", () => {
    const wrapper = October({ defaultValue: "2027-02-14" });
    expect(title(wrapper).text()).toBe("2027年2月");
    expect(tabStops(wrapper)).toHaveLength(1);
    expect(tabStops(wrapper)[0]!.attributes("data-date")).toBe("2027-02-14");
  });

  it("选中的就是今天：两个记号各管各的", () => {
    const wrapper = October({ defaultValue: TODAY });
    expect(day(wrapper, TODAY).attributes("data-today")).toBeDefined();
    expect(day(wrapper, TODAY).classes()).toContain("is-endpoint");
    expect(day(wrapper, TODAY).classes()).toContain("is-today");
  });

  it("翻月钮换月份，标题会播报；停靠点跟到新的月份里", async () => {
    const wrapper = October();
    expect(title(wrapper).attributes("aria-live")).toBe("polite");

    await wrapper.get('button[aria-label="下个月"]').trigger("click");
    expect(wrapper.emitted("update:month")?.at(-1)).toEqual(["2026-11"]);
    expect(title(wrapper).text()).toBe("2026年11月");
    expect(tabStops(wrapper)[0]!.attributes("data-date")).toBe("2026-11-09");

    await wrapper.get('button[aria-label="上个月"]').trigger("click");
    await wrapper.get('button[aria-label="上个月"]').trigger("click");
    expect(title(wrapper).text()).toBe("2026年9月");
  });

  it("键盘：方向键走一天 / 一周，Home / End 到这一周的头尾", async () => {
    const wrapper = October({ defaultValue: TODAY });
    await press(wrapper, "ArrowRight");
    expect(document.activeElement).toBe(day(wrapper, "2026-10-10").element);

    await press(wrapper, "ArrowDown");
    expect(document.activeElement).toBe(day(wrapper, "2026-10-17").element);

    await press(wrapper, "ArrowLeft");
    await press(wrapper, "ArrowLeft");
    expect(document.activeElement).toBe(day(wrapper, "2026-10-15").element);

    await press(wrapper, "ArrowUp");
    expect(document.activeElement).toBe(day(wrapper, "2026-10-08").element);

    await press(wrapper, "Home");
    expect(document.activeElement).toBe(day(wrapper, "2026-10-05").element);

    await press(wrapper, "End");
    expect(document.activeElement).toBe(day(wrapper, "2026-10-11").element);
    expect(tabStops(wrapper)[0]!.attributes("data-date")).toBe("2026-10-11");
  });

  it("键盘：走出这个月时月历跟着翻；PageDown 换月，加 Shift 换年", async () => {
    const wrapper = October({ defaultValue: "2026-10-31" });
    await press(wrapper, "ArrowRight");
    expect(title(wrapper).text()).toBe("2026年11月");
    expect(document.activeElement).toBe(day(wrapper, "2026-11-01").element);

    await press(wrapper, "PageDown");
    expect(title(wrapper).text()).toBe("2026年12月");
    expect(document.activeElement).toBe(day(wrapper, "2026-12-01").element);

    await press(wrapper, "PageUp");
    await press(wrapper, "PageUp");
    expect(title(wrapper).text()).toBe("2026年10月");

    await press(wrapper, "PageDown", true);
    expect(title(wrapper).text()).toBe("2027年10月");
    expect(document.activeElement).toBe(day(wrapper, "2027-10-01").element);
  });

  it("PageDown 遇到没有这一天的月份：落在月末", async () => {
    const wrapper = October({ defaultValue: "2026-01-31" });
    await press(wrapper, "PageDown");
    expect(document.activeElement).toBe(day(wrapper, "2026-02-28").element);
  });

  it("min / max 之外的日子选不了；键盘走到范围外被夹回边界", async () => {
    const wrapper = October({ min: "2026-10-05", max: "2026-10-20" });
    expect(day(wrapper, "2026-10-04").attributes("aria-disabled")).toBe("true");
    expect(day(wrapper, "2026-10-05").attributes("aria-disabled")).toBeUndefined();

    await day(wrapper, "2026-10-04").trigger("click");
    expect(wrapper.emitted("change")).toBeUndefined();

    await press(wrapper, "PageUp");
    expect(document.activeElement).toBe(day(wrapper, "2026-10-05").element);
    await press(wrapper, "PageDown");
    expect(document.activeElement).toBe(day(wrapper, "2026-10-20").element);
    expect(title(wrapper).text()).toBe("2026年10月");
  });

  it("整个月都在范围外时，对应的翻月钮禁用", () => {
    const wrapper = October({ min: "2026-10-01", max: "2026-11-15" });
    expect(wrapper.get('button[aria-label="上个月"]').attributes("disabled")).toBeDefined();
    expect(wrapper.get('button[aria-label="下个月"]').attributes("disabled")).toBeUndefined();
  });

  it("isDateDisabled：不可选的日子走得到、选不了", async () => {
    const wrapper = October({
      isDateDisabled: (date: string) => date === "2026-10-10",
    });
    expect(day(wrapper, "2026-10-10").attributes("aria-disabled")).toBe("true");
    await press(wrapper, "ArrowRight");
    expect(document.activeElement).toBe(day(wrapper, "2026-10-10").element);
    expect(wrapper.emitted("change")).toBeUndefined();
  });

  it("点不在本月的日子：选中它，月历翻到那个月", async () => {
    const wrapper = October();
    await day(wrapper, "2026-11-03").trigger("click");
    expect(wrapper.emitted("change")?.at(-1)).toEqual(["2026-11-03"]);
    expect(title(wrapper).text()).toBe("2026年11月");
  });

  it("翻月：往后标 next，往前标 previous；一开始没有", async () => {
    const wrapper = October();
    const body = () => wrapper.get("tbody");
    expect(body().attributes("data-turn")).toBeUndefined();

    await wrapper.get('button[aria-label="下个月"]').trigger("click");
    await nextTick();
    expect(body().attributes("data-turn")).toBe("next");

    await wrapper.get('button[aria-label="上个月"]').trigger("click");
    await nextTick();
    expect(body().attributes("data-turn")).toBe("previous");
  });

  it("受控：外面换值，月历跟过去", async () => {
    const wrapper = October({ modelValue: "2026-10-09" });
    await wrapper.setProps({ modelValue: "2027-03-08" });
    await flush();
    expect(title(wrapper).text()).toBe("2027年3月");
    expect(tabStops(wrapper)[0]!.attributes("data-date")).toBe("2027-03-08");
  });

  it("weekStartsOn={0}：一周从星期日开始", () => {
    const wrapper = October({ weekStartsOn: 0 });
    const headers = wrapper.findAll("th");
    expect(headers[0]!.text()).toBe("日");
    expect(headers[6]!.text()).toBe("六");
  });

  it("locale 换语言：标题、星期和日期名称跟着换", () => {
    const wrapper = October({ locale: "en-US" });
    expect(wrapper.get('[role="grid"]').attributes("aria-labelledby")).toBe(title(wrapper).attributes("id"));
    expect(title(wrapper).text()).toBe("October 2026");
    expect(day(wrapper, TODAY).attributes("aria-label")).toBe("Friday, October 9, 2026");
  });

  it("翻月钮带参考 IconButton 的 data-variant / data-size 钩子", () => {
    const wrapper = October();
    for (const nav of [
      wrapper.get('button[aria-label="上个月"]'),
      wrapper.get('button[aria-label="下个月"]'),
    ]) {
      expect(nav.attributes("data-variant")).toBe("plain");
      expect(nav.attributes("data-size")).toBe("sm");
    }
  });

  it("翻月方向在 DOM 补丁后、绘制前写：onUpdated 里标 data-turn", () => {
    // Vue 没有 layout effect；post watcher 可能排在同一批任务末尾。
    // onUpdated 在补丁完成、浏览器绘制前同步调用，和参考 useLayoutEffect 同相位。
    expect(calendarSource).toMatch(
      /onUpdated\(\(\) => \{[\s\S]*?grid\.dataset\.turn = forward/,
    );
    expect(calendarSource).not.toMatch(/watch\(\s*month,/);
  });
});

describe("Calendar · 选一段", () => {
  const range = (props: Record<string, unknown> = {}) =>
    October({ range: true, ...props });

  it("网格标成可以多选；没选时一格都不带 aria-selected", () => {
    const wrapper = range();
    expect(wrapper.get('[role="grid"]').attributes("aria-multiselectable")).toBe("true");
    expect(selected(wrapper)).toEqual([]);
  });

  it("有值时：两端是实心的块，中间是连着的浅带，都带 aria-selected", () => {
    const wrapper = range({ defaultValue: ["2026-10-13", "2026-10-16"] });
    expect(selected(wrapper)).toEqual(["2026-10-13", "2026-10-14", "2026-10-15", "2026-10-16"]);
    expect(day(wrapper, "2026-10-13").attributes("data-range-start")).toBeDefined();
    expect(day(wrapper, "2026-10-16").attributes("data-range-end")).toBeDefined();
    expect(day(wrapper, "2026-10-13").classes()).toContain("is-endpoint");
    expect(day(wrapper, "2026-10-14").attributes("data-in-range")).toBeDefined();
    expect(day(wrapper, "2026-10-14").classes()).not.toContain("is-endpoint");
    expect(day(wrapper, "2026-10-17").attributes("data-in-range")).toBeUndefined();
  });

  it("两端的名称后面带「起始日」「结束日」；可以换", async () => {
    const wrapper = range({ defaultValue: ["2026-10-13", "2026-10-16"] });
    expect(day(wrapper, "2026-10-13").attributes("aria-label")).toBe("2026年10月13日星期二，起始日");
    expect(day(wrapper, "2026-10-16").attributes("aria-label")).toBe("2026年10月16日星期五，结束日");
    expect(day(wrapper, "2026-10-14").attributes("aria-label")).toBe("2026年10月14日星期三");

    await wrapper.setProps({ startLabel: "出发", endLabel: "返回" });
    expect(day(wrapper, "2026-10-13").attributes("aria-label")).toBe("2026年10月13日星期二，出发");
    expect(day(wrapper, "2026-10-16").attributes("aria-label")).toBe("2026年10月16日星期五，返回");
  });

  it("点两下选完：第一下不通知，第二下才通知", async () => {
    const wrapper = range();
    await day(wrapper, "2026-10-13").trigger("click");
    expect(wrapper.emitted("change")).toBeUndefined();
    expect(day(wrapper, "2026-10-13").attributes("data-range-start")).toBeDefined();
    expect(selected(wrapper)).toEqual(["2026-10-13"]);

    await day(wrapper, "2026-10-16").trigger("click");
    expect(wrapper.emitted("change")?.at(-1)).toEqual([["2026-10-13", "2026-10-16"]]);
    expect(selected(wrapper)).toHaveLength(4);
  });

  it("同一段再确认一次：仍然发 change（DateRangePicker 靠它关面板），画面不抖", async () => {
    const wrapper = range({ defaultValue: ["2026-10-13", "2026-10-16"] });
    await day(wrapper, "2026-10-13").trigger("click");
    await day(wrapper, "2026-10-16").trigger("click");
    expect(wrapper.emitted("change")).toHaveLength(1);

    // 重开面板再点同样两天：参考每次都是新数组，不会按内容去重
    await day(wrapper, "2026-10-13").trigger("click");
    await day(wrapper, "2026-10-16").trigger("click");
    expect(wrapper.emitted("change")).toHaveLength(2);
    expect(wrapper.emitted("change")?.at(-1)).toEqual([["2026-10-13", "2026-10-16"]]);
    expect(selected(wrapper)).toEqual(["2026-10-13", "2026-10-14", "2026-10-15", "2026-10-16"]);
    expect(wrapper.find("[data-preview]").exists()).toBe(false);
  });

  it("后点的那天更早：自动排成先后", async () => {
    const wrapper = range();
    await day(wrapper, "2026-10-16").trigger("click");
    await day(wrapper, "2026-10-13").trigger("click");
    expect(wrapper.emitted("change")?.at(-1)).toEqual([["2026-10-13", "2026-10-16"]]);
    expect(day(wrapper, "2026-10-13").attributes("data-range-start")).toBeDefined();
    expect(day(wrapper, "2026-10-16").attributes("data-range-end")).toBeDefined();
  });

  it("同一天点两下：只有一天的一段，既是起始也是结束", async () => {
    const wrapper = range();
    await day(wrapper, "2026-10-13").trigger("click");
    await day(wrapper, "2026-10-13").trigger("click");
    expect(wrapper.emitted("change")?.at(-1)).toEqual([["2026-10-13", "2026-10-13"]]);
    expect(day(wrapper, "2026-10-13").attributes("aria-label")).toBe("2026年10月13日星期二，起始日，结束日");
  });

  it("选完之后再点是重新开始：原来那一段先让开", async () => {
    const wrapper = range({ defaultValue: ["2026-10-13", "2026-10-16"] });
    await day(wrapper, "2026-10-20").trigger("click");
    expect(wrapper.emitted("change")).toBeUndefined();
    expect(selected(wrapper)).toEqual(["2026-10-20"]);
    expect(day(wrapper, "2026-10-14").attributes("data-in-range")).toBeUndefined();

    await day(wrapper, "2026-10-22").trigger("click");
    expect(wrapper.emitted("change")?.at(-1)).toEqual([["2026-10-20", "2026-10-22"]]);
  });

  it("起始日定了之后：到指针所在那天之间是预览带；指针离开网格就收回来", async () => {
    const wrapper = range();
    await day(wrapper, "2026-10-13").trigger("click");

    await day(wrapper, "2026-10-16").trigger("pointerenter");
    expect(day(wrapper, "2026-10-14").attributes("data-preview")).toBeDefined();
    expect(day(wrapper, "2026-10-16").attributes("data-preview")).toBeDefined();
    expect(day(wrapper, "2026-10-17").attributes("data-preview")).toBeUndefined();
    expect(day(wrapper, "2026-10-13").attributes("data-preview")).toBeUndefined();

    await day(wrapper, "2026-10-08").trigger("pointerenter");
    expect(day(wrapper, "2026-10-10").attributes("data-preview")).toBeDefined();
    expect(day(wrapper, "2026-10-14").attributes("data-preview")).toBeUndefined();

    await wrapper.get("tbody").trigger("pointerleave");
    expect(wrapper.find("[data-preview]").exists()).toBe(false);
  });

  it("没定起始日的时候，指针划过不出预览", async () => {
    const wrapper = range({ defaultValue: ["2026-10-13", "2026-10-16"] });
    await day(wrapper, "2026-10-22").trigger("pointerenter");
    expect(wrapper.find("[data-preview]").exists()).toBe(false);
  });

  it("键盘：回车定起始日，方向键走，预览跟着键盘，回车定结束日", async () => {
    const wrapper = range();
    await day(wrapper, TODAY).trigger("click");
    expect(day(wrapper, TODAY).attributes("data-range-start")).toBeDefined();

    await press(wrapper, "ArrowDown");
    await press(wrapper, "ArrowRight");
    expect(document.activeElement).toBe(day(wrapper, "2026-10-17").element);
    expect(day(wrapper, "2026-10-12").attributes("data-preview")).toBeDefined();
    expect(day(wrapper, "2026-10-17").attributes("data-preview")).toBeDefined();

    // 焦点已经在结束日上；按钮原生行为会把回车换成一次点击
    await day(wrapper, "2026-10-17").trigger("click");
    expect(wrapper.emitted("change")?.at(-1)).toEqual([["2026-10-09", "2026-10-17"]]);
    expect(wrapper.find("[data-preview]").exists()).toBe(false);
  });

  it("起始日定了之后按 Esc：取消这一次，回到原来的那一段", async () => {
    const wrapper = range({ defaultValue: ["2026-10-13", "2026-10-16"] });
    await day(wrapper, "2026-10-20").trigger("click");
    expect(selected(wrapper)).toEqual(["2026-10-20"]);

    await press(wrapper, "Escape");
    expect(selected(wrapper)).toHaveLength(4);
    expect(day(wrapper, "2026-10-13").attributes("data-range-start")).toBeDefined();
    expect(wrapper.emitted("change")).toBeUndefined();
  });

  it("起始日定了之后有一句给读屏的提示，选完就没了", async () => {
    const wrapper = range();
    const status = () => wrapper.get(".ef-calendar__status");
    expect(status().text()).toBe("");
    await day(wrapper, "2026-10-13").trigger("click");
    expect(status().text()).toBe("2026年10月13日星期二，起始日。再选结束日");
    await day(wrapper, "2026-10-16").trigger("click");
    expect(status().text()).toBe("");
  });

  it("两端必须是可选的日子；不可选的日子可以被夹在中间", async () => {
    const wrapper = range({
      isDateDisabled: (date: string) => ["2026-10-10", "2026-10-11"].includes(date),
    });
    await day(wrapper, "2026-10-10").trigger("click");
    expect(wrapper.find("[data-range-start]").exists()).toBe(false);

    await day(wrapper, TODAY).trigger("click");
    await day(wrapper, "2026-10-11").trigger("click");
    expect(wrapper.emitted("change")).toBeUndefined();

    await day(wrapper, "2026-10-12").trigger("click");
    expect(wrapper.emitted("change")?.at(-1)).toEqual([["2026-10-09", "2026-10-12"]]);
    expect(day(wrapper, "2026-10-10").attributes("data-in-range")).toBeDefined();
    expect(day(wrapper, "2026-10-10").classes()).toContain("is-disabled");
    expect(day(wrapper, "2026-10-10").element.closest("[role=gridcell]")?.getAttribute("aria-selected")).toBe("true");
  });

  it("跨月：定了起始日，翻到下个月再定结束日", async () => {
    const wrapper = range();
    await day(wrapper, "2026-10-28").trigger("click");
    await wrapper.get('button[aria-label="下个月"]').trigger("click");
    expect(title(wrapper).text()).toBe("2026年11月");
    await day(wrapper, "2026-11-05").trigger("click");
    expect(wrapper.emitted("change")?.at(-1)).toEqual([["2026-10-28", "2026-11-05"]]);
    expect(title(wrapper).text()).toBe("2026年11月");
  });

  it("已选端点后来变得不可选：仍是实心端点，不画删除线和禁止光标", () => {
    // 受控值落在 min 之前，或选完后 min/max 收紧：端点分支优先于 disabled
    const wrapper = range({ defaultValue: ["2026-10-01", "2026-10-05"], min: "2026-10-05" });
    const start = day(wrapper, "2026-10-01");
    expect(start.classes()).toContain("is-endpoint");
    expect(start.classes()).toContain("is-disabled");
    expect(start.attributes("aria-disabled")).toBe("true");
    expect(start.attributes("data-range-start")).toBeDefined();
  });

  it("样式契约：端点压过 disabled，不划掉数字也不给禁止光标", () => {
    expect(calendarSource).toMatch(
      /\.ef-calendar__day\.is-endpoint\.is-disabled\s*\{[^}]*text-decoration:\s*none;[^}]*cursor:\s*default;/,
    );
    // 普通禁用格仍有删除线，参考只在非端点分支挂
    expect(calendarSource).toMatch(
      /\.ef-calendar__day\.is-disabled\s*\{[^}]*text-decoration:\s*line-through;/,
    );
  });

  it("停靠点：有值时是起始日", () => {
    const wrapper = range({ defaultValue: ["2026-10-13", "2026-10-16"] });
    expect(tabStops(wrapper)[0]!.attributes("data-date")).toBe("2026-10-13");
  });

  it("受控：外面换值，月历跟过去；清空后一段都不选", async () => {
    const wrapper = range({ modelValue: ["2026-10-13", "2026-10-16"] });
    await wrapper.setProps({ modelValue: ["2026-12-01", "2026-12-03"] });
    await flush();
    expect(title(wrapper).text()).toBe("2026年12月");
    expect(day(wrapper, "2026-12-02").attributes("data-in-range")).toBeDefined();

    await wrapper.setProps({ modelValue: null });
    await flush();
    expect(selected(wrapper)).toEqual([]);
  });

  it("受控：外面每次渲染都给一个新数组，翻过去的月份不会被拽回来", async () => {
    const wrapper = range();
    await day(wrapper, "2026-10-13").trigger("click");
    await day(wrapper, "2026-10-16").trigger("click");
    await wrapper.get('button[aria-label="下个月"]').trigger("click");
    await wrapper.setProps({ modelValue: ["2026-10-13", "2026-10-16"] });
    await flush();
    expect(title(wrapper).text()).toBe("2026年11月");
  });
});
