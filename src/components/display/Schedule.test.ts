/*
 * Schedule 的行为测试：轨道、条目的位置与裁切、日期锚、今天、状态、链接与横向滚动。
 * 重叠条目在 jsdom 里量不到像素，这里核对它们确实落在相交的列上。
 */
import { enableAutoUnmount, mount, type VueWrapper } from "@vue/test-utils";
import { defineComponent, h, nextTick, type Component } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import Schedule from "./Schedule.vue";
import ScheduleTrack from "./ScheduleTrack.vue";
import ScheduleItem from "./ScheduleItem.vue";

enableAutoUnmount(afterEach);

type ItemOptions = {
  start: string;
  end: string;
  title: string;
  type?: string;
  variant?: "banner" | "system";
  href?: string;
  as?: string | Component;
  media?: boolean;
};

function item(options: ItemOptions) {
  return h(
    ScheduleItem,
    {
      start: options.start,
      end: options.end,
      title: options.title,
      type: options.type,
      variant: options.variant,
      href: options.href,
      as: options.as,
    },
    options.media ? { media: () => h("img", { alt: "", "data-testid": "media" }) } : undefined,
  );
}

function October(
  props: Record<string, unknown> = {},
  children?: () => unknown,
) {
  return mount(Schedule, {
    props: {
      label: "十月排期",
      start: "2026-10-01",
      end: "2026-10-31",
      ...props,
    },
    slots: {
      default: () =>
        children?.() ?? [
          h(ScheduleTrack, { label: "活动" }, () => [
            item({ start: "2026-10-03", end: "2026-10-12", title: "管廊北段测绘", type: "限时" }),
            item({ start: "2026-10-10", end: "2026-10-20", title: "南岸补给周", href: "#supply" }),
          ]),
          h(ScheduleTrack, { label: "系统" }, () => [
            item({ start: "2026-10-01", end: "2026-10-31", title: "每日签到", variant: "system" }),
          ]),
        ],
    },
    attachTo: document.body,
  });
}

const itemByName = (wrapper: VueWrapper, name: string) =>
  wrapper.findAll("li").find((li) => li.text().includes(name))!;

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Schedule", () => {
  it("是一个有名称的分组；每条轨是一个以类目命名的区域，里面是列表", () => {
    const wrapper = October();
    expect(wrapper.get('[role="group"]').attributes("aria-label")).toBe("十月排期");
    const track = wrapper.get('section[aria-label="活动"]');
    expect(track.findAll("li")).toHaveLength(2);
    expect(wrapper.get('section[aria-label="系统"]').findAll("li")).toHaveLength(1);
  });

  it("条目的位置由起止日算出来：从起始日那一列到结束日的下一列", () => {
    const wrapper = October();
    expect(itemByName(wrapper, "管廊北段测绘").element.style.gridColumn).toBe("3 / 13");
    expect(itemByName(wrapper, "南岸补给周").element.style.gridColumn).toBe("10 / 21");
    expect(itemByName(wrapper, "每日签到").element.style.gridColumn).toBe("1 / 32");
  });

  it("一共几天、一天多宽写成变量，交给网格", () => {
    const wrapper = October({ dayWidth: 40 });
    expect(wrapper.element.style.getPropertyValue("--schedule-days")).toBe("31");
    expect(wrapper.element.style.getPropertyValue("--schedule-day")).toBe("40px");
  });

  it("位置读不出来：每个条目的名称后面有一句隐藏的起止日期", () => {
    const wrapper = October();
    expect(itemByName(wrapper, "管廊北段测绘").get(".ef-schedule-item__describe").text()).toBe("，10月3日至10月12日");

    const oneDay = October(
      { label: "一天", start: "2026-10-01", end: "2026-10-07" },
      () => [
        h(ScheduleTrack, { label: "检修" }, () => [
          item({ start: "2026-10-05", end: "2026-10-05", title: "换滤芯" }),
        ]),
      ],
    );
    expect(itemByName(oneDay, "换滤芯").get(".ef-schedule-item__describe").text()).toBe("，10月5日");
  });

  it("超出范围的条目被裁到范围内，隐藏的日期仍然是真的；整个在范围外的不画", () => {
    const wrapper = October({ label: "第二周", start: "2026-10-05", end: "2026-10-11" }, () => [
      h(ScheduleTrack, { label: "活动" }, () => [
        item({ start: "2026-10-01", end: "2026-10-07", title: "早就开始了" }),
        item({ start: "2026-10-10", end: "2026-10-20", title: "还没结束" }),
        item({ start: "2026-09-01", end: "2026-09-30", title: "上个月的" }),
        item({ start: "2026-10-12", end: "2026-10-13", title: "下周的" }),
      ]),
    ]);

    const early = itemByName(wrapper, "早就开始了");
    expect(early.element.style.gridColumn).toBe("1 / 4");
    expect(early.attributes("data-clipped-start")).toBeDefined();
    expect(early.get(".ef-schedule-item__describe").text()).toContain("10月1日");

    const late = itemByName(wrapper, "还没结束");
    expect(late.element.style.gridColumn).toBe("6 / 8");
    expect(late.attributes("data-clipped-end")).toBeDefined();
    expect(wrapper.text()).not.toContain("上个月的");
    expect(wrapper.text()).not.toContain("下周的");
  });

  it("日期锚默认是第一天和每个月的 1 号，写成 MM.DD；轴对读屏隐藏", () => {
    const wrapper = October({ label: "跨月", start: "2026-10-20", end: "2026-11-10" }, () => []);
    const anchors = wrapper.findAll("[data-anchor]");
    expect(anchors.map((anchor) => anchor.text())).toEqual(["10.20", "11.01"]);
    expect(anchors[0]!.attributes("data-marked")).toBeDefined();
    expect(anchors[0]!.element.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it("anchors 自己指定日期锚", () => {
    const wrapper = October(
      { anchors: ["2026-10-03", "2026-10-10", "2026-10-24"] },
      () => [],
    );
    expect(wrapper.findAll("[data-anchor]").map((anchor) => anchor.text())).toEqual([
      "10.03", "10.10", "10.24",
    ]);
  });

  it("today 在范围里才画那条竖线", async () => {
    const wrapper = October();
    expect(wrapper.find("[data-today]").exists()).toBe(false);

    await wrapper.setProps({ today: "2026-10-09" });
    const line = wrapper.get("[data-today]");
    expect((line.element as HTMLElement).style.gridColumn).toBe("9");
    expect(line.element.closest('[aria-hidden="true"]')).not.toBeNull();

    await wrapper.setProps({ today: "2026-11-02" });
    expect(wrapper.find("[data-today]").exists()).toBe(false);
  });

  it("两种条目：活动有名称块和类型标签，系统类是炭灰底不带标签", () => {
    const wrapper = October();
    const banner = itemByName(wrapper, "管廊北段测绘");
    expect(banner.attributes("data-variant")).toBe("banner");
    expect(banner.get(".ef-schedule-item__type").text()).toBe("限时");
    expect(banner.get(".ef-schedule-item__type").attributes("data-variant")).toBe("outline");

    const system = itemByName(wrapper, "每日签到");
    expect(system.attributes("data-variant")).toBe("system");
    expect(system.find(".ef-schedule-item__bar").exists()).toBe(true);
    expect(system.find(".ef-schedule-item__dash").exists()).toBe(true);
  });

  it("时间重叠的条目落在相交的列上，排在同一个列表里", () => {
    const wrapper = October({ start: "2026-10-05", end: "2026-10-18" }, () => [
      h(ScheduleTrack, { label: "测绘" }, () => [
        item({ start: "2026-10-05", end: "2026-10-10", title: "北段" }),
        item({ start: "2026-10-08", end: "2026-10-14", title: "中段" }),
        item({ start: "2026-10-09", end: "2026-10-11", title: "复核" }),
        item({ start: "2026-10-12", end: "2026-10-18", title: "南段" }),
      ]),
    ]);
    const north = itemByName(wrapper, "北段");
    const middle = itemByName(wrapper, "中段");
    const review = itemByName(wrapper, "复核");
    expect(north.element.style.gridColumn).toBe("1 / 7");
    expect(middle.element.style.gridColumn).toBe("4 / 11");
    expect(review.element.style.gridColumn).toBe("5 / 8");
    // 三段都从不同的列开始，但范围相交；CSS grid 的 dense 会把它们错到下一行
    expect(wrapper.findAll("li")).toHaveLength(4);
  });

  it("media 垫在条目下面，是装饰", () => {
    const wrapper = October({ label: "一周", start: "2026-10-05", end: "2026-10-11" }, () => [
      h(ScheduleTrack, { label: "活动" }, () => [
        item({ start: "2026-10-05", end: "2026-10-08", title: "测绘", media: true }),
      ]),
    ]);
    expect(wrapper.get('[data-testid="media"]').element.parentElement?.getAttribute("aria-hidden")).toBe("true");
  });

  it("传 href：名称是链接；as 交给路由库的链接组件", () => {
    const RouterLink = defineComponent({
      props: { href: { type: String, default: undefined } },
      setup(props, { slots }) {
        return () => h("a", { href: props.href }, slots.default?.());
      },
    });
    const wrapper = October({ label: "一周", start: "2026-10-05", end: "2026-10-11" }, () => [
      h(ScheduleTrack, { label: "活动" }, () => [
        item({ start: "2026-10-05", end: "2026-10-08", title: "测绘", href: "#survey" }),
        item({ start: "2026-10-09", end: "2026-10-10", title: "补给", href: "/app/supply", as: RouterLink }),
      ]),
    ]);
    expect(itemByName(wrapper, "测绘").get("a").attributes("href")).toBe("#survey");
    expect(itemByName(wrapper, "补给").get("a").attributes("href")).toBe("/app/supply");
  });

  it("类目竖轨是装饰：名称在这条轨的可访问名称里", () => {
    const wrapper = October();
    const track = wrapper.get('section[aria-label="活动"]');
    const rail = track.get(".ef-schedule-track__rail");
    expect(rail.attributes("aria-hidden")).toBe("true");
    expect(rail.text()).toContain("活动");
  });

  it("不溢出时不占 Tab 停靠点；横向溢出时是一个有名称、能聚焦的区域", async () => {
    const normal = October();
    expect(normal.element.hasAttribute("tabindex")).toBe(false);

    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(1040);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(320);
    const scrolling = October();
    await nextTick(); // 量完宽度后要等一帧，role / tabindex 才落到 DOM 上
    expect(scrolling.element.getAttribute("role")).toBe("region");
    expect(scrolling.element.getAttribute("aria-label")).toBe("十月排期");
    expect(scrolling.element.getAttribute("tabindex")).toBe("0");
    expect(scrolling.element.hasAttribute("data-overflowing")).toBe(true);
    expect(scrolling.find('[role="group"][aria-label="十月排期"]').exists()).toBe(false);
  });

  it("部件放在外面会报错", () => {
    expect(() => mount(ScheduleTrack, { props: { label: "活动" } })).toThrow(/Schedule/);
    expect(() =>
      mount(ScheduleItem, { props: { start: "2026-10-01", end: "2026-10-02", title: "孤立" } }),
    ).toThrow(/Schedule/);
  });
});
