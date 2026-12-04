/*
 * TagInput 的行为测试：添加、分隔符、粘贴拆分、重复/上限/自定义校验、删除与表单提交。
 * 校验只在提交边界发生，测试也只看那一次的结果。
 */
import { mount, enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { h, nextTick } from "vue";
import TagInput from "./TagInput.vue";
import Field from "./Field.vue";

enableAutoUnmount(afterEach);

const inputOf = (wrapper: ReturnType<typeof mount>) =>
  wrapper.get("input.ef-tag-input__element");

describe("TagInput", () => {
  it("渲染已有标签与计数", () => {
    const wrapper = mount(TagInput, {
      props: { defaultValue: ["北岭", "管廊"], max: 4 },
      attrs: { "aria-label": "站点标签" },
    });

    expect(wrapper.findAll("[data-tag]")).toHaveLength(2);
    expect(wrapper.text()).toContain("北岭");
    expect(wrapper.text()).toContain("2 / 4");
  });

  it("回车加一个标签，并通知新数组", async () => {
    const wrapper = mount(TagInput, {
      props: { defaultValue: ["北岭"] },
      attrs: { "aria-label": "站点标签" },
    });
    const input = inputOf(wrapper);
    await input.setValue("管廊");
    await input.trigger("keydown", { key: "Enter" });
    await nextTick();

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([
      ["北岭", "管廊"],
    ]);
    expect((input.element as HTMLInputElement).value).toBe("");
    expect(wrapper.text()).toContain("管廊");
  });

  it("逗号也会提交：一个词被拆成两个", async () => {
    const wrapper = mount(TagInput, {
      props: { defaultValue: [] },
      attrs: { "aria-label": "站点标签" },
    });
    const input = inputOf(wrapper);
    await input.setValue("北岭，管廊");
    await nextTick();

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([
      ["北岭", "管廊"],
    ]);
  });

  it("粘贴一串：带分隔符或换行时自己拆开", async () => {
    const wrapper = mount(TagInput, {
      props: { defaultValue: [] },
      attrs: { "aria-label": "站点标签" },
    });
    const input = inputOf(wrapper);
    const event = new Event("paste", { bubbles: true, cancelable: true });
    Object.assign(event, {
      clipboardData: { getData: () => "测绘\n信标，二号线" },
    });
    input.element.dispatchEvent(event);
    await nextTick();

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([
      ["测绘", "信标", "二号线"],
    ]);
  });

  it("重复：不添加、词留在框里、闪一下并发出 reject", async () => {
    const wrapper = mount(TagInput, {
      props: { defaultValue: ["北岭"] },
      attrs: { "aria-label": "站点标签" },
    });
    const input = inputOf(wrapper);
    await input.setValue("北岭");
    await input.trigger("keydown", { key: "Enter" });
    await nextTick();

    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    expect((input.element as HTMLInputElement).value).toBe("北岭");
    expect(wrapper.get("[data-tag]").attributes("data-flash")).toBe("");
    expect(wrapper.emitted("reject")?.at(-1)?.[1]).toBe("duplicate");
  });

  it("上限：到数了不再添加，计数是满的", async () => {
    const wrapper = mount(TagInput, {
      props: { defaultValue: ["一", "二"], max: 2 },
      attrs: { "aria-label": "站点标签" },
    });
    const input = inputOf(wrapper);
    await input.setValue("三");
    await input.trigger("keydown", { key: "Enter" });
    await nextTick();

    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    expect(wrapper.emitted("reject")?.at(-1)).toEqual([
      "三",
      "max",
      undefined,
    ]);
    expect(wrapper.get(".ef-tag-input__count").text()).toBe("2 / 2");
  });

  it("自定义校验：返回的那句话交给 reject", async () => {
    const wrapper = mount(TagInput, {
      props: {
        defaultValue: [],
        validate: (text: string) =>
          /^[A-Za-z0-9]{2,6}$/.test(text)
            ? null
            : `“${text}”不是两到六个字母或数字。`,
      },
      attrs: { "aria-label": "代号" },
    });
    const input = inputOf(wrapper);
    await input.setValue("!");
    await input.trigger("keydown", { key: "Enter" });
    await nextTick();

    expect(wrapper.emitted("reject")?.at(-1)).toEqual([
      "!",
      "invalid",
      "“!”不是两到六个字母或数字。",
    ]);
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("点删除叉移除标签；退格在空输入时删最后一个", async () => {
    const wrapper = mount(TagInput, {
      props: { defaultValue: ["北岭", "管廊"] },
      attrs: { "aria-label": "站点标签" },
    });

    await wrapper.get('button[aria-label="移除北岭"]').trigger("click");
    await flushPromises();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["管廊"]]);

    const input = inputOf(wrapper);
    (input.element as HTMLInputElement).value = "";
    await input.trigger("keydown", { key: "Backspace" });
    await flushPromises();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([[]]);
  });

  it("失焦时把没提交的词加进去", async () => {
    const wrapper = mount(TagInput, {
      props: { defaultValue: [] },
      attrs: { "aria-label": "站点标签" },
    });
    const input = inputOf(wrapper);
    await input.setValue("压边");
    await input.trigger("blur");
    await nextTick();

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["压边"]]);
  });

  it("禁用与只读：不能加、删除叉不出现", async () => {
    const disabled = mount(TagInput, {
      props: { defaultValue: ["北岭"], disabled: true },
      attrs: { "aria-label": "禁用" },
    });
    expect(inputOf(disabled).attributes("disabled")).toBeDefined();
    expect(disabled.find('button[aria-label="移除北岭"]').exists()).toBe(false);

    const readOnly = mount(TagInput, {
      props: { defaultValue: ["北岭"], readOnly: true },
      attrs: { "aria-label": "只读" },
    });
    expect(inputOf(readOnly).attributes("readonly")).toBeDefined();
    expect(readOnly.find('button[aria-label="移除北岭"]').exists()).toBe(false);
  });

  it("放进 Field：错误态、帮助文字与必填都接上", () => {
    const wrapper = mount(Field, {
      props: { label: "站点标签", help: "回车分开。", error: "至少一个标签。", required: true },
      slots: { default: () => h(TagInput, { defaultValue: [] }) },
    });
    const input = inputOf(wrapper);
    expect(input.attributes("aria-invalid")).toBe("true");
    expect(input.attributes("aria-required")).toBe("true");
    expect(input.attributes("required")).toBeDefined();

    const describedBy = input.attributes("aria-describedby") ?? "";
    const text = describedBy
      .split(" ")
      .map(
        (id) =>
          wrapper.element
            .querySelector(`[id="${id}"]`)
            ?.textContent?.trim() ?? "",
      )
      .join(" ");
    expect(text).toContain("至少一个标签");
    expect(text).toContain("回车分开");
  });

  it("带 name 时每个标签提交一份", () => {
    const wrapper = mount({
      render: () =>
        h("form", [
          h(TagInput, {
            name: "tags",
            defaultValue: ["北岭", "管廊"],
            "aria-label": "站点标签",
          }),
        ]),
    });
    const data = new FormData(wrapper.get("form").element as HTMLFormElement);
    expect(data.getAll("tags")).toEqual(["北岭", "管廊"]);
  });
});
