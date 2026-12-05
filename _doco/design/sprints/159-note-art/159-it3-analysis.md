# Sprint 159 Iteration 3, Analysis: whole-image art in the border picker

Responds to [159-it3-design.md](159-it3-design.md). Builds on [159-it1-round-4-implementation-report.md](159-it1-round-4-implementation-report.md). The earlier, larger proposal in [159-it2-analysis-1.md](159-it2-analysis-1.md) is superseded by this smaller scope.

**Nothing has been changed. This is a sketch for approval.** Nothing was run in a browser; items needing a visual check are marked **(verify)**.

## 1. Scope

- Two more rows in the border picker: `img/celtic-background-black.png` and `img/celtic-background-white.png`.
- Each draws as one image stretched uniformly to the same area the Iteration 1 border covers (the SingleNote or NamedNote box). No slicing.
- Art is a replacement for a border. A role picks one or the other, which the existing single "border" slot already enforces.
- No hatch interaction work, no change to the `td`, no new Stylesheet part, no song-format change.
- IvoryEbony spacing keeps working because the art covers the same box as today's borders.

Out of scope (heads-up noted): the SingleNote / NamedNote checkbox and the extra palette column.

## 2. What the two images are

Measured from the files:

| Image | Size | Format | Fully transparent pixels | Center third |
|---|---|---|---|---|
| [celtic-background-black.png](../../../../img/celtic-background-black.png) | 475 x 473 | RGBA | 22.6% | 100% transparent |
| [celtic-background-white.png](../../../../img/celtic-background-white.png) | 475 x 473 | RGBA | 22.6% | 100% transparent |

So these are frames with an empty middle. Stretched to a cell, the role color (the element's `background-color`) shows through the middle, which is what you want for a role. The white version is invisible on a white popup, see section 5.

## 3. The approach

Reuse the Iteration 1 mechanism: a `noteBorder*` class on the note element and a `::after` overlay, but draw the image as a **plain background** instead of a `border-image`.

Why this fits with the least change:

- The class starts with `noteBorder`, so `splitClass` / `joinClass` in [stylesheetPlan.js](../../../../templates/palette/stylesheetPlan.js#L91-L108) already put it in the border slot. No JS in the editor model changes.
- The class lands on `.singleNote` and `.namedNote` exactly as the existing border classes do ([NoteTableController.js](../../../../NoteTableController.js#L912), [NoteTableController.js](../../../../NoteTableController.js#L1046-L1085)).
- Naming art classes `noteBorderArt*` lets CSS tell art from a sliced border without any new JS.

## 4. Code sketch

### 4.1 [infinite-neck.css](../../../../infinite-neck.css#L1944-L1993) (the only logic change)

Add, after the three existing `.noteBorder*` image rules:

```css
/* Whole-image art: replaces the border. One stretched image, no slicing. */
.noteBorderArtCelticBlack { --nb-art: url('img/celtic-background-black.png'); }
.noteBorderArtCelticWhite { --nb-art: url('img/celtic-background-white.png'); }

.singleNote[class*="noteBorderArt"]::after,
.namedNote[class*="noteBorderArt"]::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;                       /* above the cell's own color, below the note name */
    pointer-events: none;
    border-radius: inherit;            /* same box, so rounded Themes clip the art identically */
    background: var(--nb-art) no-repeat center / 100% 100%;
    opacity: min(1, calc(var(--note-border-scale, 0) * 1000));   /* 0 in Themes that do not enable it */
}
```

Change the three existing sliced-border selectors so they skip art. They would otherwise also match, and are only harmless today by accident (no `--nb-src`):

```css
/* was: .singleNote[class*="noteBorder"] ... */
.singleNote[class*="noteBorder"]:not([class*="noteBorderArt"]),
.namedNote[class*="noteBorder"]:not([class*="noteBorderArt"]) { --nb-px: ...; }
/* and the same :not() on the ::after rule that draws border-image */
```

Leave the two rounded-corner rules (`.singleNote[class*="noteBorder"]`, `.namedNote[class*="noteBorder"]`) as they are. They match art too, so in Note Art the square corners the art needs come for free, and in other Themes the rounding stays.

Update the picker thumbnail rule so art rows show an image:

```css
.borderPickerCell {
    background-image: var(--nb-src, var(--nb-art, none));
    /* existing no-repeat / center / contain unchanged */
}
```

Update the Sprint 159 comment block above these rules to say "a `noteBorderArt*` class is a whole-image replacement" and that it is also gated by `--note-border-scale`.

### 4.2 [palette.html](../../../../templates/palette/palette.html#L477-L489)

Two rows before the `none` row:

```html
<tr><td colorClass="noteBorderArtCelticBlack" class="borderPickerCell noteBorderArtCelticBlack">celtic black (art)</td></tr>
<tr><td colorClass="noteBorderArtCelticWhite" class="borderPickerCell noteBorderArtCelticWhite">celtic white (art)</td></tr>
```

### 4.3 [palette.css](../../../../templates/palette/palette.css#L339)

One rule so the white image is visible in the popup:

```css
.borderPickerCell[class*="noteBorderArt"] { background-color: #888; }
```

### 4.4 Tests (Jest, non-browser, per repo practice)

In [stylesheet-plan.test.js](../../../../_tests/jest/stylesheet-plan.test.js#L336): add a case that `noteBorderArtCelticBlack` splits into the `border` part, joins back, and that a border pick replaces an art pick (and the reverse) while color and hatch are kept. No new modules.

### 4.5 Files not touched

[stylesheetPlan.js](../../../../templates/palette/stylesheetPlan.js), [colorFunctions.js](../../../../colorFunctions.js), [palette.builder.js](../../../../templates/palette/palette.builder.js), [themes.js](../../../../themes.js), [themeFunctions.js](../../../../themeFunctions.js), [NoteTableController.js](../../../../NoteTableController.js). The picker, the editor model and the Theme scale are reused as they are.

## 5. Design points and trade-offs

1. **Gating by the Theme scale.** The sketch hides art unless `--note-border-scale` is above 0, so only Note Art shows it, the same as Iteration 1 borders. The `* 1000` makes any positive scale count as fully on (art does not scale). See question 1.
2. **Art is under the label, borders are over it.** Iteration 1 borders only paint at the edges, so over-the-text was harmless. Whole art covers the cell, so it must go behind the label: `z-index: -1` on the `::after` puts it above the element's own background and below the text. This works because `.singleNote` (z-index 4) and `.namedNote` (z-index 3) are stacking contexts ([infinite-neck.css](../../../../infinite-neck.css#L1859), [infinite-neck.css](../../../../infinite-neck.css#L1926)). **(verify)** the label and the `tinyscriptL` / `tinyscriptR` sub-labels stay visible and clickable.
3. **Hatches.** Because the art sits above the element's own background, it hides the role's hatch where it is opaque. That matches "art excludes hatches". The role color and hatch show through the transparent middle of these two images, so hatch plus art still looks like a hatch inside a frame. No rule changes.
4. **Stretch.** `background-size: 100% 100%` stretches the 475 x 473 image to the cell, including narrow frets and the nut. The line art is distorted uniformly, as requested. **(verify)** on the narrowest frets.
5. **Rounded Themes.** If the gate is lifted (question 1), `border-radius: inherit` clips the art to the cell's rounding.
6. **Both lanes.** A cell with both a SingleNote and a NamedNote draws art for each. The SingleNote art (z 4) covers the NamedNote art (z 3). Separate choices for the two lanes are the coming iteration.
7. **Image weight.** Both PNGs are 475 x 473 and are rasterized into every cell with the role. **(verify)** with a full table.
8. **Popup thumbnails.** `contain` keeps the aspect ratio, so the thumbnail is not stretched. The gray backdrop makes the white image visible.
9. **No-op elsewhere.** TinyNote, Bend, Fingering, Pitch/Multi highlights and matrix cells never match these selectors. Default and every other Theme draw no art (with the gate).
10. **Key Background selects** remain `none` in Note Art and are unaffected. The earlier rows added to them for `sketchy-border` and `p-173-*` ([themes.html](../../../../templates/themes.html#L910-L990)) are independent of this work.

## 6. Acceptance checklist (UI, after approval)

1. Note Art Theme, a stylesheet with `note1` = `celtic black (art)`: placing a `note1` SingleNote shows the frame stretched to the full note box; the label is readable and on top.
2. Same for NamedNote, and for `celtic white (art)`.
3. A role with color and a hatch: the frame, over the hatch, with the hatch visible through the middle.
4. Change `none`: only the art goes away, color and hatch remain. Choose `sketchy-border` after art: art is replaced by the sliced border, and the reverse.
5. Raise IvoryEbony spacing: frames separate as the Iteration 1 borders do.
6. Narrow frets and the nut: stretched, not tiled or cropped.
7. Switch to Default or Wite-Out: no art, corners rounded again.
8. Border popup: both art rows show a visible thumbnail, including the white one.
9. TinyNote, Bend, Fingering, highlights: no art.
10. Full-size table, several tables: no visible slowdown.

## 7. Questions before coding

1. **Gating.** Should art show only in Themes that enable `--note-border-scale` (Note Art), as sketched? Or show in any Theme when a Stylesheet names it (drop the `opacity` line)?
2. **Layering.** Is "art behind the note name" what you want, or should it be over it as the borders are? These two images have empty middles, so either looks the same for them. It matters for later, opaque art.
3. **Class names.** Are `noteBorderArtCelticBlack` and `noteBorderArtCelticWhite` acceptable? The `noteBorder` prefix is required so the editor treats them as the border slot, and `Art` is what the CSS keys on. They become saved names in songs once used.
4. **Picker labels.** "celtic black (art)" / "celtic white (art)" are the proposed labels. Anything else?
5. **Rounded corners with the gate off.** Is `border-radius: inherit` on the art the right behavior, or should art always be square?
6. **Thumbnail backdrop.** Is a gray (`#888`) backdrop on art rows acceptable, or should the popup background change?
7. **Tests.** The sketch only adds a `splitClass` / `joinClass` case, since CSS and the picker are browser-only and are covered by the UI checklist. Is that enough?
