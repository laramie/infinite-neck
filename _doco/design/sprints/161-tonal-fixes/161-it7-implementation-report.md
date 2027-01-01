# Sprint 161, Iteration 7: custom chords (implementation report)

Back to [sprint-161](sprint-161.md). Input: [161-design.md](161-design.md) Iteration 7, and [161-custom-chords-analysis](161-custom-chords-analysis.md).

## What was built

Per-Song custom Tonal.js chord types, edited as text on **Chart > Options > Custom chords**:

```
maj7sus2, M7sus2, Δsus2 = 1P 2M 5P 7M
```

First name = the symbol printed (`Cmaj7sus2`); the others are aliases Tonal.js also parses. Intervals are Tonal interval names from the root, so one line covers all 12 roots. With it, `C D G B` is detected as `Cmaj7sus2` (first in the list) and `D G B C` as `Cmaj7sus2/D`.

| Piece | Where |
|---|---|
| Owner module: parse, format, validate, normalize, apply | [CustomChords.js](../../../../CustomChords.js) (new) |
| Song field `customChords: [{ name, aliases, intervals }]`, normalized on load, omitted from the file when empty | [SongPersistence.js](../../../../SongPersistence.js) |
| Schema entry | [bin/song-file-schema.js](../../../../bin/song-file-schema.js) |
| Tonal dictionary follows the current Song | `setSong()` in [globals.js](../../../../globals.js) |
| Textarea, red error label below it | `printChartOptions` in [section-printer.js](../../../../section-printer.js), CSS in [section-printer.css](../../../../section-printer.css) |
| Textarea handler `linkToSongCustomChords`, catalog refresh on Song open | [infinite-neck.js](../../../../infinite-neck.js) |
| Chart Input catalog rebuild hook `refreshCatalogs()` | [ChartInput.js](../../../../ChartInput.js) |
| Help topic "Tonal.js Custom Chords", with the interval table | [help.html](../../../../help.html) |
| Tests (30) | [_tests/jest/custom-chords.test.js](../../../../_tests/jest/custom-chords.test.js) |

## Behaviour and decisions

- **Only `CustomChords.js` calls `ChordType.add`.** `applyCustomChords(chords)` calls `removeAll()`, re-adds the baseline snapshot (taken when the module loads, 115 types in 6.20.2), then the Song's chords. It is called by `Globals.setSong`, so every Song load and new Song resets the dictionary, and again after each accepted edit. Applying twice does not grow the count (tested; `ChordType.add` alone does).
- **Picker and Chart Input.** Custom chords appear in the TonalPicker suggestions and the all-chords list (no marker, as decided), and in the Chart Input catalog (`refreshCatalogs()`, including the `no5` spelling).
- **Validation, all or nothing.** Any bad line shows a red message under the textarea, `Line N: ...`, and the Song is left unchanged (the typed text stays). Errors:
  - missing `=`; missing name;
  - unknown interval; first interval not `1P`; fewer than two intervals; two intervals with the same pitch (`1P 5P 12P`);
  - name with spaces, commas, `=`, `/`, `<`, `>`, `&` or quotes; a name Tonal.js would tokenize differently (`bfoo` reads as the root `Cb`);
  - same name twice on a line;
  - **collision with a built-in or an earlier line** (always an error): the message repeats the existing chord in the grammar, e.g.
    `Line 1: "maj7" is already a chord: maj7, Δ, Δ7, ma7, M7, Maj7, ^7 = 1P 3M 5P 7M`
    and the same for a set of notes that already has a chord: `these notes are already a chord: ...`.
- **Hand-edited files.** A saved chord that no longer validates (for example a later Tonal.js release adds the name) is skipped with a `console.warn`, never thrown; the rest are applied.
- **Intervals are stored as Tonal names** (`M2` is stored as `2M`).
- Deferred as decided: the "From notes" helper, the exclude-list box, the Western-mode filter, import from a template or Workbook.

## Finding

Tonal.js 6.20.2 `Chord.get('Cmaj7sus2')` already parses (it composes `maj7` + `sus2`, notes `C D G B`), even without the custom chord. What is missing is the *detection* name and the catalog entry; the custom chord adds both. Tests therefore check `Chord.get(...).aliases` (empty before, `['maj7sus2','M7sus2']` after), not `.empty`.

## Verification

Full Jest: 104 suites, 1642 tests pass (`node --experimental-vm-modules node_modules/.bin/jest _tests/jest/ --runInBand`).

## Browser QA recipes

1. Chart > Options > Custom chords: type `maj7sus2, M7sus2 = 1P 2M 5P 7M`, click away. The text stays; no red label. Put named notes C, D, G, B (Key C) on a table: the TonalPicker offers `Cmaj7sus2` first; the all-chords list has it.
2. Chart > Input: type `Cmaj7sus2`; it is in the suggestion list. Also `Emaj7sus2`.
3. Type `maj7 = 1P 2M 5P 7M` on a new line: red label `Line 2: "maj7" is already a chord: maj7, Δ, ...`. Fix the line; the label goes away.
4. Type `foo = 1P 3M 5P 7M`: red label names `maj7, ... = 1P 3M 5P 7M` as the chord with those notes.
5. Save the Song, open a different Song: `Cmaj7sus2` is no longer suggested. Reopen the first: it is back, and the textarea shows the line.
6. Clear the textarea: chords are removed, and the Song file has no `customChords` key.
7. Help > Tonal.js Custom Chords: the table and the grammar are there; the Options tab text links to it.
