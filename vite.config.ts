/*
 * 组件库的构建与开发服务器。
 *
 * - 开发：`npm run dev` 打开 playground（组件总览与示例页）。
 * - 构建：`npm run build` 产出 dist/index.js、dist/styles.css 和全部类型声明。
 *
 * 样式策略：每个组件的样式写在各自的 .vue 文件里（scoped SCSS）。
 * 库构建时 Vite 会把它们全部抽成一份 dist/styles.css，使用方只需引一次。
 */
import { fileURLToPath, URL } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";
import dts from "vite-plugin-dts";
import { demoRegistry } from "./scripts/demo-registry";

export default defineConfig({
  plugins: [
    vue(),
    demoRegistry(),
    dts({
      include: ["src/**/*.ts", "src/**/*.vue"],
      exclude: [
        "src/**/*.test.ts",
        "src/**/*.demo.vue",
        "src/components/game/demo-art.ts",
      ],
      insertTypesEntry: true,
      copyDtsFiles: true,
    }),
  ],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  build: {
    lib: {
      entry: {
        index: fileURLToPath(new URL("./src/index.ts", import.meta.url)),
        game: fileURLToPath(new URL("./src/game.ts", import.meta.url)),
      },
      formats: ["es"],
      fileName: (_format, entry) => `${entry}.js`,
      cssFileName: "styles",
    },
    cssCodeSplit: false,
    sourcemap: true,
    rollupOptions: {
      // 连子路径一起外部化：reka-ui 的组件是 `reka-ui/Popover` 这种深层导入，
      // 只写 "reka-ui" 会把它的内部模块一起打进包里，体积翻几倍。
      external: (id) =>
        id === "vue" || id.startsWith("vue/") || id.startsWith("reka-ui"),
      output: { assetFileNames: "[name][extname]" },
    },
  },
  server: { port: 6106 },
});
