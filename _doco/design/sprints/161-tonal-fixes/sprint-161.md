# sprint-161-tonal-fixes

sprint number: 161

sprint shortname: tonal-fixes

date: 20261231

Index of all sprints for reference: [sprint planning index](../../../lifecycle/sprints.md)

## Purpose

Purpose of this sprint is to: 

## Sprint document locations

- [design document](161-design.md) 

## Iterations

  - "Iteration 1": Define the sprint, and choose features. 
    - See input file [design document](161-design.md) 
    - See output analysis: [161-it1-analysis](161-it1-analysis.md) 

  - "Iteration 2": Root bug fix (flat character / HTML key sent to Tonal.js), on the current Tonal.js 6.4.3, before installing 6.20.2.
    - See input analysis: [161-it1-analysis](161-it1-analysis.md), section 3 and section 8 step 1
    - See output report: [161-it2-implementation-report](161-it2-implementation-report.md)

  - "Iteration 3": Install Tonal.js 6.20.2 (browser `<script>` and `package.json` for Jest), re-baseline tests, QA recipes, and review the Iteration 4 specs for preliminary work.
    - See input: [design document](161-design.md), Iteration 3
    - See output report: [161-it3-implementation-report](161-it3-implementation-report.md) (includes the critique of the Iteration 4 ideas and new questions, section 7)
    - See parallel report with the Iteration 4 scope simplified (no `assumePerfectFifth` option, `no5` and `mb6` accepted, filter and custom chords deferred): [161-it3-implementation-report-simpler](161-it3-implementation-report-simpler.md)

  - "Iteration 4": One Tonal option, the Tonal Bass Note (root / lowest / any), per Song, on Chart > Options under "Tonal.js: Suggestions", plus a `/ctb` chooser. Also the Chart Input `no5` chord fix (QA recipe 10), and a CSS wrap fix for the all-chords list.
    - See input: [design document](161-design.md), Iteration 4
    - See output report: [161-it4-implementation-report](161-it4-implementation-report.md)
    - QA: the wrap fix did not work (no break opportunities between the chord spans); fixed with flex-wrap, and a min-width on the current-value span so `<choose>` stays readable. See [161-it5-analysis](161-it5-analysis.md) section 1.

  - "Iteration 5" (analysis only): suggestion filters (no5 / assume perfect fifth, mb6, slash) and the Δ display substitution, plus the wrap fix.
    - See input: [design document](161-design.md), Iteration 5
    - See analysis: [161-it5-analysis](161-it5-analysis.md)

  - "Iteration 6": three per-Song checkboxes: Assume a perfect fifth and Hide mb6 (under "Tonal.js: Suggestions"), and Show maj7 as Δ (new "Chart: display" group, bare Δ only, view only). The slash-chord filter was dropped. The mb6 option key is `tonalHide_mb6`. Browser QA: all recipes PASS.
    - See input: [design document](161-design.md), Iteration 6
    - See output report: [161-it6-implementation-report](161-it6-implementation-report.md)

  - "Iteration 7": per-Song custom Tonal.js chords (`Song.customChords`), a textarea on Chart > Options (`maj7sus2, M7sus2 = 1P 2M 5P 7M`), validation with a red label, and a Help topic with the interval table. Helper, exclude list and Western-mode filter stay deferred.
    - See input: [design document](161-design.md), Iteration 7, and [161-custom-chords-analysis](161-custom-chords-analysis.md)
    - See output report: [161-it7-implementation-report](161-it7-implementation-report.md) (includes browser QA recipes)
    - QA PASS recipes in `161-it7-implementation-report.md`

  - "Iteration 8": the tonalBassWidget, a circle button (R / L / A) after the tonalSourceSelect that opens a pop-up to choose the Tonal Bass Note and the two suggestion checkboxes, replacing the `roo*` / `low` / `any` marker text. Coded, Jest green (105 suites, 1684 tests). The look was approved; four post-QA rounds followed (Changes 1-4 in the report), browser QA of Change 4 pending.
    - See input: [design document](161-design.md), Iteration 8
    - See analysis: [161-it8-analysis](161-it8-analysis.md) (focus/closing, CSS placement, naming, questions)
    - See output report: [161-it8-implementation-report](161-it8-implementation-report.md) (includes browser QA recipes)
    - Post-QA outcome, as it stands now:
      - The circle and the pop-up top row always show the Song-wide choice (R / L / A), the same on every table. Choosing a row writes that value; nothing is switched behind the User's back (the global "Lowest on Named flips everything to Any" rule of Change 2 was tried and removed in Change 3, which also overrides the earlier Q1 answer).
      - A table that cannot follow the choice (Lowest on Named, Single/Tiny with no notes of that kind or a note without MIDI number, a placed noteRoot forcing Root) is marked by a **red** letter (no strikethrough); the normal letter is black. Colors are the CSS variables `--tonal-overridden-fg` and `--tonal-bass-letter-fg` in `tonal-picker.css`.
      - The circle is centered and padded (`inline-flex`, `padding:0.2em`).
      - The pop-up text is only a bullet list of single, state-dependent facts (`This table uses any instead.`, the reason, `mb6 is shown because it is the only reading.`, `Modes use Key C.`, `Notes sent to Tonal.js: ...`). The reason comes from `tonalBassModeReason` (`named-source`, `no-played-notes`, `missing-midi`, `noteRoot-forces`, `noteRoot-below`) set by `detectChordsForBassMode`; a Single/Tiny table with no notes gets `This table has no Tiny notes.` All static explanation lives in the Help topic `#tonalBassNote`; the small "help" link stays in the pop-up.

  - "Iteration 9": menu parity for the Tonal options. Coded, Jest green (105 suites, 1693 tests); browser QA pending.
    - Next to `b)ass note [...]` under the `c)hart > t)onal options` menu (`/ctb`, in [menu.js](../../../../menu.js)), add the two toggles as siblings: `a)ssume perfect 5th [true]` and `h)ide mb6 chords [false]`, showing the values.
    - Replicate the three lines inside the `/fpo` menu (believed to work without Enabling the plugin; the `s)ource note type [tiny]` line is in [plugins/tonal/TonalPlugin.js](../../../../plugins/tonal/TonalPlugin.js)), after `s)ource note type`, as `/fpob -> b)ass note [lowest]`, `/fpoa...`, `/fpoh...`. The new lines consume three menu lines.
    - `.`, `,`, Next, refresh and so on change the Section, so both menus must refresh their bracketed values then.
    - Show the value *in effect*, since the Instrument is known: at the bass note level `b)ass note [lowest>any]` when the requested mode differs from what the current table uses (the `requested` / `effective` pair of `describeTonalBass` in [TonalFunctions.js](../../../../TonalFunctions.js) and `buildTonalBassWidgetModel` in [tonalBassWidget.js](../../../../tonalBassWidget.js) already provide it).
    - See input: [design document](161-design.md), Iteration 9
    - Output report: [161-it9-implementation-report](161-it9-implementation-report.md) (includes browser QA recipes)
    - As built: `/ctb`, `/cta`, `/cth` in menu.js, and `/fpoab`, `/fpoa5`, `/fpoa6` in the Tonal plugin accept menu (`a` and `h` are taken there by auto write and help, so the toggles use `5` and `6`), placed after the `A` (apply to all sections) line. The in-effect value is computed for the plugin's target Instrument, and for the first Instrument in `/ctb`.

  - "Iteration 10": the Note button's caption (`.lblNoteClickedCaption` in the Instrument caption row) also shows the note as scientific pitch notation, spelled as Tonal.js spells it, after the MIDI number: `midi: 69 scientific: A4` (61 gives `Db4`, flats as Tonal's default). Coded; a Jest test covers the conversion; browser check pending.
    - Where: `setNoteClickedCaption` in [infinite-neck.js](../../../../infinite-neck.js); the conversion is `midinumToScientificPitch(midinum)` in [TonalFunctions.js](../../../../TonalFunctions.js) (wraps Tonal's `Midi.midiToNoteName`, the same call Lowest uses, so the caption shows exactly what is sent to `Chord.detect`; empty text when the number is not an integer 0..127).
    - Test: `midinumToScientificPitch` in [tonal-bass-mode.test.js](../../../../_tests/jest/tonal-bass-mode.test.js). Only the new test file was run, not the full suite.
    - Browser QA: click a note on an Instrument, the caption reads `... midi:69 scientific: A4 Single:noteRed1` (or the style and color clicked); click middle C: `C4`; a flat pitch such as MIDI 61: `Db4`.

## Later sprint / deferrals (Sprint 161)

Decided out of scope for this sprint, in the Iteration 4 discussion:

- **Added and filtered chords**: a filter box and custom chords (`ChordType.add` is global and non-idempotent, see [161-it1-analysis](161-it1-analysis.md)), and making the hardcoded Western-mode filter visible on Chart > Options.
  - **Custom chords (e.g. `Cmaj7sus2` = C D G B)**: done in Iteration 7 (textarea, per-Song, no helper). Analysis: [161-custom-chords-analysis](161-custom-chords-analysis.md). Still deferred: the "From notes" helper, the exclude-list box, the Western-mode filter, import from a template or Workbook.
- **`Emb6/C` filter**: done in Iteration 6 as the "Hide mb6" checkbox (the `mb6` type only). The general list of substitutions and filters stays deferred, as part of the added/filtered boxes above.
- **`assumePerfectFifth`**: done in Iteration 6 as the "Assume a perfect fifth" checkbox.
- **Delta (Δ) display checkbox**: done in Iteration 6 (maj7 only, bare Δ, chart side only). A list of user-editable substitutions stays deferred.
- **Slash-chord filter**: dropped in Iteration 6; Tonal.js defaults for slash chords are respected.
- **Per-table or per-Section bass note**: the setting is per Song only.
- **Tutorial / Workbook**: strict mode may not reach the new option; left alone.


