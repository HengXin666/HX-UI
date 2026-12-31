/**
 * 窗口材质与字号的自检.  Run: node scripts/material-check.ts
 * 覆盖: THEME_MATERIALS 与 material.css 的档位一一对应, 缺省档声明了全部数值令牌且各档只覆盖它声明过的,
 * SHELL_LOOKS 三档的映射与覆盖变量都是已声明的令牌, shellLookAttrs 的字号钳制, 字号阶在不写 --hx-font-size 时等于 Tailwind 默认值,
 * 组件材质规则只挑 data-slot / data-hx-region, 不写 data-material 时一条都不命中, tokens.json 的 material 段.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const m = await import("../src/hooks/material.ts");
const { exportTokens } = await import("./export-tokens.ts");
const css = readFileSync(join(ROOT, "src/styles/material.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const theme = readFileSync(join(ROOT, "src/styles/theme.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

let passed = 0;
function check(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`ok   ${name}`);
  } catch (e) {
    console.error(`FAIL ${name}\n${e instanceof Error ? (e.stack ?? e.message) : String(e)}`);
    process.exit(1);
  }
}

/** material.css 顶层的 [data-material(="x")] 块: 档名 -> 声明的变量 */
function levels(): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  for (const r of css.matchAll(/(?<=^|\})\s*(\[data-material(?:="([a-z]+)")?\])\s*\{([^{}]*)\}/g)) {
    const name = r[2] ?? "";
    out[name] = { ...out[name], ...Object.fromEntries([...r[3].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((d) => [d[1], d[2].trim()])) };
  }
  return out;
}

check("THEME_MATERIALS 与 material.css 的档位一致, flat 就是缺省档", () => {
  const lv = levels();
  assert.deepEqual(Object.keys(lv).filter(Boolean).sort(), m.THEME_MATERIALS.filter((x) => x !== "flat").sort());
  assert.ok(Object.keys(lv[""]).length >= 15);
});

check("各档只覆盖缺省档声明过的令牌 (宿主拿缺省档的名字就能单项覆盖)", () => {
  const lv = levels();
  for (const [name, vars] of Object.entries(lv)) for (const k of Object.keys(vars)) assert.ok(k in lv[""], `${name}: ${k}`);
});

check("写在 <html> 上: 每档在 :root:root[data-material...][data-material] (0,4,0) 再写一次 --radius, 值与该档一致", () => {
  const lv = levels();
  const root: Record<string, string> = {};
  for (const r of css.matchAll(/:root:root\[data-material(?:="([a-z]+)")?\]\[data-material\]\s*\{\s*--radius:\s*([^;]+);\s*\}/g)) root[r[1] ?? ""] = r[2].trim();
  assert.deepEqual(Object.keys(root).sort(), Object.keys(lv).sort());
  for (const name of Object.keys(lv)) assert.equal(root[name], lv[name]["--radius"] ?? lv[""]["--radius"], name || "flat");
});

check("SHELL_LOOKS: 平面 = flat 且缝 / 圆角为 0, 内容面取外壳底; 嵌板 = flat; 壁纸 = glass 且要铺壁纸层; 覆盖变量都已声明", () => {
  const base = levels()[""];
  assert.equal(m.SHELL_LOOKS.flat.material, "flat");
  assert.equal(m.SHELL_LOOKS.flat.vars["--hx-sheet-gap"], "0px");
  assert.equal(m.SHELL_LOOKS.flat.vars["--hx-sheet-radius"], "0px");
  assert.match(m.SHELL_LOOKS.flat.vars["--hx-sheet-bg"], /--canvas/);
  assert.deepEqual(m.SHELL_LOOKS.inset, { label: "嵌板", material: "flat", vars: {}, wallpaper: false });
  assert.equal(m.SHELL_LOOKS.wallpaper.material, "glass");
  assert.equal(m.SHELL_LOOKS.wallpaper.wallpaper, true);
  for (const look of Object.values(m.SHELL_LOOKS)) for (const k of Object.keys(look.vars)) assert.ok(k in base, k);
});

check("shellLookAttrs: 属性 + 覆盖变量 + 字号 (钳到 11..18px), 未知档退回嵌板", () => {
  assert.deepEqual(m.shellLookAttrs("inset"), { "data-material": "flat", style: {} });
  assert.equal(m.shellLookAttrs("wallpaper", 13).style[m.FONT_SIZE_VAR], "13px");
  assert.equal(m.shellLookAttrs("flat", 40).style[m.FONT_SIZE_VAR], "18px");
  assert.equal(m.shellLookAttrs("flat", 2).style["--hx-font-size"], "11px");
  assert.equal(m.shellLookAttrs("nope" as never)["data-material"], "flat");
});

check("字号阶: 不写 --hx-font-size 时 text-xs / sm / base / lg / xl 与 Tailwind 默认值相同", () => {
  const rem = (expr: string) => {
    const v = expr.replace(/var\(--hx-font-size,\s*([\d.]+)rem\)/, "$1").replace(/calc\(|\)|rem/g, "");
    return Function(`return ${v}`)() as number;
  };
  const tw: Record<string, number> = { xs: 0.75, sm: 0.875, base: 1, lg: 1.125, xl: 1.25 };
  for (const [k, want] of Object.entries(tw)) {
    const decl = theme.match(new RegExp(`--text-${k}:\\s*([^;]+);`))?.[1];
    assert.ok(decl, `--text-${k}`);
    assert.ok(Math.abs(rem(decl) - want) < 1e-9, `--text-${k}: ${decl}`);
  }
});

check("组件材质规则都以 [data-material] 开头, 只按 data-slot / data-hx-region 挑元素", () => {
  const layer = css.slice(css.indexOf("@layer utilities"), css.indexOf("[data-slot=\"shell-backdrop\"] {"));
  const selectors = [...layer.matchAll(/([^{}@]+)\{/g)].map((x) => x[1].trim()).filter((x) => x && !/^(layer|media)\b/.test(x));
  assert.ok(selectors.length > 8);
  for (const sel of selectors) {
    assert.ok(sel.startsWith("[data-material"), sel);
    assert.ok(/data-slot|data-hx-region/.test(sel), sel);
  }
});

check("减少透明度: 模糊归零, 面不透明", () => {
  const block = css.match(/prefers-reduced-transparency: reduce\)\s*\{\s*\[data-material\][^{]*\{([^{}]*)\}/)?.[1] ?? "";
  for (const k of ["--hx-blur-sidebar", "--hx-blur-surface", "--hx-blur-overlay"]) assert.match(block, new RegExp(`${k}:\\s*0px`));
  for (const k of ["--hx-sheet-alpha", "--hx-sidebar-alpha", "--hx-shell-alpha"]) assert.match(block, new RegExp(`${k}:\\s*100%`));
});

check("tokens.json: material 段每档是合并后的完整一套", () => {
  const dir = join(tmpdir(), "hx-ui-material-check");
  exportTokens(dir);
  const t = JSON.parse(readFileSync(join(dir, "tokens.json"), "utf8"));
  assert.equal(t.material.attribute, "data-material");
  assert.equal(t.material.fontSizeVar, m.FONT_SIZE_VAR);
  assert.deepEqual(Object.keys(t.material.levels).sort(), [...m.THEME_MATERIALS].sort());
  const n = Object.keys(t.material.levels.flat).length;
  for (const lv of Object.values(t.material.levels) as Record<string, string>[]) assert.equal(Object.keys(lv).length, n);
  assert.equal(t.material.levels.glass["hx-blur-overlay"], "24px");
  assert.equal(t.material.levels.solid["radius"], "0.25rem");
});

console.log(`\n${passed} checks passed`);
