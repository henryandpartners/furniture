# Studio Furniture Lab

Interactive 3D configurator for aluminium-profile studio desks and mobile shelving.

Live site: https://studio-furniture-lab-henry.theyrneh.chatgpt.site/

## Run locally

Requires Python 3 for the local server. No build or package installation is needed.

```sh
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000 in your browser.

## Verify geometry

Requires Node.js.

```sh
node tests/geometry.cjs
```

## Files

- `dist/index.html` — application page
- `dist/app.js` — 3D viewer, parametric geometry and exports
- `dist/style.css` — interface styles
- `tests/geometry.cjs` — geometry and export checks
- `.openai/hosting.json` — existing ChatGPT Sites hosting configuration

Imported from the Studio Furniture Lab source repository at commit `8c36d1f388650af9e2c17d0a1e13b4f5316a4afb`.

The existing live site remains hosted on ChatGPT Sites. This GitHub copy does not automatically synchronize with that hosting repository.
