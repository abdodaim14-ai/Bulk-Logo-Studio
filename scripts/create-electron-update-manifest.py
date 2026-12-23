#!/usr/bin/env python3
"""Create electron-updater's latest.yml for a Windows NSIS installer."""
from pathlib import Path
import argparse
import base64
import hashlib
from datetime import datetime, timezone

parser = argparse.ArgumentParser()
parser.add_argument("--version", required=True)
parser.add_argument("--file", default="release/Bulk-Logo-Studio-Setup.exe")
args = parser.parse_args()

installer = Path(args.file)
if not installer.is_file() or installer.stat().st_size == 0:
    raise SystemExit(f"Windows installer not found or empty: {installer}")

digest = base64.b64encode(hashlib.sha512(installer.read_bytes()).digest()).decode("ascii")
size = installer.stat().st_size
filename = installer.name
released = datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")
manifest = (
    f"version: {args.version}\n"
    "files:\n"
    f"  - url: {filename}\n"
    f"    sha512: {digest}\n"
    f"    size: {size}\n"
    f"path: {filename}\n"
    f"sha512: {digest}\n"
    f"releaseDate: '{released}'\n"
)
out = installer.parent / "latest.yml"
out.write_text(manifest, encoding="utf-8")
print(f"Created {out} for {filename} ({size} bytes), version {args.version}.")
