# -*- coding: utf-8 -*-
r"""报告磁盘上「有书稿但没进 spec」的系列和分册。

只认带有 book.json 或 chapters/ 的目录，build/code/common 这类工具目录不算。
新系列需要人工补 name/chip/subtitle/intro/theme/分类，所以这里只提示，不自动加。

系列现在按分类目录存放：E:\Study\<分类目录>\<系列>，个别系列外面还有一层
wrapper 目录（例如 世界模型技术\world-models），所以扫描到第三层。
"""
import os, sys, json

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from spec import SERIES

STUDY = r"E:\Study"
SKIP_TOP = {"全部书籍内容整理", "0-logo"}


def looks_like_book(p):
    return os.path.exists(os.path.join(p, "book.json")) or os.path.isdir(os.path.join(p, "chapters"))


def is_series_root(p):
    """系列根目录：含 books/（多册）或 book/（单册，如摄影），且里面确实有书稿目录。"""
    for sub in ("books", "book"):
        d = os.path.join(p, sub)
        if not os.path.isdir(d):
            continue
        try:
            kids = os.listdir(d)
        except OSError:
            continue
        if any(os.path.isdir(os.path.join(d, k)) and looks_like_book(os.path.join(d, k)) for k in kids):
            return True
    return False


def series_roots():
    r"""E:\Study 下最多三层：分类目录 / 系列目录 / wrapper 里的仓库目录。"""
    out = []
    if not os.path.isdir(STUDY):
        return out
    for name in sorted(os.listdir(STUDY)):
        if name.startswith(".") or name.startswith("_") or name in SKIP_TOP:
            continue
        p = os.path.join(STUDY, name)
        if not os.path.isdir(p):
            continue
        if is_series_root(p):
            out.append(p)
            continue
        for sub in sorted(os.listdir(p)):
            if sub.startswith(".") or sub.startswith("_"):
                continue
            sp = os.path.join(p, sub)
            if not os.path.isdir(sp):
                continue
            if is_series_root(sp):
                out.append(sp)
                continue
            for sub2 in sorted(os.listdir(sp)):
                if sub2.startswith(".") or sub2.startswith("_"):
                    continue
                sp2 = os.path.join(sp, sub2)
                if os.path.isdir(sp2) and is_series_root(sp2):
                    out.append(sp2)
    return out


def main():
    known_paths = {os.path.normcase(os.path.abspath(s["path"])) for s in SERIES}
    problems = 0

    # 1. 新系列：分类目录下有书稿、但 spec 里没有的目录
    for p in series_roots():
        if os.path.normcase(os.path.abspath(p)) not in known_paths:
            print("[新系列] %s  —— 需要补 spec 条目与分类" % p)
            problems += 1

    # 2. 新分册 / 改名 / 路径失效
    for s in SERIES:
        if not os.path.isdir(s["path"]):
            print("[路径缺失] %s：%s —— spec 里的路径在磁盘上不存在（目录可能已移动）" % (s["name"], s["path"]))
            problems += 1
            continue
        if s.get("single"):
            continue
        bdir = os.path.join(s["path"], "books")
        if not os.path.isdir(bdir):
            continue
        order = set(s.get("order") or [])
        extra = [d for d in sorted(os.listdir(bdir))
                 if os.path.isdir(os.path.join(bdir, d)) and d not in order
                 and looks_like_book(os.path.join(bdir, d))]
        missing = [d for d in (s.get("order") or []) if not os.path.isdir(os.path.join(bdir, d))]
        if extra:
            print("[新分册] %s：%s —— 需要补进 order/titles/ones" % (s["name"], ", ".join(extra)))
            problems += 1
        if missing:
            print("[目录缺失] %s：%s —— spec 里的目录在磁盘上不存在（可能改名）" % (s["name"], ", ".join(missing)))
            problems += 1

    return problems


if __name__ == "__main__":
    main()
    sys.exit(0)
