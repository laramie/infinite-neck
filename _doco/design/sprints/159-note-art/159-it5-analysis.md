# Sprint 159, Iteration 5: Feasibility Report

Reviews [159-it5-design.md](159-it5-design.md): separate Named / Single / Combined styles per role, chosen by a radio set above the editor table.

## Verdict

Feasible. No hard blockers. The backend change is moderate and sits at one lookup point. The UI change is routine. A few semantic questions (below) should be settled before coding.

## What exists today

- A Stylesheet cell is `{colorClass, caption, tiny, captionClass}` per role key (`note1`..`note12`, `noteRoot`...). `colorClass` is the joined color + hatch + border string ([stylesheetPlan.js](../../../../templates/palette/stylesheetPlan.js), `splitClass` / `joinClass`).
- A note stores only the role key (e.g. `note3`). The class is resolved at paint time through `lookupUserColorClass` -> `lookupUserColor` -> `lookupUserColorClassByClass`, or through `lookupClassForNote` when AutoColor is on ([colorFunctions.js](../../../../colorFunctions.js)).
- Both paths receive the whole note, so `note.styleNum` (`STYLENUM_NAMED`, `STYLENUM_SINGLE`, `STYLENUM_TINY`, `STYLENUM_BEND`, `STYLENUM_FINGERING`, ...) is available at the single point where the class is chosen. This is what makes a per-type lane cheap.
- Painting paths that already pass a styled note into that lookup: named placement and replay (`styleNamedNote`), `colorSingleNotes`, tiny / fingering replay ([NoteTableController.js](../../../../NoteTableController.js)). Tiny, Bend and Fingering would simply keep using Combined.
- `applyStylesheetsTo_gUserColorDict` layers the OEM dict, then each ticked sheet in order. A later sheet replaces the **whole cell** for a role, and only if the cell has a `colorClass`.
- `sanitizeCell` (on open) drops every field except `colorClass`, `caption`, `tiny`, `captionClass`, `readonly`. `cellsOf`, `buildSheetEntry` and `folderSummaryCells` also read or write only `colorClass`.
- The editor table `#tblStylesheetEditor` has no header row. Each role row has one target cell `td#colorDestRole<slug>`, and the picker buttons carry `data-target="#colorDestRole<slug>"`. `genericPickerClicked` derives the role by stripping that prefix. `renderAllEditorCells` also parses the role from the id prefix `colorDestRole`.

## Recommended data model

Keep `colorClass` as the **Combined** value and add two optional sibling fields on a cell:

```json
"note3": { "colorClass": "noteBlue3", "colorClassNamed": "noteBlue3 noteBorderArtCelticBlack", "colorClassSingle": "noteRed2" }
```

- Old songs and sheets stay valid (no lane fields = Combined only). No migration.
- Fallback is one line at resolution time: Named uses `colorClassNamed || colorClass`, Single uses `colorClassSingle || colorClass`, anything else uses `colorClass`. "Then the built-in value" already comes from the OEM layer underneath.
- Rejected: separate synthetic role keys per lane. It would break role iteration (the role buttons, the 12-function loops) in many places.

## Backend changes

1. [colorFunctions.js](../../../../colorFunctions.js):
   - `lookupUserColor`: pass `note.styleNum` into the by-key resolution (`lookupUserColorClassByClass(theColorClass, context, styleNum)`; the new argument is optional so the role buttons keep getting Combined).
   - `lookupClassForNote`: pick the lane field from the `noteN` entry, and likewise for the `noteRoot` special case.
   - `getAllRegisteredColorClasses`: include the lane fields. Without this, Pitch/Multi highlight stripping would leave a stale lane class on a cell.
2. [stylesheetPlan.js](../../../../templates/palette/stylesheetPlan.js): carry the lane fields through `sanitizeCell`, `cellsOf`, `buildSheetEntry`, `folderSummaryCells`, and the editor model (`editorSetPart`, `editorClearRole`, `editorLoadEdits`, `visibleCell`, `countChanges`, `planSave`, `planCopy`) by adding a lane argument (`combined` | `named` | `single`). Each lane holds its own `{color, hatch, border}`.
3. `applyStylesheetsTo_gUserColorDict`: see questions 1 and 2.

Consumers that call `lookupClassForNote` or `lookupUserColorClass` (SongWidgets, Fill, Arpeggio, Transpose, [move-helpers.js](../../../../move-helpers.js), function-symbols, MIDI color maps) need no edit if the lane stays inside the lookup. Checked: `shouldRecalculateColor` in move-helpers and Transpose matches only bare role keys (`note1`..`note12`), and a note's `styleNum` is fixed, so a moved note gets its own lane's class. The MIDI color maps and Transpose-widget chords call with `STYLENUM_NAMED` or `STYLENUM_TINY`; Named lane values would be seen there (harmless; border classes only match the `.singleNote` / `.namedNote` selectors).

## UI changes

- [palette.html](../../../../templates/palette/palette.html): bordered div under `#divStylesheetHint` with the four radios (`rbDestRoleDefault` / `Combined` / `Named` / `Single`), caption "Separate Styles for Note Types".
- `buildUserColorsEditor`: add a `thead` row (Combined / Named / Single). Add two target cells per row with ids `colorDestRoleNamed<slug>` and `colorDestRoleSingle<slug>`. Note: `renderAllEditorCells` matches `td[id^="colorDestRole"]` and takes the rest as the role, so it must be changed to select the Combined cells explicitly (for example by a class or data attribute) or Named/Single ids would parse as roles `Named3`.
- Picker routing: the picker buttons keep one `data-target` each; `genericPickerClicked` reads the checked radio and picks the lane (Default and Combined both mean Combined). This avoids three sets of buttons.
- Show/hide of the Named and Single columns by radio is CSS only (a class on the table).
- [palette.css](../../../../templates/palette/palette.css): radio box and column visibility. [palette-template-layout.test.js](../../../../_tests/jest/palette-template-layout.test.js): add the new ids.

## Risks

- Cross-sheet layering semantics (questions 1 and 2) are the only real design decision.
- A cell that has lane values but no Combined value does not pass today's `colorClass` checks in `sanitizeCell`, `cellsOf` and `applyStylesheetsTo_gUserColorDict`. These checks need relaxing, and the live dict then needs the Combined value from the layer below.
- The "already colored / already played" comparisons in NoteTableController compare a cell's classes against the resolved class. They stay correct only because the same lane-resolved lookup is used on both sides (verify after coding).
- Visuals (art on Named but not Single, etc.) cannot be verified by Jest. Add pure Jest cases for the lane logic and the fallback; browser acceptance covers the rest.

## Questions

1. **Layering across sheets.** Today a later sheet replaces a role's whole cell. With lanes, should a later sheet that sets only Combined for `note3` (a) hide the lower sheet's Named/Single for `note3`, or (b) merge per column so the lower sheet's Named/Single still apply? Recommendation: (b), per column, because it matches "last ticked sheet wins" for each column. Cost: a user cannot make Named "unset" again except by clearing it in the sheet that defined it.
2. **Lane-only cells.** May a sheet set only Named for a role (leaving Combined blank)? Recommendation: yes, with Combined falling through to the layer below.
3. **Clear button.** Does clear on a row clear only the selected lane (recommended), or all three?
4. **Radio "Default".** With "Default" selected, the Named/Single columns are hidden. If the open sheet already has lane values, should the editor switch to "Named" automatically (recommended, so the values are not hidden), or stay and let the user switch? Also, "Default" is already the name of the shipping Look, so a name such as "Combined only" may avoid confusion.
5. **Hatch and border.** Should the hatch and border pickers also follow the lane (recommended, as it is the same mechanism and needed for art on Named only), or only color?
6. **Inherited display.** In the Named and Single columns, should a blank cell show the fallback (Combined) value dimmed, or stay empty? Recommendation: dimmed, so the user sees what will paint.
7. **Load from section.** `loadEditorFromSection` samples namedNotes of the first visible instrument. Should it fill the Named column only, or Combined as now? Recommendation: keep Combined as now.
8. **Scope.** Is lane resolution active in every Theme, or only in the Note Art Theme? Recommendation: every Theme, because it is a Stylesheet feature, not a Theme feature.
9. **Tiny / Bend / Fingering / Multi highlight.** Confirm these stay Combined-only, with no extra columns.

## Files expected to change after approval

[colorFunctions.js](../../../../colorFunctions.js), [stylesheetPlan.js](../../../../templates/palette/stylesheetPlan.js), [palette.html](../../../../templates/palette/palette.html), [palette.css](../../../../templates/palette/palette.css), [stylesheet-plan.test.js](../../../../_tests/jest/stylesheet-plan.test.js), [palette-template-layout.test.js](../../../../_tests/jest/palette-template-layout.test.js), plus a new Jest case for lane lookup. [NoteTableController.js](../../../../NoteTableController.js) is expected to need no change.
