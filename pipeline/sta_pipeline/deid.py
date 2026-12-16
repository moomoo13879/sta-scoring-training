"""De-identification checks run before anything is produced from a study.

These are safety nets, not a substitute for exporting with G3's
"Export > to Anonymous Study" and a person checking the first outputs.
"""
from __future__ import annotations

import re

from .edf import EdfHeader
from .rml import StudyStaging

# EDF+ anonymised patient field: "X", or "<code> <sex> <birthdate> <name>" with
# placeholder values. Anything that looks like a real name or birthdate fails.
_ANON_PATIENT = re.compile(r"^(X|X [MFX] (X|01-JAN-1970) X( X)?)$", re.IGNORECASE)


def check(edf: EdfHeader, staging: StudyStaging) -> list[str]:
    problems: list[str] = []
    if not _ANON_PATIENT.match(edf.patient.strip()):
        problems.append(f"EDF patient field is not anonymised: {edf.patient[:20]!r}...")
    if not staging.anonymous:
        problems.append('.rml is not marked Anonymous="true"; export with G3 "to Anonymous Study".')
    return problems
