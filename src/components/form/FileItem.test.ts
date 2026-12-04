/*
 * FileItem 的行为测试：扩展名、大小、四种状态、移除与重试、链接。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import FileItem from "./FileItem.vue";

const KB = 1024;
const MB = 1024 * KB;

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
