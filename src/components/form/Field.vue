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
 * 错误说明有值时自动进入错误态，并把 aria-invalid 传给里面的控件。
 */
import { computed, provide, ref, useId, watch } from "vue";
import { StatusDanger } from "../../icons/StatusDanger";
import { FIELD_KEY, type FieldContext } from "../../composables/useField";

const props = withDefaults(
  defineProps<{
    /** 标签，在控件上方。不要用占位文字代替它。 */
    label: string;
    /** 帮助文字，在控件下方。 */
    help?: string;
    /** 错误说明：写“哪里不对、怎么改”。有值即为错误态。 */
    error?: string;
    /** 必填：标签后加一个小菱形，并交给里面的控件。 */
    required?: boolean;
    /** 禁用：标签变浅，并交给里面的控件。 */
    disabled?: boolean;
    /** 里面是一组控件时打开：渲染成 fieldset + legend。 */
    group?: boolean;
    /** 单个控件的 id，缺省自动生成。 */
    controlId?: string;
  }>(),
  { required: false, disabled: false, group: false },
);

const baseId = useId();
const id = computed(() => props.controlId ?? `${baseId}-control`);
const labelId = `${baseId}-label`;
const helpId = `${baseId}-help`;
const errorId = `${baseId}-error`;

const hasError = computed(() => props.error !== undefined && props.error !== "");
const hasHelp = computed(() => props.help !== undefined && props.help !== "");
const describedBy = computed(
  () =>
    [hasError.value && errorId, hasHelp.value && helpId]
      .filter(Boolean)
      .join(" ") || undefined,
);

/* 错误撤掉时先收起再卸载；收起期间画最后一句，不会“啪”地空掉 */
const lastError = ref(props.error ?? "");
watch(
  () => props.error,
  (next) => {
    if (next) lastError.value = next;
  },
);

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
      {{ label }}
      <span v-if="required" class="ef-field__required" aria-hidden="true" />
    </legend>
    <div class="ef-field__group-body"><slot /></div>
    <div v-if="hasHelp" :id="helpId" class="ef-field__help">{{ help }}</div>
    <Transition name="ef-field-error">
      <div v-if="hasError" class="ef-field__error-wrap">
        <div class="ef-field__error-inner">
          <p :id="errorId" class="ef-field__error" role="alert">
            <StatusDanger :size="16" class="ef-field__error-icon" />
            <span>{{ error || lastError }}</span>
          </p>
        </div>
      </div>
    </Transition>
  </fieldset>

  <div
    v-else
    class="ef-field"
    :data-invalid="hasError ? '' : undefined"
    :data-disabled="disabled ? '' : undefined"
  >
    <label :id="labelId" :for="id" class="ef-field__label">
      {{ label }}
      <span v-if="required" class="ef-field__required" aria-hidden="true" />
    </label>
    <slot />
    <div v-if="hasHelp" :id="helpId" class="ef-field__help">{{ help }}</div>
    <Transition name="ef-field-error">
      <div v-if="hasError" class="ef-field__error-wrap">
        <div class="ef-field__error-inner">
          <p :id="errorId" class="ef-field__error" role="alert">
            <StatusDanger :size="16" class="ef-field__error-icon" />
            <span>{{ error || lastError }}</span>
          </p>
        </div>
      </div>
    </Transition>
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
  transition: grid-template-rows var(--ef-duration-fast) var(--ef-ease-standard),
    opacity var(--ef-duration-fast) var(--ef-ease-standard);
}

.ef-field__error-inner { min-height: 0; overflow: hidden; }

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

.ef-field-error-enter-from,
.ef-field-error-leave-to {
  grid-template-rows: 0fr;
  opacity: 0;
}

.ef-field-error-enter-active,
.ef-field-error-leave-active {
  overflow: hidden;
}

/* 禁用：标签与帮助一起变浅 */
.ef-field[data-disabled] .ef-field__label,
.ef-field[data-disabled] .ef-field__help { color: var(--ef-ink-disabled); }

@media (forced-colors: active) {
  .ef-field__label,
  .ef-field__help { color: CanvasText; }
  .ef-field__help { color: GrayText; }
}
</style>
