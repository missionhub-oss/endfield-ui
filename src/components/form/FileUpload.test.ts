/*
 * FileUpload 的行为测试：真输入框、选择、拖放、校验、去重、移除、受控与 Field 集成。
 */
import { mount, type VueWrapper } from "@vue/test-utils";
import { defineComponent, defineCustomElement, nextTick, ref } from "vue";
import { describe, expect, it } from "vitest";
import Field from "./Field.vue";
import FileUpload from "./FileUpload.vue";
import type { FileUploadLabels } from "./FileUpload.vue";
import { withHostBridge } from "../../web-host";

const KB = 1024;
const MB = 1024 * KB;

/* 大小直接写进 File，不真的分配那么大的内容 */
function file(name: string, type: string, size = 2 * KB, lastModified = 1) {
  const made = new File(["x"], name, { type, lastModified });
  Object.defineProperty(made, "size", { value: size });
  return made;
}

const pdf = file("交接单.pdf", "application/pdf", 1.5 * MB);
const png = file("现场.png", "image/png", 300 * KB);
const exe = file("工具.exe", "application/x-msdownload");
const big = file("全景.png", "image/png", 12 * MB);

const transfer = (files: File[]) => ({
  dataTransfer: { files, types: ["Files"] },
});

async function choose(wrapper: VueWrapper, files: File[]) {
  const input = wrapper.find('input[type="file"]');
  Object.defineProperty(input.element, "files", { value: files, configurable: true });
  await input.trigger("change");
  await nextTick();
  await nextTick();
}

async function drop(wrapper: VueWrapper, files: File[]) {
  await wrapper.find("[data-dropzone]").trigger("drop", transfer(files));
  await nextTick();
  await nextTick();
}

const names = (wrapper: VueWrapper) =>
  wrapper.findAll(".ef-file-item__name").map((node) => node.text());

type UploadOverrides = Partial<{
  multiple: boolean;
  accept: string;
  name: string;
  description: string;
  maxSize: number;
  maxFiles: number;
  defaultValue: File[];
  modelValue: File[];
  disabled: boolean;
  invalid: boolean;
  title: string;
  browseLabel: string;
  removeLabel: (name: string) => string;
  labels: Partial<FileUploadLabels>;
}>;

const mountUpload = (props: UploadOverrides = {}) =>
  mount(FileUpload, { props, attrs: { "aria-label": "交接附件" } });

describe("FileUpload", () => {
  it("里面是一个真的文件输入框：名称、accept、multiple、name 都在它上面", () => {
    const wrapper = mountUpload({ multiple: true, accept: ".pdf,image/*", name: "attachments" });
    const input = wrapper.find('input[type="file"]');
    expect(input.attributes("aria-label")).toBe("交接附件");
    expect(input.attributes("accept")).toBe(".pdf,image/*");
    expect(input.attributes("name")).toBe("attachments");
    expect(input.attributes("multiple")).toBeDefined();
    expect(wrapper.find("[data-dropzone]").element.contains(input.element)).toBe(true);
  });

  it("投放区的字：一行说明加带下划线的几个字，下面是限制", () => {
    const wrapper = mountUpload({ description: "PDF 或图片，单个不超过 10 MB" });
    const zone = wrapper.find("[data-dropzone]");
    expect(zone.text()).toContain("把文件拖到这里，或者");
    expect(wrapper.find(".ef-file-upload__browse").text()).toBe("选择文件");
    expect(wrapper.find(".ef-file-upload__description").text()).toBe(
      "PDF 或图片，单个不超过 10 MB",
    );
  });

  it("选文件：列出来，每个文件一行，带扩展名和大小", async () => {
    const wrapper = mountUpload({ multiple: true });
    expect(wrapper.findAll(".ef-file-upload__row")).toHaveLength(0);

    await choose(wrapper, [pdf, png]);
    const emitted = wrapper.emitted("update:modelValue");
    expect(emitted).toHaveLength(1);
    expect((emitted![0]![0] as File[]).map((item) => item.name)).toEqual([
      "交接单.pdf",
      "现场.png",
    ]);
    expect(names(wrapper)).toEqual(["交接单.pdf", "现场.png"]);
    expect(wrapper.text()).toContain("PDF");
    expect(wrapper.text()).toContain("1.5 MB");
    expect(wrapper.find(".ef-file-upload__selected").text()).toBe("已选 2 个文件");
    expect(wrapper.find(".ef-file-upload__selected").attributes("aria-live")).toBe("polite");
  });

  it("再选一次是接着加；同一个文件不重复加", async () => {
    const wrapper = mountUpload({ multiple: true });
    await choose(wrapper, [pdf]);
    await choose(wrapper, [png, file("交接单.pdf", "application/pdf", 1.5 * MB)]);
    expect(names(wrapper)).toEqual(["交接单.pdf", "现场.png"]);
    expect(wrapper.find("[data-rejections]").text()).toBe("");
  });

  it("不是 multiple：新选的替掉原来的", async () => {
    const wrapper = mountUpload({ defaultValue: [pdf] });
    await choose(wrapper, [png]);
    expect(names(wrapper)).toEqual(["现场.png"]);
    const emitted = wrapper.emitted("update:modelValue");
    expect((emitted!.at(-1)![0] as File[]).map((item) => item.name)).toEqual(["现场.png"]);
  });

  it("拖进来：拖到上面时线变实、出取景角、字换一句；放下就加进去", async () => {
    const wrapper = mountUpload({ multiple: true });
    const zone = wrapper.find("[data-dropzone]");
    await zone.trigger("dragenter", transfer([pdf]));
    expect(zone.attributes("data-dragging")).toBe("");
    expect(zone.text()).toContain("松开，放进来");
    expect(wrapper.find(".ef-file-upload__brackets").exists()).toBe(true);

    await drop(wrapper, [pdf, png]);
    expect(wrapper.find("[data-dropzone]").attributes("data-dragging")).toBeUndefined();
    expect(wrapper.find(".ef-file-upload__brackets").exists()).toBe(false);
    expect(wrapper.find("[data-dropzone]").text()).toContain("把文件拖到这里，或者");
    expect(names(wrapper)).toEqual(["交接单.pdf", "现场.png"]);
  });

  it("拖过里面的子元素不会闪：进了两层、出了一层，还算在上面", async () => {
    const wrapper = mountUpload();
    const zone = wrapper.find("[data-dropzone]");
    const input = wrapper.find('input[type="file"]');

    await zone.trigger("dragenter", transfer([pdf]));
    await input.trigger("dragenter", transfer([pdf]));
    await zone.trigger("dragleave", transfer([pdf]));
    expect(zone.attributes("data-dragging")).toBe("");

    await input.trigger("dragleave", transfer([pdf]));
    expect(zone.attributes("data-dragging")).toBeUndefined();
  });

  it("拖的不是文件：不理", async () => {
    const wrapper = mountUpload();
    const zone = wrapper.find("[data-dropzone]");
    await zone.trigger("dragenter", { dataTransfer: { files: [], types: ["text/plain"] } });
    expect(zone.attributes("data-dragging")).toBeUndefined();
  });

  it("把关：类型不对、太大、个数超了的不加，下面出一行说明，reject 拿到原因", async () => {
    const wrapper = mountUpload({
      multiple: true,
      accept: ".pdf,image/*",
      maxSize: 10 * MB,
      maxFiles: 2,
    });
    const third = file("草图.png", "image/png");
    await drop(wrapper, [exe, big, pdf, png, third]);

    expect(names(wrapper)).toEqual(["交接单.pdf", "现场.png"]);
    const rejects = wrapper.emitted("reject");
    expect(rejects).toHaveLength(1);
    expect((rejects![0]![0] as Array<{ file: File; reason: string }>).map((item) => item.reason)).toEqual([
      "type",
      "size",
      "count",
    ]);
    const line = wrapper.find("[data-rejections]");
    expect(line.attributes("aria-live")).toBe("polite");
    expect(line.text()).toContain(
      "3 个文件没有加进来：工具.exe 类型不对；全景.png 超过 10 MB；草图.png 超出个数上限（最多 2 个）",
    );
  });

  it("下一次加文件时那一行换掉；都合格就没有了", async () => {
    const wrapper = mountUpload({ multiple: true, accept: ".pdf" });
    await drop(wrapper, [exe]);
    expect(wrapper.find("[data-rejections]").text()).toContain("1 个文件没有加进来");

    await drop(wrapper, [pdf]);
    expect(wrapper.find("[data-rejections]").text()).toBe("");
  });

  it("只收一个时一次拖进来几个：第一个合格的留下，其余算超了", async () => {
    const wrapper = mountUpload({ accept: ".pdf,image/*" });
    await drop(wrapper, [exe, pdf, png]);
    expect(names(wrapper)).toEqual(["交接单.pdf"]);
    const rejects = wrapper.emitted("reject");
    expect((rejects![0]![0] as Array<{ reason: string }>).map((item) => item.reason)).toEqual([
      "type",
      "count",
    ]);

    await drop(wrapper, [exe]);
    expect(names(wrapper)).toEqual(["交接单.pdf"]);
  });

  it("移除：发出新的列表，那一行从页面上消失", async () => {
    const wrapper = mountUpload({ multiple: true, defaultValue: [pdf, png] });
    await wrapper.find('.ef-file-item__remove[aria-label="移除交接单.pdf"]').trigger("click");
    await nextTick();
    await nextTick();

    const emitted = wrapper.emitted("update:modelValue");
    expect((emitted!.at(-1)![0] as File[]).map((item) => item.name)).toEqual(["现场.png"]);
    expect(names(wrapper)).toEqual(["现场.png"]);
  });

  it("禁用：选不了、拖进来不收，移除钮也不可点", async () => {
    const wrapper = mountUpload({ disabled: true, defaultValue: [pdf] });
    expect(wrapper.find('input[type="file"]').attributes("disabled")).toBeDefined();
    expect(wrapper.find(".ef-file-item__remove").attributes("disabled")).toBeDefined();

    await wrapper.find("[data-dropzone]").trigger("dragenter", transfer([png]));
    expect(wrapper.find("[data-dropzone]").attributes("data-dragging")).toBeUndefined();
    await drop(wrapper, [png]);
    expect(names(wrapper)).toEqual(["交接单.pdf"]);
  });

  it("受控：只报告，列的是传进来的值", async () => {
    const wrapper = mount(FileUpload, {
      props: { multiple: true, modelValue: [pdf] },
      attrs: { "aria-label": "交接附件" },
    });
    await choose(wrapper, [png]);
    const emitted = wrapper.emitted("update:modelValue");
    expect((emitted!.at(-1)![0] as File[]).map((item) => item.name)).toEqual([
      "交接单.pdf",
      "现场.png",
    ]);
    // 父级没把值写回来，列表照旧
    expect(names(wrapper)).toEqual(["交接单.pdf"]);
  });

  it("放进 Field：标签、帮助、错误、必填都跟着字段", async () => {
    const error = ref<string | undefined>(undefined);
    const Host = defineComponent({
      components: { Field, FileUpload },
      setup: () => ({ error }),
      template: `
        <Field label="交接附件" help="PDF 或图片。" required :error="error">
          <FileUpload />
        </Field>
      `,
    });
    const wrapper = mount(Host);
    const input = wrapper.find('input[type="file"]');
    expect(input.attributes("id")).toBe(wrapper.find("label").attributes("for"));
    expect(input.attributes("required")).toBeDefined();
    expect(input.attributes("aria-describedby")).toBe(wrapper.find(".ef-field__help").attributes("id"));

    error.value = "至少放一个文件。";
    await nextTick();
    expect(input.attributes("aria-invalid")).toBe("true");
    expect(wrapper.find("[data-dropzone]").classes()).toContain("is-invalid");
  });

  it("那几句话可以换", async () => {
    const wrapper = mount(FileUpload, {
      props: {
        accept: ".pdf",
        title: "Drop files here, or",
        browseLabel: "browse",
        removeLabel: (name: string) => `Remove ${name}`,
        labels: {
          list: "Files",
          rejected: (count: number) => `${count} not added`,
          type: "wrong type",
        },
        defaultValue: [pdf],
      },
      attrs: { "aria-label": "Files" },
    });
    expect(wrapper.find("[data-dropzone]").text()).toContain("Drop files here, orbrowse");
    expect(wrapper.find("ul").attributes("aria-label")).toBe("Files");
    expect(wrapper.find(".ef-file-item__remove").attributes("aria-label")).toBe("Remove 交接单.pdf");

    await drop(wrapper, [exe]);
    expect(wrapper.find("[data-rejections]").text()).toContain("1 not added：工具.exe wrong type");
  });

  it("aria-label / aria-describedby 只落到输入框，根上不再留一份", () => {
    const wrapper = mount(FileUpload, {
      props: { "aria-label": "交接附件", "aria-describedby": "hint" },
    });
    const input = wrapper.find('input[type="file"]');
    expect(input.attributes("aria-label")).toBe("交接附件");
    expect(input.attributes("aria-describedby")).toBe("hint");

    // 根 div 重复带一份会让读屏把整组读成有名字的容器
    expect(wrapper.attributes("aria-label")).toBeUndefined();
    expect(wrapper.attributes("aria-describedby")).toBeUndefined();
    expect(wrapper.attributes("ariadescribedby")).toBeUndefined();
  });

  it("只放空白 #description 插槽：不给那一行留 21px", async () => {
    const wrapper = mount(FileUpload, {
      props: { "aria-label": "交接附件" },
      slots: { description: " \n " },
    });
    await nextTick();
    expect(wrapper.find(".ef-file-upload__description").classes()).toContain("is-blank");
  });

  it("拖入时取景角带 data-brackets 钩子（参考的选择器）", async () => {
    const wrapper = mountUpload();
    expect(wrapper.find("[data-brackets]").exists()).toBe(false);
    await wrapper.find("[data-dropzone]").trigger("dragenter", transfer([pdf]));
    const brackets = wrapper.find("[data-brackets]");
    expect(brackets.exists()).toBe(true);
    expect(brackets.attributes("aria-hidden")).toBe("true");
  });

  it("移除一行后焦点落到下一行的移除钮", async () => {
    // 焦点要落在文档里才读得到：挂到 body 上，测试结束再拆
    const host = document.createElement("div");
    document.body.append(host);
    const attached = mount(FileUpload, {
      props: { multiple: true, defaultValue: [pdf, png] },
      attrs: { "aria-label": "交接附件" },
      attachTo: host,
    });
    await nextTick();

    await attached
      .find('.ef-file-item__remove[aria-label="移除交接单.pdf"]')
      .trigger("click");

    const rows = attached.findAll(".ef-file-upload__row");
    expect(rows).toHaveLength(1);
    expect(rows[0]!.find(".ef-file-item__name").text()).toBe("现场.png");

    // jsdom 没有动画：收起当场完成，焦点交给下一行（此时是唯一剩下的那一行）
    await nextTick();
    await nextTick();
    const remove = attached.find(".ef-file-item__remove");
    expect(document.activeElement).toBe(remove.element);
    attached.unmount();
    host.remove();
  });

  it("退场中：行带 data-leaving、inert，画的是最后一次的内容", async () => {
    /*
     * jsdom 没有动画，行会当场收掉。这里造一个永远不结束的动画：
     * 行留在 DOM 里，才能检查“走的那一行”的属性和内容冻结。
     */
    const original = HTMLElement.prototype.getAnimations;
    HTMLElement.prototype.getAnimations = function () {
      return [
        {
          effect: { getComputedTiming: () => ({ iterations: 1 }) },
          finished: new Promise(() => {}),
        } as unknown as Animation,
      ];
    };

    try {
      const wrapper = mountUpload({ multiple: true, defaultValue: [pdf, png] });
      await wrapper
        .find('.ef-file-item__remove[aria-label="移除交接单.pdf"]')
        .trigger("click");
      await nextTick();
      await nextTick();

      const leaving = wrapper.find("[data-leaving]");
      expect(leaving.exists()).toBe(true);
      expect(leaving.attributes("inert")).toBeDefined();
      expect(leaving.attributes("aria-hidden")).toBe("true");
      // 使用方那边已经删了这个文件：行里仍是最后一次画的内容，不跳成空白
      expect(leaving.find(".ef-file-item__name").text()).toBe("交接单.pdf");
    } finally {
      HTMLElement.prototype.getAnimations = original;
    }
  });

  it("新加进来的行带淡入类；一开始就在的不带", async () => {
    const wrapper = mountUpload({ multiple: true, defaultValue: [pdf] });
    expect(wrapper.find(".ef-file-upload__row").classes()).not.toContain("is-entering");

    await drop(wrapper, [png]);
    const rows = wrapper.findAll(".ef-file-upload__row");
    expect(rows).toHaveLength(2);
    expect(rows[0]!.classes()).not.toContain("is-entering");
    expect(rows[1]!.classes()).toContain("is-entering");
  });

  it("原生自定义元素：aria-label / aria-describedby 也进到 input", async () => {
    if (typeof customElements === "undefined") return;
    const tag = "ef-file-upload-test";
    if (!customElements.get(tag)) {
      customElements.define(
        tag,
        withHostBridge(defineCustomElement(FileUpload, { shadowRoot: false })),
      );
    }
    const element = document.createElement(tag);
    element.setAttribute("aria-label", "交接附件");
    element.setAttribute("aria-describedby", "hint");
    document.body.append(element);
    await nextTick();
    await nextTick();

    const input = element.querySelector('input[type="file"]');
    expect(input?.getAttribute("aria-label")).toBe("交接附件");
    expect(input?.getAttribute("aria-describedby")).toBe("hint");
    // 根上不再重复一份，也不会有 camelize 后剩下的非法属性
    expect(element.querySelector(".ef-file-upload")?.hasAttribute("aria-label")).toBe(false);
    expect(element.hasAttribute("ariadescribedby")).toBe(false);
    element.remove();
  });

  it("原生自定义元素上 host 的 id 不复制给 input，inputId 可以显式命名", async () => {
    if (typeof customElements === "undefined") return;
    const tag = "ef-file-upload-id-test";
    if (!customElements.get(tag)) {
      customElements.define(
        tag,
        withHostBridge(defineCustomElement(FileUpload, { shadowRoot: false })),
      );
    }
    const element = document.createElement(tag);
    element.setAttribute("id", "host-id");
    element.setAttribute("input-id", "input-id");
    document.body.append(element);
    await nextTick();
    await nextTick();

    expect(element.querySelector('input[type="file"]')?.id).toBe("input-id");
    expect(element.querySelectorAll("#input-id")).toHaveLength(1);
    element.remove();
  });
});
