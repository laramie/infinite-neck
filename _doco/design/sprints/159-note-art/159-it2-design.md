# Iteration 2

## Design Feasibility Request

Iteration 1 successfully implemented the `::after` overlay.  See the `159-it1-round-4-implementation-report.md`.

In testing, we found that the borders are only one strategy.  We found that in many cases we'd like to have entire art backgrounds: scanned png files that contain border, color, background for the whole cell.  Obviously this would clobber a Theme like `Guitar` which uses `White Key Background` and `Black Key Background`, i.e. `dropDownBorderImageBlackKey` and `dropDownBorderImageWhiteKey`.  But for our purposes in this sprint, that is OK.  We do want to reserve the background image of the note for hatches and such.  We want to use the area that dropDownBorderImageBlackKey and friends target.  In testing, just putting our background art in files accessible by that SELECT worked, because the art in question *is* the cell background, and we would not use a Theme with `Guitar` backgrounds.

However, in our testing, obviously, the selected background image showed up on all black cells or all white cells.  We want to be able to have them only show up in note role cells, e.g `note1`.

The working presumption is that we will continue to use `NoteArt` Theme, though we might not want to be pinned to this.

What is the feasibility of this attack?  What issues and trade-offs are we considering?

