<div align="center">

<img src="screenshots/logo.png" width="120" alt="Forma logo" />

# Forma

**A minimal, offline-first workout & calisthenics tracker.**

Log sets fast, follow a plan, watch your progress — no account, no ads, no internet needed.

[**Download the Android APK**](https://github.com/srujan-2k7/forma/releases/latest)

</div>

## Screenshots

<p align="center">
  <img src="screenshots/home-light.png" width="300" alt="Forma home screen, light mode" />
  <img src="screenshots/home-dark.png" width="300" alt="Forma home screen, AMOLED dark mode" />
</p>

## Features

- **439-exercise library** — searchable, filterable by muscle, equipment and difficulty
- **Live workout logging** — sets, reps, weight and time, with previous-performance hints
- **Smart PR detection** — a personal record only counts when you beat a previous saved session
- **Auto rest timer** — starts when you complete a set, with sound and haptic feedback
- **Training plans** — Push Pull Legs, Upper / Lower, Full Body, 5x5 Strength, Beginner and Advanced Calisthenics, plus a custom plan builder
- **Progress tracking** — volume, streaks, body weight and measurement history
- **AMOLED dark mode** — pure black, with phone status and navigation bars that match the theme
- **Haptics** — a small tactile tick on every completed set, stronger buzz for PRs
- **Offline-first** — everything is stored on your device; export and import your data anytime
- **Music player** — play your own tracks during a workout

## Install on Android

1. Open the [latest release](https://github.com/srujan-2k7/forma/releases/latest).
2. Download `Forma.apk`.
3. Open the file and allow installs from your browser or file manager when Android asks.
4. Done — Forma works fully offline after install.

## Run the web app

```bash
npm install --legacy-peer-deps
npm run dev
```

## Build

```bash
npm run build
```

The Android app is a lightweight native shell in `android/` that bundles the web build and works completely offline.

## Tech

React · TypeScript · Vite · Tailwind CSS · Motion · Lucide icons
