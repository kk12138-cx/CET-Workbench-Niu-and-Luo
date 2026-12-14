# CET-4 学习工作台 v1 独立评审（内容准确性 + 视觉体验）

- 对应共享任务：`task-6`
- 评审对象：`CET-4/` 第一版（`src/`、数据、`tests/screenshots/`）
- 快照：源码 2026-12-14 23:57 前（最新改动 `quiz.ts` 23:53:23、`vocab.css`/`Vocabulary.tsx` 23:45:42、`base.css` 23:44:32）；`tests/screenshots/` 为 23:41:55–23:42:08；`tests/qa/` 新增 20 张桌面 + 6 张移动截图（23:51–23:52）。对比度按**当前 CSS** 计算。
- 评审范围：阅读 15 题、听力 11 题逐题核对；词汇 80 词全量核对；写作 3 篇、翻译 3 段核对；报告/图表数据自洽核对；10 张 `tests/screenshots` + 关键 `tests/qa` 新图（空状态、移动端、自测结果、提交态）+ 关键 CSS 检查。QA 端到端 14/14（743 项断言）已通过，本评审不重复功能回归。

> **收尾状态（2026-12-14 23:58 复核）**：正文是 23:53 首次评审快照；Lead 已在 23:53–23:56 修复原 M1/M2/M3 与 m1–m8，并刷新了 23:57 的 `tests/screenshots/`。逐项复核见文末 **「Lead 处理回执（收尾）」**。**当前没有未修的 Major 或内容错误**；只剩残余 9.5–10.5px 小字（可选）与 `tests/qa` 需重跑/重拍（其最近一次运行仍在修复前 23:52）。正文「建议优先修的前 5 项」是首次评审时点，收尾行动以回执为准。

## TL;DR

**内容质量高，0 Critical；`review-v1` 只剩 1 项内容 Major（M2 报告口径）与 1 项视觉 Major（M3 字号/移动端）。视觉没有阻断性问题，但建议再做一轮「字阶 + 对比度」收尾。**

- **内容：0 Critical。** 26 道阅读/听力题全部核对通过：答案下标、正确选项内容、解析里的 A/B/C/D 对应、所引段落与英文引文均一致；未发现答案不被原文支持、答案下标写错、或两个选项都可成立。写作 3 篇词数 163 / 149 / 147（要求 120–180），图表 38+26+21+10+5=100 且范文与题目一致；翻译 3 段信息完整。**80/80 词**的音标、词性、释义、例句逐条检查，仅 `v057`、`v023` 有词性/音标小问题。
- **评审期间已修复并复核：原「自测近义选项」问题（曾拟为 M1）。** `quiz.ts` 在 23:53:23 已加入 `isRelatedWord` / `pickDistractors` 过滤；我用 20,000 套 10 题自测重新模拟，强近义组（maintain/sustain/preserve、demand/require、assess/evaluate、impact/influence/affect/effect、concentrate/focus）干扰 **0 次**，选项长度、答案下标、释义去重均正常，`tsc --noEmit` 通过（exit 0）。该项不再计入待办；建议只补 1 个回归单测。
- **内容上剩下的 1 项 Major**：**M2 学习报告**「本周节奏 / 本周累计」的实际口径是「近 7 天」，默认演示数据（周一）下同一张卡片里同时出现「本周」与「近 7 天 · 共 166 分钟」，自相矛盾；空报告同样如此。
- **视觉：整体层级、配色、字体搭配是亮点**（衬线标题 + 无衬线正文、模块色编码、倒计时/大数字；空状态经 `tests/qa/17-report-empty.png`、`04-vocab-empty-state.png` 等验证，完整可用）。值得修的是：**M3 小字号与移动端字号倒挂**（大量中文提示/标签 8.5–11.5px，`mobile-06-report.png` 已确认移动端日期 8px、周几 9px、标签 9–9.5px；移动端做题选项 12px、题干 13px 反而小于桌面）、**m1 剩余低对比度**（`--muted-2`、禁用主按钮 1.58:1、占位符 2.36:1 等）、**m2 阅读卡片中空 / 写译两栏高度失衡**、**m3 听力列表「播放键」实为跳转链接**、**m4 闪卡提示重复**。

> 已知项按约定未重复计入；复核状态见「评审范围与方法」末尾。

---

## 评审范围与方法

- **数据校验**：用 Node 24 原生导入 TS 数据运行临时脚本（位于 `CET-4/review/tmp/`，评审结束已删除）：
  - 26 题 `answer` 下标与 `options[answer]` 内容、解析中的字母与「对应 X」、英文引文是否在原文/脚本中、段号引用；
  - 报告/概览/词汇/听力/阅读的计数与图表加总；
  - 80 词汇的音标格式、例句长度、例句是否含目标词、tag 数量与 id 连续性；
  - 3 篇范文/3 段参考译文的 `countEnglishWords` 词数；
  - 自测组卷的近义冲突模拟：修复前 30,000 套（发现问题）、修复后 20,000 套（复核通过，0 冲突）。
- **视觉检查**：逐张查看 `tests/screenshots/` 的 10 张图，并对报告、写作、听力播放器、移动端顶栏/清单做 2× 裁剪放大；对 6 个 CSS 文件做字号（≤11px）与对比度扫描（按当前 `:root` 值计算 WCAG 相对亮度）。
- **限制**：
  - 沙箱内无法启动 Edge/Playwright（`spawn EPERM`），本次**未自行截图**；视觉结论来自 23:42 `tests/screenshots/` 与 23:51–23:52 `tests/qa/` 新图，以及当前 CSS。
  - 移动端现有 `tests/qa/mobile-01..06`（overview / drawer / vocab / vocab-list / reading / report），已确认报告与阅读列表；仍**没有移动端做题页**（`reading/r1`、`listening/l1`）与移动端写译截图，M3 中「移动端选项 12px / 题干 13px」由 CSS 确认，建议补拍一张 390px 的 `reading/r1` 验收。
  - `tests/qa/11-translation-t1-done.png` 中侧栏/顶栏位置错位，是 Playwright 全页截图对 `sticky` 元素的截取伪影（该页此前被滚动过），**不是产品布局问题**，未计入；官方 `shot.mjs` 会先回顶，不会出现。
- **已知项复核（不计入问题数）**：
  - 阅读题面板内部滚动截断：✅ 23:42 `reading-r1-desktop.png` 已完整显示 5 题 + 提交按钮，`.read-question-panel { position: static; overflow: visible }` 已生效。
  - 倒计时「调整」按钮对比度：✅ 23:42 截图中已为深色底 + 白字。
  - 页头描述孤字换行：概览桌面/词汇已修复；**翻译页**在 23:51 `tests/qa/11-translation-t1-done.png` 仍把「地。」折到第二行，**390px 概览**在 23:52 `mobile-01-overview.png` 仍把「清。」折到第二行；若仍在修，可给 `.page-desc, .dash-lede` 加 `text-wrap: pretty` / `balance` 或缩短文案。
  - 移动端顶栏图标无文字：✅ 23:42 `overview-mobile.png` 中「示例进度」「连续 7 天」均带文字；仅 `≤380px` 隐藏「示例进度」文字，390px 正常。
- **评审期间已修复（复核通过）**：
  - **原 M1 自测近义选项**：`CET-4/src/lib/quiz.ts` 23:53:23 已加入 `isRelatedWord` / `pickDistractors`（synonyms 归一化、释义互提、中文义项交集）。修复前模拟 30,000 套中约 5.7% 套题出现强近义干扰；修复后 20,000 套 **0 次**，选项长度=4、答案下标正确、同一套 meaning 释义不重复；`tsc --noEmit` exit 0。剩余建议仅补一个固定随机源的回归单测（见「内容意见」第 2 项）。

---

## Critical

无。

- 26 道阅读/听力题没有发现答案不被原文支持、答案下标写错、解析引用错误、或两个选项都成立的情况。
- 没有发现会导致数据丢失、错误记分或页面无法使用的阻断性问题。

---

## Major

### M2 [内容 · 数据口径] 报告「本周」与「近 7 天」混用，默认示例数据（周一）下自相矛盾

- **现状**：`StudyContext.buildWeekly()` 生成的是「今天往前 7 天」的滚动窗口（`CET-4/src/state/StudyContext.tsx:149–165`），`WeeklyChart` 的 `aria-label` 也写「最近七天」（`CET-4/src/components/WeeklyChart.tsx:20`）；但 `Report.tsx` 的标题/注释/洞察写「本周」：
  - `Report.tsx:320`：`本周累计学习 {weekTotal} 分钟`
  - `Report.tsx:333`：`本周节奏`；同卡片右上角 `近 7 天 · 共 {weekTotal} 分钟`（`Report.tsx:336`）
  - `Report.tsx:204–209`：`这一周还没有学习记录…` / `这一周每天都留下了学习记录…` / `这一周有 N 天在学习…`
  - 图表横轴为「二 8 → 一 14」（跨上周二至本周一）；`WeeklyChart.tsx:57–59` 另有 `7 天累计 166 分钟`。
- **证据**（`report-desktop.png`、`mobile-06-report.png`，默认演示数据，今天 2026-12-14 周一）：
  - 同一张卡片里并排出现「本周节奏」与「近 7 天 · 共 166 分钟」；
  - 「连续打卡 7 天 / 本周累计学习 166 分钟」——但 166 分钟中有 144 分钟发生在 12/8–12/13（上周二至周日），本周一只有 22 分钟。
  - `tests/qa/17-report-empty.png` 的空状态同样写着「本周节奏 / 近 7 天 · 共 0 分钟 / 这一周还没有学习记录 / 本周累计学习 0 分钟」，说明这不是演示数据特例。
  - 报告数据本身加总无误：22+27+24+25+20+26+22 = 166，今天 6+8+8 = 22，见「已核对通过」。
- **影响**：报告是建立数据信任的核心页面；默认演示状态即可见口径矛盾，用户会怀疑统计准确性。文案修改成本极低。
- **建议**（二选一，推荐 A）：
  - **A. 保留 7 天滚动窗口，统一改文案**：`本周节奏`→`近 7 天节奏`；`本周累计学习`→`近 7 天累计学习`；洞察中的「这一周」→「最近 7 天」；顺手删掉 `Report.tsx:336` 或 `WeeklyChart.tsx:57–59` 其中一处重复的累计（保留一处即可）。
  - **B. 真按自然周计算**：`buildWeekly` 改为从本周一生成 7 天，并把卡片右上「近 7 天」改为「本周」；未来日期显示 0。工作量较大，且周一/周二时 7 天中大部分会是 0。
- **验收**：在周一、周三、周日各看一次，确保「本周 / 近 7 天」文案与图表日期范围、累计分钟一致。

### M3 [视觉 · 可读性 / 移动端] 小字号泛滥；移动端做题区字号反而小于桌面

- **现状**：6 个样式表合计约 **132 条** `font-size ≤ 11px` 的声明（含英文大写 kicker 与装饰字）。其中**中文说明/元信息**大量落在 8.5–11.5px，移动端进一步缩小；而核心做题区的选项在移动端反而比桌面更小：
  - **报告**（`report.css`）：`.weekly-date` 8.5px（`302–306`；≤560px 时 **8px**，`821–823`）、`.timeline-time` 9.5px（`700–705`）、`.badge-progress` 9.5px（`594–604`）、`.badge-copy p` 10.5px（`587–592`）、`.skill-detail` / `.skill-note` 10px（`467–480`）、`.metric-note` 11px（`159–167`；≤560px 时 **9px**，`804–806`）、`.metric-label` 11px（`115–122`；≤560px 时 **9.5px**，`792–794`）、`.weekly-value` / `.weekly-weekday` 10.5/10px（≤560px 时 **9px**）。
  - **学习页提示**（承载方法指导的正文级内容）：`.reading-tip p` 11.5px（`study.css:941–946`）、`.listen-player-tip p` 11.5px（`570–574`）、`.write-tip` 11px（`1443–1451`）、`.write-expressions li span` 11px（`1438–1441`）、`.trans-tips li` 12px。
  - **中文标签**：`.listen-tip-label` 9px（`study.css:558–568`）、`.write-label` 9.5px（`1295–1305`）、`.flash-note-label` 9px（`vocab.css:387`）、`.nav-group-label` 9.5px（`shell.css:264–271`）、`.word-list-head` 9px（`vocab.css:668`）。
  - **移动端做题区倒挂**：桌面 `.option-btn` 13px / `.question-stem` 14px（`base.css:880–886, 908–922`）；`≤560px` 改为 **`.option-btn` 12px / `.question-stem` 13px**（`study.css:2006–2013`）。阅读文章移动端为 15.5px（`study.css:1859–1862`），即「文章大、选项小」，长英文选项在 390px 屏上很吃力。
  - **截图可见**：报告里的时间/徽章说明、阅读小贴士正文、听力小策略、写作提示都明显偏小；移动端概览的 `.stat-label` 9.5px / `.stat-value small` 9px（`dashboard.css:1045–1051`）、`.dash-dayline` 9.5px；`tests/qa/mobile-06-report.png`（390px）中周几/日期 9px/8px、指标标签 9–9.5px、注释 9px，已确认落到实际页面。
- **影响**：中文 8–10px 在 1440 桌面与手机上都低于舒适阅读阈值，方法提示（而不是装饰）被压缩，移动端做题核心流程直接受影响；这属于产品级可读性问题，不只是「精致度」。
- **建议**（统一字阶，避免逐条救火）：
  1. 定下限：中文正文/说明 **≥ 12px**（建议 12.5–13px）；中文元信息/标签 **≥ 10.5px**（最好 11px）；仅英文大写 kicker 与纯装饰数字可到 9–10px；**移动端不缩小中文文字**（保持桌面值或 +0.5px）。
  2. 优先改报告：`.metric-note` → 11.5px（移动端 11px）、`.weekly-date` → 10px、`.timeline-time` → 11px、`.badge-copy p` → 11px、`.skill-detail` → 11px、`.badge-progress` → 10.5px；删除 ≤560px 对 `.metric-label/.metric-note/.metric-value small/.weekly-*` 的 8–9.5px 覆盖。
  3. 提示类：`.reading-tip p` / `.listen-player-tip p` / `.write-tip` → 12.5px；`.listen-tip-label` → 10.5px；`.write-label` → 10.5px；`.trans-tips li` 保持 12px 以上。
  4. 移动端做题：`.option-btn` → 14px（line-height 1.6，padding 10px 11px，最小高度 ≥ 44px），`.question-stem` → 14.5px。
- **说明**：移动端报告已由 `mobile-06-report.png` 截图确认；移动端做题页仍无截图，`option-btn`/`question-stem` 的 12/13px 由 CSS 确认，建议补拍 390px 的 `reading/r1`、`listening/l1` 再验收。

---

## Minor

### m1 [视觉 · 对比度] 23:44 token 调整后仍有 6 处低对比度，含「提交答案」禁用态与输入占位符

> 说明：`--muted`（`#5f6c62`）、`--orange-strong`（`#ad4520`）在 23:44 调整后已达标（在卡片/纸色上约 5.0–5.6:1）；以下是**剩余**项，按当前 CSS 计算。

| 位置 | 现状 | 对比度 | 建议 |
| --- | --- | --- | --- |
| `--muted-2: #778279`（`base.css:17`） | 用于 `.weekly-date` 8.5px（`report.css:304`）、`.timeline-time` 9.5px（`703`）、`.topbar-time` 11.5px（`shell.css:527`）、`.reading-index small` 8.5px（`study.css:796`）、搜索框 placeholder（`vocab.css:553`） | 卡片 `#fdfbf5` 上 **3.86:1**；纸色 `#f4efe3` 上 **3.48:1** | 调到 `#5f6c62`（=当前 muted，5.33/4.81）或约 `#647067`；或只用于 ≥12px 装饰 |
| `.btn-primary:disabled`（`base.css:372–377`） | bg `#bcc4bc` / 文字 `#f5f1e7`；阅读/听力「提交答案」、写作「完成写作」、翻译「完成翻译」初始态 | **1.58:1** | 禁用态改为浅底深字：bg `#e9e4d8`、文字 `#6f776e`、1px `--line` 边框；或保留深色底但用 `opacity: .55` 并写明原因（如按钮内「还需作答 3 题」） |
| `.write-textarea::placeholder`（`study.css:1580–1585`） | `#a4a79c` on 卡片；占位符含「先花三分钟列提纲，再落笔成文」 | **2.36:1** | 改约 `#6f776e`（≥4.5:1）；可保留斜体 |
| `.status-pill--unseen`（`base.css:599–601`） | `#6f766c` on `#ede9df`，10.5px；词库列表「未学」 | **3.86:1** | 文字改 `#5f6c62`，或底色加深为 `#e5e0d4` |
| `.nav-group-label`（`shell.css:264–271`） | `#819a8e` on 侧栏深绿，9.5px（「学习 / 输出 / 复盘」） | **4.34:1** | 提到约 `#9ab2a5`，或 10.5px |
| `.side-quote span`（`shell.css:423–433`） | `#7f9a8e`，9px（`NIU & LUO'S STUDY DESK`） | **4.32:1** | 提到约 `#9ab2a5` 或 10px |

- 这些改动都在颜色/字号值上，可与 M3 同一轮完成；禁用按钮与占位符是截图中最直观的两处。

### m2 [视觉 · 留白与两栏平衡] 阅读列表卡片「中空」+ 写译右栏明显矮于左栏

- **阅读列表**（`reading-desktop.png`）：`.reading-card { min-height: 376px }`（`study.css:725–738`）且 `.reading-card-intro { flex: 1 }`（`828–834`），卡 1/2 的简介结束到 meta 行之间约 120–140px 空白；卡 3 标题 `The Second Life of Broken Things` 换成两行，导致卡 3 的中文标题/简介起点比另两张低约 25px。
  - 建议：① `min-height` 降到 330–340px，或 intro 去掉 `flex: 1`、让 `.reading-card-meta { margin-top: auto }`；② 更有学习价值：用 `passage.keyWords` 前 3 个在空白处渲染一行「关键词」chip（`keyword-item` 已有样式）；③ 给 `.reading-card-title` 设 `min-height: 2.3em`（或长标题卡降 1–2px），让三张卡内部起点一致。
- **写译两栏**（`writing-desktop.png` / `translation-desktop.png`）：左栏 `.write-prompt-card` 高约 763 / 896px（`sticky`，`max-height: 896px`），右栏 `.write-editor-card` 仅约 550px；右栏下方出现约 200–340px 空白，且页面在左栏底部才结束。
  - 建议：`.write-layout` 的 `align-items: start`（`study.css:1238–1243`）改为 `stretch`，`.write-workspace { align-self: stretch; }`，`.write-editor-card { flex: 1; }`，让编辑区吃掉高度（`参考范文/译文` 展开时右栏自然继续向下）；或把 `.write-textarea` 桌面 `min-height` 从 398px 提到约 520px；或把「可用表达 / 翻译提示」移到右栏下方，平衡两栏。
- 这两处不影响功能，但直接影响「完成度」观感，属于用户明确要求评估的「留白」。

### m3 [体验 · 预期管理] 听力列表的「播放键」是装饰，点击不会播放

- `Listening.tsx:98–162`：整个 `.listening-row` 是 `<a href="#/listening/l1">`；右侧 `.listen-play` 是 `<span aria-hidden>` 里的 `Play` 图标（43px 深色圆钮，hover 还会变橙放大，`study.css:147–164`），下方文案「开始精听」。
- 视觉上它就是一个播放按钮，但点击会整页跳转到详情页（详情页也不会自动播放）。用户第一次点「播放」时预期是听声音，结果是换页。
- **建议二选一**：
  1. 做成真按钮：在列表行内 `onClick` + `stopPropagation`，复用 `speech.ts` 的播放逻辑（工作量中等，但体验最好）；
  2. 保留整卡跳转，但把圆形 `Play` 换成耳机/箭头图标，文案改为「进入精听」，去掉 hover 的「播放」暗示（最小改动）。
- 这是核心入口的「第一次点击」预期落差，比纯视觉问题更值得先修。

### m4 [体验 · 信息冗余] 闪卡与报告存在重复提示

- **词汇闪卡**：翻面提示出现 3 次——「点击卡片，或按「查看释义」翻面」（`Vocabulary.tsx:236`）、「点击卡片任意位置翻面」（`:273`）、「查看释义」按钮（`:274–282`）；位置信息也重复——「第 11 / 80 词」+「WORD 11」（`:216`、`:251–253`）。建议删掉卡片内底部「点击卡片任意位置翻面」，保留工具栏提示 + 按钮；「WORD 11」可删或改成标签（如 `高频 · v011`）。
- **报告**：`近 7 天 · 共 166 分钟`（`Report.tsx:336`）与图表底部 `7 天累计 166 分钟`（`WeeklyChart.tsx:57–59`）重复，保留一处即可（与 M2 一起改）。
- 影响小，但能降低「提示噪音」、突出主操作。

### m5 [内容 · 阅读] r2-q3「wayfinding」题干问单词、选项答短语（`CET-4/src/data/reading.ts`）

- **现状**：题干问单词 `wayfinding` 的意思（`reading.ts:140–141`），但 keyed option A 是 `signs and aids that help people find their way`（`:143`），定义的是 **`wayfinding signs`** 这个短语；`wayfinding` 本身是「寻路 / 认路（过程）」。`keyWords` 又写 `n. 寻路；认路指引`（`:184`），把过程与标识混在一起。
- **影响**：A 仍是四个选项里唯一说得通的，不影响得分；但题干措辞不严谨，认真学词义的用户会困惑（「wayfinding 不是标识啊」）。
- **建议（最小改动，推荐）**：
  - `stem` 改为：`In paragraph 4, the phrase "wayfinding signs" most probably means ______.`
  - 选项不变；解析首句改为：`第 4 段说一些地方政府“have put up wayfinding signs that mark walking distances to popular places, so visitors can move around without staring at a screen”。这里的 wayfinding signs 指标明步行距离、帮助访客认路的导视标识，A 项正确。`（其余不变）
  - `keyWords` 第 184 行改为 `{ word: 'wayfinding', meaning: 'n. 寻路；认路（wayfinding signs 导视标识）' }`。
  - 若坚持保留原题干，则需把 A 改为 `the act of finding one's way` 并重写 B/C/D 与解析，不推荐。

### m6 [内容 · 词汇] v057 / v023 词性与音标、v016 近义词、「80 个高频词」表述

- **`v057 advocate`**（`CET-4/src/data/vocabulary.ts:688–698`）：`partOfSpeech: 'v./n.'`，但 `meaning` 只有动词义（「提倡；主张；拥护；倡导」），`phonetic` 只有动词音 `/ˈædvəkeɪt/`；名词义「倡导者；拥护者」读 `/ˈædvəkət/`。
  - 建议二选一：① `partOfSpeech: 'v.'`（最小改动，例句也是动词）；② 补全：`phonetic: '/ˈædvəkeɪt/ (v.)；/ˈædvəkət/ (n.)'`、`meaning: 'v. 提倡；主张；拥护；n. 倡导者；拥护者'`，最好再补一个名词例句或在释义中体现。
- **`v023 impact`**（`:276–286`）：`partOfSpeech: 'n./v.'`、`phonetic: '/ˈɪmpækt/'` 只给名词读音；动词读 `/ɪmˈpækt/`。建议 `phonetic: '/ˈɪmpækt/ (n.)；/ɪmˈpækt/ (v.)'`（例句用的是名词，所以问题较轻）。
- **`v016 efficient`**（`:192–202`）：`synonyms` 含 `effective`（「有效的」）——这是四级高频易混对（efficient 高效 vs effective 有效），放在近义词里容易强化混淆。建议换成 `competent` / `capable` / `economical`，或删掉 `effective`；若保留，需加易混提示。顺带：`v006` 的 `obstacle`、`v001` 的 `approach` 作为近义词略宽泛，非硬错，可选处理。
- **`Vocabulary.tsx:153`** 描述「80 个四级高频词」与数据不符：80 词中 `高频` 仅 30 个（核心 26、进阶 16、易混 8；`vocabulary.ts:4–8` 与各 `tag`）；23:51 的 `tests/qa/04-vocab-empty-state.png`、`05-vocab-quiz-result.png` 仍显示该文案。建议改为「80 个四级核心词，按高频、核心、进阶、易混分级…」或「80 个四级词汇（高频 30 · 核心 26 · 进阶 16 · 易混 8）」。

### m7 [内容 · 翻译] t2 参考译文增译 / 漏译、t1 时态；其余完整

- **`t2`（`CET-4/src/data/writing.ts:165`）**：
  - 「如今，移动支付**已经**融入中国人的日常生活。」→ `Today, mobile payment **has quickly** become part of daily life in China.` 原文是「已经」，不是「迅速」；建议删 `quickly`（用 `has already become` 或 `has become`）。
  - 「带动了电子商务和数字经济的发展」→ `has boosted e-commerce and the digital economy.` 建议补出「发展」：`has boosted the development of e-commerce and the digital economy.` 属精度问题，不是漏掉关键信息。
- **`t1`（`writing.ts:142`）**：「……用来指导农业生产和日常生活」→ `It **was used** to guide...`，而下文 `People arrange sowing and harvesting...` 用现在时；若想表达「至今仍用于指导」，建议 `It is used to guide...`（或 `has been used to guide...`），与后文时态一致。
- 其余：t1 非遗名录、t3 口袋公园各句信息完整，无漏译；t3「增进了邻里交流」译为 `bring neighbors closer to each other` 属合理意译，可保留。三篇来源 160 / 154 / 159 字、参考 100 / 94 / 103 词，均合理。

### m8 [内容 · 数据] r3 `wordCount` 与实际差 1（低优先级，可选）

- `r3` 声明 **359 词**（`CET-4/src/data/reading.ts:194`）；按「`cafés` 算 1 词」的 Unicode 口径实际 **358 词**；用项目自己的 `countEnglishWords`（`lib/text.ts:2`，会把 `cafés` 拆成 `caf`+`s`）数是 **362 词**。r1=354、r2=355 与 `countEnglishWords` 完全一致。
- 影响：只是卡片上的「359 词」，且字段注释写的是 *Approximate English word count*（`types.ts:37`），几乎无感。
- 建议（二选一）：① 直接 `wordCount: 358`；② 把 `countEnglishWords` 正则改为 `/[A-Za-zÀ-ÿ]+(?:['’-][A-Za-zÀ-ÿ]+)*/g`（支持带重音字母，r3 变为 358，r1/r2 不变），再设 `wordCount: 358`。不改也可接受。

---

## 已核对通过（不必重复排查）

| 项目 | 核对结果 |
| --- | --- |
| 阅读 15 题 | 15/15 答案下标有效、正确选项均被原文支持、解析中 A/B/C/D 与答案一致、段号引用与英文引文核对通过；无「两个选项都成立」。r1 354 词、r2 355 词与计数一致；r3 见 m8。 |
| 听力 11 题 | 11/11 同上；解析中的「对应 X」与 `answer` 下标 100% 一致；`tip` 中引用的数字/定位词（4,000 books、900 pieces、20 percent；`launched / annual / goal` 等）与脚本一致。 |
| 词汇 80 词 | 80/80 音标格式、词性、释义、例句、例句中译逐条检查；例句 12–24 词全部达标、均含目标词、中译与例句对应；tag 数量 30/26/16/8=80、id 连续。仅 `v057`/`v023`/`v016` 见 m6。 |
| 写作 3 篇 | 词数 163 / 149 / 147（要求 120–180）；w1 四段式、w2 书信格式与时间/地点/活动/回复要点齐全、w3 数据与题目一致（38+26+21+10+5=100，五个比例引用正确）；未发现明显语法错误；`sampleNotes` 的描述与范文一致。 |
| 翻译 3 段 | 来源 160 / 154 / 159 字；参考 100 / 94 / 103 词；信息完整，无关键漏译；t2/t1 的小词见 m7。 |
| 报告 / 图表 | 今日 22 = 6+8+8；近 7 天 22+27+24+25+20+26+22 = 166；连续 7 天；完成练习 4 = 听力 2 + 阅读 2；整体 24% = (18+4)/92；徽章 6/8 = 初来乍到/三日节奏/全勤一周/词汇新芽/听力耳感/阅读猎手；已掌握 18 + 学习中 6 + 未学 56 = 80；平均正确率 86% = 6/7；平均得分 3.5 = (4+3)/2。全部自洽，仅「本周」标签见 M2。 |
| 演示数据 | 今日清单 2/5（听力、阅读完成）；今日词汇 8/20 = 新学 6 + 复习 2；「下一个词 contribute」= v011 且为「学习中」；「KEEP GOING」「日拱一卒」等文案与日期（2026-12-14 周一，距 2027-06-12 为 180 天）一致。 |
| 空状态（QA 图验证） | `tests/qa/17-report-empty.png`：周图 0 值（无柱、日期保留）、0/8 徽章全锁、空时间线「还没有学习记录」+「回到今日清单」正常，无破版；`04-vocab-empty-state.png`：搜索无结果空态与「清除筛选」正常；`16-overview-fresh.png` 的 0 值，以及 `mobile-03/04/05/06` 的移动布局正常。唯一问题是空报告仍沿用 M2 的「本周」文案。 |

---

## 建议优先修的前 5 项

1. **M2 报告口径（内容）** — 改 `Report.tsx` 4 处文案（或改 `buildWeekly`）：约 5–10 分钟，默认演示数据就能看到，改完「本周 vs 近 7 天」矛盾立刻消失；顺手删一处重复累计。
2. **M3 字阶 + 移动端做题字号（视觉）** — 先改约 20 个关键选择器：报告元信息、阅读/听力/写作提示、移动端选项 12→14px / 题干 13→14.5px；不用一次全改，但定下「中文 ≥12px、移动端不缩小」的下限。报告侧已由 `mobile-06-report.png` 实锤。
3. **m1 剩余对比度（视觉）** — `--muted-2`、禁用主按钮、输入占位符、unseen pill、导航组标签；纯颜色改动，可与 2 同轮做，截图里最直观。
4. **m3 听力列表播放键（体验）** — 先做最小改动（换图标/文案为「进入精听」）或直接实现真播放；这是核心入口第一次点击的预期落差。
5. **m5 r2-q3「wayfinding」题干（内容）** — 只需改 1 个 `stem` + 解析首句 + 1 个 `keyWords`，消除「问单词、答短语」的措辞瑕疵。

> 紧随其后：`m2` 阅读卡片中空 / 写译右栏高度、`m4` 闪卡与报告重复提示、`m6`–`m8` 数据/文案维护；`quiz.ts` 原 M1 已修复，只需补一个回归单测。

---

## 内容意见（可直接采纳的修改清单）

### 1. `CET-4/src/pages/Report.tsx`（M2，选 A 方案时）

- [ ] `Report.tsx:204–209` 洞察文案：`这一周` → `最近 7 天`（三处）；`streak >= 7` 分支改为「最近 7 天每天都留下了学习记录，节奏很稳，继续保持。」；`activeDaysThisWeek` 可顺手改名 `activeDays`。
- [ ] `Report.tsx:320`：`本周累计学习 {weekTotal} 分钟` → `近 7 天累计学习 {weekTotal} 分钟`。
- [ ] `Report.tsx:333`：`本周节奏` → `近 7 天节奏`。
- [ ] 去重：`Report.tsx:336` 的「近 7 天 · 共 {weekTotal} 分钟」与 `WeeklyChart.tsx:57–59` 的「7 天累计 {total} 分钟」保留一处。
- 若选 B（自然周）：改 `StudyContext.tsx:149–165` 的 `buildWeekly` 为本周一起算 7 天，并把 `Report.tsx:336` 的「近 7 天」改成「本周」；其余「这一周」文案可保留。

### 2. `CET-4/src/lib/quiz.ts`（原 M1，已在 23:53:23 修复并复核）

- [x] 逻辑已由 `isRelatedWord` / `pickDistractors` 实现（synonyms 归一化 + 释义互提 + 中文义项交集），无需再改。复核结果：20,000 套 10 题自测，强近义组干扰 0 次；每题 4 选项、`answer` 下标正确、同一套 `meaning` 不重复；`tsc --noEmit` exit 0。
- [ ] 仅建议补 1 个回归单测（防以后改回）：固定 `Math.random`（或为 `shuffle` 注入固定随机源），生成含 `maintain`、`sustain`、`demand`、`require` 的题目，断言 `options` 中不同时出现同组词；对 `options.length === 4`、`answer` 指向正确项做断言。

### 3. `CET-4/src/data/reading.ts`（m5 + m8）

- [ ] `r2-q3`（`:140–150`）：
  - `stem`: `'In paragraph 4, the phrase "wayfinding signs" most probably means ______.'`（JS 单引号包外层，避免转义）。
  - `explanation` 首句：`第 4 段说一些地方政府“have put up wayfinding signs that mark walking distances to popular places, so visitors can move around without staring at a screen”。这里的 wayfinding signs 指标明步行距离、帮助访客认路的导视标识，A 项正确。`（其余选项分析保持不变）
  - `keyWords` 第 184 行：`{ word: 'wayfinding', meaning: 'n. 寻路；认路（wayfinding signs 导视标识）' }`。
- [ ] `r3`（`:194`）：`wordCount: 359` → `358`（可选；若要保留 359，需在 `types.ts:37` 的「Approximate」口径下接受，不算错）。

### 4. `CET-4/src/data/vocabulary.ts` + `CET-4/src/pages/Vocabulary.tsx`（m6）

- [ ] `v023 impact`（`:278`）：`phonetic: '/ˈɪmpækt/ (n.)；/ɪmˈpækt/ (v.)'`。
- [ ] `v057 advocate`（`:690–692`）二选一：
  - 最小：`partOfSpeech: 'v.'`（`meaning`、`example` 保持动词）；
  - 完整：`phonetic: '/ˈædvəkeɪt/ (v.)；/ˈædvəkət/ (n.)'`、`partOfSpeech: 'v./n.'`、`meaning: 'v. 提倡；主张；拥护；n. 倡导者；拥护者'`，并补一个名词例句。
- [ ] `v016 efficient`（`:200`）：`synonyms: ['effective', 'productive', 'economical']` → `['productive', 'economical', 'competent']`（或删 `effective` 并加易混提示）。
- [ ] `Vocabulary.tsx:153`：`description` 的「80 个四级高频词」→「80 个四级核心词（高频 30 · 核心 26 · 进阶 16 · 易混 8）」或「80 个四级词汇，按高频、核心、进阶、易混分级」。

### 5. `CET-4/src/data/writing.ts`（m7，均为小修）

- [ ] `t2`（`:165`）：`Today, mobile payment has quickly become part of daily life in China.` → `Today, mobile payment has become part of daily life in China.`（或 `has already become`）；`Meanwhile, it has boosted e-commerce and the digital economy.` → `Meanwhile, it has boosted the development of e-commerce and the digital economy.`
- [ ] `t1`（`:142`）：`It was used to guide agricultural production and daily life.` → `It is used to guide agricultural production and daily life.`（或 `It has been used to guide...`）。

### 6. 可选增强（非错误）

- [ ] **w3 图表作文**：`writing.ts` 的数据 38+26+21+10+5=100 自洽、范文引用正确；但题目区只用文字罗列百分比，没有图形化图表。若定位为「图表作文」，建议在 `Writing.tsx` 为 w3 渲染一个简单的横向条形图/环形图（数据字段已具备），既符合题型也强化视觉；不做也不影响正确性。
- [ ] 拼写体系：听力/阅读部分用英式（`centre`、`programme`、`organisers`），写作/词汇用美式（`center`、`organized`、`colors`、`neighborhood`）。四级两者都接受，不属于错误；若想统一，建议全站统一为英式或美式。
- [ ] 写作提交门槛：页面允许「至少 80 词可提交」，低于题目要求的 120 词；翻译「至少 40 词可提交」低于建议 80–130。当前 UI 已明示，属于放宽策略；若希望更贴近考试，可把门槛提到 120 / 80，或把按钮文案改成「保存草稿」。

### 7. 不需要改动的部分

- `reading.ts` 的 r1 全 5 题、r2 的 q1/q2/q4/q5、r3 全 5 题（除 r3 `wordCount` 可选）。
- `listening.ts` 全部 11 题、3 篇脚本与 `tip`（仅 l3 的 `duration` 为展示用，未发现问题）。
- `writing.ts` 的 3 篇范文、题目、提纲、`sampleNotes`；`t3` 参考译文。
- `vocabulary.ts` 其余 77 词的音标/词性/释义/例句（如需进一步统一，可把 `v023`/`v057` 之外的多词性词也补双音标，但当前不构成错误）。

---

## Lead 处理回执（收尾）

> 复核时间：2026-12-14 23:58。依据：当前源码（最新改动 `quiz.ts` 23:53:23、`reading.ts`/`vocabulary.ts`/`writing.ts` 23:55:00、`Report.tsx` 23:55:19、`base.css`/`shell.css`/`dashboard.css`/`vocab.css`/`study.css` 23:55:27–23:56:06、`report.css` 23:56:17 等）+ 23:57:34–23:57:45 重拍的 `tests/screenshots/` + 本地 `tsc --noEmit`（exit 0）+ 数据/模拟脚本。正文保留 23:53 首次评审快照，不回写；以本回执为准。

### 已修复并复核

| 项 | 状态 | 复核证据（当前源码 / 23:57 新截图） |
| --- | --- | --- |
| 原 M1 自测近义干扰 | ✅ 已修 | `quiz.ts` 23:53:23 加入 `isRelatedWord` / `pickDistractors`（synonyms 归一化 + 释义互提 + 中文义项交集）；我重跑 20,000 套 10 题自测：强近义组干扰 **0 次**，选项长度=4、`answer` 正确、`meaning` 不重复；`tsc --noEmit` exit 0。 |
| M2 报告「本周 / 近 7 天」 | ✅ 已修 | `Report.tsx` 已无「本周/这一周」；23:57 截图显示「近 7 天节奏」「含今天在内 7 天」「近 7 天累计学习 166 分钟」、洞察「最近 7 天每天都留下了学习记录…」；面板注不再重复总数（图表底保留「7 天累计」）；空状态沿用「最近 7 天」文案。 |
| M3 字号 / 移动端做题 | ✅ 关键项已修；残余见下 | `.reading-tip p` / `.listen-player-tip p` 12.5px、`.write-tip` 12px、`.listen-tip-label` 10px、`.write-label` 10.5px；移动端 `.option-btn` **14px** / `.question-stem` **14.5px** / option `min-height: 44px`（`study.css:2032` 附近）；全站 ≤11px 规则由 132 条降到 106 条。 |
| m1 六处对比度 | ✅ 已修 | 当前值实测：`--muted-2 #626e64` 在卡片/纸色上 **5.16 / 4.65:1**；禁用主按钮 `#5b665d` on `#e9e4d8` **4.72:1**；placeholder `#5f6b61` **5.39:1**；unseen pill `#566359` on `#ede9df` **5.21:1**；`.nav-group-label` / `.side-quote span` `#9ab2a5` on `#17362c` **5.80:1**。均 ≥4.5:1。 |
| m2 留白 / 两栏平衡 | ✅ 已修 | 阅读卡片：`min-height: 350px`、intro 去掉 `flex:1`、新增 `.reading-card-keywords`（前 3 个关键词 chip）、meta `margin-top:auto`、标题 `min-height: 2.44em`；23:57 `reading-desktop.png` 三卡标题/关键词/meta 对齐。写译：`.write-layout` 改 `align-items: stretch`，`.write-workspace { align-self: stretch }`，`.write-editor-card { flex: 1 }`；23:57 `writing-desktop.png` / `translation-desktop.png` 右栏与左栏齐平。 |
| m3 听力列表播放键 | ✅ 已修 | `Listening.tsx` 列表 `.listen-play` 内由 `Play` 改为 `ArrowRight`（23:55:19），不再暗示「点击即播放」；文案仍为「开始精听」，整卡进入详情。 |
| m4 提示冗余 | ✅ 已修 | 闪卡底部「点击卡片任意位置翻面」已删；`WORD 11` → `v011`；报告面板注改「含今天在内 7 天」，与图表底部「7 天累计」不再重复总数。 |
| m5 r2-q3 wayfinding | ✅ 已修 | `reading.ts:141` 题干改为 `In paragraph 4, the phrase 'wayfinding signs' most probably means ______.`；解析首句与 `keyWords` 同步；`answer` 仍为 0/A，选项未变；26 题校验 0 异常。 |
| m6 词汇数据 / 文案 | ✅ 已修 | `v057` `v./n.` + 双音标 + 名词义；`v023` 双音标；`v016` synonyms 改为 `productive / economical / competent`；`Vocabulary.tsx:153` 描述改为「80 个四级核心词，按高频、核心、进阶、易混分级…」。 |
| m7 翻译 t1 / t2 | ✅ 已修 | `t1`：`It is used to guide...`；`t2`：`has already become...`、`has boosted the development of e-commerce and the digital economy.`；t2 参考译文 97 词（仍在 80–130 内），t1/t3 100/103 词。 |
| m8 r3 词数 | ✅ 已修 | `countEnglishWords` 正则已支持重音字母；当前计数 r1/r2/r3 = 354/355/358，与 `reading.ts` 声明 354/355/358 完全一致。 |
| 已知项·页头描述孤字 | ✅ 桌面已修 / ⚠️ 移动端仍有 2 字换行 | `.page-desc`（`shell.css:124`）与 `.dash-lede`（`dashboard.css:73`）加 `text-wrap: pretty`；23:57 `translation-desktop.png` 已单行。但 23:57 `overview-mobile.png` 仍是「…把听不懂的句子」/「听清。」两字换行（known item，未计入问题数；可缩短移动端文案，如「今天也来给四级添一块砖——把词弄懂，把句子听清。」）。 |
| 已知项·阅读面板 / 调整按钮 / 移动顶栏 | ✅ | 23:42 与 23:57 截图均正常：5 题完整展开；「调整」深底白字；顶栏「示例进度」「连续 7 天」带文字。 |

### 未修 / 待做（均为非阻塞）

1. **QA 重跑 + QA 图重拍（建议尽快，验收必须）**：`tests/qa/last-run.json` 仍为 **23:52:28**，`tests/qa/01–20` 与 `mobile-01..06` 均为 **23:51–23:52**，早于 23:53–23:56 的修复（`tests/screenshots/` 已于 23:57 刷新）。Lead 已同步 4 处文案断言，但请再跑一次 `npm run test:e2e` 并重拍 QA 图，重点确认：quiz 新逻辑、报告新文案、阅读卡片关键词/标题对齐、写译右栏拉伸、移动端选项 14px、`text-wrap: pretty` 无副作用、`--muted-2` 变深后无视觉割裂。
2. **残余小字（可选打磨）**：`font-size ≤ 11px` 仍有 106 条，其中最小的 9.5–10.5px：`report.css` 移动端 `.weekly-date` 9.5px、`.weekly-value`/`.weekly-weekday` 10.5px、`.metric-note` 10.5px、`.badge-progress` 10.5px、`.timeline-time` 10.5px；`study.css` `.listen-tip-label` 10px、`.write-label` 10.5px；`shell.css` `.nav-group-label` 10px、`.side-quote span` 10px；`dashboard.css` `.stat-value small` 10px。若要更稳，可统一再抬 0.5–1px；不阻塞。
3. **回归单测**：为 quiz 近义过滤补 1 个固定随机源单测（Lead 已做 4,000 套模拟；建议固化进 `tests/`）。
4. **可选产品项**（非错误）：w3 图表作文未图形化（数据 38+26+21+10+5=100 自洽）；BrE/AmE 拼写混用；写作/翻译可提交门槛 80/40 低于建议 120/80。

### 收尾剩余行动（按优先级）

1. **重跑 QA/e2e + 重拍 `tests/qa/`**（当前图早于修复；确认无回归）。
2. **补 quiz 近义过滤回归单测**。
3. 残余 9.5–10.5px 小字 +0.5–1px（可选）。
4. w3 图表作文图形化（可选）。
5. 统一 BrE/AmE 拼写与提交门槛（可选）。

---

## Lead 最终补充（2026-12-14 23:59）

- **QA 已重跑并重拍**：评审修复落地后，`node tests/e2e.mjs` 于 23:58:34–23:59:58 完成，**14 / 14 用例、743 项检查 0 失败、26 张截图**，`tests/qa/last-run.json` 为 `status: "passed"`；`tests/qa/` 截图已晚于全部收尾修复。`tests/e2e.mjs` 中 4 处报告文案断言已同步为「近 7 天累计学习」「含今天在内 7 天」，其余选择器/断言未变。
- **自测近义过滤复核**：Lead 另做 4,000 套模拟（20,000 道 meaning 题 + 20,000 道 word 题），歧义 0、选项重复 0、答案下标错误 0；与评审 20,000 套复核结论一致。
- **未做事项**（均为非阻断、已记录的可选打磨）：残余 9.5–10.5px 小字继续上调、w3 图表图形化、BrE/AmE 统一、写作/翻译提交门槛提高到 120/80、把 quiz 近义过滤固化为独立单测（当前为 `scripts/quiz-check.mjs` 可复跑脚本）。它们不影响第一版发布与验收结论。
