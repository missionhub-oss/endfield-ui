import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import TagPair from "./TagPair.vue";

describe("TagPair", () => {
  it("emphasis 时“名”用黄底", () => {
    const wrapper = mount(TagPair, {
      props: { name: "编号", value: "A-042", emphasis: true },
    });
    const tags = wrapper.findAll(".ef-tag");
    expect(tags).toHaveLength(2);
    expect(tags[0]!.classes()).toContain("ef-tag--accent");
    expect(tags[1]!.classes()).toContain("ef-tag--muted");
  });
});
