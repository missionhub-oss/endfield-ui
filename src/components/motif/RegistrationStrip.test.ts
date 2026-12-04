/*
 * RegistrationStrip 的行为测试：三段色条、横竖朝向、rule 灰线，
 * 以及原生 div 属性的类型面、透传和演示标题字号。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import RegistrationStrip, {
  type RegistrationStripProps,
} from "./RegistrationStrip.vue";

/* vitest 配了 css:false，演示页字号直接读源码检查。 */
const demoSource = readFileSync(
  resolve(process.cwd(), "src/components/motif/RegistrationStrip.demo.vue"),
  "utf8",
);
const tokens = readFileSync(
  resolve(process.cwd(), "src/styles/_tokens.scss"),
  "utf8",
);

/*
 * 类型契约：公开 Props 保留原生 div 属性，以及 Vue 的 class / style / key / ref。
 * 这里只做编译期检查，不产生运行时断言。
 */
const propsContract: RegistrationStripProps = {
  orientation: "horizontal",
  rule: true,
  id: "registration-strip",
  class: "under-name__strip",
  style: { marginTop: "0.75rem" },
  key: "registration-strip",
  ref: "registration-strip",
  "aria-label": "登记色条",
  "data-testid": "registration-strip",
  onClick: () => {},
};
void propsContract;

describe("RegistrationStrip", () => {
  it("三段色条，整体对读屏隐藏", () => {
    const wrapper = mount(RegistrationStrip);
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    const segments = wrapper.findAll(".ef-registration-strip__segment");
    expect(segments).toHaveLength(3);
    expect(segments[0]!.classes()).toContain("ef-registration-strip__segment--magenta");
    expect(segments[1]!.classes()).toContain("ef-registration-strip__segment--cyan");
    expect(segments[2]!.classes()).toContain("ef-registration-strip__segment--yellow");
  });

  it("rule 在横条后面接一段灰线并撑满容器", () => {
    const wrapper = mount(RegistrationStrip, { props: { rule: true } });
    expect(wrapper.findAll(".ef-registration-strip__segment")).toHaveLength(3);
    expect(wrapper.find(".ef-registration-strip__rule").exists()).toBe(true);
    expect(wrapper.classes()).toContain("ef-registration-strip--rule");
  });

  it("竖条是三段叠放，没有灰线", () => {
    const wrapper = mount(RegistrationStrip, {
      props: { orientation: "vertical", rule: true },
    });
    expect(wrapper.attributes("data-orientation")).toBe("vertical");
    expect(wrapper.classes()).toContain("ef-registration-strip--vertical");
    expect(wrapper.findAll(".ef-registration-strip__segment")).toHaveLength(3);
    expect(wrapper.find(".ef-registration-strip__rule").exists()).toBe(false);
  });

  it("原生 div 属性、class/style 与事件透传到根节点", async () => {
    const onClick = vi.fn();
    const wrapper = mount(RegistrationStrip, {
      attrs: {
        id: "registration-strip",
        class: "under-name__strip",
        style: "margin-top: 0.75rem",
        "data-testid": "registration-strip",
        "aria-label": "登记色条",
        onClick,
      },
    });

    expect(wrapper.attributes("id")).toBe("registration-strip");
    expect(wrapper.attributes("data-testid")).toBe("registration-strip");
    expect(wrapper.attributes("aria-label")).toBe("登记色条");
    expect(wrapper.classes()).toContain("under-name__strip");
    expect(wrapper.attributes("style")).toContain("margin-top");
    expect(wrapper.attributes("aria-hidden")).toBe("true");

    await wrapper.trigger("click");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("演示标题用参考的 text-3xl（2.5rem），不是 1.875rem", () => {
    expect(demoSource).toContain(
      '<BracketTitle class="text-3xl">北区仓储站</BracketTitle>',
    );
    expect(demoSource).not.toContain("1.875rem");
    expect(tokens).toMatch(/--ef-text-3xl:\s*2\.5rem/);
  });
});
