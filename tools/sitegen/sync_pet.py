"""把 assets/pet/angel.svg 同步进 assets/pet.js 的 PET_SVG 常量。

用法：python tools/sitegen/sync_pet.py
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
svg_path = ROOT / "assets" / "pet" / "angel.svg"
js_path = ROOT / "assets" / "pet.js"

svg = svg_path.read_text(encoding="utf-8").strip()
svg = re.sub(r'\swidth="\d+"', "", svg, count=1)
svg = re.sub(r'\sheight="\d+"', "", svg, count=1)
if "`" in svg:
    raise SystemExit("SVG 里不能出现反引号")

js = js_path.read_text(encoding="utf-8")
new, n = re.subn(r"(var PET_SVG = )`.*?`;", lambda m: m.group(1) + "`" + svg + "`;", js, flags=re.S)
if n != 1:
    raise SystemExit("没找到 PET_SVG 常量")

js_path.write_text(new, encoding="utf-8", newline="\n")
print("synced %d chars into %s" % (len(svg), js_path.name))
