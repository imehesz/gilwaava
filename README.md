# GILWAAVA

**GIF Importer Loader With An Anti Vulgar Acronym** — a small Electron desktop app for searching GIPHY, previewing results, and either downloading a GIF or dragging it straight out of the app onto your desktop or another window.

Repo: https://github.com/imehesz/gilwaava

## Features

- Search GIPHY from a search bar at the top of the window.
- Click **Download** on any result to save it to disk via a native save dialog.
- Drag a result's thumbnail out of the window to drop the real `.gif` file onto the desktop, a folder, or another app (Windows and macOS).
- ⚙) opens **Settings**, where you paste your own GIPHY API key — no code or config file editing required. The key is stored locally in the app's own data folder and persists across restarts. (might add more sources later)

## Getting a GIPHY API key

1. Go to [developers.giphy.com](https://developers.giphy.com) and create an account.
2. Create a new app, choosing **API** (not SDK).
3. Select **Beta key** — it activates instantly and is fine for personal use (production keys require a review process meant for public-facing apps).
4. Paste the key into the app via the gear icon.

## Running from source

```
npm install
npm start
```

## Building a Windows executable

```
npm run package:win
```

This produces an unpacked, runnable build at `dist/gilwaava-win32-x64/gilwaava.exe` — no installer, just copy the folder wherever you want to run it. Building this way from Linux/WSL requires `wine64` installed (used by the packager to stamp the Windows executable's metadata).

## Notes

- The GIPHY API key is never bundled into the built app — it's entered through the Settings UI and stored per-machine.
- Cached GIFs (used to make dragging instant) live in a temp folder and can be safely deleted; they'll be re-downloaded on demand.
