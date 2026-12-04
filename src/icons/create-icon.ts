/*
 * 图标的统一画法：24 格画布、2px 线宽、平头端点、尖角。
 *
 * 每个图标文件只描述自己的形状，尺寸、描边、无障碍属性由这里统一给：
 *   export const Close = createIcon("Close", () => h("path", { d: "..." }))
 *
 * 颜色跟随 currentColor；默认对读屏隐藏，需要语义时在外层加 aria-label。
 */
import {
  defineComponent,
  h,
  type PropType,
  type SVGAttributes,
  type VNode,
} from "vue";

export type IconProps = Omit<SVGAttributes, "children"> & {
  /** 显示尺寸，默认 24px；宽高等比例。 */
  size?: number | string;
};

export function createIcon(name: string, draw: () => VNode | VNode[]) {
  return defineComponent({
    name,
    inheritAttrs: false,
    props: {
      size: { type: [Number, String] as PropType<number | string>, default: 24 },
    },
    setup(props, { attrs }) {
      return () =>
        h(
          "svg",
          {
            width: props.size,
            height: props.size,
            viewBox: "0 0 24 24",
            fill: "none",
            stroke: "currentColor",
            "stroke-width": 2,
            "stroke-linecap": "butt",
            "stroke-linejoin": "miter",
            "aria-hidden": "true",
            focusable: "false",
            ...attrs,
          },
          draw(),
        );
    },
  });
}
