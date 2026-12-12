"use client";
/**
 * Voice input for a composer: VoiceWave lights a dot skyline on the surface's bottom edge from a level or a live MediaStream,
 * VoiceButton splits the voice button into mic + stop, useMicLevel opens the microphone and reports its loudness.
 */
import * as React from "react";
import { AudioLines, Mic, MicOff, X } from "lucide-react";
import { Spectrum, type SpectrumProps } from "@/effects/spectrum";
import { cn } from "@/lib/utils";
import "./agent.css";

export type VoiceState = "idle" | "listening" | "thinking";

/* orange, red, pink, violet, blue, cyan, mint; each overridable on any ancestor */
const VOICE_COLORS = [1, 2, 3, 4, 5, 6, 7].map((n) => `var(--hx-voice-${n})`);

/** Smoothed RMS loudness 0..1 of a stream; null without one. Updates at most ~30 times a second */
export function useAudioLevel(stream: MediaStream | null | undefined, gain = 5): number | null {
  const [level, setLevel] = React.useState<number | null>(null);
  React.useEffect(() => {
    if (!stream || typeof AudioContext === "undefined") return setLevel(null);
    const ctx = new AudioContext();
    const an = ctx.createAnalyser();
    an.fftSize = 512;
    const src = ctx.createMediaStreamSource(stream);
    src.connect(an);
    const buf = new Uint8Array(an.fftSize);
    let raf = 0;
    let last = 0;
    let shown = -1;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < 33) return;
      last = now;
      an.getByteTimeDomainData(buf);
      let sum = 0;
      for (const b of buf) sum += ((b - 128) / 128) ** 2;
      const v = Math.min(1, Math.sqrt(sum / buf.length) * gain);
      if (Math.abs(v - shown) > 0.008) setLevel((shown = v));
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      src.disconnect();
      void ctx.close();
    };
  }, [stream, gain]);
  return level;
}

export interface MicLevel {
  /** 0..1 loudness, null while off, opening or blocked */
  level: number | null;
  stream: MediaStream | null;
  /** Permission denied or no device */
  error: Error | null;
}

/** Opens the microphone while on is true and closes it when it turns false or the component unmounts */
export function useMicLevel(on: boolean, gain = 5): MicLevel {
  const [stream, setStream] = React.useState<MediaStream | null>(null);
  const [error, setError] = React.useState<Error | null>(null);
  React.useEffect(() => {
    if (!on) return setStream(null);
    let alive = true;
    let got: MediaStream | null = null;
    setError(null);
    const md = typeof navigator !== "undefined" ? navigator.mediaDevices : undefined;
    if (!md?.getUserMedia) {
      setError(new Error("Microphone is not available here"));
      return;
    }
    md.getUserMedia({ audio: true }).then(
      (s) => {
        got = s;
        if (alive) setStream(s);
        else s.getTracks().forEach((t) => t.stop());
      },
      (e: unknown) => alive && setError(e instanceof Error ? e : new Error(String(e))),
    );
    return () => {
      alive = false;
      got?.getTracks().forEach((t) => t.stop());
      setStream(null);
    };
  }, [on]);
  return { level: useAudioLevel(stream, gain), stream, error };
}

export interface VoiceWaveProps extends Omit<SpectrumProps, "mode" | "shape" | "trigger" | "value" | "play" | "scan" | "exit" | "ink" | "split" | "reach" | "width" | "onPeak"> {
  /** idle hides the dots (they streak off toward origin); listening follows the level; thinking sweeps a packet along the edge */
  state?: VoiceState;
  /** 0..1 loudness; wins over stream. With neither, listening plays a speech-like rhythm */
  level?: number | null;
  /** Live audio (getUserMedia, WebRTC); its loudness drives the wave when level is not given */
  stream?: MediaStream | null;
  /** Gain on the stream loudness */
  gain?: number;
}

/** The glowing surface: put the composer inside; corners and background go on className, the dots are clipped by them */
export function VoiceWave({ state = "listening", level, stream, gain = 5, palette = VOICE_COLORS, spread = 42, className, ...rest }: VoiceWaveProps) {
  const heard = useAudioLevel(level == null ? stream : null, gain);
  const v = level ?? heard;
  return (
    <Spectrum
      {...rest}
      mode="band"
      shape="dots"
      trigger={v == null ? "always" : "value"}
      value={v ?? 0}
      scan={state === "thinking"}
      exit={state === "idle"}
      palette={palette}
      spread={spread}
      data-voice={state}
      className={cn("hx-voice-wave", className)}
    />
  );
}

export interface VoiceButtonProps {
  /** Off shows one voice button; on splits it into mic (mute) and stop */
  listening: boolean;
  onListeningChange: (on: boolean) => void;
  muted?: boolean;
  onMutedChange?: (muted: boolean) => void;
  labels?: { start?: string; stop?: string; mute?: string; unmute?: string };
  /** Classes for each round button */
  buttonClassName?: string;
  className?: string;
}

const ROUND =
  "grid size-11 place-items-center rounded-full border border-border bg-muted/70 text-foreground/85 outline-none transition-[background-color,transform,opacity] duration-200 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring active:scale-95 [&_svg]:size-[18px] [touch-action:manipulation]";

/** Voice button that splits into mic + stop while listening; the mic slides out from under the stop button */
export function VoiceButton({ listening, onListeningChange, muted = false, onMutedChange, labels, buttonClassName, className }: VoiceButtonProps) {
  const l = { start: "Start voice input", stop: "Stop voice input", mute: "Mute microphone", unmute: "Unmute microphone", ...labels };
  return (
    <div data-slot="voice-button" data-state={listening ? "on" : "off"} className={cn("hx-voice-btns", className)}>
      <button
        type="button"
        className={cn(ROUND, "hx-voice-mic", buttonClassName)}
        aria-label={muted ? l.unmute : l.mute}
        aria-pressed={muted}
        aria-hidden={!listening}
        tabIndex={listening ? 0 : -1}
        onClick={() => onMutedChange?.(!muted)}
      >
        {muted ? <MicOff aria-hidden /> : <Mic aria-hidden />}
      </button>
      <button type="button" className={cn(ROUND, "hx-voice-main", buttonClassName)} aria-label={listening ? l.stop : l.start} onClick={() => onListeningChange(!listening)}>
        <AudioLines aria-hidden className="hx-voice-icon" data-icon="voice" />
        <X aria-hidden className="hx-voice-icon" data-icon="stop" />
      </button>
    </div>
  );
}
