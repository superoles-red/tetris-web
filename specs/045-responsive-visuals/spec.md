# Feature Specification: responsive visuals for any screen proportions

**Branch**: `045-responsive-visuals` — **Status**: implemented, verified on an 18-viewport
matrix in both orientations. **Rollback**: tag `rollback-before-responsive` (main
`ea3d0ec`), remote tag pushed; revert via `git revert`/checkout of that tag.

## Goal

The game must look good and play well on popular phone/tablet proportions in both
orientations — not only on the author's iPhone. All important blocks (well, info column,
HUD, controls, down button, high score, menus) must scale dynamically.

## Matrix used for verification

Portrait: 320×568, 360×640, 375×667, 390×844, 412×915, 430×932, 768×1024, 834×1194,
884×1104, 1024×1366.
Landscape: 568×320, 640×360, 667×375, 844×390, 932×430, 1024×768, 1194×834, 1366×1024.
Modes: SOLO, VS CPU, WITH CPU. Also cover, home, settings; plus live portrait↔landscape
rotation during play.

## Changes

- `compositor.js`
  - Portrait info column width is dynamic: `clamp(88…180)`; text scale cap 1.45 on phones
    and 2.2 on tablets (≥600 px), so info is readable on iPads without overflowing phones.
  - Stats chart height is capped to 20 % of the screen height, so the chart no longer
    reserves the whole column and the down button gets its space back.
  - `chart()` returns its real bottom; `infoBottom` is published as CSS
    `--down-avoid-top`.
  - Landscape side panels are wider on big screens (`sideMax` up to 260 px), HUD text
    scale cap raised to 2.6.
  - Landscape reserves a bottom area for the down button (`panelBottomLimit`) so side
    panels never run under it, and a left gutter (`highGutter`) for HIGH SCORE so it does
    not overlap the left panel.
  - HIGH SCORE is positioned from the safe-area boundary via `--high-left/width/top`.
- `controls.css`
  - Portrait down button: `--down-h` is an adaptive height clamped by the free space
    between the info column and the bottom row; `top` is clamped so it moves below the
    info and shrinks instead of overlapping either block. `transform:none` fixed the
    half-height offset that previously pushed it up into the chart.
  - Portrait tablet key rows are capped at 300 px per group instead of stretching to half
    the tablet width; landscape key height grows to 72 px on large screens.
- `style.css`
  - Landscape HIGH SCORE: safe-area offset, word-only wrapping, font fitted to gutter.
  - Portrait tablets: larger menu panel (560 px), bigger ROM art, larger menu buttons.
  - Narrow phones (≤380 px): thinner frame/border, compact settings so “НАСТРОЙКИ” is not
    clipped.
  - Short landscape (`max-height:520px`): compact cover screen with art constrained by
    height (`34dvh`) — previously the square cover art overflowed 320 px-high screens and
    hid the buttons.
  - `#update-check` never wraps.
- `tests/responsive.test.mjs`: asserts the adaptive variables/rules exist (140 tests).

## Verification

- 140 tests pass; build/deploy OK.
- Contact sheets: `/tmp/resp/deliver-portrait.png` (5 sizes × 3 modes),
  `/tmp/resp/deliver-landscape.png` (4 sizes × 3 modes),
  `/tmp/resp/deliver-screens.png` (cover/home/settings).
- Rotation in play: 430×932 → 932×430 → 430×932, no page errors, canvas and controls
  reflow correctly (`/tmp/resp/rotation-landscape.png`, `/tmp/resp/rotation-portrait.png`).
- Measured examples: 320×568 — down top 295 (info bottom 287), row gap 23 px;
  430×932 — down 474–654, info 294, row gap 176; 768×1024 — down 553–740, row gap 180.
