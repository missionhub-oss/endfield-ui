/*
 * GitHub Pages 演示站的构建配置：把 playground 三个页面打成静态站。
 *
 * - /            组件演示站（App.vue，虚拟模块自动扫描 .demo.vue）
 * - /all.html    全部组件墙
 * - /web.html    原生 Web Components 冒烟页
 *
 * Pages 部署在仓库子路径（/endfield-ui/），所以 base 用相对路径 "./"，
 * 已构建产物搬位置也不破。库本身的构建仍走 vite.config.ts，这里互不影响。
 */
import { fileURLToPath, URL } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";
import { demoRegistry } from "./scripts/demo-registry";

export default defineConfig({
  plugins: [vue(), demoRegistry()],
  base: "./",
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  define: { "process.env.NODE_ENV": '"production"' },
  build: {
    outDir: "dist/site",
    emptyOutDir: true,
    rollupOptions: {
      /*
       * 三个入口都是独立页面：App.vue 演示站、全部组件墙、原生冒烟页。
       * 资源平铺进 assets/，HTML 引用走相对路径，Pages 子路径直接可用。
       */
      input: {
        index: fileURLToPath(new URL("./index.html", import.meta.url)),
        all: fileURLToPath(new URL("./playground/all.html", import.meta.url)),
        web: fileURLToPath(new URL("./playground/web.html", import.meta.url)),
      },
    },
  },
});
