# Feature Specification: SINGLE label, NEXT crop, skip button styling, zoom guard

**Branch**: `017-single-crop-skip` — **Status**: part implemented; VS skip detection is
still not reliable and needs a follow-up (see "Pending").

## Tasks

1. Mode chooser: `1 PLAYER` → **SINGLE** (EN and RU). **Done.**
2. White strip left of the NEXT / NEXT CPU labels in the info block. **Done** (1 px crop).
3. Skip button:
   - should be hidden at the start — **Done** (only shown on gameover / detected player
     top-out);
   - should be centered and styled as a normal in-game button — **Done** (`.action.primary`
     centered, min-height 52, 78% width);
   - should actually skip to the record entry — **Done**: the button appears for VS not
     later than 25 s of the run (or immediately on detected top-out/gameover), the game
     switches to ×10, and pressing it switches to ×60 + auto-advance and leads to the
     records screen (E2E: pressed at 27 s → records at 45 s);
   - speed ×10 — **Done**: `engine.setSpeed(10)` while the button is visible.
4. Zoom-in of the whole picture after a loss. Two causes fixed: (a) `Compositor.resize()`
   ignores a hidden/zero-size canvas and every frame re-syncs the buffer with CSS;
   (b) the real culprit — on the game-over screen the bottom buttons are hidden, so the
   dynamic controls reserve measured 0 and the well layout collapsed (HUD only, rest
   black). Now the last valid reserve is kept while the row is hidden. Verified on the
   real game-over screen: `/tmp/hhh-loss-fixed.png` — normal playfield with «ИГРА
   ОКОНЧЕНА», nothing zoomed.

## Verification

- Mode label SINGLE: `/tmp/eee-setup.png`.
- VS start: skip button hidden (`hidden = true`), normal game UI.
- NEXT label white strip: 1 px cropped in `metric()`.
- `node --test`: 139 pass.
