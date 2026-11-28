"""Resolve the current build from the same version metadata as tools/project.cjs."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def build_path(profile="balanced"):
    version = json.loads((ROOT / "package.json").read_text())["version"]
    prefix = "0.0.1-rc"
    if not version.startswith(prefix):
        raise ValueError(f"Invalid release version: {version}")
    return ROOT / "dist" / f"Shadow-alpha-0.01-RC{version[len(prefix):]}-{profile}.html"
