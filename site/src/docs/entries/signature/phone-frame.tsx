import * as React from "react";
import { cn } from "@/lib/utils";

export const PHONE = { width: 390, height: 844 };

/** 390 x 844 的手机框, 等比缩放到父元素里 (只缩小不放大) */
export function PhoneFrame({ children, className, max = 1 }: { children: React.ReactNode; className?: string; max?: number }) {
  const host = React.useRef<HTMLDivElement>(null);
  const [scale, setScale] = React.useState(1);
  React.useLayoutEffect(() => {
    const el = host.current;
    if (!el) return;
    const fit = () => setScale(Math.max(0.2, Math.min(max, (el.clientWidth - 16) / PHONE.width, (el.clientHeight - 16) / PHONE.height)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [max]);
  return (
    <div ref={host} className={cn("grid size-full place-items-center overflow-clip", className)}>
      <div style={{ width: PHONE.width * scale, height: PHONE.height * scale }}>
        <div
          data-phone
          className="overflow-clip rounded-[55px] shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_30px_60px_-30px_rgb(0_0_0/0.25)]"
          style={{ width: PHONE.width, height: PHONE.height, transform: `scale(${scale})`, transformOrigin: "0 0" }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
