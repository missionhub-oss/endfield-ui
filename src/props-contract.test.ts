/*
 * props 契约护栏。
 *
 * 背景：Vue 的 defineProps<T>() 需要编译器在编译期解析 T。有些写法会让它
 * **整份运行时 props 声明被丢掉**——产物只剩 `const props = __props;`。
 * 表现是 `props.size` / `props.label` 永远是 undefined，组件静默降级成
 * “永远用默认形态”，而类型检查全绿。Spinner 与 Tab 都踩过这个坑：
 *   interface X extends /* @vue-ignore *\/ HTMLAttributes { size?: ... }
 *
 * 这条测试不靠编译产物字符串，而是**真的导入每个组件**，比对“源码里有
 * 自有字段”与“运行时 props 里确实注册了这个字段”。这样跨文件类型、
 * 工具链差异都不会造成假阳性或假阴性。
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { parse } from "@vue/compiler-sfc";
import { describe, expect, it } from "vitest";

const ROOT = join(process.cwd(), "src");

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      walk(path, out);
      continue;
    }
    if (entry.endsWith(".vue") && !entry.endsWith(".demo.vue")) out.push(path);
  }
  return out;
}

/* 去掉注释，但保留 @vue-ignore 这个语法标记 */
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (comment) =>
      comment.includes("@vue-ignore") ? "@vue-ignore" : "",
    )
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

/** 从类型名找到同一段 script 里的声明体；找不到（从别处导入）就返回 null。 */
function typeBody(script: string, name: string): string | null {
  const clean = stripComments(script);
  const pattern = new RegExp(
    `(?:export\\s+)?(?:interface|type)\\s+${name}\\b`,
  );
  const head = clean.match(pattern);
  if (!head || head.index === undefined) return null;

  /*
   * 从声明名往后找第一个 `{` 再配平。不能把 `=` 也算进“开头”：
   * `type X = { … }` 那样会少吃掉一个 `{`，配平后多扫一大段别的代码。
   */
  const open = clean.indexOf("{", head.index);
  if (open === -1) return null;

  let depth = 1;
  let index = open + 1;
  while (index < clean.length && depth > 0) {
    const char = clean[index];
    if (char === "{") depth++;
    else if (char === "}") depth--;
    index++;
  }
  return clean.slice(open + 1, index - 1);
}

/** 类型体里的自有字段名；data-* 索引签名和函数参数都不算。 */
function ownMembers(body: string): string[] {
  const names: string[] = [];
  /*
   * 先把函数类型体抹成单行：
   *   resolveItem: (
   *     itemId: string,
   *     host: HTMLElement,
   *   ) => …;
   * 不抹的话 `itemId:` / `host:` 会被当成字段名。
   */
  const flattened = body.replace(
    /:\s*\([^)]*\)\s*=>[^;]*/g,
    ": () => …",
  );
  for (const raw of flattened.split("\n")) {
    const line = raw.trim();
    if (line === "" || line.startsWith("@vue-ignore")) continue;
    if (/^\[key:\s*`data-\$\{string\}`\]/.test(line)) continue;
    /* 字段名必须出现在行首，`(itemId:` 这类参数不会命中 */
    const match = line.match(/^(?:readonly\s+)?([A-Za-z_$][\w$]*)\??\s*:/);
    if (!match) continue;
    const key = match[1]!;
    /*
     * onXxx / onXxxYyy 是事件监听器：Vue 让它们走 attrs，不注册成 prop。
     * 在 props 类型里声明只是为了 TSX / h() 的补全，不算“自有字段”。
     */
    if (/^on[A-Z]/.test(key)) continue;
    names.push(key);
  }
  return names;
}

type ComponentModule = {
  default?: { props?: Record<string, unknown> | string[] };
};

describe("props 契约", () => {
  it("有自有字段的 defineProps 必须真的注册成运行时 props", async () => {
    const broken: string[] = [];

    for (const file of walk(ROOT)) {
      const source = readFileSync(file, "utf8");
      const call = source.match(/defineProps\s*<\s*([A-Za-z0-9_]+)\s*>/);
      if (!call) continue;

      const name = call[1]!;
      const { descriptor } = parse(source, { filename: file });
      /*
       * 只在 script / script setup 里找类型声明。
       * 找整份文件会把 <style> 里的 `display: block;` 当成字段名。
       */
      const scripts = [descriptor.script?.content, descriptor.scriptSetup?.content]
        .filter((content): content is string => Boolean(content))
        .join("\n");
      const body = typeBody(scripts, name);
      if (body === null) continue;
      const own = ownMembers(body);
      if (own.length === 0) continue;

      let module: ComponentModule;
      try {
        module = (await import(
          /* @vite-ignore */ pathToFileURL(file).href
        )) as ComponentModule;
      } catch (error) {
        broken.push(
          `${relative(process.cwd(), file)} → 导入失败：${
            (error as Error).message.split("\n")[0]
          }`,
        );
        continue;
      }

      const runtime = module.default?.props;
      const registered = Array.isArray(runtime)
        ? runtime
        : Object.keys(runtime ?? {});
      const missing = own.filter((key) => !registered.includes(key));
      if (missing.length > 0) {
        broken.push(
          `${relative(process.cwd(), file)} → ${name} 缺 ${missing.join(", ")}`,
        );
      }
    }

    expect(
      broken,
      [
        "这些组件的自有 props 没有注册成运行时 props，取值永远是 undefined：",
        ...broken,
        "",
        "改成：运行时用不 extends 导入类型的本地类型；公开类型在普通 <script> 块里导出。",
      ].join("\n"),
    ).toEqual([]);
  });
});
