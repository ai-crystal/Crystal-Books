# 站点生成器

`assets/site.css`、`assets/site.js`、`assets/fx.js` 与各页 HTML 都由这里的脚本生成，
**不要手改 HTML**。

## 日常更新（最常用）

书稿改完、PDF 重编译之后，任选一种：

- 双击仓库根目录的 **`更新站点.bat`**；
- 或命令行：`python tools/sitegen/update_site.py`。

脚本依次做三件事：重建内部快照 → 生成 6 个页面（首页 + 五个分类页）→ 有变化就 `git commit` 并推送。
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
- `template_new.html`：页面骨架（顶栏、导览按钮、主题切换、宠物挂载点、脚本顺序）
- `build_site.py`：数据组装 + 输出 `index.html`（含首页「怎么用这座书库」说明卡片）与五个分类页
- `sync_pet.py`：把 `assets/pet/angel.svg` 同步进 `assets/pet.js` 的 `PET_SVG`
- `check_new.py`：报告磁盘上有、spec 里没有的系列/分册
- `check_copy.py` / `check_pages.py` / `scan_pages.py` / `diff_books.py`：核对用的辅助脚本
- `update_site.py`：一键更新（快照 → 生成 → 提交 → 推送）

## 前端资源

- `assets/site.css`：四套主题（`paper` / `night` / `sky` / `sun`）与全部版式，主题变量挂在 `html[data-theme]`
- `assets/site.js`：数据渲染、主题切换（`localStorage['cb-theme']`）、搜索与目录
- `assets/pet.js`：小天使宠物；SVG 源文件是 `assets/pet/angel.svg`，改完素材后运行 `python tools/sitegen/sync_pet.py`
- `assets/fx.js`：星点、视差、卡片光晕、回到顶部
- `assets/tour.js`：使用导览（分步高亮）。首次进入首页自动出现一次，之后用顶栏「导览」按钮或
  首页说明卡片里的「开始导览」重看；看过一次记在 `localStorage['cb-tour-seen']`，
  地址加 `?notour` 可关掉自动出现（自动化验收要加，否则拦截层会挡住点击）
- 改了 `assets/site.js` 记得同时改 `template_new.html` 里的 `?v=N`，避免浏览器用旧缓存

## 注意

- 运行环境：`C:\Users\Administrator\AppData\Local\Programs\Python\Python312\python.exe`，
  依赖 `pymupdf`（读 PDF 页数）。
- 新增系列要人工确定分类（`build_site.py` 的 `CATEGORIES`）、主题色与站点地址；
  `check_new.py` 只会提示，不会自动收录。
- 系列仓库按分类目录存放（`E:\Study\<分类目录>\<系列>`，个别系列外面还有一层 wrapper 目录）；
  `spec.py` 的 `path` 写完整路径，`check_new.py` 会扫描分类目录下的系列。
- 输出目录可用环境变量覆盖：`CB_OUT=... python build_site.py`。
- 提交前会自动忽略 `__pycache__` 与 `update.log`。

## 探索模式（explore.html）

`build_site.py` 会额外生成 `explore.html`：一个 3D 第一人称的“星骸群岛”，
五座岛对应五个分类，131 本书按系列主题色的光茧散落在岛上，走近点开即可阅读。

- 资源在 `assets/explore/`：`config.js`（岛屿/群系/画质）、`data.js`（注入数据）、
  `core/`（循环、画质自适应、噪声、程序化纹理）、`world/`（天空、海、地形、植被、书本）、
  `player/`（相机与输入）、`ui/`（HUD、阅读卡、地图、过场）。
- three.js r187 本地化在 `assets/explore/vendor/`，只有 explore.html 加载，不影响其他页面。
- 页面数据由生成器注入 `window.CB_EXPLORE_DATA`，改书不用改 3D 代码。
- 画质三档（high/mid/low）自动升降，也可用 `?quality=` 或 `?lite` 强制；`?debug=1` 看 drawcall 与帧率；
  `?t=0.5` 直接看夜景；`?nohints` 跳过首次操作提示。
- 验收脚本：`verify_explore.py`（本地 Playwright，检查进入/走动/找书/阅读卡/地图/移动端）。
