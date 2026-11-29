# Sprint 159 Iteration 1: Analysis 3

Note on the file name: the request said `158-it1-analysis-3.md`. This is sprint 159, so the file is `159-it1-analysis-3.md`. Rename it if 158 was intended.

Reviews [159-it1-design.md](_doco/design/sprints/159-note-art/159-it1-design.md) and [sprint-159.md](_doco/design/sprints/159-note-art/sprint-159.md) against the code and the actual `sketchy-border.png`.

## 1. Verdict

The six design decisions hold together and the plan is feasible. Checking the code turned up four things that change the plan, and two of them correct my own earlier answers:

1. **My two earlier answers disagreed on what the theme gate controls.** Answer 1 gated on a width. Answer 2's CSS read a theme-wide image from `--note-border-image`, which cannot work when each role picks its own image. The fix is below (section 4): the class carries the image and slice, and the theme carries only an on/off multiplier.
2. **My radius claim was wrong.** I said Wite-Out's `noteRadius: 0` handles corners. `.singleNote` and `.namedNote` use `--named-note-radius`, and `.singleNote` also hard-codes a `--singleNote-top-left-radius: 60%`. Wite-Out keeps `namedNoteRadius: 10%`. A square frame on a rounded fill would show gaps at the corners.
3. **"Touching borders" needs more than a frame at the note's edge.** The note divs sit inside `.NoteDisplay`, which sits inside the `td` padding, so neighbouring frames only touch if padding, cell spacing and shrink are all 0. This needs a dedicated theme (section 4.3).
4. **There is an existing shadow on played single notes.** `.singleNotePlayed` already draws a glow and a 1pt black ring. It is visible next to the frame (section 3.4).

`sketchy-border.png` is a good, simple exemplar: the measured slice is 6 px. It does not exercise the "fancy curved corners" risk (section 3.1).

## 2. The design decisions against the code

| # | Decision | Holds? | Notes |
|---|---|---|---|
| 1 | SingleNote and NamedNote only | Yes | The resolved class string also lands on `.tinyNote`, bend and fingering divs ([colorSingleNotes](NoteTableController.js#L1088)) and on the `td` for Pitch and Multi highlights. Selectors written as `.singleNote…` and `.namedNote…` ignore all of those, so there is no JS change. |
| 2 | CSS variable gate | Yes, corrected | See section 4.1 for the corrected form. |
| 3 | No matrix or editor previews | Yes | The matrix cells and editor cell are plain `td`s ([roleCell](colorFunctions.js#L257), [renderEditorCell](colorFunctions.js#L779)). Scoped selectors give them no border. The picker popup still needs its own thumbnails (section 4.4). |
| 4 | Zero-radius theme | Yes, corrected | The theme must set `namedNoteRadius` to 0 and the 60% top-left radius must be neutralised (section 4.2). |
| 5 | Source art keeps all four sides, 9-slice | Yes | Fits `border-image` with the default `stretch`. See section 3.1 for the exemplar measurements and section 4.5 for where the per-image width is stored. |
| 6 | Overlay on `::after`, 9-slice | Yes | `.namedNote` is already `position:absolute` ([L1872](infinite-neck.css#L1872)), `.singleNote` too ([L1916](infinite-neck.css#L1916)), and no `::before` or `::after` rule exists on either. This resolves the "is `.namedNote` positioned?" check from Answer 2. |

Design Team Discussion items:

- **Do not combine with `dropDownBorderImageWhiteKey` or `dropDownBorderImageBlackKey`.** Those paint a `background-image` on the `td` ([L1841](infinite-neck.css#L1841)). They are `none` in Wite-Out and in the proposed theme, so nothing conflicts. Leave them untouched this sprint. The misleading `--border-image-*` names belong in a later clean-up sprint.
- **Borders reaching the lines between cells.** Needs the theme settings in section 4.3. Spilling over neighbours is out of scope, but the design leaves a seam for it (section 6).
- **Hatch continues to work.** The color and hatch classes paint the element's own background. The frame is a separate `::after` box, so the two cannot override each other. This is the main reason to prefer the overlay over a `background-image`.

## 3. What the code and the image show

### 3.1 `img/sketchy-border.png`

Decoded and measured:

| Property | Value |
|---|---|
| Size | 200 × 126, RGBA |
| Artwork depth | Every opaque pixel is within 5 px of the nearest edge, so the frame is a 6 px band |
| Interior | Fully transparent (no opaque pixel beyond 6 px from an edge) |
| Color | Near-black, about `#1e1e1e` |
| Edges | Art touches all four outer edges, so adjacent cells can meet cleanly |

**Slice value: 6.** Because the artwork stays inside the 6 px band, the corners are only 6 × 6 px, so this exemplar has no curly corner ornaments. It validates the plumbing but not the "do not disrupt curled corners" requirement. A second test image with ornate corners would exercise that. Please supply one when available (decision D10).

### 3.2 How a note is built

`td.note` (padding `--note-padding`) contains `.NoteDisplay` (relative), which contains `.namedNote` (z 3) and `.singleNote` (z 4), both absolute ([buildFloatingNotes](NoteTableController.js#L358), [L1863](infinite-neck.css#L1863)). The frame is drawn at the `NoteDisplay` edge. For frames to meet the `td` lines:

- `--note-padding` must be 0 (the IvoryEbony dropdown already offers `0`).
- `--cell-spacing` must be 0 (offered).
- `--single-note-shrink` must be `0%` (offered). Theme default is 5%.

### 3.3 Where the class lands

- SingleNote: [colorSingleNotes](NoteTableController.js#L1088) adds the resolved class string to `.singleNote`.
- NamedNote: [styleNamedNote](NoteTableController.js#L907) adds it to `.namedNote`. Clearing uses `removeClass()` and re-adds `namedNote`, so a border class never lingers.
- Other consumers of the class string are safe. The Launchpad color mapper tokenizes and ignores unknown tokens ([midiColorMaps.js](templates/midi/midiColorMaps.js#L103)), and the radio-matching helpers just fail to match harmlessly.
- Nothing in the code validates tokens against a list, and `sanitizeCell` only restricts characters (`[A-Za-z0-9_ -]`), which `noteBorderSketchy` satisfies. The `noteBorder` prefix is unused anywhere.

### 3.4 Existing styles the frame will meet

- [`.singleNotePlayed`](infinite-neck.css#L2008) sets `box-shadow: 0 0 3pt 3pt var(--single-note-shadow-color), 0 0 0 1pt black`. In the new theme, set `singleNoteShadowColor: "transparent"` to remove the glow. The 1pt black ring remains outside the frame and should be judged visually (decision D6).
- A cell with both a SingleNote and a placed NamedNote draws two identical frames when shrink is 0. Harmless (slightly darker antialiasing). Accept it (D7).
- `rule()` in [themeFunctions.js](themeFunctions.js#L343) emits a value only if it is truthy, so theme values must be strings (`"1"`, not `1` or `0`).

## 4. Proposed design

### 4.1 CSS: class carries the art, theme carries the switch

One shared overlay rule, plus a few lines per image:

```css
/* per image: where it is and how many source pixels thick the band is */
.noteBorderSketchy { --nb-src: url('img/sketchy-border.png'); --nb-slice: 6; }

/* shared overlay: SingleNote and NamedNote only, drawn only when the theme enables it */
.singleNote[class*="noteBorder"]::after,
.namedNote[class*="noteBorder"]::after {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    box-sizing: border-box;
    border-style: solid;
    border-width: calc(var(--nb-slice) * 1px * var(--note-border-scale, 0));
    border-image: var(--nb-src) var(--nb-slice) / calc(var(--nb-slice) * 1px * var(--note-border-scale, 0)) stretch;
}
```

- `--note-border-scale` is a unitless multiplier set only by the theme. `0` or unset draws nothing, so the class is inert in every other theme. On-screen thickness is `slice × scale` px, so each image keeps its own source thickness.
- Everything lives in [infinite-neck.css](infinite-neck.css) so the relative `url()` in the custom property resolves against the same stylesheet as today's `--border-image-white-key`. Do not put the `url()` in `palette.css`.
- The side slices stretch (the default) and the corners keep their pixels, matching decision 5.

### 4.2 Corner radius (the corrected Answer 1 claim)

Gate the radius with the same variable so other themes keep rounded corners:

```css
.singleNote[class*="noteBorder"],
.namedNote[class*="noteBorder"] {
    border-radius: calc(var(--named-note-radius, 16%) * (1 - min(1, var(--note-border-scale, 0))));
    border-top-left-radius: calc(var(--singleNote-top-left-radius, 0%) * (1 - min(1, var(--note-border-scale, 0))));
}
```

Alternative (D5): make `noteBorder*` notes always square, in any theme. It is simpler but changes the look in themes where the frame is off.

### 4.3 New theme (not an edit of Wite-Out)

Add `NoteArt` ("Note Art"), a Wite-Out clone, in [themes.js](themes.js):

```
noteRadius "0", namedNoteRadius "0", notePadding "0", cellSpacing "0",
singleNoteShrink "0%", singleNoteShadowColor "transparent", noteBorderScale "1"
(white background / white keys / white shadows as Wite-Out)
```

Wite-Out should stay as is: songs and fixtures select it (for example `piano-listener-guitar-wite-out-fixture.json`), and zero padding would change every one of them.

Plumbing for the new theme key `noteBorderScale`: the same five places `borderImageWhiteKey` already appears in [themeFunctions.js](themeFunctions.js):

- the `rule("--note-border-scale", "noteBorderScale")` line in `theme()` (around [L398](themeFunctions.js#L398));
- the `TABLE_THEME_CSS_VARS` list ([L419](themeFunctions.js#L419)), so per-table themes work;
- optionally a "Note Border Scale" dropdown (`0, 0.5, 1, 1.5, 2, 3`) in [themes.html](templates/themes.html), with the three matching spots in `themeToControls`, `overwriteDefaultWithControlValue` and the options display (around [L169](themeFunctions.js#L169), [L247](themeFunctions.js#L247), [L569](themeFunctions.js#L569)).

The key survives theme edits without a control (it is carried by `origThemeOptions`), but the dropdown is what lets us tune the thickness while evaluating (D8).

### 4.4 Picker (mirrors the hatch picker)

- [palette.html](templates/palette/palette.html): static `#borderPicker` table next to `#hatchPicker` ([L437](templates/palette/palette.html#L437)) with one row per image (`<td colorClass="noteBorderSketchy" class="borderPickerCell noteBorderSketchy">sketchy-border</td>`) and a `none` row.
- Thumbnail: one generic rule in infinite-neck.css, `.borderPickerCell { background: var(--nb-src) center / contain no-repeat; }`, so a new image needs no thumbnail CSS. The cell's `noteBorder*` class does not trigger the overlay because the overlay is scoped to `.singleNote` and `.namedNote`.
- [palette.builder.js](templates/palette/palette.builder.js#L184): two delegated handlers copied from the hatch ones (`span.choose-border-picker`, `td.borderPickerCell`).
- [colorFunctions.js](colorFunctions.js#L795): a "border" button per `ssEditRow-*`, `showBorderPicker`, a `part: 'border'` options object and `borderPickerClicked`, and one more `addClass` in `renderEditorCell`. `genericPickerClicked` is already generic over `part`. The two existing show functions currently hide only each other, so all three must hide all pickers.

### 4.5 Editor model ([stylesheetPlan.js](templates/palette/stylesheetPlan.js#L92))

`splitClass` and `joinClass` get a third part, `border` (tokens starting `noteBorder`). `color` must exclude both prefixes, otherwise a border token would be treated as a color and the color picker's "none" would clear it. Touch points:

- `splitClass` and `joinClass`;
- `editorSetPart`, `editorClearRole` and `editorLoadEdits` (each builds `{color, hatch}`);
- the three returns in `visibleCell`.

Persistence needs no change: a cell is still one `colorClass` string such as `noteBorderSketchy noteHatched2 noteBlue3`.

The per-image band width is stored with the class (decision 5). A later picker control can edit it.

### 4.6 Files changed

| File | Change |
|---|---|
| [infinite-neck.css](infinite-neck.css) | `.noteBorderSketchy`, shared overlay rule, radius rule, `.borderPickerCell` |
| [templates/palette/stylesheetPlan.js](templates/palette/stylesheetPlan.js) | third part |
| [colorFunctions.js](colorFunctions.js) | button, picker functions, render |
| [templates/palette/palette.html](templates/palette/palette.html) | `#borderPicker` |
| [templates/palette/palette.builder.js](templates/palette/palette.builder.js) | 2 handlers |
| [themes.js](themes.js) | `NoteArt` theme |
| [themeFunctions.js](themeFunctions.js) | variable in `theme()` and `TABLE_THEME_CSS_VARS` (plus the optional control) |
| [templates/themes.html](templates/themes.html) | optional scale dropdown |
| [_tests/jest/stylesheet-plan.test.js](_tests/jest/stylesheet-plan.test.js) | split and join with border, `editorSetPart('border')` keeps color and hatch, clear removes all three, round-trip |

No song-format change, no new module, and no change to [NoteTableController.js](NoteTableController.js).

## 5. Acceptance checks

Jest (pure model only): the tests listed above. Run with `node --experimental-vm-modules node_modules/.bin/jest _tests/jest/ --verbose --runInBand`.

UI acceptance (manual):

1. Select the NoteArt theme, set scale 1. Pick `sketchy-border` for `note1` in a user stylesheet and save it.
2. Play note1 as SingleNote: the frame shows, with its color and hatch intact.
3. Place a NamedNote for the same role: the frame shows (D7).
4. Adjacent cells of the same role touch with no gap.
5. Switch to Default or Wite-Out: the same notes show no frame and keep their rounded corners (the gate works).
6. TinyNote, Bend, Fingering and Pitch/Multi highlights show no frame.
7. Change the scale to 2: the frame doubles in thickness, corners stay crisp.
8. Check the matrix and editor preview cells show no frame (decision 3).
9. Check the stray 1pt black ring (D6).
10. Hatch picker and color picker still work.

## 6. Out of scope, with the seams left for later

- **Oversize or gap.** The overlay uses `inset: 0`. Later: `inset: calc(-1 * var(--nb-oversize, 0px))`, or `border-image-outset`, per role. The `.singleNote` z-index (4) and its static positioning already allow it to paint over neighbours.
- **Picker controls for width.** The slice and scale are in custom properties, so a later picker can write them.
- **Recoloring the frame.** The color is baked into the PNG. A later mask approach could allow it.
- **Removing `dropDownBorderImage*Key` and renaming `--border-image-*`.** A clean-up sprint.

## 7. Decisions to approve

Recommended answer first in each row.

| # | Question | Recommendation | Alternative |
|---|---|---|---|
| D1 | File number | `159-it1-analysis-3.md` | Keep `158-…` |
| D2 | Theme | New `NoteArt` theme | Edit Wite-Out |
| D3 | Gate | Unitless `--note-border-scale`, thickness = slice × scale | An absolute px width variable |
| D4 | Where per-image slice is stored | In the CSS class (`--nb-src`, `--nb-slice`); adding an image is 2 CSS lines and one picker row | A JS registry that generates picker rows and CSS |
| D5 | Radius | Gated by the same variable (section 4.2) | Always square for `noteBorder*` notes |
| D6 | `.singleNotePlayed` shadow | Set `singleNoteShadowColor` to `transparent`, keep the 1pt ring, judge visually | Add a gated override or a new ring variable |
| D7 | SingleNote plus NamedNote on one cell | Both draw, accept the overlap | Border SingleNote only |
| D8 | Scale dropdown in the Themes UI | Include | Theme data only |
| D9 | `dropDownBorderImage*Key` | Leave untouched | Remove now (breaks the "no-legacy" rule only in spirit, but widens the sprint) |
| D10 | Second test image | Supply one with ornate corners when available | Proceed with `sketchy-border` only |

With D1 through D10 settled as recommended, coding can begin with the CSS, theme and picker work above.
