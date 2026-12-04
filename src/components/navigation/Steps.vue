<script lang="ts">
/*
 * 步骤条的公开类型与上下文。
 *
 * Step 必须放在 Steps 里：序号、状态都从位置算，位置由 Steps 收。
 */
import type { InjectionKey } from "vue";

export type StepsOrientation = "horizontal" | "vertical";
export type StepsSize = "sm" | "md";
export type StepStatus = "done" | "current" | "upcoming";

/** 读屏听到的状态。未到的步骤不另说。 */
export type StepStatusLabels = {
  done: string;
  current: string;
  invalid: string;
};

export type StepsProps = {
  /** 这是哪件事的步骤，比如"建站流程"。模板里写 aria-label。 */
  ariaLabel?: string;
  /** 走到了第几步，从 0 起。等于步数时全部是已完成。 */
  current: number;
  /**
   * horizontal 横排，默认；容器窄于 28rem 时自动改成竖排。
   * vertical 一直竖排。
   */
  orientation?: StepsOrientation;
  size?: StepsSize;
  /** 换掉读屏听到的那几句状态。 */
  statusLabels?: Partial<StepStatusLabels>;
};

/** Step 从上下文里读到的东西；Steps 只在这里实现一次。 */
export type StepsContext = {
  current: () => number;
  orientation: () => StepsOrientation;
  size: () => StepsSize;
  labels: () => StepStatusLabels;
  register: (token: object) => {
    index: () => number;
    unregister: () => void;
  };
};

export const stepsContextKey: InjectionKey<StepsContext> =
  Symbol("StepsContext");
</script>

<script setup lang="ts">
/*
 * 步骤条：一件事分几步做，一共几步、走到了哪一步。里面只放 Step。
 *
 * 用法：
 *   <Steps aria-label="建站流程" :current="1">
 *     <Step title="建站" description="选址、供电、通信" />
 *     <Step title="测绘" description="布设信标，逐段量测" />
 *     <Step title="复核" description="现场和站里各过一遍" />
 *   </Steps>
 *
 * class 落在最外面的量宽容器上；其余属性落在里面的 <ol> 上。
 */
import { computed, provide, shallowReactive, useAttrs } from "vue";

const props = withDefaults(defineProps<StepsProps>(), {
  ariaLabel: "步骤",
  orientation: "horizontal",
  size: "md",
});

defineOptions({ inheritAttrs: false });

const attrs = useAttrs();
const rootClass = computed(() => attrs.class);
const listAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const defaultLabels: StepStatusLabels = {
  done: "已完成",
  current: "当前步骤",
  invalid: "有误",
};

/* 注册表只存身份，不存状态：状态永远由位置和 current 现算 */
const items = shallowReactive<object[]>([]);

function register(token: object) {
  items.push(token);
  return {
    index: () => items.indexOf(token),
    unregister: () => {
      const at = items.indexOf(token);
      if (at !== -1) items.splice(at, 1);
    },
  };
}

provide(stepsContextKey, {
  current: () => props.current,
  orientation: () => props.orientation,
  size: () => props.size,
  labels: () => ({ ...defaultLabels, ...props.statusLabels }),
  register,
});
</script>

<template>
  <div
    :class="['ef-steps', rootClass]"
    :data-orientation="orientation"
    :data-size="size"
  >
    <ol
      v-bind="listAttrs"
      class="ef-steps__list"
      :aria-label="ariaLabel"
    >
      <slot />
    </ol>
  </div>
</template>

<style scoped lang="scss">
/* --- 底子：竖排；横排是容器够宽（28rem）时盖上去的一层 ------------ */

.ef-steps {
  width: 100%;
  color: var(--ef-ink);
  container-type: inline-size;
}

.ef-steps__list {
  display: flex;
  width: 100%;
  flex-direction: column;
}

/* 窄容器里横排退回竖排，不用另写一遍 */
.ef-steps[data-orientation="horizontal"] .ef-steps__list {
  flex-direction: column;
}

@container (min-width: 28rem) {
  .ef-steps[data-orientation="horizontal"] .ef-steps__list {
    flex-direction: row;
  }
}
</style>
