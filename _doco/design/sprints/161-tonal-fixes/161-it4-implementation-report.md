# sprint-161 Iteration 4: Implementation report, Tonal Bass Note option

Status: implemented and tested in Jest (102 suites, 1591 tests, all passing). Browser QA is the next step (section 4). Not committed.

Inputs: [161-design.md](161-design.md) (Iteration 4 and the answers), [161-it3-implementation-report-simpler.md](161-it3-implementation-report-simpler.md), [sprint-161.md](sprint-161.md) (includes the new deferral list).

## 1. What changed

### The Tonal Bass Note setting (root / lowest / any)

One three-way setting, per Song, stored in `Song.chartOptions.tonalBassMode`. It changes **chord suggestions only**. Modes keep the Key as tonic. Suggestions stay flat-spelled.

| Mode | What Tonal.js is given | Notes |
|---|---|---|
| `root` (default) | Pitch classes, with the Key (or LeadKey, or a placed noteRoot) injected and first. Same as before. | Old Songs get this automatically. |
| `lowest` | No injection. Played notes as pitched names (`E3 G3 C4`), lowest first. | Needs a MIDI number on every played note of the source set (SingleNote or TinyNote). A placed noteRoot is given a pitch just below the lowest played note, so it stays the bass. NamedNote has no pitch, so it **falls back to `any`**, with an explanation. |
| `any` | No injection. Every note is tried as the bass, merged, root-position readings first. | A placed noteRoot still forces the bass (behaves as `root`), with a note. |

| File | Change |
|---|---|
| [Constants.js](../../../../Constants.js) | `TONAL_BASS_MODE`, `TONAL_BASS_MODE_VALUES`, `normalizeTonalBassMode` (unknown becomes `root`). |
| [SongPersistence.js](../../../../SongPersistence.js) | Default `chartOptions.tonalBassMode = 'root'`; constructor normalizes. |
| [bin/song-file-schema.js](../../../../bin/song-file-schema.js) | `tonalBassMode` enum in the chartOptions schema. |
| [TonalFunctions.js](../../../../TonalFunctions.js) | `getTonalDetectOptions`, `describeTonalBass`, and the bass handling inside `getTonalForTable` (new result fields: `tonalBassMode`, `tonalBassModeRequested`, `tonalBassModeNote`, `chordDetectNotes`, `rootKeySource`). |
| [section-printer.js](../../../../section-printer.js) | "Tonal.js: Suggestions" fieldset with a "Bass note" select on Chart > Options; the Section Printer `noteRoot:` line shows `bass:...`; the cell prints what was sent to `Chord.detect`. |
| [section-printer.css](../../../../section-printer.css) | Styles for the group, the select and the `bass:` label. |
| [infinite-neck.js](../../../../infinite-neck.js) | Change handler for the select; `linkToSongChartOption` normalizes `tonalBassMode`; `linkToSongChartOption` added to the key-handler providers. |
| [key-handlers.js](../../../../key-handlers.js) | `setTonalBassMode` action and `getValue('tonalBassMode')`. |
| [menu.js](../../../../menu.js) | `c)hart -> t)onal options -> b)ass note [${tonalBassMode}] -> r)oot / l)owest / a)ny`. |
| [NoteTableController.js](../../../../NoteTableController.js), [tonalPicker.js](../../../../tonalPicker.js) | The picker tooltip carries the bass mode and any fallback reason; a small marker (`low`, `any`, with `*` on fallback) shows only when the mode is not the default. |

The existing "Strip Tonal roots" and "Add transposed root to chord" stay GUI only; they are not on the command line.

### Chart Input: `Cmaj7no5` (QA recipe 10)

[ChartInput.js](../../../../ChartInput.js): new `getDefaultChordTypeSymbols()` returns `ChordType.symbols()` plus a `no5` form of every type that has a perfect fifth and more than two intervals. It is the default for the suggestion catalog, so `Cmaj7no5` is now suggested (typed in full, or via `Cma`). The chord was always accepted on submit; only the suggestion list lacked it. Tonal has no `maj7no5` symbol of its own, and no `assumePerfectFifth` option is needed.

### CSS wrap fix

[tonalPicker.js](../../../../tonalPicker.js) CSS: `.spanTonal_chords_all` and `.TonalPickerAllChords` now wrap (`white-space: normal`, no ellipsis clipping), so the full chord list grows instead of being cut off.

## 2. Tests

New [_tests/jest/tonal-bass-mode.test.js](../../../../_tests/jest/tonal-bass-mode.test.js) (16 tests): normalization, `getTonalDetectOptions`, Song persistence and schema, all three modes (root unchanged, `lowest` with SingleNote and TinyNote, noteRoot below the lowest, fallback on NamedNote and on a missing midinum, `any` ordering, `any` with a noteRoot, modes unaffected), `describeTonalBass`, and the Options HTML group.

Also: `chart-input.test.js` (`no5` catalog, 2 tests), `key-handlers.test.js` (`setTonalBassMode`, `getValue`), and the `chart-layout.test.js` Song-defaults expectation gained `tonalBassMode: 'root'`.

Full run: `node --experimental-vm-modules node_modules/.bin/jest _tests/jest/ --runInBand`: **102 suites, 1591 tests, all passing.**

## 3. Not done (by decision)

See "Later sprint / deferrals" in [sprint-161.md](sprint-161.md): filter box and custom chords, the `Emb6/C` filter, `assumePerfectFifth`, Delta display, per-table bass note. Tutorial and Workbook are untouched.

## 4. Browser QA recipes

1. **Chart Input `no5` (was FAIL 10).** Chart > Input, type `Cma`: `Cmaj7` is listed. Type `Cmaj7no5` in full: it is listed and can be accepted.
2. **Options select.** Chart > Options: a "Tonal.js: Suggestions" group with "Bass note" (root selected on an old Song). Hover shows the tooltips.
3. **Persists.** Choose `lowest`, save the Song, reload it: still `lowest`. Load an older Song: `root`.
4. **`root` unchanged.** Named notes C E G B with Key C: picker suggests `Cmaj7` first, as before.
5. **`lowest` with played notes.** Set source to SingleNote, play E (low), G, C (above). Choose `lowest`: the chord list leads with `CM/E`, and no Key is injected.
6. **`lowest` fallback.** Source NamedNote, `lowest`: chords are listed (every note tried as bass); the picker shows the `low*` marker and the tooltip explains the fallback.
7. **`any`.** Named notes E G C: `CM` is listed before `CM/E`, `CM/G`. The picker marker shows `any`.
8. **noteRoot.** Place a noteRoot, then `lowest` or `any`: the root stays the bass (tooltip says so).
9. **Modes.** Switching the bass mode does not change the mode list.
10. **`/ctb` chooser.** On the command line: `c`, `t`, `b` shows `bass note [root]`; pick `l`: result `tonal bass note: lowest`, the menu stays open, and the Options select updates.
11. **Section Printer.** The `noteRoot:` line ends with `bass:lowest` (or `bass:lowest→any`), with a tooltip.
12. **Wrap.** Open the all-chords list for a note set with many chords: it wraps and shows every chord.

## 5. Open items

- Decide whether the picker marker text (`low`, `any`, `low*`) reads well in the browser.
- `lowest` relies on the MIDI number stored on each played note; Songs recorded without one fall back to `any` (visible in the tooltip).
