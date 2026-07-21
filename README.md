# SquintReader

**Reveal the hidden text inside blur-illusion and hybrid images — the message that both human eyes and AI vision models read wrong.**

Some images are crafted so the sharp, fine detail spells one thing while the blurry, low-frequency shape hides another. Read them normally and you (and most OCR engines, chatbots, and vision models) get the decoy. SquintReader applies a low-pass filter — exactly what your eyes do when you squint or step back — so the hidden message snaps into focus.

![SquintReader reveals hidden text in a hybrid image](examples/basayim-apoya.png)

> The image above reads `APOPICA / POPIC` up close, but squint and it says **`BASAYIM / APOYA`**. SquintReader recovers the hidden reading automatically.

---

## Why this exists

Blur-illusion / hybrid images defeat OCR and multimodal AI because those systems lock onto the high-frequency outlines. The genuine message lives in the low spatial frequencies. SquintReader turns that hidden layer into a clean, high-contrast image that **any** human, OCR engine, or vision model can read — no special training, no model, just signal processing.

Keywords: read blurry hidden text, squint to read image, hybrid image decoder, optical illusion text reader, low-pass filter OCR, reveal hidden message in picture.

## Features

- **One-function core** — `reveal()` turns an illusion into a readable image.
- **Command line** — decode a file or generate a montage of squint strengths in one call.
- **Zero-install browser UI** — drag, drop, and slide to reveal; everything runs locally, images never leave the device.
- **Optical OCR** — extract the recovered text with Tesseract.
- **Read aloud** — the browser UI speaks the recovered text through the built-in Web Speech engine: free, no API key, no server.
- **AI-assistant skill** — ships as a Claude skill so an assistant can decode these images on request.

Most existing tools *generate* hidden-text (hybrid) images. SquintReader goes the other way: it *decodes* them, in the browser, from the command line, and inside an AI assistant.

## Install

```bash
pip install squint-reader
```

From source:

```bash
git clone https://github.com/oguzhan18/squint-reader-skill
cd squint-reader-skill
pip install -e .
```

Optional OCR support (also needs the system `tesseract` binary):

```bash
pip install "squint-reader[ocr]"
```

## Command line

```bash
squintreader illusion.png                      # montage of squint strengths -> illusion_revealed.png
squintreader illusion.png -s 0.12 -o out.png   # single reveal at a chosen strength
squintreader illusion.png --ocr                # also print the recovered text
squintreader illusion.png --invert             # for light text on a dark field
```

`--scale` (`-s`) controls how hard to squint: smaller values remove more detail. Omit it to get a montage across five strengths and pick the clearest by eye.

## Python API

```python
from squintreader import open_image, reveal, extract_text

image = open_image("illusion.png")
revealed = reveal(image, scale=0.12, contrast=1.6)
revealed.save("revealed.png")

print(extract_text(revealed))
```

## Browser UI

Open `web/index.html` in any browser — no server, no build step. Drop an image (or paste one), then drag **Squint strength** until the hidden words appear. Click **Download revealed** to save the readable version, **Read text** to OCR it, or **Listen** to hear it spoken by the browser's built-in voice. Deploy the `web/` folder to Vercel or GitHub Pages for a public tool.

## How it works

1. Downscale the image with area averaging. This is a low-pass filter: fine outlines average out, bold low-frequency shapes survive.
2. Upscale back for viewing, then boost contrast.
3. The surviving shapes are the hidden message — now legible to people, OCR, and vision models alike.

The reveal is deterministic and lossless in intent: it does not invent text, it discards the high-frequency decoy so the real signal dominates.

## For AI assistants

This repository doubles as a Claude Code plugin marketplace. Install the decoding skill directly:

```bash
/plugin marketplace add oguzhan18/squint-reader-skill
/plugin install squint-reader@squint-reader-skill
```

The skill lives at `plugins/squint-reader/skills/squint-reader/SKILL.md`. It instructs the assistant to downscale-then-upscale a suspicious image (or call this package) instead of reading the misleading sharp version. The same recipe works for any vision system.

## License

MIT ©  <a href="https://github.com/oguzhan18" target="_blank">Oğuzhan ÇART</a>