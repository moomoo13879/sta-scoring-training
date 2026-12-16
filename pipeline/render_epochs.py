"""Renders 30-second epoch images from an anonymised study for the staging drill.

Usage:
  python pipeline/render_epochs.py --rml PATH --edf PATH --slug drill-85069 \
      --title "..." --study-label "..." --key-source "..." --per-stage 8

Outputs:
  pipeline/out/<slug>/epoch-NNNN.png   images (git-ignored; upload with upload_images.py)
  content/practical/<slug>/exercise.json   item list + answer key (derived data only)

Images show signals only: no dates, times of day, names or device details.
"""
from __future__ import annotations

import argparse
import json
import random
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sta_pipeline import deid  # noqa: E402
from sta_pipeline.edf import read_header, read_window  # noqa: E402
from sta_pipeline.rml import EPOCH_SECONDS, read_staging  # noqa: E402

# (EDF label, display name, low Hz, high Hz, scale in µV per channel height)
CHANNELS = [
    ("EEG C3-A2", "C3-A2", 0.3, 35, 75),
    ("EEG C4-A1", "C4-A1", 0.3, 35, 75),
    ("EOG LOC-A2", "LOC", 0.3, 35, 150),
    ("EOG ROC-A1", "ROC", 0.3, 35, 150),
    ("EMG Chin", "Chin EMG", 10, 100, 50),
]
STAGES = ["W", "N1", "N2", "N3", "R"]


def bandpass(x: np.ndarray, rate: float, lo: float, hi: float) -> np.ndarray:
    """Zero-phase FFT band-pass with a 50 Hz notch. Display only, not analysis."""
    if x.size == 0:
        return x
    x = x - np.mean(x)
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(x.size, 1 / rate)
    keep = (f >= lo) & (f <= hi) & ~((f > 49) & (f < 51))
    return np.fft.irfft(spec * keep, n=x.size)


def choose_epochs(labels: list[str | None], usable: list[bool], per_stage: int, seed: int) -> list[int]:
    """Stage-balanced sample of 'clear' epochs: same stage as both neighbours."""
    rng = random.Random(seed)
    chosen: list[int] = []
    for st in STAGES:
        pool = [i for i in range(1, len(labels) - 1)
                if usable[i] and labels[i] == st and labels[i - 1] == st and labels[i + 1] == st]
        chosen += rng.sample(pool, min(per_stage, len(pool)))
    rng.shuffle(chosen)  # interleave stages
    return chosen


def render(edf_path: Path, header, epoch: int, out: Path) -> None:
    start = epoch * EPOCH_SECONDS
    fig, axes = plt.subplots(len(CHANNELS), 1, figsize=(12, 6.5), sharex=True, dpi=110)
    for ax, (label, name, lo, hi, scale) in zip(axes, CHANNELS):
        i = header.index(label)
        rate = header.rate(i)
        x = bandpass(read_window(edf_path, header, i, start, EPOCH_SECONDS), rate, lo, hi)
        t = np.arange(x.size) / rate
        ax.plot(t, x, linewidth=0.6, color="black")
        ax.set_ylim(-scale, scale)
        ax.set_yticks([])
        ax.set_ylabel(f"{name}\n±{scale} µV", rotation=0, ha="right", va="center", fontsize=9)
        ax.set_xlim(0, EPOCH_SECONDS)
        ax.set_xticks(range(0, EPOCH_SECONDS + 1, 1), minor=True)
        ax.set_xticks(range(0, EPOCH_SECONDS + 1, 5))
        ax.grid(which="both", axis="x", color="#dddddd", linewidth=0.5)
        for s in ("top", "right", "left"):
            ax.spines[s].set_visible(False)
    axes[-1].set_xlabel("seconds into this 30 s epoch")
    fig.tight_layout()
    fig.savefig(out, format="png")
    plt.close(fig)


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--rml", type=Path, required=True)
    p.add_argument("--edf", type=Path, required=True)
    p.add_argument("--slug", required=True)
    p.add_argument("--title", required=True)
    p.add_argument("--study-label", required=True)
    p.add_argument("--key-source", required=True)
    p.add_argument("--status", default="draft", choices=["draft", "under_review", "published"])
    p.add_argument("--per-stage", type=int, default=8)
    p.add_argument("--seed", type=int, default=85069)
    p.add_argument("--images-out", type=Path, default=Path("pipeline/out"))
    p.add_argument("--content-out", type=Path, default=Path("content/practical"))
    a = p.parse_args()

    staging = read_staging(a.rml)
    header = read_header(a.edf)
    problems = deid.check(header, staging)
    if problems:
        print("STOPPED: de-identification check failed:", *problems, sep="\n  - ", file=sys.stderr)
        return 2

    labels = staging.epochs()
    usable = [staging.in_lights_period(i) for i in range(len(labels))]
    epochs = choose_epochs(labels, usable, a.per_stage, a.seed)
    img_dir = a.images_out / a.slug
    img_dir.mkdir(parents=True, exist_ok=True)
    items = []
    for n, e in enumerate(epochs, 1):
        name = f"item-{n:03d}.png"  # item numbers, not epoch numbers, so position in the night is not a clue
        render(a.edf, header, e, img_dir / name)
        items.append({"image": name, "epoch": e, "answer": labels[e]})
        print(f"rendered {name} (epoch {e + 1}, {labels[e]})")

    exercise = {
        "slug": a.slug,
        "title": a.title,
        "kind": "epoch_drill",
        "status": a.status,
        "synthetic": False,
        "description": f"Stage {len(items)} single epochs from {a.study_label}, mixed so that similar stages are practised side by side.",
        "instructions": [
            "Look at each 30-second epoch and choose the stage you would score.",
            "Signals shown: C3-A2, C4-A1, left and right EOG, chin EMG. Display filters 0.3 to 35 Hz (EEG, EOG) and 10 to 100 Hz (EMG), 50 Hz notch.",
            "Submit at the end to see which epochs you missed and why.",
        ],
        "studyLabel": a.study_label,
        "keySource": a.key_source,
        "passAgreementPercent": 80,
        "items": items,
    }
    out = a.content_out / a.slug
    out.mkdir(parents=True, exist_ok=True)
    (out / "exercise.json").write_text(json.dumps(exercise, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out / 'exercise.json'} and {len(items)} images in {img_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
