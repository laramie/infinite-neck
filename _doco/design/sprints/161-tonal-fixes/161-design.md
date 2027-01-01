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

