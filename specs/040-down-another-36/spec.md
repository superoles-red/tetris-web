# Feature Specification: down button another 36 px higher

**Branch**: `040-down-another-36` — **Status**: implemented.

## Implementation

- portrait `bottom = safe + key-size + 130px` (was 94px). Measured top 456, bottom 636 on
  a 932 px screen; still does not overlap the info column.

## Verification

- Screenshot `/tmp/qqqq-down.png`; `node --test`: 139 pass; build/deploy OK.
