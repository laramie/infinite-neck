# Iteration 4

Iteration 4 was executed in the chat, so the conversation is documented here.  It tweaked some of the alignment issues, and ended with the "Theme: Named Note Radius" of 0 bug fixed, and the subscripts being inset by padding values in the classes.

# chat User request

Worked perfectly.   So the only issue we have is the next step, which we knew about but wanted to see in action before specifying.

Using the checkbox captions on the View page as shorthand for the placement, the "Right Subscript in Center" displays correctly.
However, the "Show MIDI Number" and the "Show Left Subscript" options today show these texts hard right, top and hard left, bottom within their subcontainer of `.NoteDisplay.NoteActive`.  We'd like to add a feature so that we can separately for NamedNote and SingleNote move this inset.  The idea is that even though these are whole images, visually they have borders that are heavy line art and centers that are either transparent or solid color, so we need to nudge the overlay text into the center appropriately.   Ideally, we'd like `left-padding, top-padding, right-padding, bottom-padding` similar to a single `padding` CSS rule.  This would be per-art-file or rule.  What is going to happen in  a later iteration is that we will make a "designer" that will be a pop-up dialog so we can specify the features of the art classes, including these padding values, and also font and color choices so the contrast works out.  But for now, we can have a class per art-file as  you have `.noteBorderArtCelticBlack`, so that the User selects nothing, and we design it on the back end.  And the color of the font for contrast is easy to set right now because we can still choose `color` on the palette and font color gets dragged in today.  Please advise on how best we can achieve this.

# Copilot Response

I'll confirm how the three text elements are positioned and measure the art's real border thickness, so the advice rests on numbers.  


The best approach is one set of per-art, per-lane padding variables that act as an inset box for all the overlay text. I checked this against the code and the image; I have not run it in a browser.

## Why the text sits hard in the corners

All three overlay texts are `position: absolute` and are placed relative to the note box (`.singleNote` or `.namedNote`):
- The MIDI number is `top:0; right:0` on `.midinumDisplay`. On `.midinumDisplayNamedNote` it is `top:0` and `right` is half of `--named-note-radius`.
- The left subscript, `.tinyscriptL`, is `left` of half `--named-note-radius` and `bottom: -0.5ex`.
- The right subscript, `.tinyscriptR`, is `right: --named-note-radius` and `bottom: -0.5ex`.
- Note Art sets the radius to 0, so there is no inset at all.

CSS `padding` on the note won't move them, because absolutely positioned children ignore their parent's padding. So the offsets have to be set on the children.

## Recommended design

1. **Four variables per art class.** In each art rule, add `--nb-pad-top`, `--nb-pad-right`, `--nb-pad-bottom` and `--nb-pad-left`. Four longhands are needed because CSS cannot split a `padding`-style shorthand variable.
2. **Per lane.** Set the defaults on the art class, which applies to both lanes. Override one lane with a compound selector such as `.namedNote.noteBorderArtCelticBlack { --nb-pad-top: … }`. This covers separate SingleNote and NamedNote values with no JS, and it still works after the later per-lane picker.
3. **Use percentages, not pixels.** The art is stretched to the cell, so its border is a fixed fraction of the cell and a pixel inset would drift on narrow frets. `top` and `bottom` are relative to the box height, and `left` and `right` to its width, so they track the stretch. (Padding percentages would not work here, because vertical `padding` is relative to width. That is another reason to use offsets.)
4. **One inset box.** Make the note's direct child `.CenterCell` the inset box, and let the subscripts position inside it:

```css
.singleNote[class*="noteBorderArt"] > .CenterCell,
.namedNote[class*="noteBorderArt"]  > .CenterCell {
    position: absolute;
    inset: var(--nb-pad-top, 0%) var(--nb-pad-right, 0%) var(--nb-pad-bottom, 0%) var(--nb-pad-left, 0%);
    width: auto; height: auto;          /* the base rule's 100% would override the inset */
}
.singleNote[class*="noteBorderArt"] > .midinumDisplay,
.namedNote[class*="noteBorderArt"]  > .midinumDisplayNamedNote {
    top: var(--nb-pad-top, 0%);
    right: var(--nb-pad-right, 0%);
}
```

- `.tinyscriptL` and `.tinyscriptR` sit inside `.CenterCell`, so they follow the inset automatically. For art cells you would also zero their radius term so it does not add to the inset.
- The `>` child selector keeps the inner `.CenterCell` that "Right Subscript in Center" creates unaffected.
- A side effect is that the centered letter then centers in the inner area, which is right for asymmetric art.
- Font color needs nothing new. It still comes from the palette `color` part.
- Plain notes and other Themes are untouched, because every rule is keyed on `noteBorderArt`.

Per-art values then look like this, with the designer popup later writing the same variables:

```css
.noteBorderArtCelticBlack { --nb-art: url(...); --nb-pad-top: 9%; --nb-pad-right: 9%; --nb-pad-bottom: 9%; --nb-pad-left: 9%; }
.namedNote.noteBorderArtCelticBlack { --nb-pad-top: 12%; }   /* per-lane override */
```

## Starting values

I measured celtic-background-black.png, which is 475 × 473:
- The straight line band is about 23 px thick, which is about 5% of each dimension.
- The corner flourishes reach in much further. The largest clear rectangle is about 29% from each edge.

Your texts live in the corners, so the right value lies between roughly 5% and 29%. I'd start at 9 to 10% and tune by eye. The white image is the same art, so it can share the values.

## Issues

- **Overflow in narrow cells.** A 10% inset on each side leaves about 80% of the width. On the narrowest frets and the nut the text may crowd. Font size is not part of this step, which fits the designer plan.
- **Two lanes drawn.** If both a SingleNote and a NamedNote are in one cell, both draw their art and text.
- **Clicks.** A positioned `.CenterCell` now overlaps the cell. It sits inside the note, so I don't expect click handling to change, but check that in the browser.
- **Top-level files.** The change is CSS only, in infinite-neck.css. No change to NoteTableController.js, the palette or the Theme.

## Questions before I code

1. Should the inset also apply to the right subscript and the centered letter, or only the MIDI number and left subscript? I recommend all of them, so the whole text block respects the art.
2. Are 9% on all sides a good first guess, or do you want different top and bottom values for the NamedNote?
3. Should I also write this up as `159-it3-analysis-2.md` before coding, as with the earlier rounds, or go straight to code?

# chat User request

We'll document from this chat afterwards, so don't worry about a write-up.  Please proceed to coding.  Please apply to all the text values that live in the cell so that they behave as they do today, but with the padding there.  Don't worry about crowding.  We chose the existing celtic art because it has wider borders and is more busy than we are likely to use.  We'll adjust each set of padding values for each art image file.  Thus, the 9% values are fine, since we'll be tweaking them for each case as we add real art files.

# Copilot Response

The text inset is coded in infinite-neck.css. I have not looked at it in a browser. The only editor error is the `FOOcolor` line that was already in the file.

**What it does**
- **Per-art values:** `.noteBorderArtCelticBlack` and `.noteBorderArtCelticWhite` each now set `--nb-pad-top`, `--nb-pad-right`, `--nb-pad-bottom` and `--nb-pad-left`, all 9%. Tune these per image as you add art.
- **Per-lane override:** add a compound rule such as `.namedNote.noteBorderArtCelticBlack { --nb-pad-top: 12%; }`. An example is in the CSS comment. An unset side means 0%.
- **The text inside the cell:**
  - `.CenterCell` is now positioned inside the note and inset by the four values.
  - The note letter and both subscripts live inside it, so they keep their current placement relative to it.
  - The MIDI number is a sibling of `.CenterCell`, so its `top` and `right` use the top and right values.
  - This applies to SingleNote and NamedNote.
- **Same gate as the art:** the inset only applies where the Theme sets `--note-border-scale` above 0. In other Themes the art is hidden and the text stays where it is today. The art's opacity rule now shares that gate.
- **Font color:** unchanged. It still comes from the palette `color` part.

I left `.tinyscriptL` and `.tinyscriptR` alone. They are positioned relative to the nearest positioned ancestor, which is now `.CenterCell`.

**Things to check in the browser**
- **MIDI number and left subscript:** they should sit about 9% in from the corner.
- **Right subscript:** it should not move apart from the inset.
- **"Right Subscript in Center":** the letter should stay centered in the inner area.
- **Clicking a cell:** it should still behave as before.
- **Black and white art:** both use the same 9% values.

Made changes.

# chat User request

Everything implemented in this iteration is working as expected.
However, we have seen an unwanted behavior already when evaluating Iteration 1.  We'd like to fix it now.  It is that the left subscript and right subscript not in the center actually appear over each other in the left-right centering of the cell (almost centered for both) when "Named Note Radius (inner)" is `0`, and appear center and left-justified correctly when "Named Note Radius (inner)" is `1%`.  So if we uncheck "Show Right Subscript in Center" we get both subscripts on top of each other.  If we check it, we get Right Subscript correctly centered horizontally and vertically, but Left Subscript appears correcly at its vertical spacing, but incorrectly centered horizontally.  Please proceed to fix if you can find the cause.

# Copilot response

I'll check how the radius value reaches the CSS, because the symptom looks like an invalid `calc()` when the value is a unitless `0`.  

The cause was the bare `0` in "Named Note Radius (inner)", and I've fixed it by giving the value a unit. The full Jest suite passes (100 suites, 1549 tests), but I have not looked at it in a browser.

**Cause.** The Theme writes the value into `--named-note-radius` exactly as chosen, so `0` produced `--named-note-radius: 0` with no unit. infinite-neck.css uses that variable to position the subscripts and the MIDI number:
- `.tinyscriptL` is `left: calc(var(--named-note-radius) * 0.5)`.
- `.tinyscriptR` is `right: calc(var(--named-note-radius))`.
- `.midinumDisplayNamedNote` is `right: calc(var(--named-note-radius) * 0.5)`.

With a bare `0`, `calc()` returns a plain number, not a length. `left` and `right` reject it and fall back to `auto`. An absolutely positioned child with `auto` offsets sits where it would be as the only item in its flex container. `.CenterCell` centers its content, so both subscripts landed in the middle, one on top of the other.

That matches what you saw:
- **`1%`:** the calc is a valid length, so the left and right subscripts are placed correctly.
- **Right subscript in center checked:** the right subscript is a normal flex item and centers. The left one still has `left: auto`, so it stays near the middle.
- **Vertical position:** it was always right, because `bottom: -0.5ex` has a unit.

**Fix.**
- themes.html: the Named Note Radius option `0` is now `0%`.
- themes.js: the Note Art Theme's `namedNoteRadius` is now `"0%"`, with a comment saying why.
- themeFunctions.test.js: `namedNoteRadius` is expected to be `0%`. The other three Note Art values stay `0`.

Only `namedNoteRadius` needs the unit. `noteRadius`, `notePadding` and `cellSpacing` are used in places where a bare `0` is valid.

The same bare-zero problem would also have broken the piano rules in piano-skeuomorphic.css, which multiply this variable inside `border-radius`. A unit fixes those too.

**Things to know:**
- A Theme already saved with a bare `0` still has the problem. It would also log a "not in select" warning when loaded. Re-pick the radius, or change the saved value to `0%`.
- Pick Note Art, then Named Note Radius `0%`, and check that the Left and Right subscripts sit at their corners, with and without "Show Right Subscript in Center".

Made changes.

-------

