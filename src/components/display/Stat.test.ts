/*
 * Stat 的行为测试：渲染顺序、// 对读屏隐藏、数字排版、增量两种走法、尺寸、晚到插槽。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";
import Stat from "./Stat.vue";
/* css: false 时样式不进 DOM，直接锁定 SFC 里的排版声明 */
import source from "./Stat.vue?raw";

describe("Stat", () => {
  it("按微标 → 数字 → 单位渲染，// 对读屏隐藏", () => {
    const wrapper = mount(Stat, {
      props: { label: "TOTAL", value: "1,280", unit: "件" },
    });

    expect(wrapper.text()).toContain("TOTAL");
    expect(wrapper.text()).toContain("1,280");
    expect(wrapper.text()).toContain("件");
    const marker = wrapper.get(".ef-stat__label span");
    expect(marker.text()).toBe("//");
    expect(marker.attributes("aria-hidden")).toBe("true");
  });

  it("数字和微标用技术字体与等宽数字", () => {
    const wrapper = mount(Stat, {
      props: { label: "SAMPLE 01", value: "1,280" },
    });
    expect(wrapper.get(".ef-stat").attributes("data-size")).toBe("md");
    expect(source).toMatch(/\.ef-stat__value\s*\{[^}]*font-family:\s*var\(--ef-font-tech\)/);
    expect(source).toMatch(/\.ef-stat__value\s*\{[^}]*@include tabular/);
    expect(source).toMatch(/\.ef-stat__label\s*\{[^}]*@include tabular/);
  });

  it("增量默认渲染为增益签", () => {
    const wrapper = mount(Stat, {
      props: { label: "TOTAL", value: "1,280", delta: "+6%" },
    });
    const tag = wrapper.get(".ef-tag");
    expect(tag.attributes("data-variant")).toBe("gain");
    expect(tag.attributes("data-trend")).toBe("up");
    expect(tag.text()).toBe("+6%");
  });

  it("下降渲染为危险色文字，不是增益签", () => {
    const wrapper = mount(Stat, {
      props: { label: "TOTAL", value: "1,280", delta: "−2%", trend: "down" },
    });
    expect(wrapper.find(".ef-tag").exists()).toBe(false);
    const delta = wrapper.get(".ef-stat__delta-down");
    expect(delta.text()).toBe("−2%");
    expect(delta.attributes("data-trend")).toBe("down");
    expect(source).toMatch(/\.ef-stat__delta-down\s*\{[^}]*line-height:\s*1\.4/);
  });

  it("lg 用更大的字阶", () => {
    const wrapper = mount(Stat, {
      props: { label: "TOTAL", value: "96", size: "lg" },
    });
    expect(wrapper.get(".ef-stat").attributes("data-size")).toBe("lg");
    expect(source).toMatch(
      /\.ef-stat\[data-size="lg"\] \.ef-stat__value\s*\{[^}]*font-size:\s*var\(--ef-text-5xl\)/,
    );
  });

  it("value 槽优先于属性，可以放滚动数字", () => {
    const wrapper = mount(Stat, {
      props: { label: "TOTAL", value: "忽略" },
      slots: { value: () => "128" },
    });
    expect(wrapper.get(".ef-stat__value").text()).toBe("128");
  });

  it("unit / delta 插槽晚到时也能出现", async () => {
    const show = ref(false);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            Stat,
            { label: "TOTAL", value: "1,280" },
            show.value ? { unit: () => "件", delta: () => "+6%" } : {},
          );
      },
    });
    const wrapper = mount(Host);

    expect(wrapper.get(".ef-stat__unit").text()).toBe("");
    expect(wrapper.get(".ef-tag").text()).toBe("");

    show.value = true;
    await nextTick();

    expect(wrapper.get(".ef-stat__unit").text()).toBe("件");
    expect(wrapper.get(".ef-tag").text()).toBe("+6%");
  });

  it("null 的 unit / delta 只留下空容器，由 :empty 收掉", () => {
    const wrapper = mount(Stat, {
      props: { label: "TOTAL", value: "1", unit: null, delta: null },
    });
    expect(wrapper.get(".ef-stat__unit").text()).toBe("");
    expect(wrapper.get(".ef-tag").text()).toBe("");
    expect(source).toMatch(/\.ef-stat__unit:empty/);
    expect(source).toMatch(/\.ef-tag:empty/);
  });
});
