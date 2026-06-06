#!/usr/bin/env python
"""Fast intake guard for vehicle-angle uploads.

This script intentionally does not decide vehicle angle. It only rejects very
obvious document/card photos before the angle model and plate OCR are allowed
to run.
"""

from __future__ import annotations

import argparse
import json
import re
import time
from pathlib import Path

DOCUMENT_FILE_NAME_PATTERNS = (
    re.compile(r"\b(ktp|stnk|sim|npwp|bpkb|kk|identitas|identity|dokumen|document|polis)\b"),
    re.compile(r"\bkartu\s+keluarga\b"),
    re.compile(r"\bid\s+card\b"),
    re.compile(r"\bdata\s+kendaraan\b"),
    re.compile(r"\bfaktur(?:\s+(?:kendaraan|mobil))?\b"),
    re.compile(r"\b(?:harga\s+(?:otr|pasaran)|otr\s+kendaraan|harga.*(?:kendaraan|mobil))\b"),
    re.compile(r"\b(?:srt|surat|bukti)\s+.*(?:penyerahan|kendaraan|mobil)\b"),
    re.compile(r"\bpenyerahan\s+(?:kendaraan|mobil)\b"),
    re.compile(r"\bpersetujuan\b"),
    re.compile(r"\b(?:perubahan\s+tsi|tsi)\b"),
)
VEHICLE_DETAIL_FILE_NAME_PATTERNS = (
    re.compile(r"\bkabin\b"),
    re.compile(r"\bdashboard\b"),
    re.compile(r"\bspeedo\s*meter\b"),
    re.compile(r"\bspeedometer\b"),
    re.compile(r"\b(?:no|nomor)\s+rangka\b"),
    re.compile(r"\bvin\b"),
    re.compile(r"\bblok\s+mesin\b"),
    re.compile(r"\bkap\s+mesin\b"),
    re.compile(r"\bhead\s+unit\b"),
    re.compile(r"\b(?:accessories|accesories|aksesoris|accessoris|tambahan)\b"),
)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--image", required=True)
    args = parser.parse_args()

    started = time.time()
    result = inspect_image(Path(args.image))
    result["elapsed_ms"] = int((time.time() - started) * 1000)
    print(json.dumps(result))
    return 0


def inspect_image(image_path: Path) -> dict:
    if not image_path.exists():
        return accept("file not found; angle model will handle downstream")

    normalized_name = re.sub(r"[^a-z0-9]+", " ", image_path.stem.lower()).strip()
    if any(pattern.search(normalized_name) for pattern in DOCUMENT_FILE_NAME_PATTERNS):
        return reject("document", 0.98, "nama file menunjukkan dokumen identitas/kendaraan", {"source": "file_name"})
    if any(pattern.search(normalized_name) for pattern in VEHICLE_DETAIL_FILE_NAME_PATTERNS):
        return reject("vehicle_detail", 0.96, "nama file menunjukkan foto detail/interior kendaraan, bukan slot angle exterior", {"source": "file_name"})

    try:
        import cv2
        import numpy as np
        from PIL import Image, ImageOps
    except Exception as exc:
        return accept(f"content guard dependency unavailable: {exc}")

    try:
        with Image.open(image_path) as image:
            rgb = ImageOps.exif_transpose(image).convert("RGB")
        arr = np.array(rgb)
        document = detect_document_like(arr, cv2, np)
        if document:
            return document
        return accept("tidak ada pola dokumen besar yang cukup kuat")
    except Exception as exc:
        return reject("invalid_image", 0.88, f"file image tidak valid atau tidak dapat dibaca: {exc}", {"source": "image_decode"})


def detect_document_like(arr, cv2, np) -> dict | None:
    h, w = arr.shape[:2]
    if h <= 0 or w <= 0:
        return None

    gray = cv2.cvtColor(arr, cv2.COLOR_RGB2GRAY)
    hsv = cv2.cvtColor(arr, cv2.COLOR_RGB2HSV)
    hue = hsv[:, :, 0]
    saturation = hsv[:, :, 1]
    value = hsv[:, :, 2]
    edges = cv2.Canny(gray, 60, 150)

    paper_mask = ((value > 135) & (saturation < 120)).astype("uint8")
    cyan_card_mask = ((hue >= 75) & (hue <= 105) & (saturation > 35) & (value > 105)).astype("uint8")
    bright_card_mask = ((value > 125) & (saturation < 180)).astype("uint8")

    paper_component = largest_component_metrics(paper_mask, cv2, w, h)
    cyan_component = largest_component_metrics(cyan_card_mask, cv2, w, h)
    bright_component = largest_component_metrics(bright_card_mask, cv2, w, h)

    edge_ratio = float((edges > 0).mean())
    center = gray[int(h * 0.12):int(h * 0.88), int(w * 0.12):int(w * 0.88)]
    center_edges = edges[int(h * 0.12):int(h * 0.88), int(w * 0.12):int(w * 0.88)]
    center_edge_ratio = float((center_edges > 0).mean()) if center_edges.size else 0.0
    text_dark_ratio = float(((gray < 120) & (edges > 0)).mean())
    center_mid_dark = float(((center > 35) & (center < 175)).mean()) if center.size else 0.0
    blackbar_ratio = float((gray < 25).mean())
    aspect_ratio = w / max(1, h)
    full_frame_bright_scene = (
        aspect_ratio >= 0.70
        and blackbar_ratio < 0.14
        and (
            paper_component["width_ratio"] >= 0.95
            or bright_component["width_ratio"] >= 0.95
        )
    )

    paper_doc = (
        not full_frame_bright_scene
        and paper_component["area_ratio"] >= 0.33
        and paper_component["width_ratio"] >= 0.55
        and paper_component["height_ratio"] >= 0.35
        and edge_ratio >= 0.045
        and center_edge_ratio >= 0.045
        and text_dark_ratio >= 0.012
        and center_mid_dark >= 0.18
    )
    stnk_doc = (
        not full_frame_bright_scene
        and 0.45 <= aspect_ratio <= 2.20
        and paper_component["area_ratio"] >= 0.55
        and paper_component["width_ratio"] >= 0.70
        and paper_component["height_ratio"] >= 0.70
        and edge_ratio >= 0.07
        and center_edge_ratio >= 0.08
        and text_dark_ratio >= 0.015
    )
    ktp_doc = (
        cyan_component["area_ratio"] >= 0.28
        and max(cyan_component["width_ratio"], bright_component["width_ratio"]) >= 0.60
        and max(cyan_component["height_ratio"], bright_component["height_ratio"]) >= 0.35
        and (
            (center_edge_ratio >= 0.055 and text_dark_ratio >= 0.012)
            or (
                cyan_component["area_ratio"] >= 0.55
                and edge_ratio >= 0.018
                and text_dark_ratio >= 0.005
                and center_mid_dark >= 0.08
            )
        )
        and blackbar_ratio < 0.35
    )
    portrait_scan = (
        aspect_ratio <= 0.72
        and blackbar_ratio >= 0.16
        and bright_component["area_ratio"] >= 0.45
        and center_edge_ratio >= 0.08
    )

    if not (paper_doc or stnk_doc or ktp_doc or portrait_scan):
        return None

    confidence = 0.82
    if stnk_doc or ktp_doc:
        confidence = 0.9
    if portrait_scan:
        confidence = max(confidence, 0.86)
    confidence = min(0.97, confidence + min(center_edge_ratio, 0.18) * 0.25)

    return reject(
        "document",
        confidence,
        "area dokumen/kartu besar dengan pola teks rapat terdeteksi",
        {
            "paper_area_ratio": round(paper_component["area_ratio"], 3),
            "cyan_area_ratio": round(cyan_component["area_ratio"], 3),
            "bright_area_ratio": round(bright_component["area_ratio"], 3),
            "edge_ratio": round(edge_ratio, 3),
            "center_edge_ratio": round(center_edge_ratio, 3),
            "text_dark_ratio": round(text_dark_ratio, 3),
            "blackbar_ratio": round(blackbar_ratio, 3),
            "paper_box_ratio": paper_component["box_ratio"],
            "cyan_box_ratio": cyan_component["box_ratio"],
        },
    )


def largest_component_metrics(mask, cv2, width: int, height: int) -> dict:
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (13, 13))
    closed = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)
    count, _labels, stats, _centroids = cv2.connectedComponentsWithStats(closed, 8)

    best = {
        "area_ratio": 0.0,
        "width_ratio": 0.0,
        "height_ratio": 0.0,
        "box_ratio": None,
    }
    for label in range(1, count):
        x, y, bw, bh, area = stats[label]
        area_ratio = float(area) / max(1, width * height)
        if area_ratio <= best["area_ratio"]:
            continue
        best = {
            "area_ratio": area_ratio,
            "width_ratio": float(bw) / max(1, width),
            "height_ratio": float(bh) / max(1, height),
            "box_ratio": [
                round(float(x) / max(1, width), 3),
                round(float(y) / max(1, height), 3),
                round(float(x + bw) / max(1, width), 3),
                round(float(y + bh) / max(1, height), 3),
            ],
        }
    return best


def accept(evidence: str) -> dict:
    return {
        "accepted": True,
        "detected_type": "vehicle",
        "confidence": None,
        "evidence": evidence,
        "signals": {},
    }


def reject(detected_type: str, confidence: float, evidence: str, signals: dict) -> dict:
    return {
        "accepted": False,
        "detected_type": detected_type,
        "confidence": round(float(confidence), 3),
        "evidence": evidence,
        "signals": signals,
    }


if __name__ == "__main__":
    raise SystemExit(main())
