#!/usr/bin/env python3
"""공유 카드(og.png 1200×630)와 아이콘을 만든다.

화면(index.html)과 같은 팔레트·문구를 쓰고, 외부 이미지 없이 Pillow 로만 그린다.
실행: python scripts/make_og.py
"""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
ASSETS.mkdir(exist_ok=True)

FONT_SANS = [
    "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf",
    "/usr/share/fonts/truetype/nanum/NanumGothic.ttf",
]
FONT_SERIF = [
    "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf",
    "/usr/share/fonts/truetype/nanum/NanumMyeongjo.ttf",
]

PAPER = (251, 248, 241)
PAPER2 = (244, 239, 228)
CARD = (255, 253, 248)
INK = (23, 21, 15)
INK2 = (59, 54, 44)
MUT = (91, 85, 72)
FAINT = (138, 131, 117)
RULE = (217, 209, 190)
SEAL = (163, 46, 34)
BLUE = (31, 78, 140)
OK = (44, 106, 79)


def _font(paths: list[str], size: int) -> ImageFont.FreeTypeFont:
    for p in paths:
        if pathlib.Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                continue
    return ImageFont.load_default()


def sans(size: int) -> ImageFont.FreeTypeFont:
    return _font(FONT_SANS, size)


def serif(size: int) -> ImageFont.FreeTypeFont:
    return _font(FONT_SERIF, size)


def rounded(d: ImageDraw.ImageDraw, box, r: int, fill, outline=None, width: int = 1) -> None:
    d.rounded_rectangle(box, radius=r, fill=fill, outline=outline, width=width)


def make_og(path: pathlib.Path) -> None:
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)

    # 종이 결
    for y in range(0, H, 6):
        d.line([(0, y), (W, y)], fill=(246, 241, 231), width=1)

    # 왼쪽 교정 띠
    d.rectangle([0, 0, 9, H], fill=SEAL)

    # 배지 + 이름
    rounded(d, (64, 54, 108, 98), 6, SEAL)
    d.text((86, 61), "R", font=serif(30), fill=(255, 250, 244), anchor="ma")
    d.text((124, 58), "Redline", font=serif(30), fill=INK)
    d.text((126, 96), "개인정보 처리방침 신·구 대조", font=sans(18), fill=MUT)

    # 제목
    d.text((64, 158), "두 판을 겹쳐,", font=serif(62), fill=INK)
    d.text((64, 232), "바뀐 문장만 남깁니다", font=serif(62), fill=SEAL)

    d.text((66, 326), "조문을 맞추고, 조문 안에서 문장을 맞춰 바뀐 곳만 표시합니다", font=sans(23), fill=INK2)
    d.text((66, 362), "법정 필수 기재사항 15항 점검 · 인쇄용 대조표 · 문서는 브라우저를 떠나지 않음", font=sans(23), fill=MUT)

    # 통계 카드
    stats = [("조 → 문장", "2단계 대조", INK, "제N조"), ("15항", "기재사항 점검", OK, "법령"), ("0 전송", "서버 없음", BLUE, "local")]
    x = 64
    for big, small, color, tag in stats:
        rounded(d, (x, 424, x + 250, 540), 8, CARD, RULE, 2)
        d.text((x + 22, 444), tag, font=sans(15), fill=FAINT)
        d.text((x + 22, 470), big, font=serif(34), fill=color)
        d.text((x + 22, 512), small, font=sans(18), fill=MUT)
        x += 268

    # 오른쪽: 대조표 모티프
    bx0, by0, bx1, by1 = 860, 170, 1136, 392
    rounded(d, (bx0, by0, bx1, by1), 8, CARD, RULE, 2)
    d.line([(bx0 + 138, by0 + 10), (bx0 + 138, by1 - 10)], fill=RULE, width=1)
    d.text((bx0 + 22, by0 + 18), "개정 전", font=sans(15), fill=BLUE)
    d.text((bx0 + 160, by0 + 18), "개정 후", font=sans(15), fill=SEAL)
    lines_old = [96, 96, 74, 96, 60, 96, 48]
    lines_new = [96, 96, 74, 96, 82, 96, 96]
    for i, (w_old, w_new) in enumerate(zip(lines_old, lines_new)):
        y = by0 + 52 + i * 22
        d.rounded_rectangle([bx0 + 22, y, bx0 + 22 + w_old, y + 7], 3, (226, 220, 206))
        d.rounded_rectangle([bx0 + 160, y, bx0 + 160 + w_new, y + 7], 3, (226, 220, 206))
        if i == 4:
            d.rounded_rectangle([bx0 + 160, y, bx0 + 160 + w_new, y + 7], 3, SEAL)
        if i == 4:
            d.rounded_rectangle([bx0 + 22, y, bx0 + 22 + w_old, y + 7], 3, BLUE)
    d.text((bx0 + 22, by1 - 30), "변경 2 · 신설 1 · 삭제 0", font=sans(15), fill=MUT)

    d.text((64, 574), "MIT License · 외부 CDN 0 · 정적 페이지", font=sans(18), fill=FAINT)
    d.text((1136, 574), "changgi.github.io/privacy-policy-redline", font=sans(18), fill=MUT, anchor="ra")

    img.save(path, "PNG", optimize=True)


def make_icons() -> None:
    for size, name in ((180, "apple-touch-icon.png"), (32, "favicon-32.png")):
        img = Image.new("RGB", (size, size), SEAL)
        d = ImageDraw.Draw(img)
        pad = max(1, size // 14)
        d.rounded_rectangle(
            [pad, pad, size - pad - 1, size - pad - 1],
            radius=max(2, size // 8),
            outline=(246, 226, 220),
            width=max(1, size // 40),
        )
        d.text((size / 2, size * 0.54), "R", font=serif(int(size * 0.6)), fill=(255, 250, 244), anchor="mm")
        img.save(ASSETS / name, "PNG", optimize=True)


if __name__ == "__main__":
    make_og(ROOT / "og.png")
    make_icons()
    print("og.png", (ROOT / "og.png").stat().st_size // 1024, "KB")
    print("icons ok")
