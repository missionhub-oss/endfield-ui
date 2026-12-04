/*
 * FileItem 的行为测试：扩展名、大小、四种状态、移除与重试、链接、as 路由属性。
 */
import { mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { describe, expect, it, vi } from "vitest";
import FileItem from "./FileItem.vue";

const KB = 1024;
const MB = 1024 * KB;

/* 假的路由链接：to 是它自己的 prop，地址由它算出来 */
const RouterLink = defineComponent({
  props: { to: { type: String, default: undefined } },
  setup(props, { slots }) {
    return () =>
      h(
        "a",
        { href: `#${props.to ?? ""}`, "data-router-link": "" },
        slots.default?.(),
      );
  },
});

describe("FileItem", () => {
  it("只是列出来：扩展名标签是装饰，文件名过长时完整的在 title 里", () => {
    const wrapper = mount(FileItem, {
      props: { name: "第七勘探区测绘记录.final.PDF", size: 1536 },
    });
    const name = wrapper.find(".ef-file-item__name");
    expect(name.text()).toBe("第七勘探区测绘记录.final.PDF");
    expect(name.attributes("title")).toBe("第七勘探区测绘记录.final.PDF");

    const tag = wrapper.find("[data-extension]");
    expect(tag.text()).toBe("PDF");
    expect(tag.attributes("aria-hidden")).toBe("true");
    expect(wrapper.find("[data-meta]").text()).toBe("1.5 KB");
    // 没传 removable 就没有移除钮
    expect(wrapper.find("button").exists()).toBe(false);
  });

  it("没有扩展名的写 FILE", () => {
    const wrapper = mount(FileItem, { props: { name: "README" } });
    expect(wrapper.find("[data-extension]").text()).toBe("FILE");
  });

  it("uploading：行底一条进度条，大小的位置换成百分比", () => {
    const wrapper = mount(FileItem, {
      props: { name: "a.pdf", size: 2048, status: "uploading", progress: 41.6 },
    });
    expect(wrapper.attributes("data-status")).toBe("uploading");
    expect(wrapper.find('[role="progressbar"]').attributes("aria-valuenow")).toBe("41.6");
    expect(wrapper.find('[role="progressbar"]').attributes("aria-label")).toBe("a.pdf的上传进度");
    expect(wrapper.find("[data-meta]").text()).toBe("42%");
    expect(wrapper.text()).not.toContain("2 KB");
  });

  it("uploading 不传 progress：不确定进度", () => {
    const wrapper = mount(FileItem, {
      props: { name: "a.pdf", size: 2048, status: "uploading" },
    });
    expect(wrapper.find('[role="progressbar"]').attributes("aria-valuenow")).toBeUndefined();
    expect(wrapper.find("[data-meta]").exists()).toBe(false);
  });

  it("done：一个成功图标，读屏多听到一句", () => {
    const wrapper = mount(FileItem, {
      props: { name: "a.pdf", size: 2048, status: "done" },
    });
    expect(wrapper.find(".ef-file-item__done").exists()).toBe(true);
    expect(wrapper.find(".ef-file-item__done-label").text()).toBe("已上传");
    expect(wrapper.find("[data-meta]").text()).toBe("2 KB");
    expect(wrapper.find('[role="progressbar"]').exists()).toBe(false);
  });

  it("error：文件名下面一行说明；传了 retryable 多一个重试", async () => {
    const wrapper = mount(FileItem, {
      props: { name: "a.pdf", status: "error", error: "网络断了，没传完。" },
    });
    expect(wrapper.find(".ef-file-item__error").text()).toContain("网络断了，没传完。");
    expect(wrapper.find("button").exists()).toBe(false);

    await wrapper.setProps({ retryable: true });
    await wrapper.find(".ef-file-item__retry").trigger("click");
    expect(wrapper.emitted("retry")).toHaveLength(1);
  });

  it("重试可以放富内容：retry 插槽替掉文字", () => {
    const wrapper = mount(FileItem, {
      props: { name: "a.pdf", status: "error", retryable: true },
      slots: { retry: "<span class=\"custom-retry\">再试一次</span>" },
    });
    const button = wrapper.find(".ef-file-item__retry");
    expect(button.find(".custom-retry").text()).toBe("再试一次");
  });

  it("移除钮有名称；点了抛出 remove", async () => {
    const wrapper = mount(FileItem, {
      props: { name: "a.pdf", removable: true },
    });
    const button = wrapper.find(".ef-file-item__remove");
    expect(button.attributes("aria-label")).toBe("移除a.pdf");
    await button.trigger("click");
    expect(wrapper.emitted("remove")).toHaveLength(1);
  });

  it("传了 href 文件名是链接", () => {
    const wrapper = mount(FileItem, {
      props: { name: "a.pdf", href: "/files/a.pdf", target: "_blank" },
    });
    const link = wrapper.find("a");
    expect(link.attributes("href")).toBe("/files/a.pdf");
    expect(link.attributes("target")).toBe("_blank");
    expect(link.text()).toBe("a.pdf");
  });

  it("as 换成路由链接：to 到链接上，根属性留在行上", () => {
    const wrapper = mount(FileItem, {
      props: { name: "a.pdf", as: RouterLink },
      attrs: {
        to: "/archive/a.pdf",
        id: "file-row",
        role: "listitem",
        "aria-label": "附件 a.pdf",
        "data-testid": "file-row",
        title: "附件",
        class: "extra-row",
        style: "opacity: 0.5",
      },
    });
    const link = wrapper.get("a.ef-file-item__link");

    // to 是路由链接自己的 prop，由它变成地址
    expect(link.attributes("href")).toBe("#/archive/a.pdf");
    expect(link.attributes("data-router-link")).toBe("");
    expect(link.text()).toBe("a.pdf");
    expect(link.attributes("title")).toBe("a.pdf");

    // 行自己的属性留在行根，不跟着到链接
    expect(wrapper.attributes("to")).toBeUndefined();
    expect(wrapper.attributes("id")).toBe("file-row");
    expect(wrapper.attributes("role")).toBe("listitem");
    expect(wrapper.attributes("aria-label")).toBe("附件 a.pdf");
    expect(wrapper.attributes("data-testid")).toBe("file-row");
    expect(wrapper.attributes("title")).toBe("附件");
    expect(wrapper.classes()).toContain("extra-row");
    expect(wrapper.attributes("style")).toContain("opacity: 0.5");

    expect(link.attributes("id")).toBeUndefined();
    expect(link.attributes("role")).toBeUndefined();
    expect(link.attributes("aria-label")).toBeUndefined();
    expect(link.attributes("data-testid")).toBeUndefined();
    expect(link.classes()).not.toContain("extra-row");
  });

  it("as 路由链接：行级监听器留在行根，链接上不再重复", async () => {
    const onClick = vi.fn();
    const onMouseenter = vi.fn();
    const wrapper = mount(FileItem, {
      props: { name: "a.pdf", as: RouterLink },
      attrs: { to: "/archive/a.pdf", onClick, onMouseenter },
    });
    const link = wrapper.get("a.ef-file-item__link");

    await wrapper.trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);

    // 链接上的点击冒泡回行根，行级监听仍然生效
    await link.trigger("click");
    expect(onClick).toHaveBeenCalledTimes(2);

    await wrapper.trigger("mouseenter");
    expect(onMouseenter).toHaveBeenCalledTimes(1);

    // mouseenter 不冒泡：从链接触发不会到行根，说明链接上没挂监听
    await link.trigger("mouseenter");
    expect(onMouseenter).toHaveBeenCalledTimes(1);
  });

  it("禁用时移除钮不可点", () => {
    const wrapper = mount(FileItem, {
      props: { name: "a.pdf", disabled: true, removable: true },
    });
    expect(wrapper.find(".ef-file-item__remove").attributes("disabled")).toBeDefined();
  });

  it("进度可以按比例超过 100 时夹回 100", () => {
    const wrapper = mount(FileItem, {
      props: { name: "a.pdf", status: "uploading", progress: 140 },
    });
    expect(wrapper.find("[data-meta]").text()).toBe("100%");
  });

  it("大文件按 MB 显示", () => {
    const wrapper = mount(FileItem, { props: { name: "a.pdf", size: 2.1 * MB } });
    expect(wrapper.find("[data-meta]").text()).toBe("2.1 MB");
  });
});
