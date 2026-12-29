# 参与 HX-UI

## 下游项目需要 UI 时

1. 先查有没有现成的: 文档站 (<https://hengxin666.github.io/HX-UI/>, 本地 `npm run dev`), `src/components/ui/` 与各拓展包, 以及现有组件能否组合出需要的界面
2. 没有就用 GitHub Issue 的「组件需求」模板 (`.github/ISSUE_TEMPLATE/component-request.yml`, label `component-request`) 提 issue: 下游项目, 使用场景, 期望的 API 或交互, 参考截图, 目前手搓代码的位置
3. 不要在下游项目手搓控件, 通用的和业务的都一样: 先进 HX-UI, 见下面「业务特化组件」

## 环境与检查

- Node 22.18+ (脚本是 `.ts`, Node 原生运行), npm 10; 依赖从锁文件装: `npm ci`
- 提交前跑一遍与 CI (`.github/workflows/ci.yml`) 相同的检查:

| 命令 | 作用 |
|---|---|
| `npx tsc -b` | 类型检查 (src + 文档站) |
| `npm run check` | 体积预算, `"use client"` 边界, 基础件逻辑用例 |
| `npm run check:bp` / `npm run check:agent` | 蓝图 / Agent 拓展包回归 |
| `npm run check:biz` | 不新增裸色值 (`scripts/color-baseline.json` 只减不增; 修掉旧的后跑 `node scripts/biz-check.ts --update-baseline`), 业务特化条目的演示, 令牌色与主题变量登记, 复刻页规则 ([docs/refs/landing-rules.md](./docs/refs/landing-rules.md)); 已含在 `npm run check` 里 |
| `npx vite build` | 文档站构建 |
| `npm run pack:check` | 构建发布包, `npm pack`, 校验产物 |

## 约定

- 规则见 [docs/guide.md](./docs/guide.md) 的「规则」与 [AGENTS.md](./AGENTS.md): 颜色只用令牌, 动效只动 transform / opacity / filter 并尊重减弱动效, 线条 1px, 滚动条用全局自定义样式
- 新组件: `src/components/ui/<name>.tsx` + 文档页 `site/src/docs/entries/<slug>.ts` 与 `<slug>.demo.tsx`, 在 `site/src/docs/registry.ts` 登记, 在浏览器里看过才算完成; 同步 `llms.txt` 与 `CHANGELOG.md`
- 提交信息遵循 Conventional Commits (`feat(ui): ...`, `fix(docs): ...`), 关联 issue 写 `Closes #<号>`
- 1.x 旧版在 `legacy/v1` 分支存档, 不再接受改动

## 业务特化组件

所有仓库的前端都必须用 HX-UI. 消费仓库缺组件时, 不在那边手搓一次性组件, 先把它做进 HX-UI. 只有一个仓库用, 甚至只属于一个品牌的组件也照样进来, 归到文档站第 4 个分区「业务特化」(`#/biz`)

### 分类只靠元数据

- 组件按它的种类放 (`src/components/ui`, `src/interactions` ...), 不建业务专用目录
- 文档条目 (`site/src/docs/entries/<slug>.ts`) 写 `biz` 字段: `consumers` (哪些仓库在用, 如 `HengXin666/HX-AIOA`), `why` (为什么现有组件组合不出来), `issue` (HX-UI issue 号, 或跨仓库引用 `"owner/repo#N"`), `themeVars` (组件变量登记), 可选 `brand` (只服务某个品牌), `promote` (满足什么条件可以晋升为通用)
- `section` 和 `group` 照常写它晋升后该去的分区和分组; 有 `biz` 时文档站把它放进「业务特化」, 按消费方分组
- 晋升为通用: 删掉 `biz` 字段, 地址从 `#/biz/<slug>` 回到原分区. 晋升条件: 第二个仓库要用, 或 API 已经不带业务字段

### 硬要求

1. 风格与颜色统一: 只用令牌和主题变量 (`bg-brand`, `text-muted-foreground`, `var(--hx-*)`), 组件文件里不写裸色值 (hex, rgb, hsl, oklch). 不能各自配色
2. 可主题化: 组件自己的变量命名 `--hx-<组件>-*`, 默认值引用基础令牌, 在 `biz.themeVars` 里逐个登记 (名称, 默认值, 用途). 这和 VS Code 主题的 contribution points 一样: 组件声明它贡献哪些可配置的变量, 宿主的主题或插件覆盖它们, 与「万物皆插件」一致
3. 专业的实现质量: 按下面的清单逐条过, 不收应付的组件
4. 消费方必须用发布版: 组件进 HX-UI 并发版后, 消费仓库升级到这个版本, 改用 `@hx/ui` 的导出, 删掉本地副本. 不允许发到库里却继续用自己那份

### 流程

1. 在 HX-UI 开 issue (组件需求模板), 写消费方和场景
2. 分支上实现组件 + 文档条目和演示 + `biz` 元数据, 同步 `llms.txt` 与 `CHANGELOG.md`
3. PR 用业务特化模板 (`?template=business-component.md`): Why, 消费方, 晋升条件, 主题变量, 亮暗截图
4. 合入后按本仓库规则发版 (版本号 + CHANGELOG, 推 `v<version>` tag, release.yml 出包)
5. 消费仓库的 PR 升级 `@hx/ui`, 删本地副本, 在 HX-UI 的 issue 里回帖链接

### 质量清单

- [ ] 只用令牌和已登记的主题变量, 没有裸色值
- [ ] 亮色和暗色都在浏览器里看过, 截图附在 PR
- [ ] 键盘可达, 焦点可见, 有合适的 aria 属性
- [ ] 动效只动 transform / opacity / filter, 减弱动效时给终态, 状态变化 150-250ms 过渡
- [ ] API 不带消费方的私有类型; 数据从 props 进, 文案可配置
- [ ] 文档条目有真实场景的演示和属性表, `biz` 元数据完整
- [ ] 需要 `"use client"` 的文件写了指令, `npm run check` 通过
