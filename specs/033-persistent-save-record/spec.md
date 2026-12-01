# Feature Specification: the save-record button must stay visible after a loss

**Branch**: `033-persistent-save-record` — **Status**: implemented & verified with a
real loss and screenshot.

## Root cause

In VS the cartridge shows the winner's dance (`scene=dance`) for a short moment and then
the CPU continues/returns to play. The button was rendered only for the *current* scene,
so it appeared for a moment and immediately disappeared — practically invisible to the
player.

## Implementation

- `app.js`: once a loss is confirmed in the VS run (`gameover`/`dance`/`scores` scene or a
  detected top-out), `vsLostConfirmed` stays `true` until the end of the run. The
  «ЗАПИСАТЬ РЕКОРД» button is shown whenever it is set, regardless of later scene
  changes; it is reset only on a new run.
- The last HUD score/lines are stored on loss; clicking opens the record editor.
- A home-screen fallback button (`#home-save-record`) remains for the case when the game
  leaves the playfield.

## Verification (real top-out, not a forced UI state)

An E2E run fast-forwarded the actual cartridge to a player top-out:
`scene: 'dance'`, `fast-forward` visible with text «ЗАПИСАТЬ РЕКОРД»; clicking it opened
`record-edit`. Screenshots: `/tmp/hhhh-save-record-visible.png`
(`/tmp/hhhh-save-record-edit.png`).

- `node --test`: 139 pass; build/deploy OK.
