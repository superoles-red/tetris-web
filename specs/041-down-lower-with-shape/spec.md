# Feature Specification: down button 18 px lower; WITH button same shape

**Branch**: `041-down-lower-with-shape` — **Status**: implemented & verified.

## Tasks

1. Lower the portrait down button by 18 px.
2. In WITH COMPUTER the down button was square (56×92) unlike other modes — make it the
   same tall dynamic button as everywhere.

## Implementation

- `controls.css`: portrait down `bottom = safe + key-size + 112px` (was 130, −18 px);
  removed the WITH-specific override (`#game[data-opponent="with"] .pad > .down`), so it
  inherits the standard dynamic width/height.
- `compositor.js`: `--down-width`/`--down-right` are now set for the shared well too
  (previously only for solo/VS), so the WITH button width matches the gap from the well
  to the screen edge like the others.

## Verification

- WITH portrait: down button 97×181 px, top 474 (same tall ratio as solo/VS) —
  `/tmp/rrrr-with-down.png`.
- `node --test`: 139 pass; build/deploy OK.
