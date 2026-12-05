/*
 * DataRow / DataRowList 的行为测试：表头、名值对齐、收藏切换、走势与色调。
 */
import { mount } from "@vue/test-utils";
import { defineCustomElement, h, nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import DataRow from "./DataRow.vue";
import DataRowList from "./DataRowList.vue";
/* css: false 时样式不进 DOM，直接锁定 SFC 里的排版声明 */
import rowSource from "./DataRow.vue?raw";
import { hostStyleText } from "../../web-host";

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

/* 组合入口：列表与行各自是独立的自定义元素，靠 light DOM 嵌套 */
function defineListElement(tag: string) {
  if (!customElements.get(tag)) {
    customElements.define(
      tag,
      defineCustomElement(DataRowList, { shadowRoot: false }),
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

  it("原生自定义元素只给 favorite 是静态标记，不画死按钮", async () => {
    const tag = "ef-data-row-test-favorite-static";
    defineRowElement(tag);

    const host = document.createElement(tag) as HTMLElement & {
      favorite: boolean;
    };
    host.setAttribute("favorite", "");
    const seen: boolean[] = [];
    host.addEventListener("favorite-change", () => seen.push(true));

    document.body.append(host);
    await nextTick();

    expect(
      host.querySelector(".ef-data-row__favorite"),
    ).toBeNull();
    expect(host.querySelector(".ef-data-row__dot")?.className).toContain("is-on");
    /* 静态分支带读屏补充文字 */
    expect(host.querySelector(".ef-data-row__spoken")?.textContent).toContain(
      "已收藏",
    );

    host.remove();
    await nextTick();
    expect(seen).toEqual([]);
  });

  it("原生自定义元素加 favorite-interactive 才渲染按钮并派发事件", async () => {
    const tag = "ef-data-row-test-favorite-event";
    defineRowElement(tag);

    const host = document.createElement(tag) as HTMLElement & {
      favorite: boolean;
    };
    /* 原生页面写的是 <ef-data-row favorite favorite-interactive>：布尔属性靠 Vue 的 Boolean 转换 */
    host.setAttribute("favorite", "");
    host.setAttribute("favorite-interactive", "");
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
    /* 按钮分支不再重复“已收藏”，读屏靠 aria-pressed */
    expect(host.querySelector(".ef-data-row__spoken")).toBeNull();

    button?.click();
    await nextTick();

    expect(seen).toEqual([false]);
    expect(button?.getAttribute("aria-pressed")).toBe("false");

    host.remove();
    await nextTick();
  });

  it("原生 favorite-interactive=\"false\" 不渲染按钮", async () => {
    const tag = "ef-data-row-test-favorite-off";
    defineRowElement(tag);

    const host = document.createElement(tag) as HTMLElement & {
      favorite: boolean;
    };
    host.setAttribute("favorite", "");
    host.setAttribute("favorite-interactive", "false");

    document.body.append(host);
    await nextTick();

    expect(host.querySelector(".ef-data-row__favorite")).toBeNull();
    expect(host.querySelector(".ef-data-row__spoken")).not.toBeNull();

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

  it("tone 写在行上，数值单元格带 tone class，走势图按 danger 变红", () => {
    const wrapper = mountRows([
      h(DataRow, {
        name: "滤芯",
        value: "−212",
        tone: "danger",
        series: [30, 52, 41, 66, 58],
      }),
    ]);
    const row = wrapper.get(".ef-data-row");
    const value = wrapper.get(".ef-data-row__value");
    expect(row.attributes("data-tone")).toBe("danger");
    /* 颜色挂在单元格上：根上的 data-tone 只是外部钩子 */
    expect(value.classes()).toContain("is-danger");
    expect(value.text()).toBe("−212");
    const spark = wrapper.get(".ef-data-row__spark");
    expect(spark.attributes("data-tone")).toBe("danger");
    expect(spark.attributes("data-variant")).toBe("area");
    expect(spark.attributes("focusable")).toBe("false");
  });

  it("数值颜色只认 tone prop，手改 data-tone 不会变色", () => {
    const wrapper = mountRows([
      h(DataRow, { name: "钢材", value: "+128", "data-tone": "danger" }),
    ]);
    /* 根上的 data-tone 只是外部钩子，可以改；数值仍按 tone prop（默认 neutral）上色 */
    expect(wrapper.get(".ef-data-row").attributes("data-tone")).toBe("danger");
    expect(wrapper.get(".ef-data-row__value").classes()).toContain("is-neutral");
    expect(rowSource).not.toMatch(/\[data-tone="(info|accent|danger)"\]/);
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

  it("name / value / reference 可以传节点，不再只能是字符串", () => {
    const wrapper = mountRows([
      h(DataRow, {
        name: h("span", { "data-icon": "box" }, "钢材"),
        value: h("span", { "data-unit": "t" }, "+128"),
        reference: h("span", { "data-ref": "1" }, "+140"),
      }),
    ]);
    expect(wrapper.get('.ef-data-row__name [data-icon="box"]').text()).toBe(
      "钢材",
    );
    expect(wrapper.get('.ef-data-row__value [data-unit="t"]').text()).toBe(
      "+128",
    );
    expect(wrapper.get('.ef-data-row__reference [data-ref="1"]').text()).toBe(
      "+140",
    );
  });

  it("行不写死行高，背景和内边距降到可覆盖的零特异性", () => {
    /* 行高跟随父级：参考的行没有 line-height */
    expect(rowSource).not.toMatch(
      /\.ef-data-row\s*\{[^}]*line-height:/,
    );
    /* 可覆盖属性放进 :where，使用方的 p-* / min-h-* / bg-* 直接生效 */
    expect(rowSource).toMatch(
      /:where\(\.ef-data-row\)\s*\{[^}]*min-height:\s*2\.75rem[^}]*padding-left:\s*1rem[^}]*background:\s*var\(--ef-surface\)/,
    );
    expect(rowSource).not.toMatch(
      /\.ef-data-row\s*\{[^}]*background:/,
    );
  });

  it("收藏按钮是原生 button，命中区用伪元素扩到 36px", () => {
    const wrapper = mountRows([
      h(DataRow, {
        name: "钢材",
        value: "1,280",
        favorite: false,
        onFavoriteChange: vi.fn(),
      }),
    ]);
    const button = wrapper.get("button");
    expect(button.attributes("type")).toBe("button");
    /* 16px 圆 + 四周 10px = 36px；键盘由原生 button 的 Space/Enter 负责 */
    expect(rowSource).toMatch(/&::after\s*\{[^}]*inset:\s*-0\.625rem/);
  });

  it("favoriteInteractive 显式关闭时，有回调也不渲染按钮", () => {
    const wrapper = mountRows([
      h(DataRow, {
        name: "钢材",
        value: "1,280",
        favorite: true,
        favoriteInteractive: false,
        onFavoriteChange: vi.fn(),
      }),
    ]);
    expect(wrapper.find("button").exists()).toBe(false);
    expect(wrapper.get(".ef-data-row__spoken").text()).toContain("已收藏");
  });

  it("行是表格的直接网格项，靠 subgrid 对齐列", () => {
    expect(rowSource).toMatch(
      /\.ef-data-row\s*\{[^}]*grid-column:\s*1 \/ -1[^}]*grid-template-columns:\s*subgrid/,
    );
  });

  it("原生宿主没有 web-host 样式时也是 display: contents", () => {
    expect(rowSource).toMatch(
      /:global\(:where\(ef-data-row\)\)\s*\{\s*display:\s*contents/,
    );
    /* 装了宿主样式时由 web-host 统一给结构件 contents，组件里不该再抢 */
    expect(hostStyleText("ef")).toContain("ef-data-row { display: contents; }");
  });

  it("原生列表与行组合：行宿主成为表格直接子项，列布局能跨 app 传进", async () => {
    const listTag = "ef-data-row-list-test-compose";
    const rowTag = "ef-data-row-test-compose";
    defineListElement(listTag);
    defineRowElement(rowTag);

    const stage = document.createElement("div");
    stage.innerHTML = `<${listTag} label="本周收支"><${rowTag} name="钢材" value="+128" reference="+140"></${rowTag}></${listTag}>`;
    const list = stage.firstElementChild as HTMLElement & {
      columns: Record<string, string>;
    };
    const rowHost = list.querySelector(rowTag) as HTMLElement & {
      series: readonly number[];
    };
    /* 对象/数组属性只能走 JS property，原生属性是字符串 */
    rowHost.series = [42, 58, 51, 77];
    list.columns = { name: "项目", trend: "走势", value: "当前", reference: "理论" };
    document.body.append(stage);
    await nextTick();
    await nextTick();
    await nextTick();

    const table = list.querySelector('[role="table"]')!;
    /* 宿主是表格的直接子项；真正的 role=row 在宿主内部的 .ef-data-row 上 */
    expect(table.contains(rowHost)).toBe(true);
    expect(rowHost.parentElement).toBe(table);
    expect(table.children[0]?.getAttribute("role")).toBe("row");
    /* 宿主本身不带角色，语义行在内层；宿主用 display: contents 让位给网格 */
    expect(rowHost.getAttribute("role")).toBeNull();
    expect(rowHost.querySelector(".ef-data-row")?.getAttribute("role")).toBe(
      "row",
    );

    const row = rowHost.querySelector(".ef-data-row")!;
    /* 跨 app 的 provide 仍然有效：走势列和参考值列都渲染出来 */
    expect(row.querySelector(".ef-data-row__trend")).not.toBeNull();
    expect(row.querySelector(".ef-data-row__reference")?.textContent).toContain(
      "+140",
    );
    expect(row.querySelector(".ef-data-row__spark")).not.toBeNull();

    stage.remove();
    await nextTick();
  });
});
