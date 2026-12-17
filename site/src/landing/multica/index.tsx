// Multica landing page at #/landing/multica: a recreation of the Multica workspace UI over an in-memory store
import "@fontsource-variable/inter";
import "./tokens.css";
import "./page.css";
import * as React from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";
import { CreateDialog } from "./create-dialog";
import { IssueScreen } from "./issue";
import { IssuesScreen } from "./issues";
import { Palette } from "./palette";
import { AutomationPanel, AutopilotScreen, AutopilotsScreen, ChatPanel, ChatScreen, DocsPanel, DocsScreen } from "./pages-misc";
import { AgentScreen, AgentsScreen, MembersScreen, RuntimesScreen, SkillsScreen, SquadsScreen, TeamPanel, UsageScreen } from "./pages-team";
import { InboxScreen, NotFound, ProjectScreen, ProjectsScreen, ViewsScreen } from "./pages-work";
import { PREFIX, go, useLoc, type Loc } from "./route";
import { prefsStyle, usePrefs } from "./prefs";
import { SettingsPanel, SettingsScreen } from "./settings";
import { BottomBar, ChatLauncher, Rail, ShellCtx, type CreateDefaults, type Section, type ShellApi } from "./shell";
import { WorkPanel } from "./work-panel";

const SECTION_OF: Record<string, Section> = {
  issues: "work", "my-issues": "work", inbox: "work", projects: "work", views: "work",
  docs: "docs",
  agents: "team", squads: "team", skills: "team", runtimes: "team", members: "team", usage: "team",
  chat: "chat",
  autopilots: "automation",
  settings: "settings",
};

function panelFor(section: Section, loc: Loc) {
  switch (section) {
    case "work": return <WorkPanel loc={loc} />;
    case "team": return <TeamPanel loc={loc} />;
    case "chat": return <ChatPanel loc={loc} />;
    case "automation": return <AutomationPanel loc={loc} />;
    case "docs": return <DocsPanel loc={loc} />;
    case "settings": return <SettingsPanel tab={loc.parts[1] ?? "profile"} />;
  }
}

function screenFor(loc: Loc): React.ReactNode {
  const [page, id] = loc.parts;
  switch (page) {
    case "issues": return id ? <IssueScreen key={id} id={id} /> : <IssuesScreen loc={loc} />;
    case "my-issues": return <IssuesScreen loc={loc} mine />;
    case "inbox": return <InboxScreen loc={loc} />;
    case "projects": return id ? <ProjectScreen loc={loc} id={id} /> : <ProjectsScreen />;
    case "views": return <ViewsScreen />;
    case "agents": return id ? <AgentScreen key={id} id={id} /> : <AgentsScreen loc={loc} />;
    case "squads": return <SquadsScreen />;
    case "skills": return <SkillsScreen />;
    case "runtimes": return <RuntimesScreen />;
    case "members": return <MembersScreen />;
    case "usage": return <UsageScreen />;
    case "chat": return <ChatScreen key={id ?? "new"} id={id} />;
    case "autopilots": return id ? <AutopilotScreen id={id} /> : <AutopilotsScreen />;
    case "docs": return <DocsScreen id={id} />;
    case "settings": return <SettingsScreen tab={id ?? "profile"} />;
    default: return <NotFound />;
  }
}

const wide = () => window.matchMedia("(min-width: 1024px)").matches;
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

export default function MulticaLanding() {
  const loc = useLoc();
  const [docked, setDocked] = React.useState(wide);
  const [panel, setPanelState] = React.useState(wide);
  const [create, setCreate] = React.useState<{ open: boolean; defaults?: CreateDefaults }>({ open: false });
  const [palette, setPalette] = React.useState(false);
  const prefs = usePrefs();

  const { skin } = useTheme();
  const siteSkin = React.useRef(skin);
  React.useEffect(() => {
    siteSkin.current = skin;
  }, [skin]);

  // Portals read the skin from <html>, and the docs ThemeProvider rewrites data-skin on every theme change, so keep it pinned while mounted
  React.useEffect(() => {
    const el = document.documentElement;
    const pin = () => {
      if (el.dataset.skin !== "multica") el.dataset.skin = "multica";
    };
    el.dataset.landing = "multica";
    pin();
    const watch = new MutationObserver(pin);
    watch.observe(el, { attributes: true, attributeFilter: ["data-skin"] });
    const prevTitle = document.title;
    document.title = "Multica";
    return () => {
      watch.disconnect();
      delete el.dataset.landing;
      el.dataset.skin = siteSkin.current;
      document.title = prevTitle;
    };
  }, []);

  React.useEffect(() => {
    if (loc.parts.length === 0 && window.location.hash.startsWith(PREFIX)) go("/issues", loc.query, true);
  }, [loc]);

  React.useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => {
      setDocked(mq.matches);
      setPanelState(mq.matches);
    };
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // an overlay panel closes when the route changes
  React.useEffect(() => {
    if (!docked) setPanelState(false);
  }, [loc, docked]);

  const api = React.useMemo<ShellApi>(
    () => ({
      panel,
      setPanel: setPanelState,
      openCreate: (defaults) => setCreate({ open: true, defaults }),
      openPalette: () => setPalette(true),
    }),
    [panel],
  );

  React.useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
      } else if (mod && e.key === "\\") {
        e.preventDefault();
        setPanelState((p) => !p);
      } else if (mod && e.key.toLowerCase() === "j") {
        e.preventDefault();
        go("/chat");
      } else if (!mod && !e.altKey && e.key.toLowerCase() === "c" && !typing(e.target) && !document.querySelector("[role=dialog],[role=menu]")) {
        e.preventDefault();
        setCreate({ open: true });
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  const section = SECTION_OF[loc.parts[0] ?? "issues"] ?? "work";
  const side = panelFor(section, loc);

  return (
    <ShellCtx.Provider value={api}>
      <TooltipProvider delayDuration={400}>
        <div data-landing="multica" data-skin="multica" className="flex h-dvh w-full overflow-hidden bg-(--sidebar) text-foreground antialiased" style={prefsStyle(prefs)}>
          <div className="hidden md:flex"><Rail section={section} /></div>
          <div className="flex min-w-0 flex-1 flex-col">
            <main aria-label="Multica" className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden bg-background md:mt-2 md:mr-2 md:rounded-xl md:shadow-(--shadow-soft) md:ring-1 md:ring-(--multica-edge)">
              {docked && panel && side}
              <section className="flex min-w-0 flex-1 flex-col">{screenFor(loc)}</section>
            </main>
            <BottomBar />
          </div>
          {!docked && panel && (
            <div className="fixed inset-0 z-40 flex">
              <button type="button" aria-label="关闭侧栏" className="absolute inset-0 bg-(--multica-scrim)" onClick={() => setPanelState(false)} />
              <div className={cn("relative flex h-full bg-(--sidebar) shadow-(--shadow-float) animate-in slide-in-from-left-4 fade-in-0 duration-150")}>
                <div className="md:hidden"><Rail section={section} onNavigate={() => setPanelState(false)} /></div>
                {side}
              </div>
            </div>
          )}
          <ChatLauncher />
        </div>
        <CreateDialog open={create.open} defaults={create.defaults} onOpenChange={(open) => setCreate((c) => ({ ...c, open }))} />
        <Palette open={palette} onOpenChange={setPalette} onCreate={() => setCreate({ open: true })} />
      </TooltipProvider>
    </ShellCtx.Provider>
  );
}
