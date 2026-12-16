# Adding a training study

Do this on a secure STA computer. Raw files must not go into the repository folder.

1. In Sleepware G3: `File > Export > to Anonymous Study`. Keep the `.rml` and EDF in STA secure storage.
2. Set up Python once: `python3 -m venv .venv && .venv/bin/pip install -r pipeline/requirements.txt`.
3. Build the whole-night answer key:
   ```bash
   .venv/bin/python pipeline/build_exercise.py --rml /secure/path/study.rml --edf /secure/path/study.edf \
     --slug staging-12345 --title "Stage study 12345" --study-label "training study 12345" \
     --key-source "Concordance consensus of 3 scorers" --status draft
   ```
   The script stops if the files do not look anonymised. Check the printed sleep time and REM against the G3 report.
4. Render the drill images: `pipeline/render_epochs.py` with the same arguments plus `--slug drill-12345 --per-stage 8`. Look at a few images in `pipeline/out/` (git-ignored) before going further.
5. Upload the images: `SUPABASE_URL=... SUPABASE_SECRET_KEY=... .venv/bin/python pipeline/upload_images.py --slug drill-12345`.
6. Commit only the two `content/practical/*/exercise.json` files on a branch, then open a pull request. `npm test` and `npm run check:raw` must pass. Set the status to `published` when reviewed.
