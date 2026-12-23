#!/usr/bin/env python3
"""Configure generated Capacitor Android project for a signed, versioned release."""
from pathlib import Path
import argparse
import os
import re

parser = argparse.ArgumentParser()
parser.add_argument("--version-code", required=True, type=int)
parser.add_argument("--version-name", required=True)
args = parser.parse_args()

required = ["ANDROID_KEYSTORE_PATH", "ANDROID_KEYSTORE_PASSWORD", "ANDROID_KEY_ALIAS", "ANDROID_KEY_PASSWORD"]
missing = [key for key in required if not os.environ.get(key)]
if missing:
    raise SystemExit("Missing Android signing environment: " + ", ".join(missing))

gradle = Path("android/app/build.gradle")
if not gradle.exists():
    raise SystemExit("Generated Android app/build.gradle was not found")
source = gradle.read_text(encoding="utf-8")

android_match = re.search(r"\bandroid\s*\{", source)
if not android_match:
    raise SystemExit("Could not find the Android Gradle block")

signing = """
    signingConfigs {
        release {
            storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))
            storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
            keyAlias System.getenv("ANDROID_KEY_ALIAS")
            keyPassword System.getenv("ANDROID_KEY_PASSWORD")
            storeType "PKCS12"
        }
    }
"""
source = source[:android_match.end()] + signing + source[android_match.end():]

# Update only defaultConfig values.
default_match = re.search(r"defaultConfig\s*\{", source)
if not default_match:
    raise SystemExit("Could not find defaultConfig block")
open_brace = source.find("{", default_match.start())
depth, close = 1, None
for i in range(open_brace + 1, len(source)):
    if source[i] == "{":
        depth += 1
    elif source[i] == "}":
        depth -= 1
        if depth == 0:
            close = i
            break
if close is None:
    raise SystemExit("Malformed defaultConfig block")
block = source[open_brace + 1:close]
block, code_count = re.subn(r"versionCode\s+\d+", f"versionCode {args.version_code}", block, count=1)
block, name_count = re.subn(r'versionName\s+"[^"]+"', f'versionName "{args.version_name}"', block, count=1)
if not code_count or not name_count:
    raise SystemExit("Could not update Android versionCode/versionName")
source = source[:open_brace + 1] + block + source[close:]

# Attach the permanent signing config to the release build type.
build_types = re.search(r"buildTypes\s*\{", source)
if not build_types:
    raise SystemExit("Could not find Android buildTypes block")
bt_open = source.find("{", build_types.start())
depth, bt_close = 1, None
for i in range(bt_open + 1, len(source)):
    if source[i] == "{":
        depth += 1
    elif source[i] == "}":
        depth -= 1
        if depth == 0:
            bt_close = i
            break
if bt_close is None:
    raise SystemExit("Malformed buildTypes block")
bt = source[bt_open + 1:bt_close]
release_match = re.search(r"release\s*\{", bt)
if not release_match:
    raise SystemExit("Could not find release build type")
release_open = bt.find("{", release_match.start())
if not re.search(r"signingConfig\s+signingConfigs\.release", bt[release_open:]):
    bt = bt[:release_open + 1] + "\n            signingConfig signingConfigs.release" + bt[release_open + 1:]
source = source[:bt_open + 1] + bt + source[bt_close:]

gradle.write_text(source, encoding="utf-8")
print(f"Configured signed Android release {args.version_name} (versionCode {args.version_code}).")
