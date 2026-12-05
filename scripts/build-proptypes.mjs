/*
 * 为每个组件生成 `XxxProps` 类型别名，补齐设计规范里可从入口 import 的 Props 名。
 *
 * 原理：Vue 组件的默认导出类型上已经带着 `$props`，直接用
 *   type ButtonProps = InstanceType<typeof Button>["$props"]
 * 就能拿到完整 props，不需要把 defineProps 再抄一遍。
 *
 * 运行：node scripts/build-proptypes.mjs
 * 生成：src/types/props.ts（自动文件，不要手改）
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const componentsRoot = join(root, "src/components");

/** 找出所有组件文件。 */
function walk(dir) {
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...walk(full));
      continue;
    }
    if (!entry.name.endsWith(".vue") || entry.name.endsWith(".demo.vue")) continue;
    found.push({
      name: entry.name.replace(/\.vue$/, ""),
      path: full,
      importPath:
        "../components/" +
        relative(componentsRoot, full).replaceAll("\\", "/"),
    });
  }
  return found;
}

const components = walk(componentsRoot).sort((a, b) =>
  a.name.localeCompare(b.name),
);

const aliases = [];
for (const component of components) {
  const text = readFileSync(component.path, "utf8");
  /*
   * 组件自己导出同名 Props 时不要再生成别名，否则 src/index.ts 的两条
   * `export *` 会撞出 TS2308。
   *
   * 必须允许换行：`export interface AvatarProps\n  extends …` 是常见写法，
   * 只匹配同一行会漏掉，导致重复导出。
   */
  const hasOwn = new RegExp(
    `export\\s+(?:type|interface)\\s+${component.name}Props\\b`,
  ).test(text);
  if (hasOwn) continue;
  aliases.push(component);
}

const lines = [
  "/*",
  " * 组件 Props 类型别名（自动生成，不要手改）。",
  " *",
  " * 设计规范从每个组件入口导出 `XxxProps`；Vue 组件的 props 已经在默认导出类型上，",
  " * 这里用 InstanceType 取出来，使用方就能照旧 `import type { ButtonProps }`。",
  " */",
  "",
  ...aliases.map(
    (component) =>
      `import type ${component.name} from "${component.importPath}";`,
  ),
  "",
  ...aliases.map(
    (component) =>
      `export type ${component.name}Props = InstanceType<typeof ${component.name}>["$props"];`,
  ),
  "",
];

mkdirSync(join(root, "src/types"), { recursive: true });
writeFileSync(join(root, "src/types/props.ts"), lines.join("\n"));
console.log(`Props 类型别名已生成：${aliases.length} 个。`);

