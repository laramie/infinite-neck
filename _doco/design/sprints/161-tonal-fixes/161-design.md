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

We will answer questions before this Iteration is coded.

We will plan to have: 
  - options on Chart > Options, e.g. in `#sectionPrinterChartOptions` after addTransposedRootToChord *rather than* as proposed inside the `/fpo` somewhere.  This way, it will not invoke the plugin at all, but makes sense for the Chart.  It will affect the Tonal widgets, but is an obvious UI place for it, and can be stored in the song adjacent to where these other Chart options are stored.
  - We definitely want the feature pointed to (Q6  Pass `{ assumePerfectFifth: true }` to `Chord.detect` so chords with an omitted fifth (`C E B`) are found? ). This is half of our missing/added chords wishlist.
  - We will want a command-line chooser for these options in `/ct` for `c)hart -> t)onal options` so that macros can set them.  We don't need edit or CRUD, just selection.  We don't need command-line options for the existing options, except for "Strip Tonal roots (view only)" and "Add transposed root to chords" for macro use.  The others are all part of GUI flow.
  - In the implementation report (follow the pattern) for Iteration 3, please include a section critiquing these Iteraion 4 ideas, and make and suggestion or propose further questions.

