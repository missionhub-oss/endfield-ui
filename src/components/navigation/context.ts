/*
 * 导航组件的内部上下文。
 *
 * 侧轨的收起状态要从 SideRail 传给每个栏目、分组和二级项；
 * 二级项还要知道自己在就地列表里，还是在收起时弹出的菜单里。
 * 这些都不是公开 API，所以键放在单独的模块里，不从组件文件里导出。
 */
import type { InjectionKey, Ref } from "vue";

export type SideRailContext = {
  /** 侧轨是否收成 64px 窄轨。 */
  collapsed: Readonly<Ref<boolean>>;
};

export const sideRailKey: InjectionKey<SideRailContext> = Symbol("ef-side-rail");

export type SideRailSubPlacement = "list" | "menu";

export type SideRailSubContext = {
  /** 子项现在排在就地展开的列表里，还是收起时弹出的菜单里。 */
  placement: Readonly<Ref<SideRailSubPlacement>>;
};

export const sideRailSubKey: InjectionKey<SideRailSubContext> = Symbol(
  "ef-side-rail-sub",
);
