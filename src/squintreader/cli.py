from __future__ import annotations

import argparse
from pathlib import Path

from . import core


def build_parser():
    parser = argparse.ArgumentParser(
        prog="squintreader",
        description="Reveal the hidden text in blur-illusion (hybrid) images.",
    )
    parser.add_argument("input", type=Path, help="path to the illusion image")
    parser.add_argument("-o", "--output", type=Path, default=None, help="where to save the revealed image")
    parser.add_argument("-s", "--scale", type=float, default=None, help="low-pass scale, e.g. 0.12 (smaller squints harder)")
    parser.add_argument("--contrast", type=float, default=1.6, help="contrast boost applied after low-pass")
    parser.add_argument("--invert", action="store_true", help="invert tones for light-on-dark sources")
    parser.add_argument("--no-gray", dest="grayscale", action="store_false", help="keep original colors")
    parser.add_argument("--montage", action="store_true", help="render several squint strengths in one sheet")
    parser.add_argument("--ocr", action="store_true", help="also extract text via Tesseract when available")
    return parser


def main(argv=None):
    args = build_parser().parse_args(argv)
    image = core.open_image(args.input)

    if args.montage or args.scale is None:
        result = core.montage(image, contrast=args.contrast, grayscale=args.grayscale, invert=args.invert)
    else:
        result = core.reveal(image, args.scale, args.contrast, args.grayscale, args.invert)

    output = args.output or args.input.with_name(f"{args.input.stem}_revealed.png")
    result.save(output)
    print(f"revealed -> {output}")

    if args.ocr:
        target = core.reveal(image, args.scale or core.DEFAULT_SCALE, args.contrast, args.grayscale, args.invert)
        text = core.extract_text(target)
        if text:
            print("text:")
            print(text)
        else:
            print("text: none (install the 'ocr' extra and the tesseract binary to enable)")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
