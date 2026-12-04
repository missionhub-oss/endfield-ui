/*
 * RoundedSelect 行为测试：触发器可访问名称、隐藏项过滤、选项选择。
 * 浮层挂在 body 下，所以直接查 document.body。
 */
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";
import RoundedSelect from "./RoundedSelect.vue";

afterEach(() => {
  document.body.innerHTML = "";
});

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

    const trigger = document.body.querySelector('[role="combobox"]');
    expect(trigger?.getAttribute("aria-label")).toBe("地区");
    expect(trigger?.getAttribute("aria-expanded")).toBe("true");

    const items = document.body.querySelectorAll('[role="option"]');
    expect(items).toHaveLength(3);
    expect(Array.from(items).map((item) => item.textContent?.trim())).toEqual([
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

    const items = document.body.querySelectorAll('[role="option"]');
    items[1]?.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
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

    const items = document.body.querySelectorAll('[role="option"]');
    expect(items[2]?.getAttribute("aria-disabled")).toBe("true");
  });
});
