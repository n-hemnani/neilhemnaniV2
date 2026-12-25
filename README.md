# neilhemnaniV2

Neil Hemnani's personal site uses React, React Router, Vite, and Matter.js.

## Local development

Use Node.js 22 to match the deployment workflow.

```sh
npm ci
npm run dev
```

Run `npm run build` to generate `dist/`, then `npm run preview` to serve that build locally.
Rebuild after making changes. See the [behavior notes](docs/behavior.md) and
[parity checklist](docs/parity-checklist.md) for browser checks and screenshots.

## Site structure

- `src/main.jsx` mounts the hash router and imports `styles.css`.
- `src/App.jsx` switches between Home (`/`) and Music (`/#/music`). Both pages use `SiteNavigation`.
- `DancingSkeleton` stays mounted across routes and contains the basketball scene. `Basketball` runs the Matter.js simulation.
- `index.html` loads `public/click-sound.js` independently of React. The script owns the mute button and listens for the game's `basketball-score` event.

## Deployment

Pushes to `main` trigger [the GitHub Pages workflow](.github/workflows/main.yml).
It runs `npm ci` and `npm run build`, then publishes `dist/`. Vite copies
`public/` into the build, including the custom domain file and the legacy
`/music.html` redirect to `/#/music`.
