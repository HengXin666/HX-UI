import * as React from "react";
import type { PromptVoice, VoiceState } from "@/agent";

/** What the user dictates in the docs conversation, arriving phrase by phrase like a live transcript */
const SPOKEN = ["顺便", "把 autosave", "的防抖间隔", "改成 800 毫秒,", "再跑一遍", "相关的测试"];
const PHRASE_MS = 520;
const SETTLE_MS = 650;
const THINK_MS = 1700;

/**
 * Scripted voice session for the docs chat: the voice button starts listening, the transcript fills the box,
 * then the composer thinks for a moment and sends it. The stop button cancels and clears the box.
 */
export function useVoiceScript(setDraft: (text: string) => void, send: (text: string) => void): PromptVoice {
  const [state, setState] = React.useState<VoiceState>("idle");
  const [n, setN] = React.useState(0);
  const text = SPOKEN.slice(0, n).join(" ");
  const latest = React.useRef({ setDraft, send, text });
  latest.current = { setDraft, send, text };

  React.useEffect(() => {
    if (state !== "listening") return;
    const done = n >= SPOKEN.length;
    const id = setTimeout(() => (done ? setState("thinking") : setN(n + 1)), done ? SETTLE_MS : PHRASE_MS + (n % 3) * 90);
    return () => clearTimeout(id);
  }, [state, n]);
  React.useEffect(() => {
    if (state === "listening") latest.current.setDraft(text);
  }, [state, text]);
  React.useEffect(() => {
    if (state !== "thinking") return;
    const id = setTimeout(() => {
      latest.current.send(latest.current.text);
      latest.current.setDraft("");
      setState("idle");
    }, THINK_MS);
    return () => clearTimeout(id);
  }, [state]);

  return {
    state,
    mic: false,
    onStateChange: (s) => {
      if (s === "listening") setN(0);
      if (s === "idle") latest.current.setDraft("");
      setState(s);
    },
  };
}
