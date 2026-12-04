import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import Field from "./Field.vue";
import Input from "./Input.vue";

describe("Input", () => {
  it("v-model 双向绑定", async () => {
    const wrapper = mount(Input, { props: { modelValue: "" } });
    const input = wrapper.find("input");
    await input.setValue("SEVENTH");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["SEVENTH"]);
  });

  it("错误态输出 aria-invalid 并显示菱形图标", () => {
    const wrapper = mount(Input, { props: { invalid: true } });
    expect(wrapper.find("input").attributes("aria-invalid")).toBe("true");
    expect(wrapper.find(".ef-input__invalid").exists()).toBe(true);
  });

  it("放进 Field 时继承 id 与 aria-describedby", () => {
    const wrapper = mount({
      components: { Field, Input },
      template: `<Field label="代号" help="说明"><Input /></Field>`,
    });
    const input = wrapper.find("input");
    expect(input.attributes("id")).toContain("-control");
    expect(input.attributes("aria-describedby")).toContain("-help");
  });
});
