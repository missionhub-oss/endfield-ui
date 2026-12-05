/*
 * Avatar 的行为测试：首字 fallback、装饰模式、尺寸、选中、图片加载。
 * 视觉由演示页与像素审查负责。
 */
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import Avatar, { initialsOf } from "./Avatar.vue";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("initialsOf", () => {
  it("中文名取第一个字，拉丁字母的名字取前两个词的首字母", () => {
    expect(initialsOf("陈知远")).toBe("陈");
    expect(initialsOf("  林 澈 ")).toBe("林");
    expect(initialsOf("mira kessel")).toBe("MK");
    expect(initialsOf("Odile")).toBe("O");
    expect(initialsOf("")).toBe("");
  });
});

describe("Avatar", () => {
  it("没有图时是一张以名字命名的图，里面是名字的首字", () => {
    const wrapper = mount(Avatar, { props: { name: "陈知远" } });
    expect(wrapper.attributes("role")).toBe("img");
    expect(wrapper.attributes("aria-label")).toBe("陈知远");
    expect(wrapper.text()).toContain("陈");
    expect(wrapper.attributes("data-size")).toBe("md");
  });

  it("alt 传空串：纯装饰，对读屏隐藏", () => {
    const wrapper = mount(Avatar, {
      props: { name: "陈知远", alt: "" },
    });
    expect(wrapper.attributes("role")).toBeUndefined();
    expect(wrapper.attributes("aria-hidden")).toBe("true");
  });

  it("四档尺寸", () => {
    const wrapper = mount(Avatar, { props: { name: "林澈", size: "xl" } });
    expect(wrapper.attributes("data-size")).toBe("xl");
  });

  it("selected：带选中环标记", () => {
    const wrapper = mount(Avatar, { props: { name: "林澈", selected: true } });
    expect(wrapper.attributes("data-selected")).toBe("");
  });

  it("src 传 null：等同没有图，显示首字而不是空图", () => {
    const wrapper = mount(Avatar, {
      props: { name: "陈知远", src: null },
    });
    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.find(".ef-avatar__fallback").exists()).toBe(true);
    expect(wrapper.text()).toContain("陈");
  });

  it("外部 role / aria-label 不会改掉图片语义，其余原生属性照旧透传", () => {
    const wrapper = mount(Avatar, {
      props: { name: "陈知远" },
      attrs: {
        role: "button",
        "aria-label": "外部名称",
        title: "标题",
        "data-testid": "avatar",
      },
    });
    expect(wrapper.attributes("role")).toBe("img");
    expect(wrapper.attributes("aria-label")).toBe("陈知远");
    expect(wrapper.attributes("title")).toBe("标题");
    expect(wrapper.attributes("data-testid")).toBe("avatar");
  });

  it("装饰头像不会被外部 aria-hidden / role 重新暴露", () => {
    const wrapper = mount(Avatar, {
      props: { name: "陈知远", alt: "" },
      attrs: { "aria-hidden": "false", role: "listitem", "aria-label": "外部名称" },
    });
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.attributes("role")).toBeUndefined();
    expect(wrapper.attributes("aria-label")).toBeUndefined();
  });

  it("外部 class / style 仍和内置类合并", () => {
    const wrapper = mount(Avatar, {
      props: { name: "林澈" },
      attrs: { class: "size-24", style: "opacity: 0.5" },
    });
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(["ef-avatar", "size-24"]),
    );
    expect(wrapper.attributes("style")).toContain("opacity");
  });

  it("子元素代替首字", () => {
    const wrapper = mount(Avatar, {
      props: { name: "访客" },
      slots: { default: "<svg data-testid=\"icon\" />" },
    });
    expect(wrapper.find('[data-testid="icon"]').exists()).toBe(true);
    expect(wrapper.text()).not.toContain("访");
  });

  it("图加载好了才换上去；没加载出来时一直是首字", async () => {
    vi.stubGlobal(
      "Image",
      class {
        onload: (() => void) | null = null;
        onerror: (() => void) | null = null;
        set src(_value: string) {
          queueMicrotask(() => this.onload?.());
        }
      },
    );
    const wrapper = mount(Avatar, {
      props: { name: "陈知远", src: "/portrait.svg" },
    });
    await vi.waitFor(() => {
      expect(wrapper.find("img").exists()).toBe(true);
    });
    expect(wrapper.find("img").attributes("src")).toBe("/portrait.svg");
    // 名称在外面那一层上，里面的图不再重复
    expect(wrapper.find("img").attributes("alt")).toBe("");
    // 图出现后首字 fallback 退出 DOM，不会再作为第二个 flex 子项把图挤偏
    expect(wrapper.find(".ef-avatar__fallback").exists()).toBe(false);
    expect(wrapper.text()).toBe("");
  });

  it("图加载成功后，图标 fallback 也一起退出 DOM", async () => {
    vi.stubGlobal(
      "Image",
      class {
        onload: (() => void) | null = null;
        onerror: (() => void) | null = null;
        set src(_value: string) {
          queueMicrotask(() => this.onload?.());
        }
      },
    );
    const wrapper = mount(Avatar, {
      props: { name: "访客", src: "/portrait.svg" },
      slots: { default: "<svg data-testid=\"icon\" />" },
    });
    await vi.waitFor(() => {
      expect(wrapper.find("img").exists()).toBe(true);
    });
    expect(wrapper.find('[data-testid="icon"]').exists()).toBe(false);
  });

  it("图加载失败时保持首字", async () => {
    vi.stubGlobal(
      "Image",
      class {
        onload: (() => void) | null = null;
        onerror: (() => void) | null = null;
        set src(_value: string) {
          queueMicrotask(() => this.onerror?.());
        }
      },
    );
    const wrapper = mount(Avatar, {
      props: { name: "陈知远", src: "/broken.svg" },
    });
    await Promise.resolve();
    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.text()).toContain("陈");
  });
});
