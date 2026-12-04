/*
 * ToolbarButton 的行为测试：组禁用只作用于按钮与开关，不影响链接。
 */
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h } from "vue";

enableAutoUnmount(afterEach);
import Toolbar from "./Toolbar.vue";
import ToolbarButton from "./ToolbarButton.vue";
import ToolbarGroup from "./ToolbarGroup.vue";
import ToolbarToggleGroup from "./ToolbarToggleGroup.vue";

describe("ToolbarButton", () => {
  it("禁用组里的链接不受组禁用影响：仍可点击、可聚焦", async () => {
    const onArchive = vi.fn();
    const onHelp = vi.fn();
    const wrapper = mount(Toolbar, {
      attachTo: document.body,
      props: { ariaLabel: "工具" },
      slots: {
        default: () => [
          h(
            ToolbarGroup,
            { "aria-label": "单据", disabled: true },
            {
              default: () =>
                h(
                  ToolbarButton,
                  { href: "#archive", onClick: onArchive },
                  { default: () => "档案" },
                ),
            },
          ),
          h(
            ToolbarToggleGroup,
            { "aria-label": "行高", disabled: true },
            {
              default: () =>
                h(
                  ToolbarButton,
                  { href: "#help", onClick: onHelp },
                  { default: () => "帮助" },
                ),
            },
          ),
        ],
      },
    });

    const links = wrapper.findAll("a");
    expect(links).toHaveLength(2);

    const [archive, help] = links;
    for (const link of [archive!, help!]) {
      expect(link.attributes("href")).toBeDefined();
      expect(link.attributes("aria-disabled")).toBeUndefined();
      expect(link.attributes("data-disabled")).toBeUndefined();
      expect(link.attributes("data-roving-skip")).toBeUndefined();
      expect(link.attributes("tabindex")).toBeDefined();

      link.element.focus();
      expect(document.activeElement).toBe(link.element);
    }

    await archive!.trigger("click");
    await help!.trigger("click");
    expect(onArchive).toHaveBeenCalledTimes(1);
    expect(onHelp).toHaveBeenCalledTimes(1);
  });
});
