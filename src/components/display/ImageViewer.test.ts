/*
 * ImageViewer / ImageViewerItem 的行为测试：缩略图、打开大图、翻页、键盘、关闭后焦点。
 */
import {
  enableAutoUnmount,
  flushPromises,
  mount,
} from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick } from "vue";
import ImageViewer from "./ImageViewer.vue";
import ImageViewerItem from "./ImageViewerItem.vue";

enableAutoUnmount(afterEach);

beforeEach(() => {
  document.body.innerHTML = "";
});

afterEach(() => {
  vi.restoreAllMocks();
});

const photo = (seed: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 72"><rect width="96" height="72" fill="#${seed % 2 === 0 ? "383838" : "484848"}"/><circle cx="70" cy="24" r="10" fill="#fffa00"/></svg>`,
  )}`;

const shots = [
  { title: "三号管廊入口", description: "北段复测当天拍的。" },
  { title: "信标 B-12", description: "装在管壁的高处。" },
  { title: "滤芯入库", description: "十二件，分两箱。" },
  { title: "夜班交接", description: "交接单贴在终端旁边。" },
];

function mountViewer(props: Record<string, unknown> = {}) {
  return mount(
    defineComponent({
      render() {
        return h(
          ImageViewer,
          { "aria-label": "现场照片", ...props },
          {
            default: () =>
              shots.map((shot, position) =>
                h(ImageViewerItem, {
                  key: shot.title,
                  title: shot.title,
                  description: shot.description,
                  src: photo(position),
                  alt: "",
                }),
              ),
          },
        );
      },
    }),
    { attachTo: document.body },
  );
}

const thumb = (title: string) =>
  document.body.querySelector<HTMLButtonElement>(
    `button[aria-label="查看大图：${title}"]`,
  );

const dialog = () =>
  document.body.querySelector<HTMLElement>('[role="dialog"]');

const count = () =>
  dialog()?.querySelector("[data-count]")?.textContent?.trim() ?? null;

async function openAt(title: string) {
  thumb(title)!.click();
  await flushPromises();
  await nextTick();
  return dialog()!;
}

describe("ImageViewer", () => {
  it("原地是一个有名称的缩略图列表，每张是一个带名称的按钮", () => {
    mountViewer();
    const list = document.body.querySelector("ul")!;
    expect(list.getAttribute("aria-label")).toBe("现场照片");
    expect(list.getAttribute("data-ratio")).toBe("4/3");
    const buttons = list.querySelectorAll("button");
    expect(buttons).toHaveLength(4);
    expect(buttons[0]!.getAttribute("aria-label")).toBe(
      "查看大图：三号管廊入口",
    );
    expect(buttons[0]!.getAttribute("aria-haspopup")).toBe("dialog");
    expect(buttons[0]!.querySelector("img")!.getAttribute("src")).toBe(
      photo(0),
    );
    expect(dialog()).toBeNull();
  });

  it("没有文字标题时按钮报第几张；也可以自己起名", async () => {
    mount(
      defineComponent({
        render() {
          return h(
            ImageViewer,
            { "aria-label": "测绘图", viewLabel: "放大" },
            {
              default: () => [
                h(ImageViewerItem, { src: photo(0) }),
                h(ImageViewerItem, {
                  src: photo(1),
                  "aria-label": "放大第十五幅",
                }),
              ],
            },
          );
        },
      }),
      { attachTo: document.body },
    );
    await nextTick();
    const buttons = document.body.querySelectorAll("button");
    expect(buttons[0]!.getAttribute("aria-label")).toBe(
      "放大：第 1 张，共 2 张",
    );
    expect(buttons[1]!.getAttribute("aria-label")).toBe("放大第十五幅");
  });

  it("点第几张，大图层就开在第几张：计数、标题、说明都是它的", async () => {
    mountViewer();
    const layer = await openAt("滤芯入库");
    expect(layer.getAttribute("data-theme")).toBe("dark");
    expect(count()).toBe("3 / 4");
    expect(layer.textContent).toContain("滤芯入库");
    expect(layer.textContent).toContain("十二件，分两箱。");
    expect(layer.getAttribute("aria-labelledby")).toBeTruthy();
    expect(layer.querySelector("h2")!.textContent).toBe("现场照片");
  });

  it("有说明时也只把说明留在 live region，不绑 aria-describedby", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mountViewer();
    const layer = await openAt("滤芯入库");

    /* 参考的弹层只有 Title：说明在 aria-live 区域，不接成 dialog description */
    expect(layer.hasAttribute("aria-describedby")).toBe(false);
    const description = layer.querySelector(
      ".ef-image-viewer__description",
    );
    expect(description?.textContent?.trim()).toBe("十二件，分两箱。");
    expect(warn.mock.calls.flat().join(" ")).not.toContain(
      "Missing `Description`",
    );

    layer
      .querySelector<HTMLButtonElement>('button[aria-label="下一张"]')!
      .click();
    await nextTick();
    expect(
      dialog()
        ?.querySelector(".ef-image-viewer__description")
        ?.textContent?.trim(),
    ).toBe("交接单贴在终端旁边。");
  });

  it("没有说明时不绑 aria-describedby，也不触发缺描述警告", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mount(
      defineComponent({
        render() {
          return h(
            ImageViewer,
            { "aria-label": "现场照片" },
            {
              default: () => [
                h(ImageViewerItem, {
                  title: "三号管廊入口",
                  src: photo(0),
                  alt: "",
                }),
              ],
            },
          );
        },
      }),
      { attachTo: document.body },
    );
    const layer = await openAt("三号管廊入口");

    expect(layer.hasAttribute("aria-describedby")).toBe(false);
    expect(warn.mock.calls.flat().join(" ")).not.toContain(
      "Missing `Description`",
    );
  });

  it("打开时焦点在这一层自己身上；方向键、Home、End 翻页", async () => {
    mountViewer();
    const layer = await openAt("信标 B-12");
    expect(document.activeElement).toBe(layer);
    expect(count()).toBe("2 / 4");

    layer.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
    );
    await nextTick();
    expect(count()).toBe("3 / 4");

    layer.dispatchEvent(
      new KeyboardEvent("keydown", { key: "End", bubbles: true }),
    );
    await nextTick();
    expect(count()).toBe("4 / 4");

    layer.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Home", bubbles: true }),
    );
    await nextTick();
    expect(count()).toBe("1 / 4");
  });

  it("翻页钮换张；到头时对应的钮禁用", async () => {
    mountViewer();
    const layer = await openAt("三号管廊入口");
    const previous = layer.querySelector<HTMLButtonElement>(
      'button[aria-label="上一张"]',
    )!;
    const next = layer.querySelector<HTMLButtonElement>(
      'button[aria-label="下一张"]',
    )!;
    expect(previous.disabled).toBe(true);

    next.click();
    await nextTick();
    expect(count()).toBe("2 / 4");
    expect(previous.disabled).toBe(false);

    next.click();
    await nextTick();
    next.click();
    await nextTick();
    expect(count()).toBe("4 / 4");
    expect(next.disabled).toBe(true);
  });

  it("loop：到头之后绕回另一头", async () => {
    mountViewer({ loop: true });
    const layer = await openAt("夜班交接");
    const next = layer.querySelector<HTMLButtonElement>(
      'button[aria-label="下一张"]',
    )!;
    expect(next.disabled).toBe(false);
    next.click();
    await nextTick();
    expect(count()).toBe("1 / 4");
  });

  it("Esc 关闭，焦点回到当前这一张的缩略图", async () => {
    mountViewer();
    const layer = await openAt("三号管廊入口");
    const next = layer.querySelector<HTMLButtonElement>(
      'button[aria-label="下一张"]',
    )!;
    next.click();
    await nextTick();
    next.click();
    await nextTick();

    layer.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await vi.waitFor(() => {
      expect(dialog()).toBeNull();
    });
    await vi.waitFor(() => {
      expect(document.activeElement).toBe(thumb("滤芯入库"));
    });
  });

  it("关闭钮也能关；单张时没有翻页钮和计数", async () => {
    mount(
      defineComponent({
        render() {
          return h(
            ImageViewer,
            { "aria-label": "现场照片" },
            {
              default: () => [
                h(ImageViewerItem, {
                  title: shots[0]!.title,
                  src: photo(0),
                }),
              ],
            },
          );
        },
      }),
      { attachTo: document.body },
    );
    const layer = await openAt("三号管廊入口");
    expect(count()).toBeNull();
    expect(
      layer.querySelector('button[aria-label="下一张"]'),
    ).toBeNull();
    layer
      .querySelector<HTMLButtonElement>('button[aria-label="关闭"]')!
      .click();
    await vi.waitFor(() => expect(dialog()).toBeNull());
  });

  it("缩略图另给小图：列表用它，大图层用 src", async () => {
    mount(
      defineComponent({
        render() {
          return h(
            ImageViewer,
            { "aria-label": "测绘图" },
            {
              default: () => [
                h(
                  ImageViewerItem,
                  { title: "第十四幅", src: photo(3) },
                  {
                    thumbnail: () =>
                      h("img", { src: photo(1), alt: "", class: "small" }),
                  },
                ),
              ],
            },
          );
        },
      }),
      { attachTo: document.body },
    );
    const button = thumb("第十四幅")!;
    expect(button.querySelector("img")!.getAttribute("src")).toBe(photo(1));
    const layer = await openAt("第十四幅");
    expect(layer.querySelector("img")!.getAttribute("src")).toBe(photo(3));
  });

  it("受控：打开时只发变了的值，同值不重复通知", async () => {
    const wrapper = mount(ImageViewer, {
      props: { "aria-label": "现场照片", open: false, index: 0 },
      slots: {
        default: () =>
          shots.map((shot, position) =>
            h(ImageViewerItem, {
              title: shot.title,
              src: photo(position),
            }),
          ),
      },
    });

    /* 点第一张：下标本来就是 0，参考的 useControllableState 同值直接返回 */
    await wrapper.get("button").trigger("click");
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([true]);
    expect(wrapper.emitted("update:index")).toBeUndefined();
    // 受控时父组件不更新，就不打开
    expect(document.body.querySelector('[role="dialog"]')).toBeNull();

    /* 点第三张：下标变了，两个值都要发 */
    await wrapper.findAll("button")[2]!.trigger("click");
    expect(wrapper.emitted("update:index")?.at(-1)).toEqual([2]);
  });

  it("大图层只给当前这张和左右各一张挂内容；其余 inert、不取图", async () => {
    mountViewer();
    const layer = await openAt("信标 B-12");
    const slides = [...layer.querySelectorAll<HTMLElement>('[role="group"]')];
    expect(slides).toHaveLength(4);
    const withImage = slides.map((slide) => slide.querySelectorAll("img").length);
    // 当前第 2 张：只有 1/2/3 挂载，第 4 张空着
    expect(withImage).toEqual([1, 1, 1, 0]);
    expect(slides[0]!.hasAttribute("inert")).toBe(true);
    expect(slides[1]!.hasAttribute("inert")).toBe(false);
    expect(slides[3]!.hasAttribute("inert")).toBe(true);
  });

  it("点大图层空白处关闭", async () => {
    mountViewer();
    const layer = await openAt("三号管廊入口");
    const slide = layer.querySelector<HTMLElement>('[role="group"]')!;
    slide.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await vi.waitFor(() => expect(dialog()).toBeNull());
  });

  it("标题 0、说明 null 都归一成没有内容，按钮名称退回第几张", async () => {
    mount(
      defineComponent({
        render() {
          return h(
            ImageViewer,
            { "aria-label": "现场照片" },
            {
              default: () => [
                h(ImageViewerItem, {
                  title: 0,
                  // 模板里写 :description="null" 在运行时就是 null；类型上只收 string | number
                  description: null as unknown as undefined,
                  src: photo(0),
                }),
              ],
            },
          );
        },
      }),
      { attachTo: document.body },
    );
    const button = document.body.querySelector("button")!;
    expect(button.getAttribute("aria-label")).toBe(
      "查看大图：第 1 张，共 1 张",
    );

    const layer = await openAt("第 1 张，共 1 张");
    expect(layer.querySelector(".ef-image-viewer__title")).toBeNull();
    expect(layer.querySelector(".ef-image-viewer__description")).toBeNull();
    expect(layer.hasAttribute("aria-describedby")).toBe(false);
  });

  it("SSR 时按钮名称报的是插槽里的总张数", async () => {
    const { createSSRApp } = await import("vue");
    const { renderToString } = await import("@vue/server-renderer");
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(
            ImageViewer,
            { "aria-label": "现场照片" },
            {
              /* 都没标题：名称只能靠位置，正好检验“共 N 张”从插槽数来 */
              default: () => [
                h(ImageViewerItem, { src: photo(0) }),
                h(ImageViewerItem, { src: photo(1) }),
                h(ImageViewerItem, { src: photo(2) }),
              ],
            },
          ),
      }),
    );
    expect(html).toContain("查看大图：第 1 张，共 3 张");
    expect(html).toContain("查看大图：第 3 张，共 3 张");
  });

  it("ratio 写在列表和每张缩略图上；className 和其余属性给列表", () => {
    mountViewer({ ratio: "1/1", id: "photos", class: "grid-cols-4" });
    const list = document.body.querySelector("ul")!;
    expect(list.id).toBe("photos");
    expect(list.classList.contains("grid-cols-4")).toBe(true);
    expect(list.getAttribute("data-ratio")).toBe("1/1");
    expect(
      thumb("三号管廊入口")!.getAttribute("data-ratio"),
    ).toBe("1/1");
  });
});
