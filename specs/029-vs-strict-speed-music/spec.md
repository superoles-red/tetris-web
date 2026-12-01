# Feature Specification: strict VS loss detection, music not glitching on speed-up

**Branch**: `029-vs-strict-speed-music` — **Status**: implemented & verified.

## Tasks

1. The acceleration mode started too early — after only a few pieces. Make the loss
   detection strict so the speed-up happens only after the player really tops out.
2. During acceleration the music must not hiccup/chipmunk — keep it unchanged.

## Implementation

- `app.js`: `playerToppedOut()` again uses only the two top rows of the player's well
  (6–7, columns 2–11) with a high fill threshold, and it must stay filled for **90
  frames** (~1.5 s) — no OAM-idle checks, no 45 s fallback. `updateFastForward()` and the
  ×50 speed only trigger on real game-over/dance/detected top-out.
- `src/nes/engine.js`: `setSpeed()` mutes the emulated audio while speed > 1
  (`userMuted || speed > 1`) and restores it when speed returns to 1, so the ×50
  accelerated frames do not pitch/skip the music. `setMuted()` keeps the user's mute
  state and respects the speed-up mute.
- Also fixed a duplicated `function updateFastForward()` declaration introduced by the
  previous patch (it broke the module syntax).

## Verification

- 18 s of VS play with no early `fast-forward` button and no page errors
  (`{ff:false, scene:'play'}, errs []`).
- `node --test`: 139 pass; build/deploy OK.
