# sprint-161 Iteration 6: Implementation report, suggestion filters and Delta display

Status: implemented and tested in Jest (103 suites, 1612 tests, all passing). Browser QA recipes (section 4) all PASS.

Inputs: [161-design.md](161-design.md) (Iteration 6 answers), [161-it5-analysis.md](161-it5-analysis.md).

## 1. What changed

Three per-Song boolean options in `Song.chartOptions`, all default off, on Chart > Options.

| Option key | Checkbox | Layer | Group |
|---|---|---|---|
| `tonalAssumePerfectFifth` | Assume a perfect fifth (C,E,Bb suggests C7, not C7no5) | Suggestions | Tonal.js: Suggestions |
| `tonalHide_mb6` | Hide mb6 chords (Emb6/C) | Suggestions | Tonal.js: Suggestions |
| `chartDeltaForMaj7` | Show maj7 as Δ (view only) | Display | Chart: display (new) |

Dropped by decision: the slash-chord filter. Tonal's own slash handling is unchanged.

### Suggestion filters ([TonalFunctions.js](../../../../TonalFunctions.js))
- `getTonalDetectOptions` now returns `{ tonalBassMode, assumePerfectFifth, hide_mb6 }`.
- `assumePerfectFifth: true` is passed to `Chord.detect` in all three bass-mode paths (root, lowest, any). Because Tonal still lists the real `7no5`/`9no5`/`13no5` types (`C E Bb` gives `["C7no5","C7"]`), `filterNo5Suggestions` then drops `no5` names while a non-`no5` reading remains. It judges by `Chord.tokenize`, not by a string search, and never empties the list.
- `hide_mb6` passes `exclude: ['mb6']` to Tonal, so only the `mb6` type goes (not `m7b6`, `M7b6` and the others). If that ever left nothing, it runs again without the exclusion. (Every mb6 set is also a maj7 inversion, so in practice Tonal always has another reading; this is a safeguard and has no natural test case.)
- The result carries `tonalFilters`, and the picker tooltip and Section Printer title show `filters: assume perfect fifth, mb6 hidden`. No new marker in the picker (its look is deferred to the mock-up).
- A stored `C7no5` is not touched anywhere (answer C). The Chart Input catalog still offers the `no5` forms.

### Delta display ([section-printer.js](../../../../section-printer.js), `getChartDisplayValue`)
- Chart side only (Chart, Line, widgets, current-chord label); pickers and `/fpoa` keep Tonal's plain names (answer D).
- Only a chord whose whole type is the major seventh becomes a **bare `Δ`**, never `Δ7` (answer E): `Cmaj7`, `CMaj7`, `CM7`, `Cma7`, `C^7`, `CΔ7` all print `CΔ`. The alias list comes from Tonal (`ChordType.get('maj7').aliases`), no hand-written table.
- Left alone: `Cmaj9`, `Cmaj11`, `Cmaj13`, `CM7add13`, `Cmaj7#11`, `Cmaj7no5`, `Cmaj7sus4`, and anything else that is not exactly the maj7 type.
- A slash bass is kept: `Cmaj7/E` prints `CΔ/E` (my reading of "stuff glued on": a bass is not part of the type). Say if you would rather leave slash chords alone.
- Works with Strip Tonal roots (`maj7` prints `Δ`) and Add transposed root (`<b>C</b>Δ`). Stored text is never changed.

### Plumbing
[SongPersistence.js](../../../../SongPersistence.js) (defaults, non-boolean becomes false), [bin/song-file-schema.js](../../../../bin/song-file-schema.js) (three booleans), `getEffectiveSongChartOptions` and `printChartOptions` in section-printer.js. The existing generic checkbox handler in infinite-neck.js already writes these keys, so no new handler was needed. No command-line access (same rule as Iteration 4).

## 2. Tests

New [_tests/jest/tonal-suggestion-filters.test.js](../../../../_tests/jest/tonal-suggestion-filters.test.js): assume-fifth on/off (`C E Bb` gives `['C7']`, `C E B` gives `['Cmaj7']`, real-fifth chords unchanged, `filterNo5Suggestions`), hide mb6 (`['Cmaj7','Emb6/C']` becomes `['Cmaj7']`, other flat-sixth types stay), both filters in `any` and `lowest`, persistence and schema, Δ cases above (including Strip/Add root and "stored text unchanged"), and the Options HTML groups. Two existing tests were updated for the new defaults (`tonal-bass-mode`, `chart-layout`).

Full run: `node --experimental-vm-modules node_modules/.bin/jest _tests/jest/ --runInBand`: **103 suites, 1612 tests, all passing.**

## 3. Not done

Slash-chord filter (dropped); the add/filter boxes and custom chords; per-table settings; the picker marker look. See "Later sprint / deferrals" in [sprint-161.md](sprint-161.md).

## 4. Browser QA recipes

1. **Defaults.** Chart > Options: "Chart: display" (Δ box) and, under "Tonal.js: Suggestions", the Bass note plus two new boxes, all unchecked on an old Song. Old Songs behave as before.
2. **Assume fifth.** Key C, named notes E and Bb, picker: `C7no5` only. Check the box: `C7`. Accept it: `C7` is written to the chart.
3. **Assume fifth, C E B.** `Cmaj7no5` becomes `Cmaj7`.
4. **Real-fifth chords** (C E G) are unchanged.
5. **Hide mb6.** Named notes C E G B: `Cmaj7, Emb6/C` becomes `Cmaj7`. Works with Bass note `any` and `lowest`.
6. **Tooltip / Section Printer.** Hovering the source-set select (or the `bass:` label) shows `filters: ...` when a filter is on.
7. **Δ.** Chart with `Cmaj7`, `Cmaj9`, `CM7add13`, `Cmaj7/E`: check the box: `CΔ`, `Cmaj9`, `CM7add13`, `CΔ/E` on the Chart, Line and the current-chord label. Uncheck: all as stored. The picker list still says `Cmaj7`.
8. **Δ with Strip Tonal roots** on: `Δ`; with Add transposed root also on: `CΔ`.
9. **Persist.** Save, reload: the three boxes keep their state. Stored chord text is unchanged in the Song file.
10. **Pickers refresh.** Toggling a suggestion box updates open Tonal pickers in all Sections (as the Bass note did).

## 5. Open items

- `CΔ/E` for slash chords: confirmed in QA (seen with a noteRoot of E).
- Naming: the mb6 option key and setting were renamed from `tonalHideMb6`/`hideMb6` to `tonalHide_mb6`/`hide_mb6` (a capital M reads as "Major flat 6"). Code, tests and docs use the new name.
- The marker and group styling for the Tonal picker are awaiting the UI mock-up.
