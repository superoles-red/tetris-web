# Feature Specification: landscape HIGH SCORE respects the side safe area

**Branch**: `043-high-safe-area` — **Status**: implemented & verified.

## Task

In landscape the HIGH SCORE block was glued to the screen edge; it must have a side
offset from the safe area.

## Implementation

- `compositor.js` landscape (VS and WITH): `--high-left` is now
  `calc(var(--device-safe-left, 0px) + pad + 8px)`, `--high-width` is reduced by the
  same safe inset, and `--high-top` uses `--ui-safe-top`. So the gutter is measured from
  the safe boundary, not from the physical edge.

## Verification

- Simulated iPhone landscape safe inset (`--device-safe-left: 44px`): HIGH SCORE left =
  57 px (44 safe + 13 offset) — `/tmp/wwww-high-safe.png`.
- Without inset left = 13 px instead of 5 px.
- `node --test`: 139 pass; build/deploy OK.
