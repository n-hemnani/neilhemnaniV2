# Browser parity checklist

Run `npm run build`, then `npm run preview`. Use the printed URL in a fresh tab.
Compare against [the behavior notes](behavior.md) and record the browser, viewport, and any differences.

## Visual references

| Viewport | Home | Music |
| --- | --- | --- |
| 390 × 844 | [Home](screenshots/home-390x844.png) | [Music](screenshots/music-390x844.png) |
| 1440 × 900 | [Home](screenshots/home-1440x900.png) | [Music](screenshots/music-1440x900.png) |

Captured in headless Chromium 151 on macOS at 100% zoom, device scale 1, with reduced motion on,
sound enabled, and scroll at the top. Gray rectangles stand in for third-party frame contents.
Compare player bounds and spacing separately from the live artwork.

- [ ] Compare the drawing border, navigation, footer, mute icon, skeleton, and hoop with both reference sizes.
- [ ] At a 16px default font, check one pixel below, at, and above these boundaries.

| Boundary | Expected layout |
| --- | --- |
| 672px wide | Through this width the drawing centers, the skeleton shrinks, and players use the short height. |
| 768px wide | From here the hoop appears with hover and a fine pointer. Test gameplay separately with motion enabled. |
| 928px wide | Through this width the Music header stacks and its navigation uses three columns instead of six. |
| 1376px wide and 480px tall | The Music gutter applies at widths 673–1376px when height is at least 480px. |

## Navigation and assets

- [ ] Open Home, use Tab to reach Music and Resume, and check that the four placeholders stay inactive.
- [ ] Visit Music, scroll down, then return via the site name. Check titles, active styling, scroll reset, Back and Forward.
- [ ] Open `/music.html` and `/#/missing`. Expect Music and Home respectively.
- [ ] Download the resume and verify it matches the PDF in `public/`. Check for missing local assets and console errors.
- [ ] Compare the five iframe URLs, titles, order, and playback permissions before and after. Check live embeds separately.

## Interaction

- [ ] Turn reduced motion off. Wait five seconds, move the pointer, then try keyboard input, scrolling, tab switching, and resizing.
- [ ] With a desktop mouse, drag, release, cancel, and toss using Enter and Space. Check collisions and net movement.
- [ ] Make a basket. Check for two points and one clap. Verify misses and dragging through the hoop do not score.
- [ ] Switch pages and toggle reduced motion. Check that points persist, the hoop stays aligned, and the ball and score hide together.
- [ ] Test mouse, touch, and keyboard sounds. Toggle mute, reload, and check the icon and pressed state. Repeat with storage blocked.
- [ ] For audio changes, test native fallback with Web Audio unavailable and check for stale sounds after delayed audio activation.
