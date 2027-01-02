# Changelog

本文件记录 `@hx/ui` 每个版本对使用方可见的变化. 格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/), 版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/). 版本规则, 废弃流程与迁移段写法见 `docs/reference/versioning.md`.

每个版本按 Added / Changed / Deprecated / Removed / Fixed / Security 分段, 没有内容的段省略. 0.x 期间 minor 允许破坏性变更, 但凡有破坏, 该版本必须带 `### Migration` 段.

## 2.34.0

弹簧进令牌 (HX-UI-Qt 0.27.0 三库评审 Top10 第 2 条): 三端都叫 snappy / smooth / bouncy, 物理参数却各是一套, `tokens.json` 里也没有弹簧, 非 Web 端只能各自抄。

### 新增

- `dist/tokens.json` 的 `motion.spring`: `snappy` `smooth` `bouncy` `gentle` 四档, 每档 `response` (无阻尼周期, 秒) 与 `dampingRatio` (阻尼比), 平台无关; Compose 换算为 `spring(dampingRatio, stiffness = (2π / response)²)`。已有键不变
- `@hx/ui/motion`: `SPRING_TOKENS`, `springOf(token, mass?)` (换算成 motion/react 的 `stiffness` / `damping` / `mass`), 类型 `SpringToken` `SpringName`; 新档 `spring.gentle` (大面积慢动: 材质渐入, 图表首次描线, stiffness 110 damping 21)

### 变更

- `spring.snappy` / `smooth` / `bouncy` 改由令牌换算, 数值与之前相同 (520/34/0.8, 260/30, 300/16; smooth 与 bouncy 多写了默认的 `mass: 1`), 画面不变; `spring.follow` 只给 Web 指针跟随用, 不进令牌

## 2.33.0

seed 皮肤的图表配色修正 (HengXin666/HX-AIOA 主题插件 W1 接 seed 皮肤时发现): 强调色近灰时图表 5 色全是同一个灰。

### 修复

- 皮肤 `seed`: 图表 5 色 (`--chart-1..5`, 以及读它们的图例点, 概览块, Agent 用量图) 原来全由强调色转色相得来, 强调色近灰 (HX-AIOA 默认深色强调色 `#E4E4E7`) 时 5 个系列同一个灰, 多系列图分不清。改为固定的分类色板, 色相同 default / quiet / multica (靛 275, 青 190, 琥珀 75, 品红 330, 绿 150), 深色一档就是 `theme.css` 的暗色值, 浅色一档压暗; 强调色 OKLCH 色度 >= 0.04 时 chart-1 跟强调色, 色相离强调色 < 30 度的那一色换成靛; 亮度过底线 (深色至少 sheet + 0.34, 浅色至多 sheet - 0.34), 每个系列对 sheet >= 3:1。`seed.css` 与 `deriveSeedTokens` 同一套式子 (浏览器计算值与纯函数逐通道差 <= 1/255); default / quiet / multica 画面不变
- 新纯函数 `seedChartColors(sheet, accent)` 与常数 `SEED_CHART_PALETTE` `SEED_CHART_CHROMA_MIN` `SEED_CHART_HUE_GAP` `SEED_CHART_LIFT` `SEED_CHART_MIN_CONTRAST` (`@hx/ui/theme`; `seedChartColors` 根入口也有)
- `dist/tokens.json`: `seed.formula` 升到 `"hx-ui-seed/2"`, `seed` 段多 `chart` (色板与各常数); `skins.seed` 与 `seed.derived` 的 `chart-1..5` 换成新值, 其余键不变
- 文档站 `#/ui/seed-skin`: 图表样例 (图例点, 分组柱, 概览块) 代替原来的 5 个色块, 预设多 "灰强调色 (HX-AIOA 默认)" 与浅色版

## 2.32.0

主题即插件的底座 (HengXin666/HX-AIOA 主题插件方案 H1): seed 皮肤, 全部颜色由 14 个输入色推导。

主题即插件的外壳一层 (HengXin666/HX-AIOA 主题插件方案 H2): 窗口材质与基准字号, 和皮肤正交。

插件界面件 1.13 要映射的三个基础件 (HengXin666/HX-AIOA 插件界面件方案 H4): 指标卡, 时间线, 工具条。都是通用件, 颜色只走语义令牌。

### 新增

- 皮肤 `seed` (`data-skin="seed"`, `src/styles/seed.css`): 宿主写 14 个 `--hx-seed-*` (canvas sidebar sheet card border text text-muted accent accent-text link success warning danger code-bg) 与 `--hx-contrast` (0..1), 其余令牌 (含 `--accent` 悬停底, `--input`, `--ring`, `--sidebar-*`, `--brand-soft`, 图表 5 色) 用 `color-mix(in oklab, ...)` 推导; 没写的取默认 seed, 深色优先, 等于 HX-AIOA v4 外观原型的默认预设; 和 `data-theme` 强调色同开时听 seed (强调色就是 `--hx-seed-accent`); `ThemeSkin` 与 `THEME_SKINS` 多一个 `"seed"`
- 纯函数 (`@hx/ui/theme`, 根入口也有): `seedsFrom3` (背景 / 前景 / 强调色扩成 14 个 seed, 次文字不够 4.5 时自动往前景收), `seedVars`, `deriveSeedTokens` (与 seed.css 同一套公式, 输出 hex), `themeContrast` (9 组可读性检查), `SEED_KEYS` / `SEED_VARS` / `SEED_DEFAULTS`
- 令牌 `--canvas` (`bg-canvas`) 与 `--code-bg` (`bg-code-bg`), 外壳派生令牌 `--hx-hover` `--hx-selected` `--hx-border-subtle` `--hx-border-strong` `--hx-text-faint`; 已有皮肤里它们指向 `--sidebar` `--muted` `--accent` `--border` `--input` `--muted-foreground`, 画面不变
- `dist/tokens.json`: `skins.seed` (默认 seed 推出的完整一套) 与新段 `seed` (`formula`, 输入变量名, 默认三色, 14 个默认 seed, 推导结果); 已有键的值不变
- 文档站 `#/ui/seed-skin`: v4 的 8 个预设与自定义三色, 对比度滑块, 可读性表; 顶栏皮肤下拉多一项 Seed
- 窗口材质 `data-material` (`src/styles/material.css`): `flat` `paper` `glass` `relief` `solid` 五档, 每档一组数值令牌 (`--hx-sheet-gap` `--hx-sheet-radius` `--hx-sheet-edge` `--hx-sheet-shadow` `--hx-sheet-bg` `--hx-sheet-alpha` `--hx-sidebar-alpha` `--hx-shell-alpha` `--hx-blur-sidebar` `--hx-blur-surface` `--hx-blur-overlay` `--hx-elevation-card` `--hx-elevation-float` `--hx-noise` `--hx-hairline`, 以及 `--radius`); 作用在 `Sidebar variant="inset"` + `SidebarInset`, 卡片, 浮层, `data-hx-region="window | sidebar | sheet | popover | dialog"`; 写在 `<html>` 上时 `--radius` 盖过 `:root` 与皮肤里的值; 不写时画面不变; 系统减少透明度时模糊归零, 面不透明
- `SHELL_LOOKS` / `shellLookAttrs(look, fontSize?)` / `THEME_MATERIALS` / `FONT_SIZES` (`@hx/ui/theme`): 外观页 平面 (flat 无缝) / 嵌板 (flat) / 壁纸 (glass + 壁纸层) 的映射
- `ShellBackdrop` (`@hx/ui/ui/shell-backdrop`): 壁纸层, 外壳底色 + 图片 (`--hx-wallpaper`) 或强调色抽象渐变 + 压暗 + 侧栏一侧渐隐; server-safe
- 基准字号 `--hx-font-size`: `text-sm` 就是它, `text-xs` / `text-base` / `text-lg` / `text-xl` 按原来的差值跟着走; 不写时与 Tailwind 默认值相同
- `dist/tokens.json` 新段 `material` (每档合并后的数值令牌, 字号变量名); 已有键不变
- 文档站 `#/ui/material`: 三档与五档材质, 字号, 壁纸层
- `Metric` + `MetricGroup` (`@hx/ui/ui/metric`): 名称, 等宽数值, 单位, 变化徽标 (方向箭头 + 语气, `invert` 让涨是坏事), 迷你走势线, 说明; `variant` card / plain, `size` sm / default / lg; 只有语义 `tone`, 不收任意颜色; 纯函数 `sparkPath` / `trendTone` 在 `@hx/ui/ui/metric-model`; server-safe; 主题变量 `--hx-metric-spark` `--hx-metric-min`
- `Timeline` (`@hx/ui/ui/timeline`): 竖排节点 + 连线, 每项 标题 / 谁 / 时间 / 正文, 语气只染节点, 节点可换图标, `live` 脉冲 (减弱动效时不动), 时间在行尾或左侧一列, `density`; server-safe; 主题变量 `--hx-timeline-rail` `--hx-timeline-dot`
- `Toolbar` 与零件 `ToolbarButton` `ToolbarToggleGroup` `ToolbarToggleItem` `ToolbarSeparator` `ToolbarSpacer` `ToolbarSearch` `ToolbarLink` `ToolbarGroup` (`@hx/ui/ui/toolbar`): WAI-ARIA toolbar (Radix Toolbar), 整条一个 Tab 位, 方向键 / Home / End 移动焦点, 搜索框自己一个 Tab 位; `variant` default / outline / muted; 主题变量 `--hx-toolbar-bg`
- 文档站 `#/ui/metric` `#/ui/timeline` `#/ui/toolbar`; `dist/components.json` 多 `metric` `timeline` `toolbar` 三条变体

## 2.31.0

HX-Email 前端改用 HX-UI 时缺的两件进库, 业务特化 (HengXin666/HX-Email#48): 页头 PageHeader, 选项数组选择器 OptionSelect。统计块沿用已有的 `StatTile` (`@hx/ui/data`)。

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.31.0/hx-ui-2.31.0.tgz
```

### 新增

- `PageHeader` (`@hx/ui/ui/page-header`): 标题 + 副标题 + 右侧 `actions`, 可选 `leading` (侧栏开关 / 返回), `sticky` 吸顶毛玻璃; 390px 下标题副标题各自单行截断, 操作区不压缩, `subtitleMobile="hide"` 可隐藏副标题; server-safe; 主题变量 `--hx-page-header-{bg,border,height,blur,z}`
- `OptionSelect` (`@hx/ui/ui/option-select`): Select 的 `options` 数组写法, 值可为 `""` 或 number, `onValueChange` 回传原类型, `group` 自动分组, `null` 为受控未选; 纯函数 `toOptionKey` / `fromOptionKey` / `groupOptions` 在 `@hx/ui/ui/option-select-model`
- 文档站业务特化条目的 `issue` 可写跨仓库引用 `"owner/repo#N"`

## 2.30.0

官网与落地页用的通用令牌进库 (HengXin666/HX-AIOA#2266): 字号阶, 字距, 毛玻璃模糊, 3xl 圆角; `tokens.json` 同时导出这些与投影, 不用 Web 的端 (HX-AIOA 官网的静态构建, 安卓) 不再各自抄一份.

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.30.0/hx-ui-2.30.0.tgz
```

### 新增

- 令牌 `--text-display` (3.75rem), `--text-title` (2.125rem), `--text-heading` (1.25rem), `--text-body` (0.9375rem), `--text-small` (0.8125rem), `--text-micro` (0.75rem); Tailwind 工具类 `text-display` 等
- 令牌 `--tracking-display` (-0.04em), `--tracking-title` (-0.02em); 工具类 `tracking-display`, `tracking-title`
- 令牌 `--blur-glass` (18px); 工具类 `blur-glass`, `backdrop-blur-glass`
- 令牌 `--radius-3xl` (圆角基准 + 16px, 默认 28px); 工具类 `rounded-3xl` 跟着圆角基准走
- `dist/tokens.json` 新增 `type` (`size`, `tracking`), `blur` (px), `shadow` (`light`, `dark`, 皮肤改过的在 `skins`), `radius` 多一档 `3xl`

### 变更

- `rounded-3xl` 从 Tailwind 默认的 1.5rem 改成跟圆角基准走 (默认 28px), 与 sm 到 2xl 同一套算法; 库里只有 Agent 用户消息的编辑框用到, 圆角大 4px

## 2.29.0

FileIcon 改读 VS Code 图标主题, 默认带 Material Icon Theme (MIT), 图标按需加载 (#218)。

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.29.0/hx-ui-2.29.0.tgz
```

### 变更

- `FileIcon` (`@hx/ui/ui/file-icon`) 改读 VS Code 文件图标主题, 默认带 [Material Icon Theme](https://github.com/material-extensions/vscode-material-icon-theme) 5.41.0 (MIT, 1199 个图标, 颜色是主题自己的): 名字按 VS Code 规则解析 (fileNames, 多段扩展名长的优先, languageIds, folderNames / folderNamesExpanded, 亮色页面用 light 段). 主题 JSON 和 SVG 是懒加载分块 (`dist/vendor/material-icon-theme/`), 第一次渲染先画同尺寸中性占位, 主包不增加图标数据. `name / folder / open / kind / size / title` 用法不变, `kind` 的语义种类 (skill, memory, wiki, context / rules 及其目录) 落到主题对应的图标. 新增 `theme` 属性与 `FileIconThemeProvider` 换主题, `preloadFileIcons` 预加载; 纯函数解析器 `resolveIcon` / `resolveFileIcon` / `languageOf` 在 `@hx/ui/ui/file-icon-theme` (#218)

### 移除

- 2.28.0 的手绘字形和 `file-icon-model` / `file-icon-glyphs` (`fileIconOf`, `fileKindOf`, `folderKindOf`, `FILE_KINDS`, `FOLDER_KINDS`, `FILE_ICON_COLORS`), 以及主题变量 `--hx-file-icon-*`

### Migration

- 用 `fileIconOf(name)` 判断种类的, 改用 `resolveFileIcon(theme, name, { folder, kind })` 拿主题里的图标 id; 覆盖 `--hx-file-icon-*` 的, 改为换一套主题 (`theme` / `FileIconThemeProvider`)

## 2.28.0

自研带色文件与目录图标 FileIcon (#218), VS Code 图标主题式, 先给 HX-AIOA 作用域文件页用。

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.28.0/hx-ui-2.28.0.tgz
```

### 新增

- `FileIcon` (`@hx/ui/ui/file-icon`): 自研的带色文件与目录图标, 16 网格手绘, 浅色填充 + 同色描边; 37 种文件 (语言, 配置, 图片, 锁文件, Git, Docker, README, LICENSE, 技能 / 记忆 / Wiki / 规则) 和 12 种目录, 目录分开合两态; `kind` 直接指定种类; 纯函数 `fileIconOf` / `fileKindOf` / `folderKindOf` 在 `file-icon-model` (服务端可用); 主题变量 `--hx-file-icon-*`. 文档 `#/biz/file-icon` (#218)

## 2.27.0

HX-AIOA 信息流重做的组件缺口 (#199): 封面墙 (瀑布流, 封面卡, 无图封面件), 文章流 (条目, 配图网格, 计数按钮), 阅读页 (骨架, 目录, 阅读进度, 接着读, 长文 Markdown, 图表围栏), 以及两个 bug. 新组件都先进「业务特化」(consumers: HengXin666/HX-AIOA).

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.27.0/hx-ui-2.27.0.tgz
```

### 新增

- `Masonry` (`@hx/ui/ui/masonry`): 瀑布流, 按容器宽度断点分列, 追加一页已有卡片不换列不跳, 列数变化才重排, 图片晚到只推同列后续; `onEndReached` 触发一次直到 items 变化, `loading` 占位卡; 纯函数在 `masonry-model`; 主题变量 `--hx-masonry-*`. 文档 `#/biz/masonry` (#200)
- `CoverCard` (`@hx/ui/ui/cover-card`): 封面 + 两行标题 + 一行元信息, 封面左下纯文字标记, 整卡一个链接或按钮, `CoverCard.Skeleton`; 主题变量 `--hx-cover-card-*`. 文档 `#/biz/cover-card` (#201)
- `TrendCover` / `GaugeCover` / `TextCover` (`@hx/ui/data`): 没有图片的条目用的卡片封面: 大字价格 + 说明 + 面积走势, 仪表弧 + 大字, 按容器宽度自动缩字的大字标题 (最小 18px, 最多 3 行). 封面 aria-hidden, 纯函数 `trendCoverAriaLabel` / `gaugeCoverAriaLabel` / `textCoverAriaLabel` 生成卡片的可访问描述; 主题变量 `--hx-cover-*`. 文档 `#/biz/cover-parts` (#202)
- `niceDomain(values, domain)` 与类型 `YDomain` (`@hx/ui/data`), 纯函数, 服务端可调 (#203)
- `ArticleRow` (`@hx/ui/ui/article-row`): 文章流条目, 作者行 + 标题 + 摘要 + 右侧单图 / 下方多图 + 计数行; 标题链接铺满整行, 计数按钮单独可聚焦; 摘要按行高 × 行数限高不露半行; 窄容器单图 96px; `ArticleRow.Skeleton`; 主题变量 `--hx-article-row-*`. 文档 `#/biz/article-row` (#204)
- `ImageGrid` (`@hx/ui/ui/image-grid`): 配图网格, 1 / 2 / 3 格固定比例 cover 裁切, 超出叠 "共 N 张", 加载淡入, 失败留占位, 有 onOpen 时每格是按钮; 主题变量 `--hx-image-grid-*`. 文档 `#/biz/image-grid` (#205)
- 阅读页一组: `ArticleReader` 居中正文栏 + 粘顶目录 / 互动栏, 按容器宽度变手机布局, 与作者条 `Byline` (#206); `Toc` 跟随滚动高亮, 跳转让出页头, hash 深链接, 窄屏抽屉 (#208); `ReadingProgress` 按正文滚动的细进度条, 只动 scaleX (#209); `NextUp` 文末接着读, 滚到底继续拉进入下一篇 (#211); 共用 `useScrollProgress` (`@hx/ui/hooks/use-scroll-progress`) 与 `useReaderLayout`. 文档 `#/biz/article-reader` 等
- `Markdown` (`@hx/ui/agent`) `size="article"`: 长文排版 (17px / 行高 1.85, H2 路牌, 图片 figure + 题注, 表格 15px 横向滚动), 数值是 `--hx-md-article-*` 变量; sm / base 不变. 文档 `#/biz/markdown-article` (#207)
- `StatActions` (`@hx/ui/ui/stat-actions`): 互动计数栏, 每项是可切换 (aria-pressed) / 链接 / 动作三选一; row 横排, rail 竖排 (↑ ↓ roving tabindex); 可访问名含数字; `formatCount` (服务端安全, `stat-actions-model`): 999 / 1 万 / 1.2 万 / 3.4 亿; 主题变量 `--hx-stat-actions-*`. 文档 `#/biz/stat-actions` (#210)
- `@hx/ui/agent/chart`: ```chart 数据图表围栏 `chartFences` / `ChartFence`, area / bar / gauge 映射到 AreaTrend / BarCompare / Gauge, 流式占位, 出错不抛; `parseChartFence()` 与 JSON 类型服务端可用 (纯 Node 引 `@hx/ui/agent/chart/spec`). `BarCompare` 新增 `valueFormatter`. 文档 `#/biz/chart-fence` (#213)

### 变更

- `AreaTrend` 与 `Sparkline` 新增 `domain`, 默认 `"auto"`: y 轴下限不再从 0 起, 按 min − (max − min) × 10% 向下取整到整齐刻度, 面积从可见下限填起, 提示框仍是原值; 堆叠图的自动下限仍按 0. `Sparkline` 的 `height` 也接受 CSS 长度 (#203)

### 修复

- `Markdown` 默认按中日韩友好的规则解析强调: `**别等。**想等` 现在加粗 (新依赖 `@streamdown/cjk`); `plugins={{ cjk: false }}` 关掉 (#212)

### Migration

- 用 `AreaTrend` / `Sparkline` 画计数或占比, 并且希望从 0 起的地方, 加 `domain={[0, "auto"]}`.

## 2.26.0

蓝图卡片里的时间轴轨道: 波形, 音高, 响度, 鼓点, 缩略图和时段块共用一根时间轴, 播放头只改 CSS 变量。

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.26.0/hx-ui-2.26.0.tgz
```

### 新增

- `TimeTracks` (`@hx/ui/blueprint/ui`): 迷你 DAW 条, 几条轨道共用一根时间轴: `wave` 波形, `steps` 钢琴卷帘, `bars` 响度条 (实心 = 重音), `marks` 几行打点, `images` 按时段铺开的缩略图, `spans` 可点的时段块; `grid` 拍线, 自动刻度, `onSeek(t)`. 播放头读祖先元素的 `--hx-tt-at` (0..1), 每帧写变量不重渲染; 画图区带 `data-nodrag`, 放在蓝图卡片体里点它不选卡. 纯函数 `axisTicks` / `tickStep` / `fmtTick` / `wavePath` / `stepsPaths`; 主题变量 `--hx-tt-line`, `--hx-tt-cursor`. 文档 `#/ui/blueprint-time-tracks` (#196)

## 2.25.0

蓝图证据板收尾: 缩放不再整板重绘, 连线只画追溯链 (没选中时按泳道汇总), 缩小时卡片换成大字概览。

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.25.0/hx-ui-2.25.0.tgz
```

### 新增

- `wires="all" | "chain"` 与 `wireBundle(node)`: chain 模式只画追溯链上的连线, 链外的 `display: none`; 没选中时同一对分组之间的连线合成一条带条数的汇总线, 条数放在两组之间的空隙. 纯函数 `wireBundles(graph, registry, key)`; 主题变量 `--hx-bp-bundle` (#193)
- `nodeSummary(node)`: 缩小到 `lodThreshold` 以下时卡片显示标题 + 一行要点的大字概览, 左边 accent 色条; 主题变量 `--hx-bp-ov-title`, `--hx-bp-ov-line`, `--hx-bp-ov-mix` (#193)

### 变更

- 蓝图缩放手势中只改画布变换, 细节层级 `data-lod`, `--bp-z` 与网格格距在停手 120 ms 后写一次, 网格在手势中按自身 transform 缩放; 手势中根元素带 `data-zooming`. 153 卡板子缩放一帧从 70 ms (软件合成) / 203 ms (GPU 合成) 降到 17-19 ms, 2,000 卡压力图缩放从 15-20 fps 到 44-51 fps (#193)
- `wires="chain"` 时连线层和汇总层画在注释框后面, 卡片不再被拆成几十个合成层 (#193)

## 2.24.0

蓝图证据板: 节点能放自定义卡片, 点一张卡只亮它的上下游, 固定栏排版, 视口外不画, 两千张卡也能平移。

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.24.0/hx-ui-2.24.0.tgz
```

### 新增

- 蓝图 `renderNodeBody(node)` (`<Blueprint>` 与 `useBlueprint`): 节点体放自定义内容, 按节点缓存, 缩小时隐藏 (`data-bp-keep` 的元素保留); 节点定义新增 `bodyHeight` (计入 `nodeSize`) 与 `accent`; 无 hook 的 `NodeCard` (文字行, 缩略图, 迷你波形, 引文, 链接, 元信息) (#190)
- 链路追踪: `trace="off|up|down|both"`, `editor.setTrace(mode, roots?)` / `traceRoots` / `lineage` / `onTrace`; 纯函数 `graphAdjacency` 与 `traceLineage`. 只改 `data-chain` / `data-trace` 属性, 由 CSS 淡出其余节点 (#190)
- `laneLayout(graph, registry, { key, count, gap, width, columnGap, nodeGap, iterations, wrap, wrapGap })`, 也可写 `autoLayout(..., { lanes })`: 固定栏, 重心扫描减少交叉, 结果确定 (#190)
- 视口裁剪 `cull` (`"auto"` 从 200 个节点起开) 与 `cullMargin`: 视口外节点和连线不画, 平移缩放不触发 React 渲染 (#190)
- 主题变量 `--hx-bp-accent`, `--hx-bp-accent-{web,audio,mv,pv,manual,derived,ai}` 与追链颜色, 淡出程度; 文档 `#/biz/blueprint-board` (#190)

### 变更

- 蓝图缩放不再在根上写 `--bp-z` (2,000 张卡时每帧要重算约 5.5 万个元素); 网格单独一层; 选中节点不再重渲染连线层; fit 用 id 集合和缓存尺寸 (#190)

## 2.23.0

Multica 皮肤: `data-skin="multica"` 把原生组件换成 Multica 的锌灰样子, 和复刻页同一套令牌; Agent 对话行换成 DeepSeek Harness 的源码。

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.23.0/hx-ui-2.23.0.tgz
```

### 新增

- 皮肤 `multica` (#186): `ThemeSkin` 多了 `"multica"`, `<ThemeProvider defaultSkin="multica">`, `useTheme().setSkin("multica")`, 或 `<html data-skin="multica">` / 任意容器上写. 令牌在 `theme.css` (亮暗两套, 0.5rem 圆角, Inter 字体, `--multica-*` 附加令牌), 令牌够不着的材质在 `styles/multica.css` (卡片, 菜单与弹层, 对话框, 描边与幽灵按钮, 分段选中项, 侧栏项). 文档页 `#/ui/multica-skin`, 顶栏皮肤下拉可切
- `--hx-overlay-bg`: Dialog, Sheet, Drawer 的遮罩底色令牌, 默认与原来的 50% 黑相同 (#186)
- Agent 对话行改用 DeepSeek Harness 0.3.0-rc.2 客户端的源码 (`src/agent/dsh/`, MIT, 见 `THIRD_PARTY_NOTICES.md`): 上下文注入, 推理, 工具调用分组树, 程序调用, 运行状态; 推理默认收起为「思考 · 首行」, `keepReasoningOpen` 保持展开; `todo_write` 显示「更新任务清单」 (#184)

### 变更

- `@hx/ui/fonts.css` 同时引入 Inter (`@fontsource-variable/inter` 成为依赖); 浏览器只下载页面用到的字体 (#186)
- 文档站 Multica 复刻页改用库皮肤, `tokens.css` 只留页面独有的 `--mz-*` (#186)

## 2.22.0

可拖列宽: 网格或表格的每一列拖表头边缘改宽, 按浏览器记住。

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.22.0/hx-ui-2.22.0.tgz
```

### 新增

- `@hx/ui/ui/column-resize`: `useColumnWidths({ columns, storageKey })` 与 `ColumnResizeHandle`. 所有行读同一个 `--hx-cols` 变量 (多层缩进的树也对齐); 拖动用 pointer capture + rAF 改变量不重渲染; 双击或 Enter 按最宽的 `data-col` 格子自适应; 方向键 ±8 / Shift ±32, Home 回默认; 存进 localStorage, `reset()` 重置; 弹性列拖过变固定宽, 末尾补填充轨道. 纯逻辑在 `@hx/ui/ui/column-resize-model`. 文档 `#/ui/column-resize` (#178, #179)

## 2.21.0

业务特化: 下游仓库缺组件时先进 HX-UI, 文档站多了第 4 个分区; Agent 对话输出换成 DSH 0.3 的样子。

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.21.0/hx-ui-2.21.0.tgz
```

### 新增

- 文档站「业务特化」分区 `#/biz`: 文档条目写 `biz` 元数据 (消费方, 为什么, issue, 晋升条件, `themeVars`) 就归到这里, 按消费方分组, 组件页列出主题变量; 删掉元数据即晋升为通用 (#176)
- `npm run check:biz` (并入 `npm run check`): src 下不新增裸色值, 业务特化条目要有演示, 只用令牌, 读到的 `--hx-*` 变量都要登记 (#176)
- CONTRIBUTING.md「业务特化组件」: 四条硬要求, 流程, 质量清单, 业务特化 PR 模板 `?template=business-component.md` (#175)
- Agent 对话输出对齐 DeepSeek Harness 0.3: 过程头, 按动作分组, 推理与上下文行, 工具行卡片, run_code 子调用树, 改动文件卡 (#172)
- 文档站 `#/landing/multica`: Multica 落地页在 HX-UI 上重建 (#173)

### 变更

- DSH 令牌只作用于 Agent 组件 (`--hx-agent-*` 默认值在 agent.css), `ThemeSkin` 回到 `default | quiet` (#165)

### 移除

- 未发布过的 workbench 皮肤与 `@hx/ui/workbench` (#157, #167 引入, #173 移除)

### 修复

- `build-lib` 不再复制已删除的 `src/styles/workbench.css`, `pack:check` 恢复 (#175)

## 2.20.0

DSH 皮肤与流程行原语: Agent 对话按 DeepSeek Harness 0.3 web 1:1 迁移的第一批, 先上令牌和每一行都在用的折叠行; 默认与 quiet 皮肤的令牌不变。

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.20.0/hx-ui-2.20.0.tgz
```

### 新增

- dsh 皮肤: `<html data-skin="dsh">` (或任一子树) 换成 DSH 的偏蓝中性色, 半透明细边线, 14 / 13 / 11-12px 字号与系统字体栈, 亮暗两套; 119 个令牌与 DSH 实测值逐一一致, `npm run check:dsh` 在无头 Chromium 里核对 (#152)
- 对话令牌 `--hx-agent-*` (标签四档, 深度求索蓝与流光, 气泡, 输出卡, 状态色, 时长与缓动, 圆角), 每个皮肤都有, 组件只读这些 (#152)
- `FlowSeparator` (2x2 分隔点), `TextShimmer` (标题一次扫光), `StateDot` (状态点与呼吸弧形加载), `FLOW_MOTION` (70 / 50 / 110ms 折叠, 100 / 200ms 行动画) (#153)
- `Disclosure` 的 `size="group"`: 过程分组标题 (14/24) (#153)
- 文档站: 头部皮肤选择加 DSH, `#/ui/dsh-skin` 页; `scripts/parity-flow-rows.ts` 与 `site/parity.html` 对 DSH 截图做像素对比 (#152, #153)

### 变更

- `Disclosure` 按 DSH 折叠行重做: 16px 前导框里 14px 图标, 悬停时箭头替换图标, 展开时箭头朝上, 标题 13/24 字重 400, 悬停只加深文字不铺底色; 默认皮肤仍是 32px 行高, props 不变 (#153)
- 推理, 工具调用, 计划步骤, 提示行, 活动分组都换到新折叠行; 工具调用的转圈与 `StatusPill` 的点改用 `StateDot`; 活动分组正文行距 4px, 滚动条留位 (#153)
- 折叠正文只做淡入淡出, 盒子高度直接切换 (仓库只允许动 transform / opacity / filter) (#153)

## 2.19.0

quiet 皮肤 (#147): 与默认外观并存的第二套材质, 对标 inspora / linear / OpenAI 的克制质感; 主要是令牌, 组件不分叉。加载默认换成 quiet 的弧形。

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.19.0/hx-ui-2.19.0.tgz
```

### 新增

- quiet 皮肤: `<html data-skin="quiet">` (或任一子树) 切换中性色, 7-8% 边线, 顶边内高光, 柔和阴影, 文字四档 (92 / 58 / 40 / 25%), 圆角, 标题字距与缓动; 与主色是两条独立的轴, 亮暗两套都有 (#148)
- `src/styles/quiet.css` (随 `styles.css` / `tailwind.css` 一起发): 按 `data-slot` 改 Button, Card, Input, Switch, ToggleGroup, Tabs, Accordion, Badge 与弹层表面 (#148)
- `ThemeProvider` 的 `defaultSkin`, `useTheme` 的 `skin` / `setSkin`, `themeScript` 读写皮肤; 令牌 `--quiet-*` 与 `--ease-settle` (#148)
- `useSegmentThumb`: 单选连体 ToggleGroup 把选中项的盒子暴露成 CSS 变量, quiet 用它画滑动滑块 (#148)
- `Spin` 新增 `arc` 形态: 整圈轨道上一段等长圆头弧, 0.8 秒一圈 (#146)
- 文档站: 头部 皮肤 选择, `#/ui/quiet-skin` 页, quiet 与原生对比的支付落地页 (`?style=quiet|native|split`, 及 `native-quiet` / `split-quiet`) (#142, #148)

### 变更

- `Spin` 不传 `variant` 时默认是 `arc` (原来是 `quantum`); 要旧样子显式传 `variant="quantum"` (#146)
- `VoiceWave` 默认 `spread` 40 -> 42, `PromptInput` 不再改成 30; 语音分裂改成内凹颈, 聆听与思考的点阵更贴近原作 (#138)
- `Spectrum` 边缘模式默认调色板换成新增的 `spectral` (无紫色), `rainbow` 不变; `AiButton` 光晕与边缘宽度按原视频重调, 循环 5.1 秒 (#143)

### 修复

- `LogoCopyButton` 与 `Spectrum` 环形光波在 Firefox 里只有首尾两帧: 关键帧改为动画注册过的数值变量 `--hx-sp-p` (#139)
- `AiButton` 光晕里的黑色污点与上下被擦掉的光 (#143)

### Migration

- 依赖 `Spin` 默认形态为 `quantum` 的: 显式传 `variant="quantum"`。默认皮肤其余部分像素不变。

## 2.18.0

inspora 收藏特效的 1:1 还原 (#107): 两个共享光效原语 `Spectrum` 与 `PixelField`, 以及建在它们上面的组件, 按钮, 状态过渡与交互件; 都按原视频逐帧对齐, 适配桌面, 平板, 手机, 并比原作多出可调参数.

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.18.0/hx-ui-2.18.0.tgz
```

### 新增

- `Spectrum` (`@hx/ui/effects/spectrum`, `@hx/ui/effects` 与根入口也导出): 彩虹光原语, `mode` 为 `edge` (边缘灯丝), `band` (`shape="ring"` 扩散光波 / `shape="dots"` 底边点阵), `distort` (RGB 分离 + 光波过渡); `trigger`, `palette`, `speed`, `intensity`, `spread`, `origin`, `ink`, `density`, `split` 等; 令牌 `--spectrum-1..7`, 覆盖 `--hx-spectrum-*` (#123)
- `PixelField` (`@hx/ui/effects`, 根入口也导出): 有序抖动像素场, `wave` / `field` / `glyph` / `sweep` 四种模式, 调色板 `--hx-pixel-1..8`, `play()` 句柄; `CHECK_GLYPH` (#125, #131)
- `ThemeToggle` (`@hx/ui/ui/theme-toggle`): 像素日月与轮廓光的明暗切换, 可拖动, 受控 / 跟随站点主题; `SUN_GLYPH`, `MOON_GLYPH`, `glyphFromRows` (`@hx/ui/effects`); `useOptionalTheme()` (#121, #127)
- `HoldButton` (`@hx/ui/interactions`): 长按确认的点阵进度按钮; `ConfirmDialog` 新增 `hold` 与 `doneLabel` (#120)
- `SignaturePad`, `SignatureSheet`, `SignaturePreview` (`@hx/ui/ui/signature-*`): 手写 / 键入签名, 撤销与清除, 导出 SVG / PNG, 签名落到文档签名位 (#124)
- `LogoCopyButton` (`@hx/ui/interactions`): 点任一标志, 一圈光波从它扩散染色再收回 (#126)
- `DistortionTransition` (`@hx/ui/effects`, 根入口也导出): 光波盖住旧状态时换成新状态, `footer` 保持控件清晰; `Spectrum mode="distort"` 新增 `sweep` (`melt` / `wipe`) 与 `keep` (#128)
- `PromptInput` 新增 `voice`: 框空时发送键变语音键, 按下一分为二 (麦克风 + 停止), 底边点阵随麦克风电平起伏; `VoiceWave`, `VoiceButton`, `useMicLevel`, `useAudioLevel` (`@hx/ui/agent`), 令牌 `--hx-voice-1..7`; `Spectrum` 点阵新增 `scan`, `exit` (#129)
- `AiButton`, `AiSparkle` (`@hx/ui/ui/ai-button`): 按原视频测量的彩虹边缘光按钮 (#130)
- `DitherTransition` (`@hx/ui/effects`, 根入口也导出): 抖动像素波的状态切换, `DITHER_PALETTES` (prism / ember / tide), `--hx-dither-1..8` (#131)
- `EffortSlider` (`@hx/ui/interactions`): 银河大脑思考力度滑块, 顶档变星空; 与 `@hx/ui/agent` 里的同名 `EffortSlider` 是两个组件 (#132)
- `StorageScan` (`@hx/ui/interactions`): 磁盘占用扫描与清理卡片 (#133)
- 文档站新增: 光谱, 像素场, 明暗切换, 长按确认, 签名, 标志复制, 扭曲过渡, 语音, AI 按钮, 抖动波切换, 思考力度, 存储扫描

### 变更

- `Spectrum` 的点阵与边缘绘制器改为首次用到时 `import()` 懒加载; 体积预算脚本不再计入 `import()` 拆出的懒加载块 (#129, #130)

### 修复

- `resolveColors` 取色探针关闭过渡: 减弱动效时全局 0.01ms 过渡让每次都读到第一个颜色, `PixelField` 等画布效果只剩一种颜色 (#132, #133)

## 2.17.0

一批下游 (HX-AIOA, HX-CF-Drive) 请求的组件与修复: 步骤条, 终端, 树选择, 命令式确认, 文件夹树拖放与右键, Agent 客户端图标, 模型选择第二版, 上下文页重做, 以及统一的 "工作中" 光效.

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.17.0/hx-ui-2.17.0.tgz
```

### 新增

- `Steps` (`@hx/ui/ui/steps`): 横向 / 纵向步骤条, 容器窄于 36rem 自动转纵向, 传 `onValueChange` 时可点; `DialogContent` 新增 `dismissible` (设为 `false` 时 Esc 与点遮罩都不关) (#87)
- `Glow` (`@hx/ui/effects`, 根入口也导出): `look` (`ink` / `blend`), `trigger` (`always` / `hover` / `once` + `play`), 颜色取令牌, 扫 1600ms 停 600ms, 减弱动效时静止; CSS 变量 `--hx-glow-1..3`, `--hx-glow-duration`, `--hx-glow-ease`; `HxProvider effects={{ working }}` 与 `WorkingText` 让宿主整件替换 "工作中" 光效 (#90)
- `AgentClientIcon`, `AGENT_CLIENTS`, `agentClientOf()` (`@hx/ui/agent`): Claude Code, Codex, Gemini CLI 等 11 个客户端的品牌图标与识别, 认不出时回退通用图标 (#75)
- `Terminal`, `TerminalTabs`, `TerminalDrawer` (`@hx/ui/ui/terminal`, `@hx/ui/ui/terminal-drawer`): xterm.js 终端, 多标签抽屉, 拖动改高, 主题令牌, 手机按键条; xterm 首次挂载时才动态加载 (#73)
- `ContextMenuPopup` 与 `useContextMenuTrigger` (`@hx/ui/ui/context-menu`): 数据驱动菜单, 右键, 长按, ContextMenu 键 / Shift+F10 都能打开; `Tree` 新增 `draggable` / `onMove` / `canDrop` 拖放, `contextMenu` 行级菜单, `onRename` 就地改名, 以及 `moveNode` / `canMoveTo` / `moveByKey` (#72)
- `AgentModelPicker`: `open` / `defaultOpen` / `onOpenChange` 受控打开, `sheet` 手机弹层, `favorites` / `recents` / `onToggleFavorite`, `effort="inline"`; 数据工具 `modelPickSections` 等从 `@hx/ui/agent` 导出 (#78)
- `AgentContextView` 照 dsh-context 的 Context 页重做: 当前上下文卡, 按请求的趋势图与步骤简报, 统计, Token 与耗时环图, 按类别的上下文浏览器; 新导出 `contextRequests`, `contextStats`, `tokenStats`, `timingStats` 等 (#81)
- `COMPOSER_CHIP` 导出, 新增 `ComposerChip` 与 `ComposerInput` (#69)
- `DataTable` 读取 `columnDef.meta` (`width`, `align`, `className`, `headerClassName`, `hideBelow`); `SidebarProvider contained`; `confirm()` 与 `<ConfirmHost />`; `TreeNode.disabledReason`; `TreeSelect` (`@hx/ui/ui/tree-select`) (#47)
- 文档站新增: 步骤条, 流光, 终端, 客户端图标, 模型选择, 输入栏小控件, 侧栏, 树选择

### 变更

- Agent 组件里的 "工作中" (状态, 计划当前步, 运行中的工具行与折叠标题, 输入栏, mermaid 渲染中) 从灰色透明度呼吸改为令牌色扫光, 与 HX-AIOA KitGlow 一致 (#90)
- `Gauge` 底轨默认改为 `var(--border)`, 新增 `trackColor`; 中心数字随宽度缩放, 指针样式的数字移到轴心下方 (#67)
- `AgentModelPicker` 去掉 "全部" 标签, 搜索覆盖所有 Agent (#78)
- `Tree`: `children: []` 显示为空文件夹; `loadChildren` 失败时保持展开并显示错误与重试, 不再静默收起 (#72, #47)
- `AgentContextView` 去掉单独的 "top items" 与 "events" 列表, `topItems` 改为每个类别显示的条数 (#81)

### 移除

- `.hx-shimmer-text` 两份定义 (`effects.css` 与 `agent.css`) 都已删除, 改用 `Glow` / `WorkingText` (#90)

### Migration

- 直接用了 `.hx-shimmer-text` 类的页面改成 `<Glow look="ink" trigger="always">` 或 `<WorkingText active>`
- 用 `Terminal` 时安装可选 peer `@xterm/xterm` 与 `@xterm/addon-fit`, 并自行引入 `@xterm/xterm/css/xterm.css`
- 依赖旧 `AgentContextView` 表格结构的测试需要更新

## 2.16.0

通用代码编辑框 `CodeEditor` (来自 HX-AIOA #314 提示词页). 原来 VS Code 式的代码面板只在 Agent 拓展包的 `CodeBlock` 里, 只读; 现在抽成基础件, 能输入, 能对比. `CodeBlock` 改用同一套行渲染, 外观与行为不变.

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.16.0/hx-ui-2.16.0.tgz
```

### 新增

- `CodeEditor` (`@hx/ui/ui/code-editor`): 原生 textarea 透明叠在高亮层上 (光标, 选区, 输入法, 撤销都是原生的). 形态: 多行随内容长高 (`minLines` / `maxLines`), 固定高度滚动 (`height={px}`), 单行 (`multiline={false}`, 与 Input 同高, Enter 调 `onEnter`), 只读 (`readOnly`), 与原文对比 (`original` + `diff="inline" | "split"`, `diffContext` 折叠未改动行). 另有 `language` (shiki, 按需加载), `lineNumbers`, `wrap`, `highlightLines`, `tabSize` (Tab / Shift+Tab 整块缩进, Esc 后 Tab 照常移焦点), `disabled`, `aria-invalid` (放进 Field 自动带上)
- `decorations` 与 `TEMPLATE_DECORATIONS`: 给 `{{变量}}` 与 `{{#if x}}` / `{{/if}}` / `{{else}}` 上色
- 底色, 边框, 行号, 增删色都取 HX-UI 令牌, 亮暗跟随; 语法色亮色 One Light, 暗色 One Dark Pro
- 文档站「编辑器 / 代码编辑框」页, 各形态都有预设

### 变更

- 高亮工具 (`highlight`, `useHighlight`) 与行级 diff (`diffLines` 等) 从 `src/agent` 移到 `src/lib/code`, `@hx/ui/agent` 照旧导出
- 输入或流式中的增量高亮: 上次的高亮按开头与结尾两头对齐复用, 中间插删行时后面的行不再先变回纯文字


会话贴底跟随, 用户消息操作位, 轮次标题去重 (来自 HX-AIOA #126, 对齐 T3 Code 的 timeline). 不传新属性时行为与原来一致, 只有贴底跟随本身更稳.

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.15.0/hx-ui-2.15.0.tgz
```

### 新增

- `Conversation` 的 `followEnd`: 值变了就回到底部并恢复跟随 (首次挂载不算), 传最后一条用户消息的 id, 发出新消息时不管翻到哪都回到最新; `useStickToBottom({ followEnd })` 同
- `Conversation` 的 `endBand` (默认 48, 即原 `STICK_THRESHOLD`): 离底这么多像素以内都算 "在底部", 继续跟随, "回到最新" 不出现
- `MessageList` 的 `userActions(message)` 与 `UserMessage` 的 `actions` (节点或 `(message) => 节点`): 用户消息操作条里追加按钮 (排在复制, 编辑后面), 不用再往组件里 portal; `userActions` 用 `useCallback` 保持引用时, 生成中老的用户消息不重画
- `MessageList` / `AssistantMessage` 的 `singleTitle`: 每轮只留外层轮次头; 结束的轮里活动分组不写标题只留动作摘要, 不再写 "已处理 N 秒"; 有轮次头时底部不再出 "已停止"; 正文已有错误原文时底部不再出 "这一轮出错了". 底层是 `AgentParts.groupElapsed` 与 `ActivityGroup.elapsedTitle`
- `Disclosure` 的 `title` 可省略 (只画摘要)
- 纯函数 (服务端可用): `normalizeBand` (无效容差退回默认), `endGap`, `atEnd`, `followAfterScroll`, `shouldPin`, `turnChrome`, `STICK_THRESHOLD` 从 `@hx/ui/agent` 导出

### 修复

- 贴底跟随: 滚动区本身变矮 (输入区上方出审批卡, 状态条) 时也贴底, 不再停在离底一截的位置; 没在跟随时按当前位置重算 "回到最新"
- 贴底跟随: 只有往上滚并离开底部一段才松开, 流式长高造成的短暂离底不再误判成用户翻走

## 2.14.0

过程的展开策略可配置 (对标 DSH 显示设置, 来自 HX-AIOA #194). 不传时行为不变.

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.14.0/hx-ui-2.14.0.tgz
```

### 新增

- `AgentProvider` 的 `display` (`AgentDisplay`): `openWhileStreaming` 生成中展开过程分组与思考, `collapseWhenDone` 完成后自动收起 (关掉后分组, 思考, 之前的轮都保持展开), `keepReasoningOpen` 思考链一直展开

## 2.13.0

轨迹视图补上 DSH Trajectory 的总览条与检查器 (来自 HX-AIOA #180). 包的 API 无破坏性变化.

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.13.0/hx-ui-2.13.0.tgz
```

### 新增

- `AgentTrajectory` 顶部总览条: 整段会话的真实时间轴, 按类型分道 (用户 / 助手 / 思考 / 工具 / 子 Agent), 助手段分等首 token 与生成; 拖选一段时间只看这段时间里活动过的记录, 右键或 "清除" 取消; 点一段选中那条记录
- `AgentTrajectory` 检查器: 点任意一行 (或总览条上的一段) 在右侧 (窄屏在下方) 打开详情, 开始时刻, 耗时, 首 token, 输入 / 输出 / 思考 token, 以及输入 (工具参数, 用户消息) 与输出 (工具结果, 回答, 思考全文); Esc 关闭
- `TrajectoryRow.detail`: 检查器读的全文

## 2.12.1

修三处 HX-AIOA Agent 工作台里看到的问题. 包的 API 无破坏性变化.

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.12.1/hx-ui-2.12.1.tgz
```

### 修复

- `Tree` (以及所有用 `useUnfold` 的列表): 只收起 (没有新行进来) 时离开的行不播动画也不移除, 一直留着且 inert, 看上去没收起又点不动 (#80)。签名现在带上 "哪些行在离开", 收尾定时器在渲染与提交之间触发时也不会丢
- token 计数统一用 K / M / B (`formatTokens`: 1.2K, 30.7M), 不再显示 "万" (#79)
- Agent 回复里的 Markdown 表格按内容定宽, 不拉满整行, 流式来新行时列宽不跟着整行重排; 正文 13px, 单元格行距收紧 (#82)

## 2.12.0

新增右键菜单 (来自 HX-AIOA 网盘与侧栏). 包的 API 无破坏性变化.

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.12.0/hx-ui-2.12.0.tgz
```

### 新增

- `ContextMenu` 右键菜单 (`@hx/ui/ui/context-menu`): 右键 (触屏长按) 在指针位置打开, 子组件与 `DropdownMenu` 一一对应 (Item, CheckboxItem, RadioGroup, Sub, Label, Separator, Shortcut)

## 2.11.0

图表换成卡片式读数风格 (来自 HX-AIOA GitHub 卡). 包的 API 无破坏性变化.

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.11.0/hx-ui-2.11.0.tgz
```

### 新增

- `StatTile` 统计块 (`@hx/ui/data`): 图标 + 等宽大数字 + 底部迷你柱
- `MixChart`: `highlightLast` 给最后一格 (今天) 铺淡底, `strip` 在图下加每格小方块条

### 变更

- `MixChart`: 图例改成方块 + 等宽粗体合计 (不再是胶囊), 网格点状虚线, 刻度等宽字体

## 2.10.0

图表观感精修 (来自 HX-AIOA 开发看板). 包的 API 无破坏性变化.

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.10.0/hx-ui-2.10.0.tgz
```

### 变更

- `MixChart`: 细线 (1.75) 圆头, 面积改为自上而下淡出, 柱更窄 (最宽 10) 带间距, 点只画非零并加底色描边, 悬停点描边, 虚线游标, 刻度 11px 且约 4 档, 图例改成描边胶囊
- `AreaTrend` / `ComboChart`: 网格改为实线淡描边, 刻度 11px

## 2.9.0

HeatCalendar 可铺满宽度. 包的 API 无破坏性变化.

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.9.0/hx-ui-2.9.0.tgz
```

### 新增

- `HeatCalendar` 新增 `fit`: 格子铺满容器宽度 (正方形随宽度放大), 宽卡片里不再只占左边一小块 (来自 HX-AIOA 开发看板)

## 2.8.0

新增 MixChart 混合走势图 (#68, 来自 HX-AIOA GitHub 走势卡). 包的 API 无破坏性变化.

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.8.0/hx-ui-2.8.0.tgz
```

### 新增

- `MixChart` 混合走势图 (`@hx/ui/data`): 每条系列各选画法 (柱 / 实线 / 虚线 / 点 / 面积) 与左右轴, 图例点选显隐并带合计, 左轴全隐藏时自动单轴 (来自 HX-AIOA GitHub 走势卡)

## 2.7.0

新增 9 个基础件 (#58 到 #66, 来自 HX-AIOA Web 端对齐安卓的需求), 展开 / 收起动效 Unfold, 全局自定义滚动条; 仓库布局改为 2.x 在根目录. 包的 API 无破坏性变化.

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.7.0/hx-ui-2.7.0.tgz
```

### 新增

- `Item` 列表行 (`@hx/ui/ui/item`): 媒体 / 主副标题 / 时间角标 / 尾部操作, 选中态, 自带 FLIP 滑动高亮, roving 键盘焦点 (#58)
- `Empty` 空状态 (`@hx/ui/ui/empty`): 整页 / 卡片内两档, 纯 CSS 依次入场, 可在服务端组件里用 (#59)
- `VirtualList` 虚拟列表 (`@hx/ui/ui/virtual-list`): 不定高, 反向聊天列表, 向上加载不跳, `scrollToKey` 居中定位, 零依赖 (#60)
- `ResizablePanelGroup` 可拖宽分栏 (`@hx/ui/ui/resizable`): 级联推挤, 折叠 / 复位动画, 持久化与跨标签页同步, 键盘可调 (#61)
- `Dropzone` + `UploadList` 拖放上传 (`@hx/ui/ui/dropzone`, `@hx/ui/ui/upload-list`): 覆盖层, 校验, 粘贴, 进度 / 暂停 / 重试 (#62)
- `ImageCropper` 图片裁剪 (`@hx/ui/ui/image-cropper`): 拖动, 滚轮 / 双指缩放, 任意角度拉直, 自由裁剪框, 输出压缩后的 Blob (#63)
- `MentionInput` @ 提及输入 (`@hx/ui/ui/mention-input`): 光标处候选, 多触发符, 输入法友好, 提及着色 (#64)
- `CopyField` 可复制字段 (`@hx/ui/ui/copy-field`): 遮罩, 复制反馈, 多行, 接入 Field (#65)
- `ChipGroup` 筛选标签 (`@hx/ui/ui/chip-group`): 计数徽标, 横向滚动渐隐, 单选 / 多选, 滑动指示器 (#66)
- 动效 `useUnfold` / `Unfold` (`@hx/ui/motion`): 列表展开 / 收起时下方行平滑让位, Tree 的 `animation` 参数

### 变更

- 仓库布局: main 只保留 2.x, 原 `next/` 移到仓库根目录, 1.x 旧版存档到 `legacy/v1` 分支; README 只写重构说明, 安装与用法移到 `docs/guide.md`. 发布包内容与入口不变
- 滚动条: 所有可滚区域 (包括页面) 统一为不抢眼的自定义细滚动条, 跟随主题; 新增 `scrollbar-none`, `scrollbar-thin` 改为更细一档. 组件里不再写 `scrollbar-width` 任意值

## 2.6.1

`Tree` 的外观与交互对齐 HX-CF-Drive 的目录树 (同系列项目里实际在用的树), 文档页 `#/ui/tree` 深色重做; 修复 `quality-docs` 工作流. API 不变, 无破坏性变化.

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.6.1/hx-ui-2.6.1.tgz
```

### 修复

- `Tree` 外观: 行高 32px, 行间 2px, 圆角行, 悬停 `accent/60`; 选中改为 `accent` 底 + 1px `border` 描边 (原为品牌色淡底 `brand-soft`); 箭头 20px 热区, 悬停变前景色; 禁用透明度 40%. 与 HX-CF-Drive `FolderTree` 和 hxoa 面板的工作区树一致.
- `Tree` 动效: 去掉新露出行的淡入下移, 只保留箭头旋转 (参考树的做法); 减弱动效时箭头直接到位.
- `Tree` 连接线 (`lines`): 竖线落在父级箭头中线上并跨过行间距, 枝的横线接到箭头, 叶子接到图标前.
- `Tree` 级联勾选 (`checkboxes`): 选中只由复选框表达, 不再整片铺选中底色.
- `Tree` 的 `expandOnClick={false}`: 双击枝也能开合 (原来只有箭头和键盘).
- 文档页 `#/ui/tree`: 演示外框改为实心面板 + 1px 边框树框 (超高时框内滚动), 文件夹图标用 `warning` 色, 默认示例关掉连接线, 舞台加高到 560px.
- `quality-docs` 工作流自 2.5.0 起失败 (13 项 HC-TEXT): 2.5.0 条目直接引用的界面文案里有非 ASCII 标点, 现改为行内代码引用.

## 2.6.0

新增通用树组件 `Tree` (基础件, 无破坏性变化). 引入 `@hx/ui/ui/tree`, 文档站 UI 组件 > 导航 > 树 (`#/ui/tree`).

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.6.0/hx-ui-2.6.0.tgz
```

### 新增

- `Tree`: 多级嵌套, 可折叠 (`expanded` / `defaultExpanded` / `onExpandedChange`), 选中方式 `selectionMode="none" | "single" | "multiple"` (`selected` / `defaultSelected` / `onSelectedChange`), `checkboxes` 级联勾选 (部分勾上显示半选), `loadChildren` 懒加载子节点, `lines` 1px 连接线, 节点的 `icon` / `iconExpanded` / `trailing` 插槽, `renderLabel` 自定义渲染, `loading` 骨架与 `empty` 空状态, `size="sm" | "default"` (触屏行高自动加到 40px), `onAction` (叶子上回车或双击).
- 键盘与读屏按 WAI-ARIA treeview: `role="tree"` / `treeitem`, `aria-level` / `aria-setsize` / `aria-posinset` / `aria-expanded` / `aria-selected`, roving tabindex; 上下 / 左右 / Home / End / Enter / 空格 / `*` / 打字跳转, 多选时 Shift 连选, Ctrl(⌘) 切换, Ctrl(⌘)+A 全选. 折叠的子树不进 DOM. 动效只动 transform / opacity, 减弱动效时直接到位.
- 工具函数 `branchIds`, `subtreeIds`, `flattenVisible`, `checkState` (与 `Tree` 同一入口导出; 纯逻辑在 `tree-model`, 不带 `"use client"`).
- `npm run check:components` (并入 `npm run check`): 基础件纯逻辑自检, 目前覆盖 Tree 的键盘导航, 展开与选中.

## 2.5.0

Agent 会话界面第二版 ([#57](https://github.com/HengXin666/HX-UI/issues/57)): 对话内的多 Agent 编排, 实时用量与上下文, 计划, Codex 式输入区与推理强度. 对标 Codex / DSH / DSH Go / dsh-context / T3 Code / oh-my-pi, 研究笔记在 `docs/dsh-conversation-research.md`. 含几处默认渲染与类型上的破坏性变化 (按 2.1.0 的先例走 minor), 见下方迁移.

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.5.0/hx-ui-2.5.0.tgz
```

### 新增

- 多 Agent: 事件 `agent-spawn` / `agent-status` / `agent-handoff` / `agent-message` (可嵌在派发调用的 `tool-child` 里), 父子树 `reduceAgentTree` 与选择器 (`agentRoots`, `childrenOf`, `agentTail` ...); `useAgentStream()` 多返回 `agents`.
- 对话内编排: 派出子 Agent 的消息里出现 `AgentOrchestraBlock` (关系图 / 泳道 / 卡片墙, 节点显示子 Agent 最新流式尾部与 tok/s), `OrchestraDock` 可弹出停靠; 子 Agent 的审批上浮到父线程; `AgentThread` / `SubagentConversation` 看子 Agent 只读会话; `AgentSwitcher` 顶栏切换.
- 用量: `usage` 事件新增 `scope: "request"` (一次请求的提示 / 缓存 / 上下文 / 费用, reducer 累加成累计值, 命中率读累计), `usage-delta` 算实时 tokens/s; `sessionUsage`, `agentTokenRates`, `usageLabels` 等纯函数.
- 底栏指标: `ComposerMeters` (`"82 tok/s · 3 路 · 累计 398万 · 命中 96% · 本轮 · $0.54"`, 每次请求都带费用) 与 `ContextLeft` (实时上下文 `"◔ 上下文 68% · 13.6万 / 20万"`, 悬停给精确值) 分开标签, 手机只留 tok/s, 累计, 命中与上下文环 + 百分比; 点开是用量明细 (实时上下文 / 累计 两节). 另有 `SessionMeter`, `TurnUsage`, `MeterRing`.
- 上下文: `AgentContextView` (构成条, 各类来源, 每次请求一根柱的演变, 压缩线) 与 `contextBreakdown` / `contextSeries`; `compaction` 事件.
- 轨迹: `AgentTrajectory` 与 `buildTrajectory` (按轮次的工具 / 思考 / 回答账本).
- 计划: 从 `todo_write` / OMP `todo` 调用派生计划树 (`planOf`, `planProgress` ...), `PlanPanel` (输入框上方停靠或侧栏, 嵌套可折叠), `PlanTree`, `PlanCard`, `TodoCallCard`; `AgentProvider.planCalls` (`"hidden" | "line" | "card"`).
- 输入区: `ComposerModelMenu` (Codex 式触发器 `"hx-opus ▂▄▆ 高 ⌄"`, 卡片菜单 `"模型 …… hx-opus ›"` + 推理强度; 手机是底部弹层), `EffortTrack` 渐变档位条 (越高越亮越鲜艳, 流光越快; 可点可拖, WAI-ARIA slider), `EffortBadge` / `EffortGlyph` (每档不同样式: 关闭 / 低 淡, 中 正常, 高 品牌色, 最高 渐变字 + 光晕; 黑白主题靠柱数与字重), `effortLook`; `ComposerSelect` (权限 / 运行位置), `ComposerActivity` (生成中 `"• 工作中 (12 秒 · esc 中断)"`), `ComposerSheet`; `AgentModelPicker`, `EffortControl`, `EffortSlider`.
- `PromptInput`: `collapsible` (手机空闲时收成一行胶囊), `busyPlaceholder`; `Conversation`: `overlay`.
- AI SDK 适配: `agentEventsFromAiSdk`.
- 文档站: Agent 页面并入 "UI 组件" 分区的 Agent 分组 (旧的 `#/agent/*` 重定向), 会话页新增 "完整会话" 整页回放 (`#/ui/conversation/full`).

### 变更

- 对话里的待办 / 计划调用默认不再画成普通工具卡 (`planCalls="hidden"`): 只在第一次列出计划时留一行, 完整计划交给 `PlanPanel`.
- `PromptInput` 改成 Codex 式: 默认占位 "让 Agent 做任何事, @ 添加文件, / 使用命令", 字号 15px → 14px, 附件按钮换成 "+", 发送 / 停止按钮 28px.
- "回到最新" 在窄容器 (< 40rem) 收成右下角的圆形图标.

### Migration

- `AgentState` 多了必填的 `agents: AgentTree`. 自己拼状态的地方:

```diff
- const state: AgentState = { messages };
+ const state: AgentState = { messages, agents: emptyAgentTree() };
```

- 想让计划调用继续画在对话里: `planCalls="card"` (接近 2.4: 最新一步画整张计划卡, 更早的收成一行; 适合不放 `PlanPanel` 的界面), 或 `planCalls="line"` (每次更新一行变更摘要):

```diff
- <AgentProvider toolViews={views}>
+ <AgentProvider toolViews={views} planCalls="card">
```

- `PromptInput` 的旧占位与字号: 传 `placeholder="给 Agent 发消息…"`, 字号用 `className` 覆盖 (`[&_textarea]:text-[15px]`).

## 2.4.0

Agent 界面拓展包 `@hx/ui/agent` ([#53](https://github.com/HengXin666/HX-UI/issues/53)): 流式 Markdown, 博客同款代码块, 思考过程, 各类工具调用, 以及把它们串起来的会话. 与蓝图一样不进根入口, 不引就不进使用方的包.

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.4.0/hx-ui-2.4.0.tgz
```

### 新增

- `Markdown`: 流式 Markdown. 未闭合语法补全, 只重渲染最后一块, 末尾光标与新字淡入; 元素全部是本库组件与令牌.
- `CodeBlock`: One Dark Pro, 行号, 右上角语言名, 悬停出现换行 / 下载 / 复制, `title=`, `{1,3-5}` 行高亮, `[组名-标签]` 相邻围栏合成选项卡, 超长折叠. Shiki 按需加载语言与主题.
- 围栏渲染器 `fences`: 渲染器拿到 `{ code, lang, meta, incomplete, theme }`, 生成中也能流式渲染. 内置 svg 预览 (清洗后); `@hx/ui/agent/mermaid` 与 `@hx/ui/agent/math` 是可选入口 (需装 `mermaid` / `@streamdown/math katex`); `DiagramFrame` 提供图 / 源码切换, 下载, 全屏缩放.
- `Reasoning`: 思考过程, 生成中计时并显示最新一行.
- `ToolCall`: 7 种状态, 参数流式时摘要随之增长; 内置终端, 读写改文件 (diff), 搜索, 网页, 图片, 待办, 提问, 子 Agent 等视图, 未注册的工具走通用 IN / OUT; `AgentProvider.toolViews` 可覆盖或补充.
- `ActivityGroup`, `AgentParts`: 连续的思考和工具调用折成一行摘要, 显示模式 grouped / flat / hide-success / zen.
- `Conversation`, `MessageList`, `UserMessage`, `AssistantMessage`, `PromptInput`, `WorkingIndicator`, `ContextMeter`, `UsageSummary`.
- `useAgentStream` / `reduceAgentEvents`: 事件流到消息的纯函数 reducer, 按帧合批; `fromAiSdkMessages` 适配 Vercel AI SDK.
- 样式入口 `@hx/ui/agent/styles.css` (预编译) 与 `@hx/ui/agent.css` (Tailwind v4).
- 文档站新增 "Agent 界面" 分区 (5 页, 带回放).

### 依赖

- 新增 dependencies `streamdown`, `shiki`; 可选 peer `mermaid`, `katex`, `@streamdown/math`.

## 2.3.0

给非 Web 端 (安卓 Compose 等) 用的机器可读令牌与组件清单, 以及连中性色一起换的 `ink` 皮肤 (ChatGPT 式深色).

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.3.0/hx-ui-2.3.0.tgz
```

### 新增

- `@hx/ui/tokens.json`: 基础亮 / 暗令牌与每个皮肤合并后的完整色板 (sRGB 十六进制), 圆角档位 (px), 动效时长与缓动, 字体栈, 图标集版本. 构建时从 `theme.css` 解析, 不另外维护.
- `@hx/ui/components.json`: 各基础件 cva 的变体与尺寸, 以及默认值, 供其它端对照实现.
- 皮肤 `ink`: `setAccent("ink")` 或 `data-theme="ink"`. 亮色白底; 暗色纯黑底, 卡片与浮层 #212121 加细描边, 侧栏 #0d0d0d, 次要文字 #afafaf.
- `THEME_ACCENTS`: 全部皮肤的有序清单 (`@hx/ui/theme`).
- 文档站顶栏加皮肤切换.

## 2.2.0

蓝图编辑器的调试可以交给别处执行 ([#49](https://github.com/HengXin666/HX-UI/issues/49)): 图由服务端真正运行时, 运行条, 执行脉冲, 断点 (含条件断点), 运行到此处, 监视和悬停取值照常工作. 不设置时行为与 2.1.0 相同.

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.2.0/hx-ui-2.2.0.tgz
```

### 新增

- `BlueprintEditor.debugBackend`: `run` / `step` / `continue` / `runToCursor` / `stop` 交给它返回的 `DebugController`; 编辑器改断点时调用 `breakpointsChanged()`. 被新运行替换的运行, 以及 `clearDebug` 之后的迟到事件不再改动编辑器状态.
- `@hx/ui/blueprint`: 类型 `DebugBackend`, `DebugBackendContext`, `DebugController`; 函数 `createDebugState` (由远端事件拼 `DebugState`, 不引解释器).
- `@hx/ui/blueprint/debug`: `localDebugBackend` (默认后端, 即 `DebugSession`).

## 2.1.0

蓝图编辑器改成拓展包 ([#46](https://github.com/HengXin666/HX-UI/issues/46)): 不用蓝图的项目不再为它付 CSS. 含一处破坏性变更 (根入口不再导出蓝图), 见下方迁移.

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.1.0/hx-ui-2.1.0.tgz
```

### 移除

- 根入口 `@hx/ui` 不再导出 `Blueprint`, `BlueprintWorkbench`, `useBlueprint`, `BlueprintEditor`, `BLUEPRINT_SHORTCUTS`, `defineTypes`, `defineNode`, `createRegistry`, `toJSON` / `fromJSON`, `toText` / `fromText`, `applyOps`, `validateGraph`, `graphSchema` 及相关类型. 子路径 `@hx/ui/blueprint`, `@hx/ui/blueprint/ui` 等不变.
- `styles.css` 与 `tailwind.css` 不再带蓝图样式, `tailwind.css` 的 `@source` 不再扫 `dist/blueprint/`.

### 新增

- `@hx/ui/blueprint.css`: 蓝图的 Tailwind v4 样式入口 (蓝图样式 + 只指向蓝图目录的 `@source`), 排在 `tailwind.css` 之后.
- `@hx/ui/blueprint/styles.css`: 蓝图的预编译样式, 排在 `styles.css` 之后; 不重复 Preflight 和核心令牌.

### 变更

- 只用核心组件的项目 CSS 变小: 实测 (Vite 7 + React 19 + Tailwind 4, Button / Select / Dialog / DataTable / 主题) Tailwind 路径 218.7 kB (gzip 34.2) -> 192.2 kB (gzip 29.3), 预编译 `styles.css` 220.1 kB (gzip 34.3) -> 193.5 kB (gzip 29.5). 用蓝图的项目样式与 2.0.1 一致.
- `--font-sans` 在 `styles.css` 里显式输出 (以前靠蓝图样式引用才带上).

### Migration

```diff
- import { BlueprintWorkbench, defineNode } from "@hx/ui";
+ import { BlueprintWorkbench } from "@hx/ui/blueprint/ui";
+ import { defineNode } from "@hx/ui/blueprint";
```

样式再加一行: Tailwind v4 在 CSS 里 `@import "@hx/ui/blueprint.css";` (跟在 `@hx/ui/tailwind.css` 后); 不用 Tailwind 的 `import "@hx/ui/blueprint/styles.css";` (跟在 `@hx/ui/styles.css` 后).

### 工程

- verify-pack 核对核心样式不含蓝图, 蓝图两份样式齐全, 根入口不引蓝图, `tailwind.css` 的每条 `@source` 都是子目录; 兼容 npm 12 的 `npm pack --json` 输出.

## 2.0.1

修复 2.0.0 在 Next.js App Router (React Server Components) 里不能直接用的问题, 并补上 next/ 自己的 CI. 导出和导入路径与 2.0.0 一致.

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.0.1/hx-ui-2.0.1.tgz
```

### 修复

- Next.js App Router: 用到 hook, context, 事件, 浏览器 API 或 motion / recharts / three 的模块都带上 `"use client"` (2.0.0 只有 14 个 shadcn 文件带), 逐文件保留在 `dist/` 里. 服务端组件 (`page.tsx` / `layout.tsx`) 可以直接引 Button, 图表, `BlueprintWorkbench` 等, 不用自己再包一层; 2.0.0 在服务端会报 `createContext is not a function`.
- `@hx/ui/theme` 的 `themeScript` 在服务端组件里是真正的字符串, 可以直接内联进 `<head>` (2.0.0 拿到的是客户端引用).
- 汇总入口里的纯工具在服务端可直接调用: `formatCompact`, `toConfig`, `ANIMATION_POINT_LIMIT`, `ganttDate`, `aShareMinutes`, `valueAreaOf` (`@hx/ui/data`), `SHORTCUTS`, `GESTURES`, `DEFAULT_PLACE_KEYS`, `BlueprintEditor` (`@hx/ui/blueprint/ui`). 纯逻辑和蓝图核心 (`@hx/ui/blueprint`) 不带指令.

### 新增

- `THEME_STORAGE_KEY` (`@hx/ui/theme`): ThemeProvider 和 themeScript 默认用的 localStorage 键.
- next/README 新增 "Next.js App Router / React Server Components" 一节: 服务端 layout / page 写法, 函数类 props (事件, `valueFormatter`, 蓝图 `registry`) 要放在自己的 `"use client"` 文件里.

### 变更

- `@hx/ui/theme` 入口指向新的桶文件 `dist/hooks/theme.js` (导出不变); 从 `@hx/ui/hooks/use-theme` 引 themeScript 仍然可用, 但只在客户端拿得到字符串.
- 图表的纯工具挪到 `data/charts/helpers`, 原模块照旧 re-export.

### 工程

- 新增 `npm run check:client` (并入 `npm run check`): 检查 `"use client"` 缺失, 多余, 位置不对, 模块顶层直接用浏览器全局, 以及汇总入口从客户端模块导出常量 / 工具; `build:lib` 之后逐文件核对 `dist/`, verify-pack 也检查指令必须在第一行.
- 新增 `.github/workflows/next.yml`: next/ 的 tsc -b, check, bp-check, vite build, pack:check. 旧门禁 (0.18 的 src/, docs/) 不再扫 next/, 规则本身不变; 标签推送不再触发 quality-build / quality-code / quality-docs.
- 已用 Next.js 15.5 (webpack) 和 16.4 (Turbopack) 对打出的 tgz 跑 `next build` 验证.

## 2.0.0

HX-UI 2 第一个正式版. 包名仍是 `@hx/ui`, 源码从仓库根目录换到 `next/`; 根目录的 0.18 转为 legacy (标签 `legacy-omni`).

安装:

```bash
pnpm add https://github.com/HengXin666/HX-UI/releases/download/v2.0.0/hx-ui-2.0.0.tgz
```

### 不兼容变更 (相对 0.x)

- 整套重写, 视觉换成 HX-UI 2 (OKLCH 令牌, 亮暗 + 5 种强调色, Geist 字体), 不再是旧的 GitHub 风格. 0.x 的组件和入口不保留, 需要按新文档迁移.
- 样式必须显式引入一次: `import "@hx/ui/styles.css"` (不用 Tailwind) 或在 CSS 里 `@import "@hx/ui/tailwind.css"` (Tailwind v4).
- 要求 React 19.

### 新增

- 基础件: 在 shadcn/ui 源码上加强的 40+ 组件, 一个组件一个入口 `@hx/ui/ui/<name>` (Button, Card, Input, Dialog, Select, Command, DatePicker, Field, ConfirmDialog, PaginationBar, Sidebar, Spin ...).
- 主题: `ThemeProvider` / `useTheme` / `themeScript` (`@hx/ui/theme`), 亮 / 暗 / 跟随系统 + indigo / emerald / rose / amber / zinc 强调色; 变量名与 shadcn 主题格式一致, 可直接粘贴 tweakcn 等主题.
- 动效 (`@hx/ui/motion`): 弹簧档位, Reveal / Stagger / AnimatedNumber / TextReveal, `MotionProvider` 按需加载特性并尊重减弱动效.
- 特效 / 文字 / 背景 / 滚动 / Stage: Marquee, TiltCard, BorderBeam, ClickSpark, SplitText, NumberRoll, DecryptedText, Aurora, Particles, ScrollStack, ScrollReveal, Stage.
- 图表 + 表格 (`@hx/ui/data`): AreaTrend, BarCompare, Donut, Sparkline, ComboChart, RadarCompare, Gauge, ScatterBubble, ConversionFunnel, ShareTreemap, SankeyFlow, HeatCalendar, Candlestick, Intraday, DepthChart, VolumeProfile, ForceGraph, Waterfall, Bullet, Distribution, Sunburst, Rose, Gantt, ChinaMap, DataTable.
- 3D 图表 (`@hx/ui/data/3d`): Bar3D, Surface3D, GlobeArcs, Scatter3D, Map3D. three / @react-three/fiber / @react-three/drei 是可选 peer, 不用 3D 不必安装.
- 蓝图: 逻辑层 `@hx/ui/blueprint` (定义类型 / 节点, 校验, 序列化, 求值, 调试), 编辑器 `@hx/ui/blueprint/ui` (`Blueprint`, `BlueprintWorkbench`, `useBlueprint`), 面板 `@hx/ui/blueprint/panels`, AI 工具 `@hx/ui/blueprint/agent`. 面板 / 调试 / 查找等按需懒加载.

### 打包

- 纯 ESM, preserveModules (按文件摇树), 依赖全部 external; 完整 `.d.ts` (bundler / NodeNext 都能解析).
- `styles.css`: 预编译, 不装 Tailwind 也能用 (令牌 + `.dark` + 组件用到的工具类 + 关键帧 + 蓝图样式, 含 Preflight).
- `tailwind.css`: 给 Tailwind v4 项目, 带 `@source` 指向包内产物.
- `fonts.css`: 可选的 Geist / Geist Mono 字体.
- 文档站 (next/site) 改由 Pages 工作流从 `next/` 构建部署.

## [Unreleased]

### Added

- omni P0 (0.18.0): `@hx/ui/motion` 新增配方与时钟 (`recipe`, `useRecipe`, `useClock`, `Stagger` 节律); `@hx/ui/page` 新增节拍页 (`BeatPage`, `BeatStage`, `PageHead` 与 meta / JSON-LD), PDP 与 SaaS 两套页型模板; `@hx/ui/data` 数据内核 (scale / axis / format / stage, `Line` `Area` `Bar` `Scatter` `Heatmap`), `@hx/ui/data/recharts` 适配入口 (recharts 为可选 peer); commerce 模型 (catalog / variant / review / validate) 与 `BuyBar` `ProductBuy` `ReviewBoard` `ShotGallery`, marketing 新增 `PricingCalculator` `ProductTour`. 设计见 `docs/architecture/omni-1.0.md`. 根入口不新增符号.
- `PrismOrb`: 补上规格的 PIXEL_BUDGET (像素比按 sqrt(4.5e6 / 宿主面积) 与 dpr 上限取小, 大宿主自动降分辨率); 不标 ENGINE-GAP.
- `DotReveal`: 新 prop `keyColor` (0..1 的 RGB 三元组), 覆盖抠底底色; 不给时仍取图片四角平均色. 只在 `keyOut` 打开时生效.
- `@hx/ui/backgrounds`: surface 层 Backgrounds 全族 64 件, 按 glow / rays / lines / grid / glyph / fluid / particles 七路组织, 全部接在 `src/surface/backgrounds` 渲染内核上 (WebGL2, 不引 three / ogl / gsap). 行为规格取自 `docs/research/catalog/backgrounds-1.md` / `-2.md`, 实现为 HX 自有. 3D 件做简化版并在文件头标 `ENGINE-GAP:`. 根入口 `src/index.ts` 不新增符号.
- `@hx/ui/surface`: surface 层子路径入口, 收 backgrounds, pointer, reveal 与 text (glyph / stagger / scroll) 各族. 根入口不收.
- 契约: `check-api-snapshot` 按 package.json 的每个子路径入口分段展开 (原先只展开根入口); `docs-props` 对 `./backgrounds` 与 `./surface` 全量抽 props.
- `@hx/ui/studio`: 镜头 (`Shot`, `ShotSequence`, `ShotPlate`, `ShotLayer`), 指标与过程 (`Metric`, `Spark`, `Process`, `Compare`), 整页 `FieldPage` (田野) 与 `KilnPage` (窑四号). 根入口 `src/index.ts` 不新增符号. 文档站 `#/gallery` 可切换这两张整页, 镜头, 数据和原来的质感拼贴. 迁移说明见 `docs/reference/migration/studio.md`.
- `src/primitives/deprecate.ts`: `deprecate()` 工具函数, 开发环境同一条废弃只 `console.warn` 一次, 生产环境静默. 暂不进公共入口, 由 P0-Z 集成时决定是否导出.
- `docs/reference/versioning.md`: 版本与破坏性变更策略, 含 0.5 到 0.6 迁移模板.
- 本 CHANGELOG, 回填 0.1.0 到 0.5.0.

### Changed

- 内部: nav 族与 kits 各族 (gallery / stack / glass / card / stage3d) 层层转出的帧驱动工具 (过渡串, 钳位, 趋近, 缓出, 细分弹簧步, 动值表) 收进 `src/motion/drive` (glide, use-motion-table), kits 公共常数收在 `src/kits/tokens.ts`; 删去 nav/parts/use-nav-motion 与 gallery / stack / glass 的族 tokens. 无导出变化, 行为不变.
- controls 的 choice / press / range / compose / dismiss 五族: 族 tokens 里的 cubic-bezier 副本改引用公共曲线表 `CURVE` (`@hx/ui/motion`), 串值不变; `CURVE` 新增 `backOut` (0.34, 1.56, 0.64, 1). press / range 两处过时的 ENGINE-GAP 注释随之去掉.
- `TallyRoll`: 过冲反解的缓存按目标过冲量化成 1000 档 (每档约 6e-5 位), 缓存至多 1000 条; 原来以浮点目标为键, 连续变化的 bounce 会让缓存无限增长. 观感不变.
- `CubeField`: 每块状态改走 RGBA8 数据纹理 (倾角 16 位, 发亮与入场 8 位), 不再受片元 uniform 向量数限制, `gridSize` 上限由 13 放到 64. 实例化网格的 ENGINE-GAP 不变. `packCubes` 改为返回 2n x n 的 RGBA8 字节.
- `SoftShape`: blur 为 0 时不再跑三遍离屏 (形状, 横向, 纵向高斯), 上屏单遍直出清晰层; 原来 passes 恒在, 白跑两遍全屏模糊. 观感不变.
- `HazeCursor`: 烟团补老化 (本库定). 每团带 age 与寿命 (由 trailLength 与 size 派生, 0.4..12 秒), 末 30% 淡出, 过寿命出表; 每帧至多 12 团溅点, 排队中过寿命的不发射, 不再丢弃超出的烟团. 减弱动效不老化, 静止渐隐不变. `hazeSplats` 签名改为 (state, fit, tuning) 并直接返回溅点; `puffHaze` 多一个寿命参数, `HazeTuning` 多 `life`.
- 更正 0.16.0 复核条里 `PrismOrb` 的 PIXEL_BUDGET "同理" 的说法: 是未落项, 本次已补 (见 Added).

## [0.17.0] - 2026-11-10

按序补做: 老控件焦点环统一, 以及 scene / field 族记下的未落项 (DotReveal, FiberStrands, SpringMesh, SoftShape, SparkMark). 只增不删, 无 API 符号变化 (api 快照不变), 新 props 属 minor. 根入口 `src/index.ts` 不变, 无迁移.

### Added

- `FiberStrands`: 新 prop `listening` (默认 false, 不申请麦克风; 打开后以麦克风实时音量作电平, 被拒或不支持时退回 `level`, 宿主 `data-listening` 标出 pending / live / denied / unavailable); 颜色按规格 ROLES 分 7 个角色 (填充, 边光, 外晕按根错位取色, 白芯, 玻璃边, 玻璃高光, 投影), 默认外观随之变化.
- `SpringMesh`: 多点抓取, 每个按下的指针 (多指 / 笔 / 鼠标) 各抓一处, 最多 4 处, 各自拉伸, 压瘪与回弹. 宿主改为 `touch-action: none`, 页面在它上面不再能触摸滚动.
- `SoftShape`: 失焦改为真高斯模糊 (形状遍加横纵两遍可分离高斯, 走内核离屏通道), 替代原来的距离展宽近似; 尖角模糊更自然, 每帧多三遍离屏.
- `SparkMark`: 脉冲与支弧改按轮廓弧长参数沿边走 (规格 uMapFrom / uMapTo), 凹形图形上也贴着轮廓, 替代原来的极角近似.
- `SparkMark`: 补上规格的 PIXEL_BUDGET (像素比按 sqrt(4e6 / 宿主面积) 与 dpr 上限取小, 大宿主自动降分辨率) 与预模糊辉光 (烘在轮廓参数图里, 本体光与轮廓外余晖都取它).
- `DotReveal`: 补上规格的 `fit` (cover / contain / fill, 默认 cover; contain 的留边是纸色) 与抠底 `keyOut` (规格 uMatte / uKey: 与图片四角底色相近处不出网点, 揭开也露纸色; 读不出像素时自动关闭).

### Changed

- 更正 0.16.0 的 ENGINE-GAP 复核条: `SparkMark` 的 PIXEL_BUDGET 与预模糊辉光不是有意替代, 是未落项, 本版已补 (见 Added); 二者都不标 ENGINE-GAP.
- controls 各族老控件的焦点环从 `focus-visible:ring-1 ring-ring` 统一换成 craft 的 `FOCUS_RING` (outline 1px, 偏移 2px, ring 色, 不随 transform 缩放); 原来是 ring-inset 的三处 (DrawerRow, DrawerActions, RipStub) 用 outline 内收 1px. 只改类名, 无 API 变化.

## [0.16.0] - 2026-11-10

cursor 族 `HaloCursor` 与 `HazeCursor` 补做: 原来是 Canvas2D 近似 (描线光带, 软圆烟团), 现在改走 backdrop 内核的 WebGL2 着色器通道 (`useShaderBackdrop` + `ShaderSpec.passes` 乒乓离屏, 共用泛光金字塔), 按规格做流体与烟雾场. 两件同 InkSplash 标 ENGINE-GAP: 半浮点渲染目标不可用时退 RGBA8 范围编码, 精度不足. 根入口 `src/index.ts` 不新增符号. 原有导出与 props 全部保留, 只增不删, 无迁移.

### Added

- `HaloCursor`: 稳定流体 (平流, 散度, Jacobi 压力, 染料三通道 energy / gas / halo 按 linger 各自衰减, MacCormack 近似), 规格的密度与墨色公式, 边缘淡出, 泛光. 新 props `grain`, `quality` (low / medium / high), `lightMode`, `maxDevicePixelRatio`; `glow` 改为泛光强度.
- `HazeCursor`: 自平流烟雾场 (拖拽, 上漂, 旋度噪声湍流), 规格的 wisp / cloud 着色与法线打光, 覆盖公式, 泛光. 新 props `detail`, `grainIntensity`, `bloomStrength`, `bloomRadius`, `bloomThreshold`, `edgeIntensity`, `lightMode`, `fadeDelayMs`, `fadeDurationMs`, `maxDevicePixelRatio`.
- 一并导出 `haloKeep`, `haloSplats`, `hazeSplats`, `hazeFade`, `packSplats` 与 `CURSOR_FLUID` 常数.
- 契约: api 快照 `./surface` 段 726 到 737, 根段 1608 不变; docs-props 随之更新.

### Changed

- ENGINE-GAP 复核 (只改文件头注释, 行为不变): `SoftShape` 的失焦近似不标 ENGINE-GAP (不涉顶点 / 实例化 / 深度, 真高斯模糊可走内核 passes, 列为待补). `SparkMark` 的 PIXEL_BUDGET (由内核 dpr 上限与 maxEdge 代替) 与预模糊辉光 (由距离场解析辉光代替) 不标, 是有意替代; 脉冲沿轮廓的极角近似列为待补. `PrismOrb` 的 PIXEL_BUDGET 同理不算 ENGINE-GAP, 0.15.0 所列 ENGINE-GAP 不变.

## [0.15.0] - 2026-11-10

`@hx/ui/surface` 新收 react-bits Animations 的 D 段 6 件, 开 scene 族 (揭示与立体场). 行为规格取自 `docs/research/catalog/animations.md`, 实现为 HX 自有, 组件名换成本库自己的. 全部走 backdrop 内核的 WebGL2 着色器通道 (`useShaderBackdrop`, DotReveal 用 `ShaderSpec.passes`), 不引 three / ogl / gsap. 规格里靠实例化或顶点变形的部分做片元近似并标 ENGINE-GAP: PrismOrb (尘埃的 GPGPU 实例化粒子), CubeField (实例化方块网格, gridSize 上限 13), SpringMesh (质点弹簧网格的顶点变形). 根入口 `src/index.ts` 不新增符号. 只增不删, 无迁移.

### Added

- `@hx/ui/surface` scene 族: `DotReveal` (HalftoneReveal, 半调网点揭示, 指针与点击爆开), `BayerVeil` (DitherVeil, 有序 / 误差扩散抖动面纱), `PrismOrb` (CrystalizedBall, 等离子玻璃球, 电弧与尘埃), `CubeField` (Cubes, 倾向指针的方块阵, 点击涟漪), `SpringMesh` (ElasticMesh, 可拉伸按压的充气文字或图片, balloon / chrome / jelly / clay), `FiberStrands` (Strands, 发光丝带与折射玻璃球).
- 一并导出各件的模拟纯函数与 `DOT` / `VEIL` / `PRISM` / `PRISM_PRESETS` / `CUBE` / `MESH` / `STRAND` 常数. 颜色只收语义 token 名.
- 契约: api 快照 `./surface` 段 656 到 726, docs-props 随之更新.

## [0.14.0] - 2026-11-10

`@hx/ui/surface` 新收 react-bits Animations 的 C 段 7 件, 开 field 族 (着色器场). 行为规格取自 `docs/research/catalog/animations.md`, 实现为 HX 自有, 组件名换成本库自己的. 全部走 backdrop 内核的 WebGL2 着色器通道 (`useShaderBackdrop`, 需要时用 `ShaderSpec.passes` 乒乓离屏与共用泛光金字塔), 不引 three / ogl / gsap. InkSplash 的半浮点回退精度标 ENGINE-GAP. 根入口 `src/index.ts` 不新增符号. 只增不删, 无迁移.

### Added

- `@hx/ui/surface` field 族: `InkSplash` (SplashCursor, 指针搅动的流体染料, 涡度约束与泛光), `MergeBlobs` (MetaBalls, 轨道漂移的融合球, solid / outline / contour), `ChromeMark` (MetallicPaint, 文字或图片的流动金属条纹), `BeamFlow` (LaserFlow, 落地铺开的光柱), `RippleLens` (RippleDistortion, 图片上的扩散涟漪折射), `SoftShape` (ShapeBlur, 失焦形状与对焦透镜), `SparkMark` (ElectricLogo, 沿图形轮廓的电弧与形变).
- 一并导出各件的模拟纯函数与 `INK` / `MERGE` / `CHROME` / `BEAM` / `LENS` / `SOFT` / `SPARK_MARK` 常数, 以及形状件共用的遮罩栅格化 (`rasterText`, `rasterImage`, `rasterPath`) 与距离场 (`signedDistance`, `sdfCanvas`, `sdfGlsl`). 颜色只收语义 token 名.
- 契约: api 快照 `./surface` 段 566 到 656, docs-props 随之更新.

### Fixed

- cursor 族 `FlockCursor` 补标 ENGINE-GAP (实例化绘制), 0.13.0 段同步改正.

## [0.13.0] - 2026-11-10

`@hx/ui/surface` 新收 react-bits Animations 的 B 段 6 件, 开 cursor 族 (跟手画布). 行为规格取自 `docs/research/catalog/animations.md`, 实现为 HX 自有, 组件名换成本库自己的. 规格是 WebGL 着色器场, 这里全部接在 backdrop 内核的 Canvas2D 渲染器上近似; FlockCursor 的实例化绘制标 ENGINE-GAP (2026-11-10 补). 根入口 `src/index.ts` 不新增符号. 只增不删, 无迁移.

### Added

- `@hx/ui/surface` cursor 族: `MeldCursor` (BlobCursor, 弹簧头加尾链的融滴, 点击溅滴, 质量扣减回长), `HaloCursor` (GlowCursor, 三层余辉光带), `HazeCursor` (GhostCursor, 烟团拖尾, 上漂与湍流), `FlockCursor` (SwarmCursor, 绕指针打转的粒子群, 闲时漫游, 点击炸开), `StreamerCursor` (Ribbons, 弹簧彩带, lens / comet / even 宽度曲线), `NudgeGrid` (CursorGrid, 垫底网格, 指针附近亮格, 点击扩散波).
- 一并导出各件的模拟纯函数 (`stepMeld`, `stepHalo`, `stepHaze`, `stepFlock`, `stepStreamers`, `stepNudge` 等) 与 `MELD` / `HALO` / `HAZE` / `FLOCK` / `STREAMER` / `NUDGE` 常数, 以及 `pointerPx` / `pointerVelocityPx`. 颜色只收语义 token 名.
- 契约: api 快照 `./surface` 段 491 到 566, docs-props 随之更新.

## [0.12.0] - 2026-11-10

`@hx/ui/surface` 新收 react-bits Animations 的 A 段 7 件, 开 loop / edge / texture / sticker 四个族, pointer 族加 1 件. 行为规格取自 `docs/research/catalog/animations.md`, 实现为 HX 自有, 组件名换成本库自己的. 根入口 `src/index.ts` 不新增符号. 只增不删, 无迁移.

### Added

- `@hx/ui/surface` loop 族: `MarkRail` (LogoLoop, 可拖可甩的标志跑马灯), `OrbitRing` (OrbitImages, 沿椭圆或路径环绕的图片).
- edge 族: `CometBorder` (StarBorder, 沿圆角边框跑的彗星光), `SparkEdge` (ElectricBorder, 值噪声抖动的电弧边框, 浪涌与指针放电).
- texture 族: `GrainLayer` (Noise, 按帧重抽的颗粒叠层).
- sticker 族: `PeelSticker` (StickerPeel, 悬停揭角, 可拖动摆动). 卷曲与表面光照标 ENGINE-GAP, 当前是沿直线对折.
- pointer 族: `CellTrail` (PixelTrail, 网格像素轨迹, 方 / 圆 / 菱形, fade / shrink / dither 衰减).
- 一并导出各件的纯函数与 `RAIL` / `ORBIT` / `COMET` / `SPARK_EDGE` / `GRAIN` / `PEEL` / `CELL` 等常数. 画布件全部是 Canvas2D, 颜色经语义 token 读计算色, 不写色值, 不引 three / WebGL / 动画库.
- 契约: api 快照 `./surface` 段 422 到 491, docs-props 随之更新.

### Changed

- loop 族的 `wrapOffset` 在接入前改名 `railOffset`, 避开 text/scroll 已公开的同名函数 (loop 族此前未公开, 不算破坏).

## [0.11.0] - 2026-11-10

`@hx/ui/surface` 新收 text/pointer 族 4 件, 是 react-bits TextAnimations 余量中跟随指针的文字效果. 行为规格取自 `docs/research/catalog/textanimations.md`, 实现为 HX 自有, 组件名换成本库自己的. 根入口 `src/index.ts` 不新增符号. 只增不删, 无迁移.

### Added

- `@hx/ui/surface`: `ExtrudeText` (DepthText, 逐层堆叠的立体字, 随指针或自转倾斜), `WakeText` (EchoText, 跟随指针的残影字链, 点击散开), `DraftText` (TechText, DOM + SVG 的制图字: 近邻描边, 选框与坐标, 可拖动回弹), `StampTrail` (TextCursor, 区域内沿指针路径盖字章, 停下后逐个收走). 一并导出各件的纯函数 (`extrudeLayers`, `followChain`, `nearestGlyph`, `stampLook` 等) 与 `EXTRUDE_*` / `WAKE_*` / `DRAFT_*` / `STAMP_*` 常数. 颜色只收语义 token 名. 不引 three / 画布 / 动画库.
- 契约: api 快照 `./surface` 段与 docs-props 随之更新.

## [0.10.0] - 2026-11-10

新增两个子路径 `@hx/ui/controls` 与 `@hx/ui/kits`, 收 react-bits Components 余量的 48 件中的 controls 15 件与 kits 33 件. 行为规格取自 `docs/research/catalog/components-1.md` / `-2.md`, 实现为 HX 自有, 组件名换成本库自己的. 根入口 `src/index.ts` 不新增符号. 只增不删, 无迁移.

### Added

- `@hx/ui/controls`: press / range / compose / choice / dismiss / nav 六族. 本批新增 `GlintButton`, `TallyRoll`, `StretchSlider`, `ArcField`, `ReelPicker`, `StepTrail`, `PillTabs`, `MagnifyDock`, `ProximityRail`, `GooTabs`, `GlassTiles`, `PillBurst`, `DeckNav`, `LayerDrawer`, `MarqueeRows`, 与先前各族控件一起从该子路径发布.
- `@hx/ui/kits`: gallery 11 件 (`FoldGallery`, `SpringCarousel`, `RingCarousel`, `BendGallery`, `DepthDeck`, `SphereWall`, `FlexReel`, `BlendSlider`, `HelixScroll`, `PosterFlight`, `DriftColumns`), stack 8 件 (`PopList`, `ScrollPile`, `SwipeStack`, `CycleDeck`, `SpreadCards`, `FlowMasonry`, `TintGrid`, `GlowBento`), glass 2 件 (`LensGlass`, `FrostPanel`), card 9 件 (`LampCard`, `EdgeGlow`, `TiltCard`, `BadgeCard`, `PixelBloom`, `FoilCard`, `MirrorCard`, `FrayCard`, `FileFolder`), stage3d 3 件 (`SwingLanyard`, `OrbitViewer`, `SphereMenu`). 不引 three / WebGL / 动画库; 着色器或 3D 管线才能做到的部分在组件文件头与各族 note 里标 `ENGINE-GAP:`.
- `@hx/ui/motion`: 公共曲线表 `CURVE`, `cssCurve`, `CurveName` (outQuint, outStrong, inOutQuart, backOutSoft, lift, popOut, outQuart, outCubic, inQuart, flow, outExpo, inOutCubic, settle).
- 令牌: 光谱阶梯 `--spectrum-1` .. `--spectrum-6` (蓝, 青, 绿, 黄, 红, 紫), 亮暗两套各取色板不同阶, 皮肤可覆盖.
- 契约: `check-api-snapshot` 新增 `./controls` 与 `./kits` 两段; `docs-props` 对 `./controls` 与 `./kits` 全量抽 props.

## [0.7.0] - 2026-11-03

V0 十项与 V1 区块层接进公共入口 (集成任务 V0-Z). 公共符号 981 -> 1599, 只增不删, 无迁移.

### Added

- 运行时主题 `src/provider`: `HxProvider`, `createTheme` / `varsToCss` / `isHxTheme`, `useTheme` / `useDefaults` / `mergeDefaults`, `getThemeScript`.
- 国际化 `src/locale`: `LocaleProvider`, `useLocale` / `useLocaleText`, `formatNumber` / `formatCurrency` / `formatDate` / `formatDateTime` / `formatRelative`, `zhCN` / `enUS` 语言包.
- 共享 hooks `src/hooks`: state / dom / browser / input 四类 16 个 hook (`useControllableState`, `useMediaQuery`, `useHotkeys` ...).
- 皮肤与密度 `src/skins`: 六套皮肤 (default / mono / linear / fintech / emerald / retail) 与 compact / comfortable / spacious 三档密度, `applySkin` / `applyDensity` / `readSkin` / `readDensity`.
- 营销排版 `src/typography`: `Display`, `Eyebrow`, `Kicker`, `Lead`, `GradientText`, `Prose`.
- 媒体原语 `src/media`: `Image`, `ThemedImage`, `Video`, `Gallery`, `Lightbox`, `DeviceFrame`, `BrowserFrame`.
- 视觉效果件新增 `MeshGradient`, `Grain`, `Beam`, `GridLines`, `MaskFade`, `GradientBorder`.
- 动效新增 `ScrollProgress`, `Parallax`, `StickyScroll`, `RotatingText`, `SplitText` 与编排 (`orchestrate` / `useOrchestration`).
- 站点外壳 `src/site`: `SiteHeader`, `MegaMenu`, `MobileNav`, `AnnouncementBar`, `LocaleSwitcher`, `SearchOverlay`, `SiteFooter`, `ThemeSwitcher`.
- 商业原子 `src/commerce`: `Price`, `PromoBadge`, `ProductSwatch`, `SizeSelector`, `RatingSummary`.
- 区块层 `src/blocks`: `_shared` 基座 (`BlockShell` / `SectionHeading` / `BlocksProvider` / `PageComposer`) 与 site / marketing / commerce / docs / portfolio 五类区块; 分类写法 `Blocks.Marketing.Hero` 与平铺导出并存. marketing 与 commerce 补了桶文件 `index.ts`.
- 样式入口 `@hx/ui/base.css`, `@hx/ui/skins.css`, `@hx/ui/density.css`; `styles.css` 已在 `tokens.css` 之后引入皮肤层, 层序仍为 hx.tokens -> hx.base -> hx.components.
- 常量桶 `src/constants` 接入上述各层的常量文件; 同值重名的指定单一来源, 电商活动首屏的 `HERO_LAYOUT` 另以 `CAMPAIGN_HERO_LAYOUT` 转出.
- 文档站新增 "媒体" 与 "区块" 两组共 16 页, "排版" 组新增营销排版页.

### Changed

- 跨层同名的导出按层加前缀: 站点区块 `BlocksSiteHeader` / `BlocksSiteFooter` / `BlocksMobileNav` / `BlocksAnnouncementBar` / `BlocksSearchSpec`, 以及 `siteResolveSlots`, `blocksResolveSlots`, `blocksHashTarget`, `BlocksBadge`, `BlocksNewsletterStatus`, `Site*` / `Commerce*` / `Blocks*` 前缀的 slot 类型. 平铺的 `SiteHeader` 等指 `src/site` 的外壳零件, `resolveSlots` 指 `src/media` 的版本.

## [0.5.0] - 2026-11-02

公共符号 894 -> 979, 只增不删, 无迁移.

### Added

- 动效引擎 `src/motion`: `SPRING` 三档, `MOTION_PRESETS` 七种, `Reveal`, `Stagger` / `StaggerItem`, `AnimatedNumber`, `PageTransition`, `FadeSwap`, `useMotionTokens` / `readMotionTokens`, `timingTransition`.
- 布局原语 `src/box`: `Stack` / `HStack` / `VStack` / `Spacer`, `Grid` / `AutoGrid`, `Container` / `Section` / `Center`, `Bento` / `BentoItem`, `SplitView` (包 resizable 并持久化尺寸).
- 视觉效果件 `src/effects`: `SpotlightCard`, `BorderBeam`, `Marquee`, `Backdrop`, `GlassPanel`; 新样式入口 `@hx/ui/effects.css`, 已并入 `styles.css`.
- 富交互件 `src/widgets`: `Timeline`, `Rating`, `FileDropzone`, `TagInput`, `ColorSwatch`.
- 令牌: 表面三级 `surface-raised` / `overlay` / `sunken`, 品牌辅色 `accent-2` 与渐变, `--blur-glass`, `--duration-instant` / `emphasized`, `--ease-in-out` / `emphasized` / `spring`; `motion.css` 关键帧由 5 条增至 14 条, 均带 reduced-motion 兜底.
- 既有组件的可选变体: `Card` 的 elevated / glass / lift, `Button` 的 gradient, `Tabs` 滑动指示器, `StatCard` 的 trend 与迷你折线.

### Changed

- 阴影五档重写为双层 (近处锐影 + 远处柔影), 亮色透明度更低. 默认变体渲染的类名不变, 但阴影观感会变化.

### Fixed

- 同步 `package-lock.json`, 补回三个缺失的图标包.

## [0.4.0] - 2026-10-31

公共符号新增 4 个, 共 894 个.

### Added

- 公共导出补上 `DOC_PAGE_ID`, `DOC_EVENT`, `DOC_SHELL_CLS`, `NAV_ICON` (此前已在 public-constants 中但入口漏列).

### Changed

- `@iconify-json/solar` 与 `@iconify-json/mdi` 提升为库的 `peerDependencies`. 使用方需自行安装, 否则图标类渲染为空.

### Fixed

- `check-docs-registry` 同时识别字面量 case 与 `case DOC_PAGE_ID.x:` 两种写法, 不再误报 nav-without-case.

### Migration

- 安装两个图标 peer: `npm i @iconify-json/solar @iconify-json/mdi`.

## [0.3.0] - 2026-10-31

### Added

- agent 过程组件进入公共导出: `Thinking` / `ThinkingBranches`, `SubagentCard` / `SubagentGroup`, `TodoTree` / `TodoNode`, `StatusGlyph`, `deriveTodoStatus`, `extractHeadline`.
- agent 相关常量导出: `AGENT_DEMO_STATUS`, `TODO_STATUS`, `TOOL_STATE`, `DIFF_KIND`, `DOC_KEY` 等.
- 文档站增加思考计时, 发散思考, 子代理与 TodoTree 演示页.

### Removed

- 文档站合并重复页并移除空演示页 (只影响文档站, 不影响库导出).

## [0.2.1] - 2026-10-31

### Added

- `DiffEditor`: CodeEditor 的左右对比模式, 共用本地 monaco 加载与主题, 行下说明走 view zone. 新导出 `DiffEditorProps`, `DiffLineNote`, `DiffSide`.

### Changed

- `src/index.ts` 的多行导出收紧, 入口文件行数回到 300 行上限以内.

## [0.2.0] - 2026-10-31

本版是第一个带 API 快照门禁的版本, 入口形状有破坏性变化.

### Added

- 流式 Markdown, Monaco 代码编辑器, Trace 实时生成模式, 模板页 (#21, #28).
- 动效契约导出: `MotionPresence`, `MotionPoint`, `bindGesture`, `bindScrollProgress`, `gestureDelta`, `layoutDelta`, `presenceDuration`, `retainedIds`, `scrollProgress`; `playLayout` 与 `MotionList` 从入口导出 (#35, #37).
- 门禁: API 快照 (`check-api-snapshot`) 与版本联动 (`check-api-version`), sideEffects 只允许 CSS 的 economy 检查, 可复原的视觉基线与刻画产物.

### Changed

- `monaco`, `xyflow`, `shiki`, `markstream` 改为可选 peer 依赖, 用到对应组件时由使用方安装.
- 仅作为类型的名字改为 `export type`.

### Removed

- `src/index.ts` 不再使用 `export *`, 改为逐名导出; 包内 `./src/*` 深路径导出去掉.

### Fixed

- 蓝图引脚视觉不再吞指针事件, Handle 提到上层; Markdown 代码块改用 CodeBlock 渲染; 列表内代码围栏保留 `<li>` 嵌套.

### Migration

- 原先经 `@hx/ui/src/...` 深路径引用的代码改为从 `@hx/ui` 入口具名导入.
- 用到 CodeEditor, 蓝图画布, 代码高亮或流式 Markdown 的项目, 补装对应 peer 依赖.

## [0.1.2] - 2026-10-21

### Changed

- 版本号对齐 Release 产物, 无代码变化.

## [0.1.1] - 2026-10-21

### Added

- 库构建与 GitHub Release 分发, 不需要 npm 账号 (#19); 安装说明见 `docs/tutorials/install.md`.
- `tsconfig.build.json` 归入 lib lane.

## [0.1.0] - 2026-09-28 .. 2026-10-21

首个版本, 从 0.0 一路累积到 PR #17 合入.

### Added

- 独立组件库与可交互文档站; 补齐 radix 组件, 并对标 shadcn/ui 补齐全部组件 (组合式版本与已有组件并存).
- 节点蓝图库: 自定义节点, 连接合法性判定, 执行流, 子图折叠, UE5 式注释与连线, 自动布局, 撤销重做, 多标签同步, 给 Agent 用的构建 API; 画布层接入 React Flow 并设为默认.
- 布局件: 图标槽, 通用树 (行内重命名, 状态位, 右键菜单与拖放), 可收起侧栏, 顶栏导航, 会话状态指示点.
- hx-browser 实时预览库组件 (协议客户端 + 钩子), 子路径 `@hx/ui/hxbrowser` 与 `@hx/ui/hxbrowser/protocol`.
- agent 交互组件: `UsageMeter`, `DiffView`, 内联审批等, 以及概览页.
- 主题: 暗色改为 GitHub Dark Dimmed, 语义状态色, 动效令牌, 水波纹.
- 三层验证门禁与质量规则 (HC-* / PROJECT-UI-*), 前端 PR 附 GIF 演示.

### Fixed

- 蓝图: 拖拽乱飞与闪屏, 回边斜穿节点, 注释框空壳与遮挡, 同步无条件接受对端的图, 独立页面被弹窗拦截.
- carousel 箭头按下丢失点击, input-otp 激活格边线, native-select 菜单配色.

### Removed

- 源码里的开发日记式注释, 并加门禁拦住.

[Unreleased]: https://github.com/HengXin666/HX-UI/compare/v0.5.0...HEAD
[0.5.0]: https://github.com/HengXin666/HX-UI/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/HengXin666/HX-UI/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/HengXin666/HX-UI/compare/v0.2.1...v0.3.0
[0.2.1]: https://github.com/HengXin666/HX-UI/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/HengXin666/HX-UI/compare/v0.1.2...v0.2.0
[0.1.2]: https://github.com/HengXin666/HX-UI/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/HengXin666/HX-UI/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/HengXin666/HX-UI/releases/tag/v0.1.0
