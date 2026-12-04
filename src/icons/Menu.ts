import { h } from "vue";
import { createIcon } from "./create-icon";

/** 设计规范里的 Menu 图标：24 格、2px 线、平头端点、尖角。 */
export const Menu = createIcon("Menu", () => h("path", { d: "M3 6h18M3 12h18M3 18h18" }));
