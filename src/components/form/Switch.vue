<script lang="ts">
/*
 * Switch 的公开类型。
 *
 * 自有 props 单独成层给 defineProps 读，运行时才会生成 props 声明；
 * 公开类型再把普通 Vue 写法的 id 补回来（它不进运行时 props，继续走 $attrs）。
 */
/** 开关自己的 props；运行时只声明这些，其余原生属性继续走 $attrs。 */
export interface SwitchOwnProps {
  /** 受控的开关状态。 */
  modelValue?: boolean;
  /** 非受控时的初始状态。 */
  defaultValue?: boolean;
  /** 原生 input 的“默认选中”写法；等价于 defaultValue。 */
  defaultChecked?: boolean;
  /**
   * 参考写法的选中值。没有 v-model 时作为起点（等同 defaultValue），
   * 原生自定义元素上写 `checked` 也能从开启态开始。
   */
  checked?: boolean;
  /** 双标签开关：关闭时的值，写在轨道左半（如 “2D”）。 */
  offLabel?: string;
  /** 双标签开关：开启时的值，写在轨道右半（如 “3D”）。 */
  onLabel?: string;
  disabled?: boolean;
  invalid?: boolean;
  required?: boolean;
  /**
   * 里面 <input> 的 id。普通 Vue 用法也可以直接写 `id`；
   * 原生自定义元素上 `id` 是宿主自己的，内部 input 用这个 prop 命名。
   */
  inputId?: string;
  name?: string;
  /** 表单提交的值，默认 “on”。 */
  value?: string;
}

/** 公开类型：自有 props + 普通 Vue 写法的 id（落到内部 input）。 */
export type SwitchProps = SwitchOwnProps & {
  id?: string;
};
</script>

<script setup lang="ts">
/*
 * 开关：胶囊轨道 + 圆形旋钮，立即生效的设置用它。
 *
 * 用法：
 *   <Switch v-model="nightMode">夜间模式</Switch>
 *   <Switch v-model="view3d" off-label="2D" on-label="3D" aria-label="三维视图" />
 *   <Field label="推送">
 *     <Switch v-model="push">接收推送</Switch>
 *   </Field>

 * 原生 <input type="checkbox" role="switch">。两个值都要显示时同时给
 * offLabel 与 onLabel，旋钮盖住当前那一个；#off-label / #on-label 只换内容。
 * class 给整行，style 与其余属性给 input；`checked` / `default-checked` 是
 * 原生写法，没传 v-model 时作为起点。原生自定义元素上内部 input 用 inputId 命名。
 */
import { computed, ref, useAttrs } from "vue";
import { useControllableState } from "../../composables/useControllableState";
import { useFieldControl } from "../../composables/useField";
import { useIsCustomElement } from "../../composables/useIsCustomElement";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<SwitchOwnProps>(), {
  modelValue: undefined,
  defaultValue: undefined,
  defaultChecked: undefined,
  checked: undefined,
  disabled: undefined,
  required: undefined,
  invalid: undefined,
});
const attrs = useAttrs();

/* isCE 只在原生自定义元素里为 true；宿主上的 id 属于宿主，不能复制给内部 input */
const isCustomElement = useIsCustomElement();

/*
 * 普通 Vue 用法里 id 落到内部 input；自定义元素上 id 是宿主自己的，
 * 复制给内部 input 会出现重复 id，所以那边只认 inputId。
 */
const nativeId = computed(() => {
  if (isCustomElement) return undefined;
  return typeof attrs.id === "string" ? attrs.id : undefined;
});

const emit = defineEmits<{
  "update:modelValue": [checked: boolean];
  checkedChange: [checked: boolean];
}>();

/* 没有 v-model 时，原生 checked / default-checked 也能作为起点；起点固定，后续变化不追 */
const initialChecked =
  props.defaultValue ?? props.defaultChecked ?? props.checked ?? false;

const [model, setModel] = useControllableState<boolean>({
  value: () => props.modelValue,
  defaultValue: initialChecked,
  onChange: (next) => emit("update:modelValue", next),
});

/*
 * 用 getter 把当前 props / attrs 交给 useFieldControl：它内部的 computed
 * 每次求值都会重新读这些 getter，挂载后切换 disabled / invalid / required
 * 或换 id / aria-describedby 才会跟着变。
 */
const control = useFieldControl({
  get id() {
    return props.inputId ?? nativeId.value;
  },
  get disabled() {
    return props.disabled;
  },
  get required() {
    return props.required;
  },
  get invalid() {
    return props.invalid;
  },
  get describedBy() {
    return attrs["aria-describedby"] as string | undefined;
  },
});

/* class 给整行；style 和参考一致落到 input；checked 系列由组件自己合成 */
const inputAttrs = computed(() => {
  const {
    class: _class,
    id: _id,
    "aria-invalid": _invalid,
    "aria-describedby": _describedBy,
    ...rest
  } = attrs;
  return rest;
});

/*
 * 受控写 checked；非受控同时写原生 defaultChecked，表单 reset 才会回到初始状态。
 * defaultChecked 必须先于 checked 落 DOM，否则首次渲染会被覆盖。
 */
const checkedAttrs = computed<{ defaultChecked?: boolean; checked: boolean }>(
  () => ({
    defaultChecked:
      props.modelValue === undefined ? initialChecked : undefined,
    checked: model.value,
  }),
);

/* 绑定对象合并一次：模板里不能写两个无参数 v-bind */
const bindings = computed(() => ({
  ...inputAttrs.value,
  ...checkedAttrs.value,
}));

/* 内部 input 暴露给父组件，可以 focus / 读写 checked */
const inputRef = ref<HTMLInputElement | null>(null);
defineExpose({
  input: inputRef,
  focus: () => inputRef.value?.focus(),
  blur: () => inputRef.value?.blur(),
});

/* aria-invalid 只认布尔和两个拼写提示；其余字符串按未传处理 */
type AriaInvalid = boolean | "true" | "false" | "grammar" | "spelling";

function toAriaInvalid(value: unknown): AriaInvalid | undefined {
  return value === true ||
    value === false ||
    value === "true" ||
    value === "false" ||
    value === "grammar" ||
    value === "spelling"
    ? value
    : undefined;
}

/* 调用方直接给的 aria-invalid 不能被组件自己的 invalid 判断清掉 */
const ariaInvalid = computed<AriaInvalid | undefined>(() =>
  control.invalid.value ? "true" : toAriaInvalid(attrs["aria-invalid"]),
);

/* 两个值都要有才画双标签；插槽只换内容，不负责开启双标签 */
const dual = computed(
  () => props.offLabel !== undefined && props.onLabel !== undefined,
);

function onChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const next = input.checked;
  setModel(next);
  emit("checkedChange", next);
  /*
   * 受控时父级可能拒绝这次更新；浏览器已经把 DOM 切过去了，
   * 这里立刻拉回当前 model，避免开关看起来变了而业务值没变。
   */
  if (props.modelValue !== undefined) input.checked = model.value;
}
</script>

<template>
  <label
    class="ef-switch"
    :class="[
      $attrs.class,
      { 'is-disabled': control.disabled.value, 'is-dual': dual },
    ]"
  >
    <span class="ef-switch__control">
      <span
        class="ef-switch__track"
        :class="{ 'ef-switch__track--dual': dual }"
      >
        <input
          ref="inputRef"
          v-bind="bindings"
          :id="control.id.value"
          type="checkbox"
          role="switch"
          class="ef-switch__input"
          :name="name"
          :value="value"
          :disabled="control.disabled.value"
          :required="control.required.value"
          :aria-invalid="ariaInvalid"
          :aria-describedby="control.describedBy.value"
          @change="onChange"
        />
        <span aria-hidden="true" class="ef-switch__knob" />

        <template v-if="dual">
          <span
            aria-hidden="true"
            data-value="off"
            class="ef-switch__value ef-switch__value--off"
          >
            <slot name="off-label">{{ offLabel }}</slot>
          </span>
          <span
            aria-hidden="true"
            data-value="on"
            class="ef-switch__value ef-switch__value--on"
          >
            <slot name="on-label">{{ onLabel }}</slot>
          </span>
        </template>
      </span>
    </span>

    <span class="ef-switch__label"><slot /></span>
  </label>
</template>

<style scoped lang="scss">
@use "../../styles/mixins" as *;

/* 一整行：开关和文字，点击文字也等于点击开关 */
.ef-switch {
  display: inline-flex;
  min-height: 2.5rem;
  align-items: flex-start;
  gap: 0.75rem;
  padding-block: 0.5rem;
  font-size: var(--ef-text-base);
  line-height: 1.6;
  color: var(--ef-ink);
}

/*
 * 禁用来自 prop / Field，也可能来自祖先 <fieldset disabled>——后一种
 * 组件拿不到上下文，只能看 input 自己的 :disabled 状态。
 */
.ef-switch.is-disabled,
.ef-switch:has(.ef-switch__input:disabled) {
  cursor: not-allowed;
  color: var(--ef-ink-disabled);
}

.ef-switch__control {
  display: flex;
  height: 1lh;
  flex-shrink: 0;
  align-items: center;
}

/* 普通开关的轨道：52 × 28px */
.ef-switch__track {
  position: relative;
  display: inline-flex;
  width: 3.25rem;
  height: 1.75rem;
}

/* 双标签：两格等宽，按较宽的那个值定宽；高 32px */
.ef-switch__track--dual {
  display: inline-grid;
  width: auto;
  height: 2rem;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: center;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  font-weight: 700;
  line-height: 1;
  @include tabular;
}

/* 轨道本体就是 input，背景随状态换。
   参考的 input 没有 cursor-pointer；整行禁用时才换成 not-allowed。 */
.ef-switch__input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  appearance: none;
  border: 0;
  border-radius: 9999px;
  background: var(--ef-line-strong);
  transition:
    background-color var(--ef-duration-fast) var(--ef-ease-standard),
    border-color var(--ef-duration-fast) var(--ef-ease-standard);
  @include focus-ring;
}
/* 普通开关：悬停整行时提亮一档；双标签走自己的反转块悬停 */
.ef-switch:hover
  .ef-switch__track:not(.ef-switch__track--dual)
  .ef-switch__input:not(:disabled):not(:checked) {
  background: var(--ef-ink-tertiary);
}
.ef-switch__input:checked {
  background: var(--ef-surface-inverse);
}
.ef-switch__input:disabled {
  cursor: not-allowed;
  background: var(--ef-surface-muted);
}

/* 双标签轨道不随开关变色：反转块的 80%，压在图像上时略微透出底下 */
.ef-switch__track--dual .ef-switch__input {
  background: color-mix(
    in srgb,
    var(--ef-surface-inverse) 80%,
    transparent
  );
}
.ef-switch:hover .ef-switch__track--dual .ef-switch__input:not(:disabled) {
  background: var(--ef-surface-inverse);
}
.ef-switch__track--dual .ef-switch__input:disabled {
  background: var(--ef-surface-muted);
}

/* 普通旋钮：20px 圆，开时滑 24px 并换成反色带上的强调色 */
.ef-switch__knob {
  position: absolute;
  top: 0.25rem;
  left: 0.25rem;
  width: 1.25rem;
  height: 1.25rem;
  border-radius: 50%;
  background: var(--ef-surface-raised);
  pointer-events: none;
  transition: translate var(--ef-duration-fast) var(--ef-ease-standard),
    background-color var(--ef-duration-fast) var(--ef-ease-standard);
}
.ef-switch__input:checked ~ .ef-switch__knob {
  translate: 1.5rem 0;
  background: var(--ef-accent-ink-inverse);
}
.ef-switch__input:disabled ~ .ef-switch__knob {
  background: var(--ef-ink-disabled);
}

/* 双标签旋钮：占半格，开时滑到右半格 */
.ef-switch__track--dual .ef-switch__knob {
  top: 0.25rem;
  bottom: 0.25rem;
  left: 0.25rem;
  width: calc(50% - 0.25rem);
  height: auto;
  background: var(--ef-surface-muted);
  /* 参考里双标签旋钮只过渡位移，禁用时底色应立即切换 */
  transition: translate var(--ef-duration-fast) var(--ef-ease-standard);
}
.ef-switch__track--dual .ef-switch__input:checked ~ .ef-switch__knob {
  translate: 100% 0;
  background: var(--ef-surface-muted);
}
.ef-switch__track--dual .ef-switch__input:disabled ~ .ef-switch__knob {
  background: var(--ef-surface-raised);
}

/* 两个值并排，旋钮盖住当前那个；字色跟着谁在上面走 */
.ef-switch__value {
  position: relative;
  min-width: 2.25rem;
  padding-inline: 0.75rem;
  text-align: center;
  pointer-events: none;
  transition: color var(--ef-duration-fast) var(--ef-ease-standard);
}
.ef-switch__value--off {
  color: var(--ef-ink);
}
.ef-switch__value--on {
  color: color-mix(in srgb, var(--ef-ink-inverse) 70%, transparent);
}
.ef-switch__input:checked ~ .ef-switch__value--off {
  color: color-mix(in srgb, var(--ef-ink-inverse) 70%, transparent);
}
.ef-switch__input:checked ~ .ef-switch__value--on {
  color: var(--ef-ink);
}

/* 禁用时两个值一起变浅，盖过选中态。
   用 input 的 :disabled 兄弟选择器而不是根类：祖先 <fieldset disabled>
   不会给组件上下文，但 input 自己会命中 :disabled，这条规则跟着生效。 */
.ef-switch__input:disabled ~ .ef-switch__value {
  color: var(--ef-ink-disabled);
}

.ef-switch__label {
  min-width: 0;
}
/* 没有文字时不留一个只有 gap 的空盒子（注释节点不算内容） */
.ef-switch__label:empty {
  display: none;
}

@media (forced-colors: active) {
  /* 普通开关：关是一圈边线，开是系统“选中”色的实心轨道 */
  .ef-switch__track:not(.ef-switch__track--dual) .ef-switch__input {
    border: 2px solid ButtonText;
  }
  .ef-switch__track:not(.ef-switch__track--dual) .ef-switch__input:checked {
    border-color: Highlight;
    background: Highlight;
  }
  .ef-switch__track:not(.ef-switch__track--dual) .ef-switch__input:disabled {
    border-color: GrayText;
  }
  .ef-switch__track:not(.ef-switch__track--dual) .ef-switch__input:checked:disabled {
    background: GrayText;
  }
  .ef-switch__track:not(.ef-switch__track--dual) .ef-switch__knob {
    background: ButtonText;
  }
  .ef-switch__track:not(.ef-switch__track--dual)
    .ef-switch__input:checked
    ~ .ef-switch__knob {
    background: HighlightText;
  }
  .ef-switch__track:not(.ef-switch__track--dual)
    .ef-switch__input:disabled
    ~ .ef-switch__knob {
    background: GrayText;
  }
  .ef-switch__track:not(.ef-switch__track--dual)
    .ef-switch__input:checked:disabled
    ~ .ef-switch__knob {
    background: Canvas;
  }

  /* 双标签：轨道一圈线，旋钮用系统“选中”色 */
  .ef-switch__track--dual .ef-switch__input {
    border: 1px solid ButtonText;
  }
  .ef-switch__track--dual .ef-switch__input:disabled {
    border-color: GrayText;
  }
  .ef-switch__track--dual .ef-switch__knob {
    background: Highlight;
  }
  .ef-switch__track--dual .ef-switch__input:disabled ~ .ef-switch__knob {
    background: GrayText;
  }

  /* 压在两块系统色上的字自己写明颜色，不让系统再垫一层页面色 */
  .ef-switch__value {
    forced-color-adjust: none;
  }
  .ef-switch__value--off {
    color: HighlightText;
  }
  .ef-switch__input:checked ~ .ef-switch__value--off {
    color: CanvasText;
  }
  .ef-switch.is-disabled .ef-switch__value--off {
    color: Canvas;
  }
  .ef-switch.is-disabled .ef-switch__input:checked ~ .ef-switch__value--off {
    color: GrayText;
  }
  .ef-switch__value--on {
    color: CanvasText;
  }
  .ef-switch__input:checked ~ .ef-switch__value--on {
    color: HighlightText;
  }
  .ef-switch.is-disabled .ef-switch__value--on {
    color: GrayText;
  }
  .ef-switch.is-disabled .ef-switch__input:checked ~ .ef-switch__value--on {
    color: Canvas;
  }
  /* 祖先 <fieldset disabled> 的禁用态：input 自己 :disabled，两个值统一压成灰字 */
  .ef-switch__input:disabled ~ .ef-switch__value {
    color: GrayText;
  }

  .ef-switch.is-disabled,
  .ef-switch:has(.ef-switch__input:disabled) {
    color: GrayText;
  }
}
</style>
