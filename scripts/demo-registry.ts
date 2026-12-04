/*
 * 开发服务器用的“演示目录”虚拟模块。
 *
 * 扫描 src/components 下所有 .demo.vue，生成：
 *   export default [{ category, name, load }]
 *
 * 加一个演示 = 放一个 .demo.vue；删一个演示 = 删文件。
 * playground 不需要任何登记。
 */
import { readdirSync } from "node:fs";
import { join, relative } from "node:path";
import type { Plugin } from "vite";

const VIRTUAL_ID = "virtual:component-demos";
const RESOLVED_ID = "\0" + VIRTUAL_ID;

function scanDemos(root: string) {
  const componentsRoot = join(root, "src/components");
  const found: { category: string; name: string; file: string }[] = [];

  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (!entry.name.endsWith(".demo.vue")) continue;
      const category =
        relative(componentsRoot, dir).split("\\")[0]?.split("/")[0] ?? "other";
      found.push({
        category,
        name: entry.name.replace(/\.demo\.vue$/, ""),
        file: "/" + relative(root, full).replaceAll("\\", "/"),
      });
    }
  };

  walk(componentsRoot);
  return found.sort(
    (a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name),
  );
}

export function demoRegistry(): Plugin {
  let root = process.cwd();

  return {
    name: "endfield-demo-registry",
    configResolved(config) {
      root = config.root;
    },
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : null;
    },
    load(id) {
      if (id !== RESOLVED_ID) return null;
      const demos = scanDemos(root);
      const imports = demos
        .map(
          (demo, index) =>
            `  { category: ${JSON.stringify(demo.category)}, name: ${JSON.stringify(
              demo.name,
            )}, load: () => import(${JSON.stringify(demo.file)}) }${index === demos.length - 1 ? "" : ","}`,
        )
        .join("\n");
      return `export default [\n${imports}\n];\n`;
    },
    configureServer(server) {
      const refresh = (file: string) => {
        if (!file.includes("src/components") || !file.endsWith(".demo.vue")) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: "full-reload" });
      };
      server.watcher.on("add", refresh);
      server.watcher.on("unlink", refresh);
    },
  };
}
