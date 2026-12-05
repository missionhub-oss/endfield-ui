/*
 * 原生自定义元素下 Select 的选项桥。
 *
 * Vue 入口：选项来自 items prop（或默认插槽里的 SelectItem vnode）。
 * 原生入口：<ef-select-item> 是宿主 light DOM 里的子元素，被 Vue CE 的
 * _parseSlots 摘进 _slots 后不再连接文档、永不升级成自定义元素——
 * SelectRoot 的 collection 拿不到它们，触发器也找不到当前项。
 *
 * 桥的做法：宿主链上读 _slots.default 里的 <ef-select-item> 原始元素，
 * 把 value / disabled / 文字直接折算成 SelectOption 列表。只影响原生入口；
 * Vue 入口宿主为 null，一切照旧。
 */
import { computed, getCurrentInstance, type ComputedRef } from "vue";

/*
 * Select 的选项形状。不从 Select.vue 导入类型：tsconfig 能解析同目录的
 * .vue（web-host / web-field 也在这个布局下工作），但跨目录到
 * components/ 的 .vue 路径解析在没有构建产物 d.ts 时不可靠；
 * 这里用结构兼容的本地声明，SelectOption 的公开类型保持不变。
 */
type HostSelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

/* 已登记的 Select 标签；web.ts 注册时同步进来，前缀可变 */
const selectItemTags = new Set<string>(["ef-select-item"]);

/** 让桥认得当前前缀的 SelectItem 标签；由 web.ts 在注册前调用。 */
export function registerSelectItemTag(tag: string): void {
  selectItemTags.add(tag);
}

function selectItemElements(nodes: readonly Node[]): Element[] {
  return nodes.filter(
    (node): node is Element =>
      node instanceof Element &&
      selectItemTags.has(node.tagName.toLowerCase()),
  );
}

/**
 * 原生入口的选项：宿主 _slots.default 里的 ef-select-item 元素。
 * 没有宿主（Vue 入口）或里面没有 ef-select-item 时返回 null。
 */
export function useHostSelectItems(): ComputedRef<HostSelectOption[] | null> {
  const instance = getCurrentInstance() as
    | { isCE?: boolean; ce?: { _slots?: Record<string, Node[]> } | null }
    | null;
  const host = instance?.isCE ? instance.ce : null;
  if (!host) {
    return computed(() => null);
  }

  return computed(() => {
    const nodes = host._slots?.default ?? [];
    const elements = selectItemElements(nodes);
    if (elements.length === 0) return null;
    return elements.map((element) => ({
      value: element.getAttribute("value") ?? "",
      label: (element.textContent ?? "").trim(),
      disabled: element.hasAttribute("disabled"),
    }));
  });
}
