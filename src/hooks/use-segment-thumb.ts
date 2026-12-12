"use client";

import * as React from "react";

const ACTIVE = ':scope > [data-state="on"], :scope > [data-state="active"]';

/**
 * 分段控件的滑块位置: 把选中项相对容器内边缘的位置写成 --hx-thumb-x / -y / -w / -h, 有选中项时给容器 data-thumb.
 * 默认皮肤不读这些; quiet 皮肤 (quiet.css) 用容器的 ::before 画滑块. 不加 DOM 节点, first: / last: 这类选择器不受影响.
 * data-thumb 先是 "init", 下一帧才是 "ready", 首次定位不带过渡.
 */
export function useSegmentThumb<T extends HTMLElement>(enabled: boolean, ref?: React.Ref<T>): React.RefCallback<T> {
  const [el, setEl] = React.useState<T | null>(null);
  const outer = React.useRef(ref);
  outer.current = ref;

  React.useEffect(() => {
    if (!el || !enabled) return;
    let frame = 0;
    const place = () => {
      const item = el.querySelector<HTMLElement>(ACTIVE);
      if (!item) {
        el.removeAttribute("data-thumb");
        return;
      }
      const box = el.getBoundingClientRect();
      const r = item.getBoundingClientRect();
      el.style.setProperty("--hx-thumb-x", `${r.left - box.left - el.clientLeft}px`);
      el.style.setProperty("--hx-thumb-y", `${r.top - box.top - el.clientTop}px`);
      el.style.setProperty("--hx-thumb-w", `${r.width}px`);
      el.style.setProperty("--hx-thumb-h", `${r.height}px`);
      if (!el.dataset.thumb) {
        el.dataset.thumb = "init";
        frame = requestAnimationFrame(() => el.dataset.thumb && (el.dataset.thumb = "ready"));
      }
    };
    place();
    const mo = new MutationObserver(place);
    mo.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-state"] });
    const ro = new ResizeObserver(place);
    ro.observe(el);
    for (const c of el.children) ro.observe(c);
    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
      ro.disconnect();
      el.removeAttribute("data-thumb");
    };
  }, [el, enabled]);

  return React.useCallback((node: T | null) => {
    setEl(node);
    const r = outer.current;
    if (typeof r === "function") r(node);
    else if (r) r.current = node;
  }, []);
}
