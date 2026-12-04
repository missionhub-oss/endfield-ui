/*
 * RoundedIconButton 行为测试：可访问名称、装饰层点击、原生按钮语义、
 * 禁用、表单提交/重置与公开类型。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import RoundedIconButton from "./RoundedIconButton.vue";
import type { RoundedIconButtonProps } from "../../types/props";

describe("RoundedIconButton", () => {
  it("保留 aria-label，点击装饰层仍触发按钮，根节点是原生 button", async () => {
    const wrapper = mount(RoundedIconButton, {
      props: { "aria-label": "上一页" },
      slots: { default: "<span>←</span>" },
    });

    const button = wrapper.get("button");
    expect(button.attributes("aria-label")).toBe("上一页");
    expect(button.attributes("type")).toBe("button");
    expect(button.element).toBeInstanceOf(HTMLButtonElement);
    expect(wrapper.vm.$el).toBe(button.element);
    expect((button.element as HTMLButtonElement).tabIndex).toBe(0);
    expect(
      wrapper.get(".ef-rounded-icon-button__content").attributes("aria-hidden"),
    ).toBe("true");

    await wrapper.get(".ef-rounded-icon-button__border").trigger("click");
    expect(wrapper.emitted("click")).toHaveLength(1);
  });

  it("公开类型要求 aria-label", () => {
    // aria-label 掉出公开类型时，这一句无法通过类型检查。
    const props = { "aria-label": "上一页" } satisfies RoundedIconButtonProps;
    expect(props["aria-label"]).toBe("上一页");
  });

  it("禁用时不再响应", async () => {
    const wrapper = mount(RoundedIconButton, {
      props: { "aria-label": "上一页", disabled: true },
      slots: { default: "<span>←</span>" },
    });

    expect(wrapper.attributes("disabled")).toBeDefined();
    expect((wrapper.element as HTMLButtonElement).disabled).toBe(true);
    await wrapper.trigger("click");
    expect(wrapper.emitted("click")).toBeUndefined();
  });

  /* jsdom 不实现原生 keydown -> click 激活，这里确认焦点和键盘事件都没被组件拦掉。 */
  it("可聚焦，键盘事件继续交给原生 button", async () => {
    const onKeydown = vi.fn();
    const wrapper = mount(RoundedIconButton, {
      attachTo: document.body,
      attrs: { onKeydown },
      props: { "aria-label": "上一页" },
      slots: { default: "<span>←</span>" },
    });

    const button = wrapper.get("button");
    (button.element as HTMLButtonElement).focus();
    expect(document.activeElement).toBe(button.element);

    await button.trigger("keydown", { key: "Enter" });
    expect(onKeydown).toHaveBeenCalledOnce();
    wrapper.unmount();
  });

  it("type=submit / reset 跟随原生表单语义", () => {
    const form = document.createElement("form");
    document.body.append(form);
    const onSubmit = vi.fn((event: Event) => event.preventDefault());
    form.addEventListener("submit", onSubmit);

    const submit = mount(RoundedIconButton, {
      attachTo: form,
      props: { "aria-label": "提交", type: "submit" },
      slots: { default: "<span>✓</span>" },
    });
    const reset = mount(RoundedIconButton, {
      attachTo: form,
      props: { "aria-label": "重置", type: "reset" },
      slots: { default: "<span>×</span>" },
    });

    expect(submit.get("button").attributes("type")).toBe("submit");
    expect(reset.get("button").attributes("type")).toBe("reset");
    expect((submit.element as HTMLButtonElement).form).toBe(form);

    (submit.element as HTMLButtonElement).click();
    expect(onSubmit).toHaveBeenCalledOnce();

    submit.unmount();
    reset.unmount();
    form.remove();
  });
});
