#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
SDK="${ANDROID_HOME:-$HOME/workspace/tools/android-sdk}"
JAVA_HOME="${JAVA_HOME:-$HOME/workspace/tools/jdk17}"
BUILD_TOOLS="$SDK/build-tools/34.0.0"
ANDROID_JAR="$SDK/platforms/android-34/android.jar"
OUT="$ROOT/build/manual"
APK_UNSIGNED="$OUT/forma-unsigned.apk"
APK_ALIGNED="$OUT/forma-aligned.apk"
APK_FINAL="$ROOT/Forma.apk"
KEYSTORE="$ROOT/debug.keystore"

export JAVA_HOME
export PATH="$JAVA_HOME/bin:$BUILD_TOOLS:$PATH"

rm -rf "$OUT"
mkdir -p "$OUT/compiled" "$OUT/classes" "$OUT/dex" "$OUT/gen"

"$BUILD_TOOLS/aapt2" compile --dir "$ROOT/app/src/main/res" -o "$OUT/compiled/res.zip"
"$BUILD_TOOLS/aapt2" link \
  -o "$OUT/resources.apk" \
  -I "$ANDROID_JAR" \
  --manifest "$ROOT/app/src/main/AndroidManifest.xml" \
  --java "$OUT/gen" \
  --min-sdk-version 24 \
  --target-sdk-version 34 \
  --version-code 8 \
  --version-name 1.2.3 \
  "$OUT/compiled/res.zip"

javac -source 17 -target 17 \
  -classpath "$ANDROID_JAR" \
  -d "$OUT/classes" \
  $(find "$ROOT/app/src/main/java" "$OUT/gen" -name '*.java')

"$BUILD_TOOLS/d8" \
  --lib "$ANDROID_JAR" \
  --min-api 24 \
  --output "$OUT/dex" \
  $(find "$OUT/classes" -name '*.class')

cp "$OUT/resources.apk" "$APK_UNSIGNED"
cd "$OUT/dex"
zip -q "$APK_UNSIGNED" classes.dex
cd "$ROOT/app/src/main"
zip -q -r "$APK_UNSIGNED" assets

"$BUILD_TOOLS/zipalign" -f -p 4 "$APK_UNSIGNED" "$APK_ALIGNED"

if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair \
    -keystore "$KEYSTORE" \
    -storepass android \
    -keypass android \
    -alias androiddebugkey \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -dname "CN=Forma Debug,O=Srujan,C=IN"
fi

"$BUILD_TOOLS/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-pass pass:android \
  --key-pass pass:android \
  --out "$APK_FINAL" \
  "$APK_ALIGNED"

"$BUILD_TOOLS/apksigner" verify --verbose "$APK_FINAL"
ls -lh "$APK_FINAL"
