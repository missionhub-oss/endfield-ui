/*
 * Field 的行为测试：标签关联、帮助/错误的 ARIA 顺序、错误收放与中断、
 * 必填/禁用传导、空字符串语义、VNode 内容、group 结构、原生属性透传、
 * 公开类型面与原生宿主盒规则。
 *
 * 参考实现：Field.tsx 与 Field.test.tsx 的 10 组用例。
 */
import { mount } from "@vue/test-utils";
import { h, nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import type { FieldProps } from "../../types/props";
import { hostStyleText } from "../../web-host";
import Field from "./Field.vue";
import Checkbox from "./Checkbox.vue";
import Input from "./Input.vue";
import Textarea from "./Textarea.vue";
/* css: false 时样式不进 DOM，把两个边缘样式契约锁在 SFC 源码上 */
import source from "./Field.vue?raw";

async function flush() {
  await nextTick();
  await nextTick();
  await nextTick();
}

/* jsdom 不跑过渡：给所有元素挂一条不会自己结束的动画，手动放行 */
function stubAnimations() {
  let release!: () => void;
  const finished = new Promise<void>((resolve) => {
    release = resolve;
  });
  const animation = {
    effect: { getComputedTiming: () => ({ iterations: 1 }) },
    finished,
  } as unknown as Animation;

  const proto = Element.prototype as unknown as {
    getAnimations?: () => Animation[];
  };
  const original = proto.getAnimations;
  proto.getAnimations = () => [animation];

  return {
    async release() {
      release();
      await finished;
      await flush();
    },
    restore() {
      if (original) proto.getAnimations = original;
      else Reflect.deleteProperty(proto, "getAnimations");
    },
  };
}

describe("Field", () => {
  it("标签与控件关联，label 的 for 指向内部 input", () => {
    const wrapper = mount(Field, {
      props: { label: "代号" },
      slots: { default: () => h(Input) },
    });
    const label = wrapper.get("label");
    const input = wrapper.get("input.ef-input__element");

    expect(label.attributes("for")).toBe(input.attributes("id"));
    expect(label.attributes("for")).not.toBe("");
    expect(label.text()).toBe("代号");
  });

  it("帮助文字通过 aria-describedby 关联，且不进入错误态", () => {
    const wrapper = mount(Field, {
      props: { label: "代号", help: "两到十二个字母。" },
      slots: { default: () => h(Input) },
    });
    const input = wrapper.get("input.ef-input__element");
    const helpId = wrapper.get(".ef-field__help").attributes("id");

    expect(helpId).toBeTruthy();
    expect(input.attributes("aria-describedby")).toBe(helpId);
    expect(input.attributes("aria-invalid")).toBeUndefined();
    expect(wrapper.attributes("data-invalid")).toBeUndefined();
  });

  it("有 error 即为错误态，描述顺序是错误在前、帮助在后", () => {
    const wrapper = mount(Field, {
      props: { label: "代号", help: "两到十二个字母。", error: "代号不能为空。" },
      slots: { default: () => h(Input) },
    });
    const input = wrapper.get("input.ef-input__element");
    const errorId = wrapper.get(".ef-field__error").attributes("id");
    const helpId = wrapper.get(".ef-field__help").attributes("id");

    expect(input.attributes("aria-invalid")).toBe("true");
    expect(input.attributes("aria-describedby")).toBe(`${errorId} ${helpId}`);
    expect(wrapper.attributes("data-invalid")).toBe("");
  });

  it("controlId 指定控件的 id", () => {
    const wrapper = mount(Field, {
      props: { label: "代号", controlId: "codename" },
      slots: { default: () => h(Input) },
    });

    expect(wrapper.get("label").attributes("for")).toBe("codename");
    expect(wrapper.get("input").attributes("id")).toBe("codename");
  });

  it("控件上显式传的 id / disabled / invalid 优先于 Field", () => {
    const wrapper = mount(Field, {
      props: { label: "代号", disabled: true, error: "不对" },
      slots: {
        default: () =>
          h(Input, { id: "custom", disabled: false, invalid: false }),
      },
    });
    const input = wrapper.get("input");

    expect(input.attributes("id")).toBe("custom");
    expect(input.attributes("disabled")).toBeUndefined();
    expect(input.attributes("aria-invalid")).toBeUndefined();
  });

  it("required 交给控件，菱形记号对读屏隐藏；disabled 同样传导", async () => {
    const required = mount(Field, {
      props: { label: "代号", required: true },
      slots: { default: () => h(Input) },
    });
    const diamond = required.get("[data-required]");
    expect(required.get("input").attributes("required")).toBe("");
    expect(diamond.attributes("aria-hidden")).toBe("true");
    expect(required.get("label").text()).toBe("代号");

    const disabled = mount(Field, {
      props: { label: "代号", disabled: true },
      slots: { default: () => h(Input) },
    });
    expect(disabled.get("input").attributes("disabled")).toBe("");
  });

  it("多行文本也接上错误态和描述", () => {
    const wrapper = mount(Field, {
      props: { label: "备注", error: "备注过长。" },
      slots: { default: () => h(Textarea) },
    });
    const textarea = wrapper.get("textarea");
    const errorId = wrapper.get(".ef-field__error").attributes("id");

    expect(textarea.attributes("aria-invalid")).toBe("true");
    expect(textarea.attributes("aria-describedby")).toBe(errorId);
  });

  it("空字符串仍算“有”：错误行与帮助的空行都保留", () => {
    const wrapper = mount(Field, {
      props: { label: "代号", help: "", error: "" },
      slots: { default: () => h(Input) },
    });

    expect(wrapper.find(".ef-field__error-wrap").exists()).toBe(true);
    expect(wrapper.find(".ef-field__help").exists()).toBe(true);
    expect(wrapper.attributes("data-invalid")).toBe("");
    expect(wrapper.get("input").attributes("aria-invalid")).toBe("true");
  });

  it("label / help / error 可以放任意节点", () => {
    const wrapper = mount(Field, {
      props: {
        label: h("strong", { class: "rich-label" }, "代号"),
        help: h("span", { class: "rich-help" }, [
          "按 ",
          h("kbd", null, "Enter"),
          " 确认。",
        ]),
        error: h("em", { class: "rich-error" }, "必须是三位数字。"),
      },
      slots: { default: () => h(Input) },
    });

    expect(wrapper.get("label strong").text()).toBe("代号");
    expect(wrapper.get(".rich-help kbd").text()).toBe("Enter");
    expect(wrapper.get(".rich-error").text()).toBe("必须是三位数字。");
    expect(wrapper.text()).not.toContain("[object Object]");
  });

  it("原生属性、class 与事件落到根节点，不被当成 props", () => {
    const onClick = vi.fn();
    const wrapper = mount(Field, {
      props: { label: "代号" },
      attrs: {
        id: "field-native",
        class: "custom-field",
        "aria-label": "代号字段",
        "data-testid": "field",
        onClick,
      },
      slots: { default: () => h(Input) },
    });

    expect(wrapper.attributes("id")).toBe("field-native");
    expect(wrapper.attributes("aria-label")).toBe("代号字段");
    expect(wrapper.attributes("data-testid")).toBe("field");
    expect(wrapper.classes()).toContain("ef-field");
    expect(wrapper.classes()).toContain("custom-field");

    wrapper.trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("初次带错误是静止的，后来出现的才标记进场", async () => {
    const initial = mount(Field, {
      props: { label: "代号", error: "代号不能为空。" },
      slots: { default: () => h(Input) },
    });
    const initialWrap = initial.get(".ef-field__error-wrap");
    expect(initialWrap.attributes("data-entered")).toBeUndefined();
    expect(initialWrap.attributes("data-leaving")).toBeUndefined();

    const later = mount(Field, {
      props: { label: "代号" },
      slots: { default: () => h(Input) },
    });
    await later.setProps({ error: "代号太长。" });
    await flush();
    expect(later.get(".ef-field__error-wrap").attributes("data-entered")).toBe("");
  });

  it("错误撤掉：关联当场断开，那一句留着收完、对读屏隐藏", async () => {
    const motion = stubAnimations();
    try {
      const wrapper = mount(Field, {
        props: { label: "代号", help: "两到十二个字母。", error: "代号不能为空。" },
        slots: { default: () => h(Input) },
      });
      const input = wrapper.get("input");
      const helpId = wrapper.get(".ef-field__help").attributes("id");

      await wrapper.setProps({ error: undefined });
      await flush();

      const wrap = wrapper.get(".ef-field__error-wrap");
      expect(wrap.text()).toContain("代号不能为空。");
      expect(wrap.attributes("data-leaving")).toBe("");
      expect(wrap.attributes("aria-hidden")).toBe("true");
      expect(input.attributes("aria-describedby")).toBe(helpId);
      expect(input.attributes("aria-invalid")).toBeUndefined();
      expect(wrapper.attributes("data-invalid")).toBeUndefined();

      await motion.release();
      expect(wrapper.find(".ef-field__error-wrap").exists()).toBe(false);
    } finally {
      motion.restore();
    }
  });

  it("收到一半又出错：换成新的那一句，不卸载、不从 0 展开", async () => {
    const motion = stubAnimations();
    try {
      const wrapper = mount(Field, {
        props: { label: "代号", error: "代号不能为空。" },
        slots: { default: () => h(Input) },
      });

      await wrapper.setProps({ error: undefined });
      await flush();
      expect(wrapper.get(".ef-field__error-wrap").attributes("data-leaving")).toBe("");

      await wrapper.setProps({ error: "代号太长。" });
      await flush();

      const wrap = wrapper.get(".ef-field__error-wrap");
      const errorId = wrapper.get(".ef-field__error").attributes("id");
      expect(wrap.attributes("data-leaving")).toBeUndefined();
      expect(wrap.attributes("aria-hidden")).toBeUndefined();
      expect(wrap.text()).toContain("代号太长。");
      expect(wrapper.get("input").attributes("aria-describedby")).toBe(errorId);

      await motion.release();
      expect(wrapper.get(".ef-field__error-wrap").text()).toContain("代号太长。");
    } finally {
      motion.restore();
    }
  });

  it("group 渲染成 fieldset + legend，说明挂在组上、控件不抢 id", () => {
    const wrapper = mount(Field, {
      props: { label: "通知方式", group: true, help: "可以多选。" },
      slots: {
        default: () => [
          h(Checkbox, null, { default: () => "邮件" }),
          h(Checkbox, null, { default: () => "站内信" }),
        ],
      },
    });
    const fieldset = wrapper.get("fieldset");
    const legend = wrapper.get("legend");
    const helpId = wrapper.get(".ef-field__help").attributes("id");

    expect(fieldset.classes()).toContain("ef-field--group");
    expect(legend.text()).toBe("通知方式");
    expect(fieldset.attributes("aria-describedby")).toBe(helpId);
    for (const input of wrapper.findAll("input[type=checkbox]")) {
      expect(input.attributes("id")).toBeUndefined();
    }
  });

  it("group 禁用时里面的控件一起禁用，组错误照样先收起再卸载", async () => {
    const motion = stubAnimations();
    try {
      const wrapper = mount(Field, {
        props: { label: "通知方式", group: true, disabled: true, error: "至少选一种。" },
        slots: { default: () => h(Checkbox, null, { default: () => "邮件" }) },
      });
      const fieldset = wrapper.get("fieldset");
      expect(fieldset.attributes("disabled")).toBe("");
      expect(wrapper.get("input[type=checkbox]").attributes("disabled")).toBe("");

      await wrapper.setProps({ error: undefined });
      await flush();
      expect(fieldset.attributes("aria-describedby")).toBeUndefined();
      expect(fieldset.attributes("data-invalid")).toBeUndefined();
      expect(wrapper.get(".ef-field__error-wrap").attributes("data-leaving")).toBe("");

      await motion.release();
      expect(wrapper.find(".ef-field__error-wrap").exists()).toBe(false);
    } finally {
      motion.restore();
    }
  });

  it("公开 Props 类型包含原生 div / fieldset 属性", () => {
    // 漏掉 HTMLAttributes 时，这一段无法通过类型检查
    const props = {
      label: "代号",
      help: "两到十二个字母。",
      id: "field-native",
      class: "custom-field",
      role: "group",
      "aria-label": "代号字段",
      "data-testid": "field",
      onClick: () => {},
    } satisfies FieldProps;

    expect(props.id).toBe("field-native");
  });

  it("错误折叠内层只裁纵向，横向与焦点环保持可见", () => {
    /* 参考 collapseInner 是 min-h-0 min-w-0 overflow-y-clip */
    expect(source).toMatch(
      /\.ef-field__error-inner\s*\{\s*min-height:\s*0;\s*min-width:\s*0;\s*overflow-y:\s*clip;?\s*\}/,
    );
    expect(source).not.toMatch(/\.ef-field__error-inner\s*\{[^}]*overflow:\s*hidden/);
  });

  it("强制色模式不再把帮助文字单独压成 GrayText", () => {
    /* 参考没有 Field 专用 forced-colors 规则，墨色交给 UA 归到 CanvasText */
    expect(source).not.toMatch(/forced-colors[\s\S]*?\.ef-field__help\s*\{[^}]*GrayText/);
  });

  it("原生入口的宿主盒规则把 ef-field 设成块级，且跟随自定义前缀", () => {
    expect(hostStyleText("ef")).toContain("ef-field { display: block; }");
    expect(hostStyleText("acme")).toContain("acme-field { display: block; }");
  });
});
