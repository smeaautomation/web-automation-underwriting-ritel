import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import test from "node:test";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const PYTHON_PATH = process.env.VEHICLE_YOLO_PYTHON || "C:\\Users\\2789\\.cache\\codex-runtimes\\codex-primary-runtime\\dependencies\\python\\python.exe";

test("Fort Cyber CLI maps raw model angles to 3 review labels without loading model", async () => {
  const { stdout } = await execFileAsync(PYTHON_PATH, [
    "scripts/vehicle-fort-cyber-angle.py",
    "--map-angle",
    "45",
    "--map-angle",
    "63",
    "--map-angle",
    "180",
    "--map-angle",
    "270"
  ], { maxBuffer: 1024 * 1024 });

  const payload = JSON.parse(stdout);
  assert.deepEqual(payload, {
    provider: "fort-cyber-car-orientation",
    mode: "map-angle",
    results: [
      {
        angle_degrees: 45,
        proposed_label: "front",
        nearest_canonical_angle: 0,
        nearest_canonical_distance: 45,
        label_status: "needs_review"
      },
      {
        angle_degrees: 63,
        proposed_label: "side",
        nearest_canonical_angle: 90,
        nearest_canonical_distance: 27,
        label_status: "needs_review"
      },
      {
        angle_degrees: 180,
        proposed_label: "rear",
        nearest_canonical_angle: 180,
        nearest_canonical_distance: 0,
        label_status: "needs_review"
      },
      {
        angle_degrees: 270,
        proposed_label: "side",
        nearest_canonical_angle: 270,
        nearest_canonical_distance: 0,
        label_status: "needs_review"
      }
    ]
  });
});

test("Fort Cyber stdio worker maps angles over JSON lines without loading model", async () => {
  const child = spawn(PYTHON_PATH, [
    "scripts/vehicle-fort-cyber-angle.py",
    "--serve-stdio"
  ], { windowsHide: true });

  let stdout = "";
  let stderr = "";
  child.stdout.on("data", (chunk) => { stdout += chunk; });
  child.stderr.on("data", (chunk) => { stderr += chunk; });
  child.stdin.write(`${JSON.stringify({ id: "map-1", map_angle: 270 })}\n`);

  const line = await waitForLine(() => stdout, 5000);
  child.kill();

  const payload = JSON.parse(line);
  assert.equal(stderr, "");
  assert.equal(payload.id, "map-1");
  assert.equal(payload.ok, true);
  assert.equal(payload.result.proposed_label, "side");
  assert.equal(typeof payload.result.elapsed_ms, "number");
});

test("Fort Cyber stdio worker can apply raw side class when mapping angles", async () => {
  const child = spawn(PYTHON_PATH, [
    "scripts/vehicle-fort-cyber-angle.py",
    "--serve-stdio"
  ], { windowsHide: true });

  let stdout = "";
  let stderr = "";
  child.stdout.on("data", (chunk) => { stdout += chunk; });
  child.stderr.on("data", (chunk) => { stderr += chunk; });
  child.stdin.write(`${JSON.stringify({ id: "map-left", map_angle: 125.63, model_angle_class: "left" })}\n`);

  const line = await waitForLine(() => stdout, 5000);
  child.kill();

  const payload = JSON.parse(line);
  assert.equal(stderr, "");
  assert.equal(payload.id, "map-left");
  assert.equal(payload.ok, true);
  assert.equal(payload.result.proposed_label, "side");
});

async function waitForLine(read, timeoutMs) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    const line = read().split(/\r?\n/).find(Boolean);
    if (line) return line;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error("Timed out waiting for worker line");
}
