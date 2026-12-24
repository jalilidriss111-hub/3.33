#!/bin/bash
# One command to produce an Android Studio project:  bash tools/android-prepare.sh   then open the android/ folder in Android Studio.
set -e; cd "$(dirname "$0")/.."
npm install && npm install @capacitor/filesystem@^8.1.2
bash tools/vendor-three.sh
npm run build
[ -d android ] || npx cap add android
npx cap sync android
bash tools/android-brand.sh
echo "Done. Open the 'android' folder in Android Studio -> Build > Build APK(s)."
