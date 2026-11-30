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
   - button appears right after the player loses: scene `gameover`/`dance` (game-over
     music finished / winner dancers) or detected top-out;
   - speed ×50 while the player has lost (skips the winner's dancers quickly);
   - pressing the button **immediately** closes the run and opens **the record-name
     editor** with the current score read from the HUD nametable (not the records list):
     E2E forced press → `record-edit`, entered name «ВС» → confirm → records row
     «ВС / ПРОТИВ КОМПЬЮТЕРА / 0 / 0»; no dancers, no CPU demo.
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
