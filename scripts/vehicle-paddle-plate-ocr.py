#!/usr/bin/env python3
"""PaddleOCR license-plate text reader for vehicle front/rear photos.

The Node service owns business post-processing. This script only returns OCR
lines in a stable JSON shape so the OCR engine can be swapped independently.
"""

from __future__ import annotations

import argparse
import contextlib
import json
import os
import re
import sys
import tempfile
import time
from pathlib import Path
from typing import Any


os.environ.setdefault("FLAGS_use_mkldnn", "0")
os.environ.setdefault("FLAGS_enable_pir_api", "0")
os.environ.setdefault("PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK", "True")


def main(argv: list[str]) -> int:
    args = parse_args(argv[1:])
    if args.serve_stdio:
        return serve_stdio()
    if not args.image_path:
        print(json.dumps({"ok": False, "error": "Usage: vehicle-paddle-plate-ocr.py image_path"}))
        return 2
    image_path = Path(args.image_path)
    started = time.perf_counter()
    try:
        if not image_path.exists():
            raise FileNotFoundError(str(image_path))
        engine = PaddlePlateOcr()
        payload = engine.predict(str(image_path))
        payload["elapsed_ms"] = round((time.perf_counter() - started) * 1000)
        print(json.dumps({"ok": True, **payload}))
        return 0
    except Exception as exc:
        print(json.dumps({
            "ok": False,
            "engine": "paddleocr",
            "image_path": str(image_path),
            "lines": [],
            "raw_text": "",
            "error": str(exc),
            "elapsed_ms": round((time.perf_counter() - started) * 1000),
        }))
        return 1


def parse_args(argv: list[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image_path", nargs="?", help="Image path to read.")
    parser.add_argument("--serve-stdio", action="store_true", help="Keep PaddleOCR loaded and serve JSON-line requests over stdin/stdout.")
    return parser.parse_args(argv)


def serve_stdio() -> int:
    engine: PaddlePlateOcr | None = None
    model_load_ms: int | None = None
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        started = time.perf_counter()
        request: dict[str, Any] = {}
        try:
            request = json.loads(line)
            request_id = request.get("id")
            image_path = request.get("image") or request.get("image_path")
            if not image_path:
                raise ValueError("image wajib diisi")
            if engine is None:
                load_started = time.perf_counter()
                engine = PaddlePlateOcr()
                model_load_ms = round((time.perf_counter() - load_started) * 1000)
            result = engine.predict(str(image_path))
            if model_load_ms is not None:
                result["model_load_ms"] = model_load_ms
                model_load_ms = None
            result["elapsed_ms"] = round((time.perf_counter() - started) * 1000)
            print(json.dumps({"id": request_id, "ok": True, "result": result}), flush=True)
        except Exception as exc:
            elapsed_ms = round((time.perf_counter() - started) * 1000)
            print(json.dumps({
                "id": request.get("id"),
                "ok": False,
                "error": str(exc),
                "elapsed_ms": elapsed_ms,
            }), flush=True)
    return 0


class PaddlePlateOcr:
    def __init__(self) -> None:
        with contextlib.redirect_stdout(sys.stderr):
            self.ocr = create_ocr_engine()

    def predict(self, image_path: str) -> dict[str, Any]:
        path = Path(image_path)
        if not path.exists():
            raise FileNotFoundError(str(path))
        with contextlib.redirect_stdout(sys.stderr):
            result = call_ocr(self.ocr, str(path))
        lines = flatten_paddle_result(result)
        if not has_full_plate_like_line(lines):
            lines = self.add_supplemental_crop_lines(path, lines)
        return {
            "engine": "paddleocr",
            "image_path": str(path),
            "lines": lines,
            "raw_text": "\n".join(item["text"] for item in lines if item.get("text")),
        }

    def add_supplemental_crop_lines(self, image_path: Path, lines: list[dict[str, Any]]) -> list[dict[str, Any]]:
        crop_boxes = select_supplemental_crop_boxes(lines)
        if not crop_boxes:
            return lines

        from PIL import Image, ImageOps

        image = ImageOps.exif_transpose(Image.open(image_path)).convert("RGB")
        combined = list(lines)
        seen = {str(item.get("text") or "").strip().upper() for item in combined}
        for box in crop_boxes[:3]:
            crop = crop_expanded_box(image, box)
            if crop.width < 40 or crop.height < 20:
                continue
            temp_path = ""
            try:
                with tempfile.NamedTemporaryFile(suffix=".jpg", delete=False) as handle:
                    temp_path = handle.name
                crop.save(temp_path, quality=95)
                with contextlib.redirect_stdout(sys.stderr):
                    result = call_ocr(self.ocr, temp_path)
                for item in flatten_paddle_result(result):
                    text = str(item.get("text") or "").strip()
                    key = text.upper()
                    if not text or key in seen:
                        continue
                    seen.add(key)
                    combined.append({**item, "source": "supplemental_crop"})
            finally:
                if temp_path:
                    try:
                        Path(temp_path).unlink(missing_ok=True)
                    except OSError:
                        pass
        return combined


def run_paddle_ocr(image_path: str) -> list[dict[str, Any]]:
    return PaddlePlateOcr().predict(image_path)["lines"]


def select_supplemental_crop_boxes(lines: list[dict[str, Any]]) -> list[tuple[float, float, float, float]]:
    scored: list[tuple[float, tuple[float, float, float, float]]] = []
    for item in lines:
        text = str(item.get("text") or "")
        if not should_expand_ocr_line(text):
            continue
        box = item.get("box")
        if not isinstance(box, list):
            continue
        xs = [point[0] for point in box if isinstance(point, list) and len(point) >= 2]
        ys = [point[1] for point in box if isinstance(point, list) and len(point) >= 2]
        if not xs or not ys:
            continue
        confidence = safe_float(item.get("confidence")) or 0.0
        scored.append((confidence, (min(xs), min(ys), max(xs), max(ys))))
    scored.sort(key=lambda item: item[0], reverse=True)
    return [box for _score, box in scored]


def should_expand_ocr_line(text: str) -> bool:
    raw = str(text or "").upper()
    compact = re.sub(r"[^A-Z0-9]", "", raw)
    if not re.search(r"[0-9]", compact):
        return False
    if re.search(r"20[0-9]{2}", compact):
        return False
    if len(compact) < 2 or len(compact) > 10:
        return False
    return bool(
        re.fullmatch(r"[0-9OQDISGBZL]{3,4}[A-Z0-9]{0,3}", compact) or
        re.fullmatch(r"[A-Z0-9]{1,2}[0-9OQDISGBZL]{2,4}[A-Z0-9]{0,3}", compact) or
        re.fullmatch(r"[0-9OQDISGBZL]{1,2}[-.]?[0-9OQDISGBZL]{1,2}", raw.replace(" ", ""))
    )


def has_full_plate_like_line(lines: list[dict[str, Any]]) -> bool:
    for item in lines:
        compact = re.sub(r"[^A-Z0-9]", "", str(item.get("text") or "").upper())
        for prefix_length in (2, 1):
            if len(compact) <= prefix_length:
                continue
            prefix = compact[:prefix_length]
            remaining = compact[prefix_length:]
            if not (re.search(r"[A-Z]", prefix) or prefix == "8"):
                continue
            if re.fullmatch(r"[0-9OQDISGBZL]{3,4}[A-Z0-9]{1,3}", remaining):
                return True
    return False


def crop_expanded_box(image: Any, box: tuple[float, float, float, float]) -> Any:
    x1, y1, x2, y2 = box
    width = max(1.0, x2 - x1)
    height = max(1.0, y2 - y1)
    left = max(0, int(x1 - width * 2.5 - 120))
    top = max(0, int(y1 - height * 2.0 - 60))
    right = min(image.width, int(x2 + width * 2.0 + 120))
    bottom = min(image.height, int(y2 + height * 2.0 + 60))
    return image.crop((left, top, right, bottom))


def create_ocr_engine() -> Any:
    from paddleocr import PaddleOCR

    attempts = [
        lambda: PaddleOCR(
            lang="en",
            use_doc_orientation_classify=False,
            use_doc_unwarping=False,
            use_textline_orientation=False,
            text_detection_model_name="PP-OCRv5_mobile_det",
            text_recognition_model_name="en_PP-OCRv5_mobile_rec",
        ),
        lambda: PaddleOCR(
            lang="en",
            use_doc_orientation_classify=False,
            use_doc_unwarping=False,
            use_textline_orientation=False,
        ),
        lambda: PaddleOCR(lang="en"),
    ]
    last_error: Exception | None = None
    for factory in attempts:
        try:
            return factory()
        except TypeError as exc:
            last_error = exc
    if last_error:
        raise last_error
    return PaddleOCR(lang="en")


def call_ocr(ocr: Any, image_path: str) -> Any:
    if hasattr(ocr, "predict"):
        return ocr.predict(image_path)
    if hasattr(ocr, "ocr"):
        try:
            return ocr.ocr(image_path, cls=True)
        except TypeError:
            return ocr.ocr(image_path)
    raise RuntimeError("PaddleOCR object has no ocr/predict method")


def flatten_paddle_result(result: Any) -> list[dict[str, Any]]:
    lines: list[dict[str, Any]] = []
    visit_paddle_node(result, lines)
    deduped: list[dict[str, Any]] = []
    seen: set[str] = set()
    for item in lines:
        text = str(item.get("text") or "").strip()
        if not text:
            continue
        key = text.upper()
        if key in seen:
            continue
        seen.add(key)
        deduped.append({
            "text": text,
            "confidence": item.get("confidence"),
            "box": item.get("box"),
        })
    return deduped


def visit_paddle_node(node: Any, lines: list[dict[str, Any]]) -> None:
    if isinstance(node, dict):
        texts = node.get("rec_texts") or node.get("texts")
        scores = node.get("rec_scores") or node.get("scores") or []
        boxes = node.get("rec_polys") or node.get("dt_polys") or node.get("boxes") or []
        if isinstance(texts, list):
            for index, text in enumerate(texts):
                lines.append({
                    "text": str(text),
                    "confidence": safe_float(scores[index]) if index < len(scores) else None,
                    "box": to_jsonable(boxes[index]) if index < len(boxes) else None,
                })
            return
        for value in node.values():
            visit_paddle_node(value, lines)
        return

    if isinstance(node, (list, tuple)):
        if len(node) >= 2 and isinstance(node[1], (list, tuple)) and len(node[1]) >= 1 and isinstance(node[1][0], str):
            lines.append({
                "text": node[1][0],
                "confidence": safe_float(node[1][1]) if len(node[1]) > 1 else None,
                "box": to_jsonable(node[0]),
            })
            return
        for value in node:
            visit_paddle_node(value, lines)


def safe_float(value: Any) -> float | None:
    try:
        return round(float(value), 4)
    except (TypeError, ValueError):
        return None


def to_jsonable(value: Any) -> Any:
    if hasattr(value, "tolist"):
        return value.tolist()
    if isinstance(value, tuple):
        return [to_jsonable(item) for item in value]
    if isinstance(value, list):
        return [to_jsonable(item) for item in value]
    return value


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
