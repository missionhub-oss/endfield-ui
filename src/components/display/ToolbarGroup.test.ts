/*
 * ToolbarGroup 的行为测试：组禁用与整条 Toolbar 禁用对链接的区别。
 */
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { h } from "vue";

enableAutoUnmount(afterEach);
import Toolbar from "./Toolbar.vue";
import ToolbarButton from "./ToolbarButton.vue";
import ToolbarGroup from "./ToolbarGroup.vue";

describe("ToolbarGroup", () => {
  it("整条 Toolbar 禁用：组内链接仍退出 Tab / roving 序列", () => {
    const wrapper = mount(Toolbar, {
      attachTo: document.body,
      props: { ariaLabel: "工具", disabled: true },
      slots: {
        default: () =>
          h(
            ToolbarGroup,
            { "aria-label": "单据" },
            {
              default: () =>
                h(
                  ToolbarButton,
                  { href: "#closed" },
                  { default: () => "旧版入口" },
                ),
            },
          ),
      },
    });

    expect(wrapper.find('[role="group"]').attributes("data-disabled")).toBe("");

    const link = wrapper.find("a");
    expect(link.attributes("href")).toBeUndefined();
    expect(link.attributes("aria-disabled")).toBe("true");
    expect(link.attributes("data-disabled")).toBe("");
    expect(link.attributes("data-roving-skip")).toBe("");
    expect(link.attributes("tabindex")).toBe("-1");
  });
});
