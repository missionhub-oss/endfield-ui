import { h } from "vue";
import { createIcon } from "./create-icon";

/** 设计规范里的 StatusSuccess 图标：圆圈 + 对勾，24 格、2px 线。 */
export const StatusSuccess = createIcon("StatusSuccess", () => [
  h("circle", { cx: 12, cy: 12, r: 9 }),
  h("path", { d: "M7.5 12.5l3 3 6-7" }),
]);
