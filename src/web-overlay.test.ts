/*
 * 原生入口的浮层插槽测试。
 *
 * 单独成文件：HoverCard 面板是按需加载的异步组件 + Reka Presence，
 * 与其它自定义元素放同一个文件时容易受注册顺序和共享 body 影响。
 *
 * 验证 `src/web-host.ts` 的 `_efFillOverlaySlots`：面板被 Teleport 到 body 后，
 * 里面的 `<slot>` 仍要被填上内容，而不是永远空白。
 *
 * 只跑这个文件：npx vitest run src/web-overlay.test.ts
 */
import { defineCustomElement, nextTick } from "vue";
import { afterEach, describe, expect, it } from "vitest";
import HoverCard from "./components/overlay/HoverCard.vue";
import { withHostBridge } from "./web-host";

let prefix = 0;

function define(tag: string, component: unknown) {
  if (customElements.get(tag)) return;
  customElements.define(
    tag,
    withHostBridge(
      defineCustomElement(component as never, {
        shadowRoot: false,
        configureApp(app) {
          app.config.idPrefix = `o${++prefix}`;
        },
      }),
    ),
  );
}

async function settle() {
  for (let i = 0; i < 10; i++) {
    await nextTick();
    await Promise.resolve();
  }
}

afterEach(async () => {
  /*
   * 先拆宿主，让每个独立 app 在锚点还在时完成卸载；直接清 body 会让
   * Teleport 面板里的锚点先消失，卸载时找不到 nextSibling。
   */
  for (const host of Array.from(
    document.body.querySelectorAll("ef-hover-card"),
  )) {
    host.remove();
  }
  for (let i = 0; i < 25; i++) {
    await new Promise((resolve) => setTimeout(resolve, 10));
    await settle();
  }
  document.body.innerHTML = "";
  await settle();
});

describe("原生浮层插槽", () => {
  it("Teleport 到 body 的面板会拿到默认插槽与具名插槽", async () => {
    define("ef-hover-card", HoverCard);
    document.body.innerHTML = `
      <ef-hover-card open>
        <a slot="trigger" href="#a">链接</a>
        <span slot="title">标题文字</span>
        <p>卡片正文</p>
      </ef-hover-card>
    `;

    /* 异步组件 + Presence：轮询到面板出现为止 */
    let panel: HTMLElement | null = null;
    for (let attempt = 0; attempt < 40 && !panel; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
      await settle();
      panel = document.querySelector<HTMLElement>(".ef-hover-card");
    }

    expect(panel, "面板应该已经渲染").not.toBeNull();
    /* 面板里不能再残留未填充的 <slot> */
    expect(panel!.querySelectorAll("slot")).toHaveLength(0);
    expect(panel!.textContent).toContain("卡片正文");
  });
});
