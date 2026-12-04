# Pippo web preview

Phase 3 includes a parent-facing product page and a child-friendly browser preview. The preview uses scripted replies, recorded sound, and local game logic. The site has no sign-up backend and the Windows beta is a separate release step.

To see the actual Windows app before building the site, open the [Windows walkthrough and captioned videos](../../docs/walkthrough.md).
To run that app from a phone or tablet while the Windows PC hosts it, see the [mobile companion setup](../../docs/mobile-companion.md).

## Build and test

Run from the Pippo repository with the project virtual environment, Chrome and FFmpeg available. Keep the approved Phase 2 gallery at `tests/output/pippo-phase-2` or pass its directory with `--media`.

```powershell
& .\.venv\Scripts\python.exe -u sites/pippo/build.py --zip tests/output/Pippo-phase-3-preview.zip
& .\.venv\Scripts\python.exe -u sites/pippo/verify.py
```

Open `sites/pippo/dist/index.html` to review the landing page. The ZIP also runs offline after extraction. Begin with `index.html` or open `try.html` for the browser demo.

The build copies approved videos, reuses their reviewed captions and walkthrough chapters, and extracts three short voice replies. It also crops the original game artwork for the gallery. App profiles in the recordings are fictional. The interactive preview uses buttons for the scripted conversation and keeps game state in the page until reload.

The browser checks exercise the gallery filters, captions and chapter playback, recorded replies, Counting answers and level selection, story choices, and mobile layout. Screenshots are saved to `tests/output/pippo-phase-3-qa`.
