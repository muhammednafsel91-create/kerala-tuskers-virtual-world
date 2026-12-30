# KERALA TUSKERS FC — Virtual World

An evolving 3D world prototype for the fictional KERALA TUSKERS FC interactive content series.

## First preview
- Explore a landscaped club grounds area in 3D.
- Walk using **W A S D** or the **arrow keys**.
- Drag to look around and scroll to zoom.
- A clearly marked **Future Stadium Zone** is reserved for a future episode. It is not a completed stadium.
- More areas and activities can be added as the story progresses.

## Run locally
Open `index.html` through a local static web server. The Three.js module is loaded from jsDelivr, so an internet connection is required.

## GitHub Pages
The repository includes a GitHub Actions workflow at `.github/workflows/pages.yml`.
In the repository, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**. Pushes to `main` will then deploy the site automatically.

## Project files
- `index.html` — page structure and interface
- `style.css` — visual styling
- `main.js` — Three.js world, camera and movement
- `.github/workflows/pages.yml` — Pages deployment

This is an early visual prototype. It does not include accounts, saved progress, multiplayer, online leaderboards or a real stadium.