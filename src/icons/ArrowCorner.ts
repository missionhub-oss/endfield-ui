import { h } from "vue";
import { createIcon } from "./create-icon";

/** 设计规范里的 ArrowCorner 图标：24 格、2px 线、平头端点、尖角。 */
export const ArrowCorner = createIcon("ArrowCorner", () => h("path", { d: "M5 5l14 14M19 7v12H7" }));
