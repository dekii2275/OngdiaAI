#!/usr/bin/env python3
"""Cắt font TTF theo bộ ký tự tiếng Việt và xuất WOFF2.

Dùng: python tools/optimize_fonts.py --src art-source/fonts --out web/assets/fonts
Yêu cầu: fontTools và brotli (pip install fonttools brotli).
"""
import argparse
import sys
from pathlib import Path

from fontTools import subset

UNICODES = (
    "U+0000-00FF,U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,"
    "U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,"
    "U+20AB,U+2000-206F,U+2190-21FF"
)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--src", required=True, help="Thư mục chứa .ttf nguồn")
    parser.add_argument("--out", required=True, help="Thư mục xuất .woff2")
    args = parser.parse_args()

    src, out = Path(args.src), Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    fonts = sorted(src.glob("*.ttf"))
    if not fonts:
        print(f"Không có .ttf trong {src}", file=sys.stderr)
        return 1
    for ttf in fonts:
        target = out / (ttf.stem + ".woff2")
        subset.main([
            str(ttf),
            f"--unicodes={UNICODES}",
            "--flavor=woff2",
            "--layout-features=*",
            f"--output-file={target}",
        ])
        print(f"{ttf.name}: {ttf.stat().st_size} -> {target.name}: {target.stat().st_size} byte")
    return 0


if __name__ == "__main__":
    sys.exit(main())
