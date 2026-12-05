/*
 * 原生自定义元素下 Carousel 的幻灯片桥。
 *
 * Vue 入口：Carousel 在渲染函数里读默认插槽的 vnode，直接认出每张
 * CarouselSlide（包括它的 title / description 属性）。
 * 原生入口：宿主子节点被 Vue CE 的 _parseSlots 摘进 _slots，vnode 里
 * 没有它们，renderSlides() 收不到任何一张。
 *
 * 桥的做法：宿主链上读 _slots.default 里的 <ef-carousel-slide> 元素，
 * 折成“元素 + 标题 + 说明”的记录；Carousel 在原生入口直接把元素
 * 放进轨道、把文字画进说明区。Vue 入口宿主为 null，一切照旧。
 */
import { computed, getCurrentInstance, type ComputedRef } from "vue";

/** 一张幻灯片在原生入口的最小信息。 */
export type HostCarouselSlide = {
  element: Element;
  title: string;
  description: string;
};

/* 已登记的 CarouselSlide 标签；web.ts 注册时同步进来 */
const slideTags = new Set<string>(["ef-carousel-slide"]);

/** 让桥认得当前前缀的 CarouselSlide 标签；由 web.ts 在注册前调用。 */
export function registerCarouselSlideTag(tag: string): void {
  slideTags.add(tag);
}

/** 原生入口的幻灯片：宿主 _slots.default 里的 ef-carousel-slide 元素。 */
export function useHostCarouselSlides(): ComputedRef<HostCarouselSlide[] | null> {
  const instance = getCurrentInstance() as
    | { isCE?: boolean; ce?: { _slots?: Record<string, Node[]> } | null }
    | null;
  const host = instance?.isCE ? instance.ce : null;
  if (!host) {
    return computed(() => null);
  }

  return computed(() => {
    const nodes = host._slots?.default ?? [];
    const slides: HostCarouselSlide[] = [];
    for (const node of nodes) {
      if (
        !(node instanceof Element) ||
        !slideTags.has(node.tagName.toLowerCase())
      ) {
        continue;
      }
      slides.push({
        element: node,
        title: node.getAttribute("title") ?? "",
        description: node.getAttribute("description") ?? "",
      });
    }
    return slides.length > 0 ? slides : null;
  });
}
