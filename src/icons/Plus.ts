import { h } from "vue";
import { createIcon } from "./create-icon";

/** 设计规范里的 Plus 图标：24 格、2px 线、平头端点、尖角。 */
export const Plus = createIcon("Plus", () => h("path", { d: "M12 4v16M4 12h16" }));
