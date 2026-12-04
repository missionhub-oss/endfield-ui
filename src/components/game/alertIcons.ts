/*
 * 两种确认提示共用的两个按钮图标。
 *
 * 设计规范用内联 SVG；这里同样用代码画，不引图片、不引字体：
 *   - 勾：一条 3px 圆头的折线
 *   - 叉：两条 3px 圆头的对角线
 * 图标对读屏隐藏，语义由按钮文字给。
 */
import { defineComponent, h } from "vue";

export const AlertTickIcon = defineComponent({
  name: "AlertTickIcon",
  setup: () => () =>
    h(
      "svg",
      {
        viewBox: "0 0 24 24",
        width: "1em",
        height: "1em",
        fill: "none",
        "aria-hidden": "true",
        focusable: "false",
      },
      h("path", {
        d: "M4.9 13.3 9.2 17.5 18.7 8",
        stroke: "currentColor",
        "stroke-width": 3,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      }),
    ),
});

export const AlertCloseIcon = defineComponent({
  name: "AlertCloseIcon",
  setup: () => () =>
    h(
      "svg",
      {
        viewBox: "0 0 24 24",
        width: "1em",
        height: "1em",
        fill: "none",
        "aria-hidden": "true",
        focusable: "false",
      },
      h("path", {
        d: "M5 5l14 14M19 5 5 19",
        stroke: "currentColor",
        "stroke-width": 3,
        "stroke-linecap": "round",
      }),
    ),
});
