/**
 * AgentModelPicker 的数据层 (纯函数, 服务端安全): 搜索打分, 收藏与最近, 左栏顺序.
 * 收藏与最近由调用方存, 这里只按传进来的列表排.
 */
import { modelName, type AgentClientOption, type AgentModelOption } from "./models";

/** 一个 Agent 的一个模型, 收藏 / 最近使用的单位 */
export interface ModelPickRef {
  client: string;
  model: string;
}

/** 左栏 "收藏与最近" 的标签 id (不会和 Agent id 撞) */
export const PICKS_TAB = "\u0000picks";
/** 最近使用默认留几条 */
export const RECENT_PICKS_MAX = 6;

export interface ModelPickRow {
  key: string;
  client: AgentClientOption;
  model: AgentModelOption;
  favorite: boolean;
}

export interface ModelPickSection {
  id: string;
  kind: "favorites" | "recents" | "pinned" | "client" | "search";
  title: string;
  client?: AgentClientOption;
  rows: ModelPickRow[];
}

export const pickKey = (r: ModelPickRef): string => `${r.client}\u0000${r.model}`;
const samePick = (a: ModelPickRef, b: ModelPickRef) => a.client === b.client && a.model === b.model;

/** 搜索打分: 名字开头 4 > 名字包含 3 > id / 简介包含 2 > Agent 名包含 1; 多个词每个都要命中, 分数相加; 0 = 不匹配, 空查询 = 1 */
export function modelMatchScore(client: Pick<AgentClientOption, "name">, model: AgentModelOption, query: string): number {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return 1;
  const name = modelName(model).toLowerCase();
  const rest = `${model.id}\n${model.description ?? ""}`.toLowerCase();
  const agent = client.name.toLowerCase();
  let total = 0;
  for (const w of words) {
    const s = name.startsWith(w) ? 4 : name.includes(w) ? 3 : rest.includes(w) ? 2 : agent.includes(w) ? 1 : 0;
    if (!s) return 0;
    total += s;
  }
  return total;
}

export interface ModelPickQuery {
  /** 左栏选中的标签: PICKS_TAB 或 Agent id */
  tab: string;
  query: string;
  favorites?: readonly ModelPickRef[];
  recents?: readonly ModelPickRef[];
}

/**
 * 右栏的分组:
 *   有搜索词: 跨全部 Agent, 每个 Agent 一组, 组内按打分排, 同分收藏靠前
 *   收藏与最近: "收藏" 一组 + "最近使用" 一组 (去掉已收藏的), 已不存在的模型不列
 *   某个 Agent: 它的收藏 / 最近置顶一组, 再一组全部模型
 */
export function modelPickSections(clients: readonly AgentClientOption[], o: ModelPickQuery): ModelPickSection[] {
  const favs = o.favorites ?? [];
  const favKeys = new Set(favs.map(pickKey));
  const row = (client: AgentClientOption, model: AgentModelOption): ModelPickRow => {
    const key = pickKey({ client: client.id, model: model.id });
    return { key, client, model, favorite: favKeys.has(key) };
  };
  const live = (refs: readonly ModelPickRef[]) =>
    refs.flatMap((r) => {
      const client = clients.find((c) => c.id === r.client);
      const model = client?.models.find((m) => m.id === r.model);
      return client && model ? [row(client, model)] : [];
    });
  const recents = (o.recents ?? []).filter((r) => !favKeys.has(pickKey(r)));

  if (o.query.trim()) {
    return clients.flatMap((c) => {
      const rows = c.models
        .map((m) => ({ r: row(c, m), s: modelMatchScore(c, m, o.query) }))
        .filter((x) => x.s > 0)
        .sort((a, b) => b.s - a.s || Number(b.r.favorite) - Number(a.r.favorite))
        .map((x) => x.r);
      return rows.length ? [{ id: `search:${c.id}`, kind: "search" as const, title: c.name, client: c, rows }] : [];
    });
  }
  if (o.tab === PICKS_TAB) {
    const f = live(favs);
    const r = live(recents);
    return [...(f.length ? [{ id: "favorites", kind: "favorites" as const, title: "收藏", rows: f }] : []), ...(r.length ? [{ id: "recents", kind: "recents" as const, title: "最近使用", rows: r }] : [])];
  }
  const c = clients.find((x) => x.id === o.tab) ?? clients[0];
  if (!c) return [];
  const pinned = live([...favs, ...recents].filter((r) => r.client === c.id));
  return [
    ...(pinned.length ? [{ id: `pinned:${c.id}`, kind: "pinned" as const, title: "收藏与最近", client: c, rows: pinned }] : []),
    { id: `client:${c.id}`, kind: "client" as const, title: `${c.name} · ${c.models.length} 个模型`, client: c, rows: c.models.map((m) => row(c, m)) },
  ];
}

/** 左栏顺序: 收藏与最近 (开了才有), 再按 Agent 原顺序 */
export const modelPickTabs = (clients: readonly AgentClientOption[], withPicks: boolean): string[] => [...(withPicks ? [PICKS_TAB] : []), ...clients.map((c) => c.id)];

/** 在左栏里轮换, 首尾相接; 当前不在里面时落到第一个 */
export function stepPickTab(tabs: readonly string[], cur: string, dir: 1 | -1): string {
  if (!tabs.length) return cur;
  const i = tabs.indexOf(cur);
  return tabs[i < 0 ? 0 : (i + dir + tabs.length) % tabs.length];
}

/** 选中后记一次最近使用: 挪到最前, 不重复, 最多 max 条 */
export const pushRecentPick = (list: readonly ModelPickRef[], r: ModelPickRef, max = RECENT_PICKS_MAX): ModelPickRef[] => [r, ...list.filter((x) => !samePick(x, r))].slice(0, max);

/** 收藏 / 取消收藏 */
export const toggleFavoritePick = (list: readonly ModelPickRef[], r: ModelPickRef): ModelPickRef[] => (list.some((x) => samePick(x, r)) ? list.filter((x) => !samePick(x, r)) : [...list, r]);
