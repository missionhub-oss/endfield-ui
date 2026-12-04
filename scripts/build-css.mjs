/*
 * 把 SCSS 单独编译成可以直接用 <link> 引的 CSS：
 *   dist/theme.css       只有设计令牌与关键帧
 *   dist/utilities.css   母题工具类
 *   dist/fonts.css       可选字体（默认只声明字体栈，不下载文件）
 *
 * 组件样式不在这里：它们由 Vite 从 .vue 文件里抽成 dist/styles.css。
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import * as sass from "sass-embedded";

const root = fileURLToPath(new URL("..", import.meta.url));
const dist = join(root, "dist");
mkdirSync(dist, { recursive: true });

// Web 入口和 Vue 入口共用 styles.css；web 构建顺手产出的那份删掉，避免两份样式打架
rmSync(join(dist, "web-assets"), { recursive: true, force: true });

for (const [name, file] of [
  ["theme.css", "src/styles/theme.scss"],
  ["utilities.css", "src/styles/utilities.scss"],
]) {
  const result = sass.compile(join(root, file), {
    style: "compressed",
    silenceDeprecations: ["legacy-js-api"],
  });
  writeFileSync(join(dist, name), result.css);
  console.log(`已生成 dist/${name}`);
}

const fonts = `/*
 * 可选字体：和设计预览的字体入口 使用同一组 Google Fonts 请求。
 * Archivo 带 wdth 125 宽度轴；Outfit 300/500；Space Grotesk 400/500/700。
 * 字体来自 Google Fonts，均为 SIL OFL 授权；离线项目请自行托管。
 */
@import url("https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@125,500..800&family=Outfit:wght@300;500&family=Space+Grotesk:wght@400;500;700&display=swap");
`;
writeFileSync(join(dist, "fonts.css"), fonts);
console.log("已生成 dist/fonts.css");

