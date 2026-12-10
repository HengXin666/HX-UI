/** 文档站演示用的本地假 shell: 只认几条命令, 让 Terminal 有输入有输出; 真实使用时这里是 pty */

const PROMPT = "\x1b[32mhx@build-01\x1b[0m:\x1b[34m~/hx-aioa\x1b[0m$ "

const OUTPUT: Record<string, string[]> = {
  help: ["可用命令: ls, git status, npm run build, npm test, clear, exit [退出码]"],
  ls: ["\x1b[34mclient\x1b[0m  \x1b[34mdocs\x1b[0m  \x1b[34mserver\x1b[0m  \x1b[34mscripts\x1b[0m  package.json  README.md  \x1b[32mrun.sh\x1b[0m"],
  "git status": [
    "位于分支 feat/agent-terminal",
    "您的分支与上游分支 'origin/feat/agent-terminal' 一致。",
    "",
    "尚未暂存以备提交的变更:",
    "  \x1b[31m修改:     client/web/src/ui/agent/gui/Terminal.tsx\x1b[0m",
    "  \x1b[31m修改:     client/web/src/agentgui/constants.ts\x1b[0m",
    "",
    "未跟踪的文件:",
    "  \x1b[31mclient/web/src/term/keys.ts\x1b[0m",
  ],
  "npm run build": [
    "",
    "> hx-aioa-web@3.4.0 build",
    "> tsc -b && vite build",
    "",
    "\x1b[36mvite v8.3.8\x1b[0m \x1b[32mbuilding for production...\x1b[0m",
    "\x1b[32m✓\x1b[0m 1824 modules transformed.",
    "\x1b[2mdist/\x1b[0m\x1b[32massets/index-B7fQ2c.css \x1b[0m  \x1b[1m 84.12 kB\x1b[0m │ gzip: 14.03 kB",
    "\x1b[2mdist/\x1b[0m\x1b[36massets/index-Dk91aZ.js  \x1b[0m  \x1b[1m412.77 kB\x1b[0m │ gzip: 128.40 kB",
    "\x1b[32m✓ built in 3.41s\x1b[0m",
  ],
  "npm test": [
    "",
    " \x1b[32m✓\x1b[0m term/session.test.ts \x1b[2m(12 tests)\x1b[0m",
    " \x1b[32m✓\x1b[0m agentgui/attach.test.ts \x1b[2m(7 tests)\x1b[0m",
    " \x1b[31m✗\x1b[0m agentgui/preview.test.ts \x1b[2m(1 failed)\x1b[0m",
    "   \x1b[31mAssertionError: expected 'localhost:5173' to equal '127.0.0.1:5173'\x1b[0m",
    "",
    " \x1b[1mTests\x1b[0m  \x1b[31m1 failed\x1b[0m | \x1b[32m19 passed\x1b[0m (20)",
  ],
}

export interface FakeShell {
  /** 接 Terminal 的 onData */
  feed: (data: string) => void
  /** 打印欢迎语与提示符 */
  start: () => void
}

export function createFakeShell(write: (s: string) => void, onExit: (code: number) => void, banner: string): FakeShell {
  let line = ""
  let done = false
  const out = (lines: string[]) => write(lines.map((l) => `${l}\r\n`).join(""))
  const run = (cmd: string) => {
    const c = cmd.trim().replace(/\s+/g, " ")
    if (!c) return write(PROMPT)
    if (c === "clear") return write(`\x1b[2J\x1b[H${PROMPT}`)
    const exit = /^exit(?: (\d+))?$/.exec(c)
    if (exit) {
      done = true
      out(["logout"])
      return onExit(Number(exit[1] ?? 0))
    }
    out(Object.hasOwn(OUTPUT, c) ? OUTPUT[c] : [`bash: ${c.split(" ")[0]}: 未找到命令 (输入 help 看可用命令)`])
    write(PROMPT)
  }
  return {
    start: () => write(`${banner}\r\n${PROMPT}`),
    feed: (data) => {
      if (done) return
      for (const ch of data.replace(/\x1b\[[0-9;]*[A-Za-z]|\x1bO[A-Z]/g, "")) {
        if (ch === "\r") {
          write("\r\n")
          run(line)
          line = ""
        } else if (ch === "\x7f" || ch === "\b") {
          if (line) {
            line = line.slice(0, -1)
            write("\b \b")
          }
        } else if (ch === "\x03") {
          line = ""
          write(`^C\r\n${PROMPT}`)
        } else if (ch === "\x0c") {
          write(`\x1b[2J\x1b[H${PROMPT}${line}`)
        } else if (ch >= " ") {
          line += ch
          write(ch)
        }
      }
    },
  }
}
