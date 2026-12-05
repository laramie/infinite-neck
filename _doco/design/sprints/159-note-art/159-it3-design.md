# sprint-159 Iteration 3

New design choices for Iteration 1.

Iteration 1 continues to work.  

Iteration 2 design requests are being simplified. But none of the code was implemented, so no implementation is rolled back.

## Iteration 3 Design Choices

We'd like to have a small implementation that:
- simply adds the ability to have image art replace the border image option, with no slicing. 
- we can test with the whole image art being `img/celtic-background-black.png`.
- we don't need to affect the entire td.
- we don't need to worry about hatches.  Art excludes hatches and is a replacement option by the User.
- The existing mechanism of adjusting IvoryEbony spacing in the Theme is currently compatible, because we are just talking about the same area covered as the noteBorder rules.

Once we have this working, we'll work to design a checkbox to toggle, and an extra column in the palette customize table to carry, separate choices for SingleNote and NamedNote roles.  That is a coming iteration and is out of scope for this iteration but we wanted to give a heads-up.

So effectively, please add to the border picker as proposed, using `img/celtic-background-black.png` and `img/celtic-background-white.png` as two more rows.  But make it so that they can stretch to match the cell uniformly, and not with slicing.

Please sketch the code changes and ask any questions in `159-it3-analysis.md` before we approve coding.

## Iteration 3 Coding Approval


Coding for Iteration 3 is APPROVED.

Here are the questions answered: 

1. **Gating.** Should art show only in Themes that enable `--note-border-scale` (Note Art), as sketched? Or show in any Theme when a Stylesheet names it (drop the `opacity` line)?

- ANSWER: Yes "only in Themes that enable `--note-border-scale` (Note Art)"

2. **Layering.** Is "art behind the note name" what you want, or should it be over it as the borders are? These two images have empty middles, so either looks the same for them. It matters for later, opaque art.

- ANSWER: Yes, "art behind the note name".

3. **Class names.** Are `noteBorderArtCelticBlack` and `noteBorderArtCelticWhite` acceptable? The `noteBorder` prefix is required so the editor treats them as the border slot, and `Art` is what the CSS keys on. They become saved names in songs once used.

- ANSWER: Yes.

4. **Picker labels.** "celtic black (art)" / "celtic white (art)" are the proposed labels. Anything else?

- ANSWER: Yes.  We'll test with these two.

5. **Rounded corners with the gate off.** Is `border-radius: inherit` on the art the right behavior, or should art always be square?

- ANSWER: inherit is fine.

6. **Thumbnail backdrop.** Is a gray (`#888`) backdrop on art rows acceptable, or should the popup background change?

- ANSWER: Yes.

7. **Tests.** The sketch only adds a `splitClass` / `joinClass` case, since CSS and the picker are browser-only and are covered by the UI checklist. Is that enough?

- ANSWER: Yes.

