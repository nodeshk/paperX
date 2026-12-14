#!/usr/bin/env python3
"""Generate high-contrast dark-Grimm 1280x720 YouTube thumbnails from a frame or MP4."""

import argparse
import os
import subprocess
import sys
import tempfile
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

FONT_SANS_BOLD = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
FONT_SERIF_BOLD = "/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc"


def load_font(path: str, size: int, index: int = 2) -> ImageFont.FreeTypeFont:
    # Noto CJK TTC indices: 0=JP, 1=KR, 2=SC, 3=TC, 4=HK (fallback gracefully)
    for idx in (4, 3, index, 0):
        try:
            return ImageFont.truetype(path, size=size, index=idx)
        except Exception:
            continue
    return ImageFont.load_default()


def extract_frame(video_path: str, timestamp: float) -> Image.Image:
    with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tmp:
        tmp_path = tmp.name
    try:
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error",
                "-ss", str(timestamp),
                "-i", video_path,
                "-vframes", "1",
                tmp_path,
            ],
            check=True,
        )
        img = Image.open(tmp_path).convert("RGB")
        return img.copy()
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


def fit_cover(img: Image.Image, target_w: int, target_h: int) -> Image.Image:
    src_w, src_h = img.size
    scale = max(target_w / src_w, target_h / src_h)
    new_w, new_h = int(round(src_w * scale)), int(round(src_h * scale))
    resized = img.resize((new_w, new_h), Image.Resampling.LANCZOS)
    left = (new_w - target_w) // 2
    top = (new_h - target_h) // 2
    return resized.crop((left, top, left + target_w, top + target_h))


def crop_bottom_subtitle_band(img: Image.Image, crop_bottom_pct: float) -> Image.Image:
    if crop_bottom_pct <= 0:
        return img
    w, h = img.size
    cut = int(h * (1.0 - crop_bottom_pct))
    return img.crop((0, 0, w, max(100, cut)))


def build_thumbnail(
    base: Image.Image,
    headline_top: str,
    headline_bottom: str,
    badge: str = "詭頁 · 暗黑格林×第十二夜",
    crop_bottom_pct: float = 0.14,
    layout: str = "top",
) -> Image.Image:
    W, H = 1280, 720
    # Crop out any burnt-in bottom subtitle pill before fitting to 1280x720
    img = crop_bottom_subtitle_band(base, crop_bottom_pct)
    img = fit_cover(img, W, H)

    # Dark dramatic mood grading (deeper shadows, slightly higher contrast & saturation)
    img = ImageEnhance.Contrast(img).enhance(1.22)
    img = ImageEnhance.Color(img).enhance(1.12)
    img = ImageEnhance.Brightness(img).enhance(0.86)
    img = img.convert("RGBA")

    # Vignette + rich dark scrim where the headline sits so text pops even on tiny mobile cards
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    odraw = ImageDraw.Draw(overlay)
    for y in range(H):
        t = y / H
        if layout == "top":
            top_alpha = int(218 * max(0.0, (0.58 - t) / 0.58) ** 1.35)
            bottom_alpha = int(120 * max(0.0, (t - 0.72) / 0.28) ** 1.5)
        else:
            bottom_alpha = int(225 * max(0.0, (t - 0.36) / 0.64) ** 1.45)
            top_alpha = int(145 * max(0.0, (0.24 - t) / 0.24) ** 1.5)
        alpha = min(232, max(bottom_alpha, top_alpha))
        if alpha > 0:
            odraw.line([(0, y), (W, y)], fill=(12, 8, 16, alpha))

    img = Image.alpha_composite(img, overlay)

    # Subtle crimson/gold storybook border frame
    draw = ImageDraw.Draw(img)
    draw.rectangle([16, 16, W - 16, H - 16], outline=(218, 172, 92, 175), width=4)

    # Top-left series badge
    if badge:
        f_badge = load_font(FONT_SANS_BOLD, 32)
        bbox = draw.textbbox((0, 0), badge, font=f_badge)
        bw = (bbox[2] - bbox[0]) + 36
        bh = (bbox[3] - bbox[1]) + 20
        bx, by = 44, 36
        draw.rounded_rectangle([bx, by, bx + bw, by + bh], radius=12, fill=(148, 22, 34, 238), outline=(245, 206, 128, 225), width=3)
        draw.text((bx + 18, by + 6), badge, font=f_badge, fill=(255, 248, 232, 255))

    # Helper to draw bold outlined text with drop shadow
    def draw_headline(text: str, y_pos: int, size: int, fill_rgba, stroke_rgba=(12, 8, 14, 255)):
        nonlocal img, draw
        font = load_font(FONT_SANS_BOLD, size)
        while size > 56:
            bb = draw.textbbox((0, 0), text, font=font, stroke_width=8)
            if (bb[2] - bb[0]) <= W - 110:
                break
            size -= 6
            font = load_font(FONT_SANS_BOLD, size)
        bb = draw.textbbox((0, 0), text, font=font, stroke_width=8)
        tw = bb[2] - bb[0]
        x_pos = (W - tw) // 2

        shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        sdraw = ImageDraw.Draw(shadow)
        sdraw.text((x_pos + 6, y_pos + 8), text, font=font, fill=(0, 0, 0, 220), stroke_width=10, stroke_fill=(0, 0, 0, 220))
        shadow = shadow.filter(ImageFilter.GaussianBlur(radius=8))
        img = Image.alpha_composite(img, shadow)
        draw = ImageDraw.Draw(img)
        draw.text((x_pos, y_pos), text, font=font, fill=fill_rgba, stroke_width=8, stroke_fill=stroke_rgba)

    if layout == "top":
        if headline_top:
            draw_headline(headline_top, 114, 96, (255, 250, 238, 255))
        if headline_bottom:
            draw_headline(headline_bottom, 226, 102, (255, 208, 72, 255))
    else:
        if headline_top:
            draw_headline(headline_top, 434, 98, (255, 250, 238, 255))
        if headline_bottom:
            draw_headline(headline_bottom, 548, 102, (255, 208, 72, 255))

    return img.convert("RGB")


def main():
    parser = argparse.ArgumentParser(description="Create a 1280x720 high-contrast YouTube thumbnail.")
    src = parser.add_mutually_exclusive_group(required=True)
    src.add_argument("--image", help="Path to source image (PNG/JPG)")
    src.add_argument("--video", help="Path to source MP4 video")
    parser.add_argument("--timestamp", type=float, default=32.0, help="Timestamp in seconds when using --video")
    parser.add_argument("--top", required=True, help="Top Cantonese headline line (4-9 chars recommended)")
    parser.add_argument("--bottom", required=True, help="Bottom accent headline line (4-9 chars recommended)")
    parser.add_argument("--badge", default="詭頁 · 暗黑格林×第十二夜", help="Top-left series badge text")
    parser.add_argument("--crop-bottom", type=float, default=0.14, help="Fraction of bottom frame to crop (removes subtitle pill)")
    parser.add_argument("--layout", choices=["top", "bottom"], default="top", help="Headline placement ('top' keeps puppets unobstructed)")
    parser.add_argument("--output", required=True, help="Output JPEG path (1280x720)")
    args = parser.parse_args()

    if args.image:
        base = Image.open(args.image).convert("RGB")
    else:
        base = extract_frame(args.video, args.timestamp)

    thumb = build_thumbnail(
        base=base,
        headline_top=args.top,
        headline_bottom=args.bottom,
        badge=args.badge,
        crop_bottom_pct=args.crop_bottom,
        layout=args.layout,
    )
    os.makedirs(os.path.dirname(os.path.abspath(args.output)), exist_ok=True)
    thumb.save(args.output, format="JPEG", quality=92, optimize=True)
    size_kb = os.path.getsize(args.output) / 1024
    print(f"Saved thumbnail: {args.output} (1280x720, {size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
