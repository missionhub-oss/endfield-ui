/*
 * ThemeSwitch 的行为测试：读屏标签、点击切换 html[data-theme] 与双向切换。
 */
import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import ThemeSwitch from "./ThemeSwitch.vue";

describe("ThemeSwitch", () => {
  beforeEach(() => {
    window.localStorage.removeItem("ef-theme");
    document.documentElement.dataset.theme = "light";
  });

  afterEach(() => {
    window.localStorage.removeItem("ef-theme");
    delete document.documentElement.dataset.theme;
  });

  it("点击在亮色与暗色主题间切换并更新读屏标签", async () => {
    const wrapper = mount(ThemeSwitch, {
      props: {
        lightLabel: "切到亮色",
        darkLabel: "切到暗色",
      },
    });
    const button = wrapper.get("button");
    expect(button.attributes("aria-label")).toBe("切到暗色");

    await button.trigger("click");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(button.attributes("aria-label")).toBe("切到亮色");

    await button.trigger("click");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(button.attributes("aria-label")).toBe("切到暗色");
  });
});
