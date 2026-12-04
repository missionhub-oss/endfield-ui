/*
 * Toolbar 的行为测试：工具栏语义、尺寸、方向键、禁用、开关钮与组、链接。
 */
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";

enableAutoUnmount(afterEach);
import Toolbar from "./Toolbar.vue";
import ToolbarButton from "./ToolbarButton.vue";
import ToolbarGroup from "./ToolbarGroup.vue";
import ToolbarSeparator from "./ToolbarSeparator.vue";
import ToolbarToggle from "./ToolbarToggle.vue";
import ToolbarToggleGroup from "./ToolbarToggleGroup.vue";

const Dot = () => h("svg", { "data-testid": "dot", "aria-hidden": "true" });

function toolsSlots(options?: { onPrint?: () => void; dot?: boolean }) {
  const dot = options?.dot !== false;
  return {
    default: () => [
      h(
        ToolbarToggleGroup,
        { "aria-label": "行高", defaultValue: ["md"] },
        {
          default: () => [
            h(
              ToolbarToggle,
              { value: "md" },
              { default: () => "标准" },
            ),
            h(
              ToolbarToggle,
              { value: "sm" },
              { default: () => "紧凑" },
            ),
          ],
        },
      ),
      h(ToolbarSeparator),
      h(
        ToolbarToggle,
        { "aria-label": "每五行加重" },
        { icon: () => (dot ? h(Dot) : null) },
      ),
      h(
        ToolbarButton,
        { onClick: options?.onPrint },
        {
          icon: () => h(Dot),
          default: () => "打印",
        },
      ),
      h(ToolbarButton, { disabled: true }, { default: () => "导出" }),
    ],
  };
}

function buttonByName(
  wrapper: ReturnType<typeof mount>,
  name: string | RegExp,
) {
  const button = wrapper
    .findAll("button")
    .find((node) =>
      typeof name === "string"
        ? node.text() === name
        : name.test(node.text()),
    );
  if (!button) throw new Error(`没有名为 ${String(name)} 的按钮`);
  return button;
}

describe("Toolbar", () => {
  it("是一个有名称的工具栏；开关组是里面有名称的一组；分隔是 separator", () => {
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { "aria-label": "表格工具" },
      slots: toolsSlots(),
    });
    const toolbar = wrapper.find('[role="toolbar"]');
    expect(toolbar.attributes("aria-label")).toBe("表格工具");
    expect(toolbar.attributes("aria-orientation")).toBe("horizontal");

    const group = wrapper.find('[role="group"]');
    expect(group.attributes("aria-label")).toBe("行高");
    expect(group.findAll("button")).toHaveLength(2);

    expect(wrapper.find('[role="separator"]').attributes("aria-orientation")).toBe(
      "vertical",
    );
  });

  it("两档尺寸、两种带子", () => {
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { "aria-label": "表格工具" },
      slots: toolsSlots(),
    });
    expect(wrapper.classes()).toContain("ef-toolbar--sunken");
    expect(buttonByName(wrapper, "打印").classes()).toContain(
      "ef-toolbar-button--md",
    );
    expect(
      wrapper.find('[aria-label="每五行加重"]').classes(),
    ).toContain("ef-toolbar-button--icon-only");

    const small = mount(Toolbar, { attachTo: document.body,
      props: { "aria-label": "表格工具", size: "sm", variant: "outline" },
      slots: toolsSlots(),
    });
    expect(small.classes()).toContain("ef-toolbar--outline");
    expect(buttonByName(small, "打印").classes()).toContain(
      "ef-toolbar-button--sm",
    );
  });

  it("整条只占一个 Tab 停靠点；方向键在各项之间走，Home / End 到两头", async () => {
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { "aria-label": "表格工具" },
      slots: toolsSlots(),
    });

    const tabStops = wrapper
      .findAll("button")
      .filter((node) => node.attributes("tabindex") === "0");
    expect(tabStops).toHaveLength(1);

    const normal = buttonByName(wrapper, "标准");
    normal.element.focus();
    await nextTick();

    await normal.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(buttonByName(wrapper, "紧凑").element);

    await buttonByName(wrapper, "紧凑").trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(
      wrapper.find('[aria-label="每五行加重"]').element,
    );

    await wrapper.find('[aria-label="每五行加重"]').trigger("keydown", {
      key: "ArrowRight",
    });
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(buttonByName(wrapper, "打印").element);

    await buttonByName(wrapper, "打印").trigger("keydown", { key: "End" });
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(buttonByName(wrapper, "导出").element);

    await buttonByName(wrapper, "导出").trigger("keydown", { key: "Home" });
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(normal.element);
  });

  it("按钮：点击触发；图标是装饰", async () => {
    const onPrint = vi.fn();
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { "aria-label": "表格工具" },
      slots: toolsSlots({ onPrint }),
    });
    const print = buttonByName(wrapper, "打印");
    expect(print.attributes("type")).toBe("button");
    expect(print.find('[data-testid="dot"]').exists()).toBe(true);
    await print.trigger("click");
    expect(onPrint).toHaveBeenCalledTimes(1);
  });

  it("禁用的钮：读得出不可用，点了没反应，但没有被拿出焦点序列", async () => {
    const onClick = vi.fn();
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { "aria-label": "工具" },
      slots: {
        default: () =>
          h(
            ToolbarButton,
            { disabled: true, onClick },
            { default: () => "导出" },
          ),
      },
    });
    const button = buttonByName(wrapper, "导出");
    expect(button.attributes("aria-disabled")).toBe("true");
    expect(button.attributes("disabled")).toBeUndefined();
    expect(button.attributes("data-disabled")).toBe("true");
    await button.trigger("click");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("开关钮：不受控时自己记着，输出 aria-pressed", async () => {
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { "aria-label": "工具" },
      slots: {
        default: () =>
          h(ToolbarToggle, { "aria-label": "加重" }, {
            icon: () => h(Dot),
          }),
      },
    });
    const toggle = wrapper.find('[aria-label="加重"]');
    expect(toggle.attributes("aria-pressed")).toBe("false");
    await toggle.trigger("click");
    expect(toggle.attributes("aria-pressed")).toBe("true");
    expect(toggle.attributes("data-pressed")).toBe("");
    await toggle.trigger("click");
    expect(toggle.attributes("aria-pressed")).toBe("false");
  });

  it("开关钮：受控时只报告", async () => {
    const onPressedChange = vi.fn();
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { "aria-label": "工具" },
      slots: {
        default: () =>
          h(
            ToolbarToggle,
            {
              pressed: false,
              "onUpdate:pressed": onPressedChange,
            },
            { default: () => "加重" },
          ),
      },
    });
    const toggle = buttonByName(wrapper, "加重");
    await toggle.trigger("click");
    expect(onPressedChange).toHaveBeenLastCalledWith(true);
    expect(toggle.attributes("aria-pressed")).toBe("false");
  });

  it("开关组：默认同时只按下一个，再点一次弹起来", async () => {
    const onUpdate = vi.fn();
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { "aria-label": "工具" },
      slots: {
        default: () =>
          h(
            ToolbarToggleGroup,
            {
              "aria-label": "行高",
              defaultValue: ["md"],
              "onUpdate:modelValue": onUpdate,
            },
            {
              default: () => [
                h(ToolbarToggle, { value: "md" }, { default: () => "标准" }),
                h(ToolbarToggle, { value: "sm" }, { default: () => "紧凑" }),
              ],
            },
          ),
      },
    });
    const normal = buttonByName(wrapper, "标准");
    const dense = buttonByName(wrapper, "紧凑");
    expect(normal.attributes("aria-pressed")).toBe("true");
    expect(dense.attributes("aria-pressed")).toBe("false");

    await dense.trigger("click");
    expect(onUpdate).toHaveBeenLastCalledWith(["sm"]);
    expect(normal.attributes("aria-pressed")).toBe("false");
    expect(dense.attributes("aria-pressed")).toBe("true");

    await dense.trigger("click");
    expect(onUpdate).toHaveBeenLastCalledWith([]);
    expect(dense.attributes("aria-pressed")).toBe("false");
  });

  it("开关组：multiple 可以同时按下几个", async () => {
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { "aria-label": "工具" },
      slots: {
        default: () =>
          h(
            ToolbarToggleGroup,
            { "aria-label": "图层", multiple: true, defaultValue: ["route"] },
            {
              default: () => [
                h(ToolbarToggle, { value: "route" }, { default: () => "路线" }),
                h(ToolbarToggle, { value: "beacon" }, { default: () => "信标" }),
              ],
            },
          ),
      },
    });
    await buttonByName(wrapper, "信标").trigger("click");
    expect(buttonByName(wrapper, "路线").attributes("aria-pressed")).toBe(
      "true",
    );
    expect(buttonByName(wrapper, "信标").attributes("aria-pressed")).toBe(
      "true",
    );
  });

  it("整条禁用：里面的钮都不可用", async () => {
    const onPrint = vi.fn();
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { "aria-label": "工具", disabled: true },
      slots: toolsSlots({ onPrint }),
    });
    expect(wrapper.attributes("data-disabled")).toBe("");
    const print = buttonByName(wrapper, "打印");
    expect(print.attributes("aria-disabled")).toBe("true");
    await print.trigger("click");
    expect(onPrint).not.toHaveBeenCalled();

    const dense = buttonByName(wrapper, "紧凑");
    await dense.trigger("click");
    expect(dense.attributes("aria-pressed")).toBe("false");
  });

  it("ToolbarGroup：读屏里的一组，整组禁用", () => {
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { "aria-label": "工具" },
      slots: {
        default: () =>
          h(
            ToolbarGroup,
            { "aria-label": "单据", disabled: true },
            {
              default: () => [
                h(ToolbarButton, null, { default: () => "打印" }),
                h(ToolbarButton, null, { default: () => "导出" }),
              ],
            },
          ),
      },
    });
    const group = wrapper.find('[role="group"]');
    expect(group.attributes("aria-label")).toBe("单据");
    expect(group.findAll("button")).toHaveLength(2);
    expect(buttonByName(wrapper, "打印").attributes("aria-disabled")).toBe(
      "true",
    );
  });

  it("链接形态：href 渲染成链接；禁用的链接去掉地址", () => {
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { "aria-label": "工具" },
      slots: {
        default: () => [
          h(
            ToolbarButton,
            { href: "/archive", target: "_blank", rel: "noreferrer" },
            { default: () => "档案" },
          ),
          h(
            ToolbarButton,
            { href: "/closed", disabled: true },
            { default: () => "旧版入口" },
          ),
        ],
      },
    });
    const archive = wrapper.find("a");
    expect(archive.attributes("href")).toBe("/archive");
    expect(archive.attributes("target")).toBe("_blank");

    const closed = wrapper.findAll("a")[1]!;
    expect(closed.attributes("href")).toBeUndefined();
    expect(closed.attributes("role")).toBe("link");
    expect(closed.attributes("aria-disabled")).toBe("true");
  });

  it("竖排：方向键换成上下，分隔换成横线，开关组跟着竖过来", async () => {
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { "aria-label": "地图工具", orientation: "vertical" },
      slots: toolsSlots(),
    });
    expect(wrapper.attributes("aria-orientation")).toBe("vertical");
    expect(wrapper.classes()).toContain("ef-toolbar--vertical");
    expect(wrapper.find('[role="separator"]').attributes("aria-orientation")).toBe(
      "horizontal",
    );
    expect(wrapper.find('[role="group"]').attributes("data-orientation")).toBe(
      "vertical",
    );

    const normal = buttonByName(wrapper, "标准");
    normal.element.focus();
    await nextTick();
    await normal.trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(buttonByName(wrapper, "紧凑").element);
  });
});
