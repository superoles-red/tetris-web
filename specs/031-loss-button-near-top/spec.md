# Feature Specification: reliable “Save record” button, landscape high position

**Branch**: `031-loss-button-near-top` — **Status**: implemented; button path verified,
real-loss trigger now uses near-top stack.

## Tasks

1. The “Записать рекорд” button was not appearing after a loss.
2. In landscape VS the high score was written over the well — move it.

## Implementation

- `app.js`: loss detection for the button now also fires when the **near-top part of the
  player's field** (rows 8–11, where the locked stack actually grows) has ≥ 28 filled
  cells — earlier only the two spawn rows were checked and the active piece kept them at
  ~3 tiles, so the button never appeared. Existing signals (spawn rows full, player
  sprites gone, game-over/dance/scores) remain. No acceleration is used.
- Landscape: `#live-high` moved from the centre (over the well) to the **top-left safe
  corner** (left = safe + 8, top = safe + 2, width ≤ 42 %), so it does not overlap the
  well in VS/WITH.

## Verification

- Forced near-top stack: button appears (`ff: true`, centered top 440/932), click opens
  `record-edit`.
- 20 s normal VS play: button hidden, no errors.
- `node --test`: 139 pass; build/deploy OK.
