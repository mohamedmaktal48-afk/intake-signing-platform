#!/usr/bin/env python3
"""
extract_fields.py — find the coordinates you need for FILL_MAP.

The signing app stamps a signature image and a few text values onto your PDFs at
fixed coordinates (see apps-script/Index.html -> FILL_MAP). This script prints, for
every page of every PDF you pass it, the text lines plus their coordinates already
converted to pdf-lib's coordinate system (origin BOTTOM-LEFT, y up, units = points,
pages 0-indexed) — the exact system FILL_MAP uses.

Use it to locate the blank "Signature: ____", "Date: ____", "Name: ____", etc. lines,
then copy the x / y into FILL_MAP and nudge as needed (a few points either way).

Usage:
    pip install pdfplumber
    python tools/extract_fields.py "templates/Consent Form.pdf" "templates/Intake Form.pdf"
    # or filter to likely fields only:
    python tools/extract_fields.py --filter "templates/*.pdf"

Tips for FILL_MAP:
  * sigs:  {p, x, y, w, h}  — bottom-left of the signature image; w/h are a box it's
           scaled to fit (keeping aspect ratio). ~150 x 28 works for most lines.
  * texts: {p, x, y, f}     — baseline of the text; f = name|first|last|dob|date.
  * Put x a few points to the RIGHT of the label's end (onto the blank), and y at the
    label's baseline. For "caption-below-the-line" layouts, set y a bit ABOVE the caption.
  * Only map CLIENT signature lines. Leave staff/witness/guardian/representative lines
    unmapped so they stay blank.
"""
import sys, re, glob

try:
    import pdfplumber
except ImportError:
    sys.exit("Install pdfplumber first:  pip install pdfplumber")

FIELDISH = re.compile(r"sign|date|name|birth|dob|initial|print|guardian|patient|client|witness|_{3,}", re.I)


def run(paths, only_fieldish):
    files = []
    for p in paths:
        files.extend(glob.glob(p))
    if not files:
        sys.exit("No PDFs matched.")
    for fn in files:
        print("=" * 88)
        print(fn)
        with pdfplumber.open(fn) as pdf:
            for pi, page in enumerate(pdf.pages):
                H = page.height
                # group words into visual lines by their top coordinate
                lines = {}
                for w in page.extract_words(use_text_flow=False):
                    lines.setdefault(round(w["top"]), []).append(w)
                for top in sorted(lines):
                    ws = sorted(lines[top], key=lambda x: x["x0"])
                    text = " ".join(x["text"] for x in ws)
                    if only_fieldish and not FIELDISH.search(text):
                        continue
                    x0 = round(min(x["x0"] for x in ws))
                    ybase = round(H - max(x["bottom"] for x in ws))   # pdf-lib baseline y
                    print(f"  p{pi}  x={x0:<4} y={ybase:<4} | {text[:90]}")


if __name__ == "__main__":
    args = sys.argv[1:]
    only = "--filter" in args
    paths = [a for a in args if not a.startswith("--")]
    if not paths:
        sys.exit(__doc__)
    run(paths, only)
