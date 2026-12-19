# Gesture Drive: Canyon Rush v3

A React + Vite browser game with an isolated simulation engine, Canvas renderer,
and local MediaPipe Tasks Vision head-tilt tracking.

## Development

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. Use `npm test` for deterministic game and pose
tests and `npm run build` for a static site in `dist/`. For other users, host the
build on HTTPS: browsers require HTTPS or localhost for webcam access.

## Controls

- Head tilt mode: grant camera permission, look at the screen with your head in
  a comfortable neutral position during calibration. Lean your left/right ear
  toward your corresponding shoulder to steer. Nod forward (chin down) to
  accelerate, tilt backward (chin up) to brake, and return to neutral to coast.
  Auto-cruise is optional and off by default. Loss of tracking slows the car.
- Adjust separate steering and speed tilt sensitivity sliders or recalibrate neutral pose.
- Optional facial acceleration/braking can be enabled in Control Settings.
- Keyboard: W/A/S/D or arrow keys; space or P pauses. Touch pedals also work.

## Architecture

```
src/
  components/      React menu, HUD, settings, camera feedback
  game/engine.js   Frame-rate-independent simulation
  game/renderer.js Canvas road/vehicle renderer
  game/useGame.js  Game loop and device input
  gestures/pose.js Head geometry, neutral calibration and steering policy
  gestures/tracker.js Local model initialization
  gestures/useHeadTracking.js Camera lifecycle and live tracking
  main.jsx         Application orchestration
tests/             Pure simulation/pose unit tests
public/models/     Face Landmarker model
scripts/           Copies package-provided WASM into the local build
```

React and MediaPipe are installed through npm, and the model and WASM are served
from the same origin. Camera frames are not uploaded, recorded or used to identify
the player. Head pose is derived from landmark coordinates. The public MediaPipe
Face Landmarker float16 model (v1) is from
https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task .
The MediaPipe package is Apache-2.0 licensed. Model and runtime attribution:
Google MediaPipe (https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker).

Real-world camera/lighting and player-specific calibration still need testing.
