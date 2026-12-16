"use client";
/**
 * The turn's changed files card: "已编辑 3 个文件 +3 -3" over one row per file with its line counts.
 * Ported from @deepseek-ai/dsh-client-ui-deliverables ChangedFiles; Copyright (c) DeepSeek, MIT License
 */
import * as React from "react";
import type { ChangedFile } from "./model/process";
import { DshIcon } from "./parts/dsh-icons";
import { useAgentUI } from "./tool/context";

const COLLAPSED_ROWS = 4;
const GROUPED = new Intl.NumberFormat("en-US");

const FILE_BODY =
  "M8.48924 28H19.5108C21.6479 28 22.7165 28 23.5594 27.6509C24.6833 27.1853 25.5762 26.2924 26.0417 25.1685C26.3909 24.3256 26.3909 23.257 26.3909 21.1199V8.79443C26.3909 8.32877 26.3909 8.09593 26.3471 7.87507C26.2887 7.58058 26.173 7.30042 26.0067 7.05048C25.882 6.86303 25.7177 6.69799 25.3893 6.36792L20.0611 1.01354C19.7304 0.681235 19.5651 0.515081 19.3769 0.38885C19.126 0.220541 18.8443 0.103463 18.5481 0.0443412C18.3259 0 18.0915 0 17.6226 0H8.48924C6.35209 0 5.28351 0 4.4406 0.349145C3.31672 0.814671 2.4238 1.70759 1.95828 2.83147C1.60913 3.67438 1.60913 4.74296 1.60913 6.88011V21.1199C1.60913 23.257 1.60913 24.3256 1.95828 25.1685C2.4238 26.2924 3.31672 27.1853 4.4406 27.6509C5.28351 28 6.35209 28 8.48924 28Z";
const FILE_FOLD = "M26.3909 7.37445L19.0525 0V3.77445C19.0525 4.89271 19.0525 5.45184 19.2352 5.89289C19.4788 6.48096 19.946 6.94818 20.5341 7.19176C20.9751 7.37445 21.5342 7.37445 22.6525 7.37445H26.3909Z";

/** The code file glyph of DSH FileTypeIcon, 20px */
function CodeFileGlyph() {
  return (
    <svg width={20} height={20} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path d={FILE_BODY} fill="currentColor" />
      <path d={FILE_FOLD} fill="#fff" fillOpacity=".7" />
      <g color="#fff">
        <path d="M10.0053 13.126L7.0236 16.3788C6.96052 16.4476 6.96052 16.5532 7.0236 16.622L10.0053 19.8748" stroke="currentColor" strokeWidth="1.35" />
        <path d="M17.9941 13.126L20.9759 16.3788C21.039 16.4476 21.039 16.5532 20.9759 16.622L17.9941 19.8748" stroke="currentColor" strokeWidth="1.35" />
        <path d="M15.2652 12.957L12.7344 20.0433" stroke="currentColor" strokeWidth="1.35" />
      </g>
    </svg>
  );
}

function Counts({ added, removed }: { added: number; removed: number }) {
  return (
    <>
      <span className="hx-changes-added">+{GROUPED.format(added)}</span>
      <span className="hx-changes-removed">-{GROUPED.format(removed)}</span>
    </>
  );
}

const basename = (p: string) => p.split(/[\\/]/).pop() || p;

export interface ChangedFilesProps {
  files: readonly ChangedFile[];
  /** Opens one file's diff; without it the rows open the file through onOpenFile */
  onOpen?: (path: string) => void;
}

export function ChangedFiles({ files, onOpen }: ChangedFilesProps) {
  const { actions, cwd } = useAgentUI();
  const [expanded, setExpanded] = React.useState(false);
  if (!files.length) return null;
  const open = (p: string) => (onOpen ? onOpen(p) : actions.onOpenFile?.(p));
  const single = files.length === 1 ? files[0] : undefined;
  const added = files.reduce((n, f) => n + f.added, 0);
  const removed = files.reduce((n, f) => n + f.removed, 0);
  const foldable = files.length > COLLAPSED_ROWS;
  const rows = foldable && !expanded ? files.slice(0, COLLAPSED_ROWS) : files;
  const display = (p: string) => (cwd && p.startsWith(cwd) ? p.slice(cwd.length).replace(/^[\\/]/, "") : p);
  return (
    <div data-slot="changed-files" className="hx-changes">
      <button type="button" className="hx-changes-head" onClick={() => open(files[0].path)}>
        <span className="hx-changes-tile">
          <CodeFileGlyph />
        </span>
        <span className="hx-changes-titles">
          <span className="hx-changes-title">{single ? `已编辑 ${basename(single.path)}` : `已编辑 ${files.length} 个文件`}</span>
          <span className="hx-changes-stat">
            <Counts added={added} removed={removed} />
          </span>
        </span>
      </button>
      {!single && (
        <ul className="hx-changes-list">
          {rows.map((f) => (
            <li key={f.path}>
              <button type="button" className="hx-changes-row" onClick={() => open(f.path)}>
                <span className="hx-changes-path">{display(f.path)}</span>
                <span className="hx-changes-counts">
                  <Counts added={f.added} removed={f.removed} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {foldable && (
        <button type="button" className="hx-changes-toggle" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          <span>{expanded ? "收起" : `全部 ${files.length} 个文件`}</span>
          <DshIcon glyph={expanded ? "chevron-up-outline" : "chevron-down-outline"} />
        </button>
      )}
    </div>
  );
}
