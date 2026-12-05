/*
 * Combobox 的行为测试：检索（含别名）、选择、清除、多选小块、空状态、加载、禁用与表单提交。
 */
import { mount, enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { h, nextTick, ref } from "vue";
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

  it("有值时出现清除钮：点了清空并通知 null，面板保留", async () => {
    const wrapper = mount(Combobox, {
      props: { items: stations, defaultValue: "n07" },
      attrs: { "aria-label": "站点" },
      attachTo: document.body,
    });
    const input = wrapper.get('input[role="combobox"]');
    expect((input.element as HTMLInputElement).value).toBe("北区七号站");

    await wrapper.get('button[aria-label="清除"]').trigger("click");
    await flushPromises();
    await nextTick();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([null]);
    // 一次点击只能清一次，Reka 的 Cancel 自己已经写了值
    expect(wrapper.emitted("update:modelValue")).toHaveLength(1);
    expect((input.element as HTMLInputElement).value).toBe("");
    expect(wrapper.find('button[aria-label="清除"]').exists()).toBe(false);

    // 清空后再打开：列出全部选项而不是上一轮的筛选结果
    await input.trigger("focus");
    await flushPromises();
    await nextTick();
    await input.trigger("keydown", { key: "ArrowDown" });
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
    // 聚焦不再自动开面板（与参考一致），先按 ↓ 打开
    await input.trigger("keydown", { key: "ArrowDown" });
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

    // busy 挂在列表根上，而不是中性的 presentation 容器
    const listbox = document.querySelector('[role="listbox"]');
    expect(listbox?.getAttribute("aria-busy")).toBe("true");
    expect(
      document.querySelector(".ef-combobox__viewport")?.getAttribute("aria-busy"),
    ).toBeNull();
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

  it("挂载后改 disabled / invalid / required / inputId 立即生效", async () => {
    const wrapper = mount(Combobox, {
      props: { items: stations },
      attrs: { "aria-label": "站点" },
      attachTo: document.body,
    });
    const input = wrapper.get('input[role="combobox"]');

    await wrapper.setProps({ disabled: true });
    expect(input.attributes("disabled")).toBeDefined();
    await wrapper.setProps({ disabled: false });
    expect(input.attributes("disabled")).toBeUndefined();

    await wrapper.setProps({ invalid: true });
    expect(input.attributes("aria-invalid")).toBe("true");
    await wrapper.setProps({ invalid: false });
    expect(input.attributes("aria-invalid")).toBeUndefined();

    await wrapper.setProps({ required: true });
    expect(input.attributes("aria-required")).toBe("true");

    await wrapper.setProps({ inputId: "station-input" });
    expect(input.attributes("id")).toBe("station-input");
  });

  it("直接传的 aria-describedby 在挂载后也跟着更新", async () => {
    const described = ref("hint-a");
    const wrapper = mount(
      {
        setup: () => () =>
          h(Combobox, {
            items: stations,
            "aria-label": "站点",
            "aria-describedby": described.value,
          }),
      },
      { attachTo: document.body },
    );
    const input = wrapper.get('input[role="combobox"]');
    expect(input.attributes("aria-describedby")).toBe("hint-a");
    described.value = "hint-b";
    await nextTick();
    expect(input.attributes("aria-describedby")).toBe("hint-b");
  });

  it("禁用时清除钮是 disabled 的，点了也不改值", async () => {
    const wrapper = mount(Combobox, {
      props: { items: stations, defaultValue: "n07", disabled: true },
      attrs: { "aria-label": "站点" },
      attachTo: document.body,
    });
    const clear = wrapper.get('button[aria-label="清除"]');
    expect(clear.attributes("disabled")).toBeDefined();
    // 与参考一致：清除钮不在 Tab 顺序里
    expect(clear.attributes("tabindex")).toBe("-1");
    await clear.trigger("click");
    await flushPromises();
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    expect((wrapper.get('input[role="combobox"]').element as HTMLInputElement).value).toBe(
      "北区七号站",
    );
  });

  it("面板开着时清除：输入框里的旧文字也要清掉", async () => {
    const wrapper = mount(Combobox, {
      props: { items: stations, defaultValue: "n07" },
      attrs: { "aria-label": "站点" },
      attachTo: document.body,
    });
    const input = wrapper.get('input[role="combobox"]');
    await input.trigger("keydown", { key: "ArrowDown" });
    await flushPromises();
    await nextTick();
    expect(document.querySelector('[role="listbox"]')).not.toBeNull();

    await wrapper.get('button[aria-label="清除"]').trigger("click");
    await flushPromises();
    await nextTick();
    await flushPromises();

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([null]);
    expect((input.element as HTMLInputElement).value).toBe("");
    // 参考不清面板：清完还能接着选
    expect(document.querySelector('[role="listbox"]')).not.toBeNull();
  });

  it("把输入文字删空会清掉单选的模型", async () => {
    const wrapper = mount(Combobox, {
      props: { items: stations, defaultValue: "n07" },
      attrs: { "aria-label": "站点" },
      attachTo: document.body,
    });
    const input = wrapper.get('input[role="combobox"]');
    await input.trigger("keydown", { key: "ArrowDown" });
    await flushPromises();
    await input.setValue("");
    await flushPromises();
    await nextTick();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([null]);
    expect(wrapper.emitted("input-value-change")?.at(-1)).toEqual([""]);
  });

  it("面板关着时按 Esc 清掉文字和值", async () => {
    const wrapper = mount(Combobox, {
      props: { items: stations, defaultValue: "n07" },
      attrs: { "aria-label": "站点" },
      attachTo: document.body,
    });
    const input = wrapper.get('input[role="combobox"]');
    await input.trigger("keydown", { key: "Escape" });
    await flushPromises();
    await nextTick();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([null]);
    expect((input.element as HTMLInputElement).value).toBe("");
  });

  it("IME 组字期间不筛选，组字结束才更新", async () => {
    const wrapper = mount(Combobox, {
      props: { items: stations },
      attrs: { "aria-label": "站点" },
      attachTo: document.body,
    });
    const input = wrapper.get('input[role="combobox"]');
    await input.trigger("keydown", { key: "ArrowDown" });
    await flushPromises();
    await nextTick();
    expect(options()).toHaveLength(stations.length);

    await input.trigger("compositionstart");
    const el = input.element as HTMLInputElement;
    el.value = "bei";
    await input.trigger("input");
    await flushPromises();
    await nextTick();
    // 拼音阶段选项不能消失
    expect(options()).toHaveLength(stations.length);

    el.value = "北";
    await input.trigger("compositionend", { data: "北" });
    await flushPromises();
    await nextTick();
    expect(options().length).toBe(2);
  });

  it("聚焦不自动开面板；↑ / ↓ 可以循环到最后一项之后", async () => {
    const wrapper = mount(Combobox, {
      props: { items: stations },
      attrs: { "aria-label": "站点" },
      attachTo: document.body,
    });
    const input = wrapper.get('input[role="combobox"]');
    await input.trigger("focus");
    await flushPromises();
    await nextTick();
    expect(document.querySelector('[role="listbox"]')).toBeNull();

    await input.trigger("keydown", { key: "ArrowDown" });
    await flushPromises();
    await nextTick();
    expect(document.querySelector('[role="listbox"]')).not.toBeNull();

    // 四个选项（含一个禁用项）：走到底再按 ↓ 会绕回
    for (let step = 0; step < 5; step += 1) {
      await input.trigger("keydown", { key: "ArrowDown" });
      await flushPromises();
      await nextTick();
    }
    const active = input.attributes("aria-activedescendant");
    expect(active).toBeTruthy();
  });

  it("输入框带上拼写检查关闭与弹出层状态钩子", async () => {
    const wrapper = mount(Combobox, {
      props: { items: stations },
      attrs: { "aria-label": "站点" },
      attachTo: document.body,
    });
    const input = wrapper.get('input[role="combobox"]');
    expect(input.attributes("spellcheck")).toBe("false");
    expect(input.attributes("autocorrect")).toBe("off");
    expect(input.attributes("autocapitalize")).toBe("none");
    expect(input.attributes("aria-haspopup")).toBe("listbox");
    expect(input.attributes("data-popup-open")).toBeUndefined();

    await input.trigger("keydown", { key: "ArrowDown" });
    await flushPromises();
    await nextTick();
    expect(input.attributes("data-popup-open")).toBe("");

    // 没匹配上的打开态要写 data-list-empty
    await input.setValue("西");
    await flushPromises();
    await nextTick();
    expect(input.attributes("data-list-empty")).toBe("");
  });

  it("多选小块：Enter / 方向键回输入框，鼠标删块后焦点回输入框", async () => {
    const wrapper = mount(Combobox, {
      props: { items: stations, multiple: true, defaultValue: ["n07", "s03"] },
      attrs: { "aria-label": "站点" },
      attachTo: document.body,
    });
    const chip = wrapper.get(".ef-combobox__chip");
    await chip.trigger("keydown", { key: "Enter" });
    expect(document.activeElement).toBe(wrapper.get('input[role="combobox"]').element);

    await wrapper.get('button[aria-label="移除南岸三号站"]').trigger("click");
    await flushPromises();
    await nextTick();
    expect(document.activeElement).toBe(wrapper.get('input[role="combobox"]').element);
  });

  it("单选空值 required 会被浏览器约束校验拦下", async () => {
    const wrapper = mount({
      render: () =>
        h("form", [
          h(Combobox, {
            items: stations,
            name: "station",
            required: true,
            "aria-label": "站点",
          }),
        ]),
    });
    await flushPromises();
    const form = wrapper.get("form").element as HTMLFormElement;
    expect(form.checkValidity()).toBe(false);

    // 有值时通过，并且值随表单提交
    const filled = mount({
      render: () =>
        h("form", [
          h(Combobox, {
            items: stations,
            name: "station",
            required: true,
            defaultValue: "n07",
            "aria-label": "站点",
          }),
        ]),
    });
    await flushPromises();
    const filledForm = filled.get("form").element as HTMLFormElement;
    expect(filledForm.checkValidity()).toBe(true);
    expect(new FormData(filledForm).get("station")).toBe("n07");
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
