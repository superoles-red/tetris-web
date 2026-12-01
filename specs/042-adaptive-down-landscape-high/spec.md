# Feature Specification: adaptive down button and landscape high score in the gutter

**Branch**: `042-adaptive-down-landscape-high` — **Status**: implemented & verified.

## Tasks

1. Introduce a variable so that on different screen formats the portrait down button does
   not overlap the information column but stays roughly in its place.
2. In landscape, move HIGH SCORE into the free gutter to the left of the side panel (the
   place shown with red arrows on the screenshots); wrap “HIGH SCORE” onto two lines when
   it does not fit.

## Implementation

- `compositor.js` portrait: `chart()` now returns its real bottom; `infoBottom` is stored
  and published as CSS `--down-avoid-top` (info bottom + 8 px) on `#game`.
- `controls.css` portrait `.pad > .down`:
  - `--down-h: max(64px, min(2.4·key-size, free space between info bottom and the bottom
    row)))`;
  - `top = min(max(desired top, info bottom), row-top − 8 − height)`.
  So the button stays in place when there is room, moves below the info column when it
  would overlap, and shrinks instead of overlapping the bottom row on short screens.
- Landscape: `compositor.landscapeGame()` publishes `--high-left/--high-width/--high-top`
  from the panel geometry (both VS and WITH shared layout). `#live-high` uses these vars,
  wraps words (`overflow-wrap: anywhere`) and a smaller font in landscape.
- Fixed a missing `return` in `chart()` that made `infoBottom` the whole reserved chart
  area (822 px instead of the real 286 px).

## Verification (Chromium)

- 430×932: down top 474, height 181, info bottom 294, row gap 176 — unchanged position,
  no overlap (`/tmp/vvvv-932.png`).
- 430×844: down top 386, height 181 (`/tmp/vvvv-844.png`); 390×844: top 418, height 164,
  row gap 168 (`/tmp/vvvv-390.png`).
- Landscape VS: HIGH SCORE in the left gutter (`/tmp/ssss-land-vs.png`); WITH:
  `/tmp/ssss-land-with.png`.
- `node --test`: 139 pass; build/deploy OK.
