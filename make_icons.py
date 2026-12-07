"""Generate PWA icons for jami-sahih-pwa using Pillow only."""
from pathlib import Path
from PIL import Image, ImageDraw
import math

OUT = Path(__file__).resolve().parent / "icons"
OUT.mkdir(exist_ok=True)

GREEN = "#0c4f43"
GREEN_DARK = "#073a31"
GOLD = "#d9b25c"
GOLD_LIGHT = "#f0d79b"
CREAM = "#f7f1e3"


def star(d, cx, cy, r, points=8, color=GOLD):
    pts = []
    for i in range(points * 2):
        angle = -math.pi / 2 + i * math.pi / points
        rad = r if i % 2 == 0 else r * 0.42
        pts.append((cx + rad * math.cos(angle), cy + rad * math.sin(angle)))
    d.polygon(pts, fill=color)


def make(size, maskable=False, name=None):
    scale = 4
    S = size * scale
    img = Image.new("RGB", (S, S), GREEN)
    d = ImageDraw.Draw(img)

    # Background with subtle vertical depth
    for y in range(S):
        t = y / S
        r = int(12 * (1 - t) + 7 * t)
        g = int(79 * (1 - t) + 58 * t)
        b = int(67 * (1 - t) + 49 * t)
        d.line([(0, y), (S, y)], fill=(r, g, b))

    # Inner panel
    pad = S * (0.19 if maskable else 0.085)
    d.rounded_rectangle(
        (pad, pad, S - pad, S - pad),
        radius=S * 0.11,
        fill=GREEN,
        outline=GOLD,
        width=max(2, int(S * 0.008)),
    )
    d.rounded_rectangle(
        (pad * 1.12, pad * 1.12, S - pad * 1.12, S - pad * 1.12),
        radius=S * 0.095,
        outline=(217, 178, 92, 90),
        width=max(1, int(S * 0.003)),
    )

    cx = S / 2
    base = S * 0.69

    # Dome / mihrab arch
    arch_w = S * 0.34
    arch_h = S * 0.42
    arch_top = S * 0.255
    arch_bottom = arch_top + arch_h
    d.arc(
        (cx - arch_w / 2, arch_top, cx + arch_w / 2, arch_top + arch_w),
        180,
        360,
        fill=GOLD,
        width=max(2, int(S * 0.009)),
    )
    d.line(
        [(cx - arch_w / 2, arch_top + arch_w / 2), (cx - arch_w / 2, arch_bottom)],
        fill=GOLD,
        width=max(2, int(S * 0.009)),
    )
    d.line(
        [(cx + arch_w / 2, arch_top + arch_w / 2), (cx + arch_w / 2, arch_bottom)],
        fill=GOLD,
        width=max(2, int(S * 0.009)),
    )
    d.line(
        [(cx - arch_w / 2, arch_bottom), (cx + arch_w / 2, arch_bottom)],
        fill=GOLD,
        width=max(2, int(S * 0.009)),
    )

    # Open book inside the arch
    book_y = S * 0.44
    spread = S * 0.135
    lift = S * 0.048
    d.polygon(
        [(cx - spread, book_y), (cx - S * 0.012, book_y - lift),
         (cx - S * 0.012, book_y + S * 0.115), (cx - spread, book_y + S * 0.145)],
        fill=CREAM,
    )
    d.polygon(
        [(cx + spread, book_y), (cx + S * 0.012, book_y - lift),
         (cx + S * 0.012, book_y + S * 0.115), (cx + spread, book_y + S * 0.145)],
        fill=CREAM,
    )
    d.line(
        [(cx, book_y - lift), (cx, book_y + S * 0.12)],
        fill=GOLD,
        width=max(2, int(S * 0.007)),
    )
    # Page lines
    ink = (12, 79, 67)
    lw = max(1, int(S * 0.005))
    for i in range(3):
        y = book_y + S * 0.012 + i * S * 0.032
        d.line([(cx - spread + S * 0.022, y), (cx - S * 0.028, y + lift * 0.4)], fill=ink, width=lw)
        d.line([(cx + S * 0.028, y + lift * 0.4), (cx + spread - S * 0.022, y)], fill=ink, width=lw)

    # Eight-point star above the book
    star(d, cx, S * 0.225, S * 0.048, 8, GOLD)
    star(d, cx, S * 0.225, S * 0.026, 8, GREEN)

    # Base line
    d.line(
        [(cx - S * 0.25, base), (cx + S * 0.25, base)],
        fill=GOLD,
        width=max(2, int(S * 0.007)),
    )
    for dx in (-0.22, 0.0, 0.22):
        d.ellipse(
            (cx + S * dx - S * 0.012, base - S * 0.012,
             cx + S * dx + S * 0.012, base + S * 0.012),
            fill=GOLD_LIGHT,
        )

    img = img.resize((size, size), Image.LANCZOS)
    if name is None:
        name = "favicon-32.png" if size == 32 else f"icon-{size}.png"
    img.save(OUT / name, optimize=True)
    print("wrote", OUT / name)


for s in (32, 180, 192, 512):
    make(s)
for s in (192, 512):
    make(s, maskable=True, name=f"icon-maskable-{s}.png")
