import { h } from "vue";
import { createIcon } from "./create-icon";

/** 设计规范里的 ArrowRight 图标：24 格、2px 线、平头端点、尖角。 */
export const ArrowRight = createIcon("ArrowRight", () => h("path", { d: "M4 12h15M13 5l7 7-7 7" }));
