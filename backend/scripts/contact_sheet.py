"""Contact sheets of a rendered video, so an agent can check it without watching it.

Writes sheet_NN.jpg (2 rows x 8 thumbnails, one every --every seconds, timestamp in yellow)
into OUT_DIR and prints where hard cuts happen. Needs OpenCV, which the backend venv does not
have; run it with the system Python:

    python -I backend/scripts/contact_sheet.py outputs/<jobId>.mp4 <out_dir> [--every 1.5]
"""

from __future__ import annotations

import argparse
from pathlib import Path

import cv2
import numpy as np

PER_ROW = 8
CUT_THRESHOLD = 0.35  # Bhattacharyya distance between consecutive HSV histograms


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("video", type=Path)
    parser.add_argument("out_dir", type=Path)
    parser.add_argument("--every", type=float, default=1.5, help="seconds between thumbnails")
    args = parser.parse_args()
    args.out_dir.mkdir(parents=True, exist_ok=True)

    cap = cv2.VideoCapture(str(args.video))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    step = max(1, int(fps * args.every))
    thumbs, cuts, prev, i = [], [], None, 0
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        small = cv2.cvtColor(cv2.resize(frame, (90, 160)), cv2.COLOR_BGR2HSV)
        hist = cv2.calcHist([small], [0, 1], None, [16, 16], [0, 180, 0, 256])
        cv2.normalize(hist, hist)
        if prev is not None and cv2.compareHist(prev, hist, cv2.HISTCMP_BHATTACHARYYA) > CUT_THRESHOLD:
            cuts.append(round(i / fps, 2))
        prev = hist
        if i % step == 0:
            thumb = cv2.resize(frame, (270, 480))
            cv2.putText(thumb, f"{i / fps:.1f}s", (8, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (0, 255, 255), 2)
            thumbs.append(thumb)
        i += 1
    if not thumbs:
        raise SystemExit(f"could not read frames from {args.video}")

    per_sheet = PER_ROW * 2
    for s in range(0, len(thumbs), per_sheet):
        chunk = thumbs[s : s + per_sheet]
        chunk += [np.zeros_like(thumbs[0])] * (per_sheet - len(chunk))
        sheet = np.vstack([np.hstack(chunk[:PER_ROW]), np.hstack(chunk[PER_ROW:])])
        cv2.imwrite(str(args.out_dir / f"sheet_{s // per_sheet:02d}.jpg"), sheet)
    print(f"{i} frames at {fps:g} fps = {i / fps:.1f}s; {len(thumbs)} thumbnails in {args.out_dir}")
    print("cuts at:", cuts)


if __name__ == "__main__":
    main()
