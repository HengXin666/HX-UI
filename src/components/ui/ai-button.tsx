"use client";
/**
 * AiButton: a dark pill for AI actions. Prism light drifts around its rim (Spectrum edge) while the sparkle and label stay still.
 */
import * as React from "react";
import { Spectrum, type SpectrumProps } from "@/effects/spectrum";
import { cn } from "@/lib/utils";

export type AiButtonSize = "sm" | "md" | "lg";

type LightProps = Pick<SpectrumProps, "trigger" | "play" | "value" | "palette" | "speed" | "intensity" | "spread" | "width" | "split">;

export interface AiButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "value">, LightProps {
  /** Leading icon; null hides it */
  icon?: React.ReactNode;
  size?: AiButtonSize;
  /** Working state: the light runs faster and brighter and the button reports aria-busy */
  busy?: boolean;
  /** Speed and brightness multiplier while hovered, pressed or focused; 1 keeps the light unchanged */
  boost?: number;
}

/* geometry at md matches the reference: 54px tall, 16px corners, 22 / 27 side padding, 17px semibold label */
const SIZES: Record<AiButtonSize, { box: string; icon: string; width: number }> = {
  sm: { box: "h-10 gap-2 rounded-[12px] pr-[18px] pl-[14px] text-[14px]", icon: "size-[15px]", width: 2.5 },
  md: { box: "h-[54px] gap-[9px] rounded-[16px] pr-[27px] pl-[22px] text-[17px]", icon: "size-[18px]", width: 3.25 },
  lg: { box: "h-16 gap-3 rounded-[20px] pr-8 pl-[26px] text-[20px]", icon: "size-[22px]", width: 4 },
};

/** Four-point sparkle with a small companion star */
export function AiSparkle({ className, ...rest }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="1 1 18 18" fill="currentColor" aria-hidden className={cn("shrink-0", className)} {...rest}>
      <path d="M8.6 3.2Q9.5 9.6 16 10.8Q9.5 12 8.6 18.4Q7.7 12 1.2 10.8Q7.7 9.6 8.6 3.2Z" />
      <path d="M15.9 1Q16.3 3.9 19 4.4Q16.3 4.9 15.9 7.8Q15.5 4.9 12.8 4.4Q15.5 3.9 15.9 1Z" />
    </svg>
  );
}

export function AiButton({
  icon, size = "md", busy = false, boost = 1.6, trigger = "always", play, value, palette, speed = 1, intensity = 1, spread, width, split,
  className, children, type = "button", disabled, onPointerEnter, onPointerLeave, onPointerDown, onPointerUp, onPointerCancel, onFocus, onBlur, ...rest
}: AiButtonProps) {
  const s = SIZES[size];
  const [hover, setHover] = React.useState(false);
  const [press, setPress] = React.useState(false);
  const [focus, setFocus] = React.useState(false);
  const engaged = !disabled && (hover || press || focus);
  const lift = busy ? Math.max(boost, 2) : engaged ? boost : 1;
  return (
    <Spectrum
      {...rest}
      as="button"
      type={type}
      disabled={disabled}
      aria-busy={busy || undefined}
      data-slot="ai-button"
      mode="edge"
      trigger={trigger}
      play={play}
      value={value}
      palette={palette}
      speed={speed * lift}
      intensity={disabled ? intensity * 0.35 : intensity * (1 + (lift - 1) * 0.3)}
      spread={spread}
      width={width ?? s.width}
      split={split}
      onPointerEnter={(e: React.PointerEvent<HTMLButtonElement>) => { if (e.pointerType === "mouse") setHover(true); onPointerEnter?.(e); }}
      onPointerLeave={(e: React.PointerEvent<HTMLButtonElement>) => { setHover(false); setPress(false); onPointerLeave?.(e); }}
      onPointerDown={(e: React.PointerEvent<HTMLButtonElement>) => { setPress(true); onPointerDown?.(e); }}
      onPointerUp={(e: React.PointerEvent<HTMLButtonElement>) => { setPress(false); onPointerUp?.(e); }}
      onPointerCancel={(e: React.PointerEvent<HTMLButtonElement>) => { setPress(false); onPointerCancel?.(e); }}
      onFocus={(e: React.FocusEvent<HTMLButtonElement>) => { setFocus(e.currentTarget.matches(":focus-visible")); onFocus?.(e); }}
      onBlur={(e: React.FocusEvent<HTMLButtonElement>) => { setFocus(false); onBlur?.(e); }}
      className={cn(
        "inline-flex shrink-0 items-center font-[650] whitespace-nowrap outline-none select-none [touch-action:manipulation]",
        "bg-[color:var(--hx-ai-face,color-mix(in_oklab,color-mix(in_oklab,var(--spectrum-7)_80%,var(--spectrum-6))_13%,black))] text-[color:var(--hx-ai-label,color-mix(in_oklab,var(--spectrum-7)_8%,oklch(0.91_0_0)))]",
        "transition-transform duration-150 ease-out active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none",
        "focus-visible:ring-2 focus-visible:ring-[color:var(--hx-ai-icon,color-mix(in_oklab,var(--spectrum-7)_34%,oklch(0.86_0_0)))] focus-visible:ring-offset-4 focus-visible:ring-offset-[color:var(--hx-ai-face,black)]",
        s.box,
        className,
      )}
    >
      {icon === undefined ? <AiSparkle className={cn(s.icon, "text-[color:var(--hx-ai-icon,color-mix(in_oklab,var(--spectrum-7)_34%,oklch(0.86_0_0)))]")} /> : icon}
      {children}
    </Spectrum>
  );
}
