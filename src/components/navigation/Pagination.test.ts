/*
 * Pagination 的行为测试：补零、边界禁用、受控/非受控、跳页输入、原生入口。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { defineCustomElement, nextTick } from "vue";
import { describe, expect, it } from "vitest";
import Pagination from "./Pagination.vue";
import paginationSource from "./Pagination.vue?raw";
import { withHostBridge } from "../../web-host";

const NATIVE_TAG = "test-pagination";

function defineNative() {
  if (customElements.get(NATIVE_TAG)) return;
  customElements.define(
    NATIVE_TAG,
    withHostBridge(
      defineCustomElement(Pagination as never, { shadowRoot: false }),
    ),
  );
}

async function settle() {
  for (let i = 0; i < 10; i++) {
    await nextTick();
    await Promise.resolve();
  }
  await flushPromises();
}

/** scoped 样式在 jsdom 里不注入，源文件检查直接看规则文本。 */
function styleSource() {
  return paginationSource.slice(paginationSource.indexOf("<style"));
}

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
    expect(prev(wrapper).attributes("aria-label")).toBe("Previous");
    expect(prev(wrapper).attributes("disabled")).toBeDefined();
    expect(next(wrapper).attributes("aria-label")).toBe("Next");
    expect(next(wrapper).attributes("disabled")).toBeUndefined();
    expect(wrapper.text()).toContain("Page 1 of 5");
  });

  it("两个方钮里不再重复放名称文本，名称只由 aria-label 提供", () => {
    const wrapper = mount(Pagination, { props: { pageCount: 12 } });
    /* 参考的按钮里只有 chevron，DOM 文本不该出现“上一页/下一页” */
    expect(prev(wrapper).text()).toBe("");
    expect(next(wrapper).text()).toBe("");
    expect(prev(wrapper).find(".ef-pagination__sr").exists()).toBe(false);
    expect(next(wrapper).find(".ef-pagination__sr").exists()).toBe(false);
  });

  it("pageLabel 不是函数时回退默认文案，不会把整条分页打没", () => {
    /* 原生 page-label 只能写成字符串属性，到运行时就是 string 而不是函数 */
    const wrapper = mount(Pagination, {
      props: {
        pageCount: 5,
        pageLabel: "Page" as unknown as (
          page: number,
          pageCount: number,
        ) => string,
      },
    });
    const nav = wrapper.get("nav");
    expect(nav.text()).toContain("第 1 页，共 5 页");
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

  it("宽度轴与斜纹读主题令牌，不再是写死的值", () => {
    const css = styleSource();
    /* 换 display 字体时页码和输入框的宽度要跟着走 */
    expect(css).toContain(
      "--ef-font-display--font-variation-settings",
    );
    expect(css).not.toContain('font-variation-settings: "wdth" 125');
    /* 斜纹走全局 .hatch，--hatch-color / --hatch-width 覆盖钩子才生效 */
    const wrapper = mount(Pagination, { props: { pageCount: 12 } });
    expect(wrapper.get("nav").classes()).toContain("hatch");
    expect(css).not.toContain("@include hatch");
  });

  it("输入框的 hover 只在支持悬停的设备上生效，方钮在触屏上不粘住", () => {
    const css = styleSource().replace(/\s+/g, " ");
    expect(css).toMatch(
      /@media \(hover: hover\) \{ [^@]*?&:hover:not\(:focus\)/,
    );
    /* 触摸设备点按后 :hover 会留在方钮上，参考那边根本不会应用 hover */
    expect(css).toContain("@media (hover: none)");
    expect(css).toMatch(
      /@media \(hover: none\) \{ \.ef-pagination__square:not\(\.is-disabled\):hover:not\(:active\)/,
    );
  });

  it("高对比度只给条补外框，不再给输入框补整圈边框", () => {
    const css = styleSource().replace(/\s+/g, " ");
    expect(css).toContain("outline: 1px solid ButtonText");
    expect(css).toContain("outline-offset: -1px");
    /* 参考只有一条 2px 下划线；四边框会把底线盖成 1px */
    expect(css).not.toContain("border: 1px solid ButtonText");
  });
});

describe("Pagination 原生自定义元素", () => {
  it("aria-label 能改内层 nav 的名称，驼峰化的 ariaLabel 不会写成非法属性", async () => {
    defineNative();
    document.body.innerHTML = `<test-pagination page-count="12" aria-label="Pager"></test-pagination>`;
    await settle();

    const host = document.querySelector(NATIVE_TAG) as HTMLElement;
    const nav = host.querySelector("nav") as HTMLElement;
    expect(nav).not.toBeNull();
    expect(nav.getAttribute("aria-label")).toBe("Pager");
    expect(nav.hasAttribute("arialabel")).toBe(false);
  });

  it("page-label 写成字符串时回退默认文案，组件不会消失", async () => {
    defineNative();
    document.body.innerHTML = `<test-pagination page-count="5" page-label="Page"></test-pagination>`;
    await settle();

    const host = document.querySelector(NATIVE_TAG) as HTMLElement;
    const nav = host.querySelector("nav");
    expect(nav).not.toBeNull();
    expect(nav!.textContent).toContain("第 1 页，共 5 页");
  });
});
