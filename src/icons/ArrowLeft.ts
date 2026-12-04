import { h } from "vue";
import { createIcon } from "./create-icon";

/** 设计规范里的 ArrowLeft 图标：24 格、2px 线、平头端点、尖角。 */
export const ArrowLeft = createIcon("ArrowLeft", () => h("path", { d: "M20 12H5M11 5l-7 7 7 7" }));
