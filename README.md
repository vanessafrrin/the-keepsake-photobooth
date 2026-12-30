# The Keepsake Photobooth

A responsive, browser-only photobooth with a vintage booth illustration, eight transparent photo frames, filters, and PNG downloads. The landing page also includes a swaying curtain, glowing sign, and switch-activated printout.

## Run locally

1. Open the project folder in Visual Studio Code.
2. Start a local server from a terminal in the folder:

   ```sh
   python3 -m http.server 8000
   ```

   On Windows, use `py -m http.server 8000` if needed. The VS Code Live Server extension also works.
3. Open `http://localhost:8000` in your browser.
4. Choose **Take a photo** or **Choose pictures**, select a frame, add the required photos, then preview, customise, and download the result.

Camera access requires HTTPS or localhost and browser permission. Photos are processed in the browser and are not sent to a server. HEIC support depends on the browser; convert to JPEG or PNG if needed.

## Project files

- `index.html` — page structure and the interactive booth illustration.
- `style.css` — design tokens, component styles, booth animations, and responsive layouts.
- `script.js` — navigation, camera capture, uploads, photo ordering, frame selection, rendering, and download.
- `frame-editor.js` — editable frame headings, filters, and stamp-style frame extensions.
- `templates.js` — frame metadata and photo-window coordinates.
- `assets/frames/` — the eight transparent frame artworks.
- `assets/previews/` — thumbnails used on frame selection cards.
- `assets/booth-empty.png` — booth artwork used by the landing page.
- `assets/love-letters.png` — the printout shown when the booth switch is activated.
- `assets/paper.svg` — the page background texture.
- `assets/fonts/` — local Cormorant Garamond and DM Sans typefaces, licensed under the SIL Open Font License.
- `test-frames.cjs`, `test-editor.cjs`, and `test.cjs` — optional rendering and browser checks.

## Where to start reading

1. Read the screen sections in `index.html`.
2. Review the design tokens and the responsive breakpoints in `style.css`.
3. Follow `startPhotobooth()` and `selectTemplate()` in `script.js` to see how a session begins.
4. Explore `enableCamera()`, `takePhoto()`, and `importFiles()` for photo input.
5. Read `drawCover()` and `renderStrip()` to see how the canvas combines photos and a frame.
6. Open `frame-editor.js` to follow text, filters, and stamp-style frame rendering.

## Implementation notes

The site uses vanilla HTML, CSS, and JavaScript. It has no runtime packages, backend, database, analytics, or third-party API. A frame is selected before collecting photos because each frame has its own photo count. After collection, users can switch to another frame with the same number of slots.

The live camera and photo thumbnails use CSS filters. The downloaded PNG uses the canvas filter implementation. The curtain animation uses a clipped part of the booth artwork and respects reduced-motion preferences.

## Optional checks

The website itself has no dependencies. For canvas rendering checks, install `@napi-rs/canvas` temporarily and run:

```sh
npm install --no-save @napi-rs/canvas
node test-frames.cjs
node test-editor.cjs
```

For the browser smoke test, install Playwright and Chromium, then start the local server on port 8000:

```sh
npm install --no-save playwright
npx playwright install chromium
node test.cjs
```

Set `TEST_URL` if the local server uses a different address. Set `CHROMIUM_PATH` if the browser executable is elsewhere.
