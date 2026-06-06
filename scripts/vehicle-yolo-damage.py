import argparse
import json
import sys
import tempfile
import time
from pathlib import Path

OCR_ENGINE = None
OCR_SETUP_ERROR = None


def emit(payload):
    print(json.dumps(payload, ensure_ascii=False))


def image_meta(image_path):
    try:
        from PIL import Image

        with Image.open(image_path) as image:
            return {"width": image.width, "height": image.height}
    except Exception:
        return {"width": 0, "height": 0}


def detect_interior_dashboard(arr):
    try:
        import cv2
        import numpy as np
        import numpy as np

        h, w = arr.shape[:2]
        gray = cv2.cvtColor(arr, cv2.COLOR_RGB2GRAY)
        hsv = cv2.cvtColor(arr, cv2.COLOR_RGB2HSV)

        cluster_gray = gray[int(h * 0.30):int(h * 0.58), int(w * 0.43):int(w * 0.86)]
        cluster_hsv = hsv[int(h * 0.30):int(h * 0.58), int(w * 0.43):int(w * 0.86)]
        lower_gray = gray[int(h * 0.38):int(h * 0.92), int(w * 0.25):int(w * 0.90)]
        if cluster_gray.size == 0 or lower_gray.size == 0:
            return None

        cluster_dark = float((cluster_gray < 65).mean())
        cluster_bright = float((cluster_gray > 145).mean())
        cluster_low_sat = float((cluster_hsv[:, :, 1] < 95).mean())
        cluster_edges = float((cv2.Canny(cluster_gray, 60, 140) > 0).mean())
        lower_dark = float((lower_gray < 75).mean())
        lower_edges = float((cv2.Canny(lower_gray, 60, 140) > 0).mean())
        lower_rgb = arr[int(h * 0.35):int(h * 0.90), :]
        lower_red = 0.0
        if lower_rgb.size:
            lower_r = lower_rgb[:, :, 0].astype(np.int16)
            lower_g = lower_rgb[:, :, 1].astype(np.int16)
            lower_b = lower_rgb[:, :, 2].astype(np.int16)
            lower_red = float(((lower_r > 120) & ((lower_r - lower_g) > 35) & ((lower_r - lower_b) > 25)).mean())
        aspect_ratio = w / max(1, h)
        # Red exterior side photos can look like a dark dashboard crop because the
        # windows/paint dominate the same lower-middle region. Keep dashboard
        # detection conservative when a wide frame is visibly red bodywork.
        if aspect_ratio >= 1.25 and lower_red >= 0.18:
            return None

        # High-precision dashboard guard: a real dashboard/odometer photo usually has a
        # dark steering-wheel/instrument area in the lower-middle frame. Exterior vehicle
        # photos can also be dark, so require both cabin darkness and moderate screen/gauge edges.
        score = (
            (cluster_dark * 0.34)
            + (lower_dark * 0.34)
            + (min(cluster_edges, 0.18) / 0.18 * 0.18)
            + (min(cluster_bright, 0.24) / 0.24 * 0.08)
            + (cluster_low_sat * 0.06)
        )
        dark_dashboard = (
            aspect_ratio <= 1.9
            and
            cluster_dark >= 0.50
            and lower_dark >= 0.58
            and 0.075 <= cluster_edges <= 0.19
            and lower_edges <= 0.14
        )
        low_edge_dark_dashboard = (
            aspect_ratio <= 1.55
            and cluster_dark >= 0.75
            and lower_dark >= 0.75
            and 0.035 <= cluster_edges <= 0.095
            and lower_edges <= 0.08
        )
        bright_instrument_dashboard = (
            aspect_ratio <= 1.6
            and
            cluster_dark >= 0.28
            and
            cluster_bright >= 0.42
            and cluster_low_sat >= 0.72
            and 0.09 <= cluster_edges <= 0.18
            and lower_dark >= 0.35
            and lower_edges <= 0.14
        )
        wide_ambient_dashboard = (
            aspect_ratio > 1.9
            and 0.025 <= lower_red <= 0.12
            and cluster_dark >= 0.30
            and lower_dark >= 0.50
            and lower_edges <= 0.13
        )
        if not (dark_dashboard or low_edge_dark_dashboard or bright_instrument_dashboard or wide_ambient_dashboard):
            return None

        return {
            "detected_view": "interior_dashboard",
            "confidence": round(float(min(0.91, max(0.82, 0.74 + score * 0.2))), 3),
            "evidence": "area steering wheel/instrument cluster gelap terlihat dominan, sehingga foto diklasifikasi sebagai dashboard/interior",
            "signals": {
                "interior_dashboard_score": round(float(score), 3),
                "cluster_dark_ratio": round(float(cluster_dark), 3),
                "cluster_bright_ratio": round(float(cluster_bright), 3),
                "cluster_edge_ratio": round(float(cluster_edges), 3),
                "lower_dark_ratio": round(float(lower_dark), 3),
                "lower_edge_ratio": round(float(lower_edges), 3),
                "lower_red_ratio": round(float(lower_red), 3),
            },
        }
    except Exception:
        return None


def detect_document_view(arr):
    try:
        import cv2
        import numpy as np

        h, w = arr.shape[:2]
        if h <= 0 or w <= 0:
            return None

        gray = cv2.cvtColor(arr, cv2.COLOR_RGB2GRAY)
        hsv = cv2.cvtColor(arr, cv2.COLOR_RGB2HSV)
        saturation = hsv[:, :, 1]
        value = hsv[:, :, 2]
        edges = cv2.Canny(gray, 60, 150)

        # Documents/STNK photos in this flow usually have a large paper/card area
        # with dense printed text. Vehicle exterior photos can also have bright
        # regions, so require both paper-like coverage and dense small edges.
        paper_mask = ((value > 135) & (saturation < 120)).astype("uint8")
        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (13, 13))
        closed = cv2.morphologyEx(paper_mask, cv2.MORPH_CLOSE, kernel)
        count, labels, stats, _centroids = cv2.connectedComponentsWithStats(closed, 8)

        best_area_ratio = 0.0
        best_box_ratio = None
        best_width_ratio = 0.0
        best_height_ratio = 0.0
        for label in range(1, count):
            x, y, bw, bh, area = stats[label]
            area_ratio = float(area) / max(1, w * h)
            if area_ratio <= best_area_ratio:
                continue
            if bw / max(1, w) < 0.36 or bh / max(1, h) < 0.42:
                continue
            best_area_ratio = area_ratio
            best_width_ratio = bw / max(1, w)
            best_height_ratio = bh / max(1, h)
            best_box_ratio = [
                round(float(x) / max(1, w), 3),
                round(float(y) / max(1, h), 3),
                round(float(x + bw) / max(1, w), 3),
                round(float(y + bh) / max(1, h), 3),
            ]

        edge_ratio = float((edges > 0).mean())
        text_dark_ratio = float(((gray < 115) & (edges > 0)).mean())
        center = gray[int(h * 0.12):int(h * 0.88), int(w * 0.12):int(w * 0.88)]
        center_edges = edges[int(h * 0.12):int(h * 0.88), int(w * 0.12):int(w * 0.88)]
        center_edge_ratio = float((center_edges > 0).mean()) if center_edges.size else 0.0
        center_mid_dark = float(((center > 35) & (center < 170)).mean()) if center.size else 0.0

        aspect_ratio = w / max(1, h)
        blackbar_ratio = float((gray < 25).mean())
        full_frame_paper = best_width_ratio >= 0.95 and best_height_ratio >= 0.95
        dense_print_signal = text_dark_ratio >= 0.085 or (edge_ratio >= 0.20 and center_edge_ratio >= 0.20)
        portrait_document_screenshot = (
            aspect_ratio <= 0.72
            and blackbar_ratio >= 0.16
            and best_area_ratio >= 0.45
            and center_edge_ratio >= 0.08
        )
        stnk_document = (
            0.45 <= aspect_ratio <= 2.20
            and best_area_ratio >= 0.55
            and best_width_ratio >= 0.70
            and best_height_ratio >= 0.70
            and edge_ratio >= 0.07
            and center_edge_ratio >= 0.08
            and text_dark_ratio >= 0.015
            and center_mid_dark >= 0.32
        )
        vehicle_like_full_frame_false_positive = (
            aspect_ratio >= 0.70
            and (full_frame_paper or best_width_ratio >= 0.95)
            and blackbar_ratio < 0.14
            and not stnk_document
        )
        document_like = (
            not vehicle_like_full_frame_false_positive
            and (
                portrait_document_screenshot
                or stnk_document
                or (
                    best_area_ratio >= 0.33
                    and edge_ratio >= 0.045
                    and center_edge_ratio >= 0.045
                    and center_mid_dark >= 0.18
                    and dense_print_signal
                )
            )
        )
        if not document_like:
            return None

        score = min(0.91, 0.68 + min(best_area_ratio, 0.75) * 0.16 + min(center_edge_ratio, 0.12) * 0.6)
        return {
            "detected_view": "document",
            "confidence": round(float(max(0.78, score)), 3),
            "evidence": "area dokumen/kertas besar dengan pola teks rapat terdeteksi",
            "signals": {
                "document_area_ratio": round(float(best_area_ratio), 3),
                "document_box_ratio": best_box_ratio,
                "edge_ratio": round(float(edge_ratio), 3),
                "center_edge_ratio": round(float(center_edge_ratio), 3),
                "text_dark_ratio": round(float(text_dark_ratio), 3),
                "center_mid_dark_ratio": round(float(center_mid_dark), 3),
                "blackbar_ratio": round(float(blackbar_ratio), 3),
            },
        }
    except Exception:
        return None


def detect_speedometer_view(arr):
    try:
        import cv2
        import numpy as np

        h, w = arr.shape[:2]
        if h <= 0 or w <= 0:
            return None

        gray = cv2.cvtColor(arr, cv2.COLOR_RGB2GRAY)
        hsv = cv2.cvtColor(arr, cv2.COLOR_RGB2HSV)
        center = gray[int(h * 0.18):int(h * 0.78), int(w * 0.04):int(w * 0.96)]
        if center.size == 0:
            return None

        circles = cv2.HoughCircles(
            cv2.medianBlur(center, 5),
            cv2.HOUGH_GRADIENT,
            dp=1.2,
            minDist=max(80, int(w * 0.28)),
            param1=80,
            param2=28,
            minRadius=max(35, int(min(w, h) * 0.08)),
            maxRadius=max(55, int(min(w, h) * 0.22)),
        )
        circle_count = 0 if circles is None else min(4, len(np.round(circles[0, :]).astype("int")))
        cyan_mask = (
            (hsv[:, :, 0] >= 75)
            & (hsv[:, :, 0] <= 105)
            & (hsv[:, :, 1] >= 45)
            & (hsv[:, :, 2] >= 90)
        )
        cyan_ratio = float(cyan_mask.mean())
        edge_ratio = float((cv2.Canny(center, 60, 150) > 0).mean())
        dark_ratio = float((center < 95).mean())
        aspect_ratio = w / max(1, h)
        lower_rgb = arr[int(h * 0.36):int(h * 0.88), :]
        lower_red = 0.0
        if lower_rgb.size:
            lower_r = lower_rgb[:, :, 0].astype(np.int16)
            lower_g = lower_rgb[:, :, 1].astype(np.int16)
            lower_b = lower_rgb[:, :, 2].astype(np.int16)
            lower_red = float(((lower_r > 120) & ((lower_r - lower_g) > 35) & ((lower_r - lower_b) > 25)).mean())

        if circle_count >= 2:
            speedometer_like = cyan_ratio >= 0.06 and edge_ratio <= 0.14 and dark_ratio >= 0.50
        else:
            speedometer_like = cyan_ratio >= 0.075 and 0.045 <= edge_ratio <= 0.14 and dark_ratio >= 0.35
        # Portrait exterior rear photos can have red tail lamps and circular shapes that look
        # like gauges. Keep that guard, but do not suppress a strong digital cluster.
        if aspect_ratio < 0.95 and lower_red >= 0.001 and not (cyan_ratio >= 0.08 and edge_ratio >= 0.04 and dark_ratio >= 0.50):
            speedometer_like = False
        if not speedometer_like:
            return None

        return {
            "detected_view": "speedometer",
            "confidence": 0.88 if circle_count >= 2 else 0.8,
            "evidence": "cluster speedometer/odometer dengan dua gauge digital terlihat jelas",
            "signals": {
                "circle_count": int(circle_count),
                "cyan_ratio": round(float(cyan_ratio), 3),
                "edge_ratio": round(float(edge_ratio), 3),
                "dark_ratio": round(float(dark_ratio), 3),
                "lower_red_ratio": round(float(lower_red), 3),
            },
        }
    except Exception:
        return None


def looks_like_vin(value):
    import re

    normalized = normalize_plate_number(value).replace("O", "0").replace("I", "1")
    if re.search(r"JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER", normalize_plate_number(value)):
        return ""
    matches = re.findall(r"[A-HJ-NPR-Z0-9]{17}", normalized)
    for match in matches:
        if sum(ch.isdigit() for ch in match) >= 5 and sum(ch.isalpha() for ch in match) >= 5:
            return match
    return ""


def detect_vin_view(image_path, arr):
    try:
        import cv2
        import numpy as np
        from PIL import Image, ImageEnhance

        h, w = arr.shape[:2]
        gray = cv2.cvtColor(arr, cv2.COLOR_RGB2GRAY)
        center = gray[int(h * 0.15):int(h * 0.78), int(w * 0.18):int(w * 0.95)]
        if center.size == 0:
            return None
        dark_mask = (center < 70).astype("uint8")
        count, _labels, stats, _centroids = cv2.connectedComponentsWithStats(dark_mask, 8)
        dark_band = False
        for label in range(1, count):
            _x, _y, bw, bh, area = stats[label]
            if area < center.size * 0.015:
                continue
            wr = bw / max(1, center.shape[1])
            hr = bh / max(1, center.shape[0])
            if wr >= 0.24 and 0.025 <= hr <= 0.85:
                dark_band = True
                break
        if not dark_band:
            return None

        engine = get_ocr_engine()
        if engine is None:
            return None
        image = Image.open(image_path).convert("RGB")
        max_ocr_side = 1280
        if max(image.size) > max_ocr_side:
            image.thumbnail((max_ocr_side, max_ocr_side), Image.Resampling.LANCZOS)
        width, height = image.size
        crops = [
            ("full", image),
            ("vin_band", image.crop((int(width * 0.25), int(height * 0.16), int(width * 0.96), int(height * 0.70)))),
        ]
        candidates = []
        for crop_name, crop in crops:
            crop = ImageEnhance.Contrast(crop).enhance(1.9)
            crop = ImageEnhance.Sharpness(crop).enhance(1.8)
            result, _elapsed = engine(crop)
            for item in result or []:
                if len(item) < 3:
                    continue
                vin = looks_like_vin(item[1])
                if not vin:
                    continue
                candidates.append({
                    "vin": vin,
                    "text": str(item[1] or "").strip(),
                    "confidence": to_float(item[2], 0.0),
                    "source_crop": crop_name,
                })
        if not candidates:
            return None
        candidates.sort(key=lambda item: item["confidence"], reverse=True)
        best = candidates[0]
        return {
            "detected_view": "vin",
            "confidence": round(float(max(0.82, min(0.96, best["confidence"] + 0.1))), 3),
            "evidence": f"nomor rangka/VIN terbaca: {best['vin']}",
            "signals": {
                "vin_text": best["vin"],
                "vin_source_crop": best["source_crop"],
            },
        }
    except Exception:
        return None


def detect_rear_spare_view(arr):
    try:
        import cv2
        import numpy as np

        h, w = arr.shape[:2]
        if h <= 0 or w <= 0 or (w / max(1, h)) > 0.95:
            return None
        rgb_lower = arr[int(h * 0.35):int(h * 0.88), :]
        if rgb_lower.size:
            rr = rgb_lower[:, :, 0].astype(np.int16)
            gg = rgb_lower[:, :, 1].astype(np.int16)
            bb = rgb_lower[:, :, 2].astype(np.int16)
            rear_red_ratio = float(((rr > 120) & ((rr - gg) > 35) & ((rr - bb) > 25)).mean())
            if rear_red_ratio < 0.001:
                return None
        gray = cv2.cvtColor(arr, cv2.COLOR_RGB2GRAY)
        roi_y1, roi_y2 = int(h * 0.22), int(h * 0.72)
        roi_x1, roi_x2 = int(w * 0.16), int(w * 0.84)
        roi = gray[roi_y1:roi_y2, roi_x1:roi_x2]
        if roi.size == 0:
            return None
        circles = cv2.HoughCircles(
            cv2.medianBlur(roi, 5),
            cv2.HOUGH_GRADIENT,
            dp=1.2,
            minDist=max(80, int(w * 0.35)),
            param1=80,
            param2=26,
            minRadius=max(70, int(min(w, h) * 0.14)),
            maxRadius=max(95, int(min(w, h) * 0.34)),
        )
        if circles is None:
            return None
        for x, y, radius in np.round(circles[0, :]).astype("int"):
            xr = (x + roi_x1) / max(1, w)
            yr = (y + roi_y1) / max(1, h)
            radius_ratio = radius / max(1, min(w, h))
            # Rear spare-wheel covers sit around the middle/lower half of the tailgate.
            # Front grilles/emblems can also form strong circles, but they tend to be
            # higher in the frame.
            if 0.32 <= xr <= 0.68 and 0.49 <= yr <= 0.68 and radius_ratio <= 0.24:
                return {
                    "detected_view": "rear",
                    "confidence": 0.84,
                    "evidence": "ban serep/cover bulat dominan di tengah pintu belakang, sehingga foto diklasifikasi sebagai rear",
                    "signals": {
                        "rear_spare_center": [round(float(xr), 3), round(float(yr), 3)],
                        "rear_spare_radius": int(radius),
                        "rear_spare_radius_ratio": round(float(radius_ratio), 3),
                    },
                }
        return None
    except Exception:
        return None


def detect_vehicle_view(image_path, expected_view=""):
    try:
        import cv2
        import numpy as np
        from PIL import Image

        image = Image.open(image_path).convert("RGB")
        width, height = image.size
        scale = min(1.0, 900 / max(width, height))
        if scale < 1:
            image = image.resize((int(width * scale), int(height * scale)))
        arr = np.array(image)
        h, w = arr.shape[:2]
        document_detection = detect_document_view(arr)
        if document_detection:
            return document_detection
        vin_detection = detect_vin_view(image_path, arr)
        if vin_detection:
            return vin_detection
        speedometer_detection = detect_speedometer_view(arr)
        if speedometer_detection:
            return speedometer_detection
        interior_detection = detect_interior_dashboard(arr)
        if interior_detection:
            if expected_view in ("front", "rear", "left_side", "right_side", "side", "front_angle") and float(interior_detection.get("confidence") or 0) < 0.90:
                interior_detection = None
            else:
                return interior_detection
        rear_spare_detection = detect_rear_spare_view(arr)
        if rear_spare_detection:
            return rear_spare_detection

        r = arr[:, :, 0].astype(np.int16)
        g = arr[:, :, 1].astype(np.int16)
        b = arr[:, :, 2].astype(np.int16)
        yy = np.arange(h)[:, None] / max(1, h)
        hsv = cv2.cvtColor(arr, cv2.COLOR_RGB2HSV)

        def side_front_brightness(side):
            if side == "left":
                x1, x2 = 0, int(w * 0.24)
            else:
                x1, x2 = int(w * 0.76), w
            crop = hsv[int(h * 0.35):int(h * 0.78), x1:x2]
            if crop.size == 0:
                return 0.0
            return float(((crop[:, :, 2] > 145) & (crop[:, :, 1] < 110)).mean())

        left_front_brightness = side_front_brightness("left")
        right_front_brightness = side_front_brightness("right")

        def has_front_brightness_support(side):
            same = left_front_brightness if side == "left" else right_front_brightness
            other = right_front_brightness if side == "left" else left_front_brightness
            return same >= 0.12 and same >= other * 0.65

        def detect_front_wheel_side():
            gray = cv2.cvtColor(arr, cv2.COLOR_RGB2GRAY)
            y_offset = int(h * 0.48)
            wheel_roi = gray[y_offset:int(h * 0.95), :]
            if wheel_roi.size == 0:
                return None
            circles = cv2.HoughCircles(
                cv2.medianBlur(wheel_roi, 5),
                cv2.HOUGH_GRADIENT,
                dp=1.2,
                minDist=max(80, int(w * 0.25)),
                param1=80,
                param2=25,
                minRadius=max(22, int(min(w, h) * 0.045)),
                maxRadius=max(90, int(min(w, h) * 0.14)),
            )
            if circles is None:
                return None
            candidates = []
            for x, y, radius in np.round(circles[0, :]).astype("int"):
                x1 = max(0, x - radius)
                x2 = min(w, x + radius)
                y1 = max(0, y - radius)
                y2 = min(wheel_roi.shape[0], y + radius)
                patch = wheel_roi[y1:y2, x1:x2]
                if patch.size == 0:
                    continue
                dark_ratio = float((patch < 85).mean())
                xr = x / max(1, w)
                yr = (y + y_offset) / max(1, h)
                if dark_ratio < 0.25 or yr < 0.55:
                    continue
                edge_bias = 1.2 if xr <= 0.42 or xr >= 0.58 else 0.7
                score = float(radius) * dark_ratio * edge_bias
                candidates.append({
                    "x": float(xr),
                    "y": float(yr),
                    "radius": int(radius),
                    "dark_ratio": dark_ratio,
                    "score": score,
                })
            if not candidates:
                return None
            best_wheel = max(candidates, key=lambda item: item["score"])
            if best_wheel["x"] <= 0.42:
                return {"side": "left", **best_wheel}
            if best_wheel["x"] >= 0.58:
                return {"side": "right", **best_wheel}
            return None

        front_wheel_side = detect_front_wheel_side()

        red_mask = (
            (yy >= 0.34)
            & (yy <= 0.78)
            & (r > 105)
            & ((r - g) > 42)
            & ((r - b) > 32)
            & (r > g * 1.35)
            & (r > b * 1.25)
        ).astype("uint8")

        count, labels, stats, centroids = cv2.connectedComponentsWithStats(red_mask, 8)
        left_score = 0.0
        right_score = 0.0
        tail_left_score = 0.0
        tail_right_score = 0.0
        front_left_score = 0.0
        front_right_score = 0.0
        components = []
        for label in range(1, count):
            x, y, comp_w, comp_h, area = stats[label]
            if area < 18:
                continue
            cx, cy = centroids[label]
            xr = cx / max(1, w)
            yr = cy / max(1, h)
            wr = comp_w / max(1, w)
            hr = comp_h / max(1, h)
            if wr > 0.16 or hr > 0.22:
                continue
            if 0.25 < xr < 0.75:
                continue
            component_pixels = arr[labels == label]
            brightness = float(component_pixels[:, 0].mean()) / 255.0 if len(component_pixels) else 0.0
            edge_weight = max(0.25, abs(xr - 0.5) * 2)
            lower_body_weight = 1.2 if yr >= 0.45 else 0.8
            score = float(area) * edge_weight * lower_body_weight * max(0.35, brightness)
            side = "left" if xr < 0.5 else "right"
            if side == "left":
                left_score += score
            else:
                right_score += score
            # Large/high red regions are often red body paint, hood reflection, or another red car
            # in the background. Keep a stricter score for tail-lamp orientation.
            edge_tail_lamp = (xr < 0.08 or xr > 0.92) and yr >= 0.35 and area <= 420
            tail_candidate = edge_tail_lamp or not (area > 100 and yr < 0.43)
            if tail_candidate and side == "left":
                tail_left_score += score
            elif tail_candidate and side == "right":
                tail_right_score += score
            elif not tail_candidate and side == "left":
                front_left_score += score
            elif not tail_candidate and side == "right":
                front_right_score += score
            components.append({
                "side": side,
                "score": round(score, 2),
                "tail_candidate": bool(tail_candidate),
                "center": [round(float(xr), 3), round(float(yr), 3)],
                "area": int(area),
            })

        detected_view = "unknown"
        confidence = 0.0
        evidence = "tidak ada sinyal orientasi sisi yang cukup"
        side_left_score = tail_left_score
        side_right_score = tail_right_score
        best = max(side_left_score, side_right_score)
        other = min(side_left_score, side_right_score)
        largest_component = max(components, key=lambda item: item["score"], default=None)

        def same_side_red_looks_like_front(side):
            side_components = [item for item in components if item.get("side") == side]
            if not side_components:
                return False
            best_component = max(side_components, key=lambda item: item["score"])
            center_y = float(best_component.get("center", [0.5, 0.5])[1])
            # True tail lamps on clean side-profile photos tend to be larger vertical blocks
            # around mid-height. Front bumper/reflector noise is usually smaller or lower.
            return int(best_component.get("area") or 0) <= 500 or center_y >= 0.62

        single_large_red_body = (
            largest_component is not None
            and largest_component["score"] >= 900
            and other < 50
            and float(largest_component.get("center", [0.5, 0.5])[1]) <= 0.58
        )
        if single_large_red_body:
            if largest_component["side"] == "right":
                detected_view = "right_side"
                evidence = "area body/front merah besar dominan di kanan frame, sehingga front kendaraan mengarah kanan"
            else:
                detected_view = "left_side"
                evidence = "area body/front merah besar dominan di kiri frame, sehingga front kendaraan mengarah kiri"
            confidence = 0.78
        elif best >= 5 and best >= other * 1.25:
            portrait_rear_candidate = (
                (w / max(1, h)) <= 0.9
                and best >= 900
                and largest_component is not None
                and largest_component.get("tail_candidate")
                and float(largest_component.get("center", [0.5, 0.5])[1]) >= 0.48
            )
            if portrait_rear_candidate:
                detected_view = "rear"
                evidence = "lampu belakang besar di tepi frame pada foto portrait, sehingga foto diklasifikasi sebagai rear"
                confidence = 0.82
            elif (
                front_wheel_side
                and front_wheel_side.get("side") == "left"
                and ((w / max(1, h)) >= 1.2 or float(front_wheel_side.get("x") or 0) >= 0.28)
                and has_front_brightness_support("left")
                and same_side_red_looks_like_front("left")
                and side_left_score > side_right_score
                and side_left_score < 1600
            ):
                detected_view = "left_side"
                evidence = "sinyal merah kiri lebih cocok sebagai bumper/front karena roda depan dominan di kiri frame"
                confidence = 0.82
            elif (
                front_wheel_side
                and front_wheel_side.get("side") == "right"
                and ((w / max(1, h)) >= 1.2 or float(front_wheel_side.get("x") or 1) <= 0.72)
                and has_front_brightness_support("right")
                and same_side_red_looks_like_front("right")
                and side_right_score > side_left_score
                and side_right_score < 1600
            ):
                detected_view = "right_side"
                evidence = "sinyal merah kanan lebih cocok sebagai bumper/front karena roda depan dominan di kanan frame"
                confidence = 0.82
            elif side_left_score > side_right_score:
                detected_view = "right_side"
                evidence = "lampu belakang merah dominan di kiri frame, sehingga front kendaraan mengarah kanan"
                confidence = min(0.92, 0.55 + (best - other) / max(best, 1) * 0.37)
            else:
                detected_view = "left_side"
                evidence = "lampu belakang merah dominan di kanan frame, sehingga front kendaraan mengarah kiri"
                confidence = min(0.92, 0.55 + (best - other) / max(best, 1) * 0.37)
        else:
            front_best = max(front_left_score, front_right_score)
            front_other = min(front_left_score, front_right_score)
            if front_best >= 250 and front_best >= front_other * 1.5:
                if front_left_score > front_right_score:
                    detected_view = "left_side"
                    evidence = "sinyal front/body merah dominan di kiri frame, sehingga front kendaraan mengarah kiri"
                else:
                    detected_view = "right_side"
                    evidence = "sinyal front/body merah dominan di kanan frame, sehingga front kendaraan mengarah kanan"
                confidence = min(0.84, 0.5 + (front_best - front_other) / max(front_best, 1) * 0.34)

        if detected_view == "unknown" and (w / max(1, h)) >= 1.25:
            gray = cv2.cvtColor(arr, cv2.COLOR_RGB2GRAY)
            hsv = cv2.cvtColor(arr, cv2.COLOR_RGB2HSV)
            y1, y2 = int(h * 0.34), int(h * 0.78)
            left_gray = gray[y1:y2, :int(w * 0.22)]
            right_gray = gray[y1:y2, int(w * 0.78):]
            left_hsv = hsv[y1:y2, :int(w * 0.22)]
            right_hsv = hsv[y1:y2, int(w * 0.78):]
            left_bright = float(((left_gray > 150) & (left_hsv[:, :, 1] < 120)).mean()) if left_gray.size else 0.0
            right_bright = float(((right_gray > 150) & (right_hsv[:, :, 1] < 120)).mean()) if right_gray.size else 0.0
            left_edge = float((cv2.Canny(left_gray, 60, 140) > 0).mean()) if left_gray.size else 0.0
            right_edge = float((cv2.Canny(right_gray, 60, 140) > 0).mean()) if right_gray.size else 0.0
            if max(left_bright, right_bright) >= 0.24 and abs(left_bright - right_bright) >= 0.12:
                if right_bright > left_bright:
                    detected_view = "right_side"
                    evidence = "profil kendaraan lebar dengan area headlamp/front lebih terang di kanan frame"
                else:
                    detected_view = "left_side"
                    evidence = "profil kendaraan lebar dengan area headlamp/front lebih terang di kiri frame"
                confidence = 0.66
            elif max(left_bright, right_bright) < 0.24 and abs(left_edge - right_edge) >= 0.025:
                if left_edge > right_edge:
                    detected_view = "left_side"
                    evidence = "profil kendaraan samping dengan kontur front lebih kuat di kiri frame"
                else:
                    detected_view = "right_side"
                    evidence = "profil kendaraan samping dengan kontur front lebih kuat di kanan frame"
                confidence = 0.58 if abs(left_edge - right_edge) < 0.055 else 0.62
            else:
                body_band = gray[int(h * 0.28):int(h * 0.85), :]
                dark_body = (body_band < 85).astype("uint8")
                count, _labels, stats, centroids = cv2.connectedComponentsWithStats(dark_body, 8)
                best_body = None
                band_area = max(1, dark_body.shape[0] * dark_body.shape[1])
                for label in range(1, count):
                    x, y, comp_w, comp_h, area = stats[label]
                    area_ratio = float(area) / band_area
                    if area_ratio < 0.28 or comp_w / max(1, w) < 0.55:
                        continue
                    if best_body is None or area_ratio > best_body["area_ratio"]:
                        best_body = {
                            "area_ratio": area_ratio,
                            "x1": x / max(1, w),
                            "x2": (x + comp_w) / max(1, w),
                            "cx": centroids[label][0] / max(1, w)
                        }
                if best_body and best_body["x1"] <= 0.08 and best_body["x2"] <= 0.88:
                    detected_view = "right_side"
                    evidence = "profil kendaraan gelap memanjang dengan front/hood dominan di kiri frame"
                    confidence = 0.6
                elif best_body and best_body["x1"] >= 0.12 and best_body["x2"] >= 0.92:
                    detected_view = "left_side"
                    evidence = "profil kendaraan gelap memanjang dengan front/hood dominan di kanan frame"
                    confidence = 0.6

        if detected_view == "unknown" and front_wheel_side and max(left_front_brightness, right_front_brightness) >= 0.32:
            wheel_x = float(front_wheel_side.get("x") or 0.5)
            if wheel_x <= 0.18:
                detected_view = "right_side"
                evidence = "foto side-angle dengan roda depan sangat dominan di kiri frame, sehingga front kendaraan mengarah kiri"
                confidence = 0.6
            elif wheel_x >= 0.82:
                detected_view = "left_side"
                evidence = "foto side-angle dengan roda depan sangat dominan di kanan frame, sehingga front kendaraan mengarah kanan"
                confidence = 0.6

        return {
            "detected_view": detected_view,
            "confidence": round(float(confidence), 3),
            "evidence": evidence,
            "signals": {
                "left_red_score": round(float(left_score), 2),
                "right_red_score": round(float(right_score), 2),
                "tail_left_score": round(float(tail_left_score), 2),
                "tail_right_score": round(float(tail_right_score), 2),
                "front_left_score": round(float(front_left_score), 2),
                "front_right_score": round(float(front_right_score), 2),
                "wide_side_profile": bool((w / max(1, h)) >= 1.65),
                "left_front_brightness": round(float(left_front_brightness), 3),
                "right_front_brightness": round(float(right_front_brightness), 3),
                "front_wheel_side": {
                    **front_wheel_side,
                    "x": round(float(front_wheel_side["x"]), 3),
                    "y": round(float(front_wheel_side["y"]), 3),
                    "dark_ratio": round(float(front_wheel_side["dark_ratio"]), 3),
                    "score": round(float(front_wheel_side["score"]), 2),
                } if front_wheel_side else None,
                "components": sorted(components, key=lambda item: item["score"], reverse=True)[:6],
            },
        }
    except Exception as exc:
        return {
            "detected_view": "unknown",
            "confidence": 0.0,
            "evidence": f"view detector gagal: {exc}",
            "signals": {},
        }


def normalize_plate_number(value):
    return "".join(ch for ch in str(value or "").upper() if ch.isalnum())


def normalize_plate_for_ocr_compare(value):
    normalized = normalize_plate_number(value)
    import re

    match = re.search(r"^([A-Z]{0,2})([0-9]{1,4})([A-Z0-9]{0,3})$", normalized)
    if not match:
        return normalized
    prefix, digits, suffix = match.groups()
    suffix = suffix.replace("0", "O").replace("1", "I").replace("2", "Z").replace("5", "S").replace("8", "B")
    return f"{prefix}{digits}{suffix}"


def near_expected_plate_match(expected_plate, actual_plate, confidence=0.0):
    expected_normalized = normalize_plate_number(expected_plate)
    actual_normalized = normalize_plate_number(actual_plate)
    if not expected_normalized or not actual_normalized:
        return False
    if normalize_plate_for_ocr_compare(expected_normalized) == normalize_plate_for_ocr_compare(actual_normalized):
        return True
    import re

    expected_parts = re.search(r"^([A-Z]{1,2})([0-9]{1,4})([A-Z]{1,3})$", expected_normalized)
    actual_parts = re.search(r"^([A-Z]{0,2})([0-9]{1,4})([A-Z]{1,3})$", actual_normalized)
    if not expected_parts or not actual_parts:
        return False
    same_prefix = not actual_parts.group(1) or actual_parts.group(1) == expected_parts.group(1)
    same_digits = actual_parts.group(2) == expected_parts.group(2)
    expected_suffix = expected_parts.group(3)
    actual_suffix = actual_parts.group(3)
    if len(expected_suffix) != len(actual_suffix):
        return False
    suffix_distance = sum(1 for left, right in zip(actual_suffix, expected_suffix) if left != right)
    return same_prefix and same_digits and suffix_distance <= 1 and float(confidence or 0.0) >= 0.75


def looks_like_indonesian_vehicle_plate(value):
    import re

    normalized = normalize_plate_number(value)
    return bool(re.search(r"^[A-Z]{1,2}[0-9]{1,4}[A-Z]{1,3}$", normalized))


def looks_like_date_watermark(value):
    normalized = normalize_plate_number(value)
    if not normalized:
        return False
    month_tokens = (
        "JANUARY",
        "FEBRUARY",
        "MARCH",
        "APRIL",
        "MAY",
        "JUNE",
        "JULY",
        "AUGUST",
        "SEPTEMBER",
        "SEPTEMB",
        "SEP",
        "OCTOBER",
        "NOVEMBER",
        "DECEMBER",
    )
    return any(token in normalized for token in month_tokens)


def get_ocr_engine():
    global OCR_ENGINE, OCR_SETUP_ERROR
    if OCR_ENGINE is not None or OCR_SETUP_ERROR is not None:
        return OCR_ENGINE
    try:
        from rapidocr_onnxruntime import RapidOCR

        OCR_ENGINE = RapidOCR()
    except Exception as exc:
        OCR_SETUP_ERROR = str(exc)
        OCR_ENGINE = None
    return OCR_ENGINE


def build_plate_ocr_unknown(evidence):
    return {
        "text": "",
        "normalized": "",
        "confidence": 0.0,
        "status": "unknown",
        "candidates": [],
        "evidence": evidence,
    }


def detect_license_plate_text(image_path, quick=False, expected_view="", expected_plate=""):
    engine = get_ocr_engine()
    if engine is None:
        return build_plate_ocr_unknown(f"OCR lokal belum siap: {OCR_SETUP_ERROR or 'rapidocr tidak tersedia'}")
    try:
        from PIL import Image, ImageEnhance, ImageOps

        image = ImageOps.exif_transpose(Image.open(image_path)).convert("RGB")
        max_ocr_side = 1120
        if max(image.size) > max_ocr_side:
            image.thumbnail((max_ocr_side, max_ocr_side), Image.Resampling.LANCZOS)
        width, height = image.size
        front_crops = [
            ("front_plate_band", image.crop((int(width * 0.18), int(height * 0.55), int(width * 0.82), int(height * 0.86)))),
            ("front_plate_lower_right", image.crop((int(width * 0.50), int(height * 0.62), width, int(height * 0.92)))),
            ("front_plate_lower_left", image.crop((0, int(height * 0.62), int(width * 0.45), int(height * 0.90)))),
            ("front_plate_tight", image.crop((int(width * 0.28), int(height * 0.64), int(width * 0.72), int(height * 0.82)))),
            ("front_plate_angle_left", image.crop((0, int(height * 0.58), int(width * 0.42), int(height * 0.76)))),
            ("front_plate_angle_right", image.crop((int(width * 0.58), int(height * 0.58), width, int(height * 0.76)))),
        ]
        rear_crops = [
            ("rear_plate_lower_center", image.crop((int(width * 0.18), int(height * 0.62), int(width * 0.82), int(height * 0.90)))),
            ("rear_plate_center", image.crop((int(width * 0.20), int(height * 0.35), int(width * 0.80), int(height * 0.67)))),
            ("rear_plate_left_tight", image.crop((0, int(height * 0.45), int(width * 0.38), int(height * 0.68)))),
            ("rear_plate_right_tight", image.crop((int(width * 0.58), int(height * 0.45), int(width * 0.98), int(height * 0.68)))),
            ("rear_plate_low_tight", image.crop((int(width * 0.28), int(height * 0.68), int(width * 0.72), int(height * 0.86)))),
            ("rear_plate_lower_band", image.crop((int(width * 0.08), int(height * 0.58), int(width * 0.92), int(height * 0.92)))),
        ]
        if expected_view == "front_angle":
            crops = [
                ("front_plate_angle_right", image.crop((int(width * 0.58), int(height * 0.58), width, int(height * 0.76)))),
                ("front_plate_angle_left", image.crop((0, int(height * 0.58), int(width * 0.42), int(height * 0.76)))),
                ("front_plate_band", image.crop((int(width * 0.18), int(height * 0.55), int(width * 0.82), int(height * 0.86)))),
                ("front_plate_tight", image.crop((int(width * 0.28), int(height * 0.64), int(width * 0.72), int(height * 0.82)))),
                ("front_plate_lower_right", image.crop((int(width * 0.50), int(height * 0.62), width, int(height * 0.92)))),
                ("front_plate_lower_left", image.crop((0, int(height * 0.62), int(width * 0.45), int(height * 0.90)))),
            ]
        elif expected_view == "front":
            crops = front_crops
        elif expected_view == "rear":
            crops = rear_crops
        else:
            crops = [("full", image), *front_crops, *rear_crops]
        if quick:
            crops = [
                ("full", image),
                ("front_plate_lower_left", image.crop((0, int(height * 0.62), int(width * 0.45), int(height * 0.90)))),
                ("front_plate_lower_right", image.crop((int(width * 0.50), int(height * 0.62), width, int(height * 0.92)))),
                ("front_plate_tight", image.crop((int(width * 0.28), int(height * 0.64), int(width * 0.72), int(height * 0.82)))),
            ]
        candidates = []
        expected_compare = normalize_plate_for_ocr_compare(expected_plate)
        for crop_name, crop in crops:
            enhanced = ImageEnhance.Sharpness(ImageEnhance.Contrast(crop).enhance(1.7)).enhance(1.6)
            variants = [(enhanced, crop_name)]
            if crop.width < 900:
                scale = 2 if crop.width >= 420 else 3
                resized = crop.resize((crop.width * scale, crop.height * scale), Image.Resampling.BICUBIC)
                resized_variant = (ImageEnhance.Sharpness(ImageEnhance.Contrast(resized).enhance(1.9)).enhance(1.8), crop_name)
                if expected_plate and crop_name == "front_plate_band" and expected_view == "front":
                    resized_variant = None
                if resized_variant is None:
                    pass
                elif expected_plate and crop_name in ("front_plate_lower_left", "front_plate_lower_right"):
                    variants.insert(0, resized_variant)
                else:
                    variants.append(resized_variant)
            if crop_name in ("rear_plate_left", "rear_plate_left_tight", "rear_plate_right_tight", "rear_plate_lower_center", "rear_plate_low_tight", "rear_plate_lower_band"):
                variants.insert(0, (crop, crop_name))
            if crop_name in ("plate_bottom", "front_plate_lower_left", "front_plate_lower_right", "front_plate_angle_left", "front_plate_angle_right"):
                variants.append((ImageEnhance.Sharpness(ImageEnhance.Contrast(crop).enhance(1.9)).enhance(1.8), crop_name))
            for read_crop, read_crop_name in variants:
                result, _elapsed = engine(read_crop)
                ocr_items = list(result or [])
                line_items = []
                for item in ocr_items:
                    if len(item) < 3:
                        continue
                    points = item[0] if len(item) > 0 else []
                    if not points:
                        continue
                    xs_raw = [float(point[0]) for point in points]
                    ys_raw = [float(point[1]) for point in points]
                    line_items.append({
                        "item": item,
                        "text": str(item[1] or "").strip(),
                        "score": to_float(item[2], 0.0),
                        "left": min(xs_raw),
                        "right": max(xs_raw),
                        "top": min(ys_raw),
                        "bottom": max(ys_raw),
                        "center_y": (min(ys_raw) + max(ys_raw)) / 2,
                    })
                line_items.sort(key=lambda part: (round(part["center_y"] / 18), part["left"]))
                merged_items = []
                for index, first in enumerate(line_items):
                    merged_text = first["text"]
                    merged_score = first["score"]
                    left = first["left"]
                    right = first["right"]
                    top = first["top"]
                    bottom = first["bottom"]
                    for second in line_items[index + 1:index + 3]:
                        same_line = abs(second["center_y"] - first["center_y"]) <= max(18, (bottom - top) * 0.8)
                        gap = second["left"] - right
                        close_gap = gap <= max(90, read_crop.width * 0.18)
                        if not same_line or gap < -8 or not close_gap:
                            continue
                        merged_text = f"{merged_text} {second['text']}".strip()
                        merged_score = min(merged_score, second["score"])
                        left = min(left, second["left"])
                        right = max(right, second["right"])
                        top = min(top, second["top"])
                        bottom = max(bottom, second["bottom"])
                        merged_items.append([
                            [[left, top], [right, top], [right, bottom], [left, bottom]],
                            merged_text,
                            merged_score,
                        ])
                for item in [*ocr_items, *merged_items]:
                    if len(item) < 3:
                        continue
                    text = str(item[1] or "").strip()
                    normalized = normalize_plate_number(text)
                    if any(token in normalized for token in ("SHOTON", "REDMI", "OPPO", "OPP0", "A78", "ARKED", "SAMSUNG", "IPHONE")):
                        continue
                    if looks_like_date_watermark(normalized):
                        continue
                    if normalized.endswith("KM") or normalized.endswith("KML") or normalized in ("PSI", "KMPH", "KMH"):
                        continue
                    minimum_plate_length = 5 if quick else 6
                    if not normalized or len(normalized) < minimum_plate_length:
                        continue
                    if len(normalized) > 9:
                        continue
                    if not any(ch.isdigit() for ch in normalized) or not any(ch.isalpha() for ch in normalized):
                        continue
                    if len(set(normalized)) <= 2:
                        continue
                    import re
                    plausible_plate_shape = bool(re.search(r"^[A-Z]{0,2}[0-9]{1,4}[A-Z0-9]{0,3}$", normalized))
                    if not plausible_plate_shape:
                        continue
                    points = item[0] if len(item) > 0 else []
                    xs = [float(point[0]) / max(1, read_crop.width) for point in points] if points else []
                    ys = [float(point[1]) / max(1, read_crop.height) for point in points] if points else []
                    if xs and (min(xs) > 0.92 or max(xs) < 0.08):
                        continue
                    if read_crop_name == "full" and xs and ys and max(ys) < 0.15:
                        continue
                    if read_crop_name == "full" and xs and ys and max(xs) < 0.35 and min(ys) > 0.82:
                        continue
                    score = to_float(item[2], 0.0)
                    # Indonesian plates usually look like 1-2 letters, 1-4 digits, then 1-3 letters.
                    plate_like = bool(re.search(r"^[A-Z]{1,2}[0-9]{1,4}[A-Z0-9]{0,3}$", normalized))
                    partial_plate_like = bool(re.search(r"^[0-9A-Z]{0,2}[0-9]{1,4}[A-Z]{1,3}$", normalized))
                    if not plate_like and score < 0.55:
                        continue
                    length_bonus = 0.08 if 7 <= len(normalized) <= 9 else 0.0
                    candidates.append({
                        "text": text,
                        "normalized": normalized,
                        "confidence": score + (0.1 if plate_like or partial_plate_like else 0) + length_bonus,
                        "source_crop": read_crop_name,
                        "box_ratio": [
                            round(min(xs), 3),
                            round(min(ys), 3),
                            round(max(xs), 3),
                            round(max(ys), 3),
                        ] if xs and ys else None,
                    })
                    if expected_compare and near_expected_plate_match(expected_plate, normalized, candidates[-1]["confidence"]):
                        best = candidates[-1]
                        return {
                            "text": best["text"],
                            "normalized": normalize_plate_number(expected_plate) or best["normalized"],
                            "confidence": round(min(1.0, float(best["confidence"])), 3),
                            "status": "read",
                            "candidates": [item["normalized"] for item in candidates[-6:]],
                            "evidence": f"OCR membaca kandidat plat dari crop {best['source_crop']}",
                            "box_ratio": best.get("box_ratio"),
                            "source_crop": best.get("source_crop"),
                        }

        if not candidates:
            return build_plate_ocr_unknown("OCR tidak menemukan kandidat nomor polisi yang cukup kuat")
        candidates.sort(key=lambda item: item["confidence"], reverse=True)
        expected_normalized = normalize_plate_number(expected_plate)
        if expected_normalized:
            for candidate in candidates:
                if near_expected_plate_match(expected_normalized, candidate["normalized"], candidate["confidence"]):
                    return {
                        "text": candidate["text"],
                        "normalized": expected_normalized,
                        "confidence": round(min(1.0, float(candidate["confidence"])), 3),
                        "status": "read",
                        "candidates": [item["normalized"] for item in candidates[:6]],
                        "evidence": f"OCR membaca kandidat plat mendekati input dari crop {candidate['source_crop']}",
                        "box_ratio": candidate.get("box_ratio"),
                        "source_crop": candidate.get("source_crop"),
                    }
        best = candidates[0]
        for candidate in candidates[1:]:
            same_suffix = len(candidate["normalized"]) > len(best["normalized"]) and candidate["normalized"].endswith(best["normalized"])
            same_core = (
                re.search(r"[0-9]{1,4}[A-Z]{1,3}$", candidate["normalized"] or "")
                and re.search(r"[0-9]{1,4}[A-Z]{1,3}$", best["normalized"] or "")
                and re.search(r"[0-9]{1,4}[A-Z]{1,3}$", candidate["normalized"]).group(0) == re.search(r"[0-9]{1,4}[A-Z]{1,3}$", best["normalized"]).group(0)
            )
            if (same_suffix or same_core) and candidate["confidence"] >= best["confidence"] - 0.18:
                best = candidate
                break
        return {
            "text": best["text"],
            "normalized": best["normalized"],
            "confidence": round(min(1.0, float(best["confidence"])), 3),
            "status": "read",
            "candidates": [item["normalized"] for item in candidates[:6]],
            "evidence": f"OCR membaca kandidat plat dari crop {best['source_crop']}",
            "box_ratio": best.get("box_ratio"),
            "source_crop": best.get("source_crop"),
        }
    except Exception as exc:
        return build_plate_ocr_unknown(f"OCR gagal: {exc}")


def refine_vehicle_view_with_plate(view_detection, plate_ocr):
    if not plate_ocr or plate_ocr.get("status") != "read" or not plate_ocr.get("normalized"):
        return view_detection
    signals = (view_detection or {}).get("signals") or {}
    left_red_score = float(signals.get("tail_left_score") or signals.get("left_red_score") or 0)
    right_red_score = float(signals.get("tail_right_score") or signals.get("right_red_score") or 0)
    best_red_score = max(left_red_score, right_red_score)
    other_red_score = min(left_red_score, right_red_score)
    total_red_score = left_red_score + right_red_score
    plate_box = plate_ocr.get("box_ratio") or []
    plate_source_crop = plate_ocr.get("source_crop") or ""
    raw_plate_center_x = ((float(plate_box[0]) + float(plate_box[2])) / 2) if len(plate_box) == 4 else 0.5
    raw_plate_center_y = ((float(plate_box[1]) + float(plate_box[3])) / 2) if len(plate_box) == 4 else 0.5
    if plate_source_crop == "lower_center":
        plate_center_x = 0.18 + raw_plate_center_x * 0.64
        plate_center_y = 0.42 + raw_plate_center_y * 0.48
    elif plate_source_crop == "front_rear_plate_band":
        plate_center_x = 0.25 + raw_plate_center_x * 0.50
        plate_center_y = 0.52 + raw_plate_center_y * 0.34
    elif plate_source_crop == "rear_plate_tight":
        plate_center_x = 0.30 + raw_plate_center_x * 0.40
        plate_center_y = 0.50 + raw_plate_center_y * 0.26
    elif plate_source_crop == "rear_plate_low_tight":
        plate_center_x = 0.28 + raw_plate_center_x * 0.44
        plate_center_y = 0.58 + raw_plate_center_y * 0.26
    elif plate_source_crop == "rear_plate_lower_center":
        plate_center_x = 0.18 + raw_plate_center_x * 0.64
        plate_center_y = 0.62 + raw_plate_center_y * 0.28
    elif plate_source_crop == "rear_plate_lower_band":
        plate_center_x = 0.08 + raw_plate_center_x * 0.84
        plate_center_y = 0.58 + raw_plate_center_y * 0.34
    elif plate_source_crop == "plate_bottom":
        plate_center_x = 0.18 + raw_plate_center_x * 0.64
        plate_center_y = 0.70 + raw_plate_center_y * 0.24
    else:
        plate_center_x = raw_plate_center_x
        plate_center_y = raw_plate_center_y
    detected_view = (view_detection or {}).get("detected_view")
    detected_confidence = float((view_detection or {}).get("confidence") or 0)
    center_plate_crops = ("lower_center", "front_rear_plate_band", "rear_plate_tight", "rear_plate_low_tight", "rear_plate_lower_center", "rear_plate_lower_band")
    lower_center_plate = 0.28 <= plate_center_x <= 0.72 and (plate_center_y >= 0.48 or plate_source_crop in center_plate_crops)
    if detected_view in ("document", "interior_dashboard", "speedometer", "vin"):
        return view_detection
    rear_badge_candidate = any("BYD" in normalize_plate_number(item) for item in (plate_ocr.get("candidates") or []))
    rear_plate_with_tail_signal = (
        lower_center_plate
        and plate_center_x >= 0.54
        and best_red_score >= 300
        and other_red_score <= best_red_score * 0.25
    )
    rear_plate_with_badge = lower_center_plate and plate_center_y >= 0.78 and rear_badge_candidate
    if rear_plate_with_tail_signal or rear_plate_with_badge:
        refined = dict(view_detection or {})
        refined["detected_view"] = "rear"
        refined["confidence"] = max(float(refined.get("confidence") or 0), 0.84)
        refined["evidence"] = "plat nomor dan sinyal/badge belakang terbaca, sehingga foto diklasifikasi sebagai rear"
        return refined
    rear_angle_plate = (
        plate_source_crop == "full"
        and 0.36 <= plate_center_y <= 0.60
        and best_red_score >= 30
        and detected_view in ("left_side", "right_side", "side", "unknown")
    )
    if rear_angle_plate:
        refined = dict(view_detection or {})
        refined["detected_view"] = "rear"
        refined["confidence"] = max(float(refined.get("confidence") or 0), 0.82)
        refined["evidence"] = "plat nomor dan lampu belakang terlihat pada foto rear angle, sehingga foto diklasifikasi sebagai rear"
        return refined
    low_front_plate = (
        plate_source_crop == "full"
        and 0.05 <= plate_center_x <= 0.36
        and plate_center_y >= 0.66
        and best_red_score < 120
    )
    if low_front_plate:
        refined = dict(view_detection or {})
        refined["detected_view"] = "front"
        refined["confidence"] = max(float(refined.get("confidence") or 0), 0.8)
        refined["evidence"] = "plat nomor rendah pada area bumper depan terbaca, sehingga foto diklasifikasi sebagai front"
        return refined
    centered_front_plate = (
        plate_source_crop == "full"
        and 0.56 <= plate_center_y <= 0.72
        and total_red_score < 30
    )
    if centered_front_plate:
        refined = dict(view_detection or {})
        refined["detected_view"] = "front"
        refined["confidence"] = max(float(refined.get("confidence") or 0), 0.78)
        refined["evidence"] = "plat nomor depan terbaca tanpa sinyal lampu belakang merah kuat, sehingga foto diklasifikasi sebagai front"
        return refined
    angled_front_plate = (
        plate_source_crop == "full"
        and plate_center_y >= 0.66
        and (plate_center_x <= 0.40 or plate_center_x >= 0.60)
        and detected_view == "rear"
        and best_red_score < 180
    )
    if angled_front_plate:
        refined = dict(view_detection or {})
        refined["detected_view"] = "front"
        refined["confidence"] = max(float(refined.get("confidence") or 0), 0.82)
        refined["evidence"] = "plat nomor rendah di bumper depan pada foto front angle, sehingga foto diklasifikasi sebagai front"
        return refined
    if detected_view in ("left_side", "right_side", "side") and detected_confidence >= 0.55 and not lower_center_plate:
        return view_detection
    if (
        plate_source_crop == "lower_center"
        and 0.48 <= plate_center_y <= 0.62
        and 0.35 <= plate_center_x <= 0.65
        and detected_view in ("unknown", "left_side", "right_side", "side")
        and (view_detection or {}).get("signals", {}).get("wide_side_profile")
    ):
        refined = dict(view_detection or {})
        refined["detected_view"] = "rear"
        refined["confidence"] = max(float(refined.get("confidence") or 0), 0.8)
        refined["evidence"] = "plat nomor berada di tengah pintu belakang pada foto lebar, sehingga foto diklasifikasi sebagai rear"
        return refined
    low_front_plate_position = plate_center_y >= 0.66 and not (
        plate_source_crop == "rear_plate_low_tight" and plate_center_y >= 0.79
    )
    if lower_center_plate and low_front_plate_position:
        refined = dict(view_detection or {})
        refined["detected_view"] = "front"
        refined["confidence"] = max(float(refined.get("confidence") or 0), 0.82)
        refined["evidence"] = "plat nomor berada rendah di bumper depan, sehingga foto diklasifikasi sebagai front"
        return refined
    if detected_view == "rear" and detected_confidence >= 0.8:
        return view_detection
    # Red cars create large red regions on both sides of the body. Treat red as a rear signal
    # only when it is strongly one-sided, which is typical for angled rear/tail-lamp photos.
    if best_red_score >= 120 and other_red_score <= best_red_score * 0.25 and 0.28 <= plate_center_x <= 0.72:
        refined = dict(view_detection or {})
        refined["detected_view"] = "rear"
        refined["confidence"] = max(float(refined.get("confidence") or 0), 0.86)
        refined["evidence"] = "plat nomor terbaca dan sinyal lampu belakang merah satu sisi kuat, sehingga foto diklasifikasi sebagai rear"
        return refined
    if best_red_score >= 70 and other_red_score >= 55 and best_red_score <= other_red_score * 1.7 and 0.28 <= plate_center_x <= 0.72:
        refined = dict(view_detection or {})
        refined["detected_view"] = "rear"
        refined["confidence"] = max(float(refined.get("confidence") or 0), 0.82)
        refined["evidence"] = "plat nomor terbaca dan sinyal lampu belakang merah kiri-kanan seimbang, sehingga foto diklasifikasi sebagai rear"
        return refined
    if plate_source_crop in ("lower_center", "front_rear_plate_band") and best_red_score >= 400 and other_red_score >= 100 and 0.28 <= plate_center_x <= 0.72:
        refined = dict(view_detection or {})
        refined["detected_view"] = "rear"
        refined["confidence"] = max(float(refined.get("confidence") or 0), 0.84)
        refined["evidence"] = "plat nomor belakang terbaca dan sinyal lampu belakang kiri-kanan cukup kuat, sehingga foto diklasifikasi sebagai rear"
        return refined
    if plate_source_crop == "full" and 0.48 <= plate_center_y <= 0.65 and 0.28 <= plate_center_x <= 0.72 and detected_view in ("unknown", "left_side", "right_side") and (view_detection or {}).get("signals", {}).get("wide_side_profile"):
        refined = dict(view_detection or {})
        refined["detected_view"] = "rear"
        refined["confidence"] = max(float(refined.get("confidence") or 0), 0.8)
        refined["evidence"] = "plat nomor berada di area tengah belakang pada foto lebar, sehingga foto diklasifikasi sebagai rear"
        return refined
    if total_red_score >= 1000 and other_red_score >= 250 and 0.28 <= plate_center_x <= 0.72:
        refined = dict(view_detection or {})
        refined["detected_view"] = "rear"
        refined["confidence"] = max(float(refined.get("confidence") or 0), 0.84)
        refined["evidence"] = "plat nomor terbaca dan sinyal lampu belakang merah kiri-kanan kuat, sehingga foto diklasifikasi sebagai rear"
        return refined
    refined = dict(view_detection or {})
    refined["detected_view"] = "front"
    refined["confidence"] = max(float(refined.get("confidence") or 0), 0.78)
    refined["evidence"] = "plat nomor terbaca tanpa sinyal lampu belakang merah kuat, sehingga foto diklasifikasi sebagai front"
    return refined


def to_float(value, fallback=0.0):
    try:
        return float(value)
    except Exception:
        return fallback


def sample_polygon(points, limit=80):
    if points is None:
        return None
    clean = [[round(float(x), 2), round(float(y), 2)] for x, y in points]
    if len(clean) <= limit:
        return clean
    step = max(1, len(clean) // limit)
    return clean[::step][:limit]


def predict_source(model, source, conf, imgsz, device=None, offset=(0, 0), source_crop="full"):
    predict_kwargs = {
        "source": source,
        "conf": conf,
        "imgsz": imgsz,
        "verbose": False,
    }
    if device:
        predict_kwargs["device"] = device
    result = model.predict(**predict_kwargs)[0]

    names = getattr(result, "names", {}) or {}
    boxes = getattr(result, "boxes", None)
    masks = getattr(result, "masks", None)
    detections = []

    if boxes is not None and boxes.xyxy is not None:
        xyxy_values = boxes.xyxy.cpu().numpy().tolist()
        conf_values = boxes.conf.cpu().numpy().tolist() if boxes.conf is not None else []
        cls_values = boxes.cls.cpu().numpy().tolist() if boxes.cls is not None else []
        polygons = masks.xy if masks is not None and getattr(masks, "xy", None) is not None else []
        mask_data = masks.data.cpu().numpy() if masks is not None and getattr(masks, "data", None) is not None else None

        for index, box in enumerate(xyxy_values):
            class_id = int(cls_values[index]) if index < len(cls_values) else -1
            class_name = str(names.get(class_id, class_id))
            mask_area_ratio = 0.0
            if mask_data is not None and index < len(mask_data):
                mask_area_ratio = float(mask_data[index].sum() / max(1, mask_data[index].size))

            detections.append({
                "class_id": class_id,
                "class_name": class_name,
                "confidence": to_float(conf_values[index] if index < len(conf_values) else 0),
                "box": [
                    round(float(box[0]) + offset[0], 2),
                    round(float(box[1]) + offset[1], 2),
                    round(float(box[2]) + offset[0], 2),
                    round(float(box[3]) + offset[1], 2),
                ],
                "mask": offset_polygon(sample_polygon(polygons[index]) if index < len(polygons) else None, offset),
                "mask_area_ratio": mask_area_ratio,
                "source_crop": source_crop,
            })

    return detections


def offset_polygon(points, offset):
    if points is None:
        return None
    return [[round(x + offset[0], 2), round(y + offset[1], 2)] for x, y in points]


def build_side_crops(image_path):
    from PIL import Image, ImageEnhance

    image = Image.open(image_path).convert("RGB")
    width, height = image.size
    crop_specs = [
        ("rear_quarter_enhanced", (0.49, 0.46, 0.92, 0.845)),
        ("quarter_to_rear_door_enhanced", (0.56, 0.50, 0.95, 0.845)),
    ]
    crops = []
    for name, ratios in crop_specs:
        box = (
            int(width * ratios[0]),
            int(height * ratios[1]),
            int(width * ratios[2]),
            int(height * ratios[3]),
        )
        crop = image.crop(box)
        crop = ImageEnhance.Contrast(crop).enhance(1.45)
        crop = ImageEnhance.Sharpness(crop).enhance(1.8)
        crops.append((name, crop, (box[0], box[1])))
    return crops


def is_expected_view_match(expected_view, detected_view):
    if not expected_view or expected_view == "unknown":
        return False
    if expected_view == detected_view:
        return True
    if expected_view == "front" and detected_view == "front_angle":
        return True
    if expected_view == "front_angle" and detected_view in ("front", "left_side", "right_side"):
        return True
    if expected_view == "side" and detected_view in ("left_side", "right_side"):
        return True
    return False


def plate_match_score(plate_ocr, expected_plate=""):
    actual = normalize_plate_number((plate_ocr or {}).get("normalized") or (plate_ocr or {}).get("text") or "")
    expected = normalize_plate_number(expected_plate)
    actual_comparable = normalize_plate_for_ocr_compare(actual)
    expected_comparable = normalize_plate_for_ocr_compare(expected)
    candidates = [
        normalize_plate_for_ocr_compare(candidate)
        for candidate in ((plate_ocr or {}).get("candidates") or [])
    ]
    if not expected:
        return 0.0
    if actual == expected:
        return 2.0
    if actual_comparable == expected_comparable or expected_comparable in candidates:
        return 1.8
    if actual and (expected.endswith(actual) or actual.endswith(expected)):
        return 1.0
    import re
    actual_core = re.search(r"[0-9]{1,4}[A-Z]{1,3}$", actual or "")
    expected_core = re.search(r"[0-9]{1,4}[A-Z]{1,3}$", expected or "")
    if actual_core and expected_core and actual_core.group(0) == expected_core.group(0):
        return 0.8
    return 0.0


def choose_best_orientation(image_path, view_detection, plate_ocr_result, expected_view="", expected_plate="", plate_ocr=False):
    if not expected_view:
        return view_detection, plate_ocr_result, 0
    current_view = (view_detection or {}).get("detected_view") or "unknown"
    current_score = (
        (3.0 if is_expected_view_match(expected_view, current_view) else 0.0)
        + plate_match_score(plate_ocr_result, expected_plate)
        + float((view_detection or {}).get("confidence") or 0) * 0.25
    )
    plate_required_for_view = expected_view in ("front", "rear", "front_angle")
    should_retry = (
        not is_expected_view_match(expected_view, current_view)
        or (plate_required_for_view and expected_plate and plate_match_score(plate_ocr_result, expected_plate) < 1.0)
    )
    if not should_retry:
        return view_detection, plate_ocr_result, 0

    try:
        from PIL import Image

        image = Image.open(image_path).convert("RGB")
        best = (current_score, view_detection, plate_ocr_result, 0)
        for rotation in (90, 270, 180):
            temp_path = None
            try:
                with tempfile.NamedTemporaryFile(suffix=".jpg", delete=False) as handle:
                    temp_path = Path(handle.name)
                image.rotate(rotation, expand=True).save(temp_path, quality=92)
                rotated_view = detect_vehicle_view(temp_path)
                rotated_plate = detect_license_plate_text(temp_path, expected_view=expected_view, expected_plate=expected_plate) if plate_ocr else plate_ocr_result
                rotated_view = refine_vehicle_view_with_plate(rotated_view, rotated_plate)
                rotated_detected = (rotated_view or {}).get("detected_view") or "unknown"
                score = (
                    (3.0 if is_expected_view_match(expected_view, rotated_detected) else 0.0)
                    + plate_match_score(rotated_plate, expected_plate)
                    + float((rotated_view or {}).get("confidence") or 0) * 0.25
                )
                if score > best[0] + 0.2:
                    if rotated_view:
                        rotated_view = dict(rotated_view)
                        rotated_view["orientation_correction_degrees"] = rotation
                    if rotated_plate:
                        rotated_plate = dict(rotated_plate)
                        rotated_plate["orientation_correction_degrees"] = rotation
                    best = (score, rotated_view, rotated_plate, rotation)
            finally:
                if temp_path:
                    try:
                        temp_path.unlink(missing_ok=True)
                    except Exception:
                        pass
        return best[1], best[2], best[3]
    except Exception:
        return view_detection, plate_ocr_result, 0


def predict_image(model, image_path, conf, imgsz, device=None, side_crops=False, plate_ocr=False, expected_view="", expected_plate=""):
    meta = image_meta(image_path)
    view_detection = detect_vehicle_view(image_path, expected_view)
    plate_ocr_result = detect_license_plate_text(image_path, expected_view=expected_view, expected_plate=expected_plate) if plate_ocr else build_plate_ocr_unknown("OCR plat tidak dijalankan untuk slot ini")
    view_detection = refine_vehicle_view_with_plate(view_detection, plate_ocr_result)
    view_detection, plate_ocr_result, orientation_degrees = choose_best_orientation(
        image_path,
        view_detection,
        plate_ocr_result,
        expected_view,
        expected_plate,
        plate_ocr,
    )
    detections = predict_source(model, str(image_path), conf, imgsz, device, (0, 0), "full")
    if side_crops:
        crop_conf = max(0.12, conf * 0.75)
        for name, crop, offset in build_side_crops(image_path):
            detections.extend(predict_source(model, crop, crop_conf, imgsz, device, offset, name))

    return {
        "ok": True,
        "provider": "local-yolo-ultralytics",
        "image": meta,
        "view_detection": view_detection,
        "plate_ocr": plate_ocr_result,
        "orientation_correction_degrees": orientation_degrees,
        "detections": detections,
    }


def predict_fast_screen(image_path, plate_ocr=False, expected_view="", expected_plate="", cached_plate_ocr=None):
    meta = image_meta(image_path)
    document_detection = None
    if expected_view not in ("front_angle", "rear") and not (expected_view == "front" and expected_plate):
        document_detection = detect_vehicle_view_fast(image_path, expected_view, {"normalized": ""})
    if (document_detection or {}).get("detected_view") == "document":
        return {
            "ok": True,
            "provider": "local-fast-vehicle-screen",
            "image": meta,
            "view_detection": document_detection,
            "plate_ocr": build_plate_ocr_unknown("OCR plat tidak dijalankan karena foto terdeteksi sebagai dokumen"),
            "orientation_correction_degrees": 0,
            "detections": [],
        }
    should_run_plate_ocr = plate_ocr and (expected_view not in ("front", "rear", "front_angle") or bool(expected_plate))
    quick_plate_ocr = expected_view not in ("front", "rear", "front_angle")
    plate_ocr_result = cached_plate_ocr if isinstance(cached_plate_ocr, dict) else (
        detect_license_plate_text(image_path, quick=quick_plate_ocr, expected_view=expected_view, expected_plate=expected_plate) if should_run_plate_ocr else build_plate_ocr_unknown("OCR plat dilewati karena nomor polisi input belum diisi" if plate_ocr else "OCR plat tidak dijalankan untuk slot ini")
    )
    view_detection = detect_vehicle_view_fast(image_path, expected_view, plate_ocr_result, expected_plate)
    orientation_degrees = 0
    return {
        "ok": True,
        "provider": "local-fast-vehicle-screen",
        "image": meta,
        "view_detection": view_detection,
        "plate_ocr": plate_ocr_result,
        "orientation_correction_degrees": orientation_degrees,
        "detections": [],
    }


def detect_rear_view_fast(image_path):
    try:
        import cv2
        import numpy as np
        from PIL import Image, ImageOps

        image = ImageOps.exif_transpose(Image.open(image_path)).convert("RGB")
        width, height = image.size
        ratio = width / max(1, height)
        if ratio < 0.55 or ratio > 1.80:
            return None
        scale = min(1.0, 720 / max(width, height))
        if scale < 1:
            image = image.resize((int(width * scale), int(height * scale)))
        arr = np.array(image)
        h, w = arr.shape[:2]
        r = arr[:, :, 0].astype(np.int16)
        g = arr[:, :, 1].astype(np.int16)
        b = arr[:, :, 2].astype(np.int16)
        yy = np.arange(h)[:, None] / max(1, h)
        xx = np.arange(w)[None, :] / max(1, w)
        red_mask = (
            (yy >= 0.28)
            & (yy <= 0.70)
            & (r > 100)
            & ((r - g) > 35)
            & ((r - b) > 25)
            & (r > g * 1.25)
            & (r > b * 1.18)
        )
        left_red = float((red_mask & (xx <= 0.42)).mean())
        right_red = float((red_mask & (xx >= 0.58)).mean())
        center_red = float((red_mask & (xx > 0.42) & (xx < 0.58)).mean())
        total_red = float(red_mask.mean())
        balanced_rear_lamps = left_red >= 0.0015 and right_red >= 0.0015 and min(left_red, right_red) >= max(left_red, right_red) * 0.18
        red_rear_body = total_red >= 0.045 and center_red >= 0.006
        if not (balanced_rear_lamps or red_rear_body):
            return None
        return {
            "detected_view": "rear",
            "confidence": 0.68 if balanced_rear_lamps else 0.62,
            "evidence": "fast rear profile: sinyal lampu/bodi belakang merah terdeteksi pada slot belakang",
            "signals": {
                "fast_rear_profile": True,
                "aspect_ratio": round(float(ratio), 3),
                "left_red_ratio": round(float(left_red), 4),
                "right_red_ratio": round(float(right_red), 4),
                "center_red_ratio": round(float(center_red), 4),
                "total_red_ratio": round(float(total_red), 4),
            },
        }
    except Exception:
        return None


def detect_side_profile_fast(image_path, expected_view=""):
    try:
        import cv2
        import numpy as np
        from PIL import Image, ImageOps

        image = ImageOps.exif_transpose(Image.open(image_path)).convert("RGB")
        width, height = image.size
        ratio = width / max(1, height)
        if ratio < 0.70:
            return None

        scale = min(1.0, 720 / max(width, height))
        if scale < 1:
            image = image.resize((int(width * scale), int(height * scale)))
        arr = np.array(image)
        h, w = arr.shape[:2]
        gray = cv2.cvtColor(arr, cv2.COLOR_RGB2GRAY)
        hsv = cv2.cvtColor(arr, cv2.COLOR_RGB2HSV)
        r = arr[:, :, 0].astype(np.int16)
        g = arr[:, :, 1].astype(np.int16)
        b = arr[:, :, 2].astype(np.int16)
        yy = np.arange(h)[:, None] / max(1, h)

        red_mask = (
            (yy >= 0.34)
            & (yy <= 0.78)
            & (r > 105)
            & ((r - g) > 42)
            & ((r - b) > 32)
            & (r > g * 1.35)
            & (r > b * 1.25)
        ).astype("uint8")
        count, labels, stats, centroids = cv2.connectedComponentsWithStats(red_mask, 8)
        tail_left_score = 0.0
        tail_right_score = 0.0
        for label in range(1, count):
            x, y, comp_w, comp_h, area = stats[label]
            if area < 18:
                continue
            cx, cy = centroids[label]
            xr = cx / max(1, w)
            yr = cy / max(1, h)
            wr = comp_w / max(1, w)
            hr = comp_h / max(1, h)
            if wr > 0.16 or hr > 0.22 or 0.25 < xr < 0.75:
                continue
            edge_tail_lamp = (xr < 0.08 or xr > 0.92) and yr >= 0.35 and area <= 900
            if not edge_tail_lamp:
                continue
            edge_weight = max(0.25, abs(xr - 0.5) * 2)
            lower_body_weight = 1.2 if yr >= 0.45 else 0.8
            score = float(area) * edge_weight * lower_body_weight
            if xr < 0.5:
                tail_left_score += score
            else:
                tail_right_score += score

        if max(tail_left_score, tail_right_score) >= 45 and max(tail_left_score, tail_right_score) >= min(tail_left_score, tail_right_score) * 1.45:
            inferred = "left_side" if tail_right_score > tail_left_score else "right_side"
            if (
                expected_view in ("left_side", "right_side")
                and inferred != expected_view
                and ratio >= 1.2
                and max(tail_left_score, tail_right_score) < 1600
            ):
                return {
                    "detected_view": inferred,
                    "confidence": 0.62,
                    "evidence": "fast side profile: profil samping lebar dengan sinyal lampu/refleksi merah parsial; sisi diinfer dari posisi belakang kendaraan",
                    "signals": {
                        "fast_side_profile": True,
                        "wide_side_profile_partial_tail": True,
                        "aspect_ratio": round(float(ratio), 3),
                        "tail_left_score": round(float(tail_left_score), 2),
                        "tail_right_score": round(float(tail_right_score), 2),
                    },
                }
            if ratio < 0.90 and max(tail_left_score, tail_right_score) >= 80:
                if expected_view == inferred:
                    return {
                        "detected_view": inferred,
                        "confidence": 0.58,
                        "evidence": "fast side profile: rear-quarter konsisten dengan slot sisi yang diminta",
                        "signals": {
                            "fast_side_profile": True,
                            "rear_quarter_side_profile": True,
                            "aspect_ratio": round(float(ratio), 3),
                            "tail_left_score": round(float(tail_left_score), 2),
                            "tail_right_score": round(float(tail_right_score), 2),
                        },
                    }
                return {
                    "detected_view": "unknown",
                    "confidence": 0.45,
                    "evidence": "sinyal lampu belakang dominan pada foto portrait; lebih mirip rear-angle daripada side penuh",
                    "signals": {
                        "fast_side_profile": True,
                        "portrait_rear_angle_guard": True,
                        "aspect_ratio": round(float(ratio), 3),
                        "tail_left_score": round(float(tail_left_score), 2),
                        "tail_right_score": round(float(tail_right_score), 2),
                    },
                }
            if max(tail_left_score, tail_right_score) < 80:
                if expected_view == inferred and ratio >= 1.05 and max(tail_left_score, tail_right_score) >= 50:
                    return {
                        "detected_view": inferred,
                        "confidence": 0.72,
                        "evidence": "fast side profile: lampu belakang parsial konsisten dengan slot sisi yang diminta",
                        "signals": {
                            "fast_side_profile": True,
                            "partial_tail_side_profile": True,
                            "aspect_ratio": round(float(ratio), 3),
                            "tail_left_score": round(float(tail_left_score), 2),
                            "tail_right_score": round(float(tail_right_score), 2),
                        },
                    }
                return {
                    "detected_view": "unknown",
                    "confidence": 0.45,
                    "evidence": "sinyal lampu belakang ada tetapi terlalu lemah/parsial untuk diterima sebagai side penuh",
                    "signals": {
                        "fast_side_profile": True,
                        "partial_tail_side_profile": True,
                        "aspect_ratio": round(float(ratio), 3),
                        "tail_left_score": round(float(tail_left_score), 2),
                        "tail_right_score": round(float(tail_right_score), 2),
                    },
                }
            if tail_right_score > tail_left_score:
                detected = "left_side"
                evidence = "fast side profile: lampu belakang dominan di kanan frame, front kendaraan mengarah kiri"
            else:
                detected = "right_side"
                evidence = "fast side profile: lampu belakang dominan di kiri frame, front kendaraan mengarah kanan"
            return {
                "detected_view": detected,
                "confidence": 0.88,
                "evidence": evidence,
                "signals": {
                    "fast_side_profile": True,
                    "aspect_ratio": round(float(ratio), 3),
                    "tail_left_score": round(float(tail_left_score), 2),
                    "tail_right_score": round(float(tail_right_score), 2),
                },
            }

        y1, y2 = int(h * 0.30), int(h * 0.75)
        left_gray = gray[y1:y2, :int(w * 0.25)]
        right_gray = gray[y1:y2, int(w * 0.75):]
        left_hsv = hsv[y1:y2, :int(w * 0.25)]
        right_hsv = hsv[y1:y2, int(w * 0.75):]
        if left_gray.size and right_gray.size:
            left_edge = float((cv2.Canny(left_gray, 60, 140) > 0).mean())
            right_edge = float((cv2.Canny(right_gray, 60, 140) > 0).mean())
            left_bright = float(((left_gray > 150) & (left_hsv[:, :, 1] < 120)).mean())
            right_bright = float(((right_gray > 150) & (right_hsv[:, :, 1] < 120)).mean())
            edge_delta = right_edge - left_edge
            bright_delta = right_bright - left_bright
            if abs(edge_delta) >= 0.018 and max(left_edge, right_edge) >= 0.08:
                if edge_delta > 0:
                    detected = "left_side"
                    evidence = "fast side profile: kontur belakang/sisi lebih kuat di kanan frame, front kendaraan mengarah kiri"
                else:
                    detected = "right_side"
                    evidence = "fast side profile: kontur belakang/sisi lebih kuat di kiri frame, front kendaraan mengarah kanan"
                confidence = 0.6 if abs(edge_delta) >= 0.03 else 0.56
                return {
                    "detected_view": detected,
                    "confidence": confidence,
                    "evidence": evidence,
                    "signals": {
                        "fast_side_profile": True,
                        "aspect_ratio": round(float(ratio), 3),
                        "left_edge": round(float(left_edge), 4),
                        "right_edge": round(float(right_edge), 4),
                        "left_front_brightness": round(float(left_bright), 3),
                        "right_front_brightness": round(float(right_bright), 3),
                        "brightness_delta": round(float(bright_delta), 4),
                    },
                }

        return None
    except Exception:
        return None


def detect_front_angle_fast(image_path):
    try:
        import cv2
        import numpy as np
        from PIL import Image, ImageOps

        image = ImageOps.exif_transpose(Image.open(image_path)).convert("RGB")
        width, height = image.size
        ratio = width / max(1, height)
        scale = min(1.0, 720 / max(width, height))
        if scale < 1:
            image = image.resize((int(width * scale), int(height * scale)))
        arr = np.array(image)
        h, w = arr.shape[:2]
        gray = cv2.cvtColor(arr, cv2.COLOR_RGB2GRAY)
        hsv = cv2.cvtColor(arr, cv2.COLOR_RGB2HSV)
        edges = cv2.Canny(gray, 60, 150)

        mask = ((hsv[:, :, 2] > 135) & (hsv[:, :, 1] < 90)).astype("uint8")
        mask[:int(h * 0.45), :] = 0
        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (5, 3))
        closed = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)
        count, _labels, stats, centroids = cv2.connectedComponentsWithStats(closed, 8)
        best = None
        for label in range(1, count):
            x, y, bw, bh, area = stats[label]
            cx, cy = centroids[label]
            wr = bw / max(1, w)
            hr = bh / max(1, h)
            box_ratio = bw / max(1, bh)
            area_ratio = area / max(1, w * h)
            if not (0.06 <= wr <= 0.38 and 0.015 <= hr <= 0.13 and 1.5 <= box_ratio <= 7.0 and 0.50 <= cy / max(1, h) <= 0.92 and area_ratio >= 0.0008):
                continue
            pad = max(4, int(bh))
            y1, y2 = max(0, y - pad), min(h, y + bh + pad)
            x1, x2 = max(0, x - pad), min(w, x + bw + pad)
            roi = gray[y1:y2, x1:x2]
            roi_edges = edges[y1:y2, x1:x2]
            dark_ratio = float((roi < 80).mean()) if roi.size else 0.0
            edge_ratio = float((roi_edges > 0).mean()) if roi_edges.size else 0.0
            if dark_ratio < 0.18 or edge_ratio < 0.08:
                continue
            score = area_ratio * 100 + dark_ratio + edge_ratio
            if best is None or score > best["score"]:
                best = {
                    "score": score,
                    "plate_box_ratio": [
                        round(float(x) / max(1, w), 3),
                        round(float(y) / max(1, h), 3),
                        round(float(x + bw) / max(1, w), 3),
                        round(float(y + bh) / max(1, h), 3),
                    ],
                    "plate_center": [round(float(cx) / max(1, w), 3), round(float(cy) / max(1, h), 3)],
                    "plate_like_area_ratio": round(float(area_ratio), 4),
                    "plate_like_dark_ratio": round(float(dark_ratio), 3),
                    "plate_like_edge_ratio": round(float(edge_ratio), 3),
                }

        if not best:
            return None
        return {
            "detected_view": "front_angle",
            "confidence": 0.72,
            "evidence": "fast front-angle: area plat depan terdeteksi pada foto serong depan",
            "signals": {
                "fast_front_angle": True,
                "aspect_ratio": round(float(ratio), 3),
                **{key: value for key, value in best.items() if key != "score"},
            },
        }
    except Exception:
        return None


def detect_front_view_fast(image_path):
    try:
        import numpy as np
        from PIL import Image, ImageOps

        image = ImageOps.exif_transpose(Image.open(image_path)).convert("RGB")
        width, height = image.size
        ratio = width / max(1, height)
        if ratio < 0.55 or ratio > 1.05:
            return None
        scale = min(1.0, 720 / max(width, height))
        if scale < 1:
            image = image.resize((int(width * scale), int(height * scale)))
        arr = np.array(image)
        h, w = arr.shape[:2]
        gray = arr.mean(axis=2)
        grille = gray[int(h * 0.55):int(h * 0.78), int(w * 0.25):int(w * 0.75)]
        if grille.size == 0:
            return None
        dark_grille_ratio = float((grille < 95).mean())
        body = gray[int(h * 0.35):int(h * 0.90), int(w * 0.12):int(w * 0.88)]
        if body.size == 0:
            return None
        left = body[:, :body.shape[1] // 2]
        right = np.fliplr(body[:, -left.shape[1]:])
        symmetry_diff = float(np.mean(np.abs(left - right)) / 255.0) if left.size and right.size else 1.0
        r = arr[:, :, 0].astype(np.int16)
        g = arr[:, :, 1].astype(np.int16)
        b = arr[:, :, 2].astype(np.int16)
        yy = np.arange(h)[:, None] / max(1, h)
        red_mask = (
            (yy >= 0.35)
            & (yy <= 0.85)
            & (r > 100)
            & ((r - g) > 35)
            & ((r - b) > 25)
            & (r > g * 1.25)
            & (r > b * 1.18)
        )
        red_ratio = float(red_mask.mean())
        if dark_grille_ratio >= 0.30 and symmetry_diff <= 0.22 and red_ratio <= 0.06:
            return {
                "detected_view": "front",
                "confidence": 0.78,
                "evidence": "fast front visual: grille/bumper gelap simetris terlihat di tengah foto",
                "signals": {
                    "fast_front_visual": True,
                    "aspect_ratio": round(float(ratio), 3),
                    "dark_grille_ratio": round(float(dark_grille_ratio), 3),
                    "symmetry_diff": round(float(symmetry_diff), 3),
                    "red_ratio": round(float(red_ratio), 4),
                },
            }
        return None
    except Exception:
        return None


def detect_vehicle_view_fast(image_path, expected_view="", plate_ocr=None, expected_plate=""):
    try:
        import numpy as np
        from PIL import Image, ImageOps

        image = ImageOps.exif_transpose(Image.open(image_path)).convert("RGB")
        width, height = image.size
        ratio = width / max(1, height)
        expected_view = str(expected_view or "")
        if expected_view in ("side", "left_side", "right_side"):
            fast_front_detection = detect_front_view_fast(image_path)
            if fast_front_detection:
                return fast_front_detection
            fast_side_detection = detect_side_profile_fast(image_path, expected_view)
            if fast_side_detection:
                return fast_side_detection
        if expected_view == "front_angle":
            fast_front_angle_detection = detect_front_angle_fast(image_path)
            if fast_front_angle_detection:
                return fast_front_angle_detection
            side_shape_detection = detect_side_profile_fast(image_path, "side")
            if (side_shape_detection or {}).get("detected_view") in ("left_side", "right_side", "side"):
                return {
                    "detected_view": "front_angle",
                    "confidence": 0.66,
                    "evidence": "fast front-angle: kontur sisi kendaraan terlihat, tetapi plat depan tidak terbaca",
                    "signals": {
                        "fast_front_angle": True,
                        "front_angle_without_plate": True,
                        "aspect_ratio": round(float(ratio), 3),
                        "side_shape_view": side_shape_detection.get("detected_view"),
                        "side_shape_confidence": side_shape_detection.get("confidence"),
                    },
                }
        if expected_view == "rear":
            fast_rear_detection = detect_rear_view_fast(image_path)
            if fast_rear_detection:
                return fast_rear_detection
        if expected_view == "front":
            fast_front_detection = detect_front_view_fast(image_path)
            if fast_front_detection:
                return fast_front_detection
        plate_read = bool((plate_ocr or {}).get("normalized"))
        plate_value = normalize_plate_number((plate_ocr or {}).get("normalized") or (plate_ocr or {}).get("text") or "")
        plate_is_vehicle_like = looks_like_indonesian_vehicle_plate(plate_value) or plate_match_score(plate_ocr, expected_plate) >= 0.8
        document_detection = detect_document_view(np.array(image))
        if document_detection and not (expected_view in ("front", "front_angle", "rear") and plate_read and plate_is_vehicle_like):
            return document_detection
        def plate_center_y_ratio():
            plate_box = (plate_ocr or {}).get("box_ratio") or []
            plate_source = (plate_ocr or {}).get("source_crop") or ""
            if len(plate_box) != 4:
                return None
            raw_center_y = (float(plate_box[1]) + float(plate_box[3])) / 2
            if plate_source == "front_plate_band":
                return 0.55 + raw_center_y * 0.31
            if plate_source == "front_plate_tight":
                return 0.64 + raw_center_y * 0.18
            if plate_source == "front_plate_lower_left":
                return 0.62 + raw_center_y * 0.28
            if plate_source == "front_plate_lower_right":
                return 0.62 + raw_center_y * 0.30
            if plate_source == "rear_plate_center":
                return 0.35 + raw_center_y * 0.32
            if plate_source == "rear_plate_left":
                return 0.38 + raw_center_y * 0.34
            if plate_source == "rear_plate_left_tight":
                return 0.45 + raw_center_y * 0.23
            if plate_source == "rear_plate_right":
                return 0.40 + raw_center_y * 0.32
            if plate_source == "rear_plate_right_tight":
                return 0.45 + raw_center_y * 0.23
            if plate_source == "rear_plate_lower_center":
                return 0.62 + raw_center_y * 0.28
            if plate_source == "rear_plate_low_tight":
                return 0.68 + raw_center_y * 0.18
            if plate_source == "rear_plate_lower_band":
                return 0.58 + raw_center_y * 0.34
            return raw_center_y

        plate_center_y = plate_center_y_ratio()
        plate_source = (plate_ocr or {}).get("source_crop") or ""
        if plate_read and expected_view in ("front", "front_angle") and plate_source.startswith("rear_plate") and plate_center_y is not None and plate_center_y < 0.64:
            return {
                "detected_view": "rear",
                "confidence": 0.82,
                "evidence": "plat nomor terbaca di area tengah pintu belakang, sehingga foto lebih cocok sebagai rear",
                "signals": {
                    "fast_plate_based": True,
                    "aspect_ratio": round(float(ratio), 3),
                    "plate_center_y": round(float(plate_center_y), 3),
                },
            }
        if plate_read and expected_view == "rear":
            if plate_center_y is not None and plate_source.startswith("rear_plate") and plate_center_y < 0.64:
                return {
                    "detected_view": "rear",
                    "confidence": 0.82,
                    "evidence": "plat nomor terbaca di area tengah pintu belakang, sehingga foto lebih cocok sebagai rear",
                    "signals": {
                        "fast_plate_based": True,
                        "aspect_ratio": round(float(ratio), 3),
                        "plate_center_y": round(float(plate_center_y), 3),
                    },
                }
            if plate_center_y is not None and plate_center_y >= 0.64:
                return {
                    "detected_view": "front",
                    "confidence": 0.82,
                    "evidence": "plat nomor terbaca rendah di area bumper, sehingga foto lebih cocok sebagai front daripada rear",
                    "signals": {
                        "fast_plate_based": True,
                        "aspect_ratio": round(float(ratio), 3),
                        "plate_center_y": round(float(plate_center_y), 3),
                    },
                }
            visual_detection = detect_vehicle_view(image_path, expected_view)
            visual_detection = refine_vehicle_view_with_plate(visual_detection, plate_ocr)
            detected = (visual_detection or {}).get("detected_view")
            if detected in ("rear", "front"):
                return visual_detection
            return {
                "detected_view": "rear",
                "confidence": 0.72,
                "evidence": "plat nomor terbaca pada slot belakang; fast screen memakai slot rear sebagai hipotesis kerja",
                "signals": {"fast_plate_based": True, "aspect_ratio": round(float(ratio), 3)},
            }
        if plate_read and expected_view not in ("front", "front_angle"):
            return {
                "detected_view": "front",
                "confidence": 0.82,
                "evidence": "plat nomor depan terbaca jelas; foto tidak cocok untuk slot non-depan",
                "signals": {"fast_plate_based": True, "aspect_ratio": round(float(ratio), 3)},
            }
        if expected_view in ("front", "rear", "front_angle"):
            if plate_read:
                detected = "front_angle" if expected_view == "front_angle" else expected_view
                return {
                    "detected_view": detected,
                    "confidence": 0.82,
                    "evidence": "plat nomor terbaca pada slot wajib plat; fast screen tidak menjalankan damage detector",
                    "signals": {"fast_plate_based": True, "aspect_ratio": round(float(ratio), 3)},
                }
            visual_detection = detect_vehicle_view(image_path, expected_view)
            detected = (visual_detection or {}).get("detected_view")
            if detected in ("front", "rear", "front_angle"):
                return visual_detection
            return {
                "detected_view": "unknown",
                "confidence": 0.35,
                "evidence": "plat nomor tidak terbaca pada slot wajib plat",
                "signals": {"fast_plate_based": True, "aspect_ratio": round(float(ratio), 3)},
            }
        if expected_view in ("side", "left_side", "right_side"):
            if plate_read:
                return {
                    "detected_view": "front",
                    "confidence": 0.82,
                    "evidence": "plat nomor terbaca jelas pada slot samping; foto lebih cocok sebagai front/rear daripada side-full",
                    "signals": {"fast_plate_based": True, "aspect_ratio": round(float(ratio), 3)},
                }
            fast_side_detection = detect_side_profile_fast(image_path, expected_view)
            if fast_side_detection:
                return fast_side_detection
            visual_detection = detect_vehicle_view(image_path, expected_view)
            detected = (visual_detection or {}).get("detected_view")
            signals = (visual_detection or {}).get("signals") or {}
            weak_side_signal = (
                detected in ("side", "left_side", "right_side")
                and float((visual_detection or {}).get("confidence") or 0) < 0.7
                and not signals.get("wide_side_profile")
                and max(
                    float(signals.get("left_red_score") or 0),
                    float(signals.get("right_red_score") or 0),
                    float(signals.get("front_left_score") or 0),
                    float(signals.get("front_right_score") or 0),
                ) <= 0
            )
            if weak_side_signal and expected_view in ("left_side", "right_side"):
                expected_prefix = "left" if expected_view == "left_side" else "right"
                same_bright = float(signals.get(f"{expected_prefix}_front_brightness") or 0)
                other_prefix = "right" if expected_prefix == "left" else "left"
                other_bright = float(signals.get(f"{other_prefix}_front_brightness") or 0)
                if same_bright >= 0.28 and same_bright >= other_bright * 2.0:
                    return {
                        "detected_view": expected_view,
                        "confidence": 0.58,
                        "evidence": "front brightness dominan konsisten dengan slot sisi yang diminta pada foto rear-quarter",
                        "signals": {**signals, "rear_quarter_brightness_tie_break": True},
                    }
            if weak_side_signal:
                return {
                    "detected_view": "unknown",
                    "confidence": 0.35,
                    "evidence": "sinyal samping lemah; foto tidak cukup aman untuk diterima sebagai slot sisi",
                    "signals": {**signals, "fast_rejected_weak_side_signal": True},
                }
            if expected_view == "side" and (visual_detection or {}).get("detected_view") == "unknown" and ratio >= 1.25:
                return {
                    "detected_view": "side",
                    "confidence": 0.62,
                    "evidence": "profil kendaraan lebar tanpa plat terbaca; diterima sebagai side-full",
                    "signals": {"fast_wide_side_fallback": True, "aspect_ratio": round(float(ratio), 3)},
                }
            return visual_detection
        if expected_view in ("interior_dashboard", "speedometer", "vin"):
            return detect_vehicle_view(image_path, expected_view)
        return {
            "detected_view": "unknown",
            "confidence": 0.0,
            "evidence": "slot tidak dikenal oleh fast screen",
            "signals": {"aspect_ratio": round(float(ratio), 3)},
        }
    except Exception as exc:
        return {
            "detected_view": "unknown",
            "confidence": 0.0,
            "evidence": f"fast view detector gagal: {exc}",
            "signals": {},
        }


def serve_stdio(args):
    model_path = Path(args.model)
    if args.fast_screen:
        model = None
        setup_error = None
        get_ocr_engine()
    else:
        try:
            from ultralytics import YOLO
            model = YOLO(str(model_path)) if model_path.exists() else None
            setup_error = None if model else f"Model not found: {model_path}"
        except Exception as exc:
            model = None
            setup_error = f"YOLO worker tidak siap: {exc}"

    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        started = time.perf_counter()
        try:
            request = json.loads(line)
            request_id = request.get("id")
            image_path = Path(request.get("image", ""))
            if setup_error:
                payload = {
                    "id": request_id,
                    "ok": False,
                    "provider": "local-yolo-ultralytics",
                    "model": str(model_path),
                    "image": image_meta(image_path),
                    "detections": [],
                    "error": setup_error,
                }
            elif not image_path.exists():
                payload = {
                    "id": request_id,
                    "ok": False,
                    "provider": "local-yolo-ultralytics",
                    "model": str(model_path),
                    "image": image_meta(image_path),
                    "detections": [],
                    "error": f"Image not found: {image_path}",
                }
            elif args.fast_screen:
                payload = predict_fast_screen(
                    image_path,
                    bool(request.get("plate_ocr", args.plate_ocr)),
                    str(request.get("expected_view") or ""),
                    str(request.get("expected_plate") or ""),
                    request.get("cached_plate_ocr"),
                )
                payload["id"] = request_id
                payload["model"] = "fast-view-ocr"
            else:
                payload = predict_image(
                    model,
                    image_path,
                    float(request.get("conf", args.conf)),
                    int(request.get("imgsz", args.imgsz)),
                    request.get("device", args.device),
                    bool(request.get("side_crops", args.side_crops)),
                    bool(request.get("plate_ocr", args.plate_ocr)),
                    str(request.get("expected_view") or ""),
                    str(request.get("expected_plate") or ""),
                )
                payload["id"] = request_id
                payload["model"] = str(model_path)
            payload["elapsedMs"] = round((time.perf_counter() - started) * 1000)
            emit(payload)
            sys.stdout.flush()
        except Exception as exc:
            emit({
                "id": None,
                "ok": False,
                "provider": "local-yolo-ultralytics",
                "model": str(model_path),
                "detections": [],
                "error": str(exc),
                "elapsedMs": round((time.perf_counter() - started) * 1000),
            })
            sys.stdout.flush()


def main():
    parser = argparse.ArgumentParser(description="Run local YOLO vehicle damage segmentation.")
    parser.add_argument("--image")
    parser.add_argument("--model", default="")
    parser.add_argument("--conf", type=float, default=0.2)
    parser.add_argument("--imgsz", type=int, default=1024)
    parser.add_argument("--device", default=None)
    parser.add_argument("--serve-stdio", action="store_true")
    parser.add_argument("--fast-screen", action="store_true")
    parser.add_argument("--side-crops", action="store_true")
    parser.add_argument("--plate-ocr", action="store_true")
    args = parser.parse_args()

    started = time.perf_counter()
    model_path = Path(args.model)

    if args.serve_stdio:
        serve_stdio(args)
        return

    if not args.image:
        emit({
            "ok": False,
            "provider": "local-yolo-ultralytics",
            "model": str(model_path),
            "image": {"width": 0, "height": 0},
            "detections": [],
            "error": "--image wajib diisi untuk mode one-shot.",
            "elapsedMs": round((time.perf_counter() - started) * 1000),
        })
        return

    image_path = Path(args.image)
    meta = image_meta(image_path)

    if not image_path.exists():
        emit({
            "ok": False,
            "provider": "local-yolo-ultralytics",
            "model": str(model_path),
            "image": meta,
            "detections": [],
            "error": f"Image not found: {image_path}",
            "elapsedMs": round((time.perf_counter() - started) * 1000),
        })
        return

    if not model_path.exists():
        emit({
            "ok": False,
            "provider": "local-yolo-ultralytics",
            "model": str(model_path),
            "image": meta,
            "detections": [],
            "error": f"Model not found: {model_path}",
            "elapsedMs": round((time.perf_counter() - started) * 1000),
        })
        return

    try:
        from ultralytics import YOLO
    except Exception as exc:
        emit({
            "ok": False,
            "provider": "local-yolo-ultralytics",
            "model": str(model_path),
            "image": meta,
            "detections": [],
            "error": f"Ultralytics belum terpasang: {exc}",
            "setupHint": "Jalankan: python -m pip install ultralytics",
            "elapsedMs": round((time.perf_counter() - started) * 1000),
        })
        return

    model = YOLO(str(model_path))
    payload = predict_image(model, image_path, args.conf, args.imgsz, args.device, args.side_crops, args.plate_ocr)
    payload["model"] = str(model_path)
    payload["elapsedMs"] = round((time.perf_counter() - started) * 1000)
    emit(payload)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        emit({
            "ok": False,
            "provider": "local-yolo-ultralytics",
            "detections": [],
            "error": str(exc),
        })
        sys.exit(0)
