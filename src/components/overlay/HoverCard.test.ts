/*
 * HoverCard 的行为测试：聚焦链接后出现、标题与说明、受控打开。
 */
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { h } from "vue";
import HoverCard from "./HoverCard.vue";

const mounted: ReturnType<typeof mount>[] = [];

function mountAttached(component: Parameters<typeof mount>[0], options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(component, { attachTo: document.body, ...options });
  mounted.push(wrapper);
  return wrapper;
}

function card() {
  return document.querySelector<HTMLElement>(".ef-hover-card");
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  document.body.style.pointerEvents = "";
});

describe("HoverCard", () => {
  it("聚焦链接后出现，标题与说明都在", async () => {
    const wrapper = mountAttached(HoverCard, {
      props: { title: "三号管廊中继", description: "四人值守。", delay: 0 },
      slots: {
        trigger: () => h("a", { href: "#n-07" }, "N-07"),
        default: () => h("p", null, "仓容 62%"),
      },
    });

    expect(card()).toBeNull();
    wrapper.find("a").element.focus();
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, 10));
    await flushPromises();

    expect(card()?.textContent).toContain("三号管廊中继");
    expect(card()?.textContent).toContain("四人值守。");
    expect(card()?.textContent).toContain("仓容 62%");
    expect(card()?.hasAttribute("data-hover-card")).toBe(true);
  });

  it("受控 open 直接渲染在指定方向", async () => {
    mountAttached(HoverCard, {
      props: { open: true, side: "right", title: "预览" },
      slots: {
        trigger: () => h("a", { href: "#n-07" }, "N-07"),
        default: () => h("p", null, "内容"),
      },
    });

    await flushPromises();

    expect(card()?.getAttribute("data-side")).toBe("right");
    expect(card()?.textContent).toContain("内容");
  });
});
