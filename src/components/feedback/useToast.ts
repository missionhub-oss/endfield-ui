/*
 * 轻提示的组合式函数：把 ToastProvider 提供的队列取出来。
 *
 * 用法：
 *   const toast = useToast();
 *   toast("已保存");
 *   toast({ message: "已销毁 3 件物资", action: { label: "撤销", onClick: undo } });
 *   toast.dismiss();                 // 关掉当前这条
 *
 * 也可以解构：
 *   const { toast, dismiss } = useToast();
 *
 * 必须在 <ToastProvider> 里面调用，否则直接报错。
 */
import { inject, type InjectionKey } from "vue";

export type ToastTone = "neutral" | "info" | "success" | "warning" | "danger";
export type ToastPlacement = "bottom" | "center";

export interface ToastAction {
  /** 操作按钮上的文字，比如“撤销”。 */
  label: string;
  /** 点了之后先执行它，再关掉这一条。 */
  onClick: () => void;
}

export interface ToastOptions {
  /** 一句话。 */
  message: string;
  /** 文字前的小图形；底色不变。默认 neutral：没有图形。 */
  tone?: ToastTone;
  /** 一个操作，比如“撤销”。带操作时默认多停一会儿，并出现关闭图标。 */
  action?: ToastAction;
  /** 停留多久，毫秒。0 是一直留着，直到被关掉或被下一条替换。 */
  duration?: number;
}

/** toast() 的入参：直接给一句话，或者给完整选项。 */
export type ToastInput = string | ToastOptions;

/**
 * 命令式接口。
 * 既可直接调用（设计规范的写法），也可取 .toast / .dismiss（解构更方便）。
 */
export interface ToastApi {
  (input: ToastInput): string;
  toast(input: ToastInput): string;
  /** 关掉指定的一条；不传 id 就关掉当前这条。 */
  dismiss(id?: string): void;
}

/* Provider 与 useToast 之间的暗号；不对外导出。 */
export const TOAST_INJECTION_KEY: InjectionKey<ToastApi> = Symbol("ef-toast");

export function useToast(): ToastApi {
  const api = inject(TOAST_INJECTION_KEY, null); // 没有 Provider 时拿到 null

  if (!api) {
    throw new Error("useToast 要在 <ToastProvider> 里面用");
  }

  return api;
}
