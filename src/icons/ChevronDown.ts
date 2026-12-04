import { h } from "vue";
import { createIcon } from "./create-icon";

/** 设计规范里的 ChevronDown 图标：24 格、2px 线、平头端点、尖角。 */
export const ChevronDown = createIcon("ChevronDown", () => h("path", { d: "M4 9l8 8 8-8" }));
