<script setup lang="ts">
/*
 * 组件墙第一格：把几个基础控件组合成一张小版面。
 * 固定 720×520，和墙里其他缩略图同一比例。
 */
import Button from "../src/components/action/Button.vue";
import Checkbox from "../src/components/form/Checkbox.vue";
import Field from "../src/components/form/Field.vue";
import Input from "../src/components/form/Input.vue";
import IconButton from "../src/components/action/IconButton.vue";
import Kbd from "../src/components/display/Kbd.vue";
import Tag from "../src/components/display/Tag.vue";
import Badge from "../src/components/feedback/Badge.vue";
import { Close } from "../src/icons/Close";
</script>

<template>
  <div class="combo">
    <div class="combo__row">
      <Button variant="action">部署</Button>
      <Button>取消</Button>
      <IconButton aria-label="关闭"><Close :size="16" /></IconButton>
      <Tag variant="accent">NEW</Tag>
      <Badge :count="7" />
    </div>

    <Field label="代号" help="两到十二个字母。" required>
      <Input model-value="SEVENTH" />
    </Field>

    <div class="combo__row combo__row--bottom">
      <Checkbox :model-value="true">同步</Checkbox>
      <Checkbox>通知</Checkbox>
      <span class="combo__keys"><Kbd>Ctrl</Kbd><Kbd>K</Kbd></span>
    </div>
  </div>
</template>

<style scoped>
.combo {
  width: 720px;
  height: 520px;
  padding: 28px;
  background: var(--ef-surface);
  color: var(--ef-ink);
  font-family: var(--ef-font-sans);
  display: grid;
  align-content: start;
  gap: 24px;
}

.combo__row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.combo__row--bottom { gap: 24px; }

.combo__keys {
  display: inline-flex;
  gap: 6px;
  align-items: center;
}
</style>
