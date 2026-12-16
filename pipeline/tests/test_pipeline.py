"""Tests for the offline study pipeline, using synthetic files only."""
from pathlib import Path
import sys

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from sta_pipeline import deid  # noqa: E402
from sta_pipeline.edf import read_header, read_window  # noqa: E402
from sta_pipeline.rml import read_staging  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
FIXTURE = ROOT / "tests" / "fixtures" / "demo-synthetic-staging.rml.xml"


def write_edf(path: Path, patient: str, seconds: int = 4, rate: int = 8) -> np.ndarray:
    """Tiny one-channel EDF with a known ramp signal."""
    values = np.arange(seconds * rate, dtype=np.int16)
    def pad(s: str, w: int) -> bytes:
        return s.ljust(w)[:w].encode("latin-1")
    header = pad("0", 8) + pad(patient, 80) + pad("Startdate X X X X", 80) + pad("01.01.70", 8) + pad("00.00.00", 8)
    header += pad(str(512), 8) + pad("", 44) + pad(str(seconds), 8) + pad("1", 8) + pad("1", 4)
    header += pad("EEG C3-A2", 16) + pad("", 80) + pad("uV", 8) + pad("-100", 8) + pad("100", 8)
    header += pad("-100", 8) + pad("100", 8) + pad("", 80) + pad(str(rate), 8) + pad("", 32)
    path.write_bytes(header + values.astype("<i2").tobytes())
    return values


def test_edf_window_reads_exact_samples(tmp_path):
    p = tmp_path / "t.edf"
    values = write_edf(p, "X")
    h = read_header(p)
    w = read_window(p, h, 0, 1.0, 2.0)
    assert np.allclose(w, values[8:24])  # gain 1, offset 0


def test_staging_from_synthetic_rml():
    # The fixture has no Acquisition duration, so read_staging must refuse it clearly.
    try:
        read_staging(FIXTURE)
    except ValueError as e:
        assert "duration" in str(e)
    else:
        raise AssertionError("expected ValueError")


def test_deid_blocks_named_patient(tmp_path):
    p = tmp_path / "named.edf"
    write_edf(p, "MRN123 M 02-MAR-1961 Jane_Citizen")
    h = read_header(p)

    class S:
        anonymous = True

    assert deid.check(h, S()) != []
    p2 = tmp_path / "anon.edf"
    write_edf(p2, "X M 01-Jan-1970 X X")
    assert deid.check(read_header(p2), S()) == []
