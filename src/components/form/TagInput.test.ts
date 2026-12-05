/*
 * TagInput 的行为测试：添加、分隔符、粘贴拆分、重复/上限/自定义校验、删除与表单提交。
 * 校验只在提交边界发生，测试也只看那一次的结果；样式断言直接读 SFC 源里的规则。
 */
import { mount, enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineCustomElement, h, nextTick, ref } from "vue";
import TagInput from "./TagInput.vue";
import Field from "./Field.vue";
import tagInputSource from "./TagInput.vue?raw";

enableAutoUnmount(afterEach);

const inputOf = (wrapper: ReturnType<typeof mount>) =>
  wrapper.get("input.ef-tag-input__element");

/* scoped 样式在 jsdom 里不注入：规则级断言直接读 SFC 源 */
function rule(selector: string) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = tagInputSource.match(
    new RegExp(`${escaped}\\s*\\{([^}]*)\\}`),
  );
  return match?.[1] ?? "";
}

function declaration(block: string, property: string) {
  const clean = block.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const entry of clean.split(";")) {
    const at = entry.indexOf(":");
    if (at < 0) continue;
    if (entry.slice(0, at).trim() === property) {
      return entry.slice(at + 1).trim();
    }
  }
  return "";
}

const px = (value: string) =>
  value.endsWith("rem")
    ? Number.parseFloat(value) * 16
    : Number.parseFloat(value);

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

  it("单行垂直居中：row 不靠常驻 min-height 偏移，计数与错误图标贴底线", () => {
    const row = rule(".ef-tag-input__row");
    // content-start 留给收缩动画；单行没有余量，不会把行顶到上面
    expect(row).toContain("align-content: flex-start");
    expect(row).toContain("overflow-y: clip");
    expect(declaration(row, "transition")).toContain("min-height");

    const paddingTop = px(
      declaration(row, "padding").split(/\s+/)[0] ?? "0",
    );
    const sunkenBottom = px(
      declaration(rule(".ef-tag-input--sunken"), "border-bottom").split(
        /\s+/,
      )[0] ?? "0",
    );
    const outline = px(
      declaration(rule(".ef-tag-input--outline"), "border").split(/\s+/)[0] ??
        "0",
    );
    // 两种外框上下合计都是 2px，内容区高度一致
    expect(outline * 2).toBe(sunkenBottom);

    const trailing = rule(".ef-tag-input__trailing");
    expect(declaration(trailing, "align-self")).toBe("flex-end");

    const cases = [
      { size: "sm", top: 5, center: 15 },
      { size: "md", top: 7, center: 19 },
      { size: "lg", top: 11, center: 27 },
    ] as const;

    for (const item of cases) {
      const content =
        px(declaration(rule(`.ef-tag-input--${item.size}`), "min-height")) -
        sunkenBottom;
      const line = px(
        declaration(
          rule(`.ef-tag-input--${item.size} .ef-tag-input__element`),
          "height",
        ) || declaration(rule(".ef-tag-input__element"), "height"),
      );
      // row 仍可能被 size 规则给了 min-height；有就按它撑高，量出来会偏
      const rowMin = px(
        declaration(
          rule(`.ef-tag-input--${item.size} .ef-tag-input__row`),
          "min-height",
        ) || "0",
      );
      const rowHeight = Math.max(line + paddingTop * 2, rowMin);
      const lineTop = (content - rowHeight) / 2 + paddingTop;
      const trailingHeight = px(
        declaration(
          rule(`.ef-tag-input--${item.size} .ef-tag-input__trailing`),
          "height",
        ),
      );

      expect(lineTop, item.size).toBe(item.top);
      expect(lineTop + line / 2, item.size).toBe(item.center);
      // 右端固定高度、贴底，中心必须和首行中心重合
      expect(trailingHeight, item.size).toBe(content);
      expect(lineTop + line / 2, item.size).toBe(trailingHeight / 2);
    }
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

  it("挂载后改 disabled / invalid / required / inputId / aria-describedby 都会同步", async () => {
    const wrapper = mount(TagInput, {
      props: {
        defaultValue: [],
        disabled: false,
        invalid: false,
        required: false,
        inputId: "tags-a",
      },
      attrs: { "aria-label": "站点标签", "aria-describedby": "hint-a" },
    });
    const input = inputOf(wrapper);
    const box = () => wrapper.get(".ef-tag-input");

    expect(input.attributes("disabled")).toBeUndefined();
    expect(input.attributes("aria-invalid")).toBeUndefined();
    expect(input.attributes("required")).toBeUndefined();
    expect(input.attributes("id")).toBe("tags-a");
    expect(box().attributes("data-invalid")).toBeUndefined();
    expect(wrapper.find(".ef-tag-input__invalid").exists()).toBe(false);

    await wrapper.setProps({
      disabled: true,
      invalid: true,
      required: true,
      inputId: "tags-b",
    });

    expect(input.attributes("disabled")).toBeDefined();
    expect(input.attributes("aria-invalid")).toBe("true");
    expect(input.attributes("aria-required")).toBe("true");
    expect(input.attributes("required")).toBeDefined();
    expect(input.attributes("id")).toBe("tags-b");
    expect(box().attributes("data-invalid")).toBe("");
    expect(box().attributes("data-disabled")).toBe("");
    expect(wrapper.find(".ef-tag-input__invalid").exists()).toBe(true);

    await wrapper.setProps({
      disabled: false,
      invalid: false,
      required: false,
    });
    expect(input.attributes("disabled")).toBeUndefined();
    expect(input.attributes("aria-invalid")).toBeUndefined();
    expect(input.attributes("required")).toBeUndefined();
  });

  it("挂载后换 aria-describedby 会跟着更新", async () => {
    const hint = ref("hint-a");
    const wrapper = mount({
      setup: () => () =>
        h(TagInput, {
          "aria-label": "站点标签",
          "aria-describedby": hint.value,
        }),
    });
    const input = inputOf(wrapper);

    expect(input.attributes("aria-describedby")).toContain("hint-a");
    hint.value = "hint-b";
    await nextTick();
    expect(input.attributes("aria-describedby")).toContain("hint-b");
    expect(input.attributes("aria-describedby")).not.toContain("hint-a");
  });

  it("放进 Field 后错误态在挂载后切换也会同步", async () => {
    const wrapper = mount(Field, {
      props: { label: "站点标签" },
      slots: { default: () => h(TagInput, { defaultValue: [] }) },
    });
    const input = inputOf(wrapper);

    expect(input.attributes("aria-invalid")).toBeUndefined();
    await wrapper.setProps({ error: "至少一个标签。" });
    await nextTick();
    expect(input.attributes("aria-invalid")).toBe("true");
    expect(wrapper.get(".ef-tag-input").attributes("data-invalid")).toBe("");
  });

  it("计数带 data-count；name 为空字符串也渲染隐藏字段", () => {
    const wrapper = mount(TagInput, {
      props: { name: "", defaultValue: ["北岭", "管廊"], max: 4 },
      attrs: { "aria-label": "站点标签" },
    });

    expect(wrapper.get("[data-count]").text()).toBe("2 / 4");
    const hidden = wrapper.findAll('input[type="hidden"]');
    expect(hidden).toHaveLength(2);
    expect(hidden.map((item) => item.attributes("name"))).toEqual(["", ""]);
  });

  it("readonly 小写别名与 readOnly 等价，挂载后切换都生效", async () => {
    const wrapper = mount(TagInput, {
      props: { defaultValue: ["北岭"], readonly: true },
      attrs: { "aria-label": "只读" },
    });
    const input = inputOf(wrapper);

    expect(input.attributes("readonly")).toBeDefined();
    expect(wrapper.get(".ef-tag-input").attributes("data-readonly")).toBe("");
    expect(wrapper.find('button[aria-label="移除北岭"]').exists()).toBe(false);

    await wrapper.setProps({ readonly: false });
    expect(input.attributes("readonly")).toBeUndefined();
    expect(wrapper.find('button[aria-label="移除北岭"]').exists()).toBe(true);
  });

  it("disabled + readOnly：外框仍保留只读的透明底", () => {
    const wrapper = mount(TagInput, {
      props: { defaultValue: ["北岭"], disabled: true, readOnly: true },
      attrs: { "aria-label": "禁用只读" },
    });
    const box = wrapper.get(".ef-tag-input");

    expect(box.attributes("data-disabled")).toBe("");
    expect(box.attributes("data-readonly")).toBe("");
    // 只读规则给透明底；禁用规则只改边线与字色，不恢复底色
    expect(
      declaration(rule(".ef-tag-input[data-readonly]"), "background"),
    ).toBe("transparent");
    expect(
      declaration(rule(".ef-tag-input[data-disabled]"), "background"),
    ).toBe("");
  });

  it("class 落外框，style 与其余属性落内部 input", () => {
    const wrapper = mount(TagInput, {
      attrs: {
        "aria-label": "站点标签",
        class: "station-tags",
        style: "width: 200px",
        "data-test": "tags",
      },
    });
    const box = wrapper.get(".ef-tag-input");
    const input = inputOf(wrapper);

    expect(box.classes()).toContain("station-tags");
    expect(box.attributes("style")).toBeUndefined();
    expect(input.attributes("style")).toContain("width: 200px");
    expect(input.attributes("data-test")).toBe("tags");
  });

  it("forced-colors 只给 sunken 的聚焦线铺 Highlight，淡入用 ease-out", () => {
    const media = tagInputSource.slice(
      tagInputSource.lastIndexOf("@media (forced-colors: active)"),
    );
    expect(media).toContain(".ef-tag-input--sunken:focus-within::before");
    expect(media).not.toMatch(/\.ef-tag-input:focus-within::before/);
    expect(
      declaration(rule(".ef-tag-input__chip.is-entering"), "animation"),
    ).toContain("var(--ef-ease-exit)");
  });

  it("重复的小块在 400ms 内再次提交，不重新起算闪烁", async () => {
    vi.useFakeTimers();
    try {
      const wrapper = mount(TagInput, {
        props: { defaultValue: ["北岭"] },
        attrs: { "aria-label": "站点标签" },
      });
      const input = inputOf(wrapper);

      await input.setValue("北岭");
      await input.trigger("keydown", { key: "Enter" });
      expect(wrapper.get("[data-tag]").attributes("data-flash")).toBe("");

      vi.advanceTimersByTime(300);
      await input.trigger("keydown", { key: "Enter" });
      vi.advanceTimersByTime(150);
      await nextTick();
      // 第一次的 400ms 已经走完：没有被第二次重新起算
      expect(wrapper.get("[data-tag]").attributes("data-flash")).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });

  it("ref 暴露内部 input；focus 把 preventScroll 原样传下去", () => {
    const wrapper = mount(TagInput, {
      attrs: { "aria-label": "站点标签" },
    });
    const input = inputOf(wrapper).element as HTMLInputElement;
    const exposed = wrapper.vm as unknown as {
      input: HTMLInputElement;
      focus: (options?: FocusOptions) => void;
    };
    const spy = vi.spyOn(input, "focus");

    expect(exposed.input).toBe(input);
    exposed.focus({ preventScroll: true });
    expect(spy).toHaveBeenCalledWith({ preventScroll: true });
  });
});

/* 原生入口：自定义元素上 id 不复制给内部 input，readonly / disabled 跟着宿主走 */
const TagInputElement = defineCustomElement(TagInput, { shadowRoot: false });
if (!customElements.get("ef-tag-input-test")) {
  customElements.define("ef-tag-input-test", TagInputElement);
}

describe("TagInput 原生入口", () => {
  it("宿主 id 留在宿主；readonly 与挂载后的 disabled 生效", async () => {
    const host = document.createElement("ef-tag-input-test") as HTMLElement & {
      disabled?: boolean;
    };
    host.id = "station-tags";
    host.setAttribute("input-id", "station-tags-input");
    host.setAttribute("readonly", "");
    document.body.appendChild(host);
    await nextTick();
    await flushPromises();

    const input = host.querySelector<HTMLInputElement>(
      "input.ef-tag-input__element",
    );
    expect(input).not.toBeNull();
    expect(host.id).toBe("station-tags");
    expect(input?.id).toBe("station-tags-input");
    expect(input?.readOnly).toBe(true);
    expect(host.querySelector(".ef-tag-input")?.getAttribute("data-readonly")).toBe(
      "",
    );

    const focusSpy = vi.spyOn(input as HTMLInputElement, "focus");
    (host as HTMLElement).focus({ preventScroll: true });
    expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
    expect((host as HTMLElement & { input?: HTMLInputElement }).input).toBe(
      input,
    );

    host.disabled = true;
    await nextTick();
    await flushPromises();
    expect(input?.disabled).toBe(true);
    expect(host.querySelector(".ef-tag-input")?.getAttribute("data-disabled")).toBe(
      "",
    );

    host.remove();
  });
});
