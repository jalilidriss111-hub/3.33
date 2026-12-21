# 03:33 — THE CINEMA NIGHTMARE · Part 1
Run: `python3 -m http.server 8000` → open http://localhost:8000/?debug (debug shows house-cm coordinates).
three.js loads from jsDelivr (importmap in index.html). For the offline APK: `bash tools/vendor-three.sh`, then Capacitor (`capacitor.config.json` included).
Story anchors/scales: `src/config.js`. Modules: AssetLoader, AudioUnlockManager, InputManager, CameraFPController, InventoryInspectSystem, PauseMenu(+MainMenu), InteractSubtitles, TVOverlayController, StateMachine, SceneTransition, Story, World, Game.

## Android debug APK

This is a vanilla JavaScript web app wrapped with Capacitor; the Android project is generated during the build and is not committed. The APK workflow runs on every push and can also be started with **Actions → Build Android debug APK → Run workflow**. Download the `android-debug-apk` artifact from the completed run; it is retained for 14 days. No repository secrets or environment variables are required.

For a local build, use Node.js 24+, Java 21, and Android SDK platform 37/build-tools 37.0.0:

```sh
npm ci
bash tools/vendor-three.sh
npm run build
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
```
