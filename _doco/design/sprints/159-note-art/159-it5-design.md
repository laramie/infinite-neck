# sprint 159 Iteration 5

Purpose of this sprint is to split out NamedNote and SingleNote palette customized rules, so we can have borders, full-sized art border, or normal background-color on these separately.

## Design

The iterations now have us with perfectly working prototypes of borders, full-cell art as non-sliced borders, and normally behaving cells with background-colors.

We are now ready to separate out the rules so they apply separately to NamedNotes and SingleNotes.  

The more straightforward part will be separating the CSS rules, which you have already considered, and would be the core backend change this iteration.

The biggest change will be to add a separate destination column in the palette menu page UI.  

To chose which column is the destination of the pickers (so we don't have to have tripple the pickers) is to have a radio button set, default "Default", with caption "Separate Styles for Note Types". Values `["Default","Combined","Named","Single"]` corresponding to names `["rbDestRoleDefault","rbDestRoleCombined","rbDestRoleNamed","rbDestRoleSingle"]`.  This should probably live in the space above `#UserColorsEditorDest` since that div is probably generated.  Probably the safe place is below `#divStylesheetHint`.  It should be in a div with a border, since it should be stand-alone and has a long caption, so it is clear.


The table first row looks like this today: 
```
<tr id="ssEditRow-Root"><td>Root</td><td class="noteBlack">noteBlack</td><td class="noteBlack">noteBlack</td><td id="colorDestRoleRoot" class="ssCell ssCell-blank" title="blank">&nbsp;</td><td><span class="pickerButton choose-color-picker" id="ssPickColor-Root" data-target="#colorDestRoleRoot">color</span></td><td><span class="pickerButton choose-hatch-picker" id="ssPickHatch-Root" data-target="#colorDestRoleRoot">hatch</span></td><td><span class="pickerButton choose-border-picker" id="ssPickBorder-Root" data-target="#colorDestRoleRoot" title="Frame image for SingleNote and NamedNote (shown in the Note Art theme)">border</span></td><td><span class="pickerButton clear-role-picker" id="ssClear-Root" data-role="Root" title="Remove this role from the stylesheet">clear</span></td></tr>
```
So you can see the column we are talking about in this example is the column with id `#colorDestRoleRoot` for the role `Root`.

When rbDestRoleDefault is checked, `#UserColorsEditorDest` looks like it does today, but a new column caption/header should be just "Combined".  You should come up with other column caption/headers for the other columns in the table for this new TH row.

For the following discussion, "first column" means the column that corresponds to today's `#colorDestRoleRoot`, since the other columns aren't changing.

When rbDestRoleNamed is checked, the table in `#UserColorsEditorDest` gets a second column after the current combined column (e.g. `#colorDestRoleRoot`) for NamedNote column caption "Named", and a third column for SingleNote column caption "Single", leaving the current "first column" as "Combined", and the destination of the picker buttons is "Named".  The first column is still for the remaining combined note types that get the target today `[Tiny, Bend, Fingerings]` and gets column caption "Combined".

Similarly, when rbDestRoleSingle is checked, `#UserColorsEditorDest` the destination is the third column for SingleNote.

When rbDestRoleCombined is checked, there are three columns ("Combined", "Named", "Single"), and "Combined" is the target, affecting `[Tiny,Bend,Fingerings]`.

We believe it should be straightforward to have an unpicked SingleNote and NamedNote default as they do today to the built-in values.  What is not clear is if NamedNote is picked and SingleNote is not, if SingleNote can default to the choice in "Combined".  And if SingleNote is picked, and NamedNote does not have a picked value, if the default for NamedNote can still be the value in "Combined".  These are the defaults we'd like to see so that just picking SingleNote of noteBorder doesn't mean one has to pick background color to match the value already in "Combined" or in the built-in column.

As a reminder and side-note, our goal in a later sprint is to put all the picker buttons on this pallete Customize block into a pop-up picker that will also allow separate choice of font and font color.  But for now we are keeping the repeated row-wise picker buttons.  So these should target the chosen column.

Please let us know if there are any blockers in this plan.  If so, give us the list of questions.  Please write a short feasibility report we can check for any issues before we approve coding.  Let it be in `159-it5-analysis.md`.