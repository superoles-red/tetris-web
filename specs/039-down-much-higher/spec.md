# Feature Specification: down button much higher in portrait

**Branch**: `039-down-much-higher` — **Status**: implemented.

## Task

Raise the portrait down button several times higher than the previous adjustment.

## Implementation

- `controls.css`: portrait `bottom = safe + key-size + 94px` (previous 58px, +36px more —
  three times the previous 12px step). Measured: top 492, bottom 672 on a 932 px screen;
  does not overlap the info column.

## Verification

- Screenshot `/tmp/pppp-down-higher.png`, `node --test`: 139 pass; build/deploy OK.
