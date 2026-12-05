<script setup lang="ts">
/*
 * SideRail 演示：受控展开/收起、分组、二级展开、当前项、路由链接与窄屏换顶栏。
 * 演示页会自动发现这个文件，不需要登记。
 */
import { defineComponent, h, ref } from "vue";
import IconButton from "../action/IconButton.vue";
import NavAction from "./NavAction.vue";
import SideRail from "./SideRail.vue";
import SideRailGroup from "./SideRailGroup.vue";
import SideRailItem from "./SideRailItem.vue";
import SideRailSub from "./SideRailSub.vue";
import SideRailSubItem from "./SideRailSubItem.vue";
import TopBar from "./TopBar.vue";
import { CalendarIcon } from "../../icons/CalendarIcon";
import { ChevronLeft } from "../../icons/ChevronLeft";
import { Crosshair } from "../../icons/Crosshair";
import { Lock } from "../../icons/Lock";
import { Menu } from "../../icons/Menu";
import { StatusInfo } from "../../icons/StatusInfo";
import { Upload } from "../../icons/Upload";

const railCollapsed = ref(false);
const current = ref("people");
const routePage = ref("/archive/people");

/*
 * 演示用的路由链接：真实项目里换成 vue-router 的 RouterLink。
 * SideRailItem / NavAction 会把 href 交给它，其余属性照常落到根节点。
 */
const DemoLink = defineComponent({
  name: "DemoLink",
  props: { href: { type: String, default: "#" } },
  setup(props, { slots }) {
    return () => h("a", { href: props.href }, slots.default?.());
  },
});

/*
 * 路由组件形态：地址由它自己的 to 算出来，不依赖显式 href。
 * SideRailSubItem 的 as 分支必须把 href 留空，才不会盖掉这个地址。
 */
const DemoRouteLink = defineComponent({
  name: "DemoRouteLink",
  props: { to: { type: String, required: true } },
  setup(props, { slots }) {
    return () => h("a", { href: `#${props.to}` }, slots.default?.());
  },
});
</script>

<template>
  <div class="demo">
    <section>
      <h3>展开与收起</h3>
      <div class="rails">
        <div class="rail-frame" :class="{ 'rail-frame--narrow': railCollapsed }">
          <SideRail
            class="h-full"
            aria-label="主导航（可切换）"
            :collapsed="railCollapsed"
          >
            <template #brand>
              <a
                class="brand"
                :class="{ 'brand--compact': railCollapsed }"
                href="#home"
                :aria-label="railCollapsed ? '第七勘探队' : undefined"
              >
                <span class="brand__mark" aria-hidden="true">▛</span>
                <span v-if="!railCollapsed" class="brand__text">第七勘探队</span>
              </a>
            </template>

            <SideRailItem href="#overview">
              <template #icon><Crosshair /></template>
              总览
            </SideRailItem>
            <SideRailItem
              href="#dispatch"
              :current="current === 'dispatch'"
              @click="current = 'dispatch'"
            >
              <template #icon><CalendarIcon /></template>
              调度
            </SideRailItem>
            <SideRailItem href="#depot">
              <template #icon><Upload /></template>
              仓库
              <template #end>12</template>
            </SideRailItem>

            <SideRailGroup label="作业">
              <SideRailItem href="#archive">
                <template #icon><Lock /></template>
                档案
              </SideRailItem>
              <SideRailSub label="资料" :icon="StatusInfo" default-open>
                <SideRailSubItem
                  href="#people"
                  :current="current === 'people'"
                  @click="current = 'people'"
                >
                  人员
                </SideRailSubItem>
                <SideRailSubItem
                  href="#stations"
                  :current="current === 'stations'"
                  end="26"
                  @click="current = 'stations'"
                >
                  站点
                </SideRailSubItem>
                <SideRailSubItem href="#routes" disabled>线路</SideRailSubItem>
              </SideRailSub>
            </SideRailGroup>

            <SideRailGroup label="系统">
              <SideRailItem href="#settings">
                <template #icon><StatusInfo /></template>
                设置
              </SideRailItem>
            </SideRailGroup>

            <template #tools>
              <IconButton
                :aria-label="railCollapsed ? '展开侧轨' : '收起侧轨'"
                :aria-expanded="!railCollapsed"
                @click="railCollapsed = !railCollapsed"
              >
                <ChevronLeft :class="{ 'is-flipped': railCollapsed }" />
              </IconButton>
              <IconButton aria-label="查看状态"><StatusInfo /></IconButton>
              <IconButton aria-label="上传档案"><Upload /></IconButton>
            </template>

            <template #action>
              <NavAction href="#console">前往控制台</NavAction>
            </template>

            <template #footer>
              <span>v0.1 · 第七勘探队</span>
            </template>
          </SideRail>
        </div>

        <div class="rail-frame rail-frame--narrow">
          <SideRail class="h-full" aria-label="主导航（收起）" collapsed>
            <template #brand>
              <a class="brand brand--compact" href="#home" aria-label="第七勘探队">
                <span class="brand__mark" aria-hidden="true">▛</span>
              </a>
            </template>

            <SideRailGroup label="作业">
              <SideRailItem href="#archive">
                <template #icon><Lock /></template>
                档案
              </SideRailItem>
              <SideRailSub label="资料">
                <template #icon><StatusInfo /></template>
                <SideRailSubItem
                  :current="current === 'people'"
                  href="#people"
                  @click="current = 'people'"
                >
                  人员
                </SideRailSubItem>
                <SideRailSubItem
                  :current="current === 'stations'"
                  href="#stations"
                  @click="current = 'stations'"
                >
                  站点
                  <template #end>26</template>
                </SideRailSubItem>
                <SideRailSubItem href="#routes" disabled>线路</SideRailSubItem>
              </SideRailSub>
            </SideRailGroup>

            <SideRailGroup label="系统">
              <SideRailItem href="#settings">
                <template #icon><StatusInfo /></template>
                设置
              </SideRailItem>
            </SideRailGroup>

            <SideRailItem href="#overview">
              <template #icon><Crosshair /></template>
              总览
            </SideRailItem>
            <SideRailItem
              href="#dispatch"
              :current="current === 'dispatch'"
              @click="current = 'dispatch'"
            >
              <template #icon><CalendarIcon /></template>
              调度
            </SideRailItem>
            <SideRailItem href="#depot">
              <template #icon><Upload /></template>
              仓库
            </SideRailItem>

            <template #tools>
              <IconButton aria-label="查看状态"><StatusInfo /></IconButton>
              <IconButton aria-label="上传档案"><Upload /></IconButton>
            </template>

            <template #action>
              <NavAction href="#console">前往控制台</NavAction>
            </template>

            <template #footer>
              <span>0.1</span>
            </template>
          </SideRail>
        </div>
      </div>
      <p class="hint">
        工具组的第一个按钮切换展开与收起，带 aria-expanded；收起时悬停或键盘聚焦到一项，
        栏目名从侧轨右侧浮出来，二级变成弹出的菜单。展开态的父项保持默认行样式，
        只有收起菜单打开时触发项才变底。
      </p>
    </section>

    <section>
      <h3>套路由库的链接</h3>
      <div class="rail-frame rail-frame--short">
        <SideRail class="h-full" aria-label="主导航（路由链接）">
          <template #brand>
            <a class="brand" href="#home">
              <span class="brand__mark" aria-hidden="true">▛</span>
              <span class="brand__text">第七勘探队</span>
            </a>
          </template>

          <SideRailItem :as="DemoLink" href="#/overview" current>
            <template #icon><Crosshair /></template>
            总览
          </SideRailItem>
          <SideRailItem :as="DemoLink" href="#/archive">
            <template #icon><Lock /></template>
            档案
          </SideRailItem>

          <!-- 只给 to、不给 href：地址由路由组件自己算，side rail 不能把它盖成空 -->
          <SideRailSub label="档案" default-open>
            <template #icon><Lock /></template>
            <SideRailSubItem
              :as="DemoRouteLink"
              to="/archive/people"
              :current="routePage === '/archive/people'"
              @click="routePage = '/archive/people'"
            >
              人员
            </SideRailSubItem>
            <SideRailSubItem
              :as="DemoRouteLink"
              to="/archive/stations"
              :current="routePage === '/archive/stations'"
              @click="routePage = '/archive/stations'"
            >
              站点
              <template #end>26</template>
            </SideRailSubItem>
          </SideRailSub>

          <template #action>
            <NavAction :as="DemoLink" href="#/console">前往控制台</NavAction>
          </template>
        </SideRail>
      </div>
      <p class="hint">
        SideRailItem 和 NavAction 的 as 换成路由库的链接组件，href 交给它；
        SideRailSubItem 只写 to 就好，href 由路由组件自己算，指针和右键菜单里都有真实地址。
      </p>
    </section>

    <section>
      <h3>窄屏：换成顶栏</h3>
      <div class="narrow-page">
        <TopBar>
          <template #brand>
            <span class="brand" aria-hidden="true">▛</span>
          </template>
          <span class="page-title">调度</span>
          <template #tools>
            <IconButton aria-label="查看状态"><StatusInfo /></IconButton>
          </template>
          <template #menu>
            <IconButton aria-label="打开菜单"><Menu /></IconButton>
          </template>
        </TopBar>
        <div class="narrow-content">
          <p>窄屏不把侧轨压小，而是换成顶栏 + 全屏菜单。</p>
          <div class="line" style="width: 72%" />
          <div class="line" style="width: 56%" />
          <div class="line" style="width: 64%" />
        </div>
      </div>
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
.rails { display: flex; align-items: stretch; gap: 1rem; }
.rail-frame {
  position: relative;
  width: 14rem;
  height: 36rem;
  overflow: hidden;
  border: 1px solid var(--ef-line);
  transition: width var(--ef-duration-base) var(--ef-ease-standard);
}
.rail-frame--narrow { width: 4rem; }
.rail-frame--short { height: 22rem; }
/* 演示使用方 class 覆盖侧轨默认的占满视口高 */
.h-full { height: 100%; }
.is-flipped {
  transform: rotate(180deg);
  transition: transform var(--ef-duration-fast) var(--ef-ease-standard);
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--ef-ink);
  font-weight: 700;
  text-decoration: none;
}
.brand--compact { gap: 0; }
.brand__mark { color: var(--ef-accent-ink); font-size: var(--ef-text-xl); line-height: 1; }
.brand__text { white-space: nowrap; }
.hint { color: var(--ef-ink-secondary); font-size: var(--ef-text-sm); }
.narrow-page {
  width: 24rem;
  max-width: 100%;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
}
.page-title { font-weight: 700; }
.narrow-content { display: grid; gap: 0.75rem; padding: 1.5rem; color: var(--ef-ink-secondary); font-size: var(--ef-text-sm); }
.line { height: 0.5rem; background: var(--ef-surface-muted); }
</style>
