#!/usr/bin/env python3
"""Batch PaddleOCR runner for front/rear vehicle plate audit manifests."""

from __future__ import annotations

import argparse
import importlib.util
import json
import sys
import time
from pathlib import Path
from typing import Any


SCRIPT_DIR = Path(__file__).resolve().parent
OCR_SCRIPT = SCRIPT_DIR / "vehicle-paddle-plate-ocr.py"
PLATE_LABELS = {"front", "rear"}


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    manifest_path = Path(args.manifest).resolve()
    base_dir = Path(args.base_dir).resolve() if args.base_dir else manifest_path.parent
    output_path = Path(args.output).resolve()
    output_path.parent.mkdir(parents=True, exist_ok=True)

    records = load_manifest_records(manifest_path)
    records = [record for record in records if should_process_record(record)]
    if args.offset:
        records = records[args.offset:]
    if args.limit:
        records = records[:args.limit]

    done_keys = read_done_keys(output_path) if args.resume else set()
    ocr_module = load_ocr_module()
    ocr_engine = ocr_module.PaddlePlateOcr()

    total = len(records)
    processed = 0
    with output_path.open("a", encoding="utf-8") as handle:
        for index, record in enumerate(records, start=1):
            record_key = record_identity(record)
            if record_key in done_keys:
                continue
            result = process_record(record, base_dir, ocr_engine)
            handle.write(json.dumps(result, ensure_ascii=False) + "\n")
            handle.flush()
            processed += 1
            print(
                f"[{index}/{total}] {result['id']} {result['proposed_label']} "
                f"ok={result['ok']} lines={len(result.get('lines') or [])} "
                f"{result['elapsed_ms']}ms",
                flush=True,
            )

    print(json.dumps({"ok": True, "total_selected": total, "processed": processed, "output": str(output_path)}))
    return 0


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", required=True, help="Manifest JSON with records[] or a record list")
    parser.add_argument("--base-dir", help="Base directory for relative image paths")
    parser.add_argument("--output", required=True, help="JSONL output path")
    parser.add_argument("--offset", type=int, default=0, help="Skip N eligible records")
    parser.add_argument("--limit", type=int, default=0, help="Process at most N eligible records")
    parser.add_argument("--resume", action="store_true", help="Skip records already present in output")
    return parser.parse_args(argv)


def load_manifest_records(path: Path) -> list[dict[str, Any]]:
    with path.open("r", encoding="utf-8") as handle:
        payload = json.load(handle)
    if isinstance(payload, list):
        return [record for record in payload if isinstance(record, dict)]
    if isinstance(payload, dict) and isinstance(payload.get("records"), list):
        return [record for record in payload["records"] if isinstance(record, dict)]
    raise ValueError(f"Unsupported manifest shape: {path}")


def should_process_record(record: dict[str, Any]) -> bool:
    return str(record.get("proposed_label") or "").strip().lower() in PLATE_LABELS


def read_done_keys(path: Path) -> set[str]:
    if not path.exists():
        return set()
    done: set[str] = set()
    with path.open("r", encoding="utf-8") as handle:
        for line in handle:
            try:
                payload = json.loads(line)
            except json.JSONDecodeError:
                continue
            done.add(record_identity(payload))
    return done


def load_ocr_module() -> Any:
    spec = importlib.util.spec_from_file_location("vehicle_paddle_plate_ocr", OCR_SCRIPT)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load OCR script: {OCR_SCRIPT}")
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


def process_record(record: dict[str, Any], base_dir: Path, ocr_engine: Any) -> dict[str, Any]:
    image_path = resolve_record_image_path(record, base_dir)
    started = time.perf_counter()
    try:
        if not image_path.exists():
            raise FileNotFoundError(str(image_path))
        payload = ocr_engine.predict(str(image_path))
        return {
            **record_summary(record),
            "image_path": str(image_path),
            "ok": True,
            **payload,
            "elapsed_ms": round((time.perf_counter() - started) * 1000),
        }
    except Exception as exc:
        return {
            **record_summary(record),
            "image_path": str(image_path),
            "ok": False,
            "engine": "paddleocr",
            "lines": [],
            "raw_text": "",
            "error": str(exc),
            "elapsed_ms": round((time.perf_counter() - started) * 1000),
        }


def resolve_record_image_path(record: dict[str, Any], base_dir: Path) -> Path:
    for key in ("image", "file_path", "original_file_path"):
        value = str(record.get(key) or "").strip()
        if not value:
            continue
        path = Path(value)
        if path.is_absolute():
            return path
        return base_dir / path
    raise ValueError(f"Record has no image path: {record_identity(record)}")


def record_summary(record: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(record.get("id") or record.get("file_name") or record.get("image") or ""),
        "dataset": str(record.get("dataset") or ""),
        "file_name": str(record.get("file_name") or Path(str(record.get("image") or "")).name),
        "original_file_path": str(record.get("original_file_path") or record.get("file_path") or ""),
        "proposed_label": str(record.get("proposed_label") or ""),
        "model_angle_class": str(record.get("model_angle_class") or ""),
        "angle_degrees": record.get("angle_degrees"),
    }


def record_identity(record: dict[str, Any]) -> str:
    for key in ("id", "image", "image_path", "original_file_path", "file_path"):
        value = str(record.get(key) or "").strip()
        if value:
            return value
    return json.dumps(record, sort_keys=True, ensure_ascii=False)


if __name__ == "__main__":
    raise SystemExit(main())
