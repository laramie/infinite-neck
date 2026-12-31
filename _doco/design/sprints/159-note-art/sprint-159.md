# sprint-159-note-art

sprint number: 159

sprint shortname: note-art

date: 20261127

Index of all sprints for reference: [sprint planning index](../../../lifecycle/sprints.md)

## Purpose

Purpose of this sprint is to: 
- Add features to support using Notes as art, to make more memorable chord, progression, and mode representations. Specifically, note roles and pitch values should be able to have distinct borders to set them appart as more and less important.
- Add note borders that support guilded, illuminated, curlicue, sketchy, and other hand-drawn looks.
- Possibly allow editing of border and cell spacing to make emphasized or irregular layouts of groups of notes, still in the grid of the neck.
- Possibly allow this editing through a property editor popup like the color and hatch pop-ups with more controls.

## Sprint document locations

- [Iteration 1 design document](159-it1-design.md) 
- [Iteration 1 analysis 3](./159-it1-analysis-3.md) Copilot analysis which was used to inform the design.
- [Iteration 1 Implementation report](./159-it1-round-4-implementation-report.md) Details what was actually built in Iteration 1.
- [Iteration 2 design document](159-it2-design.md)
- [Iteration 2 analysis](./159-it2-analysis-1.md)
- [Iteration 3 design document](./159-it3-design.md)
- [Iteration 3 analysis](./159-it3-analysis.md)
- [Iteration 4 chat log of fixes](./159-it4-chat-log.md)
- [Iteration 5 design document](./159-it5-design.md) Includes the answered design questions.
- [Iteration 5 analysis](./159-it5-analysis.md) Feasibility report for the Named / Single lanes.

## Iterations

  - "Iteration 1": Define the scope of the first deliverable, focusing on images as borders per note role.  Round 4 implemented borders as slice-9 and as an `::after` overlay.
  - "Iteration 2": Discover whether we can apply the note role and palette picker via background image.
    - answer in [159-it2-analysis-1.md](159-it2-analysis-1.md)
  - "Iteration 3": [Iteration 3 Design](159-it3-design.md)
    - Simplify design.
    - Made parallel art image usage to art border.  Exclusive.  NamedNote and SingleNote share rules.  So they clobber each other, but you can't tell because they look identical.
  - "Iteration 4": Executed in chat.  Fixed alignment issues. Documented in [Iteration 4 chat log of fixes](./159-it4-chat-log.md)
  - "Iteration 5": Attempt to split SingleNote and NamedNote out from other NoteTypes.

## Iterations summary and programmer help

Written at the end of the sprint for whoever picks this up later. Code links are relative to this file. Nothing in this sprint was ever run by the AI assistant in a browser: Jest passes, and the visuals were checked by hand by the sprint owner as noted in each iteration. Items marked **(verify)** have not been confirmed visually.

### Status at a glance

| Iteration | What | Status |
|---|---|---|
| 1 (rounds 1-4) | Sliced 9-patch border images per role, Note Art Theme | Done, verified by hand |
| 2 | Analysis only: can the Key Background selects do role-specific whole-cell art? | Done (answer: no) |
| 3 | Whole-image art in the same Border slot, stretched, no slicing | Done, verified by hand |
| 4 | Text inset for the art, subscript position fix (done in chat) | Done, verified by hand |
| 5 | Separate Named / Single / Combined styles per role ("lanes") with a palette UI | Coded, Jest passes (101 suites, 1561 tests); tested by hand with [songs/tests/noteBorderArt-tester.json](../../../../songs/tests/noteBorderArt-tester.json); palette UI **(verify)** more broadly |
| 5 follow-ups | Recorded-note repaint bug on opacity sliders and Hide checkboxes; `--nb-art-opacity` | Done |

### The mental model (read this first)

```
Stylesheet cell (per role, e.g. note3)          saved in the song / sheet
   colorClass         = Combined  "noteBlue3 noteHatched2 noteBorderArtCelticBlack"
   colorClassNamed    = Named lane   (optional)
   colorClassSingle   = Single lane  (optional)
          |
          |  layerStylesheets()  ->  live dictionary (gUserColorDict)
          v
   lookup by note.styleNum (laneClassOf) -> one class string
          |
          v
   added to  div.singleNote  or  div.namedNote   (NOT to the td)
          |
          v
   infinite-neck.css:  .noteBorder*  /  .noteBorderArt*  rules
   gated by the Theme variable --note-border-scale  (only the "Note Art" Theme sets it above 0)
```

- A cell's color, hatch and border are parts of one space-separated class string. The **border slot** holds either a sliced border (`noteBorder<Name>`) or whole-image art (`noteBorderArt<Name>`). A role has one or the other, never both. Hatch and color are independent of it.
- The frame or art is drawn by a `::after` pseudo-element on the note, so the cell's own color and hatch are untouched.
- The role name never reaches the DOM, only the resolved class string does. That is why role-specific art cannot be done with the Theme's Key Background selects ([Iteration 2 analysis, section 2](./159-it2-analysis-1.md)).
- Only `.singleNote` and `.namedNote` are affected. TinyNote, Bend, Fingering, Pitch and Multi highlights, and the matrix and editor preview cells never match the selectors. There are no previews in the palette editor or Look matrix by design.
- Saved song format: unchanged by Iterations 1 to 4. Iteration 5 adds the two optional lane fields. There is no migration; cells without lane fields behave as Combined only.

### Quick start: see it working

1. Choose the **Note Art** Theme (View > Theme). It sets Note Border Scale to 1, square corners, no padding and no cell spacing.
2. Open Palette > Stylesheets, create or open a user sheet, and tick it. For a role row, click `border` and pick an image, then click `color` or `hatch` as you like.
3. Place a SingleNote or NamedNote of that role. The frame or art draws on it.
4. For a ready-made example, load [songs/tests/noteBorderArt-tester.json](../../../../songs/tests/noteBorderArt-tester.json) (art on SingleNote via a lane, Note Art Theme, recorded notes).
5. In any other Theme the border and art classes are inert, and rounded corners are kept.

---

### Iteration 1: sliced borders per role (rounds 1 to 4)

Docs: [design (all four rounds)](./159-it1-design.md), [analysis 3](./159-it1-analysis-3.md), [round 4 implementation report](./159-it1-round-4-implementation-report.md). The implementation report is the best single document for this iteration, including the measured slices and the UI acceptance checklist.

- **Round 1:** Feasibility of per-role borders. Found that `dropDownBorderImageWhiteKey` is a theme-wide background image on the `td`, not a CSS border. Proposed a third "border" part in the Stylesheet cell next to color and hatch.
- **Round 2:** Border vs background image. Recommended a `::after` overlay, because the element's own background belongs to color and hatch, and a real `border` collides with dozens of existing rules and the cell sizing math.
- **Round 3:** Design decisions D1 to D10 (only SingleNote and NamedNote, gate by a Theme variable, no matrix previews, zero radius is acceptable, source images keep all four sides so a 9-slice is right). Analysis in [analysis 3](./159-it1-analysis-3.md).
- **Round 4:** Implemented. New `border` part in [stylesheetPlan.js](../../../../templates/palette/stylesheetPlan.js) (`splitClass` / `joinClass`), a `border` picker button and `#borderPicker` ([colorFunctions.js](../../../../colorFunctions.js), [palette.html](../../../../templates/palette/palette.html)), frame CSS in [infinite-neck.css](../../../../infinite-neck.css), the `NoteArt` Theme in [themes.js](../../../../themes.js), and `--note-border-scale` in [themeFunctions.js](../../../../themeFunctions.js) and [themes.html](../../../../templates/themes.html).

**How to use**
- Pick a border per role in the palette editor row (`border` button). `none` clears only the border slot.
- Frame thickness on screen is `--nb-width` (or `--nb-slice`) x 1px x the Theme's Note Border Scale. Change the scale in the Theme to resize all frames.
- Colors and hatches keep working under the frame.

**Tricky points**
- A real 113 px ornate slice would be larger than a cell at scale 1, so an optional per-image `--nb-width` was added. This is a deviation from design decision D3 and is explained in [report section 2](./159-it1-round-4-implementation-report.md).
- The same switch (`--note-border-scale`) also removes the corner rounding on notes that carry a border class, so frames have square corners.
- Border-image rules use `[class*="noteBorder"]` selectors; a future class that merely contains that text would match.
- Not built, with seams left: separate images for white and black keys (`.noteBlackKey .noteBorderX { --nb-src: ... }` would do it), oversizing frames over neighbours, `p-173-single-note.png` (uneven corners).

---

### Iteration 2: role-specific whole-cell art (analysis only)

Docs: [design request](./159-it2-design.md), [analysis](./159-it2-analysis-1.md). No code.

- Concluded that art must be a class in the Stylesheet's border slot, named `noteBorderArt<Name>`, so it rides on the existing `splitClass` / `joinClass` with no model change.
- The analysis proposed layering the art *under* hatches by rewriting the 11 `.noteHatched*` rules to two background layers. **This was not built**; Iteration 3 replaced it with a simpler design (art is a `::after` layer and excludes hatches). Keep the analysis for its list of trade-offs (stretch distortion, image weight, print, transparent-pixel bleed).

---

### Iteration 3: whole-image art in the border slot

Docs: [design with the approved answers](./159-it3-design.md), [analysis and code sketch](./159-it3-analysis.md).

- `noteBorderArt*` classes set one custom property, `--nb-art` (the image). The image is stretched once to the note box (`100% 100%`, no slicing) as a `::after` with `z-index: -1`: above the cell's own color and hatch, below the note name.
- Same gate as borders: visible only where `--note-border-scale` is above 0 (Note Art). Rounded corners are inherited when the gate is off.
- Border picker rows have a gray backdrop so thumbnails are visible.

**How to use**
- Pick an art row (labels end in "(art)") in the same `border` picker. Art and sliced borders are mutually exclusive in a cell; hatches are not meant to be combined with art.
- To add an art image: one `.noteBorderArt<Name> { --nb-art: url('img/...'); }` rule in [infinite-neck.css](../../../../infinite-neck.css) plus one row in `#borderPicker` in [palette.html](../../../../templates/palette/palette.html). The class must start with `noteBorderArt`.

**Tricky points**
- `--nb-on` (0 or 1) is derived from `--note-border-scale` and multiplies the art opacity and the text inset. This is what hides everything in non-Note-Art Themes.
- In Iteration 3, SingleNote and NamedNote shared the same rules. Iteration 5 separates them.

---

### Iteration 4: text inset and subscript fix (chat log)

Docs: [chat log](./159-it4-chat-log.md). Executed in chat; the log holds the reasoning and numbers (the celtic art border is about 5% thick at the straight edges and about 29% at the corners).

- **Text inset.** The note letter, both subscripts and the MIDI number are now inset from the art's border by per-art variables `--nb-pad-top`, `--nb-pad-right`, `--nb-pad-bottom`, `--nb-pad-left` (percent of the note box; unset means 0%). `.CenterCell` becomes the positioned inset box, and the MIDI number uses the top and right values. Font color still comes from the palette `color` part.
- **Subscript overlap bug.** With Named Note Radius `0`, the left and right subscripts landed on top of each other, because a unitless `0` makes `calc()` invalid for `left`/`right`. Fixed by giving the value a unit: `0%` in [themes.html](../../../../templates/themes.html), and `namedNoteRadius: "0%"` in the NoteArt Theme.

**How to use**
- Tune the four `--nb-pad-*` values in each `.noteBorderArt<Name>` rule. Both lanes share them unless you add a compound override: `.namedNote.noteBorderArtCelticBlack { --nb-pad-top: 12%; }`.

**Tricky points**
- **Unit rule:** any Theme value that is used inside a CSS `calc()` for an offset needs a unit. `namedNoteRadius` must be `0%` and `cellSpacing` must be `0pt`, not `0`. [themeFunctions.test.js](../../../../_tests/jest/themeFunctions.test.js) asserts this. A Theme saved earlier with a bare `0` still has the bug until it is re-picked.
- The inset applies only where the gate is on. Other Themes keep the text where it was.
- Percentages, not pixels, because the art is stretched to the cell; vertical `padding` percentages would be relative to width, which is why offsets are used.

---

### Iteration 5: Named, Single and Combined styles (lanes)

Docs: [design and the answered questions](./159-it5-design.md), [feasibility analysis](./159-it5-analysis.md). The answers in the design document are the authoritative spec.

**Data model.** A Stylesheet cell is `{ colorClass, colorClassNamed?, colorClassSingle?, caption, tiny, captionClass }`. `colorClass` is the **Combined** value. It applies to everything that is not a NamedNote or SingleNote (Tiny, Bend, Fingering, Multi, role buttons, captions) and is the fallback for the two lanes. In the editor, lane keys look like `note3@Named` and `note3@Single`.

**Resolution rules**
- Lookup is by `note.styleNum`: `STYLENUM_NAMED` uses `colorClassNamed`, `STYLENUM_SINGLE` uses `colorClassSingle`, everything else uses Combined. See `laneClassOf` in [colorFunctions.js](../../../../colorFunctions.js).
- Layering across ticked sheets: Combined is replaced whole per cell (as before), and **each lane is layered independently**, so a later sheet that sets only Combined does not hide a lower sheet's Named lane. See `layerStylesheets` in [stylesheetPlan.js](../../../../templates/palette/stylesheetPlan.js).
- Lane-only cells are allowed (no Combined value needed).
- The live dictionary stores *effective* lane strings: an empty color, hatch or border part in a lane is completed from the live Combined value, so picking only a border for Named does not require re-picking the color.
- Lanes apply in every Theme. Only the art and border visuals depend on the Note Art Theme.
- Tiny, Bend, Fingering and Multi stay Combined-only, with no extra columns.

**UI** (Palette > Stylesheets, [palette.html](../../../../templates/palette/palette.html), [palette.builder.js](../../../../templates/palette/palette.builder.js), [palette.css](../../../../templates/palette/palette.css))
- A bordered box, "Separate Styles for Note Types", with radios `rbDestRoleDefault` (labelled "CombinedOnly"), `rbDestRoleCombined`, `rbDestRoleNamed`, `rbDestRoleSingle`, and a **Show Fallback** checkbox (`#cbShowFallback`, default off).
- The editor table has a header row (Combined / Named / Single). The radio chooses which column the `color`, `hatch`, `border` and `clear` buttons write to. They are one set of buttons, not three.
- `clear` clears only the selected lane.
- Named and Single cells that are blank show the Combined fallback dimmed when Show Fallback is on.
- With "CombinedOnly" selected, the lane columns are hidden. If the open sheet already has lane values, the editor switches to Named automatically so no values are hidden.
- `loadEditorFromSection` still fills Combined only.

**How to use**
- To give NamedNotes art and leave SingleNotes plain: select the Named radio, click `border` on a role row, and pick an art row. The color and hatch come from Combined unless you set them in the Named column.
- To style SingleNotes differently, select the Single radio and repeat.
- To remove only a lane's value: select that lane's radio and click `clear`.

**Follow-ups after the first test (still Iteration 5)**
- **Recorded notes vanished when an opacity slider or a Hide checkbox changed.** Cause: those handlers call `clearAll()` then `replay()`, which repaints only hand-placed notes; notes shown from recording for the current beat come from `showHighlightsForBeat()`, which nothing called afterwards. This has been present since at least v2.1-beta-20. Fixed in [infinite-neck.js](../../../../infinite-neck.js) by calling `showHighlightsForBeat(getSong().getBeat())` after `replay()` in the Named, Single and Tiny opacity setters and in the `#cbHideNamedNotes, #cbHideSingleNotes, #cbHideTinyNotes, #cbHideFingering` change handler.
- **Art-layer opacity.** `--nb-art-opacity` (0 to 1, default 1) dims only the art image, not the note name. Final opacity is `--nb-on x --nb-art-opacity`, and it multiplies with the View > NamedNote / SingleNote Opacity slider (the sliders set an inline opacity on the whole note). `.noteBorderArtHalftoneSpiral20` and `...90` are two ready-made examples (same image, 0.2 and 0.9). Per-lane value: `.namedNote.noteBorderArtX { --nb-art-opacity: 0.3; }`.
- [themeFunctions.test.js](../../../../_tests/jest/themeFunctions.test.js) was updated for `cellSpacing: "0pt"` (intentional; a bare `0` made diamond faces render as squares).

**Tricky points**
- A cell with both a SingleNote and a NamedNote draws both; the SingleNote (z-index 4) covers the NamedNote (3) if its art is opaque.
- `getAllRegisteredColorClasses` includes the lane classes. Without that, Pitch and Multi highlight stripping would leave a stale lane class on a cell.
- `renderAllEditorCells` selects only the Combined cells (`td[id^="colorDestRole"]`); the lane cells use ids `laneDestNamed-<slug>` and `laneDestSingle-<slug>` so they are never parsed as roles.
- A user cannot make a lane "unset" again except by clearing it in the sheet that defined it (a consequence of per-lane layering).
- Existing sheets have no lane fields and work unchanged.

---

### Recipes

| Task | Where |
|---|---|
| Add a sliced border image | `.noteBorder<Name> { --nb-src; --nb-slice; --nb-width }` in [infinite-neck.css](../../../../infinite-neck.css) + a `#borderPicker` row in [palette.html](../../../../templates/palette/palette.html) |
| Add a whole-image art file | `.noteBorderArt<Name> { --nb-art; --nb-art-opacity?; --nb-pad-* }` in [infinite-neck.css](../../../../infinite-neck.css) + a `#borderPicker` row |
| Move text away from the art border | `--nb-pad-top/right/bottom/left` on the art class (percent) |
| Fade the art only | `--nb-art-opacity` on the art class |
| Different values for NamedNote vs SingleNote | compound selector, e.g. `.namedNote.noteBorderArtX { ... }` |
| Different image on black-key cells | `.noteBlackKey .noteBorderArtX { --nb-art: url(...) }` (the `td` carries the key class) |
| Resize all sliced frames | Theme > Note Border Scale |
| Close or open gaps between cells | NoteArt Theme padding and spacing; IvoryEbony spacing control |
| Different Named / Single styles in a sheet | Palette radios (Iteration 5) |

Picker rows and CSS rules are paired by class name only. A class in a saved song with no CSS rule draws nothing, and a class that no longer exists is still carried in the song as text.

### Tests

Run: `cd ~/infinite-neck && export INFINITE_NECK_VERBOSE=-1 && node --experimental-vm-modules node_modules/.bin/jest _tests/jest/ --verbose --runInBand`

- [stylesheet-plan.test.js](../../../../_tests/jest/stylesheet-plan.test.js): border part split / join / edit, and the `lanes` describe (layering, lane-only cells, effective lane cells).
- [color-lane-lookup.test.js](../../../../_tests/jest/color-lane-lookup.test.js): `laneClassOf` and lane-aware lookup.
- [palette-template-layout.test.js](../../../../_tests/jest/palette-template-layout.test.js): expects the new radio and checkbox ids.
- [themeFunctions.test.js](../../../../_tests/jest/themeFunctions.test.js): only NoteArt enables borders; its unit values.
- CSS, the pickers and all painting are browser-only. Use the acceptance checklists in the [Iteration 1 report](./159-it1-round-4-implementation-report.md) (section 5) and [Iteration 3 analysis](./159-it3-analysis.md) (section 6).

### Known issues and loose ends

- The border picker row for `noteBorderArtHalftoneSpiral90` in [palette.html](../../../../templates/palette/palette.html) has a malformed label (`<spiral-0 class="90"></spiral-0> (art)`), so its text does not show. It should read `spiral-0.90 (art)`.
- `.noteBorderArtHalftoneSpiral20` / `90` are experiments; rename or remove when real art is chosen.
- Iteration 5 palette UI has had limited hand testing: check the radios, auto-switch to Named, Show Fallback and `clear` per lane across several sheets **(verify)**.
- Art is a PNG rasterized in every cell; large files (the celtic art is about 475 x 473) cost memory. Reduce before shipping real art. Print needs the browser's background graphics option **(verify)**.
- Very narrow cells (nut, high frets) with 9% insets or 30 px frames may crowd the text or overflow.

### Deferred to a later sprint

- The pop-up "designer" for art classes: font, font color, padding values, border width, opacity, all written to the same CSS variables used now. The variables here are the seam for it.
- Separate images for white and black keys together with IvoryEbony spacing.
- Oversized borders that spill over neighbouring cells, with z-order control.
- Art that spans several cells.
- Removing `dropDownBorderImageWhiteKey` / `BlackKey` (design decision D9: left untouched; the border and art features make them redundant in Note Art).
 