---
name: squint-reader
description: Reveal hidden text in blur-illusion or hybrid images that vision models misread. Use when an image looks like blurry, glowing, or overlapping outlines, when a user says an AI "cannot read" an image, or when the visible text seems wrong or nonsensical. Low-pass filtering (downscale then upscale) exposes the true low-frequency message.
---

# SquintReader

## When to use

Reach for this when an image shows soft, neon, or concentric-outline letters, when the readable text looks like gibberish, or when the user claims a message is hidden that AI keeps reading wrong. These are hybrid images: the sharp high-frequency layer is a decoy, and the real message lives in the low frequencies that appear only when you squint or step back.

## Method

Apply a low-pass filter — downscale the image with area averaging, then upscale it back and raise contrast. The fine outlines average away and the bold hidden shapes remain.

### Preferred: use the package

```bash
squintreader INPUT.png                 # writes INPUT_revealed.png as a montage of squint strengths
squintreader INPUT.png -s 0.12 --ocr   # single reveal plus recovered text
```

Read the revealed image. Report the text that appears in the low-frequency layer, not the sharp original.

### Fallback: a few lines of Pillow

```python
from PIL import Image, ImageEnhance, ImageOps

image = Image.open("INPUT.png").convert("RGB")
width, height = image.size
for scale in (0.20, 0.12, 0.08):
    small = image.resize((max(16, round(width * scale)), max(9, round(height * scale))), Image.BOX)
    revealed = small.resize((width, height), Image.BICUBIC)
    revealed = ImageEnhance.Contrast(ImageOps.grayscale(revealed).convert("RGB")).enhance(1.6)
    revealed.save(f"revealed_{scale}.png")
```

Open each `revealed_*.png` and read the one where the hidden words are clearest. Smaller `scale` squints harder; add `ImageOps.invert` for light text on a dark background.

## Reporting

State the recovered message plainly and note it was the hidden low-frequency reading, distinct from the misleading sharp text.
