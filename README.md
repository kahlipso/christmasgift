# Starlight

Run `python -m http.server 8000 --directory public` from the repository root and open http://localhost:8000. The original Pygame version remains in main.py.

## Vercel

Import the repository at its root. Use the Other preset with no build command. vercel.json selects public as the static output directory. Only files in public are part of the experience.

## Opening and music

The wrapped gift appears while the scene and audio load. Tap the box or 轻触开启 to start the music and untie the ribbon. Replay returns to the closed gift. The next tap starts the song from the beginning and respects the mute setting.

Replace public/song.m4a to change the music, or edit the soundtrack path on the first line of public/scene.js. An empty path gives a silent experience. A missing or slow track does not block the gift. Files under public are accessible to visitors once deployed.

The gift opens over 0.86 seconds. The light traces the greeting stroke by stroke over 3.65 seconds and reaches the base of the spiral 5.21 seconds after the tap. The spiral takes 4.35 seconds. The foliage starts 0.25 seconds before the spiral finishes and falls over 2.25 seconds. The star takes 0.62 seconds from the moment the spiral reaches the top. Adjust the timing constants at the top of `public/scene.js`.

Drag or swipe across the tree to turn it. Tap the star to make it glow brighter. With reduced motion enabled the gift fades, the greeting appears as a whole and the tree only turns by hand.

## Using your own handwriting

Edit the inline SVG with `id="handwriting"` in `public/index.html`. Keep its 460 × 295 viewBox and replace the contents of the `data-line` groups with your SVG paths. The existing transform centers the greeting. Remove it if your paths already use the full viewBox coordinates.

Use open, single-line pen strokes in writing order. Start each stroke with an absolute `M`. Outlined text will trace both edges of each letter. `public/lettering.js` measures the paths at startup, distributes the writing time and places the light at the tip of each stroke.
