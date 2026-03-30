# ThreadVoice

A fully free, browser-based Reddit text-to-speech reader designed for GitHub Pages.

## What it does

- Paste Reddit posts or comments into a textarea
- Clean away usernames, subreddit tags, links, metadata, and UI clutter
- Select a browser voice, with Hebrew voices prioritized when available
- Control playback with play, pause, resume, stop, speed, and pitch
- Run fully client-side with no API keys and no backend

## Files

- `index.html` — app structure
- `styles.css` — modern glassmorphism-inspired UI
- `app.js` — main app wiring and events
- `cleaner.js` — Reddit text cleanup logic
- `tts.js` — browser speech queue and chunking logic
- `storage.js` — local settings persistence

## Deploy on GitHub Pages

1. Create a GitHub repository.
2. Upload all files in this folder to the repository root.
3. In GitHub, go to **Settings** → **Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select the `main` branch and the `/ (root)` folder.
6. Save, then wait for GitHub Pages to publish the site.

## Notes

- Voice quality depends on your device and browser.
- Hebrew support is best when your browser already exposes a Hebrew voice.
- The app is intentionally static so it stays fully free.
