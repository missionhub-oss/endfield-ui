/*
 * Vue 组件库入口。
 *
 * 全部用法：
 *   import { Button, Field, Input, useTheme } from "endfield-ui";
 *   import "endfield-ui/styles.css";
 *
 * 或者整包注册：
 *   import EndfieldUI from "endfield-ui";
 *   app.use(EndfieldUI);
 *
 * 组件索引由 scripts/build-registry.mjs 扫描生成；这里只补充跨组件的公共能力。
 */
import type { App } from "vue";
import * as components from "./components";
import { isVueComponent } from "./lib/component";
/*
 * 全局样式（令牌、重置、母题工具类）在这里进入库构建，
 * 这样 dist/styles.css 才是一份完整的样式，而不是只有组件 scoped 样式。
 * 使用方仍然只引一次 styles.css；JS 不会自动注入 CSS。
 */
import "./styles/index.scss";

export * from "./components";
/*
 * 组合式函数不是 .vue 文件，扫描索引不会带上它，所以在这里明确导出。
 * useToast 由 ToastProvider.vue 的普通 <script> 重新导出，已随组件索引自动带上。
 */
export * from "./composables/useField";
export * from "./composables/useInView";
export * from "./composables/useReducedMotion";
export * from "./composables/usePortalScope";
export * from "./types/props";
export * from "./icons";
export * from "./composables/useTheme";
export * from "./composables/useControllableState";
export { cn } from "./lib/cn";
export type { ClassValue } from "./lib/cn";
export * as date from "./lib/date";
export * as file from "./lib/file";

/**
 * 整包安装插件：把每个组件按名字注册成全局组件。
 * 只想要少数组件时用按需 import，打包器会自动摇掉没用到的。
 */
export const EndfieldUI = {
  install(app: App) {
    /*
     * 组件索引里同时有 `export type *`（只存在于类型层），运行时的命名空间
     * 实际只有每个组件的 default。这里把它收窄成 Component，避免把
     * sparklinePath 这类辅助函数误当成组件注册。
     */
    for (const [name, component] of Object.entries(components)) {
      if (!isVueComponent(component)) continue;
      app.component(name, component);
    }
  },
};

export default EndfieldUI;
