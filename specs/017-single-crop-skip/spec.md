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
   - should actually skip to the record entry — **Pending**: the CPU-only continuation
     does not finish within the automated 45 s cap and player top-out detection is
     heuristic, so speed-up/skip is not verified in a real loss yet;
   - speed ×10 after the player loses — implemented (`engine.setSpeed`), but triggers only
     when the top-out heuristic/gameover scene is detected; still unverified in practice.
4. Zoom-in of the whole picture after a loss (the game was drawn ~4× larger): found that
   the canvas could be resized to 1×1 while the game was hidden (record entry), and then
   stretched on return. Fixed: `Compositor.resize()` ignores hidden/zero-size canvas and
   the rotation resizers only touch a visible game. **Done.**

## Verification

- Mode label SINGLE: `/tmp/eee-setup.png`.
- VS start: skip button hidden (`hidden = true`), normal game UI.
- NEXT label white strip: 1 px cropped in `metric()`.
- `node --test`: 139 pass.
