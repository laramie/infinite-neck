# Iteration 1 Design

## Conversation about feasibility and direction

### Prompt 1

What would it take to make cell borders be per-note.  Most valuable would be just for singleNote.  So just like `ssEditRow-1` can add classes, colors, hatches to `note1` in the palette customize view, with `choose-color-picker` and `choose-hatch-picker`, we'd like to have the ability to choose a border just like `dropDownBorderImageWhiteKey` in that palette customize row.
Ideally it would work for any note1, but if it worked for SingleNote and NamedNote (or all notes) that would be simpler.  This is informational only, we'd like to see how feasible it is, and how extensive the changes are.  In theory, it seems it would be available for all notes, e.g. noteScale, noteChord, notePassing, note1, note2... etc.  But our main goal is note1..note12.  If it is easier to make it be for all note types in that palette customize, then that is better.  Also, to eliminate any conflicts with other classes that set borders, we'd think the best would be to base this on requiring using a Theme such as "Wite-Out" or even a special Theme that was more stripped-out than "Wite-Out".

### Copilot Response 1

I'll look at how the palette customize view and the existing border dropdown work.  

This is feasible and small. The `noteBorder` prefix is unused, so it won't collide with anything. I made no changes.

## What the code does today

- **`dropDownBorderImageWhiteKey` isn't a CSS border.** It sets `--border-image-white-key`, which infinite-neck.css applies as `background-image` on `td.note.noteWhiteKey`. It is a theme-wide, per-key-color background, not per-note.
- **A stylesheet cell is just a `colorClass` string.** The editor splits it into `color` and `hatch` by the `noteHatched` prefix (stylesheetPlan.js). The row for each role is built in colorFunctions.js, so every role (`note1..12`, `noteScale`, `noteChord`, `notePassing`, and so on) already gets an `ssEditRow-*`.
- **The resolved class string lands on the inner div, not the `td`.** NoteTableController.js adds it to `.singleNote`, and `styleNamedNote` adds it to `.namedNote`. Pitch and Multi highlights are the exception, because they use the `td`.
- **Saving, loading and lookups need no change.** The string is just space-separated tokens, and `getAllRegisteredColorClasses` removes the whole string.
- **An image per note already works through the hatch part.** `.noteHatchedHalftoneTrippy` in infinite-neck.css does this today. The hatch picker in palette.html is static, so a new hatch only needs a CSS class and a picker cell.

## Plan: a third "border" part

I'd use a class prefix `noteBorder*` and a `border` picker that mirrors `color` and `hatch`. It covers all roles, since the editor is already generic over them.

| File | Change |
|---|---|
| stylesheetPlan.js | Add `border` to `splitClass` and `joinClass`. The `{color, hatch}` objects built in `editorSetPart`, `editorClearRole`, `editorLoadEdits` and the three returns in `visibleCell` need a `border` field. Roughly 8 small edits. |
| stylesheet-plan.test.js | Cover the split and join, the edit state, and that an old two-part cell round-trips. |
| colorFunctions.js | Add a `border` button in `buildUserColorsEditor`, plus `showBorderPicker`, `optionsBorderPicker` and `borderPickerClicked`, and one more `addClass` in `renderEditorCell`. These copy the hatch versions. |
| palette.html, palette.css, palette.builder.js | Add a static `#borderPicker` table, a style rule, and two delegated handlers (`span.choose-border-picker`, `td.borderPickerCell`). |
| infinite-neck.css | Add the `.noteBorder*` classes. |

## Keeping it away from other border rules

CSS selectors can limit this to `SingleNote` and `NamedNote` with no JavaScript change:

```css
.singleNote.noteBorderSketchy, .namedNote.noteBorderSketchy { ... }
```

Tiny, bend and fingering notes ignore it, and the highlight `td`s stay untouched. That matches your main goal. Putting the class on a `td` would be the part that conflicts with `td.note`, `border-spacing` and the highlight outlines.

For the Theme restriction, themes today only write CSS variables to `:root`, with no theme class on `body`. Two options:

1. **A CSS variable gate (recommended).** Add something like `--note-border-width` with a default of `0`. Wite-Out, or a new stripped-down theme, sets it to a real value. The `noteBorder*` classes use `border: var(--note-border-width, 0) ...`, so they do nothing in other themes. The per-table inline theme override list (`TABLE_THEME_CSS_VARS` in themeFunctions.js) already carries such variables, so per-table themes work too. This touches themes.js, themeFunctions.js (the `rule(...)` list and the table list), and optionally themes.html.
2. **A `body` theme class.** `theme()` would add a class such as `theme-WiteOut`, and the CSS would be scoped to it. This is more explicit, but it needs new theme-apply code.

## Risks and open questions

- **`sketchy-border.png`** (your new image) is a border frame. It needs either `border-image` with a slice and width, or `background-size: 100% 100%` with a transparent center. The `.singleNote` div is `position:absolute` with a calc'd width, so use `box-sizing: border-box` or an inset approach. This needs a visual check.
- **Look and Stylesheets matrix previews.** The matrix cells (colorFunctions.js) and the editor preview are plain `td`s. Without a duplicate unscoped preview rule, they won't show the border. This is cosmetic.
- **Radius.** `.singleNote` uses `--singleNote-top-left-radius: 60%`, so a border may look odd on the rounded corner in some themes. Wite-Out sets `noteRadius: 0`, which helps.
- **Jest.** All of the logic is in the pure stylesheetPlan.js, so Jest covers it. The CSS and the picker are UI-acceptance only.

Overall this is about 6 files plus the test. No persistence or song-format change is needed. The riskiest part is the CSS, because of the border-image slicing and the theme gating.

Do you want the gate as a CSS variable (option 1) or a `body` theme class (option 2)? Should the first pass include `borderImage` frames like `sketchy-border`, or only solid, dashed and double borders?

### Prompt 2

Is there a difference between treating it as a border, or treating it as a background image?  Given that we already do background images (is dropDownBorderImageWhiteKey an image or a border?), which is the better, cleaner, or more efficient strategy that steps on the fewest other styles?

### Copilot Response 2

Searched for regex `(singleNote|namedNote|NamedNoteActive|NoteDisplay)[^{]*::?(before|after)` (`**/*.css`), no results

Searched for regex `^\.namedNote|^\.NamedNoteActive|overflow` (`**/infinite-neck.css`), 13 results

`dropDownBorderImageWhiteKey` is a background image. Its label in the UI is "White Key Background", and it feeds `--border-image-white-key`. infinite-neck.css applies that as `background-image` on `td.note.noteWhiteKey`, with `no-repeat` and `100% 100%`. It never uses CSS `border-image`. Only the variable name says "border".

## The three ways to draw a frame

| | Real CSS `border` / `border-image` | `background-image` on the cell's own element | `background-image` on a `::after` overlay |
|---|---|---|---|
| Collides with existing styles | High | High | Low |
| Distortion in non-square cells | Low with `border-image` slicing | High, because `100% 100%` stretches the frame | High unless `border-image` is used on the overlay |
| Layout effects | Changes box size | None | None |

- **Real border or `border-image`.**
  - It takes layout space, so it fights the `calc()` width and height and the `--single-note-shrink` math on `.singleNote`.
  - `border-image` ignores `border-radius`.
  - The stylesheet already sets `border:` in dozens of places, including highlight and debug rules.
  - Highlights already use `outline` and `box-shadow`, so those two are off the table too.
  - Its one advantage is that 9-slice keeps the line thickness constant in non-square cells.
- **Background image on the cell's own element.**
  - It reuses the proven `.noteHatchedHalftoneTrippy` pattern, with no layout impact.
  - But an element has only one `background-image`, and the hatch classes (`.noteHatched1` through `.noteHatched8`) use that slot for their gradients.
  - A border class and a hatch class on the same cell would silently override each other, depending on CSS order. That is the main collision.
  - Stacking both as multiple backgrounds would need generated CSS variables, which is messy.
  - `background-size: 100% 100%` also stretches a hand-drawn frame like `sketchy-border.png`, so line weight varies with cell shape.
- **Overlay on a `::after`.** This is the cleanest option.
  - The element's own background (color plus hatch) stays untouched, so there is no collision with hatches.
  - It draws above the fill, with `position:absolute; inset:0; pointer-events:none; background:url(...) / 100% 100% no-repeat`, or `border-image` if line weight must stay constant.
  - It adds no layout change and doesn't touch `border`, `outline` or `box-shadow`.
  - Radius clipping isn't a concern, because the frame is a separate box.
  - No existing rule targets `::before` or `::after` on `.singleNote`, `.namedNote` or `.NoteDisplay`. `.singleNote` is already `position:absolute` and `.NoteDisplay` is `position:relative`, so the overlay anchors correctly.

## Recommendation

Use the overlay, as a `noteBorder*` class on `.singleNote` and `.namedNote`:

```css
.singleNote.noteBorderSketchy::after,
.namedNote.noteBorderSketchy::after {
    content: '';
    position: absolute; inset: 0; pointer-events: none;
    background: var(--note-border-image, none) no-repeat 0 0 / 100% 100%;
}
```

- **Gating:** the class would be defined only when a theme sets a variable such as `--note-border-image`. Wite-Out, or a new stripped-down theme, would set it. Other themes would leave it at `none`, so the class does nothing there.
- **Efficiency:** the cost is one pseudo-box, and only on cells that carry the class. The stored data is still just a class token in `colorClass`.
- **Fit with the earlier plan:** the work is the same as the third "border" part described before. Only the CSS rules change.

## To check before building

- **`.namedNote` positioning.** Confirm `.namedNote` at infinite-neck.css is positioned, or add `position: relative` for it. `.NoteDisplay` already is.
- **Frame image transparency.** Confirm sketchy-border.png has a transparent center. The file header suggests it isn't square, so I'd test `100% 100%` against 9-slice `border-image` on it.
- **Clipping.** Check that no ancestor has `overflow:hidden` that would clip the overlay.

Should the first pass use stretch (`100% 100%`) or 9-slice for `sketchy-border`?

----

### Design Team Decisions

At this point we have enough to go on to make some decisions.

1) We do not want this feature for TinyNote, Bend, Fingerings, Pitch Highlight, or Multi Highlight.  We are only considering it for SingleNote and NamedNote.

2) "A CSS variable gate (recommended)". Accept the recommendation. 

3) "Look and Stylesheets matrix previews".  We don't need these.  Thus, the new borders would only apply in live instruments.

4) "Radius". We can accept that a Theme that supports note borders would have zero radius.  The use-case is screen or print of the pattern of a chord, mostly without the Instrument chrome or the UI of infinite-neck.  This would mostly create an image like a picture that can be seen onscreen or in print, where the image is just the collection of notes in question, with perhaps a special Instrument border, and perhaps thin gridlines such as `Snow`.  By seeing the SingleNote pattern of a dominant 7th chord in P4, for example, the User can see a pretty picture of the shape this makes, in color, with adjacent notes touching borders, and other notes separated by whitespace.  This becomes a memorable graphic representation of the chord that the User then starts to associate with holding a hand-position to finger that chord on the neck of a real instrument.  A print-out would need either no Instrument border, or just the Instrument border, but would need no title, Instrument Caption, etc.

5) Source Image format.  In general, we will want the border image source to have all four sides contained, because most of the source art has fancy, curved, line-drawing connections from the sides around the corners, and the sides themselves will be line art that makes sense as a unit.  So stretching the side slices will scale well, but changing the repeats of a side or disrupting the corners will go badly.  We will know the pixels of border width for each image that must be preserved.  We will eventually want control over this, either by storing it or associating it with the spec of each image, or by having a control in the editor/picker popup.  If we must standardize on a border width of the source image, that is also feasible.  `sketch-border.png` was designed in excalidraw with a transparent center, and its line art is cohesive running around the entire border.  This is our test exemplar for this sprint.

6) "Use the overlay, as a noteBorder* class on .singleNote and .namedNote". Recommendation accepted.  We think this means we want the 9-way slice.

### Design Team Discussion

Some things we have to check about the design.
- We will not use either `dropDownBorderImageWhiteKey` or `dropDownBorderImageBlackKey` simultaneously with the current feature.  The current feature replaces or obviates these.
- We need to ensure that the border created by the current feature can go right up to the lines between the TD cells. In fact, we'd like to be able to oversize the borders so they can "spill" over the adjacent cells for a predominant note like the note1 where we want to visually show that it is the anchor or most important note, even covering adjacent notes by adjusting z-order.
- We will continue to use hatch, so the choice must allow hatch as background to continue.

# Iteration 1 Round 4

Round 3 being complete with Copilot's response [159-it1-analysis-3.md](159-it1-analysis-3.md), this is Round 4.

Please write `159-it1-round-4-implementation-report.md` when you are done.

Correct filenames are 159 to match the sprint.  158 was a typo.

We have added to the set of border images: 
```
<option value="url('img/sketchy-border.png')">sketchy-border</option>
<option value="url('img/p-173-single-note.png')">p-173-single-note</option>
<option value="url('img/p-173-note-border-g.png')">p-173-note-border-g</option>
<option value="url('img/p-173-note-border-v.png')">p-173-note-border-v</option>
```

p-173-single-note.png is an interesting border in that it has more line art in its upper left corner, so matches a SingleNote that does have a radius on that corner.  It would thus have an uneven set of slices, and does not need to be supported in this Round.  It is for information.  It tests OK with use in `dropDownBorderImageWhiteKey`.

p-173-note-border-g.png is a two-color border that matches the analysis request for a rectangular border that has complicated corners. It may have gold bleed into the transparent background.

p-173-note-border-v.png is the same line art as p-173-note-border-g.png but in one color, and no bleed into the transparent background that we can see.  This would be the best case for the requested image in D10.

Note that we continue to use IvoryEbony spacing in our testing, because without that, we can't tell black keys from white keys visually.  For background images, we generally use two images, e.g. `celtic-background-white.png` *and* `celtic-background-black.png`.  We aren't sure with the current feature of line art borders whether we will want both a space for IvoryEbony coloring and dual border images matched for black and white notes.  Without looking at the results yet, we predict we will want both features eventually. 

## Decisions approved

Recommended answers first in each row are ACCEPTED. D10 images are provided above.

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

Please proceed to approved coding.