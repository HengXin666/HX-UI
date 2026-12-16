/** Turn clocks of the DSH 0.3 conversation (pure, server-safe) */

const pad2 = (n: number) => String(n).padStart(2, "0");

/** "HH:mm" today, "M月D日 HH:mm" this year, "Y年M月D日 HH:mm" before */
export function messageClock(at: number, now = Date.now()): string {
  const d = new Date(at);
  const n = new Date(now);
  const clock = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  if (d.toDateString() === n.toDateString()) return clock;
  const md = `${d.getMonth() + 1}月${d.getDate()}日`;
  return `${d.getFullYear() === n.getFullYear() ? md : `${d.getFullYear()}年${md}`} ${clock}`;
}

/** "30秒", "1分5秒", "1小时2分3秒" as number and unit pieces */
export function runDuration(ms: number): { text: string; numeric: boolean }[] {
  const total = Math.max(0, Math.floor(ms / 1000));
  const parts: { text: string; numeric: boolean }[] = [];
  const h = Math.floor(total / 3600);
  if (h > 0) parts.push({ text: String(h), numeric: true }, { text: "小时", numeric: false });
  if (total >= 60) parts.push({ text: String(Math.floor(total / 60) % 60), numeric: true }, { text: "分", numeric: false });
  parts.push({ text: String(total % 60), numeric: true }, { text: "秒", numeric: false });
  return parts;
}
