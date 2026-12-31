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
(not defined yet)