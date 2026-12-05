# Sprint 159 Iteration 2, Analysis 1: Role-specific whole-cell art

Answers the "Design Feasibility Request" in [159-it2-design.md](159-it2-design.md). Builds on [159-it1-round-4-implementation-report.md](159-it1-round-4-implementation-report.md).

No code was changed for this analysis. Nothing here was run in a browser; items that need a visual check are marked **(verify)**.

## 1. Short answer

Feasible, with a small, mechanical CSS change and no change to the saved song format.

- The art is chosen per role in the Stylesheet, in the existing "border" slot, as a class such as `noteBorderArtCeltic`. Only cells that carry the role's class show the art, which is what the Key Background selects cannot do.
- The art is a plain `background-image` stretched to the whole box (`100% 100%`). There is no slicing, so line art that flows from the edge into the center stays continuous. Any stretch distortion is uniform.
- The art is layered **under** the role's hatch, so the hatch obscures it. This needs each `.noteHatched*` rule to gain a second background layer (11 rules, one file).
- The cell's `background-color` stays under both. Art with transparent areas shows the role color.

## 2. Why the Key Background selects cannot do this

| Fact | Where |
|---|---|
| The Key Background selects set `--border-image-white-key` and `--border-image-black-key`. | [themeFunctions.js](../../../../themeFunctions.js#L401) |
| Those variables become `background-image` on every `td.note.noteWhiteKey` and `td.note.noteBlackKey`. | [infinite-neck.css](../../../../infinite-neck.css#L1845-L1869) |
| The key class is added to the `td` by pitch only (`.noteDb`, `.noteD`, ...). | [NoteTableController.js](../../../../NoteTableController.js#L1747-L1758) |
| The role name (`note1`) never reaches the page. The Stylesheet's resolved class string (for example `noteBlue3 noteHatched2 noteBorderArtCeltic`) is added to `.singleNote` and to `.namedNote` (with `NamedNoteActive`), not to the `td`. | [NoteTableController.js](../../../../NoteTableController.js#L1046-L1085), [NoteTableController.js](../../../../NoteTableController.js#L912) |

So the test painted the `td`, which every white or black cell has. Role-specific art has to be a class in the Stylesheet's string, which lands on the note elements.

Cell structure, for reference: `td.note` (theme padding) > `div.NoteDisplay` > `.namedNote`, `.tinyNote`, `.singleNote`, `.Fingering` ([NoteTableController.js](../../../../NoteTableController.js#L326-L372)). `.singleNote` is `display: none` until a note is placed. The baseline `.namedNote` has no role class, so it never shows art.

## 3. Design

### 3.1 Stylesheet side

- Art classes live in the existing Border slot and are named `noteBorderArt<Name>`. Because they start with `noteBorder`, `splitClass` and `joinClass` already carry them ([stylesheetPlan.js](../../../../templates/palette/stylesheetPlan.js#L91-L108)). No model, no song-format and no Jest-model change.
- Consequence: a role has art **or** a sliced border, not both. Whole-cell art replaces the border, which matches the intent. If a role ever needs both, art can become a fourth part (new prefix, new picker); that is additive and not needed now.
- Picker: add rows to `#borderPicker` ([palette.html](../../../../templates/palette/palette.html#L477)), one per image.
- The Iteration 1 rules `.singleNote[class*="noteBorder"]` and its `::after` also match `noteBorderArt*`, but are inert for them: no `--nb-src` and no width, so the border width is 0. The one visible effect is the square-corner rule when `--note-border-scale` is 1 (Note Art), which is wanted there. If a stricter separation is preferred, exclude art with `:not([class*="noteBorderArt"])` on those selectors.

### 3.2 The art class (no slicing)

```css
/* Must come BEFORE the .noteHatched* rules (see 3.3). */
.noteBorderArtCeltic {
    --art-img: url('img/celtic-background-green-full-fancy.png');
    background-image: var(--art-img);
    background-size: 100% 100%;
    background-repeat: no-repeat;
}
```

- One rule per image. No slice or width values to choose or measure.
- The picker thumbnail rule `.borderPickerCell` ([infinite-neck.css](../../../../infinite-neck.css#L1988)) already paints `var(--nb-src, none)`. Change it to `var(--nb-src, var(--art-img, none))` so art rows show a thumbnail. Because it also sets `background-size: contain`, it must come after the art rules.
- `url()` inside a custom property must be declared and used in the same stylesheet (as Iteration 1 already assumes), so keep the art rules in [infinite-neck.css](../../../../infinite-neck.css).

### 3.3 Layering under the hatch

Hatches set `background-image` on the same element ([infinite-neck.css](../../../../infinite-neck.css#L1778-L1820)). A second rule setting the same property would replace the hatch or be replaced by it, and a pseudo-element placed behind the cell's text would still paint above the element's own background and so would cover the hatch. The way to put art under the hatch is to make both layers of one declaration.

Each hatch rule gets the art as its second (lower) layer:

```css
.noteHatched2 {
    background-image:
        repeating-linear-gradient( 45deg, transparent, transparent 10px, brown 10px, brown 14px ),
        var(--art-img, none);
    background-size: 100% 100%;
    background-repeat: no-repeat;
}
```

- First layer paints on top, so the hatch obscures the art. The role's `background-color` stays under both.
- With no art, `--art-img` is unset, the second layer is `none`, and the cell looks as it does today. A gradient with `background-size: 100% 100%` fills the box exactly as `auto` does, so existing hatches are unchanged.
- Role with art only: the art rule in 3.2 applies. Role with art and hatch: the hatch rule's two-layer declaration applies. This depends on **source order**: art rules must precede hatch rules (equal specificity, later wins), otherwise art-only would override the hatch.
- Scope of the change: the 11 `.noteHatched*` rules, in one file. `.noteHatchedRootPink` uses the `background:` shorthand today; it must become `background-image` plus the two properties above. **(verify)** The shorthand also resets `background-color`; converting it may let the role color show where it did not before (used by `CycleOfColors` note1 and the Gradient sheet in [optionalSheets.js](../../../../templates/palette/optionalSheets.js#L100)).
- `.noteHatchedHalftoneTrippy` already uses `100% 100%` and `no-repeat`; it only gains the art layer.
- The hatch picker cells reuse these classes on popup cells, so they pick up the same change harmlessly.

### 3.4 Placement and size: where the art box is

The art fills the element that carries the class. For `.singleNote` that is the `td` content box, minus `singleNoteShrink` ([infinite-neck.css](../../../../infinite-neck.css#L1926-L1941)). The `td` content box is the cell minus `--note-padding`. The Note Art Theme sets padding and shrink to 0 ([themes.js](../../../../themes.js#L352)), so there the art covers the whole cell and the hatch covers the same area.

If hatches must be **inset** from the art (art bleeding past them to the cell edge), the art cannot share the hatch's element. It then goes on a parent (`.NoteDisplay` or the `td`), which is always painted below the child's hatch with no hatch-rule change. The parent does not carry the role class today, so this needs either a `:has()` rule that keys on the art class, or a change in [NoteTableController.js](../../../../NoteTableController.js) to copy the token onto the parent. That is a top-level file change and needs an explicit request. Decide whether the same-box placement is enough (section 7, question 1).

### 3.5 Gating

Iteration 1 hid borders in other Themes because the border width was 0 when `--note-border-scale` was 0. Plain background art has no such zero. It shows wherever a Stylesheet names it, in any Theme. That is acceptable: an explicit art choice should show. Note Art stays the recommended Theme because of its zero padding and spacing, but it is not required. Rounded corners (other Themes) clip the art, which is correct.

Per key color is available without new JS: the `td` carries the key class, so `.noteBlackKey .noteBorderArtCeltic { --art-img: url(...) }` swaps the image for black-key cells.

## 4. Issues and trade-offs

1. **Stretch distortion.** Cells vary in width (natural fret widths, narrow nut; [computeCellSizing](../../../../NoteTableController.js#L383-L433)) and are rarely the aspect ratio of the scan. The art is stretched uniformly to the cell, as requested. **(verify)** on the narrowest frets and the nut.
2. **Contrast.** The role color sets the label text color. Art and label can clash, and the palette editor cell shows only the class name, not the art. Art shows when notes are played.
3. **Art is hidden by an opaque hatch.** That is intended. A hatch with transparent regions shows the art through.
4. **Image weight.** One PNG is shared by every cell with that role, but it is rasterized into each cell's box. [celtic-background-green-full-fancy.png](../../../../img/celtic-background-green-full-fancy.png) is 475 x 473 and 464 KB. Reduce art to about twice its on-screen size before shipping. **(verify)** with a full table, and with several tables.
5. **Transparent-pixel color bleed.** Some PNGs (for example the G border) carry color in fully transparent pixels. Prefer indexed or cleaned PNGs.
6. **Neighbouring cells.** With zero padding and spacing, adjacent art cells show their edges side by side. Art that flows across several cells is a separate, later problem.
7. **Which cells show art.** Only `.singleNote` and `.namedNote` that carry the class. TinyNote, Bend, Fingering and highlight cells do not.
8. **Both lanes.** A cell with both SingleNote and NamedNote draws both. SingleNote (z-index 4) covers NamedNote (3) if the art is opaque.
9. **Opacity.** `singleNoteOpacity` is set on the SingleNote element ([NoteTableController.js](../../../../NoteTableController.js#L1047-L1050)), so it fades the art with the note.
10. **Key Background selects.** In Note Art they are `none`. They can still give non-role cells a base texture; if the art has transparent areas, that texture shows through the role art. The rows added to the Key Background selects for `sketchy-border` and `p-173-*` ([themes.html](../../../../templates/themes.html#L910-L990)) are not needed by this approach.
11. **Print.** Background images do not print unless the browser's "background graphics" option or `print-color-adjust: exact` applies. [print.css](../../../../print.css#L107) sets `print-color-adjust: exact` on one rule only. **(verify)** in print preview.
12. **Hatch rule rewrite.** The only existing visuals at risk are the 11 hatch rules, and `.noteHatchedRootPink` in particular (section 3.3). Existing Jest tests do not look at CSS.

## 5. UI acceptance checklist (to run after the first slice)

1. In Note Art, give `note1` an art class and no hatch: the art fills the cell and stretches uniformly; the label is readable.
2. Add a hatch to `note1`: the hatch lines sit over the art, and the art is visible between them.
3. Remove the art: hatches look exactly as before, in Note Art and in Default.
4. Check `noteHatchedRootPink` (CycleOfColors note1, Gradient sheet) before and after the rewrite.
5. Black-key and white-key cells with the same role show the same art; then add a per-key override and confirm it swaps.
6. Narrow frets and the nut: art is stretched but not repeated, tiled or cropped.
7. Place both a SingleNote and a NamedNote on one cell.
8. Pick the art row in the palette editor: thumbnail visible, `none` clears only the border/art slot.
9. TinyNote, Bend, Fingering and highlights are unchanged.
10. Rounded-corner Theme (Default): art is clipped by the rounding, no stray square corners.
11. Print preview.

## 6. Recommended first slice

1. Add one `noteBorderArt*` class for one existing image, placed before the hatch rules.
2. Convert the 11 hatch rules to the two-layer form, starting with `.noteHatched2`, and check `.noteHatchedRootPink` separately.
3. Add one `#borderPicker` row and the thumbnail rule change.
4. Run the checklist. Add per-key variants only if black and white cells need different art.

## 7. Questions for you

1. Hatches "inset from the cell size": does the inset come from `singleNoteShrink` and cell padding (which the same-box placement already reproduces if the art uses the same box), or must the art always reach the true cell edge while the hatch sits inside it (parent placement, section 3.4)?
2. Is it acceptable that a role has art or a sliced border, not both?
3. Which images are the first art candidates, and will they be reduced in size first?
4. Is art showing in any Theme (not only Note Art) acceptable?
5. May the `sketchy-border` and `p-173-*` rows in the Key Background selects be removed?
6. Is a change to the look of `.noteHatchedRootPink` acceptable if converting it from the `background:` shorthand shifts its background color?
