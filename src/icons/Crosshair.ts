import { h } from "vue";
import { createIcon } from "./create-icon";

/** 设计规范里的 Crosshair 图标：24 格、2px 线、平头端点、尖角。 */
export const Crosshair = createIcon("Crosshair", () => h("path", { d: "M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M12 9v6M9 12h6" }));
