/*
 * 原生自定义元素下的 Field 上下文桥。
 *
 * 页面里每个 <ef-*> 是独立的 Vue app，Field 在 setup 里 provide(FIELD_KEY)
 * 传不进内部控件；注册顺序又让 DatePicker / Checkbox 等先于 Field 升级。
 *
 * 做法：控件 setup 时沿宿主链向上找最近的 <ef-field>，从 Field 已经渲染出的
 * 公开 DOM 状态里读出 id / labelId / describedBy / invalid / disabled / required / group，
 * 再用 MutationObserver 盯住 Field 的属性与子树；Field 一变就让控件重算。
 *
 * 只在 useFieldContext() 取不到 FIELD_KEY 时使用。Vue 入口和注册顺序靠后、
 * 已经能通过 app 上下文继承拿到 Field 的 ef-input / ef-textarea 不走这里。
 */
import {
  computed,
  getCurrentInstance,
  onBeforeUnmount,
  ref,
  type ComputedRef,
} from "vue";
import type { FieldContext } from "./composables/useField";
import { setFieldHostResolver } from "./composables/fieldHost";

/* 已登记的 Field 标签：默认 ef-field；defineEndfieldElements(prefix) 换前缀时补进来 */
const fieldTags = new Set<string>(["ef-field"]);

/** 让桥认得当前前缀的 Field 标签。由 src/web.ts 在注册前调用。 */
export function registerFieldTag(tag: string): void {
  fieldTags.add(tag);
}

/* Field 还没渲染出来时先给一份空上下文，渲染完成后由 observer 触发重算 */
const EMPTY_CONTEXT: FieldContext = {
  controlId: undefined,
  labelId: "",
  describedBy: undefined,
  invalid: false,
  disabled: false,
  required: false,
  group: false,
};

function nearestFieldHost(host: Element): Element | null {
  const selector = Array.from(fieldTags).join(",");
  return host.closest(selector);
}

/*
 * Field 的渲染根是宿主元素的直接子元素，class 固定为 ef-field。
 * 只认这一层，避免把插槽里嵌套 Field 的标签/帮助误读成外层的。
 */
function fieldRoot(fieldHost: Element): HTMLElement | null {
  for (const child of fieldHost.children) {
    if (child instanceof HTMLElement && child.classList.contains("ef-field")) {
      return child;
    }
  }
  return null;
}

/** 渲染根的直接子元素里找指定 class；Field 的 label / help / error 都在这一层。 */
function ownChild(
  root: HTMLElement,
  className: string,
): HTMLElement | null {
  for (const child of root.children) {
    if (child instanceof HTMLElement && child.classList.contains(className)) {
      return child;
    }
  }
  return null;
}

/**
 * 从 Field 的 DOM 读它公开给控件的状态。
 * 这些连接点就是 Field 自己写进模板的：label[for]、两个 id、data-invalid / data-disabled。
 * Field 还没升级时退回宿主属性，至少把布尔状态先接上。
 */
function readFieldContext(fieldHost: Element): FieldContext {
  const root = fieldRoot(fieldHost);
  if (!root) {
    return {
      ...EMPTY_CONTEXT,
      invalid: fieldHost.hasAttribute("error"),
      disabled: fieldHost.hasAttribute("disabled"),
      required: fieldHost.hasAttribute("required"),
      group: fieldHost.hasAttribute("group"),
    };
  }

  const group = root.classList.contains("ef-field--group");
  const label = ownChild(root, "ef-field__label");
  const labelId = label?.id ?? "";
  const controlId = group ? undefined : label?.getAttribute("for") ?? undefined;
  const invalid = root.hasAttribute("data-invalid");
  const disabled = root.hasAttribute("data-disabled");
  /* 必填记号在 label（单控件）或 legend（group）里，都在上面找到的那个节点下 */
  const required = label?.querySelector(".ef-field__required") != null;
  /*
   * 错误说明收场时 invalid 已经为 false，但错误节点还在；按 invalid 过滤，
   * 和 Field.vue 里 describedBy 的 computed 保持一致。
   */
  const errorId = invalid
    ? ownChild(root, "ef-field__error-wrap")?.querySelector<HTMLElement>("p.ef-field__error")
        ?.id
    : undefined;
  const helpId = ownChild(root, "ef-field__help")?.id;
  const describedBy = [errorId, helpId].filter(Boolean).join(" ") || undefined;

  return { controlId, labelId, describedBy, invalid, disabled, required, group };
}

function sameContext(a: FieldContext, b: FieldContext): boolean {
  return (
    a.controlId === b.controlId &&
    a.labelId === b.labelId &&
    a.describedBy === b.describedBy &&
    a.invalid === b.invalid &&
    a.disabled === b.disabled &&
    a.required === b.required &&
    a.group === b.group
  );
}

/* 节点所在的最近一个自定义元素宿主（标签名带连字符）；控件自己的 DOM 会落在自己的宿主里 */
function nearestCustomHost(node: Node | null): Element | null {
  let element = node instanceof Element ? node : node?.parentElement ?? null;
  while (element) {
    if (element.tagName.includes("-")) return element;
    element = element.parentElement;
  }
  return null;
}

/*
 * 只看 Field 自己画的 DOM。控件是 Field 的插槽内容，它的重渲染也会让 subtree
 * 观察器回调；不过滤会形成“观察 → 重算 → 重渲染 → 观察”的回环。
 */
function ownMutation(record: MutationRecord, fieldHost: Element): boolean {
  return nearestCustomHost(record.target) === fieldHost;
}

/**
 * 自定义元素根组件在 setup 里调用：沿宿主链找 ef-field，返回它的实时上下文。
 * 不在自定义元素里、或上面没有 Field 时返回 null，保持 Vue 入口原样。
 */
export function useHostFieldContext(): ComputedRef<FieldContext> | null {
  const host = (getCurrentInstance() as unknown as { ce?: Element } | null)?.ce;
  if (!host) return null;

  const fieldHost = nearestFieldHost(host);
  if (!fieldHost) return null;

  /* observer 只负责说“Field 的 DOM 变了”；具体状态每次从 DOM 重读 */
  const version = ref(0);
  let last: FieldContext | null = null;
  let observer: MutationObserver | undefined;

  if (typeof MutationObserver !== "undefined") {
    observer = new MutationObserver((records) => {
      /* 只认 Field 自己那一层的变化；控件内部的重渲染不触发重算 */
      if (records.some((record) => ownMutation(record, fieldHost))) {
        version.value++;
      }
    });
    observer.observe(fieldHost, {
      attributes: true,
      childList: true,
      characterData: true,
      subtree: true,
    });
    onBeforeUnmount(() => observer?.disconnect());
  }

  return computed<FieldContext>(() => {
    version.value; // 把 Field 宿主的 DOM 变化接进依赖
    const next = readFieldContext(fieldHost);
    /* 控件自己的 DOM 也在 Field 子树里，重渲染会再触发 observer；值没变就不换对象 */
    if (last && sameContext(last, next)) return last;
    last = next;
    return next;
  });
}

/**
 * 给 useFieldContext() 挂上宿主链兜底。
 * 只有原生入口调用；Vue 入口不设置 resolver，行为和以前完全一致。
 */
export function installFieldBridge(): void {
  setFieldHostResolver(useHostFieldContext);
}
