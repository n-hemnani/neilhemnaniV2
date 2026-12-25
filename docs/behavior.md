# Site behavior

These are the behaviors to preserve when refactoring. Use the [browser checklist](parity-checklist.md) to verify them.

## Pages

| URL | Document title | Content |
| --- | --- | --- |
| `/` or `/#/` | Neil Hemnani | Drawing, centered navigation, rotated work-in-progress message |
| `/#/music` | Music \| Neil Hemnani | Linked site name, navigation with Music marked current, five SoundCloud players |

Changing the route pathname scrolls to the top. Unknown hash routes are replaced with Home.
`/music.html` redirects to Music and contains a fallback link.

Both pages list Blog, Reviews, Music, Photos, Resume, Contact in that order.
Only Music and Resume are active navigation links. Resume downloads `Resume_Neil_Hemnani.pdf`.

The players use the track order and accessible titles in [MusicPage.jsx](../src/pages/MusicPage.jsx).
They show artwork, hide comments, and disable autoplay. Player height is 120px through 42rem and 166px above it.

## Motion and basketball

- The skeleton starts still at the bottom left. After five idle seconds it moves and bounces off the viewport edges.
  Pointer movement parks it again. Pointer presses, keys, scrolling, wheel input, and history changes pause it in place.
  Hiding the tab suspends motion. Returning starts a new idle delay.
- Reduced motion keeps the skeleton still and disables the ball and score.
  The hoop remains visible from 48rem wide on devices with hover and a fine primary pointer.
- With that same viewport and pointer combination and no motion restriction, the ball can be thrown with the primary mouse button.
  Release uses samples from the last 75ms. Canceling a drag gives no throw velocity.
  Enter or Space tosses the focused ball upward and toward the opposite side.
- The ball bounces off the viewport, skeleton, rim, and backboard. Brushing the net can move it without scoring.
  A downward crossing between the rim edges counts once the whole ball clears the rim. Dragging through does not count.
  Each basket adds two points and emits one `basketball-score` event.
  Navigation and hiding the game preserve points. Reloading resets them.

## Site sounds

Primary pointer presses and keyboard clicks trigger the click sound. The mute button is exempt.
The score event triggers a clap. Muting silences site effects and clears queued sounds.
The button reflects mute state through its icon and `aria-pressed`. The preference uses the
`hi-hat-muted` session storage key and still works in memory if storage is unavailable.

Audio uses Web Audio when available and falls back to native playback if loading or decoding fails.
When a suspended audio context resumes, buffered requests older than 100ms are dropped.
