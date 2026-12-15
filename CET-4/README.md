# 晨读 · CET-4 学习工作台（v1.0 · 液态玻璃预览）

> 把每一次背词、精听和作答，都变成看得见的积累。

「晨读」是 **CET-Workbench-Niu-and-Luo** 的第一版 Web 端四级学习工作台。它没有后端，打开浏览器就能用：80 个四级词汇、3 篇精听、3 篇阅读、3 题写作、3 题翻译，加上一套会随学习自动更新的总览与学习报告。所有进度保存在本机浏览器里，示例进度可一键清空。

![总览页](tests/screenshots/overview-desktop.png)

## 🧊 液态玻璃界面（预览）

这一版界面用 [Glisse](https://github.com/0kzh/glisse) 的 Liquid Glass 材质重做：壁纸是一张细节清晰的晨光渐变插画（`src/assets/wallpaper.svg`：太阳、飘带、圆圈、点阵与细网格），侧边栏、顶栏、卡片、弹窗和主要面板会把这张壁纸在边缘处真实折射、分色并带受光高光——不只是背景模糊。默认「全透」下模糊几乎关闭，壁纸的颜色和图案直接透过玻璃并被边缘扭曲；文字密集的面板（阅读正文、写作稿纸、题目等）保留稍多一点的染色和模糊以保证阅读。今日清单、词汇/自测/技能/目标进度等进度条换成了 Glisse 的 `Progress` 组件。

- 使用库：`glisse@1.0.2`（MIT）。界面由 `Glass` / `Progress` 组件与 `src/styles/glass.css` 主题层组成。
- **去掉面积限制、改用纹理折射**：Glisse 默认对超过 80,000 px² 的玻璃只磨砂、不折射；`scripts/patch-glisse.mjs` 在 `npm install` 的 `postinstall` 中把 dist 里的 `VAST` 上限提到 1e9（幂等，只改 node_modules 中的 Glisse）。壁纸 `<img>` 标记了 `data-glisse-backdrop` 并覆盖整份文档：Glisse 读取一次壁纸像素，把每一块玻璃都画成罩在这张纹理上的镜头（WebGL2），因此大面板也会真实弯折；不再对整页做实时 backdrop SVG 过滤，内部按钮、输入框也去掉了背景模糊，性能明显更好。需要 WebGL2，否则退回染色 + 受光边缘。
- **四档通透度**：默认「全透」；在「学习设置 → 玻璃通透度」切换 **全透 / 清透 / 标准 / 浓郁**，点选即时预览、保存后记住，清空学习进度时也会保留。每一档同时控制玻璃染色、深色玻璃浓度和模糊量（`data-glass` + `--glass-fill-k` / `--glass-dark-k` / `--glass-blur-k`）。
- **指针反馈**：`src/lib/liquidHover.ts` 让按钮、标签、选项、列表行等随鼠标被“拉”向指针、轻微放大并带弹簧回位；卡片玻璃用 Glisse 的 `interactive` 做按下弹簧和拉伸。`prefers-reduced-motion` 下自动关闭。
- 性能：壁纸折射由 Glisse 的 WebGL 画布绘制，已移除全页 `backdrop-filter` 模糊层和背景动画。机器较慢时可在设置里切到「清透/标准」，或在根元素设 `data-glisse-refraction="off"` 关闭折射（保留染色和受光边缘）。
- `prefers-reduced-motion` 下指针磁吸与缩放关闭；页面固定为浅色主题，与应用原来的墨绿、晨光橙配色保持一致。
- 离线版已同步重新构建，包含壁纸与全部玻璃样式。

## ⚡ 离线双击版（本机日常使用，推荐）

**不想开服务？可以。** 直接双击打开：

```text
CET-4/离线版/index.html
```

这个文件把页面、脚本、样式和字体全部内联在一起（约 1.07 MB），不需要 Node、不需要联网、不需要启动任何服务；用 Microsoft Edge 或 Chrome 打开即可。已在无头 Edge 中以 `file://` 实测：**19 / 19 项通过、0 外网请求、0 控制台错误**，包含路由、字体、闪卡、进度持久化、导出 JSON 与语音播放。

- ⚠️ 请点 **`离线版/index.html`**，不要点项目根目录的 `CET-4/index.html`：根目录那个是 Vite 开发入口，直接双击会加载不到 TS/JSX 模块，必须配合 `npm run dev`。
- 学习记录仍保存在当前浏览器的 `localStorage` 中，`file://` 下**按文件位置区分**：请固定这个文件夹的位置，不要随意移动或重命名；换浏览器/清站点数据会读不到旧进度，可先在「学习报告 → 导出记录」备份 JSON。
- 首次打开是示例进度；点右上角头像 →「学习设置」可清空进度或重新载入示例。
- 如果双击后被打字/文本编辑器打开：右键 → 打开方式 → Microsoft Edge / Chrome。
- 修改源码后重新生成离线版：`npm run build:standalone`；离线验收：`npm run check:offline`（需本机 Edge）。详细说明也写在 `离线版/使用说明.txt`。

## ✨ 第一版有什么

| 模块 | 内容与交互 |
| --- | --- |
| **总览** | 目标考试日倒计时、今日清单（5 项任务）、今日一词、学习数据速览、继续学习入口；任务与真实操作联动 |
| **词汇** | 80 个原创词条；**闪卡**（3D 翻面、朗读、再记一次 / 认识了、跳过）、**词库**（搜索、状态筛选、标签筛选、分页、闪卡复习入口）、**自测**（10 题中英双向四选一、即时解析、错词回顾、再测一次） |
| **听力** | 短篇新闻 / 长对话 / 听力篇章各 1 篇；浏览器语音合成播放（0.8× / 1.0× / 1.2×、逐句重听、暂停继续）、原文可隐藏、作答后即时批改与解析、保留最佳成绩 |
| **阅读** | 3 篇原创四级风格短文（基础 / 进阶 / 挑战）；计时阅读、5 题单选、即时批改、逐题解析、关键词与表达、最佳成绩保留 |
| **写作** | 议论文、书信、图表作文各 1 题；实时词数、计时、自动保存草稿、词数不足拦截、参考范文与点评 |
| **翻译** | 二十四节气、移动支付、口袋公园 3 段汉译英；关键表达、翻译提示、参考译文对照 |
| **学习报告** | 累计学习时长、词汇掌握、完成练习、连续打卡、7 天节奏图、模块进度、8 枚成就徽章、最近学习足迹、导出 JSON |
| **学习设置** | 昵称、目标考试日、每日词汇目标（10 / 20 / 30 / 40）；载入示例进度 / 清空学习进度 |

桌面端与手机端都已适配；手机上侧边栏变为抽屉，卡片与题目自动堆叠，360px 宽度下无横向溢出。

## 🚀 运行（开发、测试与发布）

> 只是本机使用，优先用上面的「离线双击版」。下面适合改代码、跑测试或部署到静态托管。

环境：Node.js ≥ 20.19（开发时使用 Node 24.13）。首次运行需要联网安装依赖。

```bash
cd CET-4
npm install
npm run dev
```

打开 <http://127.0.0.1:5173>。

其他脚本：

```bash
npm run typecheck     # TypeScript 严格检查
npm run build         # 类型检查 + 生产构建，产物在 dist/
npm run build:standalone  # 生成离线单文件版：离线版/index.html
npm run check:offline     # 用 Edge 以 file:// 验收离线版（19 项，无需 dev 服务）
npm run preview       # 预览生产构建（127.0.0.1:4173）
npm run test:smoke    # 46 项主流程冒烟测试（需先启动 dev 服务 + 本机 Edge）
npm run test:e2e      # 团队 QA 的 14 个端到端用例（需先启动 dev 服务 + 本机 Edge）
npm run screenshots   # 重新生成 tests/screenshots/ 下的页面截图
node scripts/states.mjs      # 辅助截图：词库列表 / 闪卡背面 / 自测 / 设置 / 空报告 / 平板（tests/states/）
node scripts/quiz-check.mjs  # 自测近义干扰模拟（4,000 套，检查选项/答案/歧义）
```

> 测试基于 `playwright-core` 调用本机 Edge，不额外下载浏览器。若在受限环境中启动浏览器失败，请参考 [QA.md](./QA.md) 中的说明，在完整权限下运行；应用本身不受影响。

## 🎨 设计说明

**「晨读」= 液态玻璃里的晨光书桌。** 保留纸张感的字号与墨绿、晨光橙配色，并把它放进一层真正会折射的玻璃里：

- **玻璃材质**：整页铺一张晨光渐变壁纸（桃橙、淡紫、薄荷与天蓝的飘带、太阳、圆圈和点阵），侧边栏、顶栏、卡片、弹窗与主要面板由 [Glisse](https://github.com/0kzh/glisse) 的 `Glass` 材质构成，在边缘真实折射、分色并带受光高光；侧边栏、倒计时、听力播放器和深色报告卡使用深色玻璃，保留原来的墨绿身份与浅色文字。
- **字体搭配**：英文标题/单词/数字使用可变衬线 **Fraunces**（自带编辑感与一点复古），界面中文使用 **Manrope + 微软雅黑** 系统字体，全部字体随构建本地打包，不依赖外网。
- **编辑式排版**：大号问候、斜体英文点题、超大的倒计时数字、衬线大词、手写感引号与印章、每日一词的暖色玻璃卡片。
- **配色与层次**：`--lg-*` 主题变量覆盖玻璃填色、强调色、边缘高光与背景模糊；内部列表、题目、选项、标签等用透明玻璃轮廓层叠，不额外嵌套玻璃面板。通透度有四档，默认「全透」，同时调节染色与模糊。
- **液态交互**：按钮、标签、选项、列表行会随鼠标被磁吸般拉动、轻微放大后弹簧回位；卡片玻璃按下会拉伸回弹。
- **细节**：3D 闪卡翻面（背面深绿、只让当前面可点击/可聚焦）、听力播放器波形与逐句高亮、阅读首字下沉、写作衬线稿纸、报告里的手绘感柱状图与徽章、玻璃 Toast 提示。
- **响应式**：1120px 以下侧边栏收为抽屉，1000px 以下总览改为单列，900px 以下卡片单列 / 表格改卡片式行，360px 起仍保持完整操作。
- **无障碍与细节**：跳转链接、语义化导航/按钮、可见键盘焦点、弹窗焦点循环与 Esc 关闭、`aria-*` 状态、`prefers-reduced-motion` 降级、Toast 无障碍播报。正文与辅助文字对比度按 WCAG AA 目标调整。
- **离线单文件**：`scripts/build-standalone.mjs` 用 Vite 以 IIFE 方式打包，把 JS、CSS、12 个字体子集和 favicon 全部内联进一个 `离线版/index.html`；脚本移到 `<body>` 末尾确保 `file://` 下 `#root` 已存在，且页面不产生任何网络请求。

更多页面截图见 [`tests/screenshots/`](./tests/screenshots/) 与 [`tests/qa/`](./tests/qa/)；独立评审见 [`review/review-v1.md`](./review/review-v1.md)。

## 🧱 技术栈

- **React 19** + **TypeScript 5.9** + **Vite 8**
- **glisse 1.0.2** Liquid Glass 材质组件（`Glass`、`Progress`）；`scripts/patch-glisse.mjs` 解除其 80,000 px² 的折射面积上限（postinstall 自动执行）
- **lucide-react** 图标
- `@fontsource-variable/fraunces`、`@fontsource-variable/manrope` 本地字体
- 原设计系统（`src/styles/` 下按 base / shell / dashboard / vocab / study / report 分层）+ `glass.css` 玻璃主题层；没有 Tailwind 或 CSS-in-JS
- 状态：自建 `StudyContext`（React Context + `useState`），`localStorage` 持久化（key：`cet4-morning-desk-v1`）
- 语音：浏览器原生 `speechSynthesis`，逐句 `SpeechSynthesisUtterance` 队列，自动选择英文男女声与旁白；不可用时自动展开原文兜底
- 路由：轻量 hash 路由（`#/overview`、`#/vocabulary`、`#/reading/r1` 等），刷新/分享可直达
- 测试：`playwright-core` + 本机 Edge；含 `tests/e2e.mjs` 全量 QA 用例、`scripts/smoke.mjs` 冒烟脚本与 `scripts/check-standalone.mjs` 离线验收

## 📁 目录结构

```text
CET-4/
├─ public/favicon.svg
├─ 离线版/
│  ├─ index.html            # 离线单文件应用（双击即用，约 1.07 MB）
│  └─ 使用说明.txt
├─ scripts/                 # 截图、冒烟、离线构建与验收、patch-glisse 等脚本（开发辅助）
├─ src/
│  ├─ components/           # Sidebar / Topbar / Modal / QuestionList / QuizPanel / WeeklyChart / AudioButton / LiquidBackground 等
│  ├─ assets/               # wallpaper.svg：被玻璃折射的晨光壁纸
│  ├─ data/                 # 原创学习内容：vocabulary / reading / listening / writing
│  ├─ lib/                  # 日期、文本/词数、语音合成、自测出题、标签、liquidHover（指针磁吸）
│  ├─ pages/                # Overview / Vocabulary / Listening / Reading / Writing / Translation / Report
│  ├─ state/                # StudyContext（学习状态与派生统计）、demo 数据、Toast
│  ├─ styles/               # 设计系统与页面样式；glass.css 为 Glisse 液态玻璃主题层
│  ├─ App.tsx               # 壳层、hash 路由、设置弹窗
│  ├─ main.tsx              # 入口
│  └─ types.ts              # 数据与状态契约
├─ tests/
│  ├─ e2e.mjs               # QA 端到端验收脚本
│  ├─ screenshots/          # 各页面桌面/移动截图
│  ├─ standalone/           # 离线单文件版验证截图
│  └─ qa/                   # QA 运行产物、失败截图、last-run.json
├─ review/review-v1.md      # 独立内容与视觉评审
├─ QA.md                    # QA 报告（覆盖范围、通过/失败、残留风险）
└─ README.md
```

## 📚 内容与数据

所有题目与文章均为原创模拟，不复制历年真题或真实新闻；难度与题型参照四级常见形式：

- **词汇 80**：高频 30 / 核心 26 / 进阶 16 / 易混 8（adapt–adopt、affect–effect、principal–principle、sensitive–sensible 四组辨析）。
- **阅读 3 篇 × 5 题**：校园学习（354 词）、科技与生活（355 词）、社会与环境（358 词）；题型覆盖主旨、细节、词义猜测、推断与态度。
- **听力 3 篇 × 11 题**：短篇新闻 3 题、长对话 4 题、听力篇章 4 题，共 11 题；原文按句拆分，适配语音合成与逐句重听。
- **写作 3 题**：议论文、书信、图表作文；范文 147–163 词，附结构/衔接/用词点评。
- **翻译 3 题**：二十四节气、移动支付、口袋公园；参考译文 97–103 词，附关键表达与翻译提示。

内容准确性由独立评审逐题核对，详见 [`review/review-v1.md`](./review/review-v1.md)。若发现内容或答案问题，欢迎直接修改 `src/data/` 下对应条目——页面会按 `id` 自动消费。

### 示例进度

首次打开（或清空后点击「载入示例进度」）会加载一周的示例学习记录：7 天连续打卡、词汇 18 已掌握 / 6 学习中、阅读与听力各完成 2 篇、今日清单 2 / 5，方便直接看到完整的学习报告与图表。

页面右上角会显示「示例进度」标记；在「学习设置」里可以：

- **清空学习进度**：保留昵称、目标日、每日词量，其余归零，从全新状态开始；
- **载入示例进度**：用示例数据覆盖当前学习记录（会先二次确认）。

### 数据保存

- 学习记录、草稿、设置都保存在当前浏览器的 `localStorage`（key `cet4-morning-desk-v1`），不会上传服务器；
- 换浏览器/设备或清理站点数据会丢失记录，可先在学习报告页点击「导出记录」备份为 JSON；
- 语音由浏览器合成，音色取决于系统/浏览器可用英文语音；无可用语音时会自动展开原文，仍可完成练习。

## ✅ 验证与测试

本版在交付前完成了以下验证：

- `npx tsc --noEmit`：通过（严格模式、`noUnusedLocals`、`noUnusedParameters`）；
- `npm run build`：通过（Vite 生产构建）；
- **冒烟测试** `npm run test:smoke`：46 / 46 通过，覆盖总览 → 词汇闪卡/词库/自测 → 听力 l3 → 阅读 r3 → 写作 w1 → 翻译 t1 → 报告 → 设置 → 移动端；
- **QA 端到端测试** `npm run test:e2e`：详见 [QA.md](./QA.md) 与 `tests/qa/last-run.json`（14 个用例、743 项断言，包含 TTS、导出下载、闪卡背面点击回归、移动端无溢出与设置/清空/示例恢复）；
- **离线单文件验收** `npm run check:offline`：19 / 19 通过（`file://` 打开、无外网请求、字体加载、路由/刷新、闪卡与 localStorage 持久化、导出 JSON、TTS 进入播放态、390px 无溢出）；验证截图见 `tests/standalone/`；
- **液态玻璃改造回归**：在上述测试全部重跑通过（`npx tsc --noEmit`、`npm run build`、46/46 冒烟、743/743 端到端、19/19 离线验收），并重新生成 `tests/screenshots/` 页面截图；
- **独立评审**：`review/review-v1.md` 对 15 道阅读题、11 道听力题、词汇、写作范文、翻译参考逐项核对，并给出视觉体验建议；Critical/Major 项处理结果见该文件与 QA 报告。
- 浏览器：本机 Microsoft Edge（Chromium 内核）无头模式 1440×1000 与 390×844/360×780；未对 Firefox/Safari 做真机验证（离线版在 Firefox/Safari 的 `file://` 存储行为可能不同，建议用 Edge/Chrome 打开离线版）。

> 在 DSH 沙箱中直接启动浏览器可能被拦截（`spawn EPERM`）；QA 脚本已注明，如遇此情况请在完整权限下运行，或仅使用 `npm run dev` 在真实浏览器中验收。

## 🧭 已知限制与下一版想法

- 第一版没有账号系统与云同步，数据只在本机浏览器；
- 听力使用浏览器语音合成，不是真人录音，音色和停顿因系统而异；后续可接入真人音频与逐句字幕；
- 没有完整套卷计时模考、错题本与艾宾浩斯复习队列；现在的「再记一次」是轻量复习标记；
- 写作/翻译是「自写 + 参考范文/译文对照」，没有自动批改与评分；
- 倒计时目标日默认取下一个 6 月 12 日或 12 月 12 日（四级常见考试窗口），可在设置中改成学校通知的准确日期；
- 图表数据按当前浏览器本地日期展示，示例数据会随「今天」滚动生成。

下一版优先级建议：错题本与复习队列 → 套卷模考模式 → 真人听力音频 → 写作 AI 反馈与评分 → 账号与多端同步。

## 👥 分工

- **Lead**：架构、设计系统、页面实现、内容契约、集成与最终验收；
- **内容作者**：词汇、阅读、听力、写译四组原创学习内容（并行产出与自检）；
- **QA**：`tests/e2e.mjs`、QA 报告与回归；
- **评审**：内容逐题核对与视觉体验评审。

—— Niu & Luo 的学习桌 · v1.0
