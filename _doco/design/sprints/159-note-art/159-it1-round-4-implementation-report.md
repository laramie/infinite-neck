# Sprint 159 Iteration 1 Round 4: Implementation Report

Implements the approved decisions D1 to D10 from [159-it1-analysis-3.md](159-it1-analysis-3.md) and the Round 4 notes in [159-it1-design.md](159-it1-design.md).

## Summary

A Stylesheet cell can now carry a third part, `border`, chosen from a new "border" picker next to "color" and "hatch" in the Palette editor. In the new "Note Art" Theme, a SingleNote or NamedNote whose role has a `noteBorder*` class draws that image as a 9-slice frame over the cell. Color and hatch are unaffected because the frame is a `::after` overlay.

**Not verified in a browser.** I have no way to render the app here. Jest (full suite, 98 suites, 1497 tests, plus the new tests) passes, but the CSS, the picker popup and the Theme behavior are untested visually. The acceptance checklist is in section 5.

## 1. What was built

| Area | Change |
|---|---|
| Editor model | [stylesheetPlan.js](templates/palette/stylesheetPlan.js): `splitClass` and `joinClass` carry a `border` part (tokens starting `noteBorder`); `color` now excludes both `noteHatched*` and `noteBorder*`. `editorSetPart`, `editorClearRole`, `editorLoadEdits` and `visibleCell` carry `border` through. Saved data is still one `colorClass` string, e.g. `noteBlue3 noteHatched2 noteBorderSketchy`; no song-format change. |
| Picker UI | [colorFunctions.js](colorFunctions.js): a "border" button per role row, `showBorderPicker`, `borderPickerClicked`; the three show functions now hide the other two pickers. [palette.html](templates/palette/palette.html): static `#borderPicker` with a row per image and a `none` row. [palette.builder.js](templates/palette/palette.builder.js): two delegated handlers. [palette.css](templates/palette/palette.css): popup sizing. |
| Frame CSS | [infinite-neck.css](infinite-neck.css): one rule per image, a shared overlay rule, a radius rule, and a thumbnail rule (section 2). |
| Theme | [themes.js](themes.js): new `NoteArt` theme (Wite-Out untouched) and `noteBorderScale: "0"` on `Default`. [themeFunctions.js](themeFunctions.js): `--note-border-scale` written by `theme()`, listed in `TABLE_THEME_CSS_VARS` (so per-table Themes work), read and written by the control mappers and the audit list. [themes.html](templates/themes.html): "Note Border Scale" dropdown, and a `transparent` option for the SingleNote shadow color so the NoteArt value shows in its control. |
| Tests | [stylesheet-plan.test.js](_tests/jest/stylesheet-plan.test.js): split and join with border, border edits keep color and hatch, border-only cell, load edits. [themeFunctions.test.js](_tests/jest/themeFunctions.test.js): only NoteArt enables borders and it closes the gaps; Wite-Out is unchanged. |

No change was needed in [NoteTableController.js](NoteTableController.js): the resolved class string already lands on `.singleNote` and `.namedNote`.

## 2. The CSS

```css
.noteBorderSketchy { --nb-src: url('img/sketchy-border.png');      --nb-slice: 6;   --nb-width: 6; }
.noteBorderP173G   { --nb-src: url('img/p-173-note-border-g.png'); --nb-slice: 113; --nb-width: 30; }
.noteBorderP173V   { --nb-src: url('img/p-173-note-border-v.png'); --nb-slice: 113; --nb-width: 30; }

.singleNote[class*="noteBorder"]::after, .namedNote[class*="noteBorder"]::after {
    content: ''; position: absolute; inset: 0; box-sizing: border-box; pointer-events: none;
    border-style: solid; border-color: transparent; border-width: var(--nb-px);
    border-image: var(--nb-src) var(--nb-slice) / var(--nb-px) stretch;
}
```

`--nb-px` is `--nb-width` (or `--nb-slice`) × 1px × `--note-border-scale`. The scale is unset or 0 everywhere except Note Art, so the classes are inert in every other Theme. The same switch removes the corner rounding on `.singleNote` and `.namedNote` that carry a border class, and restores it when the switch is off. These selectors never match TinyNote, Bend, Fingering, Pitch or Multi highlights, or the matrix and editor cells.

### Measured slices

I decoded the PNGs to choose the slice values:

| Image | Size | Slice (source px) | Notes |
|---|---|---|---|
| `sketchy-border.png` | 200 × 126 | 6 | Art is a 6 px band on every edge. Interior transparent. |
| `p-173-note-border-g.png` | 520 × 445 | 113 | Corner flourishes reach 112 px in from the corner. The straight sides are about 52 px thick. Two colors (black and gold), about 6.7k semi-transparent pixels and about 1k transparent pixels that still carry color values (the bleed you suspected). |
| `p-173-note-border-v.png` | 520 × 445 | 113 | Same geometry as G, black only, indexed PNG with transparency, no color bleed in transparent pixels. |
| `p-173-single-note.png` | 852 × 920 | not wired | Uneven corners; out of scope this Round as stated. |

### Deviation from D3: `--nb-width`

D3 said thickness = slice × scale. That works for the 6 px sketch but not for a 113 px slice: at scale 1 its corners would be 113 px, bigger than a note cell. One theme scale cannot suit both. I added an optional per-image `--nb-width` (on-screen px at scale 1). If an image omits it, thickness is slice × scale exactly as approved. The images above draw 6 px (sketch) and 30 px (ornate), so one scale value is reasonable for both. The 30 is a first guess to be tuned by eye.

## 3. The Note Art theme

`NoteArt` is a Wite-Out clone with `noteRadius`, `namedNoteRadius`, `notePadding` and `cellSpacing` set to 0, `singleNoteShrink` 0%, `singleNoteShadowColor` transparent, and `noteBorderScale` 1. Its padding of 0 follows the approved design so that frames of neighbouring notes can touch.

Your Round 4 note says IvoryEbony spacing is still needed to tell white keys from black keys. With padding 0 and white key colors in Note Art, both look the same. The "IvoryEbony spacing" control still works in this theme: raise it to see the keys, at the cost of gaps between frames. If you want a Note Art variant with a default gap, that is a one-line theme change.

## 4. Things I did not do, and seams left for them

- **Separate images for white and black keys.** Not built. The frame lives on the note, which sits inside `td.noteWhiteKey` or `td.noteBlackKey`, so a later rule such as `.noteBlackKey .noteBorderP173V { --nb-src: ... }` can swap the image without any JS or data change.
- **Width control in the picker popup.** The slice and width are CSS custom properties, so a later control can write them.
- **Oversizing or gapping.** Out of scope. The overlay uses `inset: 0`; a later per-role `--nb-outset` could change that.
- **`p-173-single-note.png`.** Not in the picker.
- **`dropDownBorderImage*Key`.** Untouched (D9).
- **A cell with both SingleNote and NamedNote.** Both draw (D7).
- **Editor and matrix previews.** None, per Design Decision 3. The editor cell label does show the border class name.

## 5. UI acceptance checklist (not yet run)

1. Choose the Note Art theme. Confirm Note Border Scale shows 1, and switching to Default resets it to 0.
2. In a user stylesheet, pick `sketchy-border` for `note1`, then `p-173-note-border-v` for `note2`, then `p-173-note-border-g` for `note3`. Check the popup thumbnails are visible and `none` clears only the border (color and hatch remain).
3. Play note1 as SingleNote: frame visible over the color, hatch still showing. Place a NamedNote for the same role: frame visible.
4. Check the corners of the ornate frames are not distorted, and that the sides stretch.
5. Adjacent cells of the same role: frames touch with no gap. Then raise IvoryEbony spacing and confirm the gap opens as expected.
6. Switch to Default or Wite-Out: no frames, corners rounded again.
7. TinyNote, Bend, Fingering, and Pitch or Multi highlights: no frame.
8. Scale 0.5, 2: thickness follows; corners stay crisp.
9. G image: look for a gold fringe in the transparent areas on a white and on a dark background.
10. The 1 pt black ring from `.singleNotePlayed` (D6): note whether it is distracting.
11. Open the palette with several role rows: the extra "border" column does not break the row layout.
12. Cells that are very small (the nut, or narrow frets): a 30 px frame may exceed the cell. See risks.

## 6. Risks to look at

- **Border wider than the cell.** `border-width` is set so the box matches the image width; if the note box is narrower than twice that, the pseudo-element can grow past the note. Only likely on very narrow cells with the ornate images. A fix would be clamping with `min()` against a size variable.
- **`min()` inside `calc()`** requires a current browser (Chrome and Firefox from 2020). The repo already uses `inset`-style modern CSS.
- **Relative `url()` in a custom property.** Declared and used in the same stylesheet at the site root, like the existing `--border-image-*` variables. If the CSS file is ever moved, the URLs move with it.
- **`[class*="noteBorder"]`** would also match any future class that merely contains that text on `.singleNote` or `.namedNote`.
- **Unrelated working-tree change.** The earlier `sketchy-border` option added to the White Key Background dropdown in [themes.html](templates/themes.html) is your edit and I left it as is.

## 7. Verification run

`node --experimental-vm-modules node_modules/.bin/jest _tests/jest/ --runInBand`: 98 suites, 1497 tests passed (before adding two Theme assertions, then re-run on the two touched suites: 69 passed).
