<script setup lang="ts">
/*
 * ToastProvider 演示：底部与正中（按钮切换）、四种语气、带操作、富文本、自定义操作、一直留着、关闭。
 * 轻提示占满整个视口，一屏只挂一个 Provider；切换位置用上面的按钮，不要并排开两份。
 */
import { defineComponent, h, ref } from "vue";
import Button from "../action/Button.vue";
import ButtonGroup from "../action/ButtonGroup.vue";
import ToastProvider, { useToast, type ToastPlacement } from "./ToastProvider.vue";

/* 演示页只挂一个 Provider，用按钮在两种位置之间切换 */
const placement = ref<ToastPlacement>("bottom");

/* useToast 必须在 Provider 里面调用，所以按钮组单独做成一个子组件 */
const DemoActions = defineComponent({
  name: "ToastDemoActions",
  setup() {
    const toast = useToast();
    const destroyed = ref(0);

    function destroyWithUndo() {
      destroyed.value += 3;
      toast({
        message: "已销毁 3 件物资",
        action: {
          label: "撤销",
          onClick: () => (destroyed.value = Math.max(0, destroyed.value - 3)),
        },
      });
    }

    /* 正文可以是节点：粗体、行内强调、链接都走同一条提示 */
    function archiveRich() {
      toast({
        message: h("span", null, [
          "已归档 ",
          h("strong", null, "3 份报告"),
          "，可前往 ",
          h(
            "a",
            {
              href: "#",
              style: "color:inherit;text-decoration:underline",
              onClick: (event: Event) => event.preventDefault(),
            },
            "归档页",
          ),
          " 查看",
        ]),
        tone: "success",
      });
    }

    /* 自定义操作节点拿到 close，自己决定操作完什么时候关 */
    function destroyWithCustomAction() {
      destroyed.value += 1;
      toast({
        message: "已销毁 1 件物资",
        action: {
          label: (close) =>
            h(
              "button",
              {
                type: "button",
                style:
                  "border-bottom:1px solid currentColor;color:var(--ef-accent-ink);font-size:var(--ef-text-sm);font-weight:500",
                onClick: () => {
                  destroyed.value = Math.max(0, destroyed.value - 1);
                  close();
                },
              },
              "撤销",
            ),
        },
      });
    }

    return () =>
      h("div", { class: "demo-actions" }, [
        h(ButtonGroup, { align: "start" }, () => [
          h(Button, { variant: "light", onClick: () => toast("已保存") }, () => "一句话"),
          h(
            Button,
            {
              variant: "light",
              onClick: () =>
                toast({ message: "已归档 3 份报告", tone: "success" }),
            },
            () => "成功",
          ),
          h(
            Button,
            {
              variant: "light",
              onClick: () =>
                toast({ message: "保存失败，请检查网络后重试", tone: "danger" }),
            },
            () => "失败",
          ),
          h(
            Button,
            {
              variant: "light",
              onClick: () =>
                toast({ message: "连接不稳定，正在重试", tone: "warning" }),
            },
            () => "警告",
          ),
          h(
            Button,
            {
              variant: "light",
              onClick: () => toast({ message: "同步已排队", tone: "info" }),
            },
            () => "信息",
          ),
          h(Button, { variant: "light", onClick: destroyWithUndo }, () => "带操作"),
          h(Button, { variant: "light", onClick: archiveRich }, () => "富文本"),
          h(Button, { variant: "light", onClick: destroyWithCustomAction }, () => "自定义操作"),
          h(
            Button,
            {
              variant: "light",
              onClick: () =>
                toast({ message: "连接已断开", tone: "warning", duration: 0 }),
            },
            () => "一直留着",
          ),
          h(
            Button,
            { variant: "text", onClick: () => toast.dismiss() },
            () => "关掉",
          ),
        ]),
        h("p", { class: "demo-note" }, `已销毁：${destroyed.value} 件`),
      ]);
  },
});
</script>

<template>
  <div class="demo">
    <section>
      <h3>位置切换：底部居中 / 视口正中</h3>
      <p class="hint">
        一次只显示一条；新的替换旧的。带操作时多停一会儿并出现关闭图标，指针或焦点在里面时不计时。
        提示可以往下或往右划走，划出去再回退会当没划。按 F6 把焦点移进通知区域，
        再 Tab 到提示本身或关闭按钮，按 Esc 关掉；从区域里 Tab 出去会回到进来之前的位置。
      </p>
      <ButtonGroup align="start">
        <Button
          variant="light"
          :disabled="placement === 'bottom'"
          @click="placement = 'bottom'"
        >
          底部居中
        </Button>
        <Button
          variant="light"
          :disabled="placement === 'center'"
          @click="placement = 'center'"
        >
          视口正中
        </Button>
      </ButtonGroup>
      <p class="hint">正中只有透明度，没有从下面升上来的位移。</p>
      <!-- 一屏只挂一个 Provider：位置由上面的按钮切换 -->
      <ToastProvider :placement="placement">
        <DemoActions />
      </ToastProvider>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.hint {
  max-width: 42rem;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}
.demo-actions { display: grid; gap: 0.75rem; }
.demo-note { font-size: var(--ef-text-sm); color: var(--ef-ink-secondary); }
</style>
