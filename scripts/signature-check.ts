/**
 * 签名板 (src/components/ui/signature-pad-model.ts) 的纯逻辑自检: 墨迹宽度随速度 / 压感, 填充轮廓, 外接框与导出, 落点.
 * Run: node scripts/signature-check.ts   (Node 22.18+, 直接跑 TS). node:assert, 第一个失败就 exit 1.
 */
import assert from "node:assert/strict"

let passed = 0
async function check(name: string, fn: () => void | Promise<void>) {
  try {
    await fn()
    passed++
    console.log(`ok   ${name}`)
  } catch (e) {
    console.error(`FAIL ${name}\n${e instanceof Error ? (e.stack ?? e.message) : String(e)}`)
    process.exit(1)
  }
}

const sig = await import("../src/components/ui/signature-pad-model.ts")
type Pt = import("../src/components/ui/signature-pad-model.ts").SignaturePoint
/** 一条横线: 每 dt ms 走 step px; 鼠标压力 0.5 */
const line = (n: number, step: number, dt: number, p = 0.5): Pt[] => Array.from({ length: n }, (_, i) => ({ x: 10 + i * step, y: 40, t: i * dt, p }))
const meanWidth = (pts: Pt[], ink = sig.DEFAULT_INK) => {
  const w = sig.strokeWidths(pts, ink).slice(5)
  return w.reduce((a, b) => a + b, 0) / w.length
}

await check("签名墨迹: 慢写粗, 快写细, 都在 min..max 之内; 等宽模式不随速度变", () => {
  const slow = meanWidth(line(40, 2, 16))
  const fast = meanWidth(line(40, 12, 4))
  assert.ok(slow > fast + 0.8, `slow ${slow} fast ${fast}`)
  for (const w of sig.strokeWidths(line(40, 12, 4))) assert.ok(w >= sig.DEFAULT_INK.minWidth - 1e-9 && w <= sig.DEFAULT_INK.maxWidth + 1e-9)
  const flat = { ...sig.DEFAULT_INK, pressure: "none" as const }
  assert.equal(meanWidth(line(40, 2, 16), flat).toFixed(3), meanWidth(line(40, 12, 4), flat).toFixed(3))
})

await check("签名墨迹: 有真实压感 (触控笔) 时按压感, 鼠标固定 0.5 时按速度", () => {
  assert.equal(sig.hasRealPressure(line(5, 2, 16)), false)
  assert.equal(sig.hasRealPressure(line(5, 2, 16, 0.9)), true)
  const light = meanWidth(line(40, 2, 16, 0.1))
  const heavy = meanWidth(line(40, 2, 16, 0.95))
  assert.ok(heavy > light + 1, `light ${light} heavy ${heavy}`)
})

await check("签名轮廓: 一笔是闭合的填充 path, 单点画成圆点, 空笔画为空串", () => {
  const d = sig.strokePath(line(30, 3, 10))
  assert.match(d, /^M[\d.]+ [\d.]+Q/)
  assert.ok(d.endsWith("Z"))
  assert.equal((d.match(/A/g) ?? []).length, 2, "首尾两个圆头")
  assert.match(sig.strokePath([{ x: 5, y: 5, t: 0, p: 0.5 }]), /^M[\d.]+ 5a/)
  assert.equal(sig.strokePath([]), "")
  assert.equal(sig.signaturePath([line(10, 3, 10), []]).split("Z").length - 1, 1)
})

await check("签名导出: 外接框含线宽, 平移后从原点开始, SVG 自带 viewBox 与转义的颜色", () => {
  const strokes = [line(30, 3, 10)]
  const b = sig.signatureBounds(strokes)!
  assert.ok(b.x < 10 && b.x > 8 && b.width > 87 && b.height > 1)
  assert.equal(sig.signatureBounds([]), null)
  const moved = sig.translateStrokes(strokes, -b.x, -b.y)
  const b2 = sig.signatureBounds(moved)!
  assert.ok(Math.abs(b2.x) < 1e-6 && Math.abs(b2.y) < 1e-6)
  const svg = sig.pathToSvg("M0 0Z", { width: 10.123, height: 5, color: 'a"b' })
  assert.match(svg, /viewBox="0 0 10.12 5"/)
  assert.match(svg, /fill="a&quot;b"/)
  assert.match(sig.textToSvg("<Imani>", { family: "Segoe Script", size: 40 }, { width: 100, height: 50 }), /&lt;Imani&gt;/)
})

await check("签名落点: 按宽高比 contain 进盒子, start 靠左, center 居中, 纵向居中", () => {
  assert.deepEqual(sig.fitRect({ left: 0, top: 0, width: 100, height: 40 }, 4, "start"), { left: 0, top: 7.5, width: 100, height: 25 })
  assert.deepEqual(sig.fitRect({ left: 10, top: 0, width: 100, height: 20 }, 2, "center"), { left: 40, top: 0, width: 40, height: 20 })
})

console.log(`\n${passed} checks passed`)
