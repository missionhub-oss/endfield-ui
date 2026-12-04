import { h } from "vue";
import { createIcon } from "./create-icon";

/** 设计规范里的 ChevronLeft 图标：24 格、2px 线、平头端点、尖角。 */
export const ChevronLeft = createIcon("ChevronLeft", () => h("path", { d: "M15 4l-8 8 8 8" }));
