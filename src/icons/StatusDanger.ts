import { h } from "vue";
import { createIcon } from "./create-icon";

/** 设计规范里的 StatusDanger 图标：24 格、2px 线、平头端点、尖角。 */
export const StatusDanger = createIcon("StatusDanger", () => h("path", { d: "M12 2.5l9.5 9.5-9.5 9.5L2.5 12zM12 7v6M12 15v2" }));
