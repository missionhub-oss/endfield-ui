/*
 * RoundedSelect 行为测试：触发器语义、hidden 过滤、选择通知、运行时 props、
 * 表单提交/必填、Field 关联、portal 主题、键盘关闭与左右内容可访问名。
 * 浮层挂在 body 下，所以直接查 document.body。
 */
import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h, nextTick } from "vue";
import RoundedSelect from "./RoundedSelect.vue";
import RoundedSelectDemo from "./RoundedSelect.demo.vue";
import Field from "../form/Field.vue";

enableAutoUnmount(afterEach);

const options = [
  { value: "valley", label: "四号谷地" },
  { value: "wuling", label: "武陵" },
  { value: "secret", label: "未开放", hidden: true },
  { value: "other", label: "其他", disabled: true },
];

async function flush() {
  await nextTick();
  await nextTick();
  await new Promise((resolve) => window.setTimeout(resolve, 0));
  await nextTick();
}

function trigger() {
  return document.body.querySelector<HTMLElement>('[role="combobox"]');
}

function listbox() {
  return document.body.querySelector<HTMLElement>('[role="listbox"]');
}

function items() {
  return Array.from(document.body.querySelectorAll<HTMLElement>('[role="option"]'));
}

/* 鼠标点击在 jsdom 里没有 PointerEvent，用 reka 的键盘打开路径代替 */
async function open() {
  trigger()?.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    }),
  );
  await flush();
}

describe("RoundedSelect", () => {
  it("打开后渲染可见选项，跳过 hidden", async () => {
    mount(RoundedSelect, {
      props: {
        options,
        defaultOpen: true,
        defaultValue: "valley",
        "aria-label": "地区",
      },
      attachTo: document.body,
    });
    await flush();

    expect(trigger()?.getAttribute("aria-label")).toBe("地区");
    expect(trigger()?.getAttribute("aria-expanded")).toBe("true");

    expect(items()).toHaveLength(3);
    expect(items().map((item) => item.textContent?.trim())).toEqual([
      "四号谷地",
      "武陵",
      "其他",
    ]);
  });

  it("点选项后通知值", async () => {
    const wrapper = mount(RoundedSelect, {
      props: { options, defaultOpen: true, defaultValue: "valley" },
      attachTo: document.body,
    });
    await flush();

    items()[1]?.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
    await flush();

    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual(["wuling"]);
    expect(wrapper.emitted("valueChange")?.[0]).toEqual(["wuling"]);
  });

  it("禁用选项带 aria-disabled", async () => {
    mount(RoundedSelect, {
      props: { options, defaultOpen: true },
      attachTo: document.body,
    });
    await flush();

    expect(items()[2]?.getAttribute("aria-disabled")).toBe("true");
  });

  it("挂载后 disabled 变化：已打开会关闭，重新启用不会恢复面板", async () => {
    const wrapper = mount(RoundedSelect, {
      props: { options, "aria-label": "地区" },
      attachTo: document.body,
    });
    await flush();
    await open();
    expect(listbox()).not.toBeNull();

    await wrapper.setProps({ disabled: true });
    await flush();
    expect(trigger()?.hasAttribute("disabled")).toBe(true);
    expect(trigger()?.getAttribute("aria-expanded")).toBe("false");
    expect(listbox()).toBeNull();

    await wrapper.setProps({ disabled: false });
    await flush();
    expect(trigger()?.getAttribute("aria-expanded")).toBe("false");
    expect(listbox()).toBeNull();
  });

  it("挂载后 invalid / required / id 跟着 props 更新", async () => {
    const wrapper = mount(RoundedSelect, {
      props: { options, id: "first", "aria-label": "地区" },
      attachTo: document.body,
    });
    await flush();
    expect(trigger()?.id).toBe("first");

    await wrapper.setProps({ id: "second", invalid: true, required: true });
    await flush();

    expect(trigger()?.id).toBe("second");
    expect(trigger()?.getAttribute("aria-invalid")).toBe("true");
    expect(trigger()?.getAttribute("aria-required")).toBe("true");
    expect(
      document.body.querySelector(".ef-rounded-select")?.hasAttribute("data-invalid"),
    ).toBe(true);
  });

  it("name + required：空值拦住表单，选中值随表单提交", async () => {
    const Form = defineComponent({
      props: {
        value: { type: String, default: null },
      },
      setup(props) {
        return () =>
          h("form", { id: "region-form" }, [
            h(RoundedSelect, {
              options,
              name: "region",
              required: true,
              modelValue: props.value,
              "aria-label": "地区",
            }),
          ]);
      },
    });

    const empty = mount(Form, { attachTo: document.body });
    await flushPromises();
    await flush();

    const emptyForm = empty.get("form").element as HTMLFormElement;
    expect(new FormData(emptyForm).get("region")).toBe("");
    expect(emptyForm.checkValidity()).toBe(false);

    const selected = mount(Form, {
      props: { value: "secret" },
      attachTo: document.body,
    });
    await flushPromises();
    await flush();

    const form = selected.get("form").element as HTMLFormElement;
    expect(new FormData(form).get("region")).toBe("secret");
    expect(form.checkValidity()).toBe(true);
  });

  it("受控值更新后触发器与提交值一起更新，hidden 当前值仍有标签", async () => {
    const wrapper = mount(RoundedSelect, {
      props: {
        options,
        modelValue: "secret",
        name: "region",
        "aria-label": "地区",
      },
      attachTo: document.body,
    });
    await flush();

    expect(trigger()?.textContent).toContain("未开放");

    await wrapper.setProps({ modelValue: "wuling" });
    await flush();

    expect(trigger()?.textContent).toContain("武陵");
    const select = document.body.querySelector<HTMLSelectElement>(
      "select[name='region']",
    );
    expect(select?.value).toBe("wuling");
  });

  it("放进 Field：标签、错误、帮助、必填与禁用都接上", async () => {
    const wrapper = mount(Field, {
      props: {
        label: "地区",
        help: "默认补给线",
        error: "请选择地区",
        required: true,
      },
      slots: { default: () => h(RoundedSelect, { options }) },
      attachTo: document.body,
    });
    await flush();

    expect(trigger()?.getAttribute("aria-invalid")).toBe("true");
    expect(trigger()?.getAttribute("aria-required")).toBe("true");
    const describedBy = trigger()?.getAttribute("aria-describedby") ?? "";
    const description = describedBy
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent?.trim() ?? "")
      .join(" ");
    expect(description).toContain("请选择地区");
    expect(description).toContain("默认补给线");

    await wrapper.setProps({ disabled: true, error: undefined });
    await flush();

    expect(trigger()?.hasAttribute("disabled")).toBe(true);
    await open();
    expect(listbox()).toBeNull();

    /* Field 的 required 运行期切换也要传到 combobox */
    await wrapper.setProps({ disabled: false, required: false });
    await flush();
    expect(trigger()?.getAttribute("aria-required")).toBe("false");

    await wrapper.setProps({ required: true });
    await flush();
    expect(trigger()?.getAttribute("aria-required")).toBe("true");
  });

  it("portal 继承局部主题", async () => {
    mount(
      defineComponent({
        setup() {
          return () =>
            h("div", { "data-theme": "dark", "data-choice": "cyan" }, [
              h(RoundedSelect, { options, "aria-label": "地区" }),
            ]);
        },
      }),
      { attachTo: document.body },
    );
    await flush();
    await open();

    const scope = listbox()?.closest("[data-theme]");
    expect(scope?.getAttribute("data-theme")).toBe("dark");
    expect(scope?.getAttribute("data-choice")).toBe("cyan");
  });

  it("Escape 关闭后焦点回到触发器", async () => {
    mount(RoundedSelect, {
      props: { options, defaultValue: "valley", "aria-label": "地区" },
      attachTo: document.body,
    });
    await flush();
    trigger()?.focus();
    await open();
    expect(listbox()).not.toBeNull();

    document.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      }),
    );
    await flush();
    await flush();

    expect(listbox()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it("左右内容进入选项可访问名，不进入触发器标签", async () => {
    mount(RoundedSelect, {
      props: {
        "aria-label": "地区",
        defaultValue: "valley",
        defaultOpen: true,
        options: [
          { value: "valley", label: "四号谷地", left: "当前", right: "01" },
          { value: "wuling", label: "武陵", left: "待选", right: "02" },
        ],
      },
      attachTo: document.body,
    });
    await flush();

    expect(trigger()?.textContent).not.toContain("当前");
    expect(trigger()?.textContent).not.toContain("01");

    const selected = items()[0];
    expect(selected?.getAttribute("aria-selected")).toBe("true");
    expect(selected?.textContent).toContain("当前");
    expect(selected?.textContent).toContain("四号谷地");
    expect(selected?.textContent).toContain("01");
  });

  it("listbox 落在滚动视口上，选项在 listbox 内", async () => {
    mount(RoundedSelect, {
      props: { options, defaultOpen: true, defaultValue: "valley", "aria-label": "地区" },
      attachTo: document.body,
    });
    await flush();

    const viewport = document.body.querySelector(".ef-rounded-select__viewport");
    expect(listbox()).toBe(viewport);
    expect(listbox()?.classList.contains("ef-rounded-select-viewport")).toBe(true);

    /* 定位层不再是 listbox，只当 presentation */
    expect(
      document.body.querySelector(".ef-rounded-select__content")?.getAttribute(
        "role",
      ),
    ).toBe("presentation");
    expect(listbox()?.querySelectorAll('[role="option"]')).toHaveLength(3);

    /* aria-controls 指向真正的 listbox，而不是 presentation 定位层 */
    const controls = trigger()?.getAttribute("aria-controls") ?? "";
    expect(controls).not.toBe("");
    expect(document.getElementById(controls)).toBe(viewport);
  });

  it("输出参考的 DOM 钩子：data-popup-open 与 data-selected", async () => {
    mount(RoundedSelect, {
      props: { options, defaultOpen: true, defaultValue: "valley" },
      attachTo: document.body,
    });
    await flush();

    expect(
      document.body.querySelector(".ef-rounded-select__chevron")?.hasAttribute(
        "data-popup-open",
      ),
    ).toBe(true);
    expect(items()[0]?.hasAttribute("data-selected")).toBe(true);
    expect(items()[1]?.hasAttribute("data-selected")).toBe(false);
    expect(
      document.body.querySelector(".ef-rounded-select__panel")?.classList.contains(
        "ef-rounded-select-popup",
      ),
    ).toBe(true);
  });

  it("演示页挂载时不带开着的面板，也不锁滚动、不禁用面板外点击", async () => {
    mount(RoundedSelectDemo, { attachTo: document.body });
    await flushPromises();
    await flush();

    expect(listbox()).toBeNull();
    expect(document.body.style.overflow).toBe("");
    expect(document.body.style.pointerEvents).toBe("");
  });
});
