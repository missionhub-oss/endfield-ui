import { h } from "vue";
import { createIcon } from "./create-icon";

/** 设计规范里的 StatusInfo 图标：24 格、2px 线、平头端点、尖角。 */
export const StatusInfo = createIcon("StatusInfo", () => h("path", { d: "M4 4h16v16H4zM12 11v6M12 7v2" }));
