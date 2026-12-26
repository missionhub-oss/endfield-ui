/*
 * EntryCard 的行为测试：标题链接、select 的触发条件、静态卡与原生属性落点。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import EntryCard from "./EntryCard.vue";

describe("EntryCard", () => {
  it("标题是链接，原生属性落在整张卡上", () => {
    const wrapper = mount(EntryCard, {
      props: { href: "#entry", title: "测绘记录", tone: "gain", level: 4 },
      attrs: { id: "entry-7", "data-status": "done" },
      slots: { tags: "已完成", footer: "北岭" },
    });

    expect(wrapper.element.tagName).toBe("ARTICLE");
    expect(wrapper.attributes()).toMatchObject({
      id: "entry-7",
      "data-status": "done",
      "data-tone": "gain",
    });
    expect(wrapper.get("h4 a").attributes("href")).toBe("#entry");
    expect(wrapper.get("h4 a").text()).toBe("测绘记录");
    expect(wrapper.findAll("a")).toHaveLength(1);
  });

  it("普通单击发出 select 并可拦下跳转，带修饰键时不发", async () => {
    let prevented = false;
    const wrapper = mount(EntryCard, {
      props: {
        href: "#entry",
        title: "测绘记录",
        onSelect: (event: MouseEvent) => {
          event.preventDefault();
          prevented = event.defaultPrevented;
        },
      },
    });

    await wrapper.get("a").trigger("click", { metaKey: true });
    await wrapper.get("a").trigger("click", { ctrlKey: true });
    expect(wrapper.emitted("select")).toBeUndefined();

    await wrapper.get("a").trigger("click");
    expect(wrapper.emitted("select")).toHaveLength(1);
    expect(prevented).toBe(true);
  });

  it("没有 href 时只是静态内容", () => {
    const wrapper = mount(EntryCard, { props: { title: "静态条目" } });
    expect(wrapper.find("a").exists()).toBe(false);
    expect(wrapper.get("h3").text()).toBe("静态条目");
    expect(wrapper.classes()).not.toContain("ef-entry-card--link");
  });
});
