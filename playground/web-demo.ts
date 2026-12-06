/*
 * 原生 Web Components 演示：没有 Vue 模板，只加载注册。
 * 样式来自全量 styles；light DOM 下所有自定义元素靠这一张表。
 *
 * src/web.ts 在模块顶层执行注册，属纯副作用；生产构建只认 package.json 的
 * sideEffects（里面只有 dist 产物路径），源码路径的顶层调用会被当死代码删掉。
 * 这里把注册函数显式调用一次，让注册链保留进产物。
 */
import "../src/styles/index.scss";
import { defineEndfieldElements } from "../src/web";
import "./web-demo.scss";

defineEndfieldElements();


