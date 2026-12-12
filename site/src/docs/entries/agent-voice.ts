import type { DocEntry } from "../types";

export const VOICE_DEMO_PALETTES: Record<string, { label: string; value?: string[] | "rainbow" }> = {
  voice: { label: "语音" },
  rainbow: { label: "彩虹", value: "rainbow" },
  brand: { label: "品牌", value: ["var(--brand)", "var(--chart-2)", "var(--chart-4)", "var(--chart-5)"] },
  ice: { label: "冰蓝", value: ["var(--spectrum-5)", "var(--spectrum-6)", "oklch(0.95 0.03 230)", "var(--spectrum-5)"] },
  ember: { label: "余烬", value: ["var(--spectrum-1)", "var(--spectrum-2)", "var(--spectrum-3)", "var(--spectrum-2)"] },
};

const D = { scene: "assistant", state: "auto", source: "rhythm", palette: "voice", speed: 1, intensity: 1, density: 2.7, spread: 0 };

export const agentVoice: DocEntry = {
  slug: "voice",
  name: "VoiceWave",
  en: "VoiceWave / VoiceButton",
  title: "语音输入",
  section: "ui",
  group: "Agent",
  sub: "会话",
  description:
    "语音输入时贴着输入框底边亮起的点阵：细小的方格像一块 LED 屏，没声音时只剩一排暗格，说话时中间隆起一座发光的小山，越往上越稀、越亮越白，下面晕开一层同色的光。指针或手指按住时，亮格会从小山里一路飞向指尖。点语音键时亮格从按钮那边拖着光尾飞进来，关掉时又甩着尾巴飞回去；思考中变成一团沿底边来回扫的光。电平可以直接给 0–1 的数值，也可以给一条 MediaStream（麦克风、通话），组件自己算响度。语音键按下后一分为二：麦克风从停止键底下滑出来。颜色走 --hx-voice-1..7，默认取 --spectrum-* 令牌。",
  file: "src/agent/voice.tsx",
  importFrom: "@hx/ui/agent",
  demo: () => import("./agent-voice.demo"),
  source: () => import("@/agent/voice.tsx?raw").then((m) => m.default),
  bleed: true,
  stageHeight: 560,
  remountOnChange: false,
  defaults: D,
  componentDefaults: { palette: "voice", speed: 1, intensity: 1, density: 2.7, spread: 0 },
  demoOnly: ["scene", "state", "source"],
  presets: [
    { label: "语音助手", values: D },
    { label: "思考中", values: { ...D, state: "thinking" } },
    { label: "真麦克风", values: { ...D, source: "mic", state: "listening" } },
    { label: "大颗粒", values: { ...D, state: "listening", density: 4.5, spread: 48, intensity: 1.3 } },
    { label: "冰蓝慢速", values: { ...D, state: "listening", palette: "ice", speed: 0.5 } },
    { label: "输入框里", values: { ...D, scene: "prompt", palette: "brand" } },
  ],
  controls: [
    { type: "select", key: "scene", label: "场景", options: [{ value: "assistant", label: "语音助手卡片" }, { value: "prompt", label: "PromptInput 里" }] },
    { type: "select", key: "state", label: "状态", options: [{ value: "auto", label: "点语音键" }, { value: "idle", label: "idle" }, { value: "listening", label: "listening" }, { value: "thinking", label: "thinking" }] },
    { type: "select", key: "source", label: "电平", options: [{ value: "rhythm", label: "说话节奏" }, { value: "mic", label: "麦克风" }] },
    { type: "select", key: "palette", label: "配色", options: Object.entries(VOICE_DEMO_PALETTES).map(([value, p]) => ({ value, label: p.label })) },
    { type: "number", key: "speed", label: "速度", min: 0.25, max: 3, step: 0.05 },
    { type: "number", key: "intensity", label: "强度", min: 0, max: 2, step: 0.05 },
    { type: "number", key: "density", label: "格子", min: 1.5, max: 8, step: 0.1, unit: "px" },
    { type: "number", key: "spread", label: "高度", min: 0, max: 90, step: 1, unit: "px" },
  ],
  usage: (v) => {
    const pal = VOICE_DEMO_PALETTES[String(v.palette)]?.value;
    const q: string[] = [];
    if (pal) q.push(`palette: ${typeof pal === "string" ? `"${pal}"` : `[${pal.map((c) => `"${c}"`).join(", ")}]`}`);
    if (v.speed !== 1) q.push(`speed: ${v.speed}`);
    if (v.intensity !== 1) q.push(`intensity: ${v.intensity}`);
    if (v.density !== 3) q.push(`density: ${v.density}`);
    if (Number(v.spread) > 0) q.push(`spread: ${v.spread}`);
    const look = q.length ? ", " + q.join(", ") : "";
    return `import { PromptInput, VoiceButton, VoiceWave, useMicLevel, type VoiceState } from "@hx/ui/agent";

/* 1. Agent 输入框自带语音: 框空着时右下是语音键, 按下开麦克风, 底边点阵随音量起伏 */
<PromptInput onSubmit={send} voice />

/* 2. 接自己的语音识别: 受控状态, 转写写进 value, 说完切 thinking, 出结果后发出 */
const [state, setState] = useState<VoiceState>("idle");
<PromptInput
  value={draft}
  onValueChange={setDraft}
  onSubmit={send}
  voice={{ state, onStateChange: setState${look} }}
/>

/* 3. 任意表面: VoiceWave 是发光的底, VoiceButton 是会一分为二的语音键 */
export function VoiceCard() {
  const [state, setState] = useState<VoiceState>("idle");
  const [muted, setMuted] = useState(false);
  const mic = useMicLevel(state === "listening" && !muted);   // 或 <VoiceWave stream={callStream} />
  return (
    <VoiceWave state={state} level={muted ? 0 : mic.level} className="rounded-[26px] bg-card p-5">
      <p>{state === "listening" ? "Listening..." : state === "thinking" ? "Thinking..." : "Ask me anything..."}</p>
      <VoiceButton listening={state !== "idle"} onListeningChange={(on) => setState(on ? "listening" : "idle")} muted={muted} onMutedChange={setMuted} />
    </VoiceWave>
  );
}

/* CSS: recolor every VoiceWave under a node */
.support { --hx-voice-1: var(--brand); --hx-voice-4: var(--chart-2); }`;
  },
  props: [
    { name: "PromptInput.voice", type: "boolean | { state?, onStateChange?, level?, stream?, mic?, listeningPlaceholder?, thinkingPlaceholder?, labels?, palette?, speed?, intensity?, density?, spread?, gain? }", description: "Agent 输入框自带的语音：框空着时发送键换成语音键，按下一分为二（麦克风 + 停止），占位字变「聆听中…」，底边亮起点阵；没给 level / stream 时自己开麦克风（mic: false 则按说话节奏起伏）。state 不给时语音键自己管，给了就受控，说完由使用方切 thinking。Esc 结束语音。" },
    { name: "VoiceWave.state", type: '"idle" | "listening" | "thinking"', default: '"listening"', description: "idle 亮格甩着光尾飞向 origin 后隐藏，再切回来时从那里飞进来；listening 跟随电平隆起；thinking 一团光沿底边来回扫（约 2.4 s 一趟）。" },
    { name: "VoiceWave.level", type: "number | null", description: "0–1 响度，优先于 stream。两者都没有时 listening 按说话节奏自己起伏。" },
    { name: "VoiceWave.stream / gain", type: "MediaStream / number", default: "— / 5", description: "直接给音频流（麦克风、WebRTC 通话），组件用 AnalyserNode 算 RMS 响度并乘以 gain。" },
    { name: "VoiceWave.palette", type: '"rainbow" | "aurora" | "prism" | string[]', default: "--hx-voice-1..7", description: "沿横向取色，随时间慢慢漂移；可传任意 CSS 颜色或令牌。" },
    { name: "VoiceWave.speed / intensity", type: "number", default: "1 / 1", description: "时间倍数（色漂、扫动、进出场）；亮度与辉光倍数 0–2。" },
    { name: "VoiceWave.density / spread", type: "number", default: "2.7 / 34", description: "格子边长 px（间距是格子的 0.4）；小山最高多少 px。" },
    { name: "VoiceWave.origin", type: "string", default: '"92% 100%"', description: "亮格飞进飞出的位置（CSS 位置，取横向），一般对准语音键。" },
    { name: "VoiceButton", type: "{ listening, onListeningChange, muted?, onMutedChange?, labels? }", description: "关时一个语音键；开时一分为二，麦克风（静音开关）从停止键底下弹出到左边。触屏同样可用，没有只靠悬停的操作。" },
    { name: "useMicLevel(on, gain?)", type: "{ level, stream, error }", description: "on 为 true 时申请麦克风，关掉或卸载时释放；level 约 30 次/秒更新。useAudioLevel(stream) 只算已有流的响度。" },
    { name: "--hx-voice-1..7", type: "CSS 变量", default: "橙 红 粉 紫 蓝 青 薄荷", description: "默认色序，取自 --spectrum-* 令牌，可在任意祖先上覆盖。" },
  ],
};
