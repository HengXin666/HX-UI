/**
 * 存储扫描 (src/interactions/storage-scan/model.ts) 的纯逻辑自检: 扫描计数, 清理收缩, 减少动态效果, 路径滚动.
 * Run: node scripts/storage-scan-check.ts   (Node 22.18+, 直接跑 TS). node:assert, 第一个失败就 exit 1.
 */
import assert from "node:assert/strict"

let passed = 0
function check(name: string, fn: () => void) {
  try {
    fn()
    passed++
    console.log(`ok   ${name}`)
  } catch (e) {
    console.error(`FAIL ${name}\n${e instanceof Error ? (e.stack ?? e.message) : String(e)}`)
    process.exit(1)
  }
}

const m = await import("../src/interactions/storage-scan/model.ts")
type Cat = import("../src/interactions/storage-scan/model.ts").StorageCategory
type Cleanup = import("../src/interactions/storage-scan/model.ts").StorageCleanup

const cats: Cat[] = [
  { id: "apps", label: "Apps", size: 52.6, color: "red", paths: ["/a", "/b"] },
  { id: "photos", label: "Photos", size: 58.6, color: "red" },
  { id: "caches", label: "Caches", size: 46.8, color: "red" },
  { id: "trash", label: "Trash", size: 31.4, color: "red" },
]
const ups: Cleanup[] = [
  { category: "caches", keep: 1.2, action: "Clear", message: "", progress: "" },
  { category: "trash", action: "Empty", message: "", progress: "" },
]
const timing = { scan: 4000, overlap: 0.55, clean: 2000 }
const total = cats.reduce((s, c) => s + c.size, 0)

check("扫描: 从 0 开始, 每类只增不减, 按顺序先后计入, 结束时等于各类大小", () => {
  const scan = { kind: "scan" as const, start: 0 }
  assert.equal(m.snapshot(cats, ups, [], scan, 0, timing).total, 0)
  let prev = cats.map(() => 0)
  for (let t = 0; t <= 4000; t += 50) {
    const s = m.snapshot(cats, ups, [], scan, t, timing)
    s.sizes.forEach((v, i) => assert.ok(v >= prev[i] - 1e-9, `category ${i} shrank at ${t}`))
    prev = s.sizes
  }
  const early = m.snapshot(cats, ups, [], scan, 600, timing)
  assert.ok(early.sizes[0] > 0 && early.sizes[3] === 0, "first category counts before the last one")
  const end = m.snapshot(cats, ups, [], scan, 4000, timing)
  assert.deepEqual(end.sizes, cats.map((c) => c.size))
  assert.equal(end.active, -1)
})

check("清理: 只收缩目标类到 keep, 其它类不动, 释放量与收缩量一致, 做完后空闲态保持", () => {
  const clean = { kind: "clean" as const, start: 1000, index: 0 }
  const mid = m.snapshot(cats, ups, [], clean, 2000, timing)
  assert.ok(mid.sizes[2] < 46.8 && mid.sizes[2] > 1.2)
  assert.equal(mid.sizes[0], 52.6)
  assert.equal(mid.active, 2)
  const end = m.snapshot(cats, ups, [], clean, 3000, timing)
  assert.equal(end.sizes[2].toFixed(1), "1.2")
  assert.equal(m.freedBy(cats, ups[0]).toFixed(1), "45.6")
  const idle = m.snapshot(cats, ups, [true], { kind: "idle" }, 0, timing)
  assert.equal((total - idle.total).toFixed(1), "45.6")
  const trash = m.snapshot(cats, ups, [true, true], { kind: "idle" }, 0, timing)
  assert.equal(trash.sizes[3], 0)
})

check("减少动态效果: 时长为 0 时扫描和清理立即到终点", () => {
  const still = { ...timing, scan: 0, clean: 0 }
  assert.equal(m.phaseProgress({ kind: "scan", start: 5 }, 0, still), 1)
  assert.deepEqual(m.snapshot(cats, ups, [], { kind: "scan", start: 5 }, 0, still).sizes, cats.map((c) => c.size))
  assert.equal(m.snapshot(cats, ups, [], { kind: "clean", start: 5, index: 1 }, 0, still).sizes[3], 0)
})

check("路径滚动: 按进度依次显示, 没有路径时为空串", () => {
  assert.equal(m.pathAt(["/a", "/b"], 0), "/a")
  assert.equal(m.pathAt(["/a", "/b"], 0.6), "/b")
  assert.equal(m.pathAt(["/a", "/b"], 1), "/b")
  assert.equal(m.pathAt(undefined, 0.5), "")
})

console.log(`\n${passed} checks passed`)
