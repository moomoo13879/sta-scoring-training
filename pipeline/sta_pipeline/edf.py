"""Minimal EDF reader (European Data Format), enough for rendering epochs.

Reads the header and individual signals for a time window without loading the
whole file. Written without third-party EDF libraries to keep the pipeline
small and auditable.
"""
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import numpy as np


@dataclass
class Signal:
    label: str
    unit: str
    samples_per_record: int
    phys_min: float
    phys_max: float
    dig_min: int
    dig_max: int

    @property
    def gain(self) -> float:
        return (self.phys_max - self.phys_min) / (self.dig_max - self.dig_min)

    @property
    def offset(self) -> float:
        return self.phys_min - self.gain * self.dig_min


@dataclass
class EdfHeader:
    patient: str
    recording: str
    start_date: str
    start_time: str
    header_bytes: int
    n_records: int
    record_seconds: float
    signals: list[Signal]

    @property
    def duration_seconds(self) -> float:
        return self.n_records * self.record_seconds

    def index(self, label: str) -> int:
        for i, s in enumerate(self.signals):
            if s.label == label:
                return i
        raise KeyError(f"Channel {label!r} not in EDF. Available: {[s.label for s in self.signals]}")

    def rate(self, i: int) -> float:
        return self.signals[i].samples_per_record / self.record_seconds


def read_header(path: Path) -> EdfHeader:
    with open(path, "rb") as f:
        h = f.read(256)
        if h[:8] != b"0       ":
            raise ValueError("Not an EDF file (bad version field)")
        ns = int(h[252:256])
        raw = f.read(ns * 256)

    def fields(width: int, offset: int) -> list[str]:
        return [raw[offset + i * width: offset + (i + 1) * width].decode("latin-1").strip() for i in range(ns)]

    widths = [("label", 16), ("transducer", 80), ("unit", 8), ("pmin", 8), ("pmax", 8),
              ("dmin", 8), ("dmax", 8), ("prefilter", 80), ("spr", 8), ("reserved", 32)]
    cols: dict[str, list[str]] = {}
    off = 0
    for name, w in widths:
        cols[name] = fields(w, off)
        off += ns * w

    signals = [
        Signal(cols["label"][i], cols["unit"][i], int(cols["spr"][i]), float(cols["pmin"][i]),
               float(cols["pmax"][i]), int(cols["dmin"][i]), int(cols["dmax"][i]))
        for i in range(ns)
    ]
    return EdfHeader(
        patient=h[8:88].decode("latin-1").strip(),
        recording=h[88:168].decode("latin-1").strip(),
        start_date=h[168:176].decode("latin-1"),
        start_time=h[176:184].decode("latin-1"),
        header_bytes=int(h[184:192]),
        n_records=int(h[236:244]),
        record_seconds=float(h[244:252]),
        signals=signals,
    )


def read_window(path: Path, header: EdfHeader, channel: int, start_s: float, seconds: float) -> np.ndarray:
    """Physical values (e.g. microvolts) for one channel over [start_s, start_s + seconds)."""
    spr = [s.samples_per_record for s in header.signals]
    record_bytes = 2 * sum(spr)
    before = 2 * sum(spr[:channel])
    first = int(start_s // header.record_seconds)
    last = int(np.ceil((start_s + seconds) / header.record_seconds))
    last = min(last, header.n_records)
    chunks = []
    with open(path, "rb") as f:
        for r in range(first, last):
            f.seek(header.header_bytes + r * record_bytes + before)
            chunks.append(np.frombuffer(f.read(2 * spr[channel]), dtype="<i2"))
    data = np.concatenate(chunks).astype(np.float64) if chunks else np.zeros(0)
    rate = header.rate(channel)
    skip = int(round((start_s - first * header.record_seconds) * rate))
    data = data[skip: skip + int(round(seconds * rate))]
    sig = header.signals[channel]
    return data * sig.gain + sig.offset
