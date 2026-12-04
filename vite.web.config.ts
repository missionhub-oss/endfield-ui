/*
 * 原生 Web 项目的独立入口：把 Vue 运行时一起打包进 dist/web.js。
 *
 * 使用方只需要：
 *   <link rel="stylesheet" href=".../endfield-ui/dist/styles.css">
 *   <script type="module" src=".../endfield-ui/dist/web.js"></script>
 *   <ef-button variant="action">前往游戏</ef-button>
 *
 * 与 Vue 入口分开构建，是因为 Vue 项目要把 vue 当 peer 依赖，
 * 而原生项目没有构建工具，必须自带运行时。
 */
import { fileURLToPath, URL } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    vue(),
    {
      // Web 入口和 Vue 入口共用同一份 dist/styles.css；这里删掉重复的 CSS 产物
      name: "drop-web-css",
      generateBundle(_options, bundle) {
        for (const key of Object.keys(bundle)) {
          if (key.endsWith(".css")) delete bundle[key];
        }
      },
    },
  ],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  define: { "process.env.NODE_ENV": '"production"' },
  build: {
    emptyOutDir: false,
    lib: {
      entry: fileURLToPath(new URL("./src/web.ts", import.meta.url)),
      formats: ["es"],
      fileName: "web",
    },
    cssCodeSplit: false,
    // 原生入口是单文件交付；map 会把体积放大几倍，发布构建不需要
    sourcemap: false,
    rollupOptions: {
      /*
       * 原生用户经常只拿走 web.js 一个文件；关掉代码分割，
       * 这样单文件也能跑，不会因为缺某个相对 chunk 而 404。
       */
      output: {
        codeSplitting: false,
        assetFileNames: "web-assets/[name][extname]",
      },
    },
  },
});
