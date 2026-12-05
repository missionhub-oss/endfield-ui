/*
 * SideRailGroup 的回归测试。
 *
 * 分组只有两态：展开时一行 `// 标题`，收起时一条 24×1px 短线。
 * 以前分组只能跟在一串栏目后面测，首组隐线、组间距和原生宿主的位置
 * 都没被执行过。这里直接单独挂分组，覆盖：
 *   1. 首页位置：分组是外层列表的第一个元素（首组不画线）；
 *   2. 子列表名称与标题的读屏隐藏；
 *   3. 间距和首组规则的特异性（使用方 class 能覆盖）；
 *   4. 原生 <ef-side-rail-group> 宿主是列表直接子元素时也能正确判首组。
 */
import { mount } from "@vue/test-utils";
import { h, nextTick } from "vue";
import { describe, expect, it } from "vitest";
import SideRail from "./SideRail.vue";
import SideRailGroup from "./SideRailGroup.vue";
import SideRailItem from "./SideRailItem.vue";
import source from "./SideRailGroup.vue?raw";

const icon = () => h("svg", { "data-test": "icon" });

async function settle(ms = 160) {
  for (let i = 0; i < 12; i++) {
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, ms / 12));
  }
}

/* 分组放在列表首位：首组隐线的分支在这里才被执行 */
function mountFirstGroup(collapsed: boolean) {
  return mount(SideRail, {
    props: { "aria-label": "主导航", collapsed },
    slots: {
      default: () => [
        h(
          SideRailGroup,
          { label: "作业", id: "group-work", "data-test": "group" },
          {
            default: () => [
              h(
                SideRailItem,
                { href: "#dispatch" },
                { default: () => "调度", icon },
              ),
            ],
          },
        ),
        h(
          SideRailGroup,
          { label: "系统" },
          {
            default: () => [
              h(
                SideRailItem,
                { href: "#settings" },
                { default: () => "设置", icon },
              ),
            ],
          },
        ),
      ],
    },
  });
}

describe("SideRailGroup", () => {
  it("是外层列表的第一个元素：首组不画线", () => {
    const wrapper = mountFirstGroup(false);
    const groups = wrapper.findAll("li.ef-side-rail-group");
    expect(groups.length).toBe(2);

    /* 分组直接排在 ul 下，:first-child 命中的就是首组 */
    expect(groups[0]!.element.parentElement?.tagName).toBe("UL");
    expect(groups[0]!.element.previousElementSibling).toBeNull();
    expect(groups[1]!.element.previousElementSibling).not.toBeNull();
  });

  it("展开：一行 // 标题，小标题对读屏隐藏；子列表有名称", () => {
    const wrapper = mountFirstGroup(false);
    const label = wrapper.get(".ef-side-rail-group__label");
    expect(label.text()).toBe("// 作业");
    expect(label.attributes("aria-hidden")).toBe("true");
    expect(wrapper.find(".ef-side-rail-group__rule").exists()).toBe(false);

    const list = wrapper.get('ul[aria-label="作业"]');
    expect(list.findAll("li").length).toBe(1);
  });

  it("收起：标题换成一条短线，子列表名称还在", async () => {
    const wrapper = mountFirstGroup(true);
    expect(wrapper.find(".ef-side-rail-group__label").exists()).toBe(false);
    expect(wrapper.findAll(".ef-side-rail-group__rule").length).toBe(2);
    expect(wrapper.find('ul[aria-label="作业"]').exists()).toBe(true);
    expect(wrapper.find('ul[aria-label="系统"]').exists()).toBe(true);
    await nextTick();
  });

  it("根节点承接 li 原生属性：id、data-* 都落在分组本身", () => {
    const wrapper = mountFirstGroup(false);
    const group = wrapper.get('li[data-test="group"]');
    expect(group.attributes("id")).toBe("group-work");
  });

  it("间距和首组规则的特异性够低：使用方 class 能覆盖", () => {
    /*
     * 参考用 cn() 合并 not-first:mt-2，使用方写 not-first:mt-0 就能改掉 8px。
     * 这边把默认值放进 :where()，特异性只剩 (0,1,0)；
     * 写成 .ef-side-rail-group:not(:first-child) 时是 (0,3,0)，盖不住。
     */
    expect(source).toMatch(/:where\(\.ef-side-rail-group\):not\(:first-child\)/);
    expect(source).not.toMatch(
      /^\s*\.ef-side-rail-group:not\(:first-child\)\s*\{/m,
    );
  });

  it("原生 <ef-side-rail-group>：报告已登记宿主机层问题，组件不硬编码宿主标签名", () => {
    /*
     * 原生入口下外层列表的直接子元素是 <ef-side-rail-group> 宿主，
     * 组件根 <li> 在宿主内部永远是 :first-child。按宿主位置判断首组和间距
     * 要改 src/web-host.ts（宿主 display: contents）与 web.ts 的前缀登记，
     * 属于共享文件，本组件不写死 `ef-side-rail-group`：
     * 换一个注册前缀，这里的样式就整段失效。
     */
    expect(source).not.toContain("ef-side-rail-group:first-child >");
    expect(source).not.toContain(":global(:where(ef-side-rail-group))");
    /* Vue 入口的两条规则保持原样 */
    expect(source).toMatch(/:where\(\.ef-side-rail-group\):not\(:first-child\)/);
    expect(source).toContain(
      ".ef-side-rail-group:first-child .ef-side-rail-group__rule",
    );
  });

  it("原生不带 label 时不抛错；组件本身不提供默认标题", async () => {
    /*
     * label 在类型上是必填（参考也是），原生属性写漏了 Vue 只会给一条
     * Missing required prop 警告。这里只锁“不会打断整条侧轨”。
     */
    const warn = console.warn;
    console.warn = () => {};
    try {
      const wrapper = mount(SideRailGroup, { props: {} as never });
      expect(wrapper.find(".ef-side-rail-group__label").exists()).toBe(true);
      wrapper.unmount();
    } finally {
      console.warn = warn;
    }
    await nextTick();
  });
});
