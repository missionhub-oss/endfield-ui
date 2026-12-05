/*
 * ListRow：主题、属性分流、完成词、插槽出口与原生 light DOM。
 *
 * 出口 / 属性 / 完成词都是组件自己的契约；原生 light DOM 用真实
 * defineCustomElement 挂一个 <ef-list-row-…> 探针，验证 slot 内容晚到时
 * 不会被 setup 时的 $slots 判断整块丢掉。
 */
import { mount } from "@vue/test-utils";
import { compileStyle } from "vue/compiler-sfc";
import {
  defineComponent,
  defineCustomElement,
  h,
  nextTick,
  type Component,
} from "vue";
import { describe, expect, it, vi } from "vitest";
import List from "./List.vue";
import ListRow from "./ListRow.vue";
import rowSource from "./ListRow.vue?raw";

function mountRows(rows: unknown, props: Record<string, unknown> = {}) {
  return mount(List, {
    props,
    slots: { default: () => rows as never },
  });
}

/** 原生自定义元素升级和插槽渲染是异步的，等几个微任务周期。 */
async function settle() {
  for (let i = 0; i < 8; i++) {
    await nextTick();
    await Promise.resolve();
  }
}

/** 按 scoped 编译一条规则，返回选择器与声明体。 */
function compileScopedRule(ruleSource: string) {
  const { code, errors } = compileStyle({
    source: ruleSource,
    filename: "ListRow.vue",
    id: "data-v-list-row-test",
    scoped: true,
  });
  expect(errors).toEqual([]);

  const match = code.match(/^([^\n{}]+)\{\s*([^}]*)\}/m);
  expect(match).not.toBeNull();
  return { selector: match![1]!.trim(), body: match![2]! };
}

describe("ListRow data-theme", () => {
  it("普通列表：调用方的 data-theme 生效，未传时不写属性", () => {
    const wrapper = mountRows([
      h(ListRow, {}, () => "管廊北段"),
      h(ListRow, { "data-theme": "dark" }, () => "第三岩层"),
    ]);
    const rows = wrapper.findAll("li");
    expect(rows[0]!.attributes("data-theme")).toBeUndefined();
    expect(rows[1]!.attributes("data-theme")).toBe("dark");
  });

  it("行带：未传时深色行 dark、选中行 light", () => {
    const wrapper = mountRows(
      [
        h(ListRow, {}, () => "管廊北段"),
        h(ListRow, { selected: true }, () => "第三岩层"),
      ],
      { variant: "band" },
    );
    const rows = wrapper.findAll("li");
    expect(rows[0]!.attributes("data-theme")).toBe("dark");
    expect(rows[1]!.attributes("data-theme")).toBe("light");
  });

  it("行带：调用方 data-theme 覆盖内部深浅", () => {
    const wrapper = mountRows(
      [
        h(ListRow, { "data-theme": "light" }, () => "管廊北段"),
        h(
          ListRow,
          { selected: true, "data-theme": "dark" },
          () => "第三岩层",
        ),
      ],
      { variant: "band" },
    );
    const rows = wrapper.findAll("li");
    expect(rows[0]!.attributes("data-theme")).toBe("light");
    expect(rows[1]!.attributes("data-theme")).toBe("dark");
  });

  it("链接行：data-theme 留在行容器，不落到控件", () => {
    const wrapper = mountRows([
      h(ListRow, { href: "#north", "data-theme": "light" }, () => "管廊北段"),
    ]);
    expect(wrapper.get("li").attributes("data-theme")).toBe("light");
    expect(wrapper.get("a").attributes("data-theme")).toBeUndefined();
  });
});

describe("ListRow slots", () => {
  /* 出口必须真的空：不能有 v-if 留下的注释占位或非空文本，:empty 才收得掉 */
  function outletIsBlank(outlet: Element) {
    const nodes = Array.from(outlet.childNodes).filter(
      (node) =>
        node.nodeType !== Node.TEXT_NODE || (node.nodeValue ?? "") !== "",
    );
    return outlet.innerHTML === "" && nodes.length === 0;
  }

  it("没有 start / description / end 时容器仍常驻且为空", () => {
    const wrapper = mountRows([h(ListRow, {}, () => "管廊北段")]);
    for (const name of ["start", "description", "end"]) {
      const outlet = wrapper.get(`.ef-list-row__${name}`).element;
      /* 空容器由样式里的 :empty 收掉；不能是 v-if 留下的注释占位 */
      expect(outletIsBlank(outlet)).toBe(true);
      expect(
        Array.from(outlet.childNodes).some(
          (node) => node.nodeType === Node.COMMENT_NODE,
        ),
      ).toBe(false);
    }
  });

  it("出口不再按 setup 时的 $slots 整块删掉", () => {
    expect(rowSource).not.toMatch(/v-if="has(Start|End|Description)"/);
    expect(rowSource).not.toContain("useSlots");
    expect(rowSource).toContain('<slot name="start">');
    expect(rowSource).toContain('<slot name="description">');
    expect(rowSource).toContain('<slot name="end">');
  });

  it("空槽位由 :empty 收口，不占 flex 的 gap", () => {
    expect(rowSource).toContain(".ef-list-row__start:empty");
    expect(rowSource).toContain(".ef-list-row__description:empty");
    expect(rowSource).toContain(".ef-list-row__end:empty");
    expect(rowSource).toContain("display: none;");
  });

  it("原生 light DOM：晚到的具名插槽仍落进对应出口", async () => {
    const tag = "ef-list-row-slot-probe";
    if (!customElements.get(tag)) {
      customElements.define(
        tag,
        defineCustomElement(ListRow, { shadowRoot: false }),
      );
    }

    const host = document.createElement(tag);
    host.textContent = "管廊北段";
    /* 原生层面的 slot 出口是组件渲染后再重投的，属性后设也走同一条路 */
    const start = document.createElement("span");
    start.setAttribute("slot", "start");
    start.textContent = "10.08";
    const description = document.createElement("span");
    description.setAttribute("slot", "description");
    description.textContent = "// 采样";
    const end = document.createElement("span");
    end.setAttribute("slot", "end");
    end.textContent = "42.5 m";
    host.append(start, description, end);
    document.body.append(host);
    await settle();

    try {
      const row = host.querySelector("li.ef-list-row")!;
      expect(row).not.toBeNull();
      expect(
        row.querySelector(".ef-list-row__start")?.textContent,
      ).toBe("10.08");
      expect(
        row.querySelector(".ef-list-row__description")?.textContent,
      ).toBe("// 采样");
      expect(row.querySelector(".ef-list-row__end")?.textContent).toBe("42.5 m");
      expect(row.textContent).toContain("管廊北段");
    } finally {
      host.remove();
      await settle();
    }
  });

  it("原生 light DOM：没有插槽时出口是空容器，交给 :empty", async () => {
    const tag = "ef-list-row-empty-probe";
    if (!customElements.get(tag)) {
      customElements.define(
        tag,
        defineCustomElement(ListRow, { shadowRoot: false }),
      );
    }

    document.body.innerHTML = `<${tag}>管廊北段</${tag}>`;
    await settle();

    try {
      const row = document.querySelector(`${tag} li.ef-list-row`)!;
      expect(row).not.toBeNull();
      for (const name of ["start", "description", "end"]) {
        const outlet = row.querySelector(`.ef-list-row__${name}`)!;
        expect(outlet).not.toBeNull();
        /* 空出口不能有内容元素或非空文本，否则 :empty 收不掉，还会占掉 gap */
        expect(outlet.children).toHaveLength(0);
        expect((outlet.textContent ?? "").trim()).toBe("");
      }
    } finally {
      document.body.innerHTML = "";
      await settle();
    }
  });

  it("原生 light DOM：#completed-word 插槽也晚到但能落地", async () => {
    const tag = "ef-list-row-word-probe";
    if (!customElements.get(tag)) {
      customElements.define(
        tag,
        defineCustomElement(ListRow, { shadowRoot: false }),
      );
    }

    document.body.innerHTML = `<${tag} completed end="2026.10.05">
      校准传感器
      <span slot="completed-word">CLEAR</span>
    </${tag}>`;
    await settle();

    try {
      const row = document.querySelector(`${tag} li.ef-list-row`)!;
      expect(
        row.querySelector(".ef-list-row__word")?.textContent?.trim(),
      ).toBe("CLEAR");
    } finally {
      document.body.innerHTML = "";
      await settle();
    }
  });

  it("原生 light DOM：属性回退照常显示，插槽内容优先", async () => {
    const tag = "ef-list-row-fallback-probe";
    if (!customElements.get(tag)) {
      customElements.define(
        tag,
        defineCustomElement(ListRow, { shadowRoot: false }),
      );
    }

    document.body.innerHTML = `<${tag} end="42.5 m" description="// 采样">管廊北段</${tag}>`;
    await settle();

    try {
      const row = document.querySelector(`${tag} li.ef-list-row`)!;
      expect(row.querySelector(".ef-list-row__end")?.textContent).toBe("42.5 m");
      expect(
        row.querySelector(".ef-list-row__description")?.textContent,
      ).toBe("// 采样");

      const host = document.createElement(tag);
      host.setAttribute("end", "42.5 m");
      host.textContent = "第三岩层";
      const slotEnd = document.createElement("span");
      slotEnd.setAttribute("slot", "end");
      slotEnd.textContent = "118.0 m";
      host.append(slotEnd);
      document.body.append(host);
      await settle();

      expect(
        host.querySelector(".ef-list-row__end")?.textContent?.trim(),
      ).toBe("118.0 m");
      host.remove();
    } finally {
      document.body.innerHTML = "";
      await settle();
    }
  });
});

describe("ListRow control attrs", () => {
  it("as 链接：control-attrs 能补 aria-label / data-*，根属性不跟着走", () => {
    const FakeLink = defineComponent({
      name: "FakeRouterLink",
      props: { to: { type: String, required: true } },
      setup(_, { slots }) {
        return () => h("a", { href: `#${_.to}` }, slots.default?.());
      },
    }) as Component;

    const wrapper = mountRows([
      h(
        ListRow,
        {
          as: FakeLink,
          to: "/records/7",
          "data-testid": "row",
          "aria-describedby": "hint",
          controlAttrs: {
            "aria-label": "排水泵检修记录",
            "data-control": "router",
            role: "link",
          },
        },
        () => h("span", { class: "icon-only" }),
      ),
    ]);

    const link = wrapper.get("a");
    expect(link.attributes("aria-label")).toBe("排水泵检修记录");
    expect(link.attributes("role")).toBe("link");
    expect(link.attributes("data-control")).toBe("router");
    expect(link.attributes("href")).toBe("#/records/7");
    /* 行容器的 data-* / aria-* 仍留在 li 上 */
    expect(wrapper.get("li").attributes("data-testid")).toBe("row");
    expect(wrapper.get("li").attributes("aria-describedby")).toBe("hint");
  });

  it("按钮行：control-attrs 的事件与组件自己的 onClick 都触发", async () => {
    const external = vi.fn();
    const onClick = vi.fn();
    const wrapper = mountRows([
      h(
        ListRow,
        {
          onClick,
          controlAttrs: { "aria-label": "关闭", onClick: external },
        },
        () => "关闭",
      ),
    ]);
    const button = wrapper.get("button");
    expect(button.attributes("aria-label")).toBe("关闭");
    await button.trigger("click");
    expect(external).toHaveBeenCalledOnce();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("未声明 selected 的按钮行没有 aria-pressed", () => {
    const wrapper = mountRows([
      h(ListRow, { onClick: () => {} }, () => "锁定"),
      h(ListRow, { selected: false, onClick: () => {} }, () => "移动"),
    ]);
    const buttons = wrapper.findAll("button");
    expect(buttons[0]!.attributes("aria-pressed")).toBeUndefined();
    expect(buttons[1]!.attributes("aria-pressed")).toBe("false");
  });

  it("禁用的链接点击不调外部 onClick，也不导航", async () => {
    const onClick = vi.fn();
    const controlClick = vi.fn();
    const wrapper = mountRows([
      h(
        ListRow,
        {
          href: "#north",
          disabled: true,
          onClick,
          controlAttrs: { onClick: controlClick },
        },
        () => "封闭中",
      ),
      h(
        ListRow,
        {
          href: "#layer",
          controlAttrs: { onClick: controlClick },
        },
        () => "可点",
      ),
    ]);
    const links = wrapper.findAll("a");
    expect(links[0]!.attributes("href")).toBeUndefined();
    await links[0]!.trigger("click");
    expect(onClick).not.toHaveBeenCalled();
    /* control-attrs 的事件在禁用链接上也不该跑 */
    expect(controlClick).not.toHaveBeenCalled();

    await links[1]!.trigger("click");
    expect(controlClick).toHaveBeenCalledOnce();
  });
});

describe("ListRow completed word", () => {
  it("默认 DONE，可传纯文本，null 去掉", () => {
    const wrapper = mountRows([
      h(ListRow, { completed: true }, () => "甲"),
      h(ListRow, { completed: true, completedWord: "CLEAR" }, () => "乙"),
      h(ListRow, { completed: true, completedWord: null }, () => "丙"),
    ]);
    const words = wrapper.findAll(".ef-list-row__word");
    expect(words).toHaveLength(2);
    expect(words[0]!.text()).toBe("DONE");
    expect(words[1]!.text()).toBe("CLEAR");
  });

  it("completedWord 可以传节点，#completed-word 插槽优先", () => {
    const wrapper = mountRows([
      h(ListRow, { completed: true, completedWord: h("b", "CLEAR") }, () => "甲"),
      h(
        ListRow,
        { completed: true, completedWord: "DONE" },
        {
          default: () => "乙",
          "completed-word": () => h("i", "SLOT"),
        },
      ),
    ]);
    const words = wrapper.findAll(".ef-list-row__word");
    expect(words[0]!.find("b").text()).toBe("CLEAR");
    expect(words[1]!.find("i").text()).toBe("SLOT");
  });

  it("completedWord=null 但给了 #completed-word 时仍显示插槽内容", () => {
    const wrapper = mountRows([
      h(
        ListRow,
        { completed: true, completedWord: null },
        {
          default: () => "甲",
          "completed-word": () => "CLEAR",
        },
      ),
    ]);
    expect(wrapper.get(".ef-list-row__word").text()).toBe("CLEAR");
  });

  it("未完成时不渲染描边词", () => {
    const wrapper = mountRows([h(ListRow, {}, () => "甲")]);
    expect(wrapper.find(".ef-list-row__word").exists()).toBe(false);
  });
});

describe("ListRow cascade", () => {
  it("行高放进 :where，消费方字阶 class 能改行高", () => {
    const rule = rowSource.match(/:where\(\.ef-list-row\)\s*\{[^}]*\}/)?.[0];
    expect(rule).toBeDefined();
    const compiled = compileScopedRule(rule!);
    expect(compiled.selector).toMatch(
      /^:where\(\.ef-list-row\[data-v-[\w-]+\]\)$/,
    );
    expect(compiled.body).toContain("line-height: 1.5");

    /* 根规则不能再用 0,2,0 把行高锁死 */
    expect(rowSource).not.toMatch(
      /(^|\n)\.ef-list-row\s*\{[^}]*line-height/,
    );
  });

  it("完成态只为普通列表降一档；行带完成行保持主色", () => {
    // 行带行由 .is-band 给 ink；这里不能再有一条 .is-band.is-completed 把它改灰
    expect(rowSource).not.toContain(".is-band.is-completed");
    expect(rowSource).toContain(".is-completed:not(.is-band):not(.is-disabled)");
    // 禁用色仍然优先
    expect(rowSource).toContain(".is-band.is-disabled");
  });

  it("描边词仍走 GhostText 与容器查询，不在组件里重画", () => {
    const template = rowSource.slice(rowSource.indexOf("<template>"));
    expect(template).toContain('<GhostText');
    expect(template).toContain('variant="outline"');
    expect(rowSource).toContain("@container (min-width: 24rem)");
    expect(rowSource).toContain("forced-colors: active");
  });
});
