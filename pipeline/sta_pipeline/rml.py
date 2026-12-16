"""Reads staging and timing from a Sleepware G3 .rml file (XML).

Mirrors src/features/practical/rml.ts so the website and the pipeline agree
on how G3 stage transitions become 30-second epochs.
"""
from __future__ import annotations

import math
import xml.etree.ElementTree as ET
from dataclasses import dataclass
from pathlib import Path

EPOCH_SECONDS = 30
NS = {"ps": "http://www.respironics.com/PatientStudy.xsd"}
G3_STAGE_MAP = {"Wake": "W", "NonREM1": "N1", "NonREM2": "N2", "NonREM3": "N3", "NonREM4": "N3", "REM": "R", "NotScored": None}


@dataclass
class StudyStaging:
    anonymous: bool
    duration_s: float
    lights_off_s: float | None
    lights_on_s: float | None
    transitions: list[tuple[float, str | None]]

    @property
    def epoch_count(self) -> int:
        return math.ceil(self.duration_s / EPOCH_SECONDS)

    def epochs(self) -> list[str | None]:
        out: list[str | None] = []
        t, current = 0, None
        for i in range(self.epoch_count):
            start = i * EPOCH_SECONDS
            while t < len(self.transitions) and self.transitions[t][0] <= start + 1e-6:
                current = self.transitions[t][1]
                t += 1
            out.append(current)
        return out

    def in_lights_period(self, epoch: int) -> bool:
        """Epoch lies wholly between lights off and lights on (if recorded)."""
        start, end = epoch * EPOCH_SECONDS, (epoch + 1) * EPOCH_SECONDS
        if self.lights_off_s is not None and start < self.lights_off_s:
            return False
        if self.lights_on_s is not None and end > self.lights_on_s:
            return False
        return True


def _strip_ns(root: ET.Element) -> None:
    for el in root.iter():
        if isinstance(el.tag, str) and "}" in el.tag:
            el.tag = el.tag.split("}", 1)[1]


def read_staging(path: Path) -> StudyStaging:
    root = ET.parse(path).getroot()
    _strip_ns(root)
    anonymous = root.get("Anonymous") == "true"
    duration = root.find(".//Acquisition/Sessions/Session/Duration")
    if duration is None:
        duration = root.find(".//Duration")
    if duration is None or not duration.text:
        raise ValueError("No recording duration in .rml")
    lo = root.find(".//LightsOff")
    ln = root.find(".//LightsOn")
    user = root.find(".//StagingData/UserStaging")
    if user is None:
        raise ValueError("No user (manual) staging in .rml")
    transitions = []
    for st in user.iter("Stage"):
        typ = st.get("Type")
        if typ not in G3_STAGE_MAP:
            raise ValueError(f"Unrecognised stage type {typ!r}")
        transitions.append((float(st.get("Start", "nan")), G3_STAGE_MAP[typ]))
    transitions.sort(key=lambda x: x[0])
    return StudyStaging(
        anonymous=anonymous,
        duration_s=float(duration.text),
        lights_off_s=float(lo.text) if lo is not None and lo.text else None,
        lights_on_s=float(ln.text) if ln is not None and ln.text else None,
        transitions=transitions,
    )
