from __future__ import annotations

from PIL import Image, ImageDraw, ImageEnhance, ImageFont, ImageOps

DEFAULT_SCALES = (0.28, 0.20, 0.14, 0.09, 0.06)
DEFAULT_SCALE = 0.12


def open_image(path):
    return Image.open(path)


def reveal(image, scale=DEFAULT_SCALE, contrast=1.6, grayscale=True, invert=False):
    image = image.convert("RGB")
    width, height = image.size
    small_width = max(16, round(width * scale))
    small_height = max(9, round(height * scale))
    low_pass = image.resize((small_width, small_height), Image.BOX)
    revealed = low_pass.resize((width, height), Image.BICUBIC)
    if grayscale:
        revealed = ImageOps.grayscale(revealed).convert("RGB")
    if contrast and contrast != 1.0:
        revealed = ImageEnhance.Contrast(revealed).enhance(contrast)
    if invert:
        revealed = ImageOps.invert(revealed)
    return revealed


def _load_font(size):
    for name in ("DejaVuSans-Bold.ttf", "DejaVuSans.ttf", "Arial.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def montage(image, scales=DEFAULT_SCALES, contrast=1.6, grayscale=True, invert=False, gap=18):
    panels = [(scale, reveal(image, scale, contrast, grayscale, invert)) for scale in scales]
    panel_width = max(panel.size[0] for _, panel in panels)
    label_height = 30
    font = _load_font(20)
    total_height = gap + sum(panel.size[1] + label_height + gap for _, panel in panels)
    sheet = Image.new("RGB", (panel_width + gap * 2, total_height), (250, 250, 250))
    draw = ImageDraw.Draw(sheet)
    cursor_y = gap
    for scale, panel in panels:
        draw.text((gap, cursor_y), f"squint x{round(1 / scale)}  ·  scale {scale:.2f}", fill=(20, 20, 20), font=font)
        cursor_y += label_height
        sheet.paste(panel, (gap, cursor_y))
        cursor_y += panel.size[1] + gap
    return sheet


def extract_text(image):
    try:
        import pytesseract
    except ImportError:
        return None
    try:
        text = pytesseract.image_to_string(image)
    except Exception:
        return None
    text = text.strip()
    return text or None
