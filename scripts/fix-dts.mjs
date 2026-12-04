/*
 * 让类型声明的文件名和相对导入对普通 TypeScript 也友好。
 *
 * vite-plugin-dts 会生成 `Button.vue.d.ts`，并在 import 里写 `./Button.vue`。
 * 这对装了 Volar 的 Vue 项目没问题，但普通 TS / 编辑器可能不认识 `.vue`。
 * 构建最后：
 *   1. 把文件名改成 `Button.d.ts`；
 *   2. 去掉 import 路径里的 `.vue`；
 *   3. 给相对导入补上 `.js`，Node16 / NodeNext 的 ESM 解析才找得到。
 */
import {
  existsSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const dist = join(root, "dist");

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(full));
      continue;
    }
    if (entry.name.endsWith(".d.ts")) files.push(full);
  }
  return files;
}

/* 先改名，后面的导入解析才能看到最终的 Button.d.ts */
const declarations = walk(dist);
for (const full of declarations) {
  if (full.endsWith(".vue.d.ts")) {
    const target = full.replace(/\.vue\.d\.ts$/, ".d.ts");
    renameSync(full, target);
    declarations[declarations.indexOf(full)] = target;
  }
}

/*
 * 把 "./components" 解析成 "./components/index.js"，
 * 把 "./Button" 解析成 "./Button.js"；外部包路径不动。
 */
function resolveSpecifier(file, specifier) {
  if (!specifier.startsWith("./") && !specifier.startsWith("../")) return null;
  if (/\.(?:js|mjs|cjs|json|css|scss|sass|less)$/.test(specifier)) return null;

  const base = join(dirname(file), specifier);
  if (existsSync(`${base}.d.ts`)) return `${specifier}.js`;
  if (existsSync(join(base, "index.d.ts"))) {
    return `${specifier.replace(/\/$/, "")}/index.js`;
  }
  return null;
}

for (const full of declarations) {
  const text = readFileSync(full, "utf8");
  const stripped = text.replaceAll(/(["'])([^"']*)\.vue\1/g, "$1$2$1");
  const next = stripped.replace(
    /((?:from\s+|import\s*\(\s*)(['"]))([^'"]+)(\2)/g,
    (match, prefix, _quote, specifier, end) => {
      const resolved = resolveSpecifier(full, specifier);
      return resolved ? `${prefix}${resolved}${end}` : match;
    },
  );
  if (next !== text) writeFileSync(full, next);
}

console.log("类型声明已整理：去掉 .vue 后缀，相对导入补上 .js。");
