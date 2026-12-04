import { h } from "vue";
import { createIcon } from "./create-icon";

/** 设计规范里的 Close 图标：24 格、2px 线、平头端点、尖角。 */
export const Close = createIcon("Close", () => h("path", { d: "M5 5l14 14M19 5L5 19" }));
