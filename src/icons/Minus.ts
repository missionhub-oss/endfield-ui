import { h } from "vue";
import { createIcon } from "./create-icon";

/** 设计规范里的 Minus 图标：24 格、2px 线、平头端点、尖角。 */
export const Minus = createIcon("Minus", () => h("path", { d: "M4 12h16" }));
