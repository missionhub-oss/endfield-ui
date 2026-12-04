/*
 * 两种确认提示共用的开关与动作流程。
 *
 * 关键行为，全在 run() 里：
 *   - 确认 / 取消 / 遮罩（dismiss）各自先跑对应回调；
 *   - 回调返回 false、抛错或 Promise 拒绝：弹窗保持打开；
 *   - 对应回调允许后，再跑 onClose；onClose 也允许才真正关闭；
 *   - 同一实例同一时间只接受一个请求，关闭后重新打开，旧请求的迟到结果不生效。
 *
 * 组件只负责画：把 run("confirm") 接到确认按钮，把 run("dismiss") 接到遮罩 / Esc。
 */
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { useControllableState } from "../../composables/useControllableState";

export type AlertAction = () => boolean | void | PromiseLike<boolean | void>;
export type AlertActionKind = "confirm" | "cancel" | "dismiss" | "close";

export type UseAlertActionsOptions = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  loading?: boolean;
  onConfirm?: AlertAction;
  onCancel?: AlertAction;
  onDismiss?: AlertAction;
  onClose?: AlertAction;
};

export function useAlertActions(options: UseAlertActionsOptions) {
  const [open, setOpen] = useControllableState<boolean>({
    value: () => options.open,
    defaultValue: options.defaultOpen ?? false,
    onChange: (next) => options.onOpenChange?.(next),
  });

  const pending = ref(false);
  const busy = computed(() => Boolean(options.loading) || pending.value);

  let mounted = true;
  let locked = false;
  let session = 0;

  /* 外部改 open（含确认后关闭）都要解锁并让旧请求失效 */
  watch(open, () => {
    session += 1;
    locked = false;
    pending.value = false;
  });

  onBeforeUnmount(() => {
    mounted = false;
    locked = false;
    session += 1;
  });

  async function run(kind: AlertActionKind) {
    if (!mounted || !open.value || locked || options.loading) return;
    locked = true;
    pending.value = true;
    const mySession = session;
    const active = () => mounted && open.value && session === mySession;

    try {
      const action =
        kind === "confirm"
          ? options.onConfirm
          : kind === "cancel"
            ? options.onCancel
            : kind === "dismiss"
              ? options.onDismiss
              : undefined;
      const result = await action?.();
      if (result === false || !active()) return;

      const closeResult = await options.onClose?.();
      if (closeResult !== false && active()) setOpen(false);
    } catch {
      /* 拒绝与返回 false 同义：保留当前弹窗，等用户再决定 */
    } finally {
      if (active()) {
        locked = false;
        pending.value = false;
      }
    }
  }

  return { open, busy, run, setOpen };
}
