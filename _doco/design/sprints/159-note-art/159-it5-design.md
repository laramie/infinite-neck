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

# Questions answered

After reviewing [Iteration 5 Analysis](159-it5-analysis.md) we are ready to answer questions and approve core coding.

## The questions: 

1. **Layering across sheets.** Today a later sheet replaces a role's whole cell. With lanes, should a later sheet that sets only Combined for `note3` (a) hide the lower sheet's Named/Single for `note3`, or (b) merge per column so the lower sheet's Named/Single still apply? Recommendation: (b), per column, because it matches "last ticked sheet wins" for each column. Cost: a user cannot make Named "unset" again except by clearing it in the sheet that defined it.

- ANSWER: Accept the recommendation.

2. **Lane-only cells.** May a sheet set only Named for a role (leaving Combined blank)? Recommendation: yes, with Combined falling through to the layer below.

- ANSWER: Accept the recommendation.

3. **Clear button.** Does clear on a row clear only the selected lane (recommended), or all three?

- ANSWER: Accept the recommendation.

4. **Radio "Default".** With "Default" selected, the Named/Single columns are hidden. If the open sheet already has lane values, should the editor switch to "Named" automatically (recommended, so the values are not hidden), or stay and let the user switch? Also, "Default" is already the name of the shipping Look, so a name such as "Combined only" may avoid confusion.

- ANSWER: 1) yes, switch automatically so no values hidden. 2) Let the column be "CombinedOnly".

5. **Hatch and border.** Should the hatch and border pickers also follow the lane (recommended, as it is the same mechanism and needed for art on Named only), or only color?

- ANSWER: Accept the recommendation.

6. **Inherited display.** In the Named and Single columns, should a blank cell show the fallback (Combined) value dimmed, or stay empty? Recommendation: dimmed, so the user sees what will paint.

- ANSWER: Accept the recommendation.  However, add a checkbox at the end of the radio row in the style of `#cbFloatyControls` that has caption "Show Fallback" and that when checked (default unchecked) shows the dimmed value you recommend.

7. **Load from section.** `loadEditorFromSection` samples namedNotes of the first visible instrument. Should it fill the Named column only, or Combined as now? Recommendation: keep Combined as now.

- ANSWER: Accept the recommendation.

8. **Scope.** Is lane resolution active in every Theme, or only in the Note Art Theme? Recommendation: every Theme, because it is a Stylesheet feature, not a Theme feature.

- ANSWER: Accept the recommendation.

9. **Tiny / Bend / Fingering / Multi highlight.** Confirm these stay Combined-only, with no extra columns.

- ANSWER: Confirmed.

