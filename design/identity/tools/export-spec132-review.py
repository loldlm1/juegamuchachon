"""Lossless derivatives and canonical records for the finite real-page review capture."""
import hashlib
import json
from pathlib import Path
import sys
from PIL import Image

root = Path(__file__).resolve().parents[1]
capture_dir = Path(sys.argv[1]).resolve()
capture_sources = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else None
manifest = json.loads((capture_dir / "capture-manifest.json").read_text())
destination = root / "exports/spec132/review"
destination.mkdir(parents=True, exist_ok=True)
inventory_path = root / "assets.json"
inventory = json.loads(inventory_path.read_text())
prior = [item for item in inventory["assets"] if item.get("proposalScope") != "spec132-t06"]
records = []
digest = lambda data: hashlib.sha256(data).hexdigest()
for capture in manifest["captures"]:
    name = f'{capture["candidate"]}-{capture["name"]}'
    original = capture_dir / f"{name}.png"
    assert digest(original.read_bytes()) == capture["pngSha256"]
    path = destination / f"{name}.webp"
    with Image.open(original) as image:
        assert image.size == (capture["fullPage"]["width"], capture["fullPage"]["height"])
        image.save(path, lossless=True, method=6)
        with Image.open(path) as exported:
            assert exported.convert("RGBA").tobytes() == image.convert("RGBA").tobytes()
    data = path.read_bytes()
    capture["export"] = {"path": path.relative_to(root).as_posix(), "sha256": digest(data), "bytes": len(data), "recipe": "Pillow 13.0.0 lossless WebP method=6; decoded RGBA identical to captured PNG"}
    records.append({"path": capture["export"]["path"], "role": "review-screenshot", "purpose": f'T06 actual local {capture["name"]} comparison; static full-page frame', "format": "WebP", "bytes": len(data), "sha256": digest(data), "source": "standalone/app.ts", "provenance": "PROVENANCE.md#specification132-t06-combined-review-packet", "approval": "review-artifact-only-owner-selection-pending", "proposalScope": "spec132-t06", "runtime": True, "productionUse": False, "reviewStatus": "packet-director-independent-and-owner-review-pending", "candidate": capture["candidate"], "width": capture["fullPage"]["width"], "height": capture["fullPage"]["height"], "proof": "exports/spec132/review/capture-proof.json"})
manifest["captureRecipe"] = {"path": "tools/capture-spec132-review.mjs", "sha256": digest((root / "tools/capture-spec132-review.mjs").read_bytes())}
manifest["exportRecipe"] = {"path": "tools/export-spec132-review.py", "sha256": digest(Path(__file__).read_bytes())}
manifest["scope"] = "Real local full-page screenshots and static normal/reduced frames. Capture source/build hashes describe the capture revision before screenshot registration. No listening, owner acceptance, physical-device or native performance claim."
if capture_sources:
    changes = []
    for source, original_hash in manifest["sources"].items():
        current_hash = digest((root.parents[1] / source).read_bytes())
        if current_hash != original_hash:
            assert source in {"design/identity/standalone/app.ts", "design/identity/standalone/review-controls.ts", "design/identity/standalone/review.ts", "design/identity/standalone/review.css"}, source
            original = (capture_sources / Path(source).name).read_bytes()
            assert digest(original) == original_hash
            changes.append({"path": source, "captureSha256": original_hash, "currentSha256": current_hash})
    app_before = (capture_sources / "app.ts").read_text()
    app_now = (root / "standalone/app.ts").read_text()
    render = lambda text: text[text.index("  dispose()\n", text.index("function render(")):text.index("\naccessSelector.addEventListener")]
    assert render(app_before) == render(app_now)
    audio = lambda text: text[text.index("export function mountReviewAudio"):]
    assert audio((capture_sources / "review-controls.ts").read_text()) == audio((root / "standalone/review-controls.ts").read_text())
    css_before = (capture_sources / "review.css").read_text()
    css_now = (root / "standalone/review.css").read_text()
    inverse_rule = ".review-candidate>.review-inverse{overflow:auto}.review-candidate>.review-inverse>img{max-width:none}\n"
    layout_rule = ".review-candidate,.review-candidate details[open],.review-vector,.review-capture{grid-template-columns:minmax(0,1fr)}.review-candidate details,.review-candidate details>*,.review-capture>a{min-width:0}\n"
    assert css_now.replace(inverse_rule, "").replace(layout_rule, "") == css_before
    manifest["postCaptureBinding"] = {"scope": "Later exact-anchor history validation/focus and overview-only inverse-size/caption/grid containment fixes. Original capture source/build hashes above remain historical. The selected-view DOM/native-mount body after disposal and review media lifetime are byte-identical components; added rules require overview-only review-candidate/vector/capture classes absent from every captured player route.", "changedWholeSources": changes, "unchangedComponents": {"app.ts selected-view DOM/native-mount body after disposal": digest(render(app_now).encode()), "review-controls.ts mountReviewAudio()": digest(audio((root / "standalone/review-controls.ts").read_text()).encode())}, "reviewOnlyCssRules": [inverse_rule.strip(), layout_rule.strip()]}
proof = destination / "capture-proof.json"
proof.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
data = proof.read_bytes()
records.append({"path": proof.relative_to(root).as_posix(), "role": "review-proof", "purpose": "T06 capture source/build/PNG/lossless-export binding; excludes its own hash", "format": "JSON", "bytes": len(data), "sha256": digest(data), "source": "tools/capture-spec132-review.mjs", "provenance": "PROVENANCE.md#specification132-t06-combined-review-packet", "approval": "evidence-only-not-owner-acceptance", "proposalScope": "spec132-t06", "runtime": True, "productionUse": False, "reviewStatus": "packet-director-independent-and-owner-review-pending"})
inventory["assets"] = prior + records
inventory_path.write_text(json.dumps(inventory, indent=2) + "\n")
print(json.dumps({"priorRecordsUnchanged": len(prior), "newReviewRecords": len(records), "captures": len(manifest["captures"]), "proofSha256": digest(data)}))
