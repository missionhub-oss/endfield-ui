/*
 * FilterBar 的行为测试：已选条件的移除与清除、焦点去向，
 * 宽屏与窄屏下控件只渲染一处。
 */
import { renderToString } from "@vue/server-renderer";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSSRApp, h } from "vue";
import FilterBar from "./FilterBar.vue";

const items = [
  { key: "region", group: "地区", label: "北岭" },
  { key: "kind", label: "矿物" },
];

const slots = {
  search: () => h("input", { id: "query" }),
  default: () => h("input", { id: "region" }),
  end: () => h("input", { id: "sort" }),
  summary: () => "共 128 条",
};

let wrapper: VueWrapper | undefined;

function mountBar(props: Record<string, unknown> = {}) {
  wrapper = mount(FilterBar, { attachTo: document.body, props, slots });
  return wrapper;
}

/* 只有断点查询命中；其余查询（减少动态效果等）保持不命中 */
function stubCompact() {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: query.includes("max-width"),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

afterEach(() => {
  wrapper?.unmount();
  document.body.innerHTML = "";
});

describe("FilterBar", () => {
  it("条件带所属项，移除按钮有完整名称", async () => {
    const bar = mountBar({ items });
    const chips = bar.findAll(".ef-filter-bar__item");
    expect(chips.map((chip) => chip.attributes("aria-label"))).toEqual([
      "移除 地区：北岭",
      "移除 矿物",
    ]);

    await chips[0]?.trigger("click");
    expect(bar.emitted("remove")).toEqual([["region"]]);

    await bar.get(".ef-filter-bar__clear").trigger("click");
    expect(bar.emitted("clear")).toHaveLength(1);
  });

  it("移除后焦点留在工具条里", async () => {
    let rest = items;
    const bar = mountBar({
      items,
      onRemove: (key: string) => {
        rest = rest.filter((item) => item.key !== key);
        void bar.setProps({ items: rest });
      },
    });

    await bar.get('[data-key="region"]').trigger("click");
    await flushPromises();
    expect(document.activeElement?.getAttribute("data-key")).toBe("kind");

    await bar.get('[data-key="kind"]').trigger("click");
    await flushPromises();
    expect(document.activeElement).toBe(bar.element);
  });

  it("宽屏时控件直接排在工具条里", async () => {
    const bar = mountBar();
    await flushPromises();
    expect(bar.find("#region").exists()).toBe(true);
    expect(bar.find("#sort").exists()).toBe(true);
    expect(bar.find(".ef-filter-bar__items").exists()).toBe(false);
  });

  it("写了 moreLabel 才有更多按钮，点开显示 #more", async () => {
    const bar = mount(FilterBar, {
      attachTo: document.body,
      props: { moreLabel: "更多" },
      slots: { more: () => h("input", { id: "ready" }) },
    });
    wrapper = bar;
    await flushPromises();
    expect(document.querySelector("#ready")).toBeNull();

    await bar.get(".ef-filter-bar__more").trigger("click");
    await flushPromises();
    expect(document.querySelectorAll("#ready")).toHaveLength(1);

    await bar.setProps({ moreLabel: undefined });
    expect(bar.find(".ef-filter-bar__more").exists()).toBe(false);
  });

  it("服务端渲染不碰 DOM 全局，带更多按钮也能输出", async () => {
    for (const name of ["HTMLElement", "window", "document"]) vi.stubGlobal(name, undefined);
    const html = await renderToString(
      createSSRApp({ render: () => h(FilterBar, { items, moreLabel: "更多" }, slots) }),
    ).finally(() => vi.unstubAllGlobals()); // afterEach 的清理还要用到 document
    expect(html).toContain("ef-filter-bar__more");
    expect(html).toContain('id="region"');
  });

  it("窄屏时控件只在抽屉里出现", async () => {
    stubCompact();
    const bar = mountBar({ items, applyLabel: "查看 3 条" });
    await flushPromises();
    expect(document.querySelectorAll("#region")).toHaveLength(0);
    expect(bar.get(".ef-filter-bar__trigger").text()).toContain("2");

    await bar.get(".ef-filter-bar__trigger").trigger("click");
    await flushPromises();
    const drawer = document.querySelector<HTMLElement>(".ef-drawer")!;
    expect(drawer.querySelectorAll("#region, #sort")).toHaveLength(2);
    expect(document.querySelectorAll("#region")).toHaveLength(1);

    [...drawer.querySelectorAll<HTMLButtonElement>("button")]
      .find((button) => button.textContent?.trim() === "查看 3 条")
      ?.click();
    await flushPromises();
    expect(document.querySelector(".ef-drawer")).toBeNull();
  });
});
