<script lang="ts">
/*
 * 公开类型：业务 props 之外，原生 div / fieldset 属性（id、class、aria-*、
 * data-*、事件）也在类型里；运行时它们不进 props，继续经 $attrs 落到根节点。
 * 公开别名 FieldProps 由 src/types/props.ts 从 $props 自动导出。
 *
 * 按 Input / Loader 的两层写法：defineProps 里只放本地自有字段 + 被
 * @vue-ignore 标记的原生属性面。不要写成 `interface X extends 导入类型`
 * 再补自有字段——@vue/compiler-sfc 会因此整段丢掉运行时 props。
 */
import type { HTMLAttributes, PropType, VNodeChild } from "vue";

/* 组件自己的 props；原生属性不声明成 prop，避免被从 $attrs 里摘掉。 */
type FieldOwnProps = {
  /** 标签，在控件上方。不要用占位文字代替它。 */
  label: VNodeChild;
  /** 帮助文字，在控件下方。 */
  help?: VNodeChild;
  /** 错误说明：写“哪里不对、怎么改”。有值即为错误态。 */
  error?: VNodeChild;
  /** 必填：标签后加一个小菱形，并交给里面的控件。 */
  required?: boolean;
  /** 禁用：标签变浅，并交给里面的控件。 */
  disabled?: boolean;
  /** 里面是一组控件时打开：渲染成 fieldset + legend。 */
  group?: boolean;
  /** 单个控件的 id，缺省自动生成。 */
  controlId?: string;
};

/* 参考的原生根元素也接受任意 data-*；Vue 的 HTMLAttributes 默认不含它。 */
type DataAttributes = {
  [key: `data-${string}`]: unknown;
};

type FieldNativeProps = Omit<HTMLAttributes, "children"> & DataAttributes;

/*
 * defineProps 的单一入口：写成别名，而不是“interface 继承导入类型再补自有字段”。
 * 后者会让 @vue/compiler-sfc 丢掉整份运行时 props；单一别名还能被
 * src/props-contract.test.ts 的护栏识别，防止以后被改回去。
 */
type FieldDefineProps = FieldOwnProps & /* @vue-ignore */ FieldNativeProps;
</script>

<script setup lang="ts">
/*
 * 表单字段：标签在上、控件在中、帮助与错误文字在下，三者自动关联。
 *
 * 用法：
 *   <Field label="代号" help="两到十二个字母。" required>
 *     <Input placeholder="例如 SEVENTH" />
 *   </Field>
 *
 *   <Field label="通知方式" group>
 *     <Checkbox>邮件</Checkbox>
 *     <Checkbox>站内信</Checkbox>
 *   </Field>
 *
 *   <Field label="联络频段" id="freq" data-testid="freq">原生属性落到根节点</Field>
 *
 * 错误说明有值时自动进入错误态，并把 aria-invalid 传给里面的控件。
 * label / help / error 可以放字符串，也可以放任意节点（强调、链接、Kbd）。
 */
import {
  computed,
  defineComponent,
  nextTick,
  onBeforeUnmount,
  provide,
  ref,
  shallowRef,
  useId,
  watch,
} from "vue";
import { StatusDanger } from "../../icons/StatusDanger";
import { FIELD_KEY, type FieldContext } from "../../composables/useField";

const props = withDefaults(
  defineProps<FieldDefineProps>(),
  { required: false, disabled: false, group: false },
);

/* 一层壳，把 VNodeChild 原样画出来；模板里不能直接插值节点 */
const FieldContent = defineComponent({
  name: "FieldContent",
  props: {
    node: { type: null as unknown as PropType<VNodeChild>, required: true },
  },
  setup(contentProps) {
    return () => contentProps.node;
  },
});

const baseId = useId();
const id = computed(() => props.controlId ?? `${baseId}-control`);
const labelId = `${baseId}-label`;
const helpId = `${baseId}-help`;
const errorId = `${baseId}-error`;

/* 和参考一致：空字符串也算“有”，错误态或 6px 空行照常保留 */
const present = (value: VNodeChild) =>
  value !== undefined && value !== null && value !== false;
const hasError = computed(() => present(props.error));
const hasHelp = computed(() => present(props.help));
const describedBy = computed(
  () =>
    [hasError.value && errorId, hasHelp.value && helpId]
      .filter(Boolean)
      .join(" ") || undefined,
);

/* --- 错误说明的收放：退场中保留节点，收完才卸载 ---------------------- */

const errorMounted = ref(hasError.value); // 一上来就带着错误的直接静止显示
const errorLeaving = ref(false);
const errorEntered = ref(false); // 载入时的不播进场，后来出现的才从 0 高度长出来
const errorNode = ref<HTMLElement | null>(null);
let cancelWait: (() => void) | undefined;

/* 循环动画等不到头，不等 */
const ends = (animation: Animation) =>
  animation.effect?.getComputedTiming().iterations !== Infinity;

/** 等元素上正在跑的、有尽头的过渡与动画走完；没有就当场调。 */
function afterMotion(node: Element | null, done: () => void): () => void {
  let live = true;
  const finish = () => {
    if (live) done();
  };
  const running =
    typeof node?.getAnimations === "function" ? node.getAnimations().filter(ends) : [];
  if (running.length === 0) {
    finish();
  } else {
    void Promise.allSettled(running.map((animation) => animation.finished)).then(finish);
  }
  return () => {
    live = false;
  };
}

/* 撤掉之后先收起、再卸载。收的时候 error 已经空了，画的是最后那一句 */
const lastError = shallowRef<VNodeChild>(props.error);
watch(
  () => props.error,
  (next) => {
    if (present(next)) lastError.value = next;
  },
);

const errorContent = computed(() => (hasError.value ? props.error : lastError.value));

watch(hasError, async (isError) => {
  if (isError) {
    if (!errorMounted.value) {
      errorEntered.value = true;
      errorMounted.value = true;
    }
    // 收到一半又出错：节点不卸载，撤掉 data-leaving，过渡从当前高度折回去
    cancelWait?.();
    cancelWait = undefined;
    errorLeaving.value = false;
    return;
  }
  if (!errorMounted.value) return;

  errorLeaving.value = true;
  await nextTick();
  if (!errorLeaving.value) return; // 等这一拍的时候又出错了

  const node = errorNode.value;
  if (!node) {
    errorMounted.value = false;
    errorLeaving.value = false;
    return;
  }
  cancelWait = afterMotion(node, () => {
    cancelWait = undefined;
    errorMounted.value = false;
    errorLeaving.value = false;
  });
});

onBeforeUnmount(() => {
  cancelWait?.();
});

const context = computed<FieldContext>(() => ({
  controlId: props.group ? undefined : id.value,
  labelId,
  describedBy: describedBy.value,
  invalid: hasError.value,
  disabled: props.disabled,
  required: props.required,
  group: props.group,
}));
provide(FIELD_KEY, context);
</script>

<template>
  <fieldset
    v-if="group"
    :disabled="disabled"
    :aria-describedby="describedBy"
    :data-invalid="hasError ? '' : undefined"
    :data-disabled="disabled ? '' : undefined"
    class="ef-field ef-field--group"
  >
    <legend :id="labelId" class="ef-field__label">
      <FieldContent :node="label" />
      <span
        v-if="required"
        class="ef-field__required"
        data-required
        aria-hidden="true"
      />
    </legend>
    <div class="ef-field__group-body"><slot /></div>
    <div
      v-if="errorMounted"
      ref="errorNode"
      class="ef-field__error-wrap"
      :data-leaving="errorLeaving ? '' : undefined"
      :data-entered="errorEntered ? '' : undefined"
      :aria-hidden="errorLeaving || undefined"
    >
      <div class="ef-field__error-inner">
        <p :id="errorId" class="ef-field__error">
          <StatusDanger :size="16" class="ef-field__error-icon" />
          <span><FieldContent :node="errorContent" /></span>
        </p>
      </div>
    </div>
    <p v-if="hasHelp" :id="helpId" class="ef-field__help">
      <FieldContent :node="help" />
    </p>
  </fieldset>

  <div
    v-else
    class="ef-field"
    :data-invalid="hasError ? '' : undefined"
    :data-disabled="disabled ? '' : undefined"
  >
    <label :id="labelId" :for="id" class="ef-field__label">
      <FieldContent :node="label" />
      <span
        v-if="required"
        class="ef-field__required"
        data-required
        aria-hidden="true"
      />
    </label>
    <slot />
    <div
      v-if="errorMounted"
      ref="errorNode"
      class="ef-field__error-wrap"
      :data-leaving="errorLeaving ? '' : undefined"
      :data-entered="errorEntered ? '' : undefined"
      :aria-hidden="errorLeaving || undefined"
    >
      <div class="ef-field__error-inner">
        <p :id="errorId" class="ef-field__error">
          <StatusDanger :size="16" class="ef-field__error-icon" />
          <span><FieldContent :node="errorContent" /></span>
        </p>
      </div>
    </div>
    <p v-if="hasHelp" :id="helpId" class="ef-field__help">
      <FieldContent :node="help" />
    </p>
  </div>
</template>

<style scoped lang="scss">
.ef-field {
  min-width: 0;
}

.ef-field__label {
  display: block;
  margin-bottom: 0.375rem;
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  font-weight: 500;
  color: var(--ef-ink);
}

.ef-field--group .ef-field__label { margin-bottom: 0.375rem; }

/* 必填记号：一颗小菱形；行动黄在亮色面上看不见，所以用强调色的文字档 */
.ef-field__required {
  display: inline-block;
  width: 0.375rem;
  height: 0.375rem;
  margin-left: 0.375rem;
  rotate: 45deg;
  vertical-align: middle;
  background: var(--ef-accent-ink);
}

.ef-field__group-body {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.ef-field__help {
  margin-top: 0.375rem;
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  color: var(--ef-ink-secondary);
}

/* 错误：按高度把下面的内容顶开并淡入，撤掉时反过来 */
.ef-field__error-wrap {
  display: grid;
  grid-template-rows: 1fr;
  opacity: 1;
  transition: grid-template-rows var(--ef-duration-fast) var(--ef-ease-standard),
    opacity var(--ef-duration-fast) var(--ef-ease-standard);
}

/* 收起期间画最后一句；这一截已经从 aria-describedby 断开，也对读屏隐藏 */
.ef-field__error-wrap[data-leaving] {
  grid-template-rows: 0fr;
  opacity: 0;
}

/* 后来才出现的错误从 0 高度长出来；载入时就带着的不播这一遍 */
@starting-style {
  .ef-field__error-wrap[data-entered] {
    grid-template-rows: 0fr;
    opacity: 0;
  }
}

/*
 * 错误说明里可能有链接、行内代码这类宽节点：只裁纵向，横向和焦点环照旧可见
 * （参考的 collapseInner 是 overflow-y-clip）。min-width: 0 让它在 flex / grid
 * 列里能收窄，不被内容撑开。
 */
.ef-field__error-inner { min-height: 0; min-width: 0; overflow-y: clip; }

.ef-field__error {
  display: flex;
  align-items: flex-start;
  gap: 0.375rem;
  padding-top: 0.375rem;
  font-size: var(--ef-text-sm);
  line-height: 1.4;
  color: var(--ef-danger);
}

.ef-field__error-icon { flex-shrink: 0; margin-top: 0.125rem; }

.ef-field__error-wrap > .ef-field__error-inner > .ef-field__error span {
  min-width: 0;
  overflow-wrap: anywhere;
}

/* 禁用：标签、帮助和必填记号一起变浅 */
.ef-field[data-disabled] .ef-field__label,
.ef-field[data-disabled] .ef-field__help { color: var(--ef-ink-disabled); }

.ef-field[data-disabled] .ef-field__required { background: var(--ef-ink-disabled); }

</style>
