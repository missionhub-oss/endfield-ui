import { h } from "vue";
import { createIcon } from "./create-icon";

/** 设计规范里的 TriangleRight 图标：24 格、2px 线、平头端点、尖角。 */
export const TriangleRight = createIcon("TriangleRight", () => h("path", { d: "M7 4l12 8-12 8z", fill: "currentColor", stroke: "none" }));
