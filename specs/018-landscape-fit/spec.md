# Feature Specification: down button, skip position, landscape fit/high/buttons

**Branch**: `018-landscape-fit` — **Status**: implemented & verified.

## Tasks

1. Move the down button a bit higher in all modes.
2. Game-over skip button slid off-screen — center it reliably.
3. WITH landscape lost the high score — show the DOM high overlay for VS/WITH in
   landscape (solo keeps the cartridge HUD panel).
4. Landscape confirm/save dialogs were taller than the phone; the saved-run thumbnail was
   huge. Make every dialog fit without scrolling and shrink the thumbnail.
5. Landscape settings "Back" was tiny; important buttons must always have the same
   finger-friendly size.

## Implementation & measurements

- `controls.css`: portrait down `bottom = safe + key-size + 46` (was +36), landscape
  `safe + key-height + 22` (was +12).
- `style.css`: `#fast-forward` is `position: fixed` and centered (measured top 440…492 on
  a 932 px viewport); `#game-over-next` lifted above the bottom safe area.
- Landscape: `.panel.dialog` compact (max-height viewport, border 12, small text),
  `#saved-thumbnail` height 64 px (was 160×330 → 33×64), all `.panel .action` at least
  36 px; settings Back measured **484×36 px**, panel 30…355, footer 396…422 at 430 px —
  everything fits without scrolling.
- `app.js`: live high overlay visible in landscape for `vs`/`with` (not solo);
  measured WITH landscape: `РЕКОРД 0` at top center, no duplicate with the frame.

## Verification

- Landscape confirm: panel 126…304 (height 178), thumbnail 33×64, buttons 36 px.
- Settings landscape: Back 484×36; panel + footer fit 430 px.
- Skip center: 440…492 (932 px).
- `node --test`: 139 pass; build/deploy OK.
