/*
 * OtpInput 的行为测试：逐格输入、粘贴、退格、方向键、完成事件、掩码、
 * 字符过滤、分组、Field 关联与表单提交。
 * 另锁住 R3 复核修过的边界：动态 prop、aria-labelledby、隐藏字段、
 * 非法粘贴、只读+禁用、Tab 停靠点、事件语义、快捷键、DOM 钩子和样式契约。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { mount, enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { h, defineCustomElement, nextTick } from "vue";
import OtpInput from "./OtpInput.vue";
import Field from "./Field.vue";

enableAutoUnmount(afterEach);

/* vitest 配了 css:false，样式不会进 jsdom；直接读 SFC / demo 源做契约检查 */
const sfc = readFileSync(
  resolve(process.cwd(), "src/components/form/OtpInput.vue"),
  "utf8",
);
const style = sfc.slice(sfc.indexOf("<style"), sfc.lastIndexOf("</style>"));
const demo = readFileSync(
  resolve(process.cwd(), "src/components/form/OtpInput.demo.vue"),
  "utf8",
);

const slotsOf = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll<HTMLInputElement>("input.ef-otp__input");

function mountOtp(props: Record<string, unknown> = {}) {
  return mount(OtpInput, {
    props: { ariaLabel: "口令", ...props },
    attachTo: document.body,
  });
}

function pasteOn(element: HTMLElement, text: string) {
  const event = new Event("paste", { bubbles: true, cancelable: true });
  Object.assign(event, { clipboardData: { getData: () => text } });
  element.dispatchEvent(event);
  return event;
}

describe("OtpInput", () => {
  it("默认六格；格子可访问名称正确，整组只占一个 Tab 停靠点", () => {
    const wrapper = mountOtp({ ariaLabel: "交接口令" });
    const slots = slotsOf(wrapper);
    expect(slots).toHaveLength(6);
    expect(wrapper.get('[role="group"]').attributes("aria-labelledby")).toBeTruthy();
    expect(slots[1]?.attributes("aria-label")).toBe("第 2 位，共 6 位");
    expect(slots[0]?.attributes("tabindex")).toBe("0");
    expect(slots[1]?.attributes("tabindex")).toBe("-1");
  });

  it("原生 aria-labelledby 写法也能接住，组和第一格都指过去", () => {
    const wrapper = mount(OtpInput, {
      attrs: { "aria-labelledby": "outer-label" },
      attachTo: document.body,
    });
    expect(wrapper.get('[role="group"]').attributes("aria-labelledby")).toBe(
      "outer-label",
    );
    expect(slotsOf(wrapper)[0]?.attributes("aria-labelledby")).toBe(
      "outer-label",
    );
    /* 没有 aria-label 时不生成隐藏文字，免得两个名字打架 */
    expect(wrapper.find("span[hidden]").exists()).toBe(false);
  });

  it("打一位跳一格，值随之变化", async () => {
    const wrapper = mountOtp({ length: 4 });
    const slots = slotsOf(wrapper);
    await slots[0]!.setValue("2");
    await flushPromises();
    await nextTick();
    expect(document.activeElement).toBe(slots[1]!.element);

    await slots[1]!.setValue("0");
    await flushPromises();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["20"]);
  });

  it("粘贴一整串分到各格，空白去掉", async () => {
    const wrapper = mountOtp();
    const slots = slotsOf(wrapper);
    pasteOn(slots[0]!.element, "204 157");
    await flushPromises();
    await nextTick();

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["204157"]);
    expect(slots.map((slot) => slot.element.value)).toEqual([
      "2",
      "0",
      "4",
      "1",
      "5",
      "7",
    ]);
  });

  it("组合输入缓冲到 compositionend，再一次性分格", async () => {
    const wrapper = mountOtp({ length: 4 });
    const first = slotsOf(wrapper)[0]!.element;

    first.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
    first.value = "2";
    first.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
    await nextTick();
    /* 组合中不提前写入，等 IME 收口 */
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();

    first.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
    await flushPromises();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["2"]);
  });

  it("Backspace 删当前位并退一格；方向键在格间走", async () => {
    const wrapper = mountOtp({ length: 4, defaultValue: "1234" });
    const slots = slotsOf(wrapper);

    slots[2]!.element.focus();
    await slots[2]!.trigger("keydown", { key: "Backspace" });
    await flushPromises();
    await nextTick();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["124"]);
    expect(document.activeElement).toBe(slots[1]!.element);

    await slots[1]!.trigger("keydown", { key: "ArrowRight" });
    expect(document.activeElement).toBe(slots[2]!.element);
    await slots[2]!.trigger("keydown", { key: "ArrowLeft" });
    expect(document.activeElement).toBe(slots[1]!.element);
  });

  it("Ctrl/Cmd+Backspace 清空整串；Ctrl/Cmd+方向键跳到两端", async () => {
    const wrapper = mountOtp({ length: 6, defaultValue: "204157" });
    const slots = slotsOf(wrapper);

    await slots[3]!.trigger("keydown", { key: "ArrowLeft", ctrlKey: true });
    expect(document.activeElement).toBe(slots[0]!.element);

    await slots[0]!.trigger("keydown", { key: "ArrowRight", ctrlKey: true });
    expect(document.activeElement).toBe(slots[5]!.element);

    await slots[0]!.trigger("keydown", { key: "Backspace", metaKey: true });
    await flushPromises();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([""]);
    expect(document.activeElement).toBe(slots[0]!.element);
  });

  it("RTL 下左右方向键对调：视觉往右才是往后", async () => {
    const wrapper = mountOtp({ length: 4, defaultValue: "1234" });
    wrapper.get('[role="group"]').element.setAttribute("dir", "rtl");
    const slots = slotsOf(wrapper);

    await slots[1]!.trigger("keydown", { key: "ArrowLeft" });
    expect(document.activeElement).toBe(slots[2]!.element);

    await slots[2]!.trigger("keydown", { key: "ArrowRight" });
    expect(document.activeElement).toBe(slots[1]!.element);
  });

  it("填满时只通知一次 complete", async () => {
    const wrapper = mountOtp({ length: 4, defaultValue: "123" });
    await slotsOf(wrapper)[3]!.setValue("4");
    await flushPromises();
    await nextTick();

    expect(wrapper.emitted("complete")).toHaveLength(1);
    expect(wrapper.emitted("complete")?.[0]).toEqual(["1234"]);
  });

  it("已填满时再粘贴完整码，会再通知一次 complete，但不重复回写父级", async () => {
    const wrapper = mountOtp({ defaultValue: "204157" });
    pasteOn(slotsOf(wrapper)[0]!.element, "204157");
    await flushPromises();
    await nextTick();

    expect(wrapper.emitted("complete")).toHaveLength(1);
    expect(wrapper.emitted("complete")?.[0]).toEqual(["204157"]);
    /* 归一化后值没变，早退：父级收不到多余的 update */
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("外部程序化塞满码不发 complete、不启动自动提交", async () => {
    const wrapper = mountOtp({ length: 4, defaultValue: "12" });
    await wrapper.setProps({ modelValue: "1234" });
    await flushPromises();
    expect(wrapper.emitted("complete")).toBeUndefined();
  });

  it("初始值里的空白 / 小写只在显示层归一化，不偷偷回写父级", async () => {
    const wrapper = mountOtp({
      length: 4,
      type: "alphanumeric",
      uppercase: true,
      defaultValue: " n7 ",
    });
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    expect(wrapper.emitted("complete")).toBeUndefined();
    expect(slotsOf(wrapper).map((slot) => slot.element.value)).toEqual([
      "N",
      "7",
      "",
      "",
    ]);
  });

  it("numeric 不收字母；alphanumeric 收，uppercase 把值变成大写", async () => {
    const numeric = mountOtp({ length: 4, ariaLabel: "数字" });
    await slotsOf(numeric)[0]!.setValue("a1");
    await flushPromises();
    expect(numeric.emitted("update:modelValue")?.at(-1)).toEqual(["1"]);

    const alpha = mountOtp({
      length: 4,
      type: "alphanumeric",
      uppercase: true,
      ariaLabel: "编号",
    });
    await slotsOf(alpha)[0]!.setValue("n7k");
    await flushPromises();
    expect(alpha.emitted("update:modelValue")?.at(-1)).toEqual(["N7K"]);
  });

  it("mask 用密码框；第一格唤出一次性验证码", () => {
    const wrapper = mountOtp({ length: 3, mask: true });
    const slots = slotsOf(wrapper);
    expect(slots[0]?.attributes("type")).toBe("password");
    expect(slots[0]?.attributes("autocomplete")).toBe("one-time-code");
    expect(slots[1]?.attributes("autocomplete")).toBe("off");
    expect(slots[0]?.attributes("inputmode")).toBe("numeric");
  });

  it("粘贴空串或全非法字符时挡住默认粘贴，值不动", async () => {
    const wrapper = mountOtp({ length: 4, defaultValue: "20" });
    const event = pasteOn(slotsOf(wrapper)[0]!.element, "ab  ");
    await flushPromises();

    expect(event.defaultPrevented).toBe(true);
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    expect(wrapper.emitted("complete")).toBeUndefined();
  });

  it("groupSize 每几格加一道短横，读屏不读，位置在分组之间", () => {
    const wrapper = mountOtp({ length: 6, groupSize: 3 });
    const separators = wrapper.findAll(".ef-otp__separator");
    expect(separators).toHaveLength(1);
    expect(separators[0]?.attributes("aria-hidden")).toBe("true");
    expect(separators[0]?.attributes("data-separator")).toBe("");
    /* 短横左边是第 3 格、右边是第 4 格（每格外面包一层 span） */
    const separator = separators[0]!.element;
    expect(
      (separator.previousElementSibling?.firstElementChild as HTMLElement).className,
    ).toBe("ef-otp__input");
    expect(
      wrapper.findAll(".ef-otp__slot")[2]!.element.nextElementSibling,
    ).toBe(separator);
  });

  it("错误、禁用、只读三种状态", async () => {
    const invalid = mountOtp({ length: 3, invalid: true, ariaLabel: "错误" });
    expect(invalid.get('[role="group"]').attributes("data-invalid")).toBe("");
    for (const slot of slotsOf(invalid)) {
      expect(slot.attributes("aria-invalid")).toBe("true");
    }

    const disabled = mountOtp({ length: 3, disabled: true, ariaLabel: "禁用" });
    for (const slot of slotsOf(disabled)) {
      expect(slot.attributes("disabled")).toBeDefined();
    }

    const readOnly = mountOtp({
      length: 3,
      readOnly: true,
      defaultValue: "12",
      ariaLabel: "只读",
    });
    for (const slot of slotsOf(readOnly)) {
      expect(slot.attributes("readonly")).toBeDefined();
    }
    await slotsOf(readOnly)[2]!.trigger("keydown", { key: "Backspace" });
    expect(readOnly.emitted("update:modelValue")).toBeUndefined();
  });

  it("挂载后切换 disabled / invalid / required / id 都立即生效", async () => {
    const wrapper = mountOtp({ length: 3, id: "code", ariaLabel: "口令" });
    const root = () => wrapper.get('[role="group"]');

    await wrapper.setProps({ disabled: true, invalid: true, required: true });
    expect(root().attributes("data-disabled")).toBe("");
    expect(root().attributes("data-invalid")).toBe("");
    expect(root().attributes("data-required")).toBe("");
    for (const slot of slotsOf(wrapper)) {
      expect(slot.attributes("disabled")).toBeDefined();
      expect(slot.attributes("required")).toBeDefined();
      /* 禁用压过错误：读屏只报禁用，参考的 aria-invalid 也这么抑制 */
      expect(slot.attributes("aria-invalid")).toBeUndefined();
    }

    await wrapper.setProps({ disabled: false, invalid: false, required: false });
    expect(root().attributes("data-disabled")).toBeUndefined();
    expect(root().attributes("data-invalid")).toBeUndefined();
    for (const slot of slotsOf(wrapper)) {
      expect(slot.attributes("disabled")).toBeUndefined();
    }

    await wrapper.setProps({ id: "other" });
    expect(slotsOf(wrapper)[0]?.attributes("id")).toBe("other");
  });

  it("禁用 + 只读同时出现时仍带 data-readonly（参考的透明底）", () => {
    const wrapper = mountOtp({
      length: 3,
      disabled: true,
      readOnly: true,
      ariaLabel: "禁用只读",
    });
    expect(wrapper.get('[role="group"]').attributes("data-disabled")).toBe("");
    expect(wrapper.get('[role="group"]').attributes("data-readonly")).toBe("");
    /* 只读先写透明边线 / 透明底，禁用只改边线与字色，不把底铺回来 */
    expect(style).toMatch(
      /\.ef-otp\[data-readonly\] \.ef-otp__slot\s*\{[^}]*border-color:\s*transparent[^}]*background:\s*transparent/,
    );
    const disabledRule = style.match(
      /\.ef-otp\[data-disabled\] \.ef-otp__slot\s*\{([^}]*)\}/,
    );
    expect(disabledRule?.[1]).not.toMatch(/background/);
  });

  it("样式契约：聚焦墨线 2px、收放用快/基两档时长", () => {
    expect(style).toMatch(
      /\.ef-otp--sunken \.ef-otp__slot::before\s*\{[^}]*bottom:\s*-2px[^}]*height:\s*2px[^}]*scale:\s*0 1/,
    );
    expect(style).toMatch(
      /\.ef-otp__slot:focus-within::before\s*\{[^}]*scale:\s*1 1[^}]*transition-duration:\s*var\(--ef-duration-base\)/,
    );
    expect(style).toMatch(
      /\.ef-otp__slot::before\s*\{[^}]*transition:\s*scale var\(--ef-duration-fast\)/,
    );
  });

  it("Tab 停靠点跟着值走：外部改值、缩短 length 都不会留在死位置", async () => {
    const wrapper = mountOtp({ length: 6, defaultValue: "12" });
    const tabStop = () =>
      slotsOf(wrapper).findIndex((slot) => slot.attributes("tabindex") === "0");

    expect(tabStop()).toBe(2);

    await wrapper.setProps({ modelValue: "1234" });
    await nextTick();
    expect(tabStop()).toBe(4);

    await wrapper.setProps({ length: 4 });
    await nextTick();
    expect(tabStop()).toBe(3);
    /* 缩长度后仍只有一个 Tab 停靠点 */
    expect(
      slotsOf(wrapper).filter((slot) => slot.attributes("tabindex") === "0"),
    ).toHaveLength(1);
  });

  it("可见格 pattern 一位一格；隐藏字段 pattern 是整串", () => {
    const numeric = mountOtp({ length: 4 });
    expect(slotsOf(numeric)[0]?.attributes("pattern")).toBe("\\d{1}");
    expect(numeric.get("input.ef-otp__sr").attributes("pattern")).toBe(
      "\\d{4}",
    );

    const alpha = mountOtp({ length: 5, type: "alphanumeric" });
    expect(slotsOf(alpha)[0]?.attributes("pattern")).toBe("[a-zA-Z0-9]{1}");
  });

  it("隐藏校验字段：组外兄弟、只读、输入模式与自动填充回写", async () => {
    const wrapper = mountOtp({ length: 4, id: "code", readOnly: true });
    const group = wrapper.get('[role="group"]').element;
    const hidden = wrapper.get<HTMLInputElement>("input.ef-otp__sr");
    expect(hidden.element.parentElement).toBe(group.parentElement);
    expect(group.contains(hidden.element)).toBe(false);
    expect(hidden.attributes("readonly")).toBeDefined();
    expect(hidden.attributes("inputmode")).toBe("numeric");
    expect(hidden.attributes("id")).toBe("code-hidden-input");

    const editable = mountOtp({ length: 4, id: "code2", name: "code" });
    const editableHidden = editable.get<HTMLInputElement>("input.ef-otp__sr");
    /* 有 name 时参考不给隐藏字段 id，避免和宿主 / 第一格重复 */
    expect(editableHidden.attributes("id")).toBeUndefined();
    editableHidden.element.value = "2041";
    await editableHidden.trigger("change");
    await flushPromises();
    await nextTick();
    expect(editable.emitted("update:modelValue")?.at(-1)).toEqual(["2041"]);
    /* 自动填充写进来后焦点落在末格，和 Base UI 一致 */
    expect(document.activeElement).toBe(slotsOf(editable)[3]!.element);
  });

  it("DOM 钩子：后续格 id、data-filled / data-focused / data-complete", async () => {
    const wrapper = mountOtp({
      length: 4,
      id: "code",
      defaultValue: "20",
      ariaLabel: "口令",
    });
    const slots = slotsOf(wrapper);
    expect(slots.map((slot) => slot.attributes("id"))).toEqual([
      "code",
      "code-2",
      "code-3",
      "code-4",
    ]);

    const root = () => wrapper.get('[role="group"]');
    expect(root().attributes("data-filled")).toBe("");
    expect(root().attributes("data-complete")).toBeUndefined();
    expect(slots[0]?.attributes("data-filled")).toBe("");
    expect(slots[2]?.attributes("data-filled")).toBeUndefined();

    slots[0]!.element.focus();
    await nextTick();
    expect(root().attributes("data-focused")).toBe("");

    await wrapper.setProps({ modelValue: "2041" });
    await nextTick();
    expect(root().attributes("data-complete")).toBe("");
    expect(slots[0]?.attributes("data-complete")).toBe("");
  });

  it("ref 露出整排根节点与 focus；迁移代码不用改走 $el", async () => {
    const wrapper = mountOtp({ length: 4, defaultValue: "20" });
    const exposed = wrapper.vm as unknown as {
      el: HTMLElement | null;
      focus: () => void;
    };
    expect(exposed.el).toBe(wrapper.get('[role="group"]').element);
    exposed.focus();
    await nextTick();
    expect(document.activeElement).toBe(slotsOf(wrapper)[2]!.element);
  });

  it("放进 Field：标签、帮助、错误、禁用与必填都接上，点标签聚焦第一格", async () => {
    const wrapper = mount(Field, {
      props: {
        label: "交接口令",
        help: "六位数字。",
        error: "口令不对。",
        required: true,
      },
      slots: { default: () => h(OtpInput, { length: 4 }) },
      attachTo: document.body,
    });
    const slots = slotsOf(wrapper);

    expect(slots[0]?.attributes("required")).toBeDefined();
    expect(slots[0]?.attributes("aria-invalid")).toBe("true");
    expect(slots[0]?.attributes("aria-describedby")).toBeTruthy();
    expect(wrapper.get('[role="group"]').attributes("aria-labelledby")).toBeTruthy();
    expect(slots[1]?.attributes("aria-label")).toBe("第 2 位，共 4 位");

    /*
     * jsdom 不实现点击 label 激活控件，这里验证关联本身：
     * label 的 for 指向第一格，浏览器点标签就会聚焦它。
     */
    const label = wrapper.get("label");
    const target = label.attributes("for");
    expect(target).toBeTruthy();
    expect(document.getElementById(target!)?.className).toBe("ef-otp__input");
    expect(document.getElementById(target!)).toBe(slots[0]!.element);
  });

  it("带 name 时拼起来的值随表单提交", async () => {
    const wrapper = mount({
      render: () =>
        h("form", [
          h(OtpInput, {
            length: 4,
            name: "code",
            defaultValue: "2041",
            ariaLabel: "口令",
          }),
        ]),
    });
    await flushPromises();

    const data = new FormData(wrapper.get("form").element as HTMLFormElement);
    expect(data.get("code")).toBe("2041");
  });

  it("样式契约：根布局在 :where() 里可被普通 class 覆盖", () => {
    expect(style).toMatch(/:where\(\.ef-otp\)\s*\{[^}]*display:\s*flex/);
    expect(style).toMatch(/:where\(\.ef-otp\)\s*\{[^}]*gap:\s*0\.5rem/);
    expect(style).toMatch(/:where\(\.ef-otp--sm\)\s*\{[^}]*gap:\s*0\.375rem/);
    /* 默认布局规则不能留在 0,2,0 的 .ef-otp 里 */
    expect(style).not.toMatch(/(^|\n)\.ef-otp\s*\{/);
  });

  it("样式契约：格子 32/40/56px、可收窄；短横 8×2px", () => {
    expect(style).toMatch(/\.ef-otp__slot\s*\{[^}]*width:\s*2\.5rem/);
    expect(style).toMatch(/\.ef-otp__slot\s*\{[^}]*height:\s*2\.5rem/);
    /* flex 允许收缩，窄容器里格子等比变窄、不换行 */
    expect(style).toMatch(/\.ef-otp__slot\s*\{[^}]*flex:\s*0 1 auto/);
    expect(style).toMatch(/\.ef-otp--sm \.ef-otp__slot\s*\{[^}]*2rem/);
    expect(style).toMatch(/\.ef-otp--lg \.ef-otp__slot\s*\{[^}]*3\.5rem/);
    expect(style).toMatch(
      /\.ef-otp__separator\s*\{[^}]*width:\s*0\.5rem[^}]*height:\s*2px/,
    );
  });

  it("强制色契约：Highlight 底只给 sunken 的聚焦线", () => {
    const media = style.slice(style.indexOf("@media (forced-colors: active)"));
    expect(media).toMatch(
      /\.ef-otp--sunken\s+\.ef-otp__slot:focus-within::before\s*\{\s*background:\s*Highlight/,
    );
    expect(media).not.toMatch(
      /(^|\n)\s*\.ef-otp__slot:focus-within::before\s*\{/,
    );
  });

  it("演示站契约：InField 用库的 action 按钮、max-w-sm 宽、状态字 14px", () => {
    expect(demo).toMatch(/<Button[\s\S]*?variant="action"/);
    expect(demo).toMatch(/novalidate/);
    expect(demo).toMatch(/\.form-narrow\s*\{[^}]*max-width:\s*24rem/);
    expect(demo).toMatch(/\.status\s*\{[^}]*font-size:\s*var\(--ef-text-sm\)/);
  });
});

describe("OtpInput 原生入口", () => {
  /*
   * 多根节点（组 + 隐藏校验字段）要一起挂进 light DOM 宿主里；
   * 隐藏字段必须是组的兄弟，迁移方按参考写的 `+ input` 选择器才成立。
   */
  const tag = "ef-otp-input-test";

  if (!customElements.get(tag)) {
    customElements.define(
      tag,
      defineCustomElement(OtpInput as never, { shadowRoot: false }),
    );
  }

  async function settle() {
    for (let i = 0; i < 6; i++) {
      await nextTick();
      await Promise.resolve();
    }
  }

  it("宿主里同时渲染组与隐藏字段，隐藏字段在组外", async () => {
    const host = document.createElement(tag);
    host.setAttribute("aria-label", "口令");
    host.setAttribute("length", "4");
    document.body.appendChild(host);
    await settle();

    const group = host.querySelector('[role="group"]');
    const hidden = host.querySelector("input.ef-otp__sr");
    expect(group).not.toBeNull();
    expect(hidden).not.toBeNull();
    expect(group!.contains(hidden)).toBe(false);
    expect(hidden!.parentElement).toBe(host);
    expect(host.querySelectorAll("input.ef-otp__input")).toHaveLength(4);
    host.remove();
  });
});
