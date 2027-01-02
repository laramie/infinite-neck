# Sprint 161, Iteration 8: tonalBassWidget (implementation report)

Back to [sprint-161](sprint-161.md). Input: [161-design.md](161-design.md) Iteration 8, and [161-it8-analysis](161-it8-analysis.md).

## What was built

A one-letter circle button after each Tonal source select shows the **Song-wide choice**: **R**oot, **L**owest or **A**ny (the same on every table; see Change 1 below). Clicking it opens one shared pop-up:

```
| Root | Single | 5 | X |
  Root note is bass (default)
  Lowest pitch is bass            (no longer marked in the list; see Change 3-4)
  Any notes are tried as bass
  [ ] Assume Perfect Fifth
  [ ] Hide mb6 chords
  help
  global tonal bass note
    - bullets: state-dependent facts only (see Change 4)
```

It replaces the old `roo*` / `low` / `any` marker text and the `bass:root` label in the Section Printer.

| Piece | Where |
|---|---|
| Widget: pure model, markup, position math, DOM open/close/install | [tonalBassWidget.js](../../../../tonalBassWidget.js) (new) |
| Shared words per mode (`letter`, `caption`, `rowText`, `description`) | `TONAL_BASS_MODE_CHOICES` in [Constants.js](../../../../Constants.js); also feeds the Chart > Options select |
| `describeTonalBass` extras: `noteCount`, `notes`, `fallbackNote`, `filters`, `assumePerfectFifth`, `hide_mb6`, `modesNote` (`text`, `title`, `isDefault` unchanged); `getTonalForTable` now returns `tonalAssumePerfectFifth` / `tonalHide_mb6` | [TonalFunctions.js](../../../../TonalFunctions.js) |
| Button placed after the source select; marker and bass tooltip line removed; the injected `<style>` is gone | [tonalPicker.js](../../../../tonalPicker.js) |
| All picker CSS plus the widget CSS, in a stylesheet | [tonal-picker.css](../../../../tonal-picker.css) (new), linked last in [index.html](../../../../index.html) |
| Bass label and `.tonalBassNote` CSS removed; Options select uses the shared choices | [section-printer.js](../../../../section-printer.js), [section-printer.css](../../../../section-printer.css) |
| `installTonalBassWidget` at startup; `closeTonalBassPopup()` on `SectionChanged` | [infinite-neck.js](../../../../infinite-neck.js) |
| `closeTonalBassPopup()` on Escape | `document_keyup` in [key-handlers.js](../../../../key-handlers.js) |
| Help topic "Tonal.js Bass Note" (`#tonalBassNote`), two TOC links | [help.html](../../../../help.html) |
| Tests (31) | [_tests/jest/tonal-bass-widget.test.js](../../../../_tests/jest/tonal-bass-widget.test.js) |

## Decisions (from the Q&A in 161-design.md)

- Q1: choosing Lowest on a Named table writes `any` (**superseded by Change 3**: it writes `lowest`, and the table is marked red). Q2: the circle shows the Song-wide choice, never an asterisk (changed after QA, see below); the pop-up text says what a table uses when it cannot follow the choice.
- Q3: the picker CSS moved out of `tonalPicker.js` into `tonal-picker.css`. It was copied verbatim, except `.tonalBassMarker`, which was dropped. The file is linked after `print.css`, the place the old injected `<style>` ended up in `<head>`, so cascade order is unchanged.
- Q4: mode rows are `<button>`s. The two checkboxes are native inputs with their own class (`tonalBassPopupOptionInput`), not `songChartOptionsCheckbox`, so the Chart > Options handler does not fire twice.
- Q5: removed the Section Printer `bass:root` label. Q6: no outside-click or focus-loss closing.
- Q7: the note count is the length of `chordDetectNotes` (what was sent to Tonal.js); the names are in the tooltip.
- Closing: X, a mode row, Escape, clicking the circle again, a Section change. A checkbox change does not close it; it refreshes the top row and text.
- One pop-up lives in `<body>` (`#tonalBassPopup`, `position: fixed`, `z-index: 1500`), because every change runs `sectionChanged()`, which rebuilds all pickers. Position is set through `--tonal-bass-popup-left` / `--tonal-bass-popup-top`: under the button's bottom-left corner, flipped above or clamped when there is no room, shifted left at the right edge, 8px margin.
- A row that equals the current requested mode closes the pop-up without writing.

## Verification

Full Jest after Change 4: 105 suites, 1684 tests pass (`node --experimental-vm-modules node_modules/.bin/jest _tests/jest/ --runInBand`). Tests in the widget file are now more than the 31 listed above (facts, reason codes, red-only CSS); reason-code tests are in [tonal-bass-mode.test.js](../../../../_tests/jest/tonal-bass-mode.test.js). Jest covers model, markup, position math, and file wiring only; the DOM behaviour is for the browser recipes below.

## Browser QA recipes (not yet run)

1. Open a Song with named notes C E G on a table. Next to the N/S/T select there is a small circle with **R**: 2px black border, solid background, no gradient, no asterisk. Hover: the tooltip begins `Tonal bass note: root`.
2. Click it. The pop-up opens under the button's bottom-left corner: `Root | Named | 3 | X`. Hover the 3: `Notes sent to Tonal.js: C, E, G`. The bold **global tonal bass note** starts the fact bullets (see Change 4).
3. (Choosing rows is as written here; the Named-table flip of Change 2 no longer exists.) Click "Any notes are tried as bass". The pop-up closes; every Instrument's circle shows **A**; Chart > Options > Bass note shows `any`; `/ctb` reports `any`; the suggestions now include `CM/E`. Save, reopen: still `any`.
4. Choose "Lowest" on the Named table: it stores `lowest`; the circle is a red **L** and the bullets say `This table uses any instead.` / `Named notes have no pitch.` Switch the table to Single (S) with played notes: the **L** turns black, slash chords honest.
5. With Lowest requested on a Named table (set via Chart > Options, or from a Single table): the circle shows a red **L**, the row "Lowest" is marked current, and the first bullet says `This table uses any instead.`
6. Open the pop-up and tick "Assume Perfect Fifth": it stays open, the top row and text update, the suggestions change, Chart > Options shows the box ticked. Untick it. Same for "Hide mb6 chords". Tick one in Chart > Options with the pop-up open, then open the pop-up again: the box is ticked.
7. Close with each of: X, Escape, clicking the circle again, changing Section (PageDown or a Section button). Clicking elsewhere does **not** close it.
8. Open it on a button near the bottom of the window (pop-up flips above) and near the right edge (shifts left). Resize the window very short: the pop-up scrolls inside itself.
9. Click "help": the help window opens at Tonal.js Bass Note; the TOC in Help lists it.
10. Section Printer: the `bass:root` text no longer appears before the chord list; the circle is beside the source select in each column.
11. Edit `tonal-picker.css` (for example `--tonal-control-bg`): the circle, the pop-up and the source select follow after a reload, with no other file changed.
12. Floated Instruments: the pop-up is above a floated table and under the command line.

## Change 1 after first QA: the circle follows the Song-wide choice

Report: the circle "lingers / does not always follow the selection", e.g. Tiny + Lowest showed **A**. A check with real Songs (Tiny notes with MIDI numbers, Lowest requested) gave Lowest on a Tiny table, so the **A** came from a table that cannot use Lowest (Named, or no pitched notes) and showed the fallback. Decision: the circle and the pop-up top row show the stored, Song-wide choice, identical on every table. A table that cannot follow it is explained in the pop-up text (`This table uses any instead. ...`) and the button tooltip (`in effect: any`). The "Lowest on a Named table writes `any`" rule (Q1) is unchanged. Changed: `buildTonalBassWidgetModel` (`letter`, `modeCaption`), `formatTonalBassButton` (`data-tonal-bass-mode`, `aria-label`), the help topic, one test updated and one added.

## Change 2 after second QA: one global rule (obsolete, replaced by Change 3)

Mental model from the design team: Lowest is refused on a Named table, and the refusal is a change to the **global** choice, so Chart > Options, every circle and the Song all become Any at once. The button stays clickable; the UI just switches it to Any. `Constants.resolveTonalBassModeForSource(mode, tonalSourceSet)` is that rule. It is applied when (a) a Lowest row is clicked on a Named table (writes `any`), and (b) a table's source set is set to Named while the choice is Lowest (`linkToSectionTableTonalSourceSet` in infinite-neck.js writes `any`, with no extra redraw; the caller redraws). The circle shows the stored choice (Change 1). Not covered: Chart > Options or `/ctb` setting Lowest has no table to judge by, so it is accepted; a Named table then shows the fallback text in its pop-up.

Browser QA: Named table + Lowest row: strikethrough, click: all circles and Chart > Options show Any. Set Lowest from a Single table: all circles show L. Switch any table to N: all circles and Chart > Options flip to A. Switch it back to S: stays A.

## Change 3 after third QA: strike the table, do not switch the Song (replaces Change 2)

Decision: the choice is global and is never switched behind the User's back. Choosing a row writes that value, as before (Lowest on a Named table writes `lowest`). `resolveTonalBassModeForSource`, the flip in `linkToSectionTableTonalSourceSet`, and the struck-through "unavailable" row are removed. Instead a table whose effective mode differs from the stored choice (`model.overridden`: Lowest on a Named table, or on a Single/Tiny table with no usable pitched notes; Any forced to Root by a placed noteRoot) is marked: its circle gets `tonalBassBtn--overridden` (red `#d00000` letter; the normal letter is black `#000`; Change 4 removed the strikethrough), and the pop-up top row gets `tonalBassPopupMode--overridden`. The tooltip says `in effect: any`, aria-label says `; this table uses any`, and the pop-up text says `This table uses any instead. Named notes have no pitch. ...`. The colors are variables `--tonal-overridden-fg` and `--tonal-bass-letter-fg` in [tonal-picker.css](../../../../tonal-picker.css).

Browser QA: Song-wide Lowest with one Named and one Single table (with played Single notes): the Named circle is a red **L**, the Single circle a black **L**. Click Lowest on the Named table: nothing else changes, Chart > Options stays Lowest. Switch the Single table to N: its L turns red; back to S: black. A Tiny table with no Tiny notes yet shows red until the first Tiny note. Any or Root: never red (except Any with a noteRoot).

## Change 4 after fourth QA: red only, padding, facts as bullets

- Circle and pop-up top row: red only, no `line-through`. The circle is `inline-flex`, centered, with `padding:0.2em`, so the letter is no longer squished top-left ([tonal-picker.css](../../../../tonal-picker.css)).
- The pop-up text is a bold **global tonal bass note** heading plus a bullet list (`ul.tonalBassPopupFacts`) of single, state-dependent facts only. Static explanations (mode descriptions, "Song-wide") are removed from it and live in the `tonalBassNote` topic of [help.html](../../../../help.html). The small "help" link row is kept.
- Facts, in order, each only when it applies: `This table uses X instead.`; the reason (`Named notes have no pitch.`, `This table has no Single|Tiny notes.`, `Some Single|Tiny notes have no MIDI number.`, `A placed noteRoot forces the bass.`, `The placed noteRoot is put just below the lowest pitch, so it is the bass.`); `mb6 is shown because it is the only reading.`; `Modes use Key C.`; `Notes sent to Tonal.js: ...` / `No notes are sent to Tonal.js.`
- Reasons come from `detectChordsForBassMode` in [TonalFunctions.js](../../../../TonalFunctions.js) as `result.tonalBassModeReason` (`named-source`, `no-played-notes`, `missing-midi`, `noteRoot-forces`, `noteRoot-below`, or empty); `describeTonalBass` returns it as `reason`.
- Tests: [tonal-bass-widget.test.js](../../../../_tests/jest/tonal-bass-widget.test.js), [tonal-bass-mode.test.js](../../../../_tests/jest/tonal-bass-mode.test.js). Full Jest green.

Browser QA: Tiny table with no Tiny notes + Lowest: red **L**, bullets `This table uses any instead.` / `This table has no Tiny notes.` / `No notes are sent to Tonal.js.` Add a Tiny note: black **L**, and the first two bullets disappear. Named table + Lowest: red **L**, `Named notes have no pitch.` Letters sit centered in the circle.

## Notes

- `tonal-picker.css` was created by copying the CSS text out of `tonalPicker.js` with `sed`, to avoid retyping 230 lines. The result was then trimmed by hand edits.
- Known limits: the pop-up does not follow its button if the page scrolls while open (it is fixed); focus is not moved into it on open.
