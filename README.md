# Trace MVP (Desktop)

Electron + React + TypeScript MVP for your PRD, with:
- Zustand for app state
- Dexie.js (IndexedDB) for offline-first local persistence
- Framer Motion for interaction animation
- Howler.js for completion sounds
- Firebase Auth + Firestore sync

## Implemented MVP scope
- Desktop sticky-note style window (frameless, always-on-top) with visibility toggle
- Work/Personal context switching
- Note creation, task add/complete, archive behavior
- Handwritten-style task list + strike-through completion animation
- Texture switching (matte/neon/recycled/vellum)
- Local-first persistence (Dexie)
- Sync queue + manual sync to Firestore
- Email/password auth (Firebase)

## Desktop shortcuts
- `Cmd/Ctrl + Shift + T` -> Toggle app visibility
- `Cmd/Ctrl + Shift + W` -> Switch to Work
- `Cmd/Ctrl + Shift + P` -> Switch to Personal

## Project structure
- `src/main` Electron main process
- `src/preload` secure preload bridge
- `src/renderer` React renderer (Vite app)

## Setup
1. Install deps:
```bash
npm install
```

2. Configure Firebase:
```bash
cp .env.example .env
```
Fill all `VITE_FIREBASE_*` vars.

3. Optional sounds:
- Place `complete.mp3` and `all-complete.mp3` in `src/renderer/public/sounds/`

4. Run desktop app in dev:
```bash
npm run dev
```

5. Build:
```bash
npm run build
```

## Firebase notes
- Enable **Email/Password** provider in Firebase Auth.
- Firestore data path used by app: `users/{uid}/notes/{noteId}`.

## Mobile plan
The codebase is organized so mobile can be built later in React Native with shared domain models and Firebase backend contracts.
