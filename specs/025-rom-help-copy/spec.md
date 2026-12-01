# Feature Specification: readable ROM-help text and copyable search queries

**Branch**: `025-rom-help-copy` — **Status**: implemented & verified.

## Tasks

1. The text inside “Где взять файл игры” is too dark/small — make it lighter and bigger.
2. Highlight the search query itself, without quotation marks.
3. Each of the two queries on its own line, with a background plate, easy to copy.

## Implementation

- `index.html`: the single hint paragraph became `.rom-help-text` blocks plus two
  `.rom-query` buttons (plates): `Tetris (USA) (Tengen) (Unl).nes` and
  `tetris tengen rom`; each has a hidden “COPIED/СКОПИРОВАНО” badge.
- `style.css`: help text ice-coloured, 13–16 px, line-height 1.45; query plates with dark
  blue fill, gold border, white bold game font 14–17 px, `cursor: copy`, selectable text;
  the copy badge appears for 1.4 s.
- `app.js`: tap/click copies the query via `navigator.clipboard` (with `execCommand`
  fallback) and shows the badge. No quotes in the queries.
- `locale.js`: `romHelpSearchLabel` («Поищите в интернете:» / “Search the web for:”) and
  `romHelpCopied` («СКОПИРОВАНО» / “COPIED”).

## Verification

- Screenshot `/tmp/www-rom-help.png`: large light text, two separate gold-framed query
  plates without quotes.
- Clipboard test: click on the first plate → clipboard contains
  `Tetris (USA) (Tengen) (Unl).nes`, class `copied` shown —
  `/tmp/www-rom-help-copied.png`.
- `node --test`: 139 pass; build/deploy OK.
