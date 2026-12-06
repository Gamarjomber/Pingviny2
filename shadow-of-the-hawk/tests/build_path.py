"""Resolve the current build from the same version metadata as tools/project.cjs."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def build_path(profile="balanced"):
    """One build only since 0.82.2 Alpha; the profile argument is ignored."""
    version = json.loads((ROOT / "package.json").read_text())["version"]
    if not version.endswith("-alpha"):
        raise ValueError(f"Invalid release version: {version}")
    return ROOT / "dist" / f"Shadow-of-the-Hawk-Alpha-{version[:-len('-alpha')]}.html"
