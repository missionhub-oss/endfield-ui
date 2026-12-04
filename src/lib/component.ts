/*
 * 判断一个导出值是不是 Vue 组件。
 *
 * 组件索引里既有组件默认导出，也有组件文件顺手公开的 helper / 常量
 * （sparklinePath、EMPTY_ITEM_ICON_LAYERS…）。注册全局组件或自定义元素时
 * 只能拿组件，否则会把函数变成 <ef-sparkline-path>。
 *
 * 本库的组件都由 SFC 编译成对象，至少带 setup / render / __name 之一；
 * helper 是函数或普通对象，不会被误判。
 */
import type { Component } from "vue";

export function isVueComponent(value: unknown): value is Component {
  if (typeof value !== "object" || value === null) return false;
  return "setup" in value || "render" in value || "__name" in value;
}
