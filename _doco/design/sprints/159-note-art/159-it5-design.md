# sprint 159 Iteration 5

Purpose of this sprint is to split out NamedNote and SingleNote palette customized rules, so we can have borders on one, full-sized art border on another, or normal background-color on one.

## Design

The iterations now have us with perfectly working prototypes of borders, full-cell art as non-sliced borders, and normally behaving cells with background-colors.

We are now ready to separate out the rules so they apply separately to NamedNotes and SingleNotes.  The biggest change will be to add a separate destination column in the palette menu page UI.  

To chose which column is the destination of the pickers (so we don't have to have double the pickers) is to have a radio button set, default "combined", called `rgSeparateStylesForNoteTypes` with caption "Separate Styles for Note Types".  This should probably live in the space above `#UserColorsEditorDest` since that div is probably generated.  Probably the safe place is below `#divStylesheetHint`.  It should be in a div with a border, since it should be stand-alone and has a long caption, so it is clear.

When rbRoleStyleDefault is checked, `#UserColorsEditorDest` looks like it does today.

When rbRoleStyleCombined is checked, `#UserColorsEditorDest` gets a second column for SingleNote and the destination of the picker buttons is NamedNote combined with all the other note types that get the target today `[Named Tiny, Bend, Fingerings]`.

When rbRoleStyleSingleNote is checked, `#UserColorsEditorDest` gets a second column for SingleNote and the destination is that second column for SingleNote, and not the first column which now only applies to `[Named,Tiny,Bend,Fingerings]`.

The second column should appear so that the first column is for NamedNotes and anything else that picks up the rules today, and the second column is for SingleNotes.  These should have column headers that are appropriate, the first column being "Combined", and the second column heading being "SingleNote".  

Our goal in a later sprint is to put all the picker buttons on this pallete Customize block into a pop-up picker that will also allow separate choice of font and font color.  But for now we are keeping the repeated row-wise picker buttons.  So these should target the chosen column.

Please let us know if there are any blockers in this plan.  If so, give us the list of questions.  Otherwise proceed to coding.