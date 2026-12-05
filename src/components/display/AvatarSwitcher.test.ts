/*
 * AvatarSwitcher 的行为测试：单选组、点击选择、翻页钮、跳过禁用、loop、横排、
 * 重排、同值不通知、受控、表单、图片、滚动，以及竖排滚动区的几何契约。
 */
import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, ref } from "vue";
import { describe, expect, it, vi } from "vitest";
import AvatarSwitcher from "./AvatarSwitcher.vue";
import AvatarSwitcherItem from "./AvatarSwitcherItem.vue";
/* css: false 时样式不进 jsdom；布局契约读 SFC 源码，在测试里按盒模型算回像素 */
import switcherSource from "./AvatarSwitcher.vue?raw";
import itemSource from "./AvatarSwitcherItem.vue?raw";
import avatarSource from "./Avatar.vue?raw";
import iconButtonSource from "../action/IconButton.vue?raw";

const people = [
  { value: "chen", label: "陈知远" },
  { value: "lin", label: "林澈" },
  { value: "mira", label: "Mira Kessel" },
  { value: "odile", label: "Odile", disabled: true },
];

function mountSwitcher(
  props: Record<string, unknown> = {},
) {
  return mount(AvatarSwitcher, {
    props: { "aria-label": "值班人员", defaultValue: "lin", ...props },
    slots: {
      default: () =>
        people.map((person) =>
          h(AvatarSwitcherItem, {
            key: person.value,
            value: person.value,
            label: person.label,
            disabled: person.disabled ?? false,
          }),
        ),
    },
  });
}

/* css: false 时样式不进 jsdom；布局契约直接读 SFC 源码，再按盒模型算回像素 */
const switcherStyle = switcherSource.slice(
  switcherSource.indexOf("<style"),
  switcherSource.lastIndexOf("</style>"),
);
const itemStyle = itemSource.slice(
  itemSource.indexOf("<style"),
  itemSource.lastIndexOf("</style>"),
);
const avatarStyle = avatarSource.slice(
  avatarSource.indexOf("<style"),
  avatarSource.lastIndexOf("</style>"),
);
const iconButtonStyle = iconButtonSource.slice(
  iconButtonSource.indexOf("<style"),
  iconButtonSource.lastIndexOf("</style>"),
);

/* 取一条平铺规则到第一个右花括号为止；对嵌套规则只关心前面的声明 */
function styleBody(source: string, selector: string) {
  const start = source.indexOf(`${selector} {`);
  expect(start, `样式缺少 ${selector}`).toBeGreaterThanOrEqual(0);
  const open = source.indexOf("{", start);
  const close = source.indexOf("}", open);
  return source.slice(open + 1, close);
}

function declaration(source: string, selector: string, property: string) {
  const body = styleBody(source, selector);
  const match = body.match(
    new RegExp(`(?:^|[;\\s])${property}\\s*:\\s*([^;]+);`),
  );
  expect(match, `${selector} 缺少 ${property}`).not.toBeNull();
  return match![1]!.trim();
}

function remToPx(value: string) {
  const match = value.match(/^([\d.]+)rem$/);
  expect(match, `${value} 不是 rem`).not.toBeNull();
  return Number(match![1]) * 16;
}

/*
 * jsdom 没有布局引擎：按参考的竖排盒模型手算总高，验证滚动区是“内容高度”而不是 0。
 * 结构：inline-flex 根，两端 2rem 圆钮 + 1rem 缝；滚动区 padding 0.75rem、gap 1rem，
 * 每项是一个 3.5rem 头像。6 项时 440px，4 项时 296px（与 R3 报告的实测值一致）。
 */
function verticalGeometry(itemCount: number) {
  const scrollerPadding = remToPx(
    declaration(switcherStyle, ".ef-avatar-switcher__scroller", "padding"),
  );
  const itemGap = remToPx(
    declaration(switcherStyle, ".ef-avatar-switcher__scroller", "gap"),
  );
  /* Avatar 的尺寸规则落在 :where() 里，特异性 0，外部 class 才能改 */
  const avatarSide = remToPx(
    declaration(avatarStyle, ':where(.ef-avatar[data-size="lg"])', "height"),
  );
  const navSide = remToPx(
    declaration(switcherStyle, ".ef-avatar-switcher__nav", "height"),
  );
  const rootGap = remToPx(
    declaration(switcherStyle, ".ef-avatar-switcher", "gap"),
  );
  const content =
    itemCount * avatarSide + (itemCount - 1) * itemGap + scrollerPadding * 2;
  const chrome = navSide * 2 + rootGap * 2;
  return {
    content,
    root: chrome + content,
    chrome,
  };
}

describe("AvatarSwitcher", () => {
  it("是一个有名称的单选组，每个头像是一个以名字命名的单选按钮", () => {
    const wrapper = mountSwitcher();
    const group = wrapper.get('[role="radiogroup"]');
    expect(group.attributes("aria-label")).toBe("值班人员");
    expect(group.attributes("aria-orientation")).toBe("vertical");
    expect(wrapper.findAll('input[type="radio"]')).toHaveLength(4);
    const checked = wrapper.findAll('input[type="radio"]')[1]!;
    expect((checked.element as HTMLInputElement).checked).toBe(true);
    expect(checked.attributes("aria-label")).toBe("林澈");
    // 头像本身是装饰：名字已经在单选按钮上了
    expect(wrapper.findAll(".ef-avatar[role='img']")).toHaveLength(0);
  });

  it("点头像选中它，并通知 v-model", async () => {
    const wrapper = mountSwitcher();
    await wrapper.findAll('input[type="radio"]')[2]!.setValue();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["mira"]);
    expect(wrapper.emitted("change")?.at(-1)).toEqual(["mira"]);
  });

  it("翻页钮选上一个 / 下一个，不占 Tab 顺序", async () => {
    const wrapper = mountSwitcher({ defaultValue: "chen" });
    await nextTick();
    const previous = wrapper.get('button[aria-label="上一个"]');
    const next = wrapper.get('button[aria-label="下一个"]');
    expect(previous.attributes("disabled")).toBeDefined();
    expect(next.attributes("tabindex")).toBe("-1");

    await next.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["lin"]);
  });

  it("翻页钮跳过禁用的头像，到头时禁用", async () => {
    const wrapper = mountSwitcher({ defaultValue: "lin" });
    await nextTick();
    const next = wrapper.get('button[aria-label="下一个"]');
    await next.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["mira"]);
    expect(wrapper.findAll('input[type="radio"]')[3]!.attributes("disabled")).toBeDefined();
    expect(next.attributes("disabled")).toBeDefined();
  });

  it("loop：到头之后绕回另一头", async () => {
    const wrapper = mountSwitcher({ defaultValue: "mira", loop: true });
    await nextTick();
    const next = wrapper.get('button[aria-label="下一个"]');
    expect(next.attributes("disabled")).toBeUndefined();
    await next.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["chen"]);
  });

  it("横排：方向写在单选组上", () => {
    const wrapper = mountSwitcher({ orientation: "horizontal" });
    expect(wrapper.get('[role="radiogroup"]').attributes("aria-orientation")).toBe(
      "horizontal",
    );
  });

  it("带 name 时 radio 共用同一个表单字段名", () => {
    const wrapper = mountSwitcher({ name: "operator" });
    const inputs = wrapper.findAll('input[type="radio"]');
    for (const input of inputs) {
      expect(input.attributes("name")).toBe("operator");
    }
  });

  it("选中的头像带选中环，其余的退后一档", () => {
    const wrapper = mountSwitcher();
    const items = wrapper.findAll(".ef-avatar-switcher-item");
    expect(items[1]!.attributes("data-current")).toBe("");
    expect(items[0]!.attributes("data-current")).toBeUndefined();
    expect(items[1]!.find(".ef-avatar").attributes("data-selected")).toBe("");
  });

  it("透传的 role / aria-orientation 不会覆盖单选组语义", () => {
    const wrapper = mountSwitcher({
      role: "list",
      "aria-orientation": "horizontal",
    });
    const group = wrapper.get('[role="radiogroup"]');
    expect(group.attributes("role")).toBe("radiogroup");
    expect(group.attributes("aria-orientation")).toBe("vertical");
  });

  it("子项重排后，翻页顺序跟着 DOM 走", async () => {
    const order = ref(["chen", "lin", "mira"]);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            AvatarSwitcher,
            { "aria-label": "值班人员", defaultValue: "chen" },
            {
              default: () =>
                order.value.map((value) =>
                  h(AvatarSwitcherItem, {
                    key: value,
                    value,
                    label: value,
                  }),
                ),
            },
          );
      },
    });
    const wrapper = mount(Host);
    await nextTick();
    const previous = wrapper.get('button[aria-label="上一个"]');
    expect(previous.attributes("disabled")).toBeDefined();

    // chen 从第一个挪到中间：上一个不再到头
    order.value = ["mira", "chen", "lin"];
    await nextTick();
    await nextTick();
    await nextTick();
    expect(previous.attributes("disabled")).toBeUndefined();

    await previous.trigger("click");
    await nextTick();
    const checked = wrapper
      .findAll('input[type="radio"]')
      .find((input) => (input.element as HTMLInputElement).checked);
    expect((checked?.element as HTMLInputElement).value).toBe("mira");
  });

  it("值没变时点翻页钮不重复触发 change", async () => {
    const wrapper = mount(AvatarSwitcher, {
      props: {
        "aria-label": "值班人员",
        defaultValue: "only",
        loop: true,
      },
      slots: {
        default: () =>
          h(AvatarSwitcherItem, { value: "only", label: "唯一" }),
      },
    });
    await nextTick();
    await wrapper.get('button[aria-label="下一个"]').trigger("click");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    expect(wrapper.emitted("change")).toBeUndefined();
  });

  it("受控：勾选跟着 modelValue，重复点当前项不发事件", async () => {
    const wrapper = mountSwitcher({ modelValue: "lin" });
    const inputs = wrapper.findAll('input[type="radio"]');
    expect((inputs[1]!.element as HTMLInputElement).checked).toBe(true);

    await inputs[2]!.setValue();
    expect(wrapper.emitted("update:modelValue")).toHaveLength(1);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["mira"]);

    await inputs[1]!.setValue();
    expect(wrapper.emitted("update:modelValue")).toHaveLength(1);

    await wrapper.setProps({ modelValue: "mira" });
    await nextTick();
    expect((inputs[2]!.element as HTMLInputElement).checked).toBe(true);
  });

  it("name 让选中的 radio 进入表单提交", async () => {
    const form = document.createElement("form");
    document.body.appendChild(form);
    const wrapper = mount(AvatarSwitcher, {
      attachTo: form,
      props: {
        "aria-label": "值班人员",
        defaultValue: "lin",
        name: "operator",
      },
      slots: {
        default: () =>
          people.map((person) =>
            h(AvatarSwitcherItem, {
              key: person.value,
              value: person.value,
              label: person.label,
              disabled: person.disabled ?? false,
            }),
          ),
      },
    });
    await nextTick();
    expect(new FormData(form).get("operator")).toBe("lin");
    wrapper.unmount();
    form.remove();
  });

  it("图片加载成功后改用 img 显示头像", async () => {
    class MockImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      #src = "";
      set src(value: string) {
        this.#src = value;
        queueMicrotask(() => this.onload?.());
      }
      get src() {
        return this.#src;
      }
    }
    vi.stubGlobal("Image", MockImage as unknown as typeof Image);
    try {
      const wrapper = mount(AvatarSwitcher, {
        props: { "aria-label": "值班人员", defaultValue: "chen" },
        slots: {
          default: () =>
            h(AvatarSwitcherItem, {
              value: "chen",
              label: "陈知远",
              src: "/portrait.png",
            }),
        },
      });
      await nextTick();
      await nextTick();
      expect(wrapper.find(".ef-avatar__image").exists()).toBe(true);
      expect(wrapper.get(".ef-avatar__image").attributes("src")).toBe(
        "/portrait.png",
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("选中的头像滚进自己的容器", async () => {
    const wrapper = mountSwitcher({ defaultValue: "chen" });
    await nextTick();
    const scroller = wrapper.get(".ef-avatar-switcher__scroller")
      .element as HTMLElement;
    wrapper.findAll(".ef-avatar-switcher-item").forEach((item, index) => {
      Object.defineProperty(item.element, "offsetTop", {
        configurable: true,
        value: index * 80,
      });
      Object.defineProperty(item.element, "offsetHeight", {
        configurable: true,
        value: 56,
      });
    });
    Object.defineProperty(scroller, "clientHeight", {
      configurable: true,
      value: 120,
    });
    scroller.scrollTop = 0;
    const scrollTo = vi.fn();
    Object.defineProperty(scroller, "scrollTo", {
      configurable: true,
      value: scrollTo,
    });

    await wrapper.findAll('input[type="radio"]')[2]!.setValue();
    await nextTick();
    await nextTick();
    // 第三项 160 + 56 + 12 的余量 - 120 的视口
    expect(scrollTo).toHaveBeenCalledWith({ top: 108 });
  });

  it("受控父级拒绝新值时，DOM 勾选和 data-current 都不离开当前值", async () => {
    const wrapper = mountSwitcher({ modelValue: "lin" });
    const inputs = wrapper.findAll('input[type="radio"]');
    const items = wrapper.findAll(".ef-avatar-switcher-item");

    await inputs[2]!.setValue();
    await nextTick();
    await nextTick();

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["mira"]);
    // 父级没接：mira 的勾选被拨回，lin 仍是唯一勾选与 data-current
    expect((inputs[2]!.element as HTMLInputElement).checked).toBe(false);
    expect((inputs[1]!.element as HTMLInputElement).checked).toBe(true);
    expect(items[2]!.attributes("data-current")).toBeUndefined();
    expect(items[1]!.attributes("data-current")).toBe("");
  });

  it("翻页钮带和 IconButton floating/sm 相同的 data-variant / data-size 钩子", () => {
    const wrapper = mountSwitcher();
    const previous = wrapper.get('button[aria-label="上一个"]');
    const next = wrapper.get('button[aria-label="下一个"]');
    for (const nav of [previous, next]) {
      expect(nav.attributes("data-variant")).toBe("floating");
      expect(nav.attributes("data-size")).toBe("sm");
    }
  });

  it("翻页钮光标与 IconButton 一致，不显式写 pointer", () => {
    // IconButton 启用态没有 cursor 规则，靠全局 button 的默认光标；
    // 翻页钮也不该自己写 pointer，否则同库两个圆钮悬停样子不同。
    expect(iconButtonStyle).not.toMatch(/cursor:\s*pointer/);
    expect(switcherStyle).not.toMatch(/cursor:\s*pointer/);
    // 禁用态仍明确给 not-allowed
    expect(switcherStyle).toMatch(/cursor:\s*not-allowed/);
  });

  it("高对比焦点环交给系统强制色，不硬编码 Highlight", () => {
    expect(itemStyle).not.toMatch(
      /focus-visible[^{]*\{[^}]*outline:\s*2px solid Highlight/,
    );
    // 普通模式的焦点环还在，offset 仍是 7px
    const focus = styleBody(
      itemStyle,
      ".ef-avatar-switcher-item__input:focus-visible + .ef-avatar-switcher-item__avatar",
    );
    expect(focus).toContain("outline: 2px solid var(--ef-focus)");
    expect(focus).toContain("outline-offset: 7px");
  });

  it("竖排滚动区拿到 440px 内容高、512px 根高（flex-basis 必须是 0%）", () => {
    const scrollerBody = styleBody(
      switcherStyle,
      ".ef-avatar-switcher__scroller",
    );
    const flex = scrollerBody.match(/(?:^|[;\s])flex\s*:\s*([^;]+);/)?.[1]?.trim();
    const basis = scrollerBody.match(
      /(?:^|[;\s])flex-basis\s*:\s*([^;]+);/,
    )?.[1]?.trim();
    expect(flex ?? basis, "滚动区缺少 flex / flex-basis").toBeDefined();
    expect(
      declaration(switcherStyle, ".ef-avatar-switcher__scroller", "min-height"),
    ).toBe("0");

    // 交给浏览器解析这条声明：0% 必须留成百分比，不能变成 0px / auto
    const style = document.createElement("style");
    style.textContent = `.ef-flex-probe { flex-grow: 1; flex-shrink: 1; ${
      flex ? `flex: ${flex};` : `flex-basis: ${basis};`
    } }`;
    document.head.appendChild(style);
    const probe = document.createElement("div");
    probe.className = "ef-flex-probe";
    document.body.appendChild(probe);
    try {
      const computed = getComputedStyle(probe);
      expect(computed.flexGrow).toBe("1");
      expect(computed.flexShrink).toBe("1");
      // 写成 flex: 1 1 0 时这里不是 0%（0 被按 0px 处理），根因就会回来
      expect(computed.flexBasis).toBe("0%");
    } finally {
      probe.remove();
      style.remove();
    }

    // 4 项（测试里的默认名单）：4×56 + 3×16 + 12×2 = 296；加两端圆钮和缝 72 → 根 368
    const four = mountSwitcher();
    const fourCount = four.findAll(".ef-avatar-switcher-item").length;
    expect(fourCount).toBe(4);
    expect(verticalGeometry(fourCount)).toEqual({
      content: 296,
      root: 368,
      chrome: 72,
    });
    four.unmount();

    // 6 项（限高演示的完整名单）：6×56 + 5×16 + 12×2 = 440；根 512
    const six = mount(AvatarSwitcher, {
      props: { "aria-label": "值班人员", defaultValue: "chen" },
      slots: {
        default: () =>
          Array.from({ length: 6 }, (_, index) =>
            h(AvatarSwitcherItem, {
              value: `person-${index}`,
              label: `人员 ${index}`,
            }),
          ),
      },
    });
    expect(six.findAll(".ef-avatar-switcher-item")).toHaveLength(6);
    expect(verticalGeometry(6)).toEqual({ content: 440, root: 512, chrome: 72 });

    // 限高 20rem：根被压到 320，滚动区拿 320 - 72 = 248，内容是 440，真的能滚
    expect(320 - verticalGeometry(6).chrome).toBe(248);
    six.unmount();

    // 3 项：3×56 + 2×16 + 12×2 = 224；和 R3 隔离夹具里 0% 的实测视口一致
    expect(verticalGeometry(3)).toEqual({ content: 224, root: 296, chrome: 72 });
  });
});
