# sprint-161 Iteration 5: Analysis, suggestion filters and display substitutions

Status: analysis only, nothing coded. Inputs: the Iteration 4 QA report and the "Iteration 5" request in [161-design.md](161-design.md), [161-it4-implementation-report.md](161-it4-implementation-report.md), and a fresh read of the Tonal 6.20.2 source in `node_modules/@tonaljs/chord-detect` plus probes against it.

## 1. The wrap failure (QA 12): cause and fix

**Cause.** `white-space: normal` is not enough. The generated markup is `<span>Cmaj13</span><span>CM7add13</span>...` with **no whitespace between the spans** ([format_allChords](../../../../tonalPicker.js#L292) joins with `""`). A browser only breaks a line at a break opportunity, a space or hyphen, and there is none between adjacent inline elements. So the list is one unbreakable word, and the Iteration 4 CSS changed nothing. (Your pasted HTML shows it.)

**A second, unverified factor.** The picker sits in a `span.captionRowTonalInfo` inside the note table's caption row ([TableBuilder.js](../../../../TableBuilder.js#L349)). If that cell sizes to its content (table auto layout), nothing bounds the width and even a wrappable list would just widen the table. I cannot tell from the source; it needs one look at the computed width in the browser.

**Proposed fix (small, picker only):**
1. Join the spans with a space (`join(' ')`), or make `.TonalPickerAllChords` `display: flex; flex-wrap: wrap; gap: 0.15em`. Flex-wrap is sturdier because it does not depend on whitespace.
2. If the table still widens, bound the picker: `.captionRowTonalInfo, .tonalPicker { max-width: 100%; }`, with `min-width: 0` on `.spanTonal_chords_all`.
3. `TonalPickerAllModes` has the same shape, but it is capped at `TONAL_PICKER_ALL_MODES_INLINE_LIMIT`, so it matters less.

Question A: may I apply 1 and 2 as a small fix before or with Iteration 5? (It is independent of everything below.)

## 2. What Tonal 6.20.2 gives us (measured)

The browser bundle is the same version as Jest's, and its `Chord.detect(notes, options)` takes options that the app does not use yet:

| Option | Effect (measured) |
|---|---|
| `assumePerfectFifth: true` | `C E B` gives `["Cmaj7"]` (not `Cmaj7no5`); `C Eb Bb` gives `["Cm7"]`. **But** `C E Bb` gives `["C7no5","C7"]` and `C E Bb D` gives `["C9no5","C9"]`, because `7no5`, `9no5`, `13no5` are real chord types in the dictionary, so the no5 reading is still listed, first. |
| `missingFifth: false` | Removes the no5 readings, and then gives **nothing** for `C E B` (`[]`). Not what you want. |
| `exclude: ['mb6']` | Drops the chord type at the source: `C E G B` gives `["Cmaj7"]` (no `Emb6/C`). Takes type names or aliases. |
| `compose: false` | Drops chords built from tensions (`Cm7b9`, `C7#11(13)`). Not asked for; noted because it is a "simplify suggestions" knob too. |
| slash chords | **No option.** A slash is just how detect names a reading whose root is not the bass (`Emb6/C`, `Em#5/C`, `CM/E`). `Chord.tokenize('Emb6/C')` gives `["E","mb6","C"]`, so the bass is a structured field, not only text. |

Also relevant: Tonal already knows the Delta spellings. `Chord.get('CΔ7')` parses, and the aliases of `maj7` are `maj7, Δ, Δ7, ma7, M7, Maj7, ^7` (likewise `Δ9`, `Δ13`, `Δ#11`, `Δ11`). `M7add13`, `M7sus4`, `M7b6` have no Δ form.

## 3. The two layers

Everything asked for is one of two kinds, and they should stay separate, as `stripTonalRoots` (view only) and the Bass Note (what Tonal is asked) already are:

| Layer | What it changes | Where | Group on Chart > Options |
|---|---|---|---|
| **Suggestion filters** | Which chords Tonal offers in the picker, `/fpoa`, the all-chords list, and the Section Printer. Nothing stored changes. | [TonalFunctions.js](../../../../TonalFunctions.js) `getTonalForTable`, the same single place as the bass mode | "Tonal.js: Suggestions" (exists) |
| **Display substitutions** | How a stored chord is printed in the Chart, Line, widgets, and the current-chord label. The stored text never changes. | [section-printer.js](../../../../section-printer.js#L252) `getChartDisplayValue` (already used by all of those) | a new sibling group, for example "Chart: display", next to Strip Tonal roots |

Stored chords are never rewritten by any of these, so old Songs and Tutorial/Workbook files are unaffected, and turning a box off restores everything.

## 4. Each request

### 4.1 Hide `no5` (and offer `C7` for `C E Bb`)

Your wish, `C,E,Bb` offering `C7`, is exactly `assumePerfectFifth`, so the honest name for the checkbox is "Assume a perfect fifth" with the effect "no `no5` names". Sketch:
1. Pass `{ assumePerfectFifth: true }` to `Chord.detect` (root, lowest and any modes alike).
2. Because `7no5`/`9no5`/`13no5` still appear, post-filter: drop any name whose chord type ends in `no5` **when a non-no5 reading exists** (so `["C7no5","C7"]` becomes `["C7"]`). Use `Chord.tokenize` on the type, not a regex on the whole name.
3. Result: `C E Bb` offers `C7`, `C E B` offers `Cmaj7`, and what gets written to the chart is `C7`. No display layer is needed for new data.
4. Optional, for chords already stored or typed as `C7no5`: the same checkbox could also print them as `C7` (view only, the display layer). You said this is acceptable but not required. I would **not** do it by default, see Question C.

The Chart Input autocomplete catalog (Iteration 4 `getDefaultChordTypeSymbols`) can keep its `no5` forms; a typed `Cmaj7no5` should still be accepted.

### 4.2 Δ for `maj7`

A display substitution. Sketch: in `getChartDisplayValue`, for `valueKind === 'chord'` and the option on, `Chord.tokenize` the text; if the type is a known alias of a Tonal type that has a `Δ` alias, print that alias (prefer `Δ7` over bare `Δ`). This is data-driven from Tonal (no hand table), covers `maj7`, `maj9`, `maj13`, `maj11`, `maj7#11`, and leaves `M7add13` alone. It must run **after** `formatChordWithoutRoot` so Strip/Add-root keep working, and the root part is untouched.

Not a suggestion filter: the picker and `/fpoa` keep plain names unless you say otherwise (Question D).

### 4.3 `mb6`

A suggestion filter, not a display substitution (there is nothing sensible to print instead of `Emb6/C`, it is the same four notes as `Cmaj7`). Sketch: pass `{ exclude: ['mb6'] }` to detect, with a safeguard that it never leaves the list empty (fall back to the unfiltered list). This also resolves the Iteration 3 Q8 item. Only the `mb6` type, not every type that contains a `b6` (`M7b6`, `m7b6`, and so on), unless you ask.

This is the natural seed of the deferred "filtered chords" box: the checkboxes are a friendly front for an `exclude` list.

### 4.4 No slash chords

Tonal has no option, so this is a post-filter on Tonal's own output, judged from `Chord.tokenize` (non-empty bass), not a string replace. Two problems, which is why I would treat it as optional:
- It overlaps with `mb6` in the common case: the extra reading is usually `Emb6/C`, a slash chord. With the slash filter on, the mb6 box is redundant for that case.
- It fights the **lowest** bass mode, whose whole point is `CM/E`. `E3 G3 C4` gives `["CM/E","Em#5"]`; hiding slash leaves `Em#5`, which is a true but different reading, and could surprise someone who chose `lowest` on purpose.

Suggested rule if you want it: hide slash readings only when a non-slash reading remains, and have it not apply under `lowest`. Straightforward, but the interaction needs to be visible to the user (tooltip).

## 5. High-level implementation sketch

Storage (per Song, `Song.chartOptions`, the same pattern as `stripTonalRoots` and `tonalBassMode`: default in [SongPersistence.js](../../../../SongPersistence.js), entry in [bin/song-file-schema.js](../../../../bin/song-file-schema.js), a generic checkbox handler already exists in [infinite-neck.js](../../../../infinite-neck.js)):

| Key | Default | Layer |
|---|---|---|
| `tonalAssumeFifth` | false | suggestion |
| `tonalHide_mb6` | false | suggestion |
| `tonalHideSlash` | false | suggestion (optional, 4.4) |
| `chartDeltaForMaj7` | false | display |

Code:
1. **TonalFunctions.js**: `getTonalDetectOptions` returns the new flags too, builds the Tonal `{assumePerfectFifth, exclude}` object, and a small `filterTonalChordSuggestions(chords, options)` applies the post-filters (no5 drop, slash drop), each with a "never leave the list empty" rule. `detectChordsForBassMode` passes the Tonal options in all three of its `Chord.detect` paths (`detectLowest`, `detectWithEveryBass`, `asRoot`). Result fields say what was filtered, so the picker tooltip and Section Printer line can show it (as the bass note does).
2. **section-printer.js**: checkboxes in the Tonal group and a new display group; Δ in `getChartDisplayValue`; `getEffectiveSongChartOptions` carries the keys.
3. **Command line**: none by default (same rule as Iteration 4: the `/ct` chooser gets only what you ask for). Each checkbox could become a `/ct` toggle later.
4. **Tests** (Jest, non-browser, same patterns as [tonal-bass-mode.test.js](../../../../_tests/jest/tonal-bass-mode.test.js)): the probe table in section 2 becomes assertions (`C E Bb` gives `["C7"]`, `C E B` gives `["Cmaj7"]`, `C E G B` with mb6 hidden gives `["Cmaj7"]`); never-empty rule; slash rule per bass mode; Δ for `Cmaj7`, `Amaj9`, `CM7add13` (unchanged), with Strip Tonal roots and Add transposed root; defaults and persistence; schema.
5. **Docs**: iteration report and QA recipes, and update the deferral list in [sprint-161.md](sprint-161.md) (the `assumePerfectFifth` and `Emb6/C` items move out of "later"; the add/filter boxes stay deferred).

Risk is low: suggestion filters touch one function with all callers behind it, and display substitution touches one function. The main risks are the interactions named above (slash vs `lowest`, slash vs mb6).

## 6. Questions

- **A.** Apply the wrap fix (section 1) now?
- **B.** Is "Assume a perfect fifth" the right meaning of your `no5` checkbox (`C,E,Bb` offers and writes `C7`), rather than only hiding the text `no5` from the list? The latter would leave `C,E,Bb` with no suggestion at all (Tonal returns only the `no5` name), which is the `missingFifth: false` behaviour I measured.
- **C.** Should the no5 checkbox also change how an **already stored** `C7no5` prints on the Chart (view only)? Default suggestion: no; the checkbox affects suggestions only, and stored text prints as stored.
- **D.** Should Δ apply to the Tonal picker and `/fpoa` lists too, or the Chart, Line and widgets only? Suggestion: chart side only; pickers show plain Tonal names, so what you pick matches what Tonal documents.
- **E.** Δ form: `CΔ7` (suggested, from Tonal's alias `Δ7`) or bare `CΔ`?
- **F.** `mb6`: only the `mb6` type, or all chord types with a flat sixth?
- **G.** Slash chords: do you want it in this iteration given the overlap with mb6 and the `lowest` conflict (section 4.4)? If yes, is "hide only when a non-slash reading remains, and not under `lowest`" acceptable?
- **H.** Grouping: suggestion filters under "Tonal.js: Suggestions" next to the Bass note, and Δ under a separate display group. OK?
- **I.** Carried from the Iteration 4 QA: the `roo*` marker and the unfinished look of the bass note in the picker are deferred to a UI mock-up; nothing is planned for it here.
