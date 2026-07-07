# Lichess chess-openings dataset (vendored)

Source: https://github.com/lichess-org/chess-openings (files `a.tsv`–`e.tsv`)
License: CC0 1.0 (Public Domain Dedication)
Retrieved: 2026-07-07

Columns (tab-separated, with header row): `eco`, `name`, `pgn`.
~3,733 opening lines total. Used by `scripts/build-dictionary.mjs` to generate
`src/data/dictionary.json`. Committed here so the build needs no network access.
