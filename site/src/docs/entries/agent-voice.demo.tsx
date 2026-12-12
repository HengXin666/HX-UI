import * as React from "react";
import { ChevronDown, Plus } from "lucide-react";
import { PromptInput, VoiceButton, VoiceWave, useMicLevel, type VoiceState, type VoiceWaveProps } from "@/agent";
import { cn } from "@/lib/utils";
import type { DemoProps } from "../types";
import { VOICE_DEMO_PALETTES } from "./agent-voice";

type Look = Pick<VoiceWaveProps, "palette" | "speed" | "intensity" | "density" | "spread">;

const ASK = "Set a timer for ten minutes and remind me to water the plants";
const REPLY = "Timer set for 10:00. I'll remind you to water the plants when it rings.";
const WORD_MS = 330;
const THINK_MS = 1800;

/** One voice session: idle, listening while words arrive, thinking, then the reply */
function useSession(forced: VoiceState | null, mic: boolean) {
  const [state, setState] = React.useState<VoiceState>(forced ?? "listening");
  const [words, setWords] = React.useState(0);
  const [replied, setReplied] = React.useState(false);
  const now = forced ?? state;
  const total = ASK.split(" ").length;
  React.useEffect(() => {
    if (forced) setWords(forced === "idle" ? 0 : forced === "thinking" ? total : 7);
  }, [forced, total]);
  React.useEffect(() => {
    if (forced || now !== "listening" || mic) return;
    if (words >= total) {
      const id = setTimeout(() => setState("thinking"), 500);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setWords((n) => n + 1), WORD_MS + (words % 3) * 70);
    return () => clearTimeout(id);
  }, [forced, now, words, total, mic]);
  React.useEffect(() => {
    if (forced || now !== "thinking") return;
    const id = setTimeout(() => { setReplied(true); setState("idle"); }, THINK_MS);
    return () => clearTimeout(id);
  }, [forced, now]);
  const toggle = (on: boolean) => {
    if (forced) return;
    if (on) { setWords(0); setReplied(false); setState("listening"); }
    else setState(mic && now === "listening" && words > 0 ? "thinking" : "idle");
  };
  return { state: now, words, total, replied: replied && now === "idle", toggle };
}

const ROUND_SM = "size-9 border-white/[0.08] bg-white/[0.06] text-white/80 hover:bg-white/[0.11] [&_svg]:size-4";
const ROUND = "size-[54px] border-white/[0.08] bg-white/[0.06] text-white/85 hover:bg-white/[0.11] [&_svg]:size-[22px]";

function Transcript({ words, state, replied }: { words: number; state: VoiceState; replied: boolean }) {
  const list = ASK.split(" ");
  if (replied) return <p className="text-white/90">{REPLY}</p>;
  if (state === "idle" || words === 0) return <p className="text-white/45">How can I help you?</p>;
  return (
    <p className="text-white/95" aria-live="polite">
      {list.slice(0, words).join(" ")}
      {state === "listening" && words < list.length && <span className="text-white/30"> {list[words]}</span>}
    </p>
  );
}

function Assistant({ look, forced, mic }: { look: Look; forced: VoiceState | null; mic: boolean }) {
  const s = useSession(forced, mic);
  const [muted, setMuted] = React.useState(false);
  const live = useMicLevel(mic && s.state === "listening" && !muted);
  const level = mic ? (muted ? 0 : live.level ?? 0) : undefined;
  const hint = s.state === "listening" ? "Listening..." : s.state === "thinking" ? "Thinking..." : "Ask me anything...";
  const voice = (cls: string) => (
    <VoiceButton listening={s.state !== "idle"} onListeningChange={s.toggle} muted={muted} onMutedChange={setMuted} buttonClassName={cls} />
  );
  return (
    <div className="dark flex size-full flex-col items-center justify-center gap-11 overflow-hidden bg-[oklch(0.1_0_0)] px-4 py-8 text-white">
      <VoiceWave
        {...look}
        state={s.state}
        level={level}
        spread={look.spread ?? 56}
        className="flex min-h-[208px] w-full max-w-[362px] flex-col items-center justify-between rounded-b-[52px] rounded-t-[22px] bg-[oklch(0.235_0_0)] px-5 pt-9 pb-7 text-center text-[17px] leading-snug shadow-[0_30px_80px_-24px_black]"
      >
        <Transcript words={s.words} state={s.state} replied={s.replied} />
        <div className="flex w-full items-center justify-between">
          <span className="inline-flex h-9 items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.06] px-3.5 text-[13px] text-white/75">
            Agent <ChevronDown aria-hidden className="size-3.5" />
          </span>
          {voice(ROUND_SM)}
        </div>
      </VoiceWave>
      <VoiceWave
        {...look}
        state={s.state}
        level={level}
        className="flex w-full max-w-[571px] flex-col gap-9 rounded-[26px] border border-white/[0.06] bg-[oklch(0.235_0_0)] px-[18px] pt-6 pb-4 shadow-[0_30px_80px_-20px_black] max-[420px]:gap-7"
      >
        <p className={cn("text-[20px] text-white/35 transition-opacity", s.state !== "idle" && "text-white/30")}>{hint}</p>
        <div className="flex items-center gap-3">
          <button type="button" aria-label="Attach a photo or file" className={cn("grid place-items-center rounded-full border transition-colors", ROUND)}>
            <Plus aria-hidden />
          </button>
          <span className="flex-1" />
          {voice(ROUND)}
        </div>
      </VoiceWave>
      {mic && live.error && <p className="text-[13px] text-white/50">Microphone is blocked, so the wave stays still. Allow it in the address bar.</p>}
    </div>
  );
}

/** The agent composer itself: PromptInput's own voice button, wave and placeholders */
function Prompt({ look, forced, mic }: { look: Look; forced: VoiceState | null; mic: boolean }) {
  const s = useSession(forced, mic);
  const [sent, setSent] = React.useState<string[]>([]);
  const [typed, setTyped] = React.useState("");
  const draft = s.state === "idle" ? typed : ASK.split(" ").slice(0, s.words).join(" ");
  return (
    <div className="flex size-full flex-col justify-end gap-3 bg-background px-4 py-6">
      <ul className="flex flex-1 flex-col justify-end gap-2 text-[14px]">
        <li className="max-w-[80%] self-start rounded-2xl bg-muted px-3.5 py-2">Morning. Your standup moved to 10:30, and the plants were last watered on Sunday.</li>
        {sent.map((m, i) => <li key={i} className="max-w-[80%] self-end rounded-2xl bg-foreground px-3.5 py-2 text-background">{m}</li>)}
        {s.replied && <li className="max-w-[80%] self-start rounded-2xl bg-muted px-3.5 py-2">{REPLY}</li>}
      </ul>
      <div className="mx-auto w-full max-w-[640px]">
        <PromptInput
          value={draft}
          onValueChange={setTyped}
          placeholder="Ask me anything..."
          voice={{ ...look, state: s.state, onStateChange: (v) => s.toggle(v !== "idle"), mic, listeningPlaceholder: "Listening...", thinkingPlaceholder: "Thinking..." }}
          onSubmit={(text) => text.trim() && (setSent((l) => [...l, text.trim()]), setTyped(""))}
        />
      </div>
    </div>
  );
}

export default function AgentVoiceDemo({ values: v }: DemoProps) {
  const look: Look = {
    palette: VOICE_DEMO_PALETTES[String(v.palette)]?.value,
    speed: Number(v.speed),
    intensity: Number(v.intensity),
    density: Number(v.density),
    spread: Number(v.spread) > 0 ? Number(v.spread) : undefined,
  };
  const forced = v.state === "auto" ? null : (v.state as VoiceState);
  const mic = v.source === "mic";
  const Scene = v.scene === "prompt" ? Prompt : Assistant;
  return <Scene key={`${v.scene}-${v.state}-${v.source}`} look={look} forced={forced} mic={mic} />;
}
