# sprint-160 Design
# Iteration 1

## Discussion

In this iteration we want to add some values to resolveApprovedValues:

`${notesPlayed}`
`${notesNamed}`
`${notesRec}`
`${notesRecByBeat}`

These all correspond to the notes listed in Chart > Notes (command-line `/cn` ).
These would report for the first Instrument visible in the current Section.  They would effectively take the `[named,played,rec]` columns from Chart > Notes page and make them available as resolved expansions for the Caption, so we can use them in charts in the caption slot, and in the Print layout.

We'd then like another flavor that would specify which Instrument.  This will be the first approvedValue that takes an argument.  We'd imagine a simple startsWith() string test then chopping out the parameter, but whatever is simple and elegant is fine.  We'd like these of the form: 

`${notesPlayed(P46_1)}`
`${notesNamed(P46_1)}`
`${notesRec(P46_1)}`
`${notesRecByBeat(P46_1)}`

which would resolve if any instrument had ID `P46_1`. If not, the empty string and a warning in the User Log.

The `${noteRec}` (and its parameterized form) returns a string of the notes, in note order of `Constants.js :: NOTE_NAMES_ARRAY`  and with duplicates removed.  We believe the Chart > Notes report is always flats form and not sharps form (e.g. NOTE_NAMES_ARRAY_SHARPS), which is fine.

The `${noteRecByBeat}` (and its parameterized form) should be similar to the report in Chart > Notes, but should be friendly to caption and print, so should have a simple span around the beat number that can be defined with a new CSS class in a central place, call it `noteRecBeatNumber`.  Default for the CSS should be a simple 1px solid black border box.  In other words it is a styled version of `1:Db; 2:D,Eb,G; 3:A,B,C` with those literal commas and semicolons and spaces, so the `1:` gets a styled box, but the others are plain.

These should be added to `/vdv` but the parameterized versions should not throw or log to User Log just because they don't have valid instrument names.  The result could simply state "no-instrument" and skip the preview.

## Request

Please proceed to approved coding for Iteration 1.