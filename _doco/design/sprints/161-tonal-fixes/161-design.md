# Iteration 1

Purpose of this iteration is to walk the feature list in this document, and ingest the linked files which are coding suggestions and paths for how to implement, suggested by others, then produce an analyis of the viability and interoperability of the features with a high-level coding strategy.

Part of your work will be to organize the sprint and the referenced documents, which were produced at different times and may not reflect our choices or goals.

At the end of the day, we envision turning on options under `/fpo` somewhere, then being able to see that Tonal.js is making suggestions and producing output based on different choices of how to treat the root note and the absolute pitches such as `C4`, versus using the Key of the Section and using pitch classes such as simply `C`.  Also, being able to edit and use the custom chords and chord names.

Please produce your analysis in file: [161-it1-analysis](161-it1-analysis.md) 

## feature-sort-pitch-order

Fix several behaviors that affect how Tonal.js suggests chords:
- flat character is appearing in data, possibly being sent to Tonal.js.  Flat character should be  view-only.
- Root note is *added* by us before sending to Tonal.js, which is a correct strategy.  We want an option to turn this off, perhaps stored on `/fpo` in its menu, which would affect the whole song at once.
  - need analysis of whether this is the correct granularity, or whether we need to design for per-instrument and/or per-section.
  - need to understand if Tonal Picker UI needs to have a tiny widget or checkbox or even read-only border or something, to display this status. 
  - need to understand if this is the same feature as sending actual pitch to Tonal.js
  - need to not clobber current, working User override of adding `noteRoot` which forces that note to be sent instead of the Key of the Section.  This is a necessary, working feature which lets the User define the root note, even from a bass as a reference from a guitar.
- The idea is given in the file [sort-before-suggest.txt](sort-before-suggest.txt) that converting our MIDI num (middle C == 60) into pitch names Tonal.js likes (C4) in "scientific pitch notation".  We'd like to make this a feature in this sprint, controlled by a toggle or option in `/fpo` somewhere.  Should work with the above features/questions. 

### Sort chords in pitch order when sending to detect

Possible coding path: [sort-before-suggest.txt](sort-before-suggest.txt)

This is wrong:
```
Eb,G,D,Bb
 
noteRoot:E♭»
E♭,Bb,D,Eb,G:

S
```
- Not sure if the flat character is going to tonal
- Gets sorted in "note order" (A,Bb,B....G,Ab) not pitch order

See: [chat note about sorting before calling detect](./sort-before-suggest.txt)

## feature-custom-chords

Allow User to store custom chords in the Song, and possibly import from a song template in User space or Workbook.  Current feature would be complete if it just were stored in the current Song.

Possible coding path: [custom-chords.txt](custom-chords.txt)

## feature-delta-for-maj7

Allow us to see greek letter capital Delta instead of `Maj7` and friends.  Decide on when to use or store.  Would like simple list we can edit and eventually allow User to edit, that would be stored in the song.

Possible coding path: [delta-for-Maj7.txt](delta-for-Maj7.txt)

--------

# Iteration 2
Was a bugfix.  Prompt: 

Please, as Iteration 2, proceed to approved coding the root bug fix (flat character, HTML key,`E<small>&#9837;</small>`) fixes, so that we can then install latest 6.20.2 before the other decisions.  Continue to use current Tonal.js version, we'll install update after Iteration 2. Please document what you did as 161-it2-implementation-report.md, and link this to the sprint doc in new line or section "Iteration 2".

See output report: [161-it2-implementation-report](161-it2-implementation-report.md)

# Iteration 3

Iteration 2 is passing the browser check for Eb, and noteRoot of G detect Ebmaj7/G.

Iteration 2 committed in git.

Please install `tonal-6.20.2.min.js` that is already in the project repository root and in git, and make it the version the web app uses.  Run the tests.

Suggest basic minimal test recipies for us to QA in the browser.

Take a look at Iteration 4 specs for now, to ensure there is no other preliminary work that should be done in this Iteration.

# Iteration 4


## Browser QA Report

| # | Recipe | Expected |
|---|---|---|---|
| 1 | PASS | Console: `Tonal.ChordType.all().length` | `115` |
| 2 | PASS | Console: `Tonal.Chord.detect(['C','E','G','B'])` | `["Cmaj7","Emb6/C"]` |
| 3 | PASS | Network tab | Only `tonal-6.20.2.min.js` loads; no 6.4.3 file, no CDN request. |
| 4 | PASS | Key Eb, named notes Eb G Bb D, no `noteRoot`, `/fpoa` | `Ebmaj7` first, then `Gmb6/Eb`; first mode starts `Eb`; no `Ebmaj7/Bb`. |
| 5 | PASS | Same notes, `noteRoot` G | `Ebmaj7/G` is offered. |
| 6 | PASS | Sharp-spelled Key (Db), major-seventh notes | Chord named from `Db`; no empty tonic in the mode list. |
| 7 | PASS | TinyNote with LeadKey D, notes D F# A Db | `Dmaj7` first. |
| 8 | PASS | `/fpoa` accept first chord | Writes `Cmaj7` (not the `mb6` reading) to the chart chord. |
| 9 | PASS | **New:** Key C, named notes C E B (no fifth), `/fpoa` | `Cmaj7no5` is listed. This is the accepted behaviour now (section 3); there is no option to switch it. |
| 10 | FAIL: Cma includes Cmaj7, but Camj7no5 is absent even if typed in fully | Chart > Input: type `Cma`, then `Cmaj7no5` | Autocomplete shows the larger 6.20.2 catalog; both accepted. |
| 11 | PASS | Chart > Chart with a `Cmaj7` chord; toggle "Strip Tonal roots (view only)" and "Add transposed root" | Strips to `maj7`; root reappears with Add on. |
| 12 | PASS with `All-Chords-flashcard.json` in song library | Open an older Song, step through Sections | No console errors; chords and modes display. |

## Decisions

Defer for now: Emb6/C filter should be grouped with the chords to be added (custom chords)  We will have a box for added, and a box for filtered.  There is currently a hardcoded filter for western modes etc.  So these should become visible to User UI in a later sprint, on "Chart > Options".  For this iteration, stay simple and allow the Emb6/C flat-6-type chords.  We want to be mostly compatible with Tonal.js. 

Not clear if we can find example for `*no5` that require `{ assumePerfectFifth: true }`.   It seems to work out of the box, which is so far good and sufficient.  We can defer this for now as a separate option. Refer it to the deferal section in the sprint doc, since it will be some kind of view filter. Therefore Section 4 (Q8) is A.: "Leave as is."

So we just have an acceptance of the proposal in `161-it3-implementation-report-simpler.md` "4. What is left in Iteration 4" :: Tonal Bass Note SELECT, Delta display CHECKBOX.  Group under `Tonal.js: Suggestions`.

So we accept all recommendations from `6. Recommendations`

## Answers to  7. Questions

1. **Conflicting wording in [161-design.md](161-design.md).** Confirmed and deleted.

2. **Iteration 4 scope:** is the bass note (`root` / `lowest` / `any`) the one option for this iteration, as recommended? If you would rather not do it yet, the `/ct` chooser has nothing to select and Iteration 4 should be re-planned. ANSWER: yes, do this option.

3. **Is Delta display in or out** of Iteration 4? Recommended out. ANSWER: Out.  Document in deferral list.

4. **Q1 from Iteration 1:** one three-way setting, or two independent toggles? Recommended one setting.  ANSWER: one three-way setting.

5. **Mode suggestions (Q3):** does the bass setting affect chords only? Recommended yes; `Scale.detect` keeps the Key as tonic.  ANSWER: yes.

6. **Granularity (Q4):** per Song only for now? Recommended yes.  ANSWER: yes.

7. **Sharp spelling (Q7):** keep suggestions flat-spelled in this iteration? Recommended yes.  ANSWER: yes.

8. **Tutorial / Workbook Songs:** should the bass setting be locked in strict Tutorial mode, as some other Song options may be, or is it just data? I did not check this.  ANSWER: not sure.  Leave it alone.  We can set it in wizard mode and save it with the songfile.  OK if User in strict mode can't access it.

9. **Diagnostics:** do you want the active bass setting printed on the Section Printer `noteRoot:` line (recommended), and a tooltip on the picker?  ANSWER:  yes and yes.

10. **Backlog note:** shall I record the deferred items in section 6 (item 6) in [sprint-161.md](sprint-161.md) as a "Later sprint" line so they are not lost?  Please create a section in the sprint document `sprint-161.md`, near the Iterations area.

## wrapping

In the chat, we discussed how to keep the tonal picker tidy.  Accept the recommendation: 
```
Optional, small CSS fix: let .spanTonal_chords_all wrap, with white-space: normal on it and its child, or flex-wrap: wrap on the row.
```

## Request

Please procede to coding Iteration 4 with the QA report, the guidance, and answers in this section.

See output report: [161-it4-implementation-report](161-it4-implementation-report.md)

## Iteration 4 QA testing report

1. Chart Input: PASS

2. PASS, but UI funny.  "roo*" truncation of "root" looks weird.  In next iteration we'll fix this and put some chrome around it in the Tonal picker.  Plain text looks unfinished.  Not for coding or fixing right now--we'll mock up a UI widget for it.

3. PASS.

4. PASS.

5. PASS.  No root injected and scientific pitches displayed. `noteRoot:C bass:lowest» E3,G4,C5:`  (Yay!)  

6. PASS. Chords listed: Cmaj7Emb6Emb6/CCmaj7/ECmaj7/GEmb6/GCmaj7/BEmb6/B

7. PASS. Chords listed: CMEm#5Em#5/CCM/ECM/GEm#5/G

8. PASS.

9. PASS.

10. PASS.

11. PASS. /ctb Updates two open sections with "Chart > Notes" open, one section on SingleNote one section on NamedNote.

12. Wrap may not be happening, or need to refresh correct stylesheet: 
  - SingleNote; "any"; notes: C,E,G,B,D,A.
  - chords: Cmaj13CM7add13D13sus4E7sus4#9b13Am11B7#5sus4b9#9D13sus4/CAm11/CCmaj13/DCM7add13/DAm11/DCmaj13/ECM7add13/ED13sus4/EAm11/ECmaj13/GCM7add13/GD13sus4/GAm11/GCmaj13/ACM7add13/AD13sus4/ACmaj13/BCM7add13/BD13sus4/BAm11/B`
  - did not wrap.  
  Here is the html: 
```
  <span class="TonalPickerAllChords"><span>Cmaj13</span><span>CM7add13</span><span>D13sus4</span><span>E7sus4#9b13</span><span>Am11</span><span>B7#5sus4b9#9</span><span>D13sus4/C</span><span>Am11/C</span><span>Cmaj13/D</span><span>CM7add13/D</span><span>Am11/D</span><span>Cmaj13/E</span><span>CM7add13/E</span><span>D13sus4/E</span><span>Am11/E</span><span>Cmaj13/G</span><span>CM7add13/G</span><span>D13sus4/G</span><span>Am11/G</span><span>Cmaj13/A</span><span>CM7add13/A</span><span>D13sus4/A</span><span>Cmaj13/B</span><span>CM7add13/B</span><span>D13sus4/B</span><span>Am11/B</span></span>
```
  Here is the inline style from the built-up index page of the app:
```
.spanTonalDetails,
.TonalPickerHoriz,
.captionRowTonalInfo {
    padding: 0;
    margin: 0;
}
.tonalPicker {
    font-size: 90%;
    display: block;
    margin:0;
    padding: 0;
    white-space: normal;
    border: 1px solid green;
    background-color: #fbd094;
}
.tonalPicker-row {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    white-space: nowrap;
    gap: 0.5em;
    padding: 0.4em;
}
.spanTonal_modes, 
.spanTonal_chords {
    padding: 0.01em;
    flex: 1 1 auto;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.spanTonal_modes{
    padding-left: 0.4em;
}

.tonalPicker button {
    flex: 0 0 auto;
    padding-top: 0.3em;
    padding-bottom: 0.3em;
    padding-left: 0.4em;
    padding-right: 0.4em;
    border-radius: 1px;
    border: 1px solid gray;
    box-shadow: 2px 1px 4px black;
    transition: all 0.1s ease;
    
}
.tonalPicker button:active {
    flex: 0 0 auto;
    box-shadow: 2px 1px 3px rgb(31, 62, 0);
    transform: translateY(3px); /* Move the button down slightly */
}
.tonalPicker button.AllChordsBtn {
    padding-top: 0;padding-bottom: 0;font-size:120%;padding-left: 0.4em;padding-right: 0.4em;
}
.tonalPicker button.AllModesBtn {
    padding-top: 0;padding-bottom: 0;font-size:120%;padding-left: 0.4em;padding-right: 0.4em;
}
.tonalPicker button.SaveToChartBtn {
    padding-top: 0;padding-bottom: 0;font-size:120%;padding-left: 0.4em;padding-right: 0.4em;
}
.tonalSourceSelectLabel {
    position: relative;
    display: inline-flex;
    align-items: center;
    flex: 0 0 auto;
    padding: 0.08em;
    border: 1px solid rgba(59, 33, 10, 0.55);
    background: linear-gradient(180deg, rgba(255,255,255,0.45) 0%, rgba(122,74,22,0.08) 100%);
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.55), 1px 1px 2px rgba(54, 29, 8, 0.18);
}
.tonalSourceSelectLabel[data-tonal-source-set="NamedNote"] {
    border-radius: 0;
}
.tonalSourceSelectLabel[data-tonal-source-set="SingleNote"] {
    border-radius: 1em 0 0 0;
}
.tonalSourceSelectLabel[data-tonal-source-set="TinyNote"] {
    border-radius: 999px;
}
.tonalSourceSelect {
    flex: 0 0 auto;
    width: 2.85em;
    min-width: 2.85em;
    max-width: 2.85em;
    padding: 0.18em 1em 0.18em 0.38em;
    border: 1px solid #4b3524;
    background: linear-gradient(180deg, #fff8ec 0%, #efc97f 100%);
    color: #2f1c0d;
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.82), inset 0 -1px 0 rgba(100, 56, 13, 0.16);
    font-weight: 700;
    font-size: 0.82em;
    line-height: 1.1;
    text-align: center;
    text-align-last: center;
    letter-spacing: 0.02em;
    cursor: pointer;
    appearance: none;
    -webkit-appearance: none;
    -moz-appearance: none;
}
.tonalSourceSelectLabel::after {
    content: "▾";
    position: absolute;
    right: 0.34em;
    top: 50%;
    transform: translateY(-50%);
    font-size: 0.64em;
    color: #5a412b;
    text-shadow: 0 1px 0 rgba(255,255,255,0.45);
    pointer-events: none;
}
.tonalSourceSelect:hover {
    background: linear-gradient(180deg, #fffdf6 0%, #f3d28c 100%);
}
.tonalSourceSelect:focus {
    outline: 2px solid #2678a8;
    outline-offset: 1px;
}
.tonalSourceSelect[data-tonal-source-set="NamedNote"] {
    border-radius: 0;
    background-image: linear-gradient(180deg, #fff8ec 0%, #efc97f 100%), linear-gradient(90deg, rgba(75,53,36,0.17) 0%, rgba(75,53,36,0.17) 100%);
}
.tonalSourceSelect[data-tonal-source-set="SingleNote"] {
    border-radius: 0.95em 0 0 0;
    background-image: linear-gradient(180deg, #fff8ec 0%, #efc97f 100%), radial-gradient(circle at 100% 0, rgba(75,53,36,0.14) 0 40%, transparent 41%);
}
.tonalSourceSelect[data-tonal-source-set="TinyNote"] {
    border-radius: 999px;
    background-image: linear-gradient(180deg, #fff8ec 0%, #efc97f 100%), radial-gradient(circle, rgba(75,53,36,0.14) 0 28%, transparent 29%);
}
.tonalSourceSelect option {
    font-weight: 700;
}


ul.tonalMode-list {
    margin: 0;
    padding: 0;
    list-style: none;
    white-space: normal; /* allow normal wrapping in the list */
}
ul.tonalMode-list li {
    font-size: 120%;
    border: 1px dotted gray;
    margin: 0;
    margin-left: 1em;
    padding: 0.3em;
    line-height: 1.2;
    white-space: nowrap; /* prevent wrapping and ignore template whitespace */
}
ul.tonalMode-list li a {
    white-space: nowrap; /* also ensure link text doesn't wrap */
    display: inline-block; /* optional, for more control */
}
ul.tonalMode-list li:nth-child(odd) {
    background-color: #89f9ff;
}

ul.tonalMode-list li:nth-child(even) {
    background-color: #09e7f3;
}


.TonalPickerAllChords {
    white-space: normal;
}
.spanTonal_chords_all {
    white-space: normal;
    overflow: visible;
    text-overflow: clip;
}
.tonalBassMarker {
    font-size: 70%;
    font-style: italic;
    padding: 0 0.3em;
    cursor: help;
}
    
.TonalPickerAllChords span:nth-child(odd) {
    border: 1px solid black;
    background-color: #fe9054;
    padding-left: 0.4em;
    padding-right: 0.4em;
}
.TonalPickerAllChords span:nth-child(even) {
    border: 1px solid black;
    background-color: #fd6765;
    padding-right: 0.4em;
    padding-left: 0.4em;
}
.TonalPickerAllChords span.selectedChord {
    border: 1px solid black;
    background-color: #e9fe45;
    padding-right: 0.4em;
    padding-left: 0.4em;
    font-weight: bold;
}

.TonalPickerAllModes {
}
    
.TonalPickerAllModes span:nth-child(odd) {
    border: 1px solid black;
    background-color: #fe9054;
    padding-left: 0.4em;
    padding-right: 0.4em;
}
.TonalPickerAllModes span:nth-child(even) {
    border: 1px solid black;
    background-color: #fd6765;
    padding-right: 0.4em;
    padding-left: 0.4em;
}
.TonalPickerAllModes span.selectedMode {
    border: 1px solid black;
    background-color: #e9fe45;
    padding-right: 0.4em;
    padding-left: 0.4em;
    font-weight: bold;
}

```

Note that TonalPickerAllChords has `whitespace: normal`

# Iteration 5

See `## Iteration 4 QA testing report` above.  One failure of wrap.  Please advise.

For this next iteration, before coding we want to understand how we can:
  - filter out "no5" with a checkbox so that string or choice just stops being displayed.  OK in the picklists if they need to be there.  It would be nice if `C,E,Bb` would simply allow the User to select a C7 chord.  Then it is also displayed that way.  But if the option is to select C7no5, but then on the chart C7no5 is shown C7 that is acceptable.
  - visually filter/replace maj7 with Delta character.  Presumably a checkbox on the Chart>Options page, so that checking the box just makes the substitutions appear song-wide.
  - similarly a checkbox for mb6 for now, later to possibly be replaced by a list of substitutions for all these.
  - possibly a checkbox for not doing slash chords if straighforward and it works with how Tonal.js works, not just a string replace.

Please produce a short analysis in 161-it5-analysis.md answering what our options are and a high-level sketch of the implementation and any questions.

# Iteration 6

We provide answers and a limited sub-set of implementation choices, ditching some of the analyzed options.

## 6. Questions

- **A.** Apply the wrap fix (section 1) now? DONE.  Wrap working now and `<choose>` is displaying correctly again.

- **B.** Is "Assume a perfect fifth" the right meaning of your `no5` checkbox (`C,E,Bb` offers and writes `C7`), rather than only hiding the text `no5` from the list? The latter would leave `C,E,Bb` with no suggestion at all (Tonal returns only the `no5` name), which is the `missingFifth: false` behaviour I measured. ANSWER: a checkbox for "Assume a perfect fifth" would do it.

- **C.** Should the no5 checkbox also change how an **already stored** `C7no5` prints on the Chart (view only)? Default suggestion: no; the checkbox affects suggestions only, and stored text prints as stored. ANSWER: accept proposal.

- **D.** Should Δ apply to the Tonal picker and `/fpoa` lists too, or the Chart, Line and widgets only? Suggestion: chart side only; pickers show plain Tonal names, so what you pick matches what Tonal documents. ANSWER: accept proposal.

- **E.** Δ form: `CΔ7` (suggested, from Tonal's alias `Δ7`) or bare `CΔ`?  ANSWER: only `CΔ` never `CΔ7`. Also, no substitution on 9, 11, 13 and so on or on any extensions or stuff glued on after the 7.  Just `Cmaj7` or `CMaj7`. 

- **F.** `mb6`: only the `mb6` type, or all chord types with a flat sixth?  ANSWER: Just this `mb6` type.  It is strange.

- **G.** Slash chords: do you want it in this iteration given the overlap with mb6 and the `lowest` conflict (section 4.4)? If yes, is "hide only when a non-slash reading remains, and not under `lowest`" acceptable? ANSWER: ditch this and continue to respect the Tonal.js defaults for slash chords.

- **H.** Grouping: suggestion filters under "Tonal.js: Suggestions" next to the Bass note, and Δ under a separate display group. OK? ANSWER: OK

- **I.** Carried from the Iteration 4 QA: the `roo*` marker and the unfinished look of the bass note in the picker are deferred to a UI mock-up; nothing is planned for it here.

## Iteration 6 testing and postscript

Confirm CΔ/E for slash chords (above). CONFIRMED - works if you set a noteRoot of E.

We  changed `ideMb6` to `ide_mb6` everywhere, including doco, because `HideMb6` reads like "Hide Major flat 6".  Please confirm that memory files have this correction as the committed code.

The Iteration 6 recipes PASS.

# Iteration 7

Accept recommendations from `161-custom-chords-analysis.md`

Continue to defer "exclude list" and "Western-mode filter".

Defer helper.  Rely on User to consult help file and follow grammar for now:
```
maj7sus2, M7sus2, Δsus2 = 1P 2M 5P 7M
```

Help file should echo the pitch/interval names allowed from Tonal.js (1P, 2M, etc ).
Construct a help topic from this, or from Tonal.js itself: 
```
Semitones	Simple Interval	Compound / Extension	Common Chord Usage
0
	1P (Perfect Unison)	8P (Perfect Octave)	Root
1
	2m (Minor 2nd)	9m (Minor 9th)	b9
2
	2M (Major 2nd)	9M (Major 9th)	sus2, add9, 9
3
	3m (Minor 3rd)	10m (Minor 10th) / 9A	m, dim, #9
4
	3M (Major 3rd)	10M (Major 10th)	Major triads/chords
5
	4P (Perfect 4th)	11P (Perfect 11th)	sus4, 11
6
	4A (Aug 4th) / 5d (Dim 5th)	11A (Aug 11th)	#11, b5, dim
7
	5P (Perfect 5th)	12P (Perfect 12th)	Standard 5th
8
	5A (Aug 5th) / 6m (Minor 6th)	13m (Minor 13th)	aug, #5, b13
9
	6M (Major 6th) / 7d (Dim 7th)	13M (Major 13th)	6, dim7, 13
10
	7m (Minor 7th)	14m (Minor 14th)	Dominant 7, m7
11
	7M (Major 7th)	14M (Major 14th)	maj7

```

Per song, no import.

Question 3: A collision with a built-in name: always an error? ANSWER: yes.  validation of text area has red label that appears below it on bad validation.  In the event of collision with existing formula, reiterate the formula and the main name and aliases, in the grammar format, in the error message.

Question 4: Should custom chords appear in the picker's all-chords list, with a marker?  ANSWER: yes, but we don't think a marker is needed at this time.

# Iteration 8

Purpose of this sprint is to replace the simple text display of roo*,low,any.  This will be called tonalBassWidget.  It goes in the same spots just after the tonalSourceSelect.

## Features of a tonalBassWidget

When closed:
  - displays as a button with rounded corners so the whole button is a circle
    - black 2px border
    - text: R,L,A  for Root,Lowest,Any
    - tooltip Root,Lowest,Any
    - styled in CSS stylesheet for easy editing, close to logially similar buttons such as the tonalSourceSelect
    - background color same as tonalSourceSelect

When clicked:
  - opens pop-up floating div/span

In pop-up:
  - top row:
    - | <b>R</b>oot | Single | 5 | X |
    - these are: current selection | style of selection set:
Named,Single,Tiny | number of notes that count towards sending to
Tonal.js | X = close button
  - when X is clicked, pop-up closes
  - When next three rows are clicked, selection is made, Chart>Options
is updated, pop-up closes
  - rows:
    - "Root note is bass (default)"
    - "Lowest pitch is bass"
    - "Any notes are tried as bass"
  - when NamedNotes, "Lowest pitch is bass" is strikethrough,
selecting it selects Any.
  - below these rows, are two more rows with a checkbox each, which do *not* close pop-up:
    - Assume Perfect Fifth
    - Hide mb6 chords
  - next row is "help" which is a link to the helpfile topic, similar
to others, pops up different helpfile topic.

Losing focus to close is probably not worth it because it doesn't
really get focus.  Emphasis will be on clicking one of the three rows
or the X, so we don't need a bunch of handlers.  If it is easy to make
the three rows styled radio buttons, then they would get focus, and
we'd consider the cost.

Bottom row is wrapping text that explains what the tooltip explains today. Something at the top of this text should be the words in bold: "global tonal bass note".

Generally pop-up appears below button left bottom corner, but
respects viewport and shifts up/left as necessary.

Immediately updates global option in Chart>Options and whatever
value command-line gets, and songfile field.

## Request

Analysis of this design goes in 161-it8-analysis.md

Please address focus/closing issues.
Please address best spots for CSS code.  Eschew inline styling.
Address if naming convention needs tweaking.

## Design Team decisions

Ditch the gradient on the new closed button.  We want this button tiny.
Ditch display of '*' e.g. 'R*'.  We want the circle button to always be one character.
When NamedNotes, selecting Lowest does flip to Any, which is a global change.  Just make sure it ends up in the text in the pop-up explaining it.

## analysis section 12. Questions - ANSWERS

1. **Lowest on a Named table** (section 5): (a) write `any` as specified, Song-wide; or (b) keep writing `lowest` and only show the fallback? Recommended: (a).
ANSWER: (a)

2. **Closed button letter**: show the mode in effect with `*` on a fallback (recommended), or always the requested mode with the fallback only in the tooltip?
ANSWER: Show the mode in effect, ditch the asterisk (*).

3. **CSS**: (B) move the picker CSS to `tonal-picker.css` first (recommended), or (A) add only the new rules to the JS string?
ANSWER: (B)

4. **Rows as buttons** (not radio inputs) for the three bass rows, because of arrow-key and re-click behaviour: OK?
ANSWER: OK. 

5. **Remove** the Section Printer `bass:root` label and `.tonalBassNote` once the button is in that cell: OK?
ANSWER: OK

6. **Outside click / focus loss** stays out of scope (Escape, X, a row, the circle again, and a Section change close it): OK?
ANSWER: OK

7. **Note count** is `chordDetectNotes.length` (includes the injected Key in Root mode), with the note names in its tooltip: is that the number you meant?
ANSWER: YES.

# Iteration 9

Alongside `/ctb` add `a)ssume perfect 5th` and `h)ide mb6 chords` as siblings of `b)ass note`.  They are toggles, so show the values: `a)ssume perfect 5th [true]`.

Replicate this menu (we believe it can live in `/fpo` without Enabling the plugin) inside `/fpo` so it is like `/fpob -> b)ass note [lowest]` and so on.  Recall that `.` and `,` and Next and refresh etc. at this level change Section, so these menus need to be refreshed accordingly.

It goes after `s)ource note type [tiny]` for example, so consumes three menu lines: b)ass..., a)ssume..., h)ide...

Figure out how to display the value *in effect* since we know the Instrument.  Something like Lowest>Any should do at the bass note level: `b)ase note [lowest>any]`.




