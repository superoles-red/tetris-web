# Feature Specification: portrait down button a bit higher

**Branch**: `038-down-higher` — **Status**: implemented.

## Task

In portrait, raise the down button slightly in all modes.

## Implementation

- `controls.css` portrait rule: `bottom = safe-area-inset-bottom + key-size + 58px`
  (was +46 px, raised by 12 px). The WITH-mode override inherits the same `bottom`.

## Verification

- `node --test`: 139 pass; build/deploy OK.
