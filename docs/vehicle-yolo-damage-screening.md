# Vehicle YOLO Damage Screening

Local damage screening flow:

1. Frontend uploads one vehicle photo.
2. Service receives `POST /screen-vehicle-damage-yolo`.
3. Local YOLO segmentation model reads damage candidates.
4. Rules convert detections into underwriting JSON.

Default local endpoint:

```text
http://127.0.0.1:18890/screen-vehicle-damage-yolo
```

Setup:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\setup-vehicle-yolo.ps1
node scripts\openclaw-codex-vehicle-vision-service.mjs
```

The model is downloaded to:

```text
models/vehicle-damage/best.pt
```

Runtime notes:

- First request is slower because the YOLO worker loads the model.
- Next requests reuse the worker while the Node service is running.
- Current default confidence is `0.20` to make screening sensitive for underwriting.
- Findings are not final claims estimation. Any detected moderate/severe damage becomes manual survey.
- The downloaded `.pt` file is ignored by Git. Re-run setup on another machine.

Production caveat:

- This uses an Ultralytics YOLO-family model trained on CarDD from Hugging Face. Before formal production rollout, confirm model and framework licensing with Legal/Procurement, and validate performance on Jasindo-labeled vehicle photos.
