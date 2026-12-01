# Feature Specification: landscape HIGH SCORE wraps by whole words only

**Branch**: `044-high-word-wrap` — **Status**: implemented & verified.

## Problem

With `overflow-wrap: anywhere` the landscape HIGH SCORE label could break inside a word
(“HIGH SCOR / E”). Breaking by letters must never happen.

## Implementation

- `style.css` landscape `#live-high`: `overflow-wrap: normal; word-break: normal;
  hyphens: none;` — only whole words can move to the next line.
- To keep a whole word from being clipped in the narrow safe-area gutter, the font size
  is fitted to the gutter width: `font-size: clamp(8px, var(--high-width) / 6.5, 11px)`.
  With a simulated 44 px safe inset the width is 59 px, the font becomes 9.03 px and the
  word “РЕКОРД” fits exactly (`scrollWidth == clientWidth == 59`).

## Verification

- Landscape with `--device-safe-left: 44px`: `scrollWidth 59 / clientWidth 59`,
  text “РЕКОРД” on one line, value below — `/tmp/yyyy-high-words.png`.
- `node --test`: 139 pass; build/deploy OK.
