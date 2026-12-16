"""Uploads rendered epoch images to the private Supabase Storage bucket.

Usage (from the repository root, with the target project's details):
  SUPABASE_URL=https://xxxx.supabase.co SUPABASE_SECRET_KEY=sb_secret_... \
      python pipeline/upload_images.py --slug drill-85069

Reads pipeline/out/<slug>/*.png and uploads them to epoch-images/<slug>/.
The secret key is read from the environment only; never put it in a file in the repo.
"""
from __future__ import annotations

import argparse
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--slug", required=True)
    p.add_argument("--images", type=Path, default=Path("pipeline/out"))
    a = p.parse_args()
    url = os.environ.get("SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("SUPABASE_SECRET_KEY", "")
    if not url or not key:
        print("Set SUPABASE_URL and SUPABASE_SECRET_KEY in the environment.", file=sys.stderr)
        return 2
    files = sorted((a.images / a.slug).glob("*.png"))
    if not files:
        print(f"No images in {a.images / a.slug}", file=sys.stderr)
        return 2
    for f in files:
        req = urllib.request.Request(
            f"{url}/storage/v1/object/epoch-images/{a.slug}/{f.name}",
            data=f.read_bytes(),
            method="POST",
            headers={"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "image/png", "x-upsert": "true"},
        )
        try:
            with urllib.request.urlopen(req) as r:
                r.read()
        except urllib.error.HTTPError as e:
            print(f"FAILED {f.name}: {e.code} {e.read().decode(errors='replace')[:200]}", file=sys.stderr)
            return 1
        print(f"uploaded {f.name}")
    print(f"{len(files)} images uploaded to epoch-images/{a.slug}/")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
