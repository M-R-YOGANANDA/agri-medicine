#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

echo "Running AgriBot unit tests..."
./gradlew testDebugUnitTest --no-daemon

echo "Building Debug APK..."
./gradlew assembleDebug --no-daemon

echo "Building Release APK..."
./gradlew assembleRelease --no-daemon

echo ""
echo "Built APK outputs:"
ls -lh app/build/outputs/apk/debug/*.apk || true
ls -lh app/build/outputs/apk/release/*.apk || true
