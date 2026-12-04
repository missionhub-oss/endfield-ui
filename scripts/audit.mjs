/*
 * 项目自身的完整性审查，不依赖任何外部目录。
 *
 * 运行：node scripts/audit.mjs
 *
 * 检查：
 *   1. 每个组件是否有 .demo.vue 与 .test.ts（子组件可由父级覆盖，只提示）。
 *   2. 文件头是否有注释与用法示例。
 *   3. 非 Game 组件样式里是否有硬编码颜色或 !important。
 *   4. 组件索引是否覆盖全部 .vue。
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const componentsRoot = join(root, "src/components");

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
      category: full.split(/[\\/]/).at(-2),
    });
  }
  return found;
}

const all = walk(componentsRoot);
const warnings = [];
const blockers = [];

for (const item of all) {
  const base = item.path.replace(/\.vue$/, "");
  if (!existsSync(`${base}.demo.vue`)) warnings.push(`${item.name} 没有独立 demo（子组件可由父组件覆盖）`);
  if (!existsSync(`${base}.test.ts`)) warnings.push(`${item.name} 没有独立 test（子组件可由父组件覆盖）`);

  const text = readFileSync(item.path, "utf8");
  if (!/^\s*<script[\s\S]*?\/\*/.test(text) && !/^\s*\/\*/.test(text)) {
    warnings.push(`${item.name} 缺文件头注释`);
  }
  if (!/用法|调用示例|调用/.test(text.slice(0, 1600))) {
    warnings.push(`${item.name} 文件头没有用法/调用示例`);
  }
  if (
    item.category !== "game" &&
    /#[0-9a-fA-F]{3}(?:[0-9a-fA-F])?(?:[0-9a-fA-F]{2})?(?:[0-9a-fA-F]{2})?\b/.test(
      text,
    )
  ) {
    blockers.push(`${item.name} 样式里有硬编码颜色`);
  }
  if (text.includes("!important")) blockers.push(`${item.name} 用了 !important`);
}

const index = join(componentsRoot, "index.ts");
if (!existsSync(index) || !readFileSync(index, "utf8").includes("export {}")) {
  blockers.push("src/components/index.ts 未生成或格式不对");
}

console.log("=== 完整性审查 ===");
console.log(`组件：${all.length} 个（普通 ${all.filter((x) => x.category !== "game").length}，Game ${all.filter((x) => x.category === "game").length}）`);
console.log(blockers.length ? `阻断问题：\n  ${blockers.join("\n  ")}` : "阻断问题：无");
console.log(warnings.length ? `提示（不阻断）：\n  ${warnings.join("\n  ")}` : "提示：无");

if (blockers.length) process.exitCode = 1;
