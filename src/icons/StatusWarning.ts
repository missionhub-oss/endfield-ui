import { h } from "vue";
import { createIcon } from "./create-icon";

/** 设计规范里的 StatusWarning 图标：24 格、2px 线、平头端点、尖角。 */
export const StatusWarning = createIcon("StatusWarning", () => h("path", { d: "M12 4l9 16H3zM12 10v5M12 16.5v2" }));
