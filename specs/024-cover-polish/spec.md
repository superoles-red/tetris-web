# Feature Specification: ROM-load screen polish

**Branch**: `024-cover-polish` — **Status**: implemented & verified.

## Tasks

1. “ТЕТРИС · TENGEN · ДЕНДИ” on the ROM-load screen — a bit smaller and blue, as before.
2. “Как найти файл?” — a boxed button (yellow frame) with white text, not an underline.
3. The Back button on the help screen had a strange arrow — use the normal game arrow.
4. Separate the buttons with large spacing: title → “Add game file” → “How to find file?”
   → “About”.

## Implementation

- `style.css`: `#game-title` blue (`--sky`), smaller (12–16 px); `.cover-help-link`
  becomes a real button: black fill, 3 px gold border, white uppercase text, min-height
  42 px; `#cover-screen` gaps increased (12–22 px) plus margins around help/About.
  Default `--icon-arrow` replaced with a crisp 16×16 arrow so pre-ROM back buttons show
  the normal arrow (game skin still overrides it after ROM load).
- The help box remains a yellow “square” frame with white label text.

## Verification

- Cover `/tmp/vvv-cover.png` — blue small title, boxed yellow “КАК НАЙТИ ФАЙЛ?” with white
  text, large gaps.
- Help `/tmp/vvv-rom-help.png` — normal right arrow on “НАЗАД”.
- `node --test`: 139 pass; build/deploy OK.
