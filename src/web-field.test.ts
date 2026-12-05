/*
 * 原生 light DOM 的 Field 上下文桥：复现注册顺序倒置（控件先于 Field 升级），
 * 以及 Field 属性变化后控件应立刻收到新状态。
 *
 * 只跑这个文件：npx vitest run src/web-field.test.ts
 */
import { defineCustomElement, nextTick } from "vue";
import { afterEach, describe, expect, it } from "vitest";
import Field from "./components/form/Field.vue";
import Checkbox from "./components/form/Checkbox.vue";
import DatePicker from "./components/form/DatePicker.vue";
import Input from "./components/form/Input.vue";
import { installFieldBridge } from "./web-field";

installFieldBridge();

let prefix = 0;

/* 和 src/web.ts 一样用 light DOM 自定义元素注册 */
function define(tag: string, component: unknown) {
  if (customElements.get(tag)) return;
  customElements.define(
    tag,
    defineCustomElement(component as never, {
      shadowRoot: false,
      configureApp(app) {
        app.config.idPrefix = `t${++prefix}`;
      },
    }),
  );
}

async function settle() {
  for (let i = 0; i < 8; i++) {
    await nextTick();
    await Promise.resolve();
  }
}

/*
 * 子元素先注册：index.ts 里 Checkbox / DatePicker 就排在 Field 前面。
 * 这样 DOM 解析完时子元素先升级，Field 还没升级，复现报告里的静态组合。
 */
define("ef-checkbox", Checkbox);
define("ef-date-picker", DatePicker);

afterEach(async () => {
  /*
   * 先拆自定义元素宿主，让每个独立 app 在锚点还在时完成卸载；
   * 直接清 body.innerHTML 会让日期面板的 Teleport 锚点先消失，卸载时报错。
   */
  for (const host of Array.from(
    document.body.querySelectorAll("ef-field, ef-checkbox, ef-input, ef-date-picker"),
  )) {
    host.remove();
  }
  await settle();
  document.body.innerHTML = "";
  await settle();
});

describe("web Field bridge", () => {
  it("Field 晚于控件升级时，控件仍拿到 id / describedby / invalid / required", async () => {
    document.body.innerHTML = `
      <ef-field label="同意条款" help="继续前必须同意。" error="请先勾选。" required>
        <ef-checkbox>我已阅读</ef-checkbox>
      </ef-field>
      <ef-field label="发车日期" help="两天内可选。" error="必填。" required>
        <ef-date-picker></ef-date-picker>
      </ef-field>
    `;
    await settle();

    /* 父元素这时才升级，子元素的 app 已经挂好了 */
    define("ef-field", Field);
    await settle();

    for (const [selector, controlSelector] of [
      ["ef-field", "input[type=checkbox]"],
      ["ef-field:last-of-type", "button.ef-date-field__trigger"],
    ] as const) {
      const field = document.querySelector(selector)!;
      const label = field.querySelector<HTMLElement>(".ef-field__label")!;
      const control = field.querySelector<HTMLElement>(controlSelector)!;
      const errorId = field.querySelector<HTMLElement>(".ef-field__error")!.id;
      const helpId = field.querySelector<HTMLElement>(".ef-field__help")!.id;

      expect(label.id).not.toBe("");
      expect(control.id).toBe(label.getAttribute("for"));
      expect(control.getAttribute("aria-describedby")).toBe(`${errorId} ${helpId}`);
      expect(control.getAttribute("aria-invalid")).toBe("true");
      if (controlSelector.includes("date")) {
        expect(control.getAttribute("aria-required")).toBe("true");
      }
    }
  });

  it("Field 属性变化后，已挂载的控件立即刷新", async () => {
    document.body.innerHTML = `
      <ef-field label="同意条款" help="继续前必须同意。" error="请先勾选。" disabled>
        <ef-checkbox>我已阅读</ef-checkbox>
      </ef-field>
    `;
    await settle();

    const field = document.querySelector("ef-field")!;
    const input = field.querySelector<HTMLInputElement>("input[type=checkbox]")!;

    field.removeAttribute("disabled");
    field.removeAttribute("error");
    await settle();

    expect(input.disabled).toBe(false);
    expect(input.getAttribute("aria-invalid")).toBeNull();
    const helpId = field.querySelector<HTMLElement>(".ef-field__help")!.id;
    expect(input.getAttribute("aria-describedby")).toBe(helpId);
  });

  it("group Field 不给内部控件塞 controlId 与描述，都只挂在 fieldset 上", async () => {
    document.body.innerHTML = `
      <ef-field group label="通知方式" help="可多选。">
        <ef-checkbox>邮件</ef-checkbox>
      </ef-field>
    `;
    await settle();

    const field = document.querySelector("ef-field")!;
    const fieldset = field.querySelector("fieldset.ef-field--group")!;
    const legend = field.querySelector("legend")!;
    const input = field.querySelector<HTMLInputElement>("input[type=checkbox]")!;

    /* 组级说明与错误落在 fieldset，和参考一致 */
    expect(fieldset).not.toBeNull();
    expect(fieldset.getAttribute("aria-describedby")).toBe(
      field.querySelector<HTMLElement>(".ef-field__help")!.id,
    );
    /* 组内选项不再各抄一份，否则读屏会重复朗读整组说明 */
    expect(input.getAttribute("aria-describedby")).toBeNull();
    expect(input.id).not.toBe(legend.id);
  });

  it("Field 先升级、ef-input 后挂载时仍走 app 上下文继承，行为不回退", async () => {
    define("ef-input", Input);
    document.body.innerHTML = `
      <ef-field label="站点" help="选择最近的一站。">
        <ef-input></ef-input>
      </ef-field>
    `;
    await settle();

    const field = document.querySelector("ef-field")!;
    const label = field.querySelector<HTMLElement>(".ef-field__label")!;
    const input = field.querySelector<HTMLInputElement>("input.ef-input__element")!;
    expect(input.id).toBe(label.getAttribute("for"));
    expect(input.getAttribute("aria-describedby")).toBe(
      field.querySelector<HTMLElement>(".ef-field__help")!.id,
    );
  });
});
