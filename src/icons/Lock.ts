import { h } from "vue";
import { createIcon } from "./create-icon";

/** 设计规范里的 Lock 图标：24 格、2px 线、平头端点、尖角。 */
export const Lock = createIcon("Lock", () => h("path", { d: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4" }));
