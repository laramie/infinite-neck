# sprint-160 Design
# Iteration 1

## Discussion

In this iteration we want to add some values to resolveApprovedValues:

- `${notesPlayed}`
- `${notesNamed}`
- `${notesRec}`
- `${notesRecByBeat}`

These all correspond to the notes listed in Chart > Notes (command-line `/cn` ).
These would report for the first Instrument visible in the current Section.  They would effectively take the `[named,played,rec]` columns from Chart > Notes page and make them available as resolved expansions for the Caption, so we can use them in charts in the caption slot, and in the Print layout.

We'd then like another flavor that would specify which Instrument.  This will be the first approvedValue that takes an argument.  We'd imagine a simple startsWith() string test then chopping out the parameter, but whatever is simple and elegant is fine.  We'd like these of the form: 

- `${notesPlayed(P46_1)}`
- `${notesNamed(P46_1)}`
- `${notesRec(P46_1)}`
- `${notesRecByBeat(P46_1)}`

which would resolve if any instrument had ID `P46_1`. If not, the empty string and a warning in the User Log.

The `${noteRec}` (and its parameterized form) returns a string of the notes, in note order of `Constants.js :: NOTE_NAMES_ARRAY`  and with duplicates removed.  We believe the Chart > Notes report is always flats form and not sharps form (e.g. NOTE_NAMES_ARRAY_SHARPS), which is fine.

The `${noteRecByBeat}` (and its parameterized form) should be similar to the report in Chart > Notes, but should be friendly to caption and print, so should have a simple span around the beat number that can be defined with a new CSS class in a central place, call it `noteRecBeatNumber`.  Default for the CSS should be a simple 1px solid black border box.  In other words it is a styled version of `1:Db; 2:D,Eb,G; 3:A,B,C` with those literal commas and semicolons and spaces, so the `1:` gets a styled box, but the others are plain.

These should be added to `/vdv` but the parameterized versions should not throw or log to User Log just because they don't have valid instrument names.  The result could simply state "no-instrument" and skip the preview.

## Request

Please proceed to approved coding for Iteration 1.

# Iteration 2

The expansions work in Caption e.g. `lblSectionCaption`.  And they work in the Print Layout.

Howevever they don't work in the places where captions are expanded in Chart, e.g. `.chartBARCaption` after setting `Caption Width` to `medium` in `Chart > Details`.   Other existing approvedValues expansions don't work in the Chart or Line chart either.

Also, we will need an adjustment so that the parameterized versions will be "safe" according to `templates/InstrumentChart/instrument-chart-core.js :: SAFE_WIDGET_TOKENS`.  We have added the non-parameterized versions to that array and can now use them in Print Layout.  But the parameterized ones don't pass.

Next, we need a new feature to allow "Global Caption" values in the chart for each Section. This means we don't have to type the same approvedValue every time in every Section.  To keep this feature small, we'll limit this to the following: 
- in `#sectionPrinterChartOptions` in the right column, i.e. in `<div class="sectionPrinterChartOptionsColumn sectionPrinterChartOptionsColumn--right">` add a new sibling after/below `<div class="sectionPrinterChartOptionsHeadNames">` with the same label and textarea layout, but the label is "Global Caption" and the textarea accepts any approvedValues.
- When the chart is rendered, add the resolved approvedValue at the end of the caption.  If the caption is not showing because its `Caption Width` is `none` then just show the "Global Caption".
- If the "Global Caption" is whitespace or blank, this feature is skipped.
- This feature respects the "Show captions" checkbox, i.e. 
`<input type="checkbox" class="songChartOptionsCheckbox" data-chart-option="showCaptions" checked="">`.  Thus if "Show captions" is unchecked, the "Global Caption" is skipped.
- This "Global Caption" should be persisted in the Song, presumably in `chartOptions`.


# Iteration 3 

Well done!  UA testing all PASS.

We need a few more tweaks.

Reordering Tunings does not update the `.lblSectionCaption` Caption. Now that we have a "first tuning" rule, it should.

In addition to `<input type="checkbox" class="songChartOptionsCheckbox" data-chart-option="modes">` we now want a matching checkbox (before) for "chord" with caption "Show chord line".   This would seem to defeat the purpose of a chart, but now that we have always-displayable features such as "Global Caption", this allows the chart to serve as a report.  Also, in our current test song, we are using chords that Tonal.js doesn't agree are real chords, as often happens in guitar-only parts playing shell chords.  So the display of note names *is* the chart, and we have entered or accepted zero chords, so the chord line is taking up wasted space.

Next, we have one control for two display lines, that we need to split into two similar controls with the same SELECT values. "BAR caption/detail font size" should now be "BAR detail font size" and "BAR caption font size" in that order, and applying separately to chartBARBeatCount and chartBARCaption .

