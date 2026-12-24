#!/bin/bash
# Run AFTER `npx cap add android`: sets app name "3:33", launcher icons (cover art), landscape + fullscreen.
set -e; cd "$(dirname "$0")/.."; A=android/app/src/main
[ -d "$A" ] || { echo "android/ not found - run: npx cap add android"; exit 1; }
for d in mdpi hdpi xhdpi xxhdpi xxxhdpi; do cp resources/android/mipmap-$d/*.png $A/res/mipmap-$d/; done
sed -i 's#<string name="app_name">[^<]*</string>#<string name="app_name">3:33</string>#;s#<string name="title_activity_main">[^<]*</string>#<string name="title_activity_main">3:33</string>#' $A/res/values/strings.xml
grep -q 'screenOrientation' $A/AndroidManifest.xml || sed -i 's#<activity#<activity android:screenOrientation="sensorLandscape"#' $A/AndroidManifest.xml
grep -q 'windowFullscreen' $A/res/values/styles.xml || sed -i 's#<style name="AppTheme.NoActionBar"[^>]*>#&\n        <item name="android:windowFullscreen">true</item>\n        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>#' $A/res/values/styles.xml
echo "branding applied"
