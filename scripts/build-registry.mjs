/*
 * 扫描 src/components 下的 .vue 文件，生成两个入口索引：
 *   src/components/index.ts  普通组件（不含 game）
 *   src/game/index.ts        Game 实机风格组件
 *
 * 为什么用生成而不是手写：加一个组件只要放一个文件，删一个组件只要删一个文件，
 * 不需要到中心文件登记，也不会漏。运行：npm run build:registry
 *
 * 规则：
 *   - 文件名 = 导出名，例如 Button.vue -> export { default as Button }
 *   - 同名的 type 导出一起带上（`export type *`）
 *   - *.demo.vue、*.test.ts 不参与
 *   - 重名直接报错，避免两个组件抢一个导出名
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const componentsRoot = join(root, "src/components");

const categoryOrder = [
  "action",
  "form",
  "feedback",
  "overlay",
  "display",
  "navigation",
  "motif",
  "game",
];

/** 递归找出所有组件文件，返回 { category, name, path }。 */
function findComponents(dir) {
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...findComponents(full));
      continue;
    }
    if (!entry.name.endsWith(".vue")) continue;
    if (entry.name.endsWith(".demo.vue")) continue;
    const category = relative(componentsRoot, dir).split("\\")[0].split("/")[0];
    const text = readFileSync(full, "utf8");
    /* 组件文件里显式 export 的运行时值（helper、常量、组合式函数）也要带出入口 */
    const runtime = new Set();
    for (const match of text.matchAll(
      /^export\s+(?:const|let|var|function|class)\s+([A-Za-z0-9_$]+)/gm,
    )) {
      runtime.add(match[1]);
    }
    for (const match of text.matchAll(/^export\s*\{([^}]+)\}\s*from/gm)) {
      for (const part of match[1].split(",")) {
        const raw = part.trim();
        if (!raw || raw.startsWith("type ")) continue;
        const name = raw.split(/\s+as\s+/).at(-1)?.trim();
        if (name) runtime.add(name);
      }
    }
    found.push({
      category,
      name: entry.name.replace(/\.vue$/, ""),
      file: relative(join(root, "src/components"), full).replaceAll("\\", "/"),
      runtime: [...runtime],
    });
  }
  return found;
}

/** 生成一个索引入口；prefix 是相对索引文件所在目录的路径前缀。 */
function buildIndex(components, title, prefix = "./") {
  const seen = new Map();
  for (const item of components) {
    if (seen.has(item.name)) {
      throw new Error(
        `组件重名：${item.name} 同时出现在 ${seen.get(item.name)} 和 ${item.path}`,
      );
    }
    seen.set(item.name, item.path);
  }

  const sorted = [...components].sort((a, b) => {
    const byCategory =
      categoryOrder.indexOf(a.category) - categoryOrder.indexOf(b.category);
    return byCategory || a.name.localeCompare(b.name);
  });

  const lines = [
    "/*",
    ` * ${title}`,
    " *",
    " * 这个文件由 scripts/build-registry.mjs 自动生成，不要手改。",
    " * 加组件：在对应类别文件夹里放一个 <Name>.vue，然后运行 npm run build:registry。",
    " */",
    "",
  ];

  const componentNames = new Set(sorted.map((item) => item.name));
  const seenRuntime = new Set();

  for (const item of sorted) {
    lines.push(`export { default as ${item.name} } from "${prefix}${item.file}";`);
    lines.push(`export type * from "${prefix}${item.file}";`);

    for (const name of item.runtime) {
      if (componentNames.has(name) || seenRuntime.has(name)) continue;
      /* 注入键与内部组合式函数不公开；useToast 是唯一有意的例外 */
      if (
        /(_KEY|Key|_CONTEXT|Context)$/.test(name) ||
        (name.startsWith("use") && name !== "useToast")
      ) {
        continue;
      }
      seenRuntime.add(name);
      lines.push(`export { ${name} } from "${prefix}${item.file}";`);
    }
  }

  // 即使一个组件都没有，这个文件也要是模块，import 才不会报错
  lines.push("", "export {};");
  return `${lines.join("\n")}\n`;
}

const all = findComponents(componentsRoot);
const normal = all.filter((item) => item.category !== "game");
const game = all.filter((item) => item.category === "game");

writeFileSync(
  join(componentsRoot, "index.ts"),
  buildIndex(normal, "组件总入口：普通组件（不含 Game 实机风格）"),
);
mkdirSync(join(root, "src/game"), { recursive: true });
writeFileSync(
  join(root, "src/game/index.ts"),
  buildIndex(game, "Game 实机风格组件入口", "../components/"),
);

console.log(`组件索引已生成：${normal.length} 个普通组件，${game.length} 个 Game 组件。`);
