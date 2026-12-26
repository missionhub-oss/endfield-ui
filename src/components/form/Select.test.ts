/*
 * Select 的行为测试：渲染、单选、分组、多选、禁用、错误态、表单提交。
 * 视觉由演示页负责；这里保证 reka-ui 的焦点与选择语义没有被包装层弄坏，
 * 并锁住演示页的挂载契约：自动挂载时不能有面板开着，否则 body 锁会拖死演示站与组件墙。
 */
import { mount, enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { h, nextTick } from "vue";
import Select from "./Select.vue";
import SelectItem from "./SelectItem.vue";
import SelectGroup from "./SelectGroup.vue";
import SelectSeparator from "./SelectSeparator.vue";
import Field from "./Field.vue";
import SelectDemo from "./Select.demo.vue";

enableAutoUnmount(afterEach);

const regions = [
  { value: "valley", label: "四号谷地" },
  { value: "ridge", label: "北岭" },
  { value: "delta", label: "三角洲", disabled: true },
];

const options = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));

/* Reka 把焦点、定位排在零延时任务里；测试里统一等一拍 */
async function settle() {
  await flushPromises();
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
}

async function open(wrapper: ReturnType<typeof mount>) {
  await wrapper.get('[role="combobox"]').trigger("keydown", { key: "Enter" });
  await settle();
  return document.querySelector<HTMLElement>('[role="listbox"]');
}

async function clickOption(label: string) {
  const option = options().find((item) => item.textContent?.includes(label));
  expect(option, `option ${label}`).toBeTruthy();
  option!.dispatchEvent(
    new MouseEvent("click", { bubbles: true, cancelable: true, detail: 0 }),
  );
  await settle();
}

describe("Select", () => {
  it("触发器是有名称的 combobox，没选时显示占位文字", () => {
    const wrapper = mount(Select, {
      props: { items: regions, placeholder: "请选择" },
      attrs: { "aria-label": "地区" },
    });

    const trigger = wrapper.get('[role="combobox"]');
    expect(trigger.attributes("aria-label")).toBe("地区");
    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(trigger.text()).toContain("请选择");
  });

  it("打开后选一项：值变化、触发器显示文字、面板关闭", async () => {
    const wrapper = mount(Select, {
      props: { items: regions, placeholder: "请选择" },
      attrs: { "aria-label": "地区" },
    });

    const trigger = wrapper.get('[role="combobox"]');
    const listbox = await open(wrapper);
    expect(listbox).toBeTruthy();
    expect(options()).toHaveLength(3);

    await clickOption("北岭");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["ridge"]);
    expect(trigger.text()).toContain("北岭");
    expect(document.querySelector('[role="listbox"]')).toBeNull();
  });

  it("禁用项选不了", async () => {
    const wrapper = mount(Select, {
      props: { items: regions, defaultValue: "valley" },
      attrs: { "aria-label": "地区" },
    });
    await open(wrapper);

    const delta = options().find((item) => item.textContent?.includes("三角洲"));
    expect(delta?.getAttribute("aria-disabled")).toBe("true");
    delta!.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, detail: 0 }),
    );
    await flushPromises();
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("分组：读屏能读到组名，选项仍然可选中", async () => {
    const wrapper = mount(Select, {
      props: { items: regions },
      attrs: { "aria-label": "地区" },
      slots: {
        default: () => [
          h(
            SelectGroup,
            { label: "已勘探" },
            {
              default: () => [
                h(SelectItem, { value: "valley" }, () => "四号谷地"),
                h(SelectItem, { value: "ridge" }, () => "北岭"),
              ],
            },
          ),
          h(SelectSeparator),
          h(
            SelectGroup,
            { label: "未开放" },
            {
              default: () => [
                h(SelectItem, { value: "delta", disabled: true }, () => "三角洲"),
              ],
            },
          ),
        ],
      },
    });

    await open(wrapper);
    const groups = document.querySelectorAll('[role="group"]');
    expect(groups).toHaveLength(2);
    const groupLabel = groups[0]?.getAttribute("aria-labelledby");
    expect(document.getElementById(groupLabel ?? "")?.textContent).toContain(
      "已勘探",
    );
    expect(options()).toHaveLength(3);

    await clickOption("四号谷地");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["valley"]);
  });

  it("多选：值是数组，选了不关面板，触发器带计数", async () => {
    const wrapper = mount(Select, {
      props: { items: regions, multiple: true, defaultValue: [] },
      attrs: { "aria-label": "地区" },
    });
    const trigger = wrapper.get('[role="combobox"]');
    await open(wrapper);

    await clickOption("北岭");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["ridge"]]);
    expect(document.querySelector('[role="listbox"]')).not.toBeNull();

    await clickOption("四号谷地");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([
      ["ridge", "valley"],
    ]);
    // 触发器按 items 的顺序连起来：谷地在前
    expect(trigger.text()).toContain("四号谷地、北岭");
    expect(trigger.text()).toContain("2 项");
  });

  it("多选：再点一次是取消", async () => {
    const wrapper = mount(Select, {
      props: {
        items: regions,
        multiple: true,
        defaultValue: ["valley", "ridge"],
      },
      attrs: { "aria-label": "地区" },
    });
    await open(wrapper);
    await clickOption("北岭");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["valley"]]);
  });

  it("禁用：打不开，触发器带 disabled", async () => {
    const wrapper = mount(Select, {
      props: { items: regions, disabled: true },
      attrs: { "aria-label": "地区" },
    });
    const trigger = wrapper.get('[role="combobox"]');
    expect(trigger.attributes("disabled")).toBeDefined();
    await open(wrapper);
    expect(document.querySelector('[role="listbox"]')).toBeNull();
  });

  it("放进 Field：错误态、帮助文字与必填都接上", () => {
    const wrapper = mount(Field, {
      props: { label: "地区", help: "决定默认补给线", error: "请选一个地区", required: true },
      slots: { default: () => h(Select, { items: regions, placeholder: "请选择" }) },
    });

    const trigger = wrapper.get('[role="combobox"]');
    expect(trigger.attributes("aria-invalid")).toBe("true");
    expect(trigger.attributes("aria-required")).toBe("true");
    const describedBy = trigger.attributes("aria-describedby") ?? "";
    const description = describedBy
      .split(" ")
      .map(
        (id) =>
          wrapper.element
            .querySelector(`[id="${id}"]`)
            ?.textContent?.trim() ?? "",
      )
      .join(" ");
    expect(description).toContain("请选一个地区");
    expect(description).toContain("决定默认补给线");
    expect(wrapper.get(".ef-select__box").attributes("data-invalid")).toBe("");
  });

  it("受控：父级换值，触发器跟着换", async () => {
    const wrapper = mount(Select, {
      props: { items: regions, modelValue: "valley" },
      attrs: { "aria-label": "地区" },
    });
    const trigger = wrapper.get('[role="combobox"]');
    expect(trigger.text()).toContain("四号谷地");

    await wrapper.setProps({ modelValue: "ridge" });
    expect(trigger.text()).toContain("北岭");
  });

  it("带 name 时选中的值随表单提交", async () => {
    const wrapper = mount({
      render: () =>
        h("form", { id: "region-form" }, [
          h(Select, {
            items: regions,
            name: "region",
            defaultValue: "ridge",
            "aria-label": "地区",
          }),
        ]),
    });
    await flushPromises();
    await nextTick();

    const form = wrapper.get("form").element as HTMLFormElement;
    expect(new FormData(form).get("region")).toBe("ridge");
  });

  it("多选 listbox 报出 aria-multiselectable，单选不报", async () => {
    const single = mount(Select, {
      props: { items: regions },
      attrs: { "aria-label": "地区" },
    });
    const singleList = await open(single);
    expect(singleList?.getAttribute("aria-multiselectable")).toBeNull();
    single.unmount();

    const multiple = mount(Select, {
      props: { items: regions, multiple: true },
      attrs: { "aria-label": "地区" },
    });
    const multipleList = await open(multiple);
    expect(multipleList?.getAttribute("aria-multiselectable")).toBe("true");
  });

  it("面板带上触发处的主题和菱形开关", async () => {
    const wrapper = mount({
      render: () =>
        h(
          "div",
          { "data-theme": "dark", "data-choice": "diamond" },
          h(Select, { items: regions, "aria-label": "地区" }),
        ),
    });

    const listbox = await open(wrapper);
    expect(listbox?.closest("[data-theme]")?.getAttribute("data-theme")).toBe(
      "dark",
    );
    expect(listbox?.closest("[data-choice]")?.getAttribute("data-choice")).toBe(
      "diamond",
    );
  });

  it("标签可以是组件，触发器按原样渲染", () => {
    const RidgeLabel = () =>
      h("strong", { class: "ef-test-label" }, "北岭");

    const wrapper = mount(Select, {
      props: {
        items: [
          { value: "valley", label: "四号谷地" },
          { value: "ridge", label: RidgeLabel },
        ],
        defaultValue: "ridge",
      },
      attrs: { "aria-label": "地区" },
    });

    expect(wrapper.get(".ef-test-label").text()).toBe("北岭");
  });

  it("组件实例暴露真实的触发按钮", () => {
    const wrapper = mount(Select, {
      props: { items: regions },
      attrs: { "aria-label": "地区" },
    });

    const exposed = wrapper.vm as unknown as { trigger: HTMLElement | null };
    expect(exposed.trigger).toBe(wrapper.get('[role="combobox"]').element);
  });

  it("键盘：方向键移动高亮，Esc 关闭后焦点回到触发器", async () => {
    /* 焦点落在 document 上，挂到 body 里才量得到 */
    const wrapper = mount(Select, {
      props: { items: regions, defaultValue: "valley" },
      attrs: { "aria-label": "地区" },
      attachTo: document.body,
    });
    const trigger = wrapper.get('[role="combobox"]');
    (trigger.element as HTMLElement).focus();
    const listbox = await open(wrapper);
    expect(listbox).toBeTruthy();

    const valley = options().find((item) => item.textContent?.includes("四号谷地"));
    valley!.focus();
    valley!.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowDown",
        bubbles: true,
        cancelable: true,
      }),
    );
    // Reka 把移动高亮排在零延时定时器里
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();
    expect(document.querySelector("[data-highlighted]")?.textContent).toContain(
      "北岭",
    );

    document.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      }),
    );
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();
    expect(document.querySelector('[role="listbox"]')).toBeNull();
    expect(document.activeElement).toBe(trigger.element);
  });

  it("演示页挂载时不自动打开面板：不锁滚动，也不禁用面板外点击", async () => {
    mount(SelectDemo);
    await flushPromises();
    await nextTick();

    /*
     * 演示站会把同一个 demo 在亮/暗两栏各挂一次，组件墙再挂一次全部 demo。
     * 只要挂载时有一个 default-open 面板，Reka 就会锁 body 滚动并禁用 body 指针事件，
     * 组件墙还没有可见的关闭入口。打开态必须由按钮按需挂载。
     */
    expect(document.querySelector('[role="listbox"]')).toBeNull();
    expect(document.body.style.overflow).toBe("");
    expect(document.body.style.pointerEvents).toBe("");
  });

  it("点 Field 的标签也会打开面板", async () => {
    const wrapper = mount(Field, {
      props: { label: "地区" },
      slots: {
        default: () => h(Select, { items: regions, placeholder: "请选择" }),
      },
      attachTo: document.body,
    });

    /* 浏览器把 label 的点击转成按钮的合成 click（detail 0，前面没有 pointerdown） */
    wrapper
      .get("label")
      .element.dispatchEvent(
        new MouseEvent("click", { bubbles: true, cancelable: true, detail: 0 }),
      );
    await settle();

    expect(document.querySelector('[role="listbox"]')).not.toBeNull();
    expect(
      wrapper.get('[role="combobox"]').attributes("aria-expanded"),
    ).toBe("true");
  });

  it("required 交给原生 select：空值拦提交，选完值进 FormData", async () => {
    const wrapper = mount({
      render: () =>
        h("form", [
          h(Select, {
            items: regions,
            name: "region",
            required: true,
            "aria-label": "地区",
          }),
        ]),
    });
    await settle();

    const form = wrapper.get("form").element as HTMLFormElement;
    const native = wrapper.get('select[name="region"]');
    expect(native.attributes("required")).toBeDefined();
    expect(form.checkValidity()).toBe(false);

    (native.element as HTMLSelectElement).value = "ridge";
    native.element.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();

    expect(form.checkValidity()).toBe(true);
    expect(new FormData(form).get("region")).toBe("ridge");
  });

  it("禁用项留在键盘导航里，typeahead 跳过它们", async () => {
    const wrapper = mount(Select, {
      props: { items: regions },
      attrs: { "aria-label": "地区" },
      attachTo: document.body,
    });
    const trigger = wrapper.get('[role="combobox"]');
    (trigger.element as HTMLElement).focus();
    await open(wrapper);

    const listbox = document.querySelector<HTMLElement>('[role="listbox"]')!;
    const active = () => document.activeElement?.textContent?.trim();

    /* 方向键能在禁用项上停住：读屏才有机会播报“不可用” */
    listbox.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowDown",
        bubbles: true,
        cancelable: true,
      }),
    );
    await settle();
    expect(active()).toBe("北岭");

    listbox.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowDown",
        bubbles: true,
        cancelable: true,
      }),
    );
    await settle();
    expect(active()).toBe("三角洲");

    /* 禁用项上按回车不改变值 */
    (document.activeElement as HTMLElement).dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        bubbles: true,
        cancelable: true,
      }),
    );
    await settle();
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();

    /* typeahead 正常命中可用项 */
    listbox.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "北",
        bubbles: true,
        cancelable: true,
      }),
    );
    await settle();
    expect(active()).toBe("北岭");
  });

  it("typeahead 不落在禁用项上", async () => {
    const wrapper = mount(Select, {
      props: { items: regions },
      attrs: { "aria-label": "地区" },
      attachTo: document.body,
    });
    const trigger = wrapper.get('[role="combobox"]');
    (trigger.element as HTMLElement).focus();
    await open(wrapper);

    const listbox = document.querySelector<HTMLElement>('[role="listbox"]')!;
    const active = () => document.activeElement?.textContent?.trim();
    const before = active();

    /* “三”只匹配禁用的三角洲：焦点不动，不能落到禁用项上 */
    listbox.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "三",
        bubbles: true,
        cancelable: true,
      }),
    );
    await settle();
    expect(active()).toBe(before);
  });

  it("选项带 data-selected、文字在 div 里，禁用项也有 tabindex", async () => {
    const wrapper = mount(Select, {
      props: { items: regions, defaultValue: "ridge" },
      attrs: { "aria-label": "地区" },
    });
    await open(wrapper);

    const [valley, , delta] = options();
    expect(valley?.hasAttribute("data-selected")).toBe(false);
    expect(options()[1]?.getAttribute("data-selected")).toBe("");
    expect(delta?.getAttribute("tabindex")).toBe("-1");
    expect(document.querySelector(".ef-select__item-text")?.tagName).toBe(
      "DIV",
    );
  });

  it("多选写了 #value 插槽时，一项没选仍显示占位文字", async () => {
    const wrapper = mount(Select, {
      props: {
        items: regions,
        multiple: true,
        modelValue: [],
        placeholder: "不通知",
      },
      attrs: { "aria-label": "地区" },
      slots: {
        value: ({ selected }: { selected: unknown[] }) =>
          `已选 ${selected.length} 个渠道`,
      },
    });

    expect(wrapper.get('[role="combobox"]').text()).toContain("不通知");
    expect(wrapper.get('[role="combobox"]').text()).not.toContain("已选");
  });

  it("行内标签写在当前值前面，并补上缺省的可访问名称", () => {
    const labelled = mount(Select, {
      props: { items: regions, defaultValue: "ridge", inlineLabel: "地区" },
    });
    const trigger = labelled.get('[role="combobox"]');
    expect(trigger.text()).toBe("地区北岭");
    expect(trigger.attributes("aria-label")).toBe("地区");

    const named = mount(Select, {
      props: { items: regions, defaultValue: "ridge", inlineLabel: "地区" },
      attrs: { "aria-label": "按地区筛选" },
    });
    expect(named.get('[role="combobox"]').attributes("aria-label")).toBe("按地区筛选");
  });

  it("面板宽内容不裁横向溢出，长列表仍能纵向滚动", async () => {
    const wrapper = mount(Select, {
      props: { items: regions },
      attrs: { "aria-label": "地区" },
      attachTo: document.body,
    });
    await open(wrapper);

    /* 不再用 Reka 的 SelectViewport：它有内联 overflow-x: hidden 和隐藏滚动条 */
    const viewport = document.querySelector<HTMLElement>(".ef-select__viewport");
    expect(viewport).not.toBeNull();
    expect(viewport!.hasAttribute("data-reka-select-viewport")).toBe(false);
  });
});
