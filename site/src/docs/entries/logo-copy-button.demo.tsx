import { useState, type CSSProperties } from "react";
import { Check } from "lucide-react";
import { AgentClientIcon } from "@/agent/client-icon";
import {
  LogoCopyButton,
  type LogoCopyTrigger,
} from "@/interactions/logo-copy-button";
import type { SpectrumPalette } from "@/effects/spectrum-palette";
import { cn } from "@/lib/utils";
import type { DemoProps } from "../types";
import { LOGO_COPY_PALETTES } from "./logo-copy-button";

const AGENTS = [
  {
    label: "Claude Code",
    icon: <AgentClientIcon client="claude" tone="brand" />,
  },
  { label: "Cursor", icon: <AgentClientIcon client="cursor" /> },
  { label: "Codex", icon: <AgentClientIcon client="codex" /> },
];

const PROMPT = `Add Stripe Checkout to this Next.js app.
1. Create /api/checkout that opens a Checkout Session for the Pro plan ($12/month).
2. Handle checkout.session.completed in /api/webhooks/stripe and mark the user as Pro.
3. Read STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET from the environment.`;

/* the light scene stays light inside a dark docs shell: the light theme tokens, and ink keeps lighten */
const LIGHT = {
  "--background": "oklch(0.995 0 0)",
  "--foreground": "oklch(0.17 0.005 270)",
  "--card": "oklch(1 0 0)",
  "--muted": "oklch(0.967 0.002 270)",
  "--muted-foreground": "oklch(0.52 0.012 270)",
  "--success": "oklch(0.63 0.16 152)",
  "--hx-sp-ink-blend": "lighten",
  colorScheme: "light",
} as CSSProperties;

/** Docs page for a payments SDK: the copy-to-agent control sits under the step it hands off */
export default function LogoCopyButtonDemo({ values: v, onEvent }: DemoProps) {
  const [copies, setCopies] = useState(0);
  const dark = v.theme === "dark";
  return (
    <div
      className={cn(
        "grid size-full place-items-center px-5 py-8",
        dark
          ? "dark bg-[oklch(0.16_0.004_270)] text-foreground"
          : "bg-background text-foreground",
      )}
      style={dark ? undefined : LIGHT}
    >
      <div className="flex w-full max-w-[460px] flex-col items-center gap-5 text-center">
        <div className="space-y-1.5">
          <p className="text-[12px] font-medium tracking-wide text-muted-foreground uppercase">
            Step 2 · Accept payments
          </p>
          <h3 className="text-[19px] leading-6 font-semibold">
            Let your agent wire up Checkout
          </h3>
          <p className="text-[13px] leading-5 text-muted-foreground">
            One prompt adds the session route, the webhook and the env vars.
            Paste it into your coding agent.
          </p>
        </div>
        <LogoCopyButton
          logos={AGENTS}
          value={PROMPT}
          aria-label="Copy prompt for Claude Code, Cursor or Codex"
          trigger={v.trigger as LogoCopyTrigger}
          palette={
            LOGO_COPY_PALETTES[String(v.palette)]?.value as
              SpectrumPalette | undefined
          }
          speed={Number(v.speed)}
          intensity={Number(v.intensity)}
          size={Number(v.size)}
          origin={Number(v.origin)}
          ink={Boolean(v.ink)}
          onCopy={() => {
            setCopies((n) => n + 1);
            onEvent?.("Prompt copied");
          }}
        />
        <p className="flex h-4 items-center gap-1.5 text-[12px] text-muted-foreground">
          {copies > 0 ? (
            <>
              <Check
                className="size-3.5 text-[color:var(--success)]"
                strokeWidth={2.5}
              />
              Copied {copies === 1 ? "once" : `${copies} times`}, paste it into
              your agent
            </>
          ) : (
            "Works with Claude Code, Cursor and Codex"
          )}
        </p>
      </div>
    </div>
  );
}
