#!/usr/bin/env python3
"""Chuyển ảnh nguồn (PNG/WebP lớn) sang WebP đúng kích thước cho web.

Dùng:
    python tools/optimize_images.py --src art-source/web-assets --map map --out web/assets

Chạy lại nhiều lần cho cùng kết quả (đầu ra xác định). Không phóng to ảnh nhỏ
hơn kích thước đích.
"""
import argparse
import os
import sys

from PIL import Image

MAP_SOURCE = "background + nhà.png"
MAP_TARGETS = (("village-map.webp", 2048), ("village-map-m.webp", 1024))
BG_QUALITY = 72
MAP_QUALITY = 75
ALPHA_QUALITY = 80
SPRITE_HEIGHT = 480
PORTRAIT_SIZE = 256
ICON_SOURCE = "characters/ban/portrait.png"
ICON_BG = (16, 30, 32, 255)  # theme_color #101e20 cho icon maskable


def classify(rel):
    """Phân nhóm ảnh theo đường dẫn tương đối (dấu / )."""
    name = os.path.splitext(os.path.basename(rel))[0]
    if name == "portrait" or rel.startswith("sau-con-mua/portraits/"):
        return "portrait"
    if rel.startswith("characters/") or rel.startswith("sau-con-mua/characters/"):
        return "sprite"
    return "background"


def save_webp(img, path, quality):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, "WEBP", quality=quality, method=6)
    return os.path.getsize(path)


def resize_width(img, width):
    if img.width <= width:  # không phóng to
        return img.copy()
    height = round(img.height * width / img.width)
    return img.resize((width, height), Image.LANCZOS)


def resize_height(img, height):
    if img.height <= height:
        return img.copy()
    width = round(img.width * height / img.height)
    return img.resize((width, height), Image.LANCZOS)


def ensure_alpha(img):
    # Luôn RGBA để WebP ghi header VP8X có bit alpha, kể cả khi ảnh nguồn không có.
    return img.convert("RGBA")


def convert_portrait(img):
    img = ensure_alpha(img)
    # Thu vừa khung vuông (không phóng to, không méo), nền trong suốt.
    scale = min(1.0, PORTRAIT_SIZE / img.width, PORTRAIT_SIZE / img.height)
    w, h = max(1, round(img.width * scale)), max(1, round(img.height * scale))
    fitted = img.resize((w, h), Image.LANCZOS) if (w, h) != img.size else img
    if (w, h) == (PORTRAIT_SIZE, PORTRAIT_SIZE):
        return fitted
    canvas = Image.new("RGBA", (PORTRAIT_SIZE, PORTRAIT_SIZE), (0, 0, 0, 0))
    canvas.paste(fitted, ((PORTRAIT_SIZE - w) // 2, (PORTRAIT_SIZE - h) // 2))
    return canvas


def make_icons(src_root, out_root):
    """Icon PWA PNG thật (giữ alpha) từ chân dung bạn: 192, 512 và 512 maskable."""
    src = Image.open(os.path.join(src_root, ICON_SOURCE)).convert("RGBA")
    rows = []
    for size in (192, 512):
        im = src.resize((size, size), Image.LANCZOS)
        rel = "icons/icon-%d.png" % size
        path = os.path.join(out_root, rel)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        im.save(path, "PNG", optimize=True)
        rows.append((rel, im.size, os.path.getsize(path)))
    # Maskable: nội dung nằm trong vùng an toàn (70%) trên nền đặc.
    canvas = Image.new("RGBA", (512, 512), ICON_BG)
    inner = src.resize((358, 358), Image.LANCZOS)
    canvas.alpha_composite(inner, (77, 77))
    rel = "icons/icon-512-maskable.png"
    path = os.path.join(out_root, rel)
    canvas.save(path, "PNG", optimize=True)
    rows.append((rel, canvas.size, os.path.getsize(path)))
    return rows


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--src", required=True)
    ap.add_argument("--map", required=True)
    ap.add_argument("--out", required=True)
    args = ap.parse_args()

    rows = []
    for dirpath, _, files in os.walk(args.src):
        for f in sorted(files):
            if not f.lower().endswith((".png", ".webp", ".jpg", ".jpeg")):
                continue
            full = os.path.join(dirpath, f)
            rel = os.path.relpath(full, args.src).replace(os.sep, "/")
            stem = os.path.splitext(rel)[0]
            kind = classify(rel)
            img = Image.open(full)
            img.load()
            if kind == "sprite":
                out = ensure_alpha(resize_height(img.convert("RGBA"), SPRITE_HEIGHT))
                outs = [(stem + ".webp", out, ALPHA_QUALITY)]
            elif kind == "portrait":
                outs = [(stem + ".webp", convert_portrait(img), ALPHA_QUALITY)]
            else:
                rgb = img.convert("RGB")
                outs = [
                    (stem + ".webp", resize_width(rgb, 1280), BG_QUALITY),
                    (stem + "-m.webp", resize_width(rgb, 720), BG_QUALITY),
                ]
            for out_rel, im, q in outs:
                rows.append((out_rel, im.size, save_webp(im, os.path.join(args.out, out_rel), q)))

    map_path = os.path.join(args.map, MAP_SOURCE)
    if not os.path.exists(map_path):
        print("Thiếu ảnh bản đồ: " + map_path, file=sys.stderr)
        return 1
    big = Image.open(map_path).convert("RGB")
    for out_rel, width in MAP_TARGETS:
        im = resize_width(big, width)
        rows.append((out_rel, im.size, save_webp(im, os.path.join(args.out, out_rel), MAP_QUALITY)))

    rows.extend(make_icons(args.src, args.out))

    for out_rel, size, nbytes in sorted(rows):
        print("%-55s %5dx%-5d %7.1f KB" % (out_rel, size[0], size[1], nbytes / 1024))
    print("Tổng: %d ảnh, %.1f KB" % (len(rows), sum(r[2] for r in rows) / 1024))
    return 0


if __name__ == "__main__":
    sys.exit(main())
