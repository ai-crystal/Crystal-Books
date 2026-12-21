# -*- coding: utf-8 -*-
"""生成 Crystal Books 首页：读取各系列 spec，输出单页站点。"""
import sys, os, json, html, re
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import gen
from site_copy import INTROS, SUBTITLES, ONES

OUT = os.environ.get("CB_OUT", r"E:\Study\全部书籍内容整理")
REVIEWED_FILE = os.path.join(HERE, "reviewed.json")


def load_reviewed():
    """读取人工审核清单，返回 {(系列名, 册序号从 0 开始)}。

    清单条目写成 <系列名或仓库目录名>-v<册号>，册号从 1 开始。
    """
    if not os.path.exists(REVIEWED_FILE):
        return set()
    with open(REVIEWED_FILE, encoding="utf-8") as f:
        entries = json.load(f).get("reviewed", [])
    keys = {}
    for s in gen.SERIES:
        path = s["path"].rstrip("\\/")
        for name in (s["name"], os.path.basename(path), os.path.basename(os.path.dirname(path))):
            keys.setdefault(name, s)
    out = set()
    for entry in entries:
        m = re.match(r"^(.*)-v(\d+)$", str(entry).strip())
        if not m:
            print("WARN: 审核清单条目格式应为 <系列>-v<册号>：", entry)
            continue
        name, vol = m.group(1).strip(), int(m.group(2))
        s = keys.get(name)
        if s is None:
            print("WARN: 审核清单里找不到系列：", name)
            continue
        total = 1 if s.get("single") else len(s["order"])
        if not 1 <= vol <= total:
            print("WARN: 册号超出范围（共 %d 册）：%s" % (total, entry))
            continue
        out.add((s["name"], vol - 1))
    return out


REVIEWED = load_reviewed()

CHIPS = {
    "从语言模型到智能体": "智能体",
    "AI 推理部署与量化技术": "推理部署",
    "HDR 技术系列": "HDR",
    "状态空间模型": "状态空间",
    "专业级渲染技术": "渲染",
    "世界模型技术": "世界模型",
    "世界知识表征模型": "知识表征",
    "具身智能技术": "具身智能",
    "服务器与后端远程技术": "后端远程",
    "AI的可解释性研究": "可解释性",
    "图像生成与编辑技术": "图像生成",
    "大型软件开发技术": "大型软件",
    "大规模 GPU 集群训练技术": "GPU 集群",
    "大模型技术全景": "大模型",
    "强化学习系列": "强化学习",
    "物理模拟技术": "物理模拟",
    "量子技术": "量子",
    "黑客技术与安全原理": "黑客",
    "计算机基础": "计算机基础",
    "FPGA 与芯片设计": "FPGA",
    "编译原理": "编译",
    "脑机接口技术": "脑机接口",
    "新旧金融与价值博弈": "金融博弈",
    "人体参数化技术": "人体参数化",
    "光的语言": "摄影",
    "控制系统技术": "控制",
    "矩阵分析与应用": "矩阵分析",
}

CATEGORIES = [
    {
        "id": "ai",
        "name": "人工智能系列",
        "desc": "模型怎么训练、怎么部署，以及怎么读懂它内部在做什么。",
        "color": "#2b5f8a",
        "series": [
            "大模型技术全景",
            "从语言模型到智能体",
            "图像生成与编辑技术",
            "强化学习系列",
            "AI 推理部署与量化技术",
            "具身智能技术",
            "世界模型技术",
            "AI的可解释性研究",
            "状态空间模型",
            "世界知识表征模型",
            "测试时训练技术",
            "人体参数化技术",
            "大规模 GPU 集群训练技术",
        ],
    },
    {
        "id": "software",
        "name": "算法软件技术系列",
        "desc": "渲染、系统、安全，都是要落到代码上的问题。",
        "color": "#8a5a2b",
        "series": [
            "专业级渲染技术",
            "HDR 技术系列",
            "物理模拟技术",
            "大型软件开发技术",
            "服务器与后端远程技术",
            "黑客技术与安全原理",
            "控制系统技术",
            "矩阵分析与应用",
        ],
    },
    {
        "id": "hardware",
        "name": "硬件与计算机系列",
        "desc": "从芯片、编译器到整台计算机，底层是怎么搭起来的。",
        "color": "#4f5a8c",
        "series": ["计算机基础", "FPGA 与芯片设计", "编译原理"],
    },
    {
        "id": "frontier",
        "name": "前沿科技系列",
        "desc": "量子计算、全脑仿真与脑机接口，以及还在成形的研究方向。",
        "color": "#1f6b63",
        "series": ["量子技术", "全脑仿真", "脑机接口技术", "新旧金融与价值博弈"],
    },
    {
        "id": "culture",
        "name": "文娱系列",
        "desc": "摄影与影像，偏动手，也偏审美。",
        "color": "#8a4a5a",
        "series": ["光的语言"],
    },
]

UNAVAILABLE = {"光的语言"}

BG_DIR = os.path.join(OUT, "assets", "bg")


def bg_lum(idx):
    """背景图平均亮度（0~1），用于逐图决定遮罩强度。"""
    try:
        from PIL import Image, ImageStat
        f = os.path.join(BG_DIR, "%02d.jpg" % idx)
        im = Image.open(f).convert("L").resize((64, 40))
        return ImageStat.Stat(im).mean[0] / 255.0
    except Exception:
        return 0.55


def wash_for(lum, base=0.66, k=0.58, lo=0.18, hi=0.60):
    v = base - k * lum
    return round(max(lo, min(hi, v)), 2)


def build_data():
    series = []
    total_books = 0
    by_name = {s["name"]: s for s in gen.SERIES}
    used = set()
    gi = 0

    for cat in CATEGORIES:
        for name in cat["series"]:
            s = by_name.get(name)
            if not s:
                print("WARN: missing series", name)
                continue
            used.add(name)
            available = s["name"] not in UNAVAILABLE and bool(s.get("site"))
            site = s.get("site") or ""
            books = []
            if s.get("single"):
                bi = gen.book_info(s, "book")
                url = site + "#/book/chapters/ch01" if available else ""
                books.append(dict(title=bi["title"], one=bi["one"],
                                  chapters=len(bi["chapters"]), url=url, available=available,
                                  reviewed=(s["name"], 0) in REVIEWED))
            else:
                for j, d in enumerate(s["order"]):
                    bi = gen.book_info(s, d)
                    url = (site + "#/books/" + d + "/README") if available else ""
                    books.append(dict(title=bi["title"], one=ONES.get((name, d), bi["one"]),
                                      chapters=len(bi["chapters"]), url=url, available=available,
                                      reviewed=(s["name"], j) in REVIEWED))
            total_books += len(books)
            series.append(dict(
                name=s["name"], chip=CHIPS.get(s["name"], s["name"]), subtitle=SUBTITLES.get(s["name"], s["subtitle"]),
                intro=INTROS.get(s["name"], s["intro"]), theme=s["theme"], site=site, repo=s.get("repo") or "",
                available=available, books=books,
                cat=cat["id"], cat_name=cat["name"],
                bg="assets/bg/%02d.jpg" % ((gi % 31) + 1),
                wash=wash_for(bg_lum((gi % 31) + 1)),
            ))
            gi += 1

    for name in by_name:
        if name not in used:
            print("WARN: uncategorized series", name)
    return series, total_books


TEMPLATE = open(os.path.join(HERE, "template_new.html"), encoding="utf-8").read()


def main():
    series, total_books = build_data()
    data = json.dumps(series, ensure_ascii=False, separators=(",", ":"))
    data = data.replace("</", "<\\/")

    cats_payload = []
    CAT_BG = [4, 27, 22, 3, 18]
    for i, c in enumerate(CATEGORIES):
        cats_payload.append({
            "id": c["id"], "name": c["name"], "desc": c["desc"], "color": c["color"],
            "bg": "assets/bg/%02d.jpg" % CAT_BG[i],
            "wash": wash_for(bg_lum(CAT_BG[i]), base=0.70, k=0.55, lo=0.22, hi=0.62),
        })
    cats = json.dumps(cats_payload, ensure_ascii=False, separators=(",", ":"))
    cats = cats.replace("</", "<\\/")

    search_html = '''  <label class="search">
    <input id="q" type="search" placeholder="搜索书名或系列" autocomplete="off" aria-label="搜索">
    <kbd>/</kbd>
  </label>'''

    home_main = '''  <section class="hero">
    <div class="hero-media"><img src="assets/hero.jpg" alt="" fetchpriority="high"></div>
    <div class="hero-veil"></div>
    <div class="hero-aurora" aria-hidden="true"><i></i><i></i></div>
    <div class="hero-inner wrap">
      <p class="eyebrow"><span>CRYSTAL BOOKS</span><i></i><span>DR. DEZEMING</span></p>
      <h1><span class="line">一座可以走进去的</span><span class="line big">技术<em>书库</em></span></h1>
      <p class="hero-lead">本系列丛书分为基础入门篇和若干专业深入篇。入门篇力求广博全面，从最基本概念一直讲到最新研究，不涉及复杂的数学与编程；专业篇从技术进阶讲到子专题的深入细节。</p>
      <div class="hero-actions">
        <a class="cta" href="#collection">从目录开始
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 6l6 6-6 6"/></svg>
        </a>
        <a class="ghost" href="#all-series">全部系列一览</a>
        <a class="ghost is-explore" href="explore.html">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.1"/><ellipse cx="12" cy="12" rx="9.6" ry="4.1" transform="rotate(-28 12 12)"/></svg>
          进入探索模式
        </a>
      </div>
      <dl class="hero-stats" id="hero-stats"></dl>
    </div>
    <div class="scroll-cue"><i></i><span>SCROLL</span></div>
  </section>

  <section class="notice" aria-label="撰写方式">
    <div class="wrap notice-inner">
      <p class="notice-text">本网站收录的所有书籍，均由本人自主设计与调优的 <b>AI-Agent</b> 撰写。
        全书内容严格对照权威文献与学术论文进行交叉核验，并历经逐字逐句的人工审校与深度扩充，
        旨在为您呈现严谨、可靠的高质量阅读体验。完成人工审核校准的书目会标记
        <span class="ok-chip">已人工审核</span>。</p>
      <p class="notice-count" id="reviewed-count"></p>
    </div>
  </section>

  <section class="guide" id="guide" aria-labelledby="guide-title">
    <div class="wrap">
      <div class="guide-inner">
        <header class="guide-head">
          <p class="sec-kicker">导览 · GUIDE</p>
          <h2 id="guide-title">怎么用这座书库</h2>
          <p class="guide-note">四步找到想读的书。第一次来，可以点“开始导览”，跟着高亮框走一遍。</p>
          <button class="cta guide-start" type="button" data-tour-start aria-haspopup="dialog">开始导览
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>
          </button>
        </header>
        <ol class="guide-steps">
          <li><span class="gs-n">01</span><div><h3>选类目</h3><p>顶部导航或首页“五类书目”，进入人工智能、算法软件、硬件与计算机、前沿科技、文娱。</p></div></li>
          <li><span class="gs-n">02</span><div><h3>挑系列</h3><p>每个类目按系列列出，目录里点一下就跳到想看的系列。</p></div></li>
          <li><span class="gs-n">03</span><div><h3>选册</h3><p>书卡上能看到册序和章数；带“已人工审核”的是人工校准过的。</p></div></li>
          <li><span class="gs-n">04</span><div><h3>开读</h3><p>点“阅读”在新标签打开在线版；想离线读，就到 GitHub 仓库下载 PDF。</p></div></li>
        </ol>
      </div>
    </div>
  </section>

  <section class="sec wrap" id="collection">
    <header class="sec-head">
      <p class="sec-kicker">目录 · INDEX</p>
      <div class="sec-head-row">
        <h2>五类书目</h2>
        <p class="sec-note">每套书都从一个具体问题切入，沿着问题逐步展开。入门册讲清整体框架，专题册深入细节；既可按顺序读，也可以只挑关心的一册。</p>
      </div>
    </header>
    <div class="cat-rows" id="cat-rows"></div>
  </section>

  <section class="sec wrap" id="all-series">
    <header class="sec-head">
      <p class="sec-kicker">索引 · ALL SERIES</p>
      <div class="sec-head-row">
        <h2>全部系列</h2>
        <p class="sec-note" id="all-note"></p>
      </div>
    </header>
    <div class="all-list" id="all-series-list"></div>
  </section>'''

    # 探索模式：把全部门电压成 {cat, name, theme, books:[{t,o,c,u}]}
    explore_series = []
    for s in series:
        explore_series.append({
            "cat": s["cat"],
            "name": s["name"],
            "theme": s["theme"],
            "books": [{"t": b["title"], "o": b["one"], "c": b["chapters"], "u": b["url"]}
                      for b in s["books"]],
        })
    explore_data = json.dumps({"series": explore_series}, ensure_ascii=False, separators=(",", ":"))
    explore_data = explore_data.replace("</", "<\\/")

    explore_head = ('<link rel="stylesheet" href="assets/explore/explore.css?v=1">' + "\n"
                    + '<link rel="modulepreload" href="assets/explore/vendor/three.module.min.js">' + "\n"
                    + '<link rel="modulepreload" href="assets/explore/main.js?v=1">')

    explore_main = ('<div id="explore-app">' + "\n"
                    + '  <canvas id="ex-canvas" aria-label="星骸群岛 3D 场景"></canvas>' + "\n"
                    + '  <noscript><p style="padding:24px;color:#ece6d8">探索模式需要开启 JavaScript。</p></noscript>' + "\n"
                    + '</div>' + "\n"
                    + '<script>window.CB_EXPLORE_DATA=' + explore_data + ';</script>' + "\n"
                    + '<script type="module" src="assets/explore/main.js?v=1"></script>')

    category_main = '''  <section class="cat-hero" id="cat-hero"></section>
  <div class="cat-body wrap">
    <aside class="rail" id="rail" aria-label="系列目录"></aside>
    <div class="cat-main">
      <p class="search-note" id="search-note"></p>
      <div class="series-list" id="series-list"></div>
      <div class="empty" id="empty">没有找到匹配的书，换个关键词试试。</div>
    </div>
  </div>'''

    def page(mode, cat, title, desc, main_html, search, extra_head=""):
        return (TEMPLATE
                .replace("__TITLE__", title)
                .replace("__DESC__", desc)
                .replace("__MODE__", mode)
                .replace("__CAT__", cat)
                .replace("__SEARCH__", search)
                .replace("__EXTRA_HEAD__", extra_head)
                .replace("__MAIN__", main_html)
                .replace("__CATS__", cats)
                .replace("__DATA__", data))

    with open(os.path.join(OUT, "index.html"), "w", encoding="utf-8", newline="\n") as f:
        f.write(page("home", "", "Crystal Books · Dr. Dezeming",
                     "Dr. Dezeming 的技术书库，分为人工智能、算法软件技术、硬件与计算机、前沿科技与文娱五类。",
                     home_main, ""))

    for c in CATEGORIES:
        with open(os.path.join(OUT, c["id"] + ".html"), "w", encoding="utf-8", newline="\n") as f:
            f.write(page("category", c["id"], c["name"] + " · Crystal Books", c["desc"],
                         category_main, search_html))

    with open(os.path.join(OUT, "explore.html"), "w", encoding="utf-8", newline="\n") as f:
        f.write(page("explore", "", "星骸群岛 · 探索模式 · Crystal Books",
                     "在 3D 异星群岛中漫游，寻找散落在岛上的技术书稿：五座岛、五类书目、昼夜交替。",
                     explore_main, "", explore_head))

    with open(os.path.join(OUT, "README.md"), "w", encoding="utf-8", newline="\n") as f:
        f.write("# Crystal Books\n\n"
                "Dr. Dezeming 的技术书稿合集，分为人工智能、算法软件技术、硬件与计算机、前沿科技与文娱五类。\n\n"
                "在线访问：<https://ai-crystal.github.io/Crystal-Books/>\n")
    open(os.path.join(OUT, ".nojekyll"), "w").close()
    print("series", len(series), "books", total_books, "reviewed", len(REVIEWED))

if __name__ == "__main__":
    main()
