import { h } from "vue";
import { createIcon } from "./create-icon";

/** 设计规范里的 CalendarIcon 图标：24 格、2px 线、平头端点、尖角。 */
export const CalendarIcon = createIcon("CalendarIcon", () => h("path", { d: "M4 6h16v14H4zM4 11h16M8 3v5M16 3v5" }));
