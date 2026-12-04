import { h } from "vue";
import { createIcon } from "./create-icon";

/** 设计规范里的 ChevronRight 图标：24 格、2px 线、平头端点、尖角。 */
export const ChevronRight = createIcon("ChevronRight", () => h("path", { d: "M9 4l8 8-8 8" }));
