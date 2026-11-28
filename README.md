# The Two-Bodied King — 3D Anime Opening

A browser-rendered, interactive 3D cinematic opening for **The Two-Bodied King**, built with Three.js. This is a live scene, not a pre-rendered movie file.

## Run locally

Because the project uses JavaScript modules, serve the folder from a local web server rather than opening `index.html` directly. For example:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Controls

- Play / pause, restart, next chapter and timeline seeking are available in the player.
- **Inspect Worlds** opens the production viewer. Choose any of the six sets, then drag to orbit and scroll or pinch to zoom.
- The dialogue is displayed as on-screen subtitles. There is no voice track or audio playback.
- The death sequence uses a rendered first-person camera, a monochrome post-process, separate red-eye rendering, and a procedural red fade to black. It is non-graphic.

## Built sets

1. Modern city and government building
2. Government office
3. Retirement ceremony room
4. Long government corridor
5. Street outside the government building
6. Noble estate bedroom

The environments and characters are built from real Three.js geometry and materials at runtime. The visual assets are procedural placeholders for the first production milestone; character likenesses, detailed facial rigs, high-end environment assets, and additional animation passes can be developed later without changing the story timeline.

## Hosting

This repository is set up for static hosting such as GitHub Pages. No build step is required. The scene engine is gzip-compressed for delivery and decompressed in the browser with the built-in `DecompressionStream` API. Three.js and its OrbitControls module are loaded from jsDelivr, and the typography is loaded from Google Fonts; those external resources therefore require an internet connection. Use a current Chrome or Samsung Internet browser with WebGL enabled.