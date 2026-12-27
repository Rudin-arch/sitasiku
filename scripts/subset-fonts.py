"""Generate renamed OFL font subsets from Liberation Serif 2.1.5 TTF files.

Requires: pip install fonttools
Usage: python scripts/subset-fonts.py PATH_TO_LIBERATION_TTF_DIRECTORY
"""
from pathlib import Path
import json
import sys
from fontTools import subset
from fontTools.ttLib import TTFont

source = Path(sys.argv[1])
dest = Path(__file__).resolve().parent.parent / "public" / "vendor"
codepoints = set()
for start, end in [(0, 0x024F), (0x0370, 0x03FF), (0x0400, 0x052F), (0x1E00, 0x1EFF), (0x2000, 0x206F)]:
    codepoints.update(range(start, end + 1))
codepoints.update([0x20AC, 0x2113, 0x2122])
common = None
for style in ["Regular", "Italic", "Bold"]:
    font = TTFont(source / f"LiberationSerif-{style}.ttf")
    work = subset.Subsetter()
    work.populate(unicodes=codepoints)
    work.subset(font)
    cmap = set(font.getBestCmap())
    common = cmap if common is None else common & cmap
    names = {1: "SitasiKu Serif", 2: style, 4: f"SitasiKu Serif {style}", 6: f"SitasiKuSerif-{style}", 16: "SitasiKu Serif", 17: style}
    for record in font["name"].names:
        if record.nameID in names:
            label = names[record.nameID]
            record.string = label.encode("utf-16-be" if record.isUnicode() else "ascii")
    font.save(dest / f"SitasiKuSerif-{style}.ttf")
(dest / "supported-codepoints.json").write_text(json.dumps(sorted(common)), encoding="utf-8")
