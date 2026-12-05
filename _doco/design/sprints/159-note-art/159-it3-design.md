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