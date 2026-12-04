/*
 * Pagination 的行为测试：补零、边界禁用、受控/非受控、跳页输入。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Pagination from "./Pagination.vue";

const prev = (wrapper: ReturnType<typeof mount>) =>
  wrapper.get(".ef-pagination__prev");
const next = (wrapper: ReturnType<typeof mount>) =>
  wrapper.get(".ef-pagination__next");

describe("Pagination", () => {
  it("是一个名为“分页”的导航地标，页码补零", () => {
    const wrapper = mount(Pagination, { props: { pageCount: 12 } });
    const nav = wrapper.get("nav");
    expect(nav.attributes("aria-label")).toBe("分页");
    expect(nav.text()).toContain("01");
    expect(nav.text()).toContain("/ 12");
  });

  it("读屏听到的是一句完整的话，看得见的页码对它隐藏", () => {
    const wrapper = mount(Pagination, {
      props: { pageCount: 12, defaultPage: 3 },
    });
    const status = wrapper.get('[aria-live="polite"]');
    expect(status.text()).toBe("第 3 页，共 12 页");
    expect(wrapper.get(".ef-pagination__current").attributes("aria-hidden")).toBe(
      "true",
    );
    expect(wrapper.get(".ef-pagination__total").attributes("aria-hidden")).toBe(
      "true",
    );
  });

  it("非受控：点按钮翻页，并发出 update:page 与 change", async () => {
    const wrapper = mount(Pagination, { props: { pageCount: 3 } });

    await next(wrapper).trigger("click");
    expect(wrapper.text()).toContain("第 2 页，共 3 页");
    expect(wrapper.emitted("update:page")).toEqual([[2]]);
    expect(wrapper.emitted("change")).toEqual([[2]]);

    await prev(wrapper).trigger("click");
    expect(wrapper.text()).toContain("第 1 页，共 3 页");
    expect(wrapper.emitted("update:page")).toEqual([[2], [1]]);
  });

  it("到头时对应的按钮禁用；只有一页时两个都禁用", async () => {
    const wrapper = mount(Pagination, { props: { pageCount: 2 } });
    expect(prev(wrapper).attributes("disabled")).toBeDefined();
    expect(next(wrapper).attributes("disabled")).toBeUndefined();

    await next(wrapper).trigger("click");
    expect(next(wrapper).attributes("disabled")).toBeDefined();
    expect(prev(wrapper).attributes("disabled")).toBeUndefined();

    const single = mount(Pagination, { props: { pageCount: 1 } });
    expect(prev(single).attributes("disabled")).toBeDefined();
    expect(next(single).attributes("disabled")).toBeDefined();
  });

  it("受控：页码由外面决定，事件照发", async () => {
    const wrapper = mount(Pagination, {
      props: { pageCount: 9, page: 5 },
    });
    expect(wrapper.text()).toContain("05");

    await next(wrapper).trigger("click");
    expect(wrapper.emitted("update:page")).toEqual([[6]]);
    expect(wrapper.text()).toContain("05");

    await wrapper.setProps({ page: 6 });
    expect(wrapper.text()).toContain("06");
  });

  it("越界的页码被夹回范围内", () => {
    const wrapper = mount(Pagination, {
      props: { pageCount: 4, page: 99 },
    });
    expect(wrapper.text()).toContain("04");
    expect(next(wrapper).attributes("disabled")).toBeDefined();
  });

  it("提交当前显示页时，越界的内部值被归一化", async () => {
    const wrapper = mount(Pagination, {
      props: { pageCount: 4, defaultPage: 99, jump: true },
    });
    const input = wrapper.get("input");
    expect((input.element as HTMLInputElement).value).toBe("04");

    await input.setValue("4");
    await input.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("change")).toEqual([[4]]);

    // 总页数变大后停在 4，而不是退回原来的 99
    await wrapper.setProps({ pageCount: 200 });
    expect((input.element as HTMLInputElement).value).toBe("004");
  });

  it("受控越界时提交显示页也会通知父级", async () => {
    const wrapper = mount(Pagination, {
      props: { pageCount: 4, page: 99, jump: true },
    });
    const input = wrapper.get("input");

    await input.setValue("4");
    await input.trigger("blur");
    expect(wrapper.emitted("change")).toEqual([[4]]);
  });

  it("总页数上百时补零的位数跟着变", () => {
    const wrapper = mount(Pagination, {
      props: { pageCount: 128, defaultPage: 7 },
    });
    expect(wrapper.text()).toContain("007");
    expect(wrapper.text()).toContain("/ 128");
  });

  it("没有 jump 时没有输入框", () => {
    const wrapper = mount(Pagination, { props: { pageCount: 12 } });
    expect(wrapper.find("input").exists()).toBe(false);
  });

  it("jump：输入页码后回车跳页", async () => {
    const wrapper = mount(Pagination, {
      props: { pageCount: 12, jump: true },
    });
    const input = wrapper.get('input[aria-label="跳到第几页"]');
    expect((input.element as HTMLInputElement).value).toBe("01");

    await input.setValue("8");
    await input.trigger("keydown", { key: "Enter" });

    expect(wrapper.emitted("update:page")).toEqual([[8]]);
    expect((input.element as HTMLInputElement).value).toBe("08");
  });

  it("jump：失焦同样跳页，越界时夹回范围", async () => {
    const wrapper = mount(Pagination, {
      props: { pageCount: 12, jump: true },
    });
    const input = wrapper.get("input");

    await input.setValue("99");
    await input.trigger("blur");

    expect((input.element as HTMLInputElement).value).toBe("12");
    expect(next(wrapper).attributes("disabled")).toBeDefined();
  });

  it("jump：Esc 还原，清空后失焦也还原", async () => {
    const wrapper = mount(Pagination, {
      props: { pageCount: 12, defaultPage: 4, jump: true },
    });
    const input = wrapper.get("input");

    await input.setValue("9");
    await input.trigger("keydown", { key: "Escape" });
    expect((input.element as HTMLInputElement).value).toBe("04");
    expect(wrapper.emitted("change")).toBeUndefined();

    await input.setValue("");
    await input.trigger("blur");
    expect((input.element as HTMLInputElement).value).toBe("04");
    expect(wrapper.emitted("change")).toBeUndefined();
  });

  it("jump：只收数字", async () => {
    const wrapper = mount(Pagination, {
      props: { pageCount: 12, jump: true },
    });
    const input = wrapper.get("input");
    await input.setValue("a7b");
    expect((input.element as HTMLInputElement).value).toBe("7");
  });

  it("jump：已输入页码后再键入非数字，字符被立即清掉", async () => {
    const wrapper = mount(Pagination, {
      props: { pageCount: 12, jump: true },
    });
    const input = wrapper.get("input");

    await input.setValue("7");
    await input.setValue("7a");
    expect((input.element as HTMLInputElement).value).toBe("7");
  });

  it("读屏文字与按钮名称可以换", () => {
    const wrapper = mount(Pagination, {
      props: {
        "aria-label": "Pagination",
        pageCount: 5,
        prevLabel: "Previous",
        nextLabel: "Next",
        pageLabel: (page: number, total: number) => `Page ${page} of ${total}`,
      },
    });
    expect(wrapper.get("nav").attributes("aria-label")).toBe("Pagination");
    expect(prev(wrapper).text()).toContain("Previous");
    expect(prev(wrapper).attributes("disabled")).toBeDefined();
    expect(next(wrapper).text()).toContain("Next");
    expect(next(wrapper).attributes("disabled")).toBeUndefined();
    expect(wrapper.text()).toContain("Page 1 of 5");
  });

  it("尺寸写进 data-size", () => {
    const wrapper = mount(Pagination, {
      props: { pageCount: 12, size: "lg" },
    });
    expect(wrapper.get("nav").attributes("data-size")).toBe("lg");
  });

  it("消费者的 class 合并到根节点", () => {
    const wrapper = mount(Pagination, {
      props: { pageCount: 12 },
      attrs: { class: "custom-bar", id: "pager" },
    });
    const nav = wrapper.get("nav");
    expect(nav.classes()).toContain("ef-pagination");
    expect(nav.classes()).toContain("custom-bar");
    expect(nav.attributes("id")).toBe("pager");
  });
});
