# The $10 pass · Phase 2: save safety

Phase 0 scored **Save safety 2/5**: a voyage lived in one browser's localStorage (with a one-deep backup slot), with no
way to copy it out, move it to another device or get it back after a "Start a new voyage".

## What a player gets

- **Settings › Your save**: when you last backed up, **Copy save code**, **Download** (a small `.txt` with the code and
  how to restore it) and **Restore from a code**.
- **Save codes**: the whole voyage as one line, `SCRAPTIDE.1.z.<checksum>.<payload>` (deflate + base64url; a mid-game
  save is ≈1.4 k characters). Whitespace and line breaks from a notes app or an email are ignored. A checksum catches a
  code that was cut short or mistyped.
- **Restore** is two taps: *Check code* shows what the code holds (gold, discoveries, boat, Log goal, date), then
  *Replace my voyage with this one*. Bad codes get a plain reason ("incomplete or has a typo", "isn't a SCRAP TIDE save
  code", "from a newer version").
- **"Back up your save" card** after the moments worth protecting: the first real boat (Trimaran), the Salt Brig, the
  Ironwake, the Stormwall ending, the Eyewall Chart and the true ending. One tap copies the code. It is skipped if you
  backed up in the last 30 minutes.

## Never wiped

- The existing backup slot (`tidebreakers.save.v1.bak`) and the migration are unchanged; no save-version bump.
- A restore keeps the voyage it replaces in a new slot (`tidebreakers.save.v1.preimport`), and Settings offers **Put back
  the voyage this one replaced**.
- **Changed beyond the brief:** "Start a new voyage (erase save)" no longer destroys the old voyage either: it goes to the
  same slot and can be put back the same way.
- **Changed beyond the brief:** copying a code asks the browser for persistent storage (`navigator.storage.persist()`),
  which stops Chrome/Safari evicting the save under storage pressure. Some browsers show a one-time permission prompt
  for it; it is only asked on that tap.

## Trust boundary

A pasted code is the one place outside text enters the save. It is checksum-verified, size-capped (2 MB), parsed in a
try/catch, then checked field by field (`invalidSave`: version, gold, Log index, hull, fuel, every list, cargo/vault
stacks, stats, ship position) before the store's own migration runs, which then drops unknown items, vessels and
upgrades as it does for any old save. Preview and experiment visits can never import.

## Checks

- `tests/saveCode.test.ts` (10): round trip, whitespace, truncation, typo, foreign text, newer format, hostile field
  types, old v1 saves, restore keeps the old voyage and undo puts it back, "new voyage" keeps the old one, previews
  never import, old saves default `backupAt` to 0.
- Browser (Playwright, 393×852): trimaran milestone → Log card → backup card → copy (1,360-character code on the
  clipboard) → Settings → bad code rejected → real code previewed → restored → reload with the undo slot present. 0
  errors.
