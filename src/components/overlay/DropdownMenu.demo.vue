<script setup lang="ts">
/*
 * DropdownMenu 演示：基本操作、分组、危险项、禁用项、单选、复选、子菜单、深色面板与打开态。
 */
import { h, ref } from "vue";
import { createIcon } from "../../icons/create-icon";
import DropdownMenu from "./DropdownMenu.vue";
import DropdownMenuItem from "./DropdownMenuItem.vue";
import DropdownMenuGroup from "./DropdownMenuGroup.vue";
import DropdownMenuSeparator from "./DropdownMenuSeparator.vue";
import DropdownMenuCheckboxItem from "./DropdownMenuCheckboxItem.vue";
import DropdownMenuRadioGroup from "./DropdownMenuRadioGroup.vue";
import DropdownMenuRadioItem from "./DropdownMenuRadioItem.vue";
import DropdownMenuSub from "./DropdownMenuSub.vue";
import Button from "../action/Button.vue";
import IconButton from "../action/IconButton.vue";
import Kbd from "../display/Kbd.vue";
import { ChevronDown } from "../../icons/ChevronDown";
import { Lock } from "../../icons/Lock";
import { Plus } from "../../icons/Plus";

/* "更多"：三个小方块，和参考故事的触发图标同一画法 */
const MoreIcon = createIcon("MoreIcon", () =>
  h("path", {
    d: "M4 10.5h3v3H4zM10.5 10.5h3v3h-3zM17 10.5h3v3h-3z",
    fill: "currentColor",
    stroke: "none",
  }),
);

const sort = ref("count");
const language = ref("zh");
const thumbnails = ref(true);
const compact = ref(false);

const previewMounted = ref(false);
const previewRun = ref(0);
/* 参考的三个 defaultOpen 故事：基础条目、strong 已选语言、复选 + 子菜单 */
const previewKind = ref<"items" | "language" | "viewOptions">("viewOptions");
const previewVariant = ref<"plain" | "strong">("plain");

/* 每次点按钮都重新挂载一次：default-open 只在挂载时生效 */
function openPreview(kind: "items" | "language" | "viewOptions", variant: "plain" | "strong" = "plain") {
  previewKind.value = kind;
  previewVariant.value = variant;
  previewRun.value += 1;
  previewMounted.value = true;
}

const sortLabels: Record<string, string> = {
  count: "按数量",
  rarity: "按稀有度",
  name: "按名称",
};
</script>

<template>
  <div class="demo">
    <section>
      <h3>基本操作</h3>
      <div class="row">
        <DropdownMenu>
          <template #trigger>
            <IconButton aria-label="更多操作"><MoreIcon /></IconButton>
          </template>
          <DropdownMenuGroup label="条目">
            <DropdownMenuItem>
              <template #icon-start><Plus /></template>
              复制一份
            </DropdownMenuItem>
            <DropdownMenuItem>
              <template #icon-start><Lock /></template>
              锁定
              <template #end><Kbd size="sm">L</Kbd></template>
            </DropdownMenuItem>
            <DropdownMenuItem disabled>移动到…</DropdownMenuItem>
            <DropdownMenuItem href="#detail" :close-on-click="false">
              查看详情
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem tone="danger">销毁</DropdownMenuItem>
        </DropdownMenu>

        <DropdownMenu>
          <template #trigger>
            <Button variant="light">
              操作
              <template #icon-end><ChevronDown :size="16" /></template>
            </Button>
          </template>
          <DropdownMenuItem>新建文件夹</DropdownMenuItem>
          <DropdownMenuItem :end="12">未读</DropdownMenuItem>
        </DropdownMenu>
      </div>
    </section>

    <section>
      <h3>单选组：当前项</h3>
      <div class="row">
        <DropdownMenu>
          <template #trigger>
            <Button variant="light">
              排序：{{ sortLabels[sort] }}
              <template #icon-end><ChevronDown :size="16" /></template>
            </Button>
          </template>
          <DropdownMenuRadioGroup v-model="sort" label="排序方式">
            <DropdownMenuRadioItem value="count">按数量</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="rarity">按稀有度</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="name">按名称</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenu>
      </div>
    </section>

    <section>
      <h3>深色面板：语言菜单</h3>
      <div class="row row--end">
        <DropdownMenu variant="strong" align="end">
          <template #trigger>
            <Button variant="light" size="sm">语言</Button>
          </template>
          <DropdownMenuRadioGroup v-model="language">
            <DropdownMenuRadioItem value="zh">简体中文</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="en">English</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="ja">日本語</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenu>
      </div>
    </section>

    <section>
      <h3>复选项与子菜单</h3>
      <div class="row">
        <DropdownMenu>
          <template #trigger>
            <Button variant="light">
              视图
              <template #icon-end><ChevronDown :size="16" /></template>
            </Button>
          </template>
          <DropdownMenuGroup label="显示">
            <DropdownMenuCheckboxItem v-model="thumbnails">缩略图</DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem v-model="compact">紧凑行距</DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem disabled>按类别分组</DropdownMenuCheckboxItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuSub label="导出为">
            <DropdownMenuItem>表格（CSV）</DropdownMenuItem>
            <DropdownMenuItem>纯文本</DropdownMenuItem>
            <DropdownMenuItem disabled>打印版</DropdownMenuItem>
          </DropdownMenuSub>
          <DropdownMenuItem>复制链接</DropdownMenuItem>
        </DropdownMenu>
      </div>
    </section>

    <section>
      <h3>打开态：参考的三个 defaultOpen 故事</h3>
      <div class="row">
        <Button variant="light" @click="openPreview('items')">基础条目</Button>
        <Button variant="light" @click="openPreview('language', 'strong')">strong 已选语言</Button>
        <Button variant="light" @click="openPreview('viewOptions')">复选 + 子菜单</Button>
      </div>
      <DropdownMenu
        v-if="previewMounted"
        :key="previewRun"
        default-open
        :variant="previewVariant"
      >
        <template #trigger>
          <Button variant="light">
            {{
              previewKind === "language"
                ? "语言"
                : previewKind === "items"
                  ? "操作"
                  : "视图"
            }}
            <template #icon-end><ChevronDown :size="16" /></template>
          </Button>
        </template>

        <!-- Open（基础条目） -->
        <template v-if="previewKind === 'items'">
          <DropdownMenuGroup label="条目">
            <DropdownMenuItem>
              <template #icon-start><Plus /></template>
              复制一份
            </DropdownMenuItem>
            <DropdownMenuItem>
              <template #icon-start><Lock /></template>
              锁定
              <template #end><Kbd size="sm">L</Kbd></template>
            </DropdownMenuItem>
            <DropdownMenuItem disabled>移动到…</DropdownMenuItem>
            <DropdownMenuItem href="#detail" :close-on-click="false">
              查看详情
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem tone="danger">销毁</DropdownMenuItem>
        </template>

        <!-- OpenStrong（已选语言，整行黄底当前项） -->
        <template v-else-if="previewKind === 'language'">
          <DropdownMenuRadioGroup v-model="language">
            <DropdownMenuRadioItem value="zh">简体中文</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="en">English</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="ja">日本語</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </template>

        <!-- OpenViewOptions（复选 + 子菜单） -->
        <template v-else>
          <DropdownMenuGroup label="显示">
            <DropdownMenuCheckboxItem v-model="thumbnails">缩略图</DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem v-model="compact">紧凑行距</DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem disabled>按类别分组</DropdownMenuCheckboxItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuSub label="导出为">
            <DropdownMenuItem>表格（CSV）</DropdownMenuItem>
            <DropdownMenuItem>纯文本</DropdownMenuItem>
            <DropdownMenuItem disabled>打印版</DropdownMenuItem>
          </DropdownMenuSub>
          <DropdownMenuItem>复制链接</DropdownMenuItem>
        </template>
      </DropdownMenu>
    </section>
  </div>
</template>

<style scoped>
.demo { display: grid; gap: 2rem; }
section { display: grid; gap: 0.75rem; }
h3 {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
.row--end { justify-content: flex-end; }
</style>
