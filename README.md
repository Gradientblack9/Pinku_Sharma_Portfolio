# Pinku Sharma Portfolio

A personal portfolio with a moving crimson atmosphere, orbital artwork, animated typography, scroll reveals, and interactive project cards.

## Preview locally

This is a static site; no build step or package installation is required. Serve this directory with any static HTTP server, for example:

```sh
python -m http.server 4317
```

Open `http://localhost:4317`. Existing static hosting can serve the same files directly.

## Files

- `index.html` — portfolio content, project links, and decorative artwork.
- `style.css` — responsive layout, red gradient layers, and CSS animations.
- `motion.js` — scroll reveals, count-ups, active navigation, pointer effects, and the motion preference.

The animation runtime has no external dependencies. Google Fonts supplies Syne and DM Mono, with local fallbacks if unavailable. Skills, projects, and contact information remain accessible without JavaScript.

The **Motion on/off** button saves the visitor's preference locally. System reduced-motion settings take priority. Ambient animation pauses when the tab is hidden; pointer effects are limited to desktop devices with a fine pointer.
