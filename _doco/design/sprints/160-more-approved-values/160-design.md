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

# Iteration 4

## Chart Spacing

For "Chart Spacing" : `<select class="songChartSpacingSelect" data-chart-option="chartSpacing" aria-label="Chart spacing"><option value="tight">tight</option><option value="comfy" selected="">comfy</option><option value="relaxed">relaxed</option></select>` please add "wide" after "tight".  It is the same height and padding and margins of "tight" but is twice as wide.

## rec and played notes

For rec and played notes in `notes*` resolveApprovedValues, the position in the reported string should optionally be able to match the pitch order:  `midinum` low to hi. 

We also optionally want the list to match the key spelling of names by sharp and flats of the key sharps/flats for the Section.

Our preferred choice would be that the parameterized versions take two more parameters, with optional whitespace. Here are some examples with whitespace variation, and three parameters.

- `${notesPlayed(P46_1,spell,pitch)}`
- `${notesNamed(P46_1,spell,pitch)}`
- `${notesRec(P46_1, spell, pitch)}`
- `${notesRecByBeat(P46_1,  spell,pitch)}`

Here are more examples with parameter variations:

- `${notesPlayed(P46_1,spell,pitch)}`
- `${notesPlayed(P46_1,flats,sort)}`
- `${notesPlayed(P46_1,sharps,none)}`
- `${notesPlayed(P46_1,spell,played)}`

So, we want to support:
- no parameters: default as it is now: first visible instrument, flats, sort.
- one parameter: default as it is now, plus instrument id.
- two parameters: not accepted: blank and error in User Log.
- three parameters: 1) instrument id, 2) one of `[spell,flats,sharps]`, 3) one of `[none,sort,pitch,played,dupes]`.

- `spell` is the correct flats or sharps based on the Section property.
- `flats` forces flats even in Section says the other.
- `sharps` forces sharps even if Section says the other.

- `none` is in persistence order and de-duped.
- `sort` is what we do now, sorted and de-duped.
- `pitch` is in pitch order (midinum low to high), de-duped.
- `played` is the order the notes are played 
  - for recorded notes, beats in order containing notes in persistence order. 
  - for played notes, persistence order (which is probably an artifact of order they were added by the User, although plugins may actually be the ones writing notes, both of which are fine). de-duped.  
- `dupes` is `played` but not de-duped. 

For de-duping options the persistence order is preserved, but de-duping must not change persistence order. For example, a simple "add to set, remove duplicates" would not work.


For `notesNamed` since pitch order doesn't matter, simply ignore the parameter when it is `pitch` and do `sort` instead.  When it is `played` use persistence order.  When it is `none` do persistence order. `notesNamed` should already de-dupe, so when it is `dupes` ignore de-duping and do persistence order.  When it is `sort` do `sort`.


Please add a section to the help.html file at the end of section `#variableNames` detailing the parameter options and which expansions take them.  Probably a summary table is a clean way to present it, plus prose paragraphs or lists for rules which don't fit in a tabular format.


# Iteration 5

UA testing going very well.

In addition to the other parameter values `pitch` and `dupes`, we need `pitchdupes`.  This puts the notes in pitch order (midinum low to high) and does not de-dupe.

We also need `strings` which follows string order, then pitch order.  Thus, no sorting by note name, and no de-duping.  Lowest on page is first string, then strings in order up the page.  Each string's notes are exhausted and listed in pitch order midinum low to high (so it works for left/right handed), then the next string up the page is listed in the list.  So even if a tuning presents strings so that strings are out of pitch order, the string order wins.  And even if a note is played high up past the 5th fret on P4, where the pitch naturally starts again from the nut on the next string, we continue on with all the frets on the current string before going to the next string.  So on a P4 tuning, we would exhaust cellrow=5, then cellrow=4, then cellrow=3, then cellrow=2, then cellrow=1, then cellrow=0.

## Workbook and Course controls hiding

In Workbook and mounted Courses, we'd like to hide the controls a bit.

Using the open/close button styling of `#btnToggleDisplayOptionsTips` which is a bit smaller and lighter than other open/close buttons, hide the contents of `.workbookToolbox` while leaving `.workbookToolbox` to contain just the open/close button which should have caption "controls" and the arrow.  Default is closed with the contents hidden and just `.workbookToolbox` showing the open/close button in the closed position.  This will mean moving everything currently in `.workbookToolbox` into a container.  This will handle both Workbook and also mounted Courses.  When the "controls" button is "open" it sits on the top row by itself inside `.workbookToolbox`, with the current controls (in their new container) underneath inside the same container `.workbookToolbox`.


Then we need to do the same for `.workbookFolderToolRow`.  Caption also says "controls".

# Iteration 6

We adjusted the CSS on `.workbookFolderToolRow` in song-library.css to make the brown border and backgrounds wrap the "controls" button consistent with workbookToolbox.  It is working how we like it now, so no further change is needed.

However, we would like the Workbook message line inside the hidable area, please.

The new expansions are working perfectly.

Testing reveals that when adding a SingleNote to an instrument by clicking on a note cell, the chart "Global Caption" value correctly changes immediately, and the Caption in the chart if set to "Caption Width" "medium" gets Section Caption expansions correctly updated immediately.  When "Global Caption" and Caption (because "Caption Width"::"medium") are both set, both correctly update immediately in the chart.  For this test, Section Caption was set to `${notesPlayed(P46_1,spell,dupes)}` as was "Global Caption".

However, these two locations, which also have values of `${notesPlayed(P46_1,spell,dupes)}` set via `textareaSongWidgets` and `#txtCaption` do not get the news of added/removed NamedNotes or SingleNotes until Section navigation:
- `#lblSongWidgets`
- `.lblSectionCaption`

These results held for notesNamed as well.

# Iteration 7
(Erroneously called Iteration 6 again in the chat, but Copilot figured it out.)

## UA results: 
- second parameter of `none` goes to User Log correctly, since `none` is not a valid choice of `spell,flats,sharps`.
- SongWidgets, txtCaption, chart all now get immediate note add/remove updates.
- changing flats/sharps in the Section Drawer immediately updates all expansions.
- second parameter of `spell` correctly chooses from Section.  Parameter value of `flats` and `sharps` correctly overrides Section value.
- Error lines stay within hidden tools sections in Workbooks and Courses.
- `strings` and `pitchdupes` work correctly and are different when notes up the neck are placed.
- `sort` works correctly. 
- `dupes` works correctly and shows that it is following persistence order (even if it may not be as useful as some of the others), e.g. `Bb,A,C,F,F,C,F,F` is reported when 
```
"playedNotes": [
            {
              "noteName": "Bb",
              "styleNum": 2,
              "midinum": "58",
              "row": "2",
              "col": "3",
              "colorClass": "noteTransparent"
            },
            {
              "noteName": "A",
              "styleNum": 2,
              "midinum": "69",
              "row": "0",
              "col": "4",
              "colorClass": "noteTransparent"
            },
            {
              "noteName": "C",
              "styleNum": 2,
              "midinum": "60",
              "row": "1",
              "col": "0",
              "colorClass": "noteTransparent"
            },
            {
              "noteName": "F",
              "styleNum": 2,
              "midinum": "41",
              "row": "5",
              "col": "1",
              "colorClass": "noteTransparent"
            },
            {
              "noteName": "F",
              "styleNum": 2,
              "midinum": "53",
              "row": "5",
              "col": "13",
              "colorClass": "noteTransparent"
            },
            {
              "noteName": "C",
              "styleNum": 2,
              "midinum": "48",
              "row": "4",
              "col": "3",
              "colorClass": "noteTransparent"
            },
            {
              "noteName": "F",
              "styleNum": 2,
              "midinum": "65",
              "row": "1",
              "col": "5",
              "colorClass": "noteTransparent"
            },
            {
              "noteName": "F",
              "styleNum": 2,
              "midinum": "53",
              "row": "3",
              "col": "3",
              "colorClass": "noteTransparent"
            }
          ]
```
- With this same Section, third parameter of `none` correctly shows the same list de-duped: `Bb,A,C,F`.
- Wrong Instrument id correctly reported in User Log and gives empty result.
- notesRecByBeat works correctly for 
  - `strings: ${notesRecByBeat(P46_1,spell,strings)} sort: ${notesRecByBeat(P46_1,spell,sort)}`
  - in the Section Caption and shows: 
  - `strings: 1:F; 2:Gb,B,F,E,A; 3:C; 4:G sort: 1:F; 2:A,B,E,F,Gb; 3:C; 4:G` 
  - when: 
```
"recordedNotes": {
            "1": [
              {
                "noteName": "F",
                "styleNum": 2,
                "midinum": "53",
                "row": "3",
                "col": "3",
                "colorClass": "noteTransparent"
              }
            ],
            "2": [
              {
                "noteName": "Gb",
                "styleNum": 2,
                "midinum": "54",
                "row": "3",
                "col": "4",
                "colorClass": "noteTransparent"
              },
              {
                "noteName": "B",
                "styleNum": 2,
                "midinum": "59",
                "row": "2",
                "col": "4",
                "colorClass": "noteTransparent"
              },
              {
                "noteName": "E",
                "styleNum": 2,
                "midinum": "64",
                "row": "1",
                "col": "4",
                "colorClass": "noteTransparent"
              },
              {
                "noteName": "A",
                "styleNum": 2,
                "midinum": "69",
                "row": "0",
                "col": "4",
                "colorClass": "noteTransparent"
              },
              {
                "noteName": "F",
                "styleNum": 2,
                "midinum": "65",
                "row": "2",
                "col": "10",
                "colorClass": "noteTransparent"
              }
            ],
            "3": [
              {
                "noteName": "C",
                "styleNum": 2,
                "midinum": "60",
                "row": "2",
                "col": "5",
                "colorClass": "noteTransparent"
              }
            ],
            "4": [
              {
                "noteName": "G",
                "styleNum": 2,
                "midinum": "55",
                "row": "3",
                "col": "5",
                "colorClass": "noteTransparent"
              }
            ]
          },
          "chord": "",
          "mode": "",
          "tonalSourceSet": "",
          "playedNotes": [
            {
              "noteName": "C",
              "styleNum": 2,
              "midinum": "60",
              "row": "1",
              "col": "0",
              "colorClass": "noteTransparent"
            }
          ]
```
- `${notesRec}` correctly squeezes this to `A,B,C,E,F,Gb,G`

## Coding Request

We would like to corral the table output in `/vdv` a little.  It currently requires scrolling left and right to see the whole table.  We'd like to make it fit and stay in the page width.  The column that can be squeezed and allowed to change width the most is "Meaning".  Additionally, we'd like to see the "Current sample" column second, right after the "Patterns" column. So the new order is: "Patterns","Current sample","Meaning","In Instrument widgets".

# Iteration 8

We want a version we can put in the SongWidgets just like `${transposedChordNotesFunctions}` but it takes the notes figured out in `${notesPlayed}` for example: `${notesPlayed(P46_1,spell,strings)}`.

Let it be called `${notesPlayedFunctions}` and $`{notesNamedFunctions}`.  There is no version for "rec" or recorded notes.  It is available in zero parameters, one parameter, and three parameters.  It should effectively take the string produced by notesPlayed and notesNamed and figure out the function for each letter and put it in the little table and colorize the note names by whiteKey/blackKey using the styling of transposedChordNotesFunctions.