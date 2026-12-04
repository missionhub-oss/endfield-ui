/*
 * DataRow / DataRowList 的行为测试：表头、名值对齐、收藏切换、走势与色调。
 */
import { mount } from "@vue/test-utils";
import { defineCustomElement, h, nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import DataRow from "./DataRow.vue";
import DataRowList from "./DataRowList.vue";

const columns = {
  name: "项目",
  trend: "走势",
  value: "当前",
  reference: "理论",
};

function mountRows(rows: unknown, props: Record<string, unknown> = {}) {
  return mount(DataRowList, {
    props: { label: "本周收支", columns, ...props },
    slots: { default: () => rows as never },
  });
}

function defineRowElement(tag: string) {
  if (!customElements.get(tag)) {
    customElements.define(
      tag,
      defineCustomElement(DataRow, { shadowRoot: false }),
    );
  }
}

describe("DataRowList", () => {
  it("是一张有名称的表格；列头由 columns 决定", () => {
    const wrapper = mountRows([
      h(DataRow, { name: "钢材", value: "+128", reference: "+140" }),
    ]);
    const table = wrapper.get('[role="table"]');
    expect(table.attributes("aria-label")).toBe("本周收支");
    const headers = wrapper.findAll('[role="columnheader"]');
    expect(headers.map((header) => header.text())).toEqual([
      "项目",
      "走势",
      "当前",
      "理论",
    ]);
  });

  it("没有走势列 / 参考值列时不渲染对应的单元格", () => {
    const wrapper = mountRows(
      [h(DataRow, { name: "钢材", value: "1,280" })],
      { columns: { name: "物资", value: "库存" } },
    );
    expect(wrapper.findAll('[role="columnheader"]')).toHaveLength(2);
    expect(wrapper.find(".ef-data-row__trend").exists()).toBe(false);
    expect(wrapper.find(".ef-data-row__reference").exists()).toBe(false);
  });

  it("行本身是局部暗色主题，名称与值都在", () => {
    const wrapper = mountRows([
      h(DataRow, { name: "钢材", value: "+128", reference: "+140" }),
    ]);
    const row = wrapper.get('[role="row"][data-theme="dark"]');
    expect(row.text()).toContain("钢材");
    expect(row.get(".ef-data-row__value").text()).toBe("+128");
    expect(row.get(".ef-data-row__reference").text()).toBe("+140");
  });
});

describe("DataRow", () => {
  it("Vue 里收藏同时传 favorite 和 onFavoriteChange 才是按钮", async () => {
    const onFavoriteChange = vi.fn();
    const wrapper = mountRows([
      h(DataRow, {
        name: "钢材",
        value: "1,280",
        favorite: false,
        favoriteLabel: "收藏钢材",
        onFavoriteChange,
      }),
    ]);
    const button = wrapper.get("button");
    expect(button.attributes("aria-label")).toBe("收藏钢材");
    expect(button.attributes("aria-pressed")).toBe("false");
    await button.trigger("click");
    expect(onFavoriteChange).toHaveBeenCalledTimes(1);
    expect(onFavoriteChange).toHaveBeenCalledWith(true);
    /* emitted() 按组件 uid 记录；这里要读 DataRow 自己，DataRowList 根上看不到 */
    expect(wrapper.getComponent(DataRow).emitted("favorite-change")).toEqual([
      [true],
    ]);
  });

  it("原生自定义元素只监听 favorite-change 也渲染按钮并派发事件", async () => {
    const tag = "ef-data-row-test-favorite-event";
    defineRowElement(tag);

    const host = document.createElement(tag) as HTMLElement & {
      favorite: boolean;
    };
    /* 原生页面写的是 <ef-data-row favorite>：布尔属性靠 Vue 的 Boolean 转换 */
    host.setAttribute("favorite", "");
    const seen: boolean[] = [];
    host.addEventListener("favorite-change", (event) => {
      const next = (event as CustomEvent<[boolean]>).detail[0]!;
      seen.push(next);
      /* 原生侧回写属性，按钮状态才会跟着事件走 */
      host.favorite = next;
    });

    document.body.append(host);
    await nextTick();

    const button = host.querySelector<HTMLButtonElement>(
      ".ef-data-row__favorite",
    );
    expect(button).not.toBeNull();
    expect(button?.getAttribute("aria-pressed")).toBe("true");

    button?.click();
    await nextTick();

    expect(seen).toEqual([false]);
    expect(button?.getAttribute("aria-pressed")).toBe("false");

    host.remove();
    await nextTick();
  });

  it("原生自定义元素设置 onFavoriteChange 属性时直接调用回调", async () => {
    const tag = "ef-data-row-test-favorite-callback";
    defineRowElement(tag);

    const host = document.createElement(tag) as HTMLElement & {
      favorite: boolean;
      onFavoriteChange?: (favorite: boolean) => void;
    };
    host.favorite = false;
    const onFavoriteChange = vi.fn();
    host.onFavoriteChange = onFavoriteChange;

    document.body.append(host);
    await nextTick();

    const button = host.querySelector<HTMLButtonElement>(
      ".ef-data-row__favorite",
    );
    expect(button).not.toBeNull();

    button?.click();
    await nextTick();

    expect(onFavoriteChange).toHaveBeenCalledTimes(1);
    expect(onFavoriteChange).toHaveBeenCalledWith(true);

    host.remove();
    await nextTick();
  });

  it("只传 favorite 时是静态标记，读屏补一句“已收藏”", () => {
    const wrapper = mountRows([
      h(DataRow, { name: "钢材", value: "1,280", favorite: true }),
    ]);
    expect(wrapper.find("button").exists()).toBe(false);
    expect(wrapper.get(".ef-data-row__spoken").text()).toBe("（已收藏）");
    expect(wrapper.get(".ef-data-row__dot").classes()).toContain("is-on");
  });

  it("tone 写在行上，走势图按 danger 变红", () => {
    const wrapper = mountRows([
      h(DataRow, {
        name: "滤芯",
        value: "−212",
        tone: "danger",
        series: [30, 52, 41, 66, 58],
      }),
    ]);
    const row = wrapper.get(".ef-data-row");
    expect(row.attributes("data-tone")).toBe("danger");
    expect(wrapper.get(".ef-data-row__value").text()).toBe("−212");
    const spark = wrapper.get(".ef-data-row__spark");
    expect(spark.attributes("data-tone")).toBe("danger");
    expect(spark.attributes("data-variant")).toBe("area");
    expect(spark.attributes("focusable")).toBe("false");
  });

  it("类目色条通过 CSS 变量交给样式层", () => {
    const wrapper = mountRows([
      h(DataRow, {
        name: "钢材",
        value: "+128",
        categoryColor: "var(--ef-special)",
      }),
    ]);
    const row = wrapper.get(".ef-data-row");
    expect(row.attributes("style")).toContain("--data-row-category");
    expect(row.find("[data-category]").exists()).toBe(true);
  });

  it("收藏和 favorite 都没传时不画收藏圆", () => {
    const wrapper = mountRows([h(DataRow, { name: "钢材", value: "+128" })]);
    expect(wrapper.find(".ef-data-row__dot").exists()).toBe(false);
  });

  it("系列不足两个点时不画走势图", () => {
    const wrapper = mountRows([
      h(DataRow, { name: "钢材", value: "+128", series: [42] }),
    ]);
    expect(wrapper.find(".ef-data-row__spark").exists()).toBe(false);
  });
});
