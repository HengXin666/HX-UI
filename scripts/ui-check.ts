/**
 * 基础件 (src/components/ui) 的纯逻辑自检.  Run: node scripts/ui-check.ts   (Node 22.18+, 直接跑 TS)
 * 覆盖 Tree (tree-model.ts): 摊平可见行与 aria 位置, WAI-ARIA 方向键导航, 字母跳转, 展开集合, 连选, 级联勾选, 拖放落点与移动;
 * 代码编辑框 (code-editor-model.ts): 装饰切段, 并排 diff 配对, Tab 缩进, 增量高亮的行对齐;
 * 终端 (terminal-model.ts): 令牌配色映射, 高度夹取, 快捷键条按键序列与粘住的 Ctrl;
 * 瀑布流 (masonry-model.ts): 断点列数, 追加不换列, 列数变化重排, 高度变化只推同列后续;
 * 展开动效 (motion/unfold.ts): 缓动与反解, 参数归一, 列表合并, 逐行关键帧规划 (自上而下揭示, 反向收起, 打断接续, 视口裁剪);
 * 指标卡 (metric-model.ts): 走势线归一与收口, 涨跌语气;
 * 弹簧令牌 (motion/springs.ts): 换算回 motion/react 参数不变.
 * 组件的渲染在文档站里看. 没有测试框架, node:assert, 第一个失败就 exit 1.
 */
import assert from "node:assert/strict";

const tm = await import("../src/components/ui/tree-model.ts");
const uf = await import("../src/motion/unfold.ts");
const ce = await import("../src/components/ui/code-editor-model.ts");
const hlm = await import("../src/lib/code/highlight.ts");
const tmm = await import("../src/components/ui/terminal-model.ts");
type Node = import("../src/components/ui/tree-model.ts").TreeNode;

let passed = 0;
async function check(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    passed++;
    console.log(`ok   ${name}`);
  } catch (e) {
    console.error(`FAIL ${name}\n${e instanceof Error ? (e.stack ?? e.message) : String(e)}`);
    process.exit(1);
  }
}

const NODES: Node[] = [
  { id: "a", label: "Alpha", children: [
    { id: "a1", label: "Apple" },
    { id: "a2", label: "Avocado", children: [{ id: "a2x", label: "Xigua" }] },
  ] },
  { id: "b", label: "Banana", hasChildren: true },
  { id: "c", label: "Cherry", disabled: true, children: [{ id: "c1", label: "Coconut" }] },
  { id: "d", label: "Durian" },
];
const ids = (rows: { node: { id: string } }[]) => rows.map((r) => r.node.id);
const rowsOf = (open: string[]) => tm.flattenVisible(NODES, new Set(open));

await check("Tree 摊平: 折起的枝不进列表, 层级 / 兄弟位置 / 连接线标记正确", () => {
  assert.deepEqual(ids(rowsOf([])), ["a", "b", "c", "d"]);
  const rows = rowsOf(["a", "a2"]);
  assert.deepEqual(ids(rows), ["a", "a1", "a2", "a2x", "b", "c", "d"]);
  const a2x = rows[3];
  assert.equal(a2x.depth, 2);
  assert.equal(a2x.parentId, "a2");
  assert.deepEqual([a2x.pos, a2x.size, a2x.last], [1, 1, true]);
  // a 之后还有兄弟 (竖线贯穿), a2 是最后一个孩子 (不再往下画)
  assert.deepEqual(a2x.guides, [true, false]);
  assert.equal(rows[4].branch, true, "hasChildren 的未加载枝也是枝");
  assert.equal(rows[4].expanded, false);
  assert.equal(tm.flattenVisible(NODES, new Set(["b"]))[1].expanded, true, "待加载的枝也能标成展开 (显示加载行)");
});

await check("Tree 键盘: 上下 / Home / End 走可见行, 到头不动", () => {
  const rows = rowsOf(["a"]);
  assert.deepEqual(tm.moveFocus(rows, "a", "ArrowDown"), { kind: "focus", id: "a1" });
  assert.deepEqual(tm.moveFocus(rows, "a1", "ArrowUp"), { kind: "focus", id: "a" });
  assert.deepEqual(tm.moveFocus(rows, "a", "ArrowUp"), { kind: "none" });
  assert.deepEqual(tm.moveFocus(rows, "d", "ArrowDown"), { kind: "none" });
  assert.deepEqual(tm.moveFocus(rows, "a2", "Home"), { kind: "focus", id: "a" });
  assert.deepEqual(tm.moveFocus(rows, "a", "End"), { kind: "focus", id: "d" });
  assert.deepEqual(tm.moveFocus([], null, "ArrowDown"), { kind: "none" });
  assert.deepEqual(tm.moveFocus(rows, null, "ArrowDown"), { kind: "focus", id: "a1" }, "没有焦点时按第一行算");
});

await check("Tree 键盘: 右 = 展开 / 进第一个孩子, 左 = 收起 / 回父, 叶子与禁用不展开", () => {
  assert.deepEqual(tm.moveFocus(rowsOf([]), "a", "ArrowRight"), { kind: "expand", id: "a" });
  assert.deepEqual(tm.moveFocus(rowsOf(["a"]), "a", "ArrowRight"), { kind: "focus", id: "a1" });
  assert.deepEqual(tm.moveFocus(rowsOf(["a"]), "a1", "ArrowRight"), { kind: "none" });
  assert.deepEqual(tm.moveFocus(rowsOf([]), "c", "ArrowRight"), { kind: "none" }, "禁用的枝不展开");
  assert.deepEqual(tm.moveFocus(rowsOf(["b"]), "b", "ArrowRight"), { kind: "none" }, "展开了但孩子还没到: 停在原地");
  assert.deepEqual(tm.moveFocus(rowsOf(["a", "a2"]), "a2", "ArrowLeft"), { kind: "collapse", id: "a2" });
  assert.deepEqual(tm.moveFocus(rowsOf(["a", "a2"]), "a2x", "ArrowLeft"), { kind: "focus", id: "a2" });
  assert.deepEqual(tm.moveFocus(rowsOf(["a"]), "a1", "ArrowLeft"), { kind: "focus", id: "a" });
  assert.deepEqual(tm.moveFocus(rowsOf([]), "a", "ArrowLeft"), { kind: "none" });
});

await check("Tree 键盘: * 展开同级所有收起的枝 (跳过禁用)", () => {
  assert.deepEqual(tm.moveFocus(rowsOf([]), "d", "*"), { kind: "expandSiblings", ids: ["a", "b"] });
  assert.deepEqual(tm.moveFocus(rowsOf(["a", "a2"]), "a1", "*"), { kind: "none" });
});

await check("Tree 字母跳转: 从下一行起循环, 不分大小写; 连按同一字母轮转; 多字母前缀", () => {
  const rows = rowsOf(["a"]);
  assert.equal(tm.typeahead(rows, "a", "a"), "a1");
  assert.equal(tm.typeahead(rows, "a1", "A"), "a2");
  assert.equal(tm.typeahead(rows, "a2", "a"), "a", "绕回开头");
  assert.equal(tm.typeahead(rows, "a1", "aa"), "a2", "连按同一字母 = 找下一个");
  assert.equal(tm.typeahead(rows, "a", "av"), "a2");
  assert.equal(tm.typeahead(rows, "a2", "av"), "a2", "多字母时当前行本身也算");
  assert.equal(tm.typeahead(rows, "a", "z"), null);
  assert.equal(tm.typeahead(rows, "a", "x"), null, "折起的行找不到");
  assert.equal(tm.textOf({ id: "n", label: 42 }), "42");
  assert.equal(tm.textOf({ id: "n", label: null, textValue: "Name" }), "Name");
});

await check("Tree 展开状态: 增删保序不重复; branchIds 只收已有孩子的枝", () => {
  assert.deepEqual(tm.setExpanded(["a"], ["b", "a"], true), ["a", "b"]);
  assert.deepEqual(tm.setExpanded(["a", "b", "c"], ["b"], false), ["a", "c"]);
  assert.deepEqual(tm.branchIds(NODES), ["a", "a2", "c"]);
  assert.deepEqual(tm.subtreeIds(NODES[0]), ["a", "a1", "a2", "a2x"]);
});

await check("Tree 多选: 切换一项, 连选跳过禁用", () => {
  assert.deepEqual(tm.toggleOne(["a1"], "a2"), ["a1", "a2"]);
  assert.deepEqual(tm.toggleOne(["a1", "a2"], "a1"), ["a2"]);
  const rows = rowsOf(["a"]);
  assert.deepEqual(tm.rangeIds(rows, "d", "a2"), ["a2", "b", "d"]);
  assert.deepEqual(tm.rangeIds(rows, "zz", "b"), ["b"]);
});

await check("Tree 级联勾选: 勾枝带上后代, 部分勾上半选, 全勾回填祖先, 禁用不动", () => {
  let sel = tm.toggleCascade(NODES, [], "a");
  assert.deepEqual(new Set(sel), new Set(["a", "a1", "a2", "a2x"]));
  sel = tm.toggleCascade(NODES, sel, "a2x");
  assert.deepEqual(new Set(sel), new Set(["a1"]), "取消唯一的孙子: a2 与 a 都退出");
  const set = new Set(sel);
  assert.equal(tm.checkState(NODES[0], set), "indeterminate");
  assert.equal(tm.checkState(NODES[0].children![1], set), false);
  sel = tm.toggleCascade(NODES, sel, "a2x");
  assert.equal(tm.checkState(NODES[0], new Set(sel)), true, "补齐后祖先回到全选");
  assert.ok(sel.includes("a"));
  assert.deepEqual(tm.toggleCascade(NODES, ["d"], "c"), ["d"], "禁用的枝不能勾");
  sel = tm.toggleCascade(NODES, sel, "a");
  assert.deepEqual(sel, [], "再点一次全部取消");
});

// 文件夹树: 会话 s*, 文件夹 f*, 空文件夹 e
const FOLDERS: Node[] = [
  { id: "f1", label: "工作", children: [
    { id: "s1", label: "周报" },
    { id: "f2", label: "客户", children: [{ id: "s2", label: "报价" }] },
    { id: "s3", label: "复盘" },
  ] },
  { id: "e", label: "归档", children: [] },
  { id: "s4", label: "草稿" },
];
const shape = (list: readonly Node[]): unknown => list.map((n) => (n.children ? { [n.id]: shape(n.children) } : n.id));

await check("Tree 空枝: children: [] 也是枝 (有箭头, 可放入), 展开后没有子行", () => {
  const rows = tm.flattenVisible(FOLDERS, new Set(["e"]));
  const e = rows.find((r) => r.node.id === "e")!;
  assert.equal(e.branch, true);
  assert.equal(e.expanded, true);
  assert.deepEqual(ids(rows), ["f1", "e", "s4"]);
  assert.deepEqual(tm.moveFocus(rows, "e", "ArrowRight"), { kind: "none" }, "空枝展开后右键无处可去");
});

await check("Tree 落点: 叶子上下两半; 枝上 1/4 前, 下 1/4 后, 中间放入; 展开且有孩子的枝下半也算放入", () => {
  const rows = tm.flattenVisible(FOLDERS, new Set(["f1"]));
  const row = (id: string) => rows.find((r) => r.node.id === id)!;
  assert.equal(tm.dropPosition(row("s4"), 0.3), "before");
  assert.equal(tm.dropPosition(row("s4"), 0.7), "after");
  assert.equal(tm.dropPosition(row("e"), 0.1), "before");
  assert.equal(tm.dropPosition(row("e"), 0.5), "inside");
  assert.equal(tm.dropPosition(row("e"), 0.9), "after");
  assert.equal(tm.dropPosition(row("f1"), 0.9), "inside", "展开的 f1 下沿就是它第一个孩子的上沿");
  assert.equal(tm.dropPosition(row("f2"), 0.9), "after", "收起的枝有 之后");
});

await check("Tree 能否移动: 不能放到自己或后代上, 叶子不能放入, 原地不动不算", () => {
  assert.equal(tm.canMoveTo(FOLDERS, "f1", "f1", "inside"), false);
  assert.equal(tm.canMoveTo(FOLDERS, "f1", "f2", "inside"), false, "文件夹放进自己的子文件夹");
  assert.equal(tm.canMoveTo(FOLDERS, "f1", "s2", "before"), false, "放到自己后代的旁边也不行");
  assert.equal(tm.canMoveTo(FOLDERS, "s4", "s1", "inside"), false, "叶子不能放入");
  assert.equal(tm.canMoveTo(FOLDERS, "s1", "f2", "before"), false, "s1 本来就在 f2 前面");
  assert.equal(tm.canMoveTo(FOLDERS, "s3", "f2", "after"), false);
  assert.equal(tm.canMoveTo(FOLDERS, "s3", "f1", "inside"), false, "已经是 f1 的最后一个孩子");
  assert.equal(tm.canMoveTo(FOLDERS, "s1", "f1", "inside"), true, "挪到 f1 末尾");
  assert.equal(tm.canMoveTo(FOLDERS, "s4", "e", "inside"), true, "放进空文件夹");
  assert.equal(tm.canMoveTo(FOLDERS, "f2", "s4", "after"), true);
  assert.equal(tm.canMoveTo(FOLDERS, "zz", "s4", "after"), false);
});

await check("Tree 移动: 之前 / 之后 / 放入 (末尾), 文件夹带着子树走, 原数组不变", () => {
  const before = JSON.stringify(shape(FOLDERS));
  assert.deepEqual(shape(tm.moveNode(FOLDERS, "s4", "e", "inside")), [{ f1: ["s1", { f2: ["s2"] }, "s3"] }, { e: ["s4"] }]);
  assert.deepEqual(shape(tm.moveNode(FOLDERS, "f2", "s4", "after")), [{ f1: ["s1", "s3"] }, { e: [] }, "s4", { f2: ["s2"] }]);
  assert.deepEqual(shape(tm.moveNode(FOLDERS, "s3", "s1", "before")), [{ f1: ["s3", "s1", { f2: ["s2"] }] }, { e: [] }, "s4"]);
  assert.deepEqual(shape(tm.moveNode(FOLDERS, "s2", "f1", "before")), ["s2", { f1: ["s1", { f2: [] }, "s3"] }, { e: [] }, "s4"]);
  assert.equal(JSON.stringify(shape(FOLDERS)), before, "不改原树");
  assert.deepEqual(shape(tm.moveNode(FOLDERS, "f1", "s2", "inside")), shape(FOLDERS), "目标在被拖子树里: 原样返回");
});

await check("Tree Alt+方向键: 上下与兄弟换位, 到头移出到父级; 右放进上一个文件夹; 左移出", () => {
  assert.deepEqual(tm.moveByKey(FOLDERS, "s3", "ArrowUp"), { targetId: "f2", position: "before" });
  assert.deepEqual(tm.moveByKey(FOLDERS, "s1", "ArrowUp"), { targetId: "f1", position: "before" });
  assert.deepEqual(tm.moveByKey(FOLDERS, "s3", "ArrowDown"), { targetId: "f1", position: "after" });
  assert.equal(tm.moveByKey(FOLDERS, "s4", "ArrowDown"), null, "根级最后一个");
  assert.equal(tm.moveByKey(FOLDERS, "f1", "ArrowUp"), null, "根级第一个");
  assert.deepEqual(tm.moveByKey(FOLDERS, "s4", "ArrowRight"), { targetId: "e", position: "inside" });
  assert.equal(tm.moveByKey(FOLDERS, "f2", "ArrowRight"), null, "上一个兄弟 s1 不是文件夹");
  assert.deepEqual(tm.moveByKey(FOLDERS, "s2", "ArrowLeft"), { targetId: "f2", position: "after" });
  assert.equal(tm.moveByKey(FOLDERS, "f1", "ArrowLeft"), null);
  // 每一步都是 canMoveTo 认可的真实移动
  for (const [id, key] of [["s3", "ArrowUp"], ["s1", "ArrowUp"], ["s4", "ArrowRight"], ["s2", "ArrowLeft"]] as const) {
    const t = tm.moveByKey(FOLDERS, id, key)!;
    assert.equal(tm.canMoveTo(FOLDERS, id, t.targetId, t.position), true, `${id} ${key}`);
  }
});

// ---- 展开动效 (motion/unfold.ts) ----
type UItem = import("../src/motion/unfold.ts").UnfoldItem;
type UPlan = import("../src/motion/unfold.ts").UnfoldPlan;
const ROW_H = 32;
const ROW_STEP = 34;
const VIEW = { top: 0, bottom: 2000 };
const near = (a: number, b: number, eps = 0.02) => Math.abs(a - b) <= eps;
const at = (plan: UPlan, key: string, t: number) => {
  const tr = plan.tracks.get(key);
  return tr ? uf.sampleUnfold(tr, Math.min(t, tr.duration)) : { y: 0, opacity: 1 };
};
/** 开始淡入的时刻 (ms): 最后一个不透明度还是 0 的关键帧 */
const firstSeen = (plan: UPlan, key: string) => {
  const tr = plan.tracks.get(key)!;
  const i = tr.frames.findIndex((x) => x.opacity > 0);
  return tr.frames[Math.max(0, i - 1)].offset * tr.duration;
};
/** 父 P, 新出现的 n 个孩子, 后面 m 行 (展开前紧贴着 P) */
const expandItems = (n: number, m: number): UItem[] => [
  { key: "P", phase: "stay", top: 0, height: ROW_H, y: 0 },
  ...Array.from({ length: n }, (_, i): UItem => ({ key: `c${i}`, phase: "enter", top: ROW_STEP * (i + 1), height: ROW_H })),
  ...Array.from({ length: m }, (_, i): UItem => ({ key: `t${i}`, phase: "stay", top: ROW_STEP * (n + 1 + i), height: ROW_H, y: -ROW_STEP * n })),
];

await check("Unfold 缓动: 关键字 / cubic-bezier / 数组解析, 认不出回落默认; 曲线单调, 反函数还原", () => {
  assert.deepEqual(uf.parseEasing("ease-out"), [0, 0, 0.58, 1]);
  assert.deepEqual(uf.parseEasing(" cubic-bezier(0.2, 0.8, 0.2, 1) "), [0.2, 0.8, 0.2, 1]);
  assert.deepEqual(uf.parseEasing([0.1, 0.2, 0.3, 0.4]), [0.1, 0.2, 0.3, 0.4]);
  assert.deepEqual(uf.parseEasing("bounce"), uf.UNFOLD_DEFAULTS.easing);
  assert.deepEqual(uf.parseEasing(undefined), uf.UNFOLD_DEFAULTS.easing);
  const lin = uf.cubicBezier([0, 0, 1, 1]);
  for (const t of [0, 0.25, 0.5, 0.9, 1]) assert.ok(near(lin(t), t, 1e-4));
  const e = uf.cubicBezier(uf.UNFOLD_DEFAULTS.easing);
  const inv = uf.inverseEase(e);
  let last = -1;
  for (let i = 0; i <= 20; i++) {
    const y = e(i / 20);
    assert.ok(y >= last, "单调不减");
    last = y;
    assert.ok(near(inv(y), i / 20, 1e-3) || near(e(inv(y)), y, 1e-4), "反解还原");
  }
  assert.ok(e(0.3) > 0.6, "默认曲线先快后慢 (ease-out)");
});

await check("Unfold 参数: 类型名 / 对象归一, 非法值回落默认, 封顶不小于基础时长; 总时长按行数递增并封顶", () => {
  const d = uf.resolveUnfold();
  assert.deepEqual([d.type, d.duration, d.stagger, d.maxDuration], ["slide", 220, 14, 380]);
  assert.equal(uf.resolveUnfold("fade").type, "fade");
  assert.equal(uf.resolveUnfold({ type: "none" }).type, "none");
  assert.equal(uf.resolveUnfold({ type: "wobble" as "slide" }).type, "slide");
  const o = uf.resolveUnfold({ duration: -5, stagger: Number.NaN, maxDuration: 100 });
  assert.deepEqual([o.duration, o.stagger, o.maxDuration], [220, 14, 220], "封顶小于时长时取时长");
  assert.equal(uf.unfoldDuration(d, 1), 220);
  assert.equal(uf.unfoldDuration(d, 5), 220 + 14 * 4);
  assert.equal(uf.unfoldDuration(d, 200), 380, "200 行也不超过封顶");
});

await check("Unfold 合并: 收起的行留在原位直到播完, 半路展开原样回来, 播完的丢掉", () => {
  const open = ["a", "a1", "a2", "b"];
  const closed = ["a", "b"];
  assert.deepEqual(uf.mergeUnfoldKeys(open, closed), ["a", "a1", "a2", "b"], "离开的孩子留在父后面");
  assert.deepEqual(uf.mergeUnfoldKeys(["a", "a1", "a2", "b"], open), open, "半路再展开: 顺序不变, 不重复");
  assert.deepEqual(uf.mergeUnfoldKeys(open, closed, (k) => k !== "a2"), ["a", "a1", "b"], "播完的不再保留");
  assert.deepEqual(uf.mergeUnfoldKeys(["x", "a"], ["a"]), ["x", "a"], "开头离开的行留在最前");
  assert.deepEqual(uf.mergeUnfoldKeys(["a", "b"], ["b", "a", "c"]), ["b", "a", "c"], "新顺序为准");
});

await check("Unfold 展开: 下方行从原位平滑让位, 子行自上而下依次出现且不和下方行叠在一起, 终点归位", () => {
  const o = uf.resolveUnfold();
  const plan = uf.planUnfold(expandItems(3, 2), VIEW, o);
  assert.equal(plan.duration, uf.unfoldDuration(o, 3));
  assert.equal(plan.tracks.has("P"), false, "父行不动不出轨道");
  const t0 = plan.tracks.get("t0")!;
  assert.equal(t0.fades, false, "只移动的行不写 opacity");
  assert.ok(near(t0.frames[0].y, -ROW_STEP * 3) && near(t0.frames.at(-1)!.y, 0), "下方行从原位走到新位置");
  const seen = [0, 1, 2].map((i) => firstSeen(plan, `c${i}`));
  assert.ok(seen[0] < seen[1] && seen[1] < seen[2], `自上而下: ${seen.map(Math.round).join(" < ")}`);
  assert.ok(seen[2] < plan.duration, "最后一行在让位结束前开始出现");
  for (let t = 0; t <= plan.end; t += 4) {
    const front = ROW_STEP * 4 + at(plan, "t0", t).y;
    let lastY = -Infinity;
    for (let i = 0; i < 3; i++) {
      const c = at(plan, `c${i}`, t);
      const top = ROW_STEP * (i + 1) + c.y;
      if (c.opacity > 0) assert.ok(front >= top + ROW_H / 2 - 0.5, `t=${t} c${i} 出现时下方行已让开一半以上`);
      assert.ok(top > lastY, "子行之间不交叉");
      lastY = top;
    }
  }
  for (const k of ["c0", "c1", "c2"]) {
    const end = plan.tracks.get(k)!.frames.at(-1)!;
    assert.deepEqual([end.y, end.opacity], [0, 1], `${k} 终点归位`);
  }
  assert.ok(plan.tracks.get("c0")!.frames[0].y < 0, "slide: 新行从上方一点滑入");
  const fade = uf.planUnfold(expandItems(3, 2), VIEW, uf.resolveUnfold("fade"));
  assert.ok(fade.tracks.get("c0")!.frames.every((f) => f.y === 0), "fade: 原地淡入");
  assert.equal(uf.planUnfold(expandItems(3, 2), VIEW, uf.resolveUnfold("none")).tracks.size, 0, "none: 没有动画");
});

await check("Unfold 收起: 反向, 下方行收上来, 子行自下而上淡出, 在被盖住前已淡完; 离开的行播完前一直在", () => {
  const items: UItem[] = [
    { key: "P", phase: "stay", top: 0, height: ROW_H, y: 0 },
    ...[0, 1, 2].map((i): UItem => ({ key: `c${i}`, phase: "exit", top: ROW_STEP * (i + 1), height: ROW_H, y: 0 })),
    { key: "t0", phase: "stay", top: ROW_STEP * 4, height: ROW_H, y: 0 },
  ];
  const o = uf.resolveUnfold();
  const plan = uf.planUnfold(items, VIEW, o);
  assert.ok(plan.duration < uf.unfoldDuration(o, 3), "纯收起比展开快一点");
  assert.ok(near(plan.tracks.get("t0")!.frames.at(-1)!.y, -ROW_STEP * 3), "下方行收到父行下面");
  const gone = [0, 1, 2].map((i) => {
    const tr = plan.tracks.get(`c${i}`)!;
    return tr.frames.find((f) => f.opacity === 0)!.offset * tr.duration;
  });
  assert.ok(gone[2] <= gone[1] && gone[1] <= gone[0], `自下而上: ${gone.map(Math.round).join(" >= ")}`);
  assert.ok(gone[0] <= plan.end && plan.end >= plan.duration, "end 覆盖最后一行淡完");
  for (let t = 0; t <= plan.end; t += 4) {
    const front = ROW_STEP * 4 + at(plan, "t0", t).y;
    for (let i = 0; i < 3; i++) {
      const c = at(plan, `c${i}`, t);
      if (front < ROW_STEP * (i + 1) + ROW_H / 2 - 0.5) assert.ok(c.opacity < 0.02, `t=${t} c${i} 被盖过一半时已淡完`);
    }
  }
});

await check("Unfold 打断: 从当前看到的位置和不透明度接着走, 第一帧不跳", () => {
  // 收起到一半又展开: c0 已半透明且被下方行盖住一部分, 下方行在中途
  const items: UItem[] = [
    { key: "P", phase: "stay", top: 0, height: ROW_H, y: 0 },
    { key: "c0", phase: "stay", top: ROW_STEP, height: ROW_H, y: -3, opacity: 0.4 },
    { key: "t0", phase: "stay", top: ROW_STEP * 2, height: ROW_H, y: -20 },
  ];
  const plan = uf.planUnfold(items, VIEW, uf.resolveUnfold());
  const c0 = plan.tracks.get("c0")!;
  assert.ok(near(c0.frames[0].y, -3) && near(c0.frames[0].opacity, 0.4), "c0 从当前状态出发");
  assert.deepEqual([c0.frames.at(-1)!.y, c0.frames.at(-1)!.opacity], [0, 1]);
  assert.ok(near(plan.tracks.get("t0")!.frames[0].y, -20), "下方行从中途出发");
  const s = uf.sampleUnfold({ duration: 100, fades: true, frames: [{ offset: 0, y: -10, opacity: 0 }, { offset: 0.5, y: -5, opacity: 1 }, { offset: 1, y: 0, opacity: 1 }] }, 25);
  assert.ok(near(s.y, -7.5) && near(s.opacity, 0.5), "sampleUnfold 线性插值");
});

await check("Unfold 大量子行: 200 个孩子也封顶时长, 下方行只走到视口底部, 视口外的行不出轨道", () => {
  const o = uf.resolveUnfold();
  const view = { top: 0, bottom: 400 };
  const plan = uf.planUnfold(expandItems(200, 3), view, o);
  assert.ok(plan.duration <= o.maxDuration && plan.end <= o.maxDuration + 200, "时长封顶");
  const t0 = plan.tracks.get("t0")!;
  assert.ok(near(ROW_STEP * 201 + t0.frames.at(-1)!.y, view.bottom, 0.5), "下方行的终点停在视口底部 (之后在视口外一步到位)");
  assert.ok(near(t0.frames[0].y, -ROW_STEP * 200), "从原位出发");
  assert.equal(plan.tracks.has("t2"), true);
  assert.equal(plan.tracks.has("c150"), false, "视口外的子行不出轨道");
  const seen = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => firstSeen(plan, `c${i}`));
  for (let i = 1; i < seen.length; i++) assert.ok(seen[i] >= seen[i - 1], "视口内仍自上而下");
  const span = seen[9] - seen[0];
  assert.ok(span > 40, `视口内的十行不是一闪而过 (${Math.round(span)}ms)`);
});

await check("CodeEditor 装饰: {{变量}} 与 {{#if}} 分开着色, 切开语法 token, 没高亮时整行切", () => {
  const text = "hi {{name}}, {{#if vip}}vip{{/if}}"
  const r = ce.decorationRanges(text, ce.TEMPLATE_DECORATIONS)
  assert.deepEqual(r.map(([a, b]) => text.slice(a, b)), ["{{name}}", "{{#if vip}}", "{{/if}}"])
  assert.ok(r[0][2].includes("brand") && r[1][2].includes("info") && r[2][2].includes("info"))
  const tokens = [{ content: "hi {{na", style: { c: "1" } }, { content: "me}}, ", style: { c: "2" } }, { content: "{{#if vip}}vip{{/if}}" }]
  const segs = ce.decorateLine(text, tokens, ce.TEMPLATE_DECORATIONS)
  assert.equal(segs.map((x) => x.content).join(""), text, "切完拼回原文")
  assert.deepEqual(segs.filter((x) => x.className).map((x) => x.content), ["{{na", "me}}", "{{#if vip}}", "{{/if}}"])
  assert.deepEqual(segs[0], { content: "hi ", style: { c: "1" }, fontStyle: undefined })
  assert.deepEqual(ce.decorateLine("a {{x}} b", null, ce.TEMPLATE_DECORATIONS).map((x) => [x.content, !!x.className]), [["a ", false], ["{{x}}", true], [" b", false]])
  assert.deepEqual(ce.decorateLine("", null, ce.TEMPLATE_DECORATIONS), [])
  assert.deepEqual(ce.decorationRanges("{{a}}", [{ pattern: /\{\{a\}\}/, className: "x" }]).length, 1, "没带 g 的正则也全找")
})

await check("CodeEditor 并排 diff: 连续删加配对, 多出的一边留空, 上下文两边都有", () => {
  const rows = [
    { kind: "ctx" as const, text: "a", oldNo: 1, newNo: 1 },
    { kind: "del" as const, text: "b", oldNo: 2 },
    { kind: "del" as const, text: "c", oldNo: 3 },
    { kind: "add" as const, text: "B", newNo: 2 },
    { kind: "hunk" as const, text: "… 3 行未改动" },
    { kind: "add" as const, text: "z", newNo: 9 },
  ]
  const p = ce.pairRows(rows)
  assert.equal(p.length, 5)
  assert.deepEqual(p[1], { kind: "pair", left: rows[1], right: rows[3] })
  assert.deepEqual(p[2], { kind: "pair", left: rows[2], right: undefined })
  assert.deepEqual(p[3], { kind: "hunk", text: "… 3 行未改动" })
  assert.deepEqual(p[4], { kind: "pair", left: undefined, right: rows[5] })
})

await check("CodeEditor Tab: 光标处插空格, 跨行整块缩进与反缩进, 选区跟着走", () => {
  const run = (v: string, a: number, b: number, out: boolean) => {
    const e = ce.indent(v, a, b, "  ", out)
    return e && { value: ce.applyEdit(v, e), start: e.start, end: e.end }
  }
  assert.deepEqual(run("ab", 1, 1, false), { value: "a  b", start: 3, end: 3 })
  assert.deepEqual(run("x\ny\nz", 0, 3, false), { value: "  x\n  y\nz", start: 2, end: 7 })
  assert.deepEqual(run("  x\n y\nz", 0, 5, true), { value: "x\ny\nz", start: 0, end: 2 })
  assert.deepEqual(run("q\n    w", 6, 6, true), { value: "q\n  w", start: 4, end: 4 }, "单行反缩进只动所在行")
  assert.equal(run("abc", 1, 1, true), null, "没有可反缩进的")
  assert.equal(ce.singleLine("a\nb\r\nc"), "a b c")
})

await check("增量高亮行对齐: 开头与结尾两头复用, 中间插行只让新行等高亮", () => {
  assert.deepEqual(hlm.alignLines(["a", "b", "c"], ["a", "X", "b", "c"]), [0, -1, 1, 2])
  assert.deepEqual(hlm.alignLines(["a", "b"], ["a", "b", "c"]), [0, 1, -1], "流式追加")
  assert.deepEqual(hlm.alignLines(["a", "b", "c"], ["a", "c"]), [0, 2])
  assert.deepEqual(hlm.alignLines(["x", "x"], ["x", "x", "x"]), [0, 1, -1], "重复行不重叠复用")
  assert.deepEqual(hlm.alignLines([], ["a"]), [-1])
})

await check("Terminal 配色: 每个键都先读 --terminal-<键>, 再落到 HX-UI 令牌; 暗底 bright 往前景靠, 亮底 white 压暗", () => {
  const dark = tmm.terminalThemeExprs(true)
  const light = tmm.terminalThemeExprs(false)
  assert.equal(Object.keys(dark).length, 9 + 16)
  for (const [k, v] of Object.entries(dark)) assert.match(v, /^var\(--terminal-[a-z-]+, /, k)
  assert.equal(dark.background, "var(--terminal-background, var(--background))")
  assert.ok(dark.brightRed.startsWith("var(--terminal-bright-red, color-mix(in oklch, var(--destructive) 72%, var(--foreground))"))
  assert.ok(dark.red.includes("--destructive") && dark.green.includes("--success") && dark.blue.includes("--info") && dark.yellow.includes("--warning"))
  assert.notEqual(dark.white, light.white, "亮底上的 white 另算")
  assert.ok(dark.selectionBackground.includes("--brand") && dark.selectionBackground.includes("transparent"), "选区半透明")
  assert.equal(tmm.isDarkRgb(0, 0, 0), true)
  assert.equal(tmm.isDarkRgb(253, 253, 253), false)
})

await check("Terminal 抽屉高度: 夹到上下限并取整, 上限小于下限时以下限为准, 非数退回下限", () => {
  assert.equal(tmm.clampHeight(100, 160, 640), 160)
  assert.equal(tmm.clampHeight(900, 160, 640), 640)
  assert.equal(tmm.clampHeight(300.6, 160, 640), 301)
  assert.equal(tmm.clampHeight(300, 160, 120), 160)
  assert.equal(tmm.clampHeight(Number.NaN, 160, 640), 160)
  assert.equal(tmm.clampHeight(Number.POSITIVE_INFINITY, 160, 640), 640)
})

await check("Terminal 快捷键条: 方向键分普通 / 应用光标模式, 粘住的 Ctrl 只组合单个字母或符号", () => {
  assert.equal(tmm.keySequence("up"), "\x1b[A")
  assert.equal(tmm.keySequence("left", true), "\x1bOD")
  assert.equal(tmm.keySequence("esc"), "\x1b")
  assert.equal(tmm.keySequence("tab"), "\t")
  assert.equal(tmm.keySequence("ctrl-c"), "\x03")
  assert.equal(tmm.ctrlChord("c"), "\x03")
  assert.equal(tmm.ctrlChord("D"), "\x04")
  assert.equal(tmm.ctrlChord("["), "\x1b")
  assert.equal(tmm.ctrlChord(" "), "\x00")
  assert.equal(tmm.ctrlChord("1"), null)
  assert.equal(tmm.ctrlChord("ß"), null, "非 ASCII 字母不组合 (toUpperCase 会把 ß 变成 SS)")
  assert.equal(tmm.ctrlChord("é"), null)
  assert.equal(tmm.ctrlChord("ab"), null, "粘贴的一串不组合")
  assert.equal(tmm.exitLabel({ code: 2 }), "进程已退出, 退出码 2")
  assert.equal(tmm.exitLabel({ code: 0 }), "进程已结束, 退出码 0")
  assert.equal(tmm.exitLabel({ code: null, reason: "连接已断开" }), "连接已断开")
})

const cr = await import("../src/components/ui/column-resize-model.ts");
const COLS = [
  { id: "pick", width: 16, min: 16, resizable: false },
  { id: "state", width: 72, min: 56, max: 160 },
  { id: "title", flex: true, min: 160 },
  { id: "last", width: 72, min: 56 },
];

await check("column-resize: 默认模板, 弹性列占剩余, 没有填充轨道", () => {
  assert.equal(cr.columnTemplate(COLS, {}), "16px 72px minmax(160px,1fr) 72px");
});

await check("column-resize: 弹性列拖过变固定, 末尾补填充轨道, 前面列位置不变", () => {
  assert.equal(cr.columnTemplate(COLS, { title: 300 }), "16px 72px 300px 72px minmax(0,1fr)");
});

await check("column-resize: 夹紧 min / max, 自适应时这一列换 max-content", () => {
  assert.equal(cr.columnTemplate(COLS, { state: 10, last: 5000 }), `16px 56px minmax(160px,1fr) ${cr.DEFAULT_MAX}px`);
  assert.equal(cr.columnTemplate(COLS, {}, "state"), "16px max-content minmax(160px,1fr) 72px");
  assert.equal(cr.columnTemplate(COLS, {}, "title"), "16px 72px max-content 72px minmax(0,1fr)");
});

await check("column-resize: 存储解析丢掉坏数据, 不可拖列和未知列", () => {
  assert.deepEqual(cr.parseWidths('{"state":120,"pick":40,"x":9,"last":"a","title":99.6}', COLS), { state: 120, title: 160 });
  assert.deepEqual(cr.parseWidths("not json", COLS), {});
  assert.deepEqual(cr.parseWidths("[1,2]", COLS), {});
  assert.deepEqual(cr.parseWidths(null, COLS), {});
});

await check("column-resize: withWidth 回默认, 方向键步长", () => {
  const w = cr.withWidth({ state: 100 }, COLS[1], undefined);
  assert.deepEqual(w, {});
  assert.equal(cr.keyWidth(COLS[1], 100, 1, false), 108);
  assert.equal(cr.keyWidth(COLS[1], 100, -1, true), 68);
  assert.equal(cr.keyWidth(COLS[1], 60, -1, true), 56);
});

const mm = await import("../src/components/ui/masonry-model.ts");
const H = (o: Record<string, number>) => new Map<string | number, number>(Object.entries(o));

await check("masonry: 容器宽度断点取列数, 固定列数", () => {
  const cols = { 0: 2, 720: 2, 1024: 3 };
  assert.equal(mm.columnCount(0, cols), 2);
  assert.equal(mm.columnCount(1023, cols), 2);
  assert.equal(mm.columnCount(1024, cols), 3);
  assert.equal(mm.columnCount(300, { 480: 2, 900: 4 }), 2, "比最小断点还窄时取最小断点");
  assert.equal(mm.columnCount(9999, 3), 3);
});

await check("masonry: 追加一页时已有卡片不换列, 新卡依次进最短列", () => {
  const h1 = H({ a: 300, b: 100, c: 120, d: 80, e: 200, f: 90 });
  const p1 = mm.placeNew(new Map(), ["a", "b", "c", "d", "e", "f"], h1, 3, 10);
  assert.deepEqual([...p1], [["a", 0], ["b", 1], ["c", 2], ["d", 1], ["e", 2], ["f", 1]]);
  // 下一页到了, 并且前一页的卡高度也变了 (图片加载): 已有分配一个都不动
  const h2 = new Map([...h1, ["a", 50], ["g", 100], ["h", 100]]);
  const p2 = mm.placeNew(p1, ["a", "b", "c", "d", "e", "f", "g", "h"], h2, 3, 10);
  for (const [k, c] of p1) assert.equal(p2.get(k), c, `${k} 换列了`);
  // 列高 (含 gap): 0 列 60, 1 列 300, 2 列 340 -> g, h 都进 0 列
  assert.equal(p2.get("g"), 0);
  assert.equal(p2.get("h"), 0);
  assert.equal(mm.placeNew(p2, ["a", "b", "c", "d", "e", "f", "g", "h"], h2, 3, 10), p2, "没有新 key 时返回同一张表");
});

await check("masonry: 列数变化才整体重排", () => {
  const keys = ["a", "b", "c", "d", "e", "f"];
  const h = H({ a: 300, b: 100, c: 120, d: 80, e: 200, f: 90 });
  const three = mm.relayout(keys, h, 3, 10);
  const two = mm.relayout(keys, h, 2, 10);
  assert.deepEqual([...two], [["a", 0], ["b", 1], ["c", 1], ["d", 1], ["e", 0], ["f", 1]]);
  assert.notDeepEqual([...two], [...three]);
  // 旧表里列号越界的 key 视为未分配 (宿主列数变了却没清表时也不会放进不存在的列)
  const stale = mm.placeNew(three, keys, h, 2, 10);
  for (const c of stale.values()) assert.ok(c < 2);
});

await check("masonry: 卡片高度变化只移动同一列后面的卡", () => {
  const keys = ["a", "b", "c", "d", "e", "f"];
  const h = H({ a: 300, b: 100, c: 120, d: 80, e: 200, f: 90 });
  const assign = mm.relayout(keys, h, 3, 10);
  const before = mm.positions(keys, assign, h, 3, 10);
  const grown = new Map([...h, ["b", 160]]); // b 在 1 列, 后面同列有 d, f
  const after = mm.positions(keys, assign, grown, 3, 10);
  const top = (p: typeof before, k: string) => p.items.get(k)!.top;
  for (const k of ["a", "c", "e", "b"]) assert.equal(top(after, k), top(before, k), `${k} 不该动`);
  for (const k of ["d", "f"]) assert.equal(top(after, k), top(before, k) + 60, `${k} 该下移 60`);
  assert.deepEqual(after.columns, [before.columns[0], before.columns[1] + 60, before.columns[2]]);
  assert.equal(mm.contentHeight(after.columns, 10), Math.max(...after.columns) - 10);
});

await check("masonry: 占位卡从最短列开始放", () => {
  const sk = mm.placeSkeletons([310, 120, 200], [100, 100], 10);
  assert.deepEqual(sk.items, [{ col: 1, top: 120 }, { col: 2, top: 200 }]);
  assert.deepEqual(sk.columns, [310, 230, 310]);
});

const sam = await import("../src/components/ui/stat-actions-model.ts");

await check("stat-actions formatCount: 999 原样, 9999 → 1 万, 12345 → 1.2 万, 亿进位, 繁体 / 其他 locale", () => {
  assert.equal(sam.formatCount(999), "999");
  assert.equal(sam.formatCount(9994), "9994");
  assert.equal(sam.formatCount(9999), "1 万");
  assert.equal(sam.formatCount(12345), "1.2 万");
  assert.equal(sam.formatCount(1234567), "123 万");
  assert.equal(sam.formatCount(99940000), "9994 万");
  assert.equal(sam.formatCount(99950000), "1 亿");
  assert.equal(sam.formatCount(340000000), "3.4 亿");
  assert.equal(sam.formatCount(12345, "zh-TW"), "1.2 萬");
  assert.equal(sam.formatCount(12345, "en"), "12.3K");
  assert.equal(sam.formatCount(Number.NaN), "");
  assert.equal(sam.statLabel("赞同", "6"), "赞同, 6");
  assert.equal(sam.statLabel("群里", "14", "条"), "群里, 14 条");
  assert.equal(sam.statLabel("分享", null), "分享");
});

const mtm = await import("../src/components/ui/metric-model.ts");

await check("metric sparkPath: 归一到框内, 最小值贴底 (留 pad), 最大值贴顶, 面积收口到底边", () => {
  const { line, area } = mtm.sparkPath([0, 10, 5], 100, 20, 2);
  assert.equal(line, "M0 18 L50 2 L100 10");
  assert.equal(area, "M0 18 L50 2 L100 10 L100 20 L0 20 Z");
});

await check("metric sparkPath: 全相等画中线, 少于 2 个有限值为空, 非有限值跳过但保留横向位置", () => {
  assert.equal(mtm.sparkPath([3, 3, 3], 10, 10).line, "M0 5 L5 5 L10 5");
  assert.deepEqual(mtm.sparkPath([7], 10, 10), { line: "", area: "" });
  assert.deepEqual(mtm.sparkPath([Number.NaN, 1], 10, 10), { line: "", area: "" });
  assert.equal(mtm.sparkPath([0, Number.NaN, 4], 8, 10, 0).line, "M0 10 L8 0");
  assert.deepEqual(mtm.sparkPath([1, 2], 0, 10), { line: "", area: "" });
});

await check("metric trendTone: 涨 success 跌 destructive 平 muted, invert 互换, 显式 tone 优先", () => {
  assert.equal(mtm.trendTone("up"), "success");
  assert.equal(mtm.trendTone("down"), "destructive");
  assert.equal(mtm.trendTone("flat"), "muted");
  assert.equal(mtm.trendTone(undefined), "muted");
  assert.equal(mtm.trendTone("up", true), "destructive");
  assert.equal(mtm.trendTone("down", true), "success");
  assert.equal(mtm.trendTone("up", false, "warning"), "warning");
  assert.equal(mtm.TREND_LABEL.up, "上升");
});

const sp = await import("../src/motion/springs.ts");
await check("弹簧令牌: 换算回 motion/react 参数与 2.33.0 手写值相同, gentle 与 KT 的 (2π/0.6)² 一致", () => {
  const km = (t: { stiffness: number; damping: number; mass: number }) => [t.stiffness, t.damping, t.mass];
  assert.deepEqual(km(sp.springOf(sp.SPRING_TOKENS.snappy, 0.8)), [520, 34, 0.8]);
  assert.deepEqual(km(sp.springOf(sp.SPRING_TOKENS.smooth)), [260, 30, 1]);
  assert.deepEqual(km(sp.springOf(sp.SPRING_TOKENS.bouncy)), [300, 16, 1]);
  assert.deepEqual(km(sp.springOf(sp.SPRING_TOKENS.gentle)), [110, 21, 1]);
  assert.deepEqual(Object.keys(sp.SPRING_TOKENS), ["snappy", "smooth", "bouncy", "gentle"]);
});

console.log(`\n${passed} checks passed`);
