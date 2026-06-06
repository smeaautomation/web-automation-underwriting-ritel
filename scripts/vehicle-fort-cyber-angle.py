#!/usr/bin/env python3
"""Optional Fort Cyber / CFV vehicle orientation pre-labeler.

The model architecture follows fort-cyber/car-orientation and downloads the
published Hugging Face weight when inference is requested. The script is kept
separate from the current fast screen engine so it can be used as a shadow
pre-labeler for review manifests.
"""

from __future__ import annotations

import argparse
import json
import math
import sys
import time
from pathlib import Path
from typing import Any


PROVIDER = "fort-cyber-car-orientation"
DEFAULT_REPO_ID = "fort-cyber/Car-orientation-image"
DEFAULT_WEIGHTS_FILE = "convnext-multi-weak.pth"
DEFAULT_FRONT_REAR_WIDTH_DEGREES = 59.0
DEFAULT_SIDE_CLASS_EXTRA_WIDTH_DEGREES = 15.0
ANGLE_CLASS_LABELS = (
    "front",
    "front_left",
    "left",
    "back_left",
    "back",
    "back_right",
    "right",
    "front_right",
)
CANONICAL_ANGLES = (
    (0.0, "front"),
    (90.0, "side"),
    (180.0, "rear"),
    (270.0, "side"),
)


def normalize_angle_degrees(value: Any) -> float | None:
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(number):
        return None
    normalized = number % 360.0
    return 0.0 if normalized == -0.0 else normalized


def circular_distance_degrees(left: Any, right: Any) -> float | None:
    a = normalize_angle_degrees(left)
    b = normalize_angle_degrees(right)
    if a is None or b is None:
        return None
    raw = abs(a - b)
    return min(raw, 360.0 - raw)


def label_vehicle_angle(
    angle_degrees: Any,
    front_rear_width_degrees: float = DEFAULT_FRONT_REAR_WIDTH_DEGREES,
    model_angle_class: Any = "",
    side_class_extra_width_degrees: float = DEFAULT_SIDE_CLASS_EXTRA_WIDTH_DEGREES,
) -> str:
    angle = normalize_angle_degrees(angle_degrees)
    if angle is None:
        return "invalid"

    width = normalize_front_rear_width(front_rear_width_degrees)
    side_extra_width = normalize_side_class_extra_width(side_class_extra_width_degrees)
    normalized_class = normalize_model_angle_class(model_angle_class)
    if normalized_class in {"left", "right"} and is_near_side_angle(angle, width + side_extra_width):
        return "side"

    if circular_distance_degrees(angle, 0.0) <= width:
        return "front"
    if circular_distance_degrees(angle, 180.0) <= width:
        return "rear"
    return "side"


def summarize_vehicle_angle(
    angle_degrees: Any,
    front_rear_width_degrees: float = DEFAULT_FRONT_REAR_WIDTH_DEGREES,
    model_angle_class: Any = "",
    side_class_extra_width_degrees: float = DEFAULT_SIDE_CLASS_EXTRA_WIDTH_DEGREES,
) -> dict[str, Any]:
    angle = normalize_angle_degrees(angle_degrees)
    if angle is None:
        return {
            "angle_degrees": None,
            "proposed_label": "invalid",
            "nearest_canonical_angle": None,
            "nearest_canonical_distance": None,
            "label_status": "needs_review",
        }

    nearest_angle, _nearest_label, nearest_distance = nearest_canonical_angle(angle)
    return {
        "angle_degrees": round2(angle),
        "proposed_label": label_vehicle_angle(
            angle,
            front_rear_width_degrees,
            model_angle_class,
            side_class_extra_width_degrees,
        ),
        "nearest_canonical_angle": int(nearest_angle),
        "nearest_canonical_distance": round2(nearest_distance),
        "label_status": "needs_review",
    }


def nearest_canonical_angle(angle: float) -> tuple[float, str, float]:
    scored = []
    for candidate_angle, label in CANONICAL_ANGLES:
        distance = circular_distance_degrees(angle, candidate_angle)
        scored.append((candidate_angle, label, distance))
    return sorted(scored, key=lambda item: item[2])[0]


def normalize_front_rear_width(value: Any) -> float:
    try:
        number = float(value)
    except (TypeError, ValueError):
        return DEFAULT_FRONT_REAR_WIDTH_DEGREES
    if not math.isfinite(number) or number <= 0 or number >= 90:
        return DEFAULT_FRONT_REAR_WIDTH_DEGREES
    return number


def normalize_side_class_extra_width(value: Any) -> float:
    try:
        number = float(value)
    except (TypeError, ValueError):
        return DEFAULT_SIDE_CLASS_EXTRA_WIDTH_DEGREES
    if not math.isfinite(number) or number < 0 or number >= 90:
        return DEFAULT_SIDE_CLASS_EXTRA_WIDTH_DEGREES
    return number


def normalize_model_angle_class(value: Any) -> str:
    return str(value or "").strip().lower()


def is_near_side_angle(angle: float, width: float) -> bool:
    return (
        circular_distance_degrees(angle, 90.0) <= width or
        circular_distance_degrees(angle, 270.0) <= width
    )


def round2(value: Any) -> float:
    return round(float(value), 2)


class FortCyberPredictor:
    def __init__(self, args: argparse.Namespace) -> None:
        import torch
        import torch.nn as nn
        import timm
        from huggingface_hub import hf_hub_download
        from torchvision import transforms

        class ConvNextSmallMultiModel(nn.Module):
            def __init__(self) -> None:
                super().__init__()
                self.backbone = timm.create_model("convnext_small", pretrained=False)
                self.backbone.head.fc = nn.Linear(in_features=768, out_features=1024, bias=True)
                self.class_prediction = nn.Linear(1024, len(ANGLE_CLASS_LABELS))
                self.angle_prediction = nn.Linear(1024 + len(ANGLE_CLASS_LABELS), 1)
                self.sigmoid = nn.Sigmoid()

            def forward(self, x: Any) -> tuple[Any, Any]:
                x = self.backbone(x)
                class_pred = self.class_prediction(x)
                angle_pred = self.angle_prediction(torch.cat((x, class_pred), dim=1))
                return class_pred, self.sigmoid(angle_pred)

        model_dir = Path(args.model_dir).expanduser().resolve()
        model_dir.mkdir(parents=True, exist_ok=True)
        weights_path = hf_hub_download(
            repo_id=args.repo_id,
            filename=args.weights_file,
            local_dir=str(model_dir),
        )

        self.torch = torch
        self.device = torch.device(args.device)
        self.model = ConvNextSmallMultiModel().to(self.device)
        state = load_torch_state_dict(torch, weights_path, self.device)
        self.model.load_state_dict(state, strict=True)
        self.model.eval()
        self.transform = transforms.Compose([
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
        ])
        self.repo_id = args.repo_id
        self.weights_file = args.weights_file

    def predict(self, image_path: str, front_rear_width_degrees: float = DEFAULT_FRONT_REAR_WIDTH_DEGREES) -> dict[str, Any]:
        from PIL import Image, ImageOps

        path = Path(image_path).expanduser().resolve()
        image = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
        tensor = self.transform(image).unsqueeze(0).to(self.device)
        with self.torch.no_grad():
            class_logits, angle_norm = self.model(tensor)
            class_index = int(self.torch.argmax(class_logits, dim=1).item())
            angle_degrees = float(angle_norm.squeeze().item()) * 360.0
            confidence = round2(self.torch.softmax(class_logits, dim=1)[0, class_index].item())
        angle_class = ANGLE_CLASS_LABELS[class_index]
        summary = summarize_vehicle_angle(angle_degrees, front_rear_width_degrees, angle_class)
        return {
            "file_path": str(path),
            "file_name": path.name,
            **summary,
            "model_angle_class": angle_class,
            "model_angle_class_index": class_index,
            "model_angle_class_confidence": confidence,
            "model_repo": self.repo_id,
            "model_weights": self.weights_file,
        }


def infer_images(args: argparse.Namespace) -> list[dict[str, Any]]:
    predictor = FortCyberPredictor(args)
    return [
        predictor.predict(image_path, args.front_rear_width_degrees)
        for image_path in collect_image_paths(args)
    ]


def serve_stdio(args: argparse.Namespace) -> int:
    predictor = None
    model_load_ms = None
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        started_at = time.perf_counter()
        try:
            request = json.loads(line)
            request_id = request.get("id")
            if "map_angle" in request:
                result = summarize_vehicle_angle(
                    request.get("map_angle"),
                    args.front_rear_width_degrees,
                    request.get("model_angle_class", ""),
                )
            else:
                image_path = request.get("image") or request.get("image_path")
                if not image_path:
                    raise ValueError("image wajib diisi")
                if predictor is None:
                    load_started_at = time.perf_counter()
                    predictor = FortCyberPredictor(args)
                    model_load_ms = round((time.perf_counter() - load_started_at) * 1000)
                result = predictor.predict(image_path, args.front_rear_width_degrees)
                if model_load_ms is not None:
                    result["model_load_ms"] = model_load_ms
                    model_load_ms = None
            result["elapsed_ms"] = round((time.perf_counter() - started_at) * 1000)
            print(json.dumps({"id": request_id, "ok": True, "result": result}, ensure_ascii=False), flush=True)
        except Exception as exc:
            elapsed_ms = round((time.perf_counter() - started_at) * 1000)
            print(json.dumps({"id": request.get("id") if "request" in locals() else None, "ok": False, "error": str(exc), "elapsed_ms": elapsed_ms}, ensure_ascii=False), flush=True)
    return 0


def _legacy_infer_images(args: argparse.Namespace) -> list[dict[str, Any]]:
    import torch
    import torch.nn as nn
    import timm
    from huggingface_hub import hf_hub_download
    from PIL import Image, ImageOps
    from torchvision import transforms

    class ConvNextSmallMultiModel(nn.Module):
        def __init__(self) -> None:
            super().__init__()
            self.backbone = timm.create_model("convnext_small", pretrained=False)
            self.backbone.head.fc = nn.Linear(in_features=768, out_features=1024, bias=True)
            self.class_prediction = nn.Linear(1024, len(ANGLE_CLASS_LABELS))
            self.angle_prediction = nn.Linear(1024 + len(ANGLE_CLASS_LABELS), 1)
            self.sigmoid = nn.Sigmoid()

        def forward(self, x: Any) -> tuple[Any, Any]:
            x = self.backbone(x)
            class_pred = self.class_prediction(x)
            angle_pred = self.angle_prediction(torch.cat((x, class_pred), dim=1))
            return class_pred, self.sigmoid(angle_pred)

    model_dir = Path(args.model_dir).expanduser().resolve()
    model_dir.mkdir(parents=True, exist_ok=True)
    weights_path = hf_hub_download(
        repo_id=args.repo_id,
        filename=args.weights_file,
        local_dir=str(model_dir),
    )

    device = torch.device(args.device)
    model = ConvNextSmallMultiModel().to(device)
    state = load_torch_state_dict(torch, weights_path, device)
    model.load_state_dict(state, strict=True)
    model.eval()

    transform = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
    ])

    results = []
    with torch.no_grad():
        for image_path in collect_image_paths(args):
            path = Path(image_path).expanduser().resolve()
            image = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
            tensor = transform(image).unsqueeze(0).to(device)
            class_logits, angle_norm = model(tensor)
            class_index = int(torch.argmax(class_logits, dim=1).item())
            angle_degrees = float(angle_norm.squeeze().item()) * 360.0
            angle_class = ANGLE_CLASS_LABELS[class_index]
            summary = summarize_vehicle_angle(angle_degrees, args.front_rear_width_degrees, angle_class)
            results.append({
                "file_path": str(path),
                "file_name": path.name,
                **summary,
                "model_angle_class": angle_class,
                "model_angle_class_index": class_index,
                "model_angle_class_confidence": round2(torch.softmax(class_logits, dim=1)[0, class_index].item()),
                "model_repo": args.repo_id,
                "model_weights": args.weights_file,
            })
    return results


def load_torch_state_dict(torch_module: Any, weights_path: str, device: Any) -> dict[str, Any]:
    try:
        state = torch_module.load(weights_path, map_location=device, weights_only=True)
    except TypeError:
        state = torch_module.load(weights_path, map_location=device)
    if isinstance(state, dict) and "state_dict" in state:
        state = state["state_dict"]
    if not isinstance(state, dict):
        raise RuntimeError(f"Weight file did not contain a state dict: {weights_path}")
    return {key.removeprefix("module."): value for key, value in state.items()}


def collect_image_paths(args: argparse.Namespace) -> list[str]:
    paths = list(args.images or [])
    if args.manifest:
        manifest_path = Path(args.manifest).expanduser().resolve()
        with manifest_path.open("r", encoding="utf-8") as handle:
            payload = json.load(handle)
        records = payload if isinstance(payload, list) else payload.get("records", [])
        paths.extend(str(item.get("file_path") or "") for item in records if isinstance(item, dict))
    paths = [path for path in paths if path]
    if args.limit:
        paths = paths[:args.limit]
    if not paths:
        raise ValueError("Tidak ada image path. Isi positional image atau --manifest.")
    return paths


def build_parser() -> argparse.ArgumentParser:
    root = Path(__file__).resolve().parents[1]
    default_model_dir = root / "models" / "vehicle-angle" / "fort-cyber"

    parser = argparse.ArgumentParser(description="Fort Cyber vehicle orientation pre-labeler for front/rear/side review.")
    parser.add_argument("images", nargs="*", help="Image path(s) to pre-label.")
    parser.add_argument("--manifest", help="Optional JSON manifest with file_path records.")
    parser.add_argument("--output", help="Write JSON output to this path instead of stdout.")
    parser.add_argument("--limit", type=int, default=0, help="Limit number of images processed.")
    parser.add_argument("--repo-id", default=DEFAULT_REPO_ID)
    parser.add_argument("--weights-file", default=DEFAULT_WEIGHTS_FILE)
    parser.add_argument("--model-dir", default=str(default_model_dir))
    parser.add_argument("--device", default="cpu", help="Torch device, for example cpu or cuda.")
    parser.add_argument("--front-rear-width-degrees", type=float, default=DEFAULT_FRONT_REAR_WIDTH_DEGREES)
    parser.add_argument("--map-angle", action="append", default=[], help="Map a raw angle without loading the model.")
    parser.add_argument("--serve-stdio", action="store_true", help="Keep the model loaded and serve JSON-line requests over stdin/stdout.")
    return parser


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()

    try:
        if args.serve_stdio:
            return serve_stdio(args)
        if args.map_angle:
            results = [
                summarize_vehicle_angle(angle, args.front_rear_width_degrees)
                for angle in args.map_angle
            ]
            payload = {"provider": PROVIDER, "mode": "map-angle", "results": results}
        else:
            payload = {
                "provider": PROVIDER,
                "mode": "infer",
                "repo_id": args.repo_id,
                "weights_file": args.weights_file,
                "results": infer_images(args),
            }
    except ModuleNotFoundError as exc:
        missing = exc.name or str(exc)
        raise SystemExit(
            f"Missing Python dependency '{missing}'. Install it for the selected Python runtime, "
            "for example: python -m pip install timm"
        ) from exc

    encoded = json.dumps(payload, ensure_ascii=False, indent=2)
    if args.output:
        output_path = Path(args.output).expanduser().resolve()
        output_path.parent.mkdir(parents=True, exist_ok=True)
        output_path.write_text(encoded + "\n", encoding="utf-8")
    else:
        print(encoded)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
