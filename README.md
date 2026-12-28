# Studio Furniture Lab

Interactive 3D configurator for aluminium-profile studio desks and mobile shelving, with an apartment planner for arranging furniture.

Live site: https://studio-furniture-lab-henry.theyrneh.chatgpt.site/

## Run locally

Requires Python 3 for the local server. No build or package installation is needed.

```sh
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000 for Studio Furniture Lab, or select **Open Apartment 36 Planner** to use the planner at http://localhost:8000/apartment/.

## Apartment 36 Planner

Drag furniture in the 3D or floor-plan view. Add pieces from the library, resize or rotate them, and save layouts as JSON. The starter model is available as an [editable GLB](dist/apartment/apartment-36.glb).

The room dimensions are based on the stated 36 m² area and an assumed 2.55 m ceiling. Room sizes and door clearances are approximate.

The planner is bundled into the static site. To rebuild after editing its source:

```sh
cd apartment-planner
npm ci
npm run build
```

## Verify geometry

Requires Node.js.

```sh
node tests/geometry.cjs
```

## Files

- `dist/index.html` — application page
- `dist/app.js` — 3D viewer, parametric geometry and exports
- `dist/style.css` — interface styles
- `dist/apartment/` — bundled apartment planner and starter 3D model
- `apartment-planner/` — apartment planner source and build configuration
- `tests/geometry.cjs` — geometry and export checks
- `.openai/hosting.json` — existing ChatGPT Sites hosting configuration

Imported from the Studio Furniture Lab source repository at commit `8c36d1f388650af9e2c17d0a1e13b4f5316a4afb`.

The existing live site remains hosted on ChatGPT Sites. This GitHub copy does not automatically synchronize with that hosting repository.
