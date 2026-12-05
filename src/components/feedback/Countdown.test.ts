/*
 * Countdown 的行为测试：天数、每秒更新、紧迫态、到期、静态截止说明与清理；
 * 另锁定调用方 data-state 不可覆盖、expire 的 DOM 时机、公开 Props 与样式特异性。
 */
import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Countdown from "./Countdown.vue";
import type { CountdownProps } from "./Countdown.vue";
import countdownSource from "./Countdown.vue?raw";

const NOW = new Date("2026-10-08T00:00:00Z").getTime();
const SECOND = 1000;
const HOUR = 3600 * SECOND;
const DAY = 24 * HOUR;

async function tick(ms: number) {
  vi.advanceTimersByTime(ms);
  await nextTick();
}

describe("Countdown", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("超过一天时带天数，充裕态", () => {
    const wrapper = mount(Countdown, {
      props: { to: NOW + 3 * DAY + 4 * HOUR + 12 * 60 * SECOND + 9 * SECOND },
    });
    expect(wrapper.find('[role="timer"]').text()).toBe("3天 04:12:09");
    expect(wrapper.attributes("data-state")).toBe("ample");
    expect(wrapper.text()).not.toContain("!");
  });

  it("每秒更新", async () => {
    const wrapper = mount(Countdown, { props: { to: NOW + 2 * DAY } });
    expect(wrapper.find('[role="timer"]').text()).toBe("2天 00:00:00");

    await tick(SECOND);
    expect(wrapper.find('[role="timer"]').text()).toBe("1天 23:59:59");
  });

  it("不到一天时不带天数，并进入紧迫态、多一个 ! 记号", () => {
    const wrapper = mount(Countdown, { props: { to: NOW + 2 * HOUR + 30 * SECOND } });
    expect(wrapper.find('[role="timer"]').text()).toBe("02:00:30");
    expect(wrapper.attributes("data-state")).toBe("urgent");
    const mark = wrapper.find('[aria-hidden="true"]');
    expect(mark.text()).toBe("!");
  });

  it("urgentWithin 调整紧迫的门槛", async () => {
    const wrapper = mount(Countdown, {
      props: { to: NOW + 2 * HOUR, urgentWithin: HOUR },
    });
    expect(wrapper.attributes("data-state")).toBe("ample");

    await tick(HOUR);
    expect(wrapper.attributes("data-state")).toBe("urgent");
  });

  it("到期时显示到期文字、抛出一次 expire 并停表", async () => {
    const wrapper = mount(Countdown, {
      props: { to: NOW + 3 * SECOND, expiredLabel: "已截止" },
    });
    await tick(2 * SECOND);
    expect(wrapper.find('[role="timer"]').text()).toBe("00:00:01");
    expect(wrapper.emitted("expire")).toBeUndefined();

    await tick(SECOND);
    expect(wrapper.find('[role="timer"]').text()).toBe("已截止");
    expect(wrapper.attributes("data-state")).toBe("expired");
    expect(wrapper.emitted("expire")).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(0);

    await tick(10 * SECOND);
    expect(wrapper.emitted("expire")).toHaveLength(1);
  });

  it("挂载时就已过期：直接显示到期文字，不抛出 expire", () => {
    const wrapper = mount(Countdown, { props: { to: NOW - SECOND } });
    expect(wrapper.find('[role="timer"]').text()).toBe("已结束");
    expect(wrapper.emitted("expire")).toBeUndefined();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("不每秒播报，并给读屏一个静态的截止时间", () => {
    const wrapper = mount(Countdown, { props: { to: NOW + DAY } });
    expect(wrapper.find('[role="timer"]').attributes("aria-live")).toBe("off");
    expect(wrapper.find("time").attributes("datetime")).toBe(new Date(NOW + DAY).toISOString());
    expect(wrapper.find(".ef-countdown__deadline").exists()).toBe(true);
  });

  it("自定义截止说明用插槽", () => {
    const wrapper = mount(Countdown, {
      props: { to: NOW + DAY },
      slots: { deadline: "UTC 交付窗口前有效" },
    });
    expect(wrapper.find(".ef-countdown__deadline").text()).toBe("UTC 交付窗口前有效");
    expect(wrapper.find("time").exists()).toBe(false);
  });

  it("deadlineLabel 传 null 时回退到默认截止说明", () => {
    const wrapper = mount(Countdown, {
      props: { to: NOW + DAY, deadlineLabel: null },
    });
    expect(wrapper.find(".ef-countdown__deadline").text()).toContain("截止");
    expect(wrapper.find("time").exists()).toBe(true);
  });

  it("到期文字可以用 expired 插槽放富内容", () => {
    const wrapper = mount(Countdown, {
      props: { to: NOW - SECOND },
      slots: { expired: "<strong>已归档</strong>" },
    });
    expect(wrapper.find('[role="timer"] strong').text()).toBe("已归档");
    expect(wrapper.find('[role="timer"]').text()).toBe("已归档");
  });

  it("调用方传 data-state 不会覆盖内部状态，其余属性照常透传", () => {
    const wrapper = mount(Countdown, {
      props: { to: NOW + 2 * HOUR },
      attrs: {
        "data-state": "foo",
        "data-testid": "countdown",
        "aria-label": "剩余时间",
        class: "h-10 px-6",
      },
    });
    /* 参考先展开 props、后写 data-state：内部状态永远最后落盘 */
    expect(wrapper.attributes("data-state")).toBe("urgent");
    expect(wrapper.attributes("data-testid")).toBe("countdown");
    expect(wrapper.attributes("aria-label")).toBe("剩余时间");
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(["ef-countdown", "ef-countdown--md", "h-10", "px-6"]),
    );
  });

  it("expire 触发时 DOM 已经切到到期状态", async () => {
    let stateInHandler: string | undefined;
    const wrapper = mount(Countdown, {
      props: { to: NOW + SECOND },
      attrs: { onExpire: () => (stateInHandler = wrapper.attributes("data-state")) },
    });
    await tick(SECOND);
    expect(wrapper.emitted("expire")).toHaveLength(1);
    /* watch 用 flush:"post"：处理器读到的必须是 patch 之后的 expired */
    expect(stateInHandler).toBe("expired");
  });

  it("公开 Props 类型包含 onExpire", () => {
    /* 参考的 CountdownProps 直接带 onExpire；漏掉时这一句无法通过类型检查。 */
    const props = {
      to: NOW + DAY,
      onExpire: () => {},
    } satisfies CountdownProps;
    expect(props.to).toBe(NOW + DAY);
  });

  it("默认样式用 :where 降特异性，原生宿主固定行高", () => {
    // scoped 样式在 jsdom 里不注入，直接检查源文件里的选择器写法。
    expect(countdownSource).toContain(":where(.ef-countdown)");
    expect(countdownSource).toContain(":where(.ef-countdown--md)");
    expect(countdownSource).toContain(':where(.ef-countdown[data-state="urgent"])');
    /* 原生入口的宿主行高：不写会让 sm 胶囊在 flex 里变成 24px */
    expect(countdownSource).toContain("\nef-countdown {\n  line-height: 1;");
  });

  it("尺寸写成类名", async () => {
    const wrapper = mount(Countdown, { props: { to: NOW + DAY } });
    expect(wrapper.classes()).toContain("ef-countdown--md");

    await wrapper.setProps({ size: "sm" });
    expect(wrapper.classes()).toContain("ef-countdown--sm");
  });

  it("卸载时清掉定时器", () => {
    const wrapper = mount(Countdown, { props: { to: NOW + DAY } });
    expect(vi.getTimerCount()).toBe(1);
    wrapper.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("截止时间无法解析时按已过期处理", () => {
    const wrapper = mount(Countdown, { props: { to: "不是日期" } });
    expect(wrapper.find('[role="timer"]').text()).toBe("已结束");
    expect(wrapper.find("time").exists()).toBe(false);
  });
});
