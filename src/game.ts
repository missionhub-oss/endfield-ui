/*
 * Game 实机风格入口。
 *
 * 与主入口分开：这组控件固定使用游戏里的灰与黄，不随页面主题翻转，
 * 也不从主入口导出。设计规范带官方图片，本库不复制任何官方素材；
 * 需要图片的地方用 CSS 占位或由使用方传入 src。
 */
import * as gameComponents from "./game/index";

export * from "./game/index";
export default gameComponents;
