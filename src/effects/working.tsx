"use client";
/**
 * "Agent 正在工作" 的文字效果: Agent 组件里所有进行中的标题都走 WorkingText, 宿主用 HxProvider effects.working 整件替换.
 */
import * as React from "react";
import { Glow } from "./glow";

export interface WorkingEffectProps {
  children: React.ReactNode;
  className?: string;
}

export interface HxEffects {
  /** 替换 "工作中" 文字效果; 不给时是 Glow look="ink" trigger="always" */
  working?: (props: WorkingEffectProps) => React.ReactNode;
}

const EffectsContext = React.createContext<HxEffects>({});

export interface HxProviderProps {
  effects?: HxEffects;
  children: React.ReactNode;
}

/** 库级设置; 嵌套时按键合并, 里层优先 */
export function HxProvider({ effects, children }: HxProviderProps) {
  const parent = React.useContext(EffectsContext);
  const value = React.useMemo(() => ({ ...parent, ...effects }), [parent, effects]);
  return <EffectsContext.Provider value={value}>{children}</EffectsContext.Provider>;
}

export function useHxEffects(): HxEffects {
  return React.useContext(EffectsContext);
}

export interface WorkingTextProps extends WorkingEffectProps {
  /** 是否在工作; false 时只渲染普通 span, 同一处文字在工作与静止之间切换不换结构 */
  active: boolean;
}

export function WorkingText({ active, className, children }: WorkingTextProps) {
  const { working } = useHxEffects();
  if (!active) return <span className={className}>{children}</span>;
  if (working) return <>{working({ children, className })}</>;
  return (
    <Glow look="ink" trigger="always" className={className}>
      {children}
    </Glow>
  );
}
