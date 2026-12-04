/*
 * ScheduleTrack 的行为测试：竖轨结构、图标槽与 icon prop、原生属性，以及冻结样式契约。
 *
 * 竖轨必须放在 Schedule 里。sticky / z-index / 不透明底在 jsdom 里量不到
 * （css: false 时样式也不进 DOM），所以这些声明用 ?raw 直接锁在 SFC 上。
 */
import { enableAutoUnmount, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h } from "vue";
import Schedule from "./Schedule.vue";
import ScheduleTrack from "./ScheduleTrack.vue";
import { Crosshair } from "../../icons/Crosshair";
import source from "./ScheduleTrack.vue?raw";

enableAutoUnmount(afterEach);

/* 一条轨必须在排期里；范围固定成十月，测试只关心竖轨本身 */
function October(children: () => unknown) {
  return mount(Schedule, {
    props: { label: "十月排期", start: "2026-10-01", end: "2026-10-31" },
    slots: { default: children },
  });
}

const rail = (wrapper: VueWrapper, label: string) =>
  wrapper.get(`section[aria-label="${label}"] .ef-schedule-track__rail`);

describe("ScheduleTrack", () => {
  it("section 用 label 命名；竖轨对读屏隐藏，里面只有图标和竖排标签", () => {
    const wrapper = October(() => [h(ScheduleTrack, { label: "活动" })]);
    const section = wrapper.get('section[aria-label="活动"]');
    const railNode = rail(wrapper, "活动");

    expect(section.element.tagName).toBe("SECTION");
    expect(railNode.element.tagName).toBe("DIV");
    expect(railNode.attributes("aria-hidden")).toBe("true");
    expect(railNode.get(".ef-schedule-track__label").text()).toBe("活动");
    expect(section.find("ul.ef-schedule-track__items").exists()).toBe(true);
  });

  it("icon prop：组件画 svg，文本 / emoji 按文本渲染，不会漏成 section 属性", () => {
    const byProp = October(() => [h(ScheduleTrack, { label: "测绘", icon: Crosshair })]);
    expect(rail(byProp, "测绘").find("svg").exists()).toBe(true);
    // icon 是声明的 prop，不会漏成 section 上的无意义属性
    expect(byProp.get('section[aria-label="测绘"]').attributes("icon")).toBeUndefined();

    const byText = October(() => [h(ScheduleTrack, { label: "信号", icon: "◆" })]);
    const textIcon = rail(byText, "信号").get(".ef-schedule-track__icon");
    expect(textIcon.text()).toBe("◆");
    // 字符串不能交给 <component :is>，否则会变成同名自定义元素
    expect(textIcon.element.children).toHaveLength(0);
  });

  it("#icon 插槽优先；没有图标时只剩注释节点，空槽不占内容", () => {
    const bySlot = October(() => [
      h(ScheduleTrack, { label: "补给" }, { icon: () => "★" }),
    ]);
    expect(rail(bySlot, "补给").get(".ef-schedule-track__icon").text()).toBe("★");

    // 插槽和 prop 同时给时，插槽优先
    const both = October(() => [
      h(ScheduleTrack, { label: "双源", icon: Crosshair }, { icon: () => "★" }),
    ]);
    expect(rail(both, "双源").get(".ef-schedule-track__icon").text()).toBe("★");

    const none = October(() => [h(ScheduleTrack, { label: "系统" })]);
    const noneIcon = rail(none, "系统").get(".ef-schedule-track__icon").element;
    // Vue 的 v-if 占位是注释节点；注释不算图标内容
    const content = Array.from(noneIcon.childNodes).filter(
      (node) => node.nodeType !== Node.COMMENT_NODE,
    );
    expect(content).toHaveLength(0);
    expect(noneIcon.children).toHaveLength(0);
    expect(noneIcon.querySelector("svg")).toBeNull();
  });

  it("原生 section 属性透传：id、data-*、class、事件", async () => {
    const onClick = vi.fn();
    const wrapper = October(() => [
      h(ScheduleTrack, {
        label: "活动",
        id: "track-active",
        "data-testid": "track",
        class: "track-region",
        onClick,
      }),
    ]);
    const section = wrapper.get('[data-testid="track"]');

    expect(section.attributes("id")).toBe("track-active");
    expect(section.attributes("aria-label")).toBe("活动");
    expect(section.classes()).toContain("ef-schedule-track");
    expect(section.classes()).toContain("track-region");

    await section.trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("冻结样式：sticky 贴左、z-index 3、底不透明，默认反色走变量兜底", () => {
    expect(source).toMatch(/\.ef-schedule-track__rail\s*\{[^}]*position:\s*sticky/);
    expect(source).toMatch(/\.ef-schedule-track__rail\s*\{[^}]*left:\s*0/);
    expect(source).toMatch(/\.ef-schedule-track__rail\s*\{[^}]*z-index:\s*3/);
    expect(source).toMatch(
      /\.ef-schedule-track__rail\s*\{[^}]*background:\s*var\(--track-color,\s*var\(--ef-surface-inverse\)\)/,
    );
    expect(source).toMatch(
      /\.ef-schedule-track__rail\s*\{[^}]*color:\s*var\(--track-ink,\s*var\(--ef-ink-inverse\)\)/,
    );

    // 默认变量不写在元素上：使用方的 class 只有一个类也能盖过 scoped 选择器
    expect(source).not.toMatch(/\.ef-schedule-track\s*\{[^}]*--track-color:/);
    expect(source).not.toMatch(/\.ef-schedule-track\s*\{[^}]*--track-ink:/);
  });

  it("标签字距走 --ef-tracking-label，未定义时退回参考的 0.05em", () => {
    expect(source).toMatch(
      /\.ef-schedule-track__label\s*\{[^}]*letter-spacing:\s*var\(--ef-tracking-label,\s*0\.05em\)/,
    );
  });

  it("空图标槽用 :empty 收掉，文本图标不会被误收", () => {
    expect(source).toMatch(
      /\.ef-schedule-track__icon[\s\S]*?&:empty\s*\{[^}]*display:\s*none/,
    );
    expect(source).not.toMatch(/:has\(> \*\)/);
  });
});
