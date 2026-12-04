/*
 * Combobox 的行为测试：检索（含别名）、选择、清除、多选小块、空状态、加载、禁用与表单提交。
 */
import { mount, enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";
import Combobox from "./Combobox.vue";
import Field from "./Field.vue";

enableAutoUnmount(afterEach);

beforeEach(() => {
  // jsdom 没有 scrollIntoView：Reka 的列表在有高亮项时要把它滚进可视区，这里补个空实现
  if (!HTMLElement.prototype.scrollIntoView) {
    HTMLElement.prototype.scrollIntoView = vi.fn();
  }
});

const stations = [
  { value: "n07", label: "北区七号站", keywords: ["N-07"] },
  { value: "n12", label: "北区十二号站", keywords: ["N-12"] },
  { value: "s03", label: "南岸三号站", keywords: ["S-03"] },
  { value: "e01", label: "东线一号站", keywords: ["E-01"], disabled: true },
];

const grouped = [
  { label: "北区", items: stations.slice(0, 2) },
  { label: "其他", items: stations.slice(2) },
];

const options = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));

async function openWith(wrapper: ReturnType<typeof mount>, text: string) {
  const input = wrapper.get('input[role="combobox"]');
  await input.setValue(text);
  await flushPromises();
  await nextTick();
  return input;
}

async function clickOption(label: string) {
  const option = options().find((item) => item.textContent?.includes(label));
  expect(option, `option ${label}`).toBeTruthy();
  option!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  await flushPromises();
  await nextTick();
}

describe("Combobox", () => {
  it("输入框是有名称的 combobox，没选时显示提示", () => {
    const wrapper = mount(Combobox, {
      props: { items: stations, placeholder: "输入站名" },
      attrs: { "aria-label": "站点" },
      attachTo: document.body,
    });
    const input = wrapper.get('input[role="combobox"]');
    expect(input.attributes("aria-label")).toBe("站点");
    expect(input.attributes("placeholder")).toBe("输入站名");
    expect(input.attributes("aria-expanded")).toBe("false");
  });

  it("打字即筛选：匹配文字，也匹配别名，不分大小写", async () => {
    const wrapper = mount(Combobox, {
      props: { items: stations },
      attrs: { "aria-label": "站点" },
      attachTo: document.body,
    });

    await openWith(wrapper, "北区");
    expect(options().map((item) => item.textContent?.trim())).toEqual([
      "北区七号站",
      "北区十二号站",
    ]);

    await openWith(wrapper, "s-03");
    expect(options()).toHaveLength(1);
    expect(options()[0]?.textContent).toContain("南岸三号站");
  });

  it("一个都没匹配上时显示空状态", async () => {
    const wrapper = mount(Combobox, {
      props: { items: stations, emptyText: "查无此站" },
      attrs: { "aria-label": "站点" },
      attachTo: document.body,
    });
    await openWith(wrapper, "西");
    expect(document.body.textContent).toContain("查无此站");
    expect(options()).toHaveLength(0);
  });

  it("点一项：输入框显示文字、通知值、面板关上", async () => {
    const wrapper = mount(Combobox, {
      props: { items: stations },
      attrs: { "aria-label": "站点" },
      attachTo: document.body,
    });
    const input = await openWith(wrapper, "南");
    await clickOption("南岸三号站");

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["s03"]);
    expect((input.element as HTMLInputElement).value).toBe("南岸三号站");
    expect(document.querySelector('[role="listbox"]')).toBeNull();
  });

  it("禁用的选项选不了", async () => {
    const wrapper = mount(Combobox, {
      props: { items: stations },
      attrs: { "aria-label": "站点" },
      attachTo: document.body,
    });
    await openWith(wrapper, "东");
    const option = options().find((item) => item.textContent?.includes("东线"));
    expect(option?.getAttribute("aria-disabled")).toBe("true");
    option!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    await flushPromises();
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("有值时出现清除钮：点了清空并通知 null", async () => {
    const wrapper = mount(Combobox, {
      props: { items: stations, defaultValue: "n07" },
      attrs: { "aria-label": "站点" },
      attachTo: document.body,
    });
    const input = wrapper.get('input[role="combobox"]');
    expect((input.element as HTMLInputElement).value).toBe("北区七号站");

    await wrapper.get('button[aria-label="清除"]').trigger("click");
    await flushPromises();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([null]);
    expect((input.element as HTMLInputElement).value).toBe("");
    expect(wrapper.find('button[aria-label="清除"]').exists()).toBe(false);

    // 清空后重新聚焦：检索词也一起清掉，列出全部选项而不是上一轮的筛选结果
    await input.trigger("focus");
    await flushPromises();
    await nextTick();
    expect(options()).toHaveLength(stations.length);
  });

  it("分组：小标题在面板里，检索时空了的组不显示", async () => {
    const wrapper = mount(Combobox, {
      props: { items: grouped },
      attrs: { "aria-label": "站点" },
      attachTo: document.body,
    });
    const input = await openWith(wrapper, "");
    await input.setValue("南岸");
    await flushPromises();
    await nextTick();

    const groups = document.querySelectorAll('[role="group"]');
    expect(groups).toHaveLength(1);
    expect(groups[0]?.textContent).toContain("其他");
    expect(options()).toHaveLength(1);
  });

  it("多选：值是数组，面板不关，已选项排成小块", async () => {
    const wrapper = mount(Combobox, {
      props: { items: stations, multiple: true, defaultValue: [] },
      attrs: { "aria-label": "站点" },
      attachTo: document.body,
    });
    const input = wrapper.get('input[role="combobox"]');
    await input.trigger("focus");
    await flushPromises();
    await nextTick();
    await clickOption("北区七号站");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["n07"]]);
    expect(document.querySelector('[role="listbox"]')).not.toBeNull();

    await clickOption("南岸三号站");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([
      ["n07", "s03"],
    ]);
    expect(
      wrapper.find('button[aria-label="移除北区七号站"]').exists(),
    ).toBe(true);
    expect(
      wrapper.find('button[aria-label="移除南岸三号站"]').exists(),
    ).toBe(true);
  });

  it("多选：点叉移除，输入框空着时退格删掉最后一个", async () => {
    const wrapper = mount(Combobox, {
      props: {
        items: stations,
        multiple: true,
        defaultValue: ["n07", "n12", "s03"],
      },
      attrs: { "aria-label": "站点" },
      attachTo: document.body,
    });

    await wrapper.get('button[aria-label="移除北区十二号站"]').trigger("click");
    await flushPromises();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([
      ["n07", "s03"],
    ]);

    const input = wrapper.get('input[role="combobox"]');
    (input.element as HTMLInputElement).value = "";
    await input.trigger("keydown", { key: "Backspace" });
    await flushPromises();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["n07"]]);
  });

  it("空选项 + loading：显示正在查找，不显示没有匹配", async () => {
    const wrapper = mount(Combobox, {
      props: {
        items: [],
        filter: false,
        loading: true,
        loadingText: "正在查找…",
      },
      attrs: { "aria-label": "站点" },
      attachTo: document.body,
    });
    await openWith(wrapper, "北");
    expect(document.body.textContent).toContain("正在查找…");
    expect(document.body.textContent).not.toContain("没有匹配的选项");
  });

  it("filter=false：items 给什么就显示什么", async () => {
    const wrapper = mount(Combobox, {
      props: { items: stations, filter: false },
      attrs: { "aria-label": "站点" },
      attachTo: document.body,
    });
    await openWith(wrapper, "完全对不上的字");
    expect(options()).toHaveLength(stations.length);
  });

  it("禁用：不能输入", () => {
    const wrapper = mount(Combobox, {
      props: { items: stations, disabled: true },
      attrs: { "aria-label": "站点" },
      attachTo: document.body,
    });
    expect(
      wrapper.get('input[role="combobox"]').attributes("disabled"),
    ).toBeDefined();
  });

  it("放进 Field：错误态与帮助文字关联到输入框", () => {
    const wrapper = mount(Field, {
      props: { label: "常驻站点", help: "可以输入编号。", error: "这个站点已经停用。" },
      slots: { default: () => h(Combobox, { items: stations }) },
      attachTo: document.body,
    });
    const input = wrapper.get('input[role="combobox"]');
    expect(input.attributes("aria-invalid")).toBe("true");
    expect(input.attributes("aria-describedby")).toBeTruthy();
  });

  it("带 name 时值随表单提交；多选每个值一份", async () => {
    const wrapper = mount({
      render: () =>
        h("form", [
          h(Combobox, {
            items: stations,
            name: "station",
            defaultValue: "n12",
            "aria-label": "站点",
          }),
          h(Combobox, {
            items: stations,
            multiple: true,
            name: "route",
            defaultValue: ["n07", "s03"],
            "aria-label": "路线",
          }),
        ]),
    });
    await flushPromises();

    const form = wrapper.get("form").element as HTMLFormElement;
    const data = new FormData(form);
    expect(data.get("station")).toBe("n12");
    expect(data.getAll("route")).toEqual(["n07", "s03"]);
  });
});
