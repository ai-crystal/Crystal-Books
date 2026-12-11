# 站点生成器

`assets/site.css`、`assets/site.js`、`assets/fx.js` 与各页 HTML 都由这里的脚本生成，
**不要手改 HTML**。

## 日常更新（最常用）

书稿改完、PDF 重编译之后，任选一种：

- 双击仓库根目录的 **`更新站点.bat`**；
- 或命令行：`python tools/sitegen/update_site.py`。

脚本依次做三件事：重建内部快照 → 生成 5 个页面 → 有变化就 `git commit` 并推送。
快照里的页数只供 `check_pages.py` / `scan_pages.py` 诊断使用，**页面不展示页数**；
没变化时不会产生空提交。

其他开关：`--dry-run` 只看会改哪些文件，`--no-push` 只提交不推送。

## 自动执行

**每天定时（零成本，推荐）**

```powershell
powershell -ExecutionPolicy Bypass -File tools\sitegen\install_task.ps1 -Time "22:30"
```

注册一个 Windows 计划任务，每天静默跑一遍 `update_silent.bat`，日志写在
`tools/sitegen/update.log`。删除任务：`Unregister-ScheduledTask -TaskName "CrystalBooks 站点同步"`。

**让 Agent 顺带检查（内容结构有变化时更稳）**

在 Proma 里建一个定时任务，提示词直接用：
「运行 `python tools/sitegen/update_site.py`，若提示发现新系列/新分册，把它们补进
`tools/sitegen/spec.py` 后重跑并提交」。适合新增整本书、改书名这类要写文案的改动。

## 文件

- `spec.py`：系列与分册清单（名称、副标题、简介、主题色、站点地址、分册顺序与书名/一句话）
- `reviewed.json`：人工审核清单，条目格式 `<系列名或仓库目录名>-v<册号>`（册号从 1 起）
- `make_inventory.py`：扫描各册 `book.json` 与 PDF，写 `inventory.json` 快照
- `gen.py`：读取 spec / book.json / PDF，算出每册标题、页数、章数
- `site_copy.py`：站点文案（系列介绍、副标题、单册一句话）
- `template_new.html`：页面骨架（顶栏、主题切换、宠物挂载点、脚本顺序）
- `build_site.py`：数据组装 + 输出 `index.html` 与四个分类页
- `sync_pet.py`：把 `assets/pet/angel.svg` 同步进 `assets/pet.js` 的 `PET_SVG`
- `check_new.py`：报告磁盘上有、spec 里没有的系列/分册
- `check_copy.py` / `check_pages.py` / `scan_pages.py` / `diff_books.py`：核对用的辅助脚本
- `update_site.py`：一键更新（快照 → 生成 → 提交 → 推送）

## 前端资源

- `assets/site.css`：四套主题（`paper` / `night` / `sky` / `sun`）与全部版式，主题变量挂在 `html[data-theme]`
- `assets/site.js`：数据渲染、主题切换（`localStorage['cb-theme']`）、搜索与目录
- `assets/pet.js`：小天使宠物；SVG 源文件是 `assets/pet/angel.svg`，改完素材后运行 `python tools/sitegen/sync_pet.py`
- `assets/fx.js`：星点、视差、卡片光晕、回到顶部
- 改了 `assets/site.js` / `assets/site.css` 记得同时改 `template_new.html` 里的 `?v=N`，避免浏览器用旧缓存
- 改了宠物素材（`sync_pet.py` 之后）要把 `assets/pet.js?v=N` 一起加一，`pet.js` 不带版本号会被长期缓存

## 设计语言 v5「典籍 × 星海」（2026-12-11 起）

古朴大气为骨、科幻与梦幻为氛围，门户与 22 个书籍站点共用一套语汇：

- 古朴：宣纸底、墨色字、朱砂印、宋体大标题、壹贰叁肆计数、竖排题签、文武线边框
- 大气：超大字号、宽留白、每屏只讲一件事
- 科幻：星图同心圆与星座连线、等宽字号的坐标与编号、细十字准星
- 梦幻：极光色晕、星尘粒子、柔光

门户实现要点：

- 四套主题 ID 不变（`paper` / `night` / `sky` / `sun`），仍存 `localStorage['cb-theme']`；切换时派发 `cb:theme`，`fx.js` 靠它换星点颜色
- 字体全部用系统栈（宋体/明体、无衬线、等宽），不依赖 Google Fonts 等可能被阻断的 CDN
- 首页 Hero 左侧文案、右侧 560×560 SVG 星图；星图题签用短名（人工智能 / 算法软件 / 前沿科技 / 文娱），`title` 里保留完整分类名
- 分类卡里的系列是平面 2D 竖排书脊（排版组件，不是 3D 书架）；全部系列是古典目录式索引，桌面两列、窄屏单列
- 固定顶栏下 `.series`、`.sec` 等锚点带 `scroll-margin-top`；首页本来就没有搜索框（`__SEARCH__` 只注入分类页）
- 门户验收脚本 `verify_v5.py`（56 项）在会话工作台里，改版后至少重跑一次

## 书籍站点主题层

书籍站点不改章节 Markdown，只叠一层共享样式：

- canonical：`E:\Study\_bookkit\assets\bookkit-theme.css`（纸白阅读主题 + 星海封面）
- 安装/更新：`python E:\Study\_bookkit\install_theme.py`（可跟站点名只处理部分站点），脚本幂等
- 注入方式：各站 `index.html` 最后一个 `</style>` 之后加 `<link rel="stylesheet" href="assets/bookkit-theme.css?v=<canonical 的 SHA-256 前 8 位>">`，
  版本号由安装脚本按 canonical 文件内容自动生成（样式一改 URL 就变，浏览器不会用旧缓存），
  CSS 逐字节复制到各仓库 `assets/`，保留原文件 CRLF/LF
- 保留各站身份：系列 `--theme-color` 继续用于封面极光、侧栏当前项、h2 竖线、引用线、搜索焦点和分页；不覆盖正文 `font-family`、不覆盖封面背景
- docsify 与 `assets/bookkit.js` 会在运行时注入 CSS，主题层用 `html .markdown-section …` 提高特异性来覆盖，**不要改 `bookkit.js`**
- 摄影站点的照片封面要在站点自己的规则里写 `url(...) !important`，否则 docsify 初始化的随机浅色渐变内联样式会盖住照片
- 验收：`E:\Study\_bookkit\verify_books.py`（22 站点桌面 + 390px，约 500 项），会与“不加载主题层”的基线对比资源错误；`_sidebar.md` / `.pdf.md` 探测和 Google Fonts 失败是 docsify 既有行为

## 注意

- 运行环境：`C:\Users\Administrator\AppData\Local\Programs\Python\Python312\python.exe`，
  依赖 `pymupdf`（读 PDF 页数）。
- 新增系列要人工确定分类（`build_site.py` 的 `CATEGORIES`）、主题色与站点地址；
  `check_new.py` 只会提示，不会自动收录。
- 输出目录可用环境变量覆盖：`CB_OUT=... python build_site.py`。
- 提交前会自动忽略 `__pycache__` 与 `update.log`。
