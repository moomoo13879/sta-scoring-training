"""Builds a G3-comparison exercise (answer key) from an anonymised G3 .rml.

Usage:
  python pipeline/build_exercise.py --rml PATH --edf PATH --slug staging-85069 \
      --title "..." --study-label "..." --key-source "..." --out content/practical

Writes content/practical/<slug>/exercise.json containing ONLY derived data:
one stage label per 30 s epoch ("-" outside lights off..lights on). No dates,
names or signal data are written. Raw files stay where they are.
"""
from __future__ import annotations

import argparse
import json
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sta_pipeline import deid  # noqa: E402
from sta_pipeline.edf import read_header  # noqa: E402
from sta_pipeline.rml import EPOCH_SECONDS, read_staging  # noqa: E402


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--rml", type=Path, required=True)
    p.add_argument("--edf", type=Path, required=True)
    p.add_argument("--slug", required=True)
    p.add_argument("--title", required=True)
    p.add_argument("--study-label", required=True)
    p.add_argument("--key-source", required=True)
    p.add_argument("--status", default="draft", choices=["draft", "under_review", "published"])
    p.add_argument("--pass-agreement", type=float, default=80)
    p.add_argument("--out", type=Path, default=Path("content/practical"))
    a = p.parse_args()

    staging = read_staging(a.rml)
    edf = read_header(a.edf)
    problems = deid.check(edf, staging)
    if problems:
        print("STOPPED: de-identification check failed:", *problems, sep="\n  - ", file=sys.stderr)
        return 2

    epochs = staging.epochs()
    key = [(e if e is not None and staging.in_lights_period(i) else "-") for i, e in enumerate(epochs)]
    counts = Counter(k for k in key if k != "-")
    sleep = sum(v for s, v in counts.items() if s != "W")
    print(f"Epochs: {len(key)} total, {sum(counts.values())} in lights-off period")
    print(f"Stage epochs: {dict(sorted(counts.items()))}")
    print(f"Total sleep time: {sleep * EPOCH_SECONDS / 3600:.2f} h; REM {counts.get('R', 0) * EPOCH_SECONDS / 60:.0f} min")

    exercise = {
        "slug": a.slug,
        "title": a.title,
        "kind": "g3_compare",
        "status": a.status,
        "synthetic": False,
        "description": f"Stage the whole of {a.study_label} in Sleepware G3, then compare your staging with the answer key.",
        "instructions": [
            f"Open {a.study_label} in Sleepware G3 (your trainer will tell you where to find the training copy).",
            "Clear any existing staging, then stage every epoch between lights off and lights on.",
            "Save the study, then choose the saved .rml file below.",
        ],
        "studyLabel": a.study_label,
        "epochCount": len(key),
        "passAgreementPercent": a.pass_agreement,
        "keySource": a.key_source,
        "key": key,
        "ambiguous": [],
    }
    out = a.out / a.slug
    out.mkdir(parents=True, exist_ok=True)
    (out / "exercise.json").write_text(json.dumps(exercise, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out / 'exercise.json'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
