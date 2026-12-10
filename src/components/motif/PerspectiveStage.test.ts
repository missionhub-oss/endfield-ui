/*
 * PerspectiveStage 的行为测试：五面结构、铭文插槽、透视参数与大气层开关。
 */
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import PerspectiveStage from "./PerspectiveStage.vue";

describe("PerspectiveStage", () => {
  it("渲染五面透视结构、左右编号与地板印记", () => {
    const wrapper = mount(PerspectiveStage, {
      props: {
        leftCode: "WEST // 01",
        rightCode: "EAST // 04",
        motto: "持续精进",
        perspective: 820,
        originY: "42%",
      },
      slots: {
        default: "<div class=\"focal\">主墙内容</div>",
        overlay: "<div class=\"hud\">浮层</div>",
      },
    });
    expect(wrapper.get(".ef-perspective-stage__backwall .focal").text()).toBe("主墙内容");
    expect(wrapper.get(".ef-perspective-stage__overlay .hud").text()).toBe("浮层");
    expect(wrapper.get(".ef-perspective-stage__wall-left").text()).toContain("WEST // 01");
    expect(wrapper.get(".ef-perspective-stage__wall-right").text()).toContain("EAST // 04");
    expect(wrapper.get(".ef-perspective-stage__motto").text()).toBe("持续精进");
    const viewport = wrapper.get(".ef-perspective-stage__viewport");
    expect(viewport.attributes("style")).toContain("perspective: 820px");
  });

  it("支持关闭大气层与底边斜纹", () => {
    const wrapper = mount(PerspectiveStage, {
      props: {
        atmosphere: false,
        hatch: false,
      },
    });
    expect(wrapper.find(".ef-perspective-stage__atmosphere").exists()).toBe(false);
    expect(wrapper.find(".ef-perspective-stage__hatch").exists()).toBe(false);
  });
});
