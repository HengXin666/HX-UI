/**
 * 主题里服务端也要用的部分: 类型, 默认 localStorage 键, 首屏防闪烁脚本.
 * 不写 "use client": Next.js App Router 的 layout (服务端组件) 要能直接拿到 themeScript 这个字符串内联进 <head>.
 */
export type ThemeMode = "light" | "dark" | "system";
export type ThemeAccent = "indigo" | "emerald" | "rose" | "amber" | "zinc" | "ink";
/**
 * 皮肤: 与强调色正交, 换材质 (中性色, 描边, 阴影, 圆角, 动效). default 是原样, quiet 和 multica 见 theme.css 与同名 css;
 * seed 的颜色全部由宿主写的 14 个 --hx-seed-* 变量推导 (seed.css, 纯函数在 seed-theme.ts), 没写时是深色优先的默认 seed.
 * DSH 不是皮肤: Agent 组件的 --hx-agent-* 令牌默认就是 DSH 的值 (agent.css), 其他控件不受影响.
 */
export type ThemeSkin = "default" | "quiet" | "multica" | "seed";

/*
 * 全部皮肤的有序清单, 文档站的切换器与导出的 tokens.json 都以 theme.css 为准, 这里只给 TS 端枚举用.
 */
export const THEME_ACCENTS: readonly ThemeAccent[] = ["indigo", "emerald", "rose", "amber", "zinc", "ink"];
export const THEME_SKINS: readonly ThemeSkin[] = ["default", "quiet", "multica", "seed"];

/** ThemeProvider 默认的 localStorage 键; themeScript 读的也是它. */
export const THEME_STORAGE_KEY = "hx-theme";

/**
 * 内联到 <head> 的首屏脚本, React 挂载前定好亮暗, 强调色和皮肤, 避免闪烁. 只认默认的 THEME_STORAGE_KEY.
 * 皮肤只在存过时才写, 所以 <html data-skin="quiet"> 这样写死在标记里的默认值在用户选过之前一直有效.
 */
export const themeScript = `(()=>{try{var s=JSON.parse(localStorage.getItem("${THEME_STORAGE_KEY}")||"{}");var m=s.mode||"system";var d=m==="dark"||(m==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);var e=document.documentElement;e.classList.toggle("dark",d);e.dataset.theme=s.accent||"indigo";if(s.skin)e.dataset.skin=s.skin;}catch(_){}})()`;
