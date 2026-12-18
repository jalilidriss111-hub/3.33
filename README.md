# 03:33 — THE CINEMA NIGHTMARE · Part 1
Run: `python3 -m http.server 8000` → open http://localhost:8000/?debug (debug shows house-cm coordinates).
three.js loads from jsDelivr (importmap in index.html). For the offline APK: `bash tools/vendor-three.sh`, then Capacitor (`capacitor.config.json` included).
Story anchors/scales: `src/config.js`. Modules: AssetLoader, AudioUnlockManager, InputManager, CameraFPController, InventoryInspectSystem, PauseMenu(+MainMenu), InteractSubtitles, TVOverlayController, StateMachine, SceneTransition, Story, World, Game.
