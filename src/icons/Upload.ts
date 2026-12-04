import { h } from "vue";
import { createIcon } from "./create-icon";

/** 设计规范里的 Upload 图标：24 格、2px 线、平头端点、尖角。 */
export const Upload = createIcon("Upload", () => h("path", { d: "M12 16V4M7 9l5-5 5 5M4 15v5h16v-5" }));
