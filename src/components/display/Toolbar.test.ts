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
      props: { ariaLabel: "表格工具" },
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
      props: { ariaLabel: "表格工具" },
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
      props: { ariaLabel: "表格工具", size: "sm", variant: "outline" },
      slots: toolsSlots(),
    });
    expect(small.classes()).toContain("ef-toolbar--outline");
    expect(buttonByName(small, "打印").classes()).toContain(
      "ef-toolbar-button--sm",
    );
  });

  it("整条只占一个 Tab 停靠点；方向键在各项之间走，Home / End 到两头", async () => {
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { ariaLabel: "表格工具" },
      slots: toolsSlots(),
    });

    const tabStops = wrapper
      .findAll("button")
      .filter((node) => node.attributes("tabindex") === "0");
    expect(tabStops).toHaveLength(1);

    const disabled = buttonByName(wrapper, "导出");
    expect(disabled.attributes("tabindex")).toBe("-1");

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

    /* 自身禁用的“导出”仍在 roving 序列里：下一项和 End 都走得到 */
    await buttonByName(wrapper, "打印").trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(buttonByName(wrapper, "导出").element);

    await buttonByName(wrapper, "导出").trigger("keydown", { key: "Home" });
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(normal.element);

    await normal.trigger("keydown", { key: "End" });
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(buttonByName(wrapper, "导出").element);
  });

  it("按钮：点击触发；图标是装饰", async () => {
    const onPrint = vi.fn();
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { ariaLabel: "表格工具" },
      slots: toolsSlots({ onPrint }),
    });
    const print = buttonByName(wrapper, "打印");
    expect(print.attributes("type")).toBe("button");
    expect(print.find('[data-testid="dot"]').exists()).toBe(true);
    await print.trigger("click");
    expect(onPrint).toHaveBeenCalledTimes(1);
  });

  it("单项禁用：读得出不可用，点了没反应，但仍可聚焦、方向键走得到", async () => {
    const onClick = vi.fn();
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { ariaLabel: "工具" },
      slots: {
        default: () => [
          h(ToolbarButton, null, { default: () => "打印" }),
          h(
            ToolbarButton,
            { disabled: true, onClick },
            { default: () => "导出" },
          ),
          h(ToolbarButton, null, { default: () => "复制" }),
        ],
      },
    });

    const print = buttonByName(wrapper, "打印");
    const exportButton = buttonByName(wrapper, "导出");
    const copy = buttonByName(wrapper, "复制");

    expect(exportButton.attributes("aria-disabled")).toBe("true");
    expect(exportButton.attributes("disabled")).toBeUndefined();
    expect(exportButton.attributes("data-disabled")).toBe("");

    exportButton.element.focus();
    expect(document.activeElement).toBe(exportButton.element);

    print.element.focus();
    await print.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(exportButton.element);

    await exportButton.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(copy.element);

    await copy.trigger("keydown", { key: "ArrowLeft" });
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(exportButton.element);

    await exportButton.trigger("click");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("开关组未禁用：组内单项自身 disabled 仍可聚焦、走得到", async () => {
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { ariaLabel: "工具" },
      slots: {
        default: () => [
          h(ToolbarButton, null, { default: () => "打印" }),
          h(
            ToolbarToggleGroup,
            { "aria-label": "行高", defaultValue: ["md"] },
            {
              default: () => [
                h(
                  ToolbarToggle,
                  { value: "md", disabled: true },
                  { default: () => "标准" },
                ),
                h(ToolbarToggle, { value: "sm" }, { default: () => "紧凑" }),
              ],
            },
          ),
          h(ToolbarButton, null, { default: () => "导出" }),
        ],
      },
    });

    const print = buttonByName(wrapper, "打印");
    const standard = buttonByName(wrapper, "标准");
    const dense = buttonByName(wrapper, "紧凑");

    expect(standard.attributes("aria-disabled")).toBe("true");
    expect(standard.attributes("disabled")).toBeUndefined();
    expect(standard.attributes("data-disabled")).toBe("");

    standard.element.focus();
    expect(document.activeElement).toBe(standard.element);

    print.element.focus();
    await print.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(standard.element);

    await standard.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(dense.element);
  });

  it("开关钮：不受控时自己记着，输出 aria-pressed", async () => {
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { ariaLabel: "工具" },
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
      props: { ariaLabel: "工具" },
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
      props: { ariaLabel: "工具" },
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
      props: { ariaLabel: "工具" },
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

  it("禁用的开关组：组内开关不聚焦、不进方向键序列", async () => {
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { ariaLabel: "工具" },
      slots: {
        default: () => [
          h(ToolbarButton, null, { default: () => "打印" }),
          h(
            ToolbarToggleGroup,
            { "aria-label": "行高", disabled: true, defaultValue: ["md"] },
            {
              default: () => [
                h(ToolbarToggle, { value: "md" }, { default: () => "标准" }),
                h(ToolbarToggle, { value: "sm" }, { default: () => "紧凑" }),
              ],
            },
          ),
          h(ToolbarButton, null, { default: () => "导出" }),
        ],
      },
    });

    expect(wrapper.find('[role="group"]').attributes("data-disabled")).toBe("");

    for (const name of ["标准", "紧凑"]) {
      const toggle = buttonByName(wrapper, name);
      expect(toggle.attributes("aria-disabled")).toBe("true");
      expect(toggle.attributes("disabled")).toBe("");
      expect(toggle.attributes("data-disabled")).toBe("");
      expect(toggle.attributes("tabindex")).toBe("-1");
      /* jsdom 允许 focus() 落到原生 disabled 钮上，浏览器不会；可聚焦性只由这两个属性表达 */
      expect((toggle.element as HTMLButtonElement).disabled).toBe(true);
    }
    expect(buttonByName(wrapper, "标准").attributes("aria-pressed")).toBe(
      "true",
    );
    expect(buttonByName(wrapper, "紧凑").attributes("aria-pressed")).toBe(
      "false",
    );

    /* Reka 的 collection 在挂载后的下一拍才就绪，等它填好再按键 */
    await nextTick();

    /* 方向键从“打印”直接到“导出”，跳过组里两个开关 */
    await buttonByName(wrapper, "打印").trigger("keydown", {
      key: "ArrowRight",
    });
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(buttonByName(wrapper, "导出").element);

    await buttonByName(wrapper, "导出").trigger("keydown", {
      key: "ArrowLeft",
    });
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(buttonByName(wrapper, "打印").element);
  });

  it("整条禁用：里面的钮都不可用", async () => {
    const onPrint = vi.fn();
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { ariaLabel: "工具", disabled: true },
      slots: toolsSlots({ onPrint }),
    });
    expect(wrapper.attributes("data-disabled")).toBe("");
    expect(wrapper.attributes("tabindex")).toBe("-1");

    for (const button of wrapper.findAll("button")) {
      expect(button.attributes("aria-disabled")).toBe("true");
      expect(button.attributes("disabled")).toBe("");
      expect(button.attributes("data-disabled")).toBe("");
      expect(button.attributes("tabindex")).toBe("-1");
    }

    const print = buttonByName(wrapper, "打印");
    await print.trigger("click");
    expect(onPrint).not.toHaveBeenCalled();

    const dense = buttonByName(wrapper, "紧凑");
    await dense.trigger("click");
    expect(dense.attributes("aria-pressed")).toBe("false");
  });

  it("ToolbarGroup：读屏里的一组，整组禁用", () => {
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { ariaLabel: "工具" },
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

  it("ToolbarGroup：原生 div 属性落在组根上，组的名称和状态不受影响", () => {
    const wrapper = mount(Toolbar, {
      attachTo: document.body,
      props: { ariaLabel: "工具" },
      slots: {
        default: () =>
          h(
            ToolbarGroup,
            {
              "aria-label": "单据",
              id: "doc-group",
              class: "gap-4",
              style: "gap: 1rem",
              "data-testid": "doc-group",
            },
            {
              default: () => h(ToolbarButton, null, { default: () => "打印" }),
            },
          ),
      },
    });
    const group = wrapper.find('[role="group"]');
    expect(group.attributes("id")).toBe("doc-group");
    expect(group.attributes("data-testid")).toBe("doc-group");
    expect(group.attributes("aria-label")).toBe("单据");
    expect(group.attributes("data-orientation")).toBe("horizontal");
    expect(group.classes()).toContain("ef-toolbar-group");
    expect(group.classes()).toContain("gap-4");
    expect(group.attributes("style")).toContain("gap: 1rem");
  });

  it("链接形态：href 渲染成链接；禁用的链接去掉地址", () => {
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { ariaLabel: "工具" },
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
    expect(closed.attributes("data-disabled")).toBe("");
    expect(closed.attributes("data-roving-skip")).toBeUndefined();
    /* tabindex=-1：不是 Tab 停靠点，但仍在工具栏序列里，可被聚焦 */
    expect(closed.attributes("tabindex")).toBe("-1");
    closed.element.focus();
    expect(document.activeElement).toBe(closed.element);
  });

  it("整条禁用：链接也退出 roving 序列", () => {
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { ariaLabel: "工具", disabled: true },
      slots: {
        default: () =>
          h(
            ToolbarButton,
            { href: "/closed" },
            { default: () => "旧版入口" },
          ),
      },
    });
    const link = wrapper.find("a");
    expect(link.attributes("href")).toBeUndefined();
    expect(link.attributes("aria-disabled")).toBe("true");
    expect(link.attributes("data-disabled")).toBe("");
    expect(link.attributes("data-roving-skip")).toBe("");
    expect(link.attributes("tabindex")).toBe("-1");
  });

  it("竖排：方向键换成上下，分隔换成横线，开关组跟着竖过来", async () => {
    const wrapper = mount(Toolbar, { attachTo: document.body,
      props: { ariaLabel: "地图工具", orientation: "vertical" },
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
