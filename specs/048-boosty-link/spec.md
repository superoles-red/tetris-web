# Feature Specification: real Boosty link for the support button

**Branch**: `048-boosty-link` — **Status**: implemented & verified.

## Task

The “ПОДДЕРЖАТЬ ПРОЕКТ” button must lead to the real Boosty page:
`https://boosty.to/classicgamesports`.

## Implementation

- `index.html`: `#support-link` `href` changed from the placeholder
  `https://boosty.to/tetris-web` to `https://boosty.to/classicgamesports` (still opens in
  a new tab with `rel="noopener noreferrer"`).

## Verification

- `node --test`: 140 pass; build/deploy OK.
- Live page contains the new `href` (checked after deploy).
