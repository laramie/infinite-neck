# sprint-161 Iteration 3: Implementation report (simpler), with the Iteration 4 scope reduced

This is a parallel to [161-it3-implementation-report](161-it3-implementation-report.md). It does not replace it. The upgrade work is identical, so section 1 only summarizes it. Sections 2 to 7 restate the Iteration 4 critique and recommendations after the simplifications written into [161-design.md](161-design.md) (Iteration 4, "Defer for now" paragraph).

No code changed for this document.

## 1. Iteration 3 as delivered (unchanged; details in the main report)

- Web app and Jest both run Tonal **6.20.2** ([index.html](../../../../index.html#L50), [package.json](../../../../package.json), lockfile). `tonal-6.4.3.min.js` is kept for rollback.
- Jest: **101 suites, 1572 tests, all passing**, after re-baselining 9 chord expectations that gained the extra `mb6` reading (`Cmaj7` now returns `["Cmaj7","Emb6/C"]`). The full table is in main report section 3.
- Nothing in the application code changed; it takes `Tonal` from the global (browser) or `import('tonal')` (Node).
- Browser QA has not been run yet (recipes in section 2 below).

## 2. Browser QA recipes (trimmed, and updated for the simplifications)

Hard-reload first (Ctrl+Shift+R) so the cached 6.4.3 script is not used.

| # | Recipe | Expected |
|---|---|---|
| 1 | Console: `Tonal.ChordType.all().length` | `115` |
| 2 | Console: `Tonal.Chord.detect(['C','E','G','B'])` | `["Cmaj7","Emb6/C"]` |
| 3 | Network tab | Only `tonal-6.20.2.min.js` loads; no 6.4.3 file, no CDN request. |
| 4 | Key Eb, named notes Eb G Bb D, no `noteRoot`, `/fpoa` | `Ebmaj7` first, then `Gmb6/Eb`; first mode starts `Eb`; no `Ebmaj7/Bb`. |
| 5 | Same notes, `noteRoot` G | `Ebmaj7/G` is offered. |
| 6 | Sharp-spelled Key (Db), major-seventh notes | Chord named from `Db`; no empty tonic in the mode list. |
| 7 | TinyNote with LeadKey D, notes D F# A Db | `Dmaj7` first. |
| 8 | `/fpoa` accept first chord | Writes `Cmaj7` (not the `mb6` reading) to the chart chord. |
| 9 | **New:** Key C, named notes C E B (no fifth), `/fpoa` | `Cmaj7no5` is listed. This is the accepted behaviour now (section 3); there is no option to switch it. |
| 10 | Chart > Input: type `Cma`, then `Cmaj7no5` | Autocomplete shows the larger 6.20.2 catalog; both accepted. |
| 11 | Chart > Chart with a `Cmaj7` chord; toggle "Strip Tonal roots (view only)" and "Add transposed root" | Strips to `maj7`; root reappears with Add on. |
| 12 | Open an older Song, step through Sections | No console errors; chords and modes display. |

If recipe 2 or 4 shows only one reading, the browser is still on the cached 6.4.3 file.

## 3. Decisions recorded from the design doc

| Topic | Decision | Consequence |
|---|---|---|
| `mb6` readings such as `Emb6/C` (main report section 4) | **Option A: leave as is.** Stay compatible with Tonal.js. | The Jest expectations from section 1 stand. No filter code. |
| Filtering, and custom chords | **Deferred to a later sprint.** They are grouped: one box for *added* chords, one box for *filtered* chords, on Chart > Options. The existing hardcoded filter for Western modes should be surfaced in the same later work. | Custom chords (and the `ChordType.add` global-state risk in Iteration 1) are **out of Iteration 4**. |
| `assumePerfectFifth` (Iteration 1 Q6) | **No option.** | `getTonalForTable` keeps calling `Chord.detect` with default options. |
| `*no5` chords | **Accepted in the lists.** | On 6.20.2, `C E B` gives `Cmaj7no5`, `C Eb Bb` gives `Cm7no5`, `C E Bb` gives `C7no5`. No example was found that needs the option (matches my probe in main report section 7.2). |
| `/ct` (`c)hart -> t)onal options`) | Only the **new** Chart > Options go to the command line. "Strip Tonal roots (view only)" and "Add transposed root to chords" stay **GUI only**. | See the note on the conflicting wording in section 7, question 1. |

Evidence behind the `no5` decision, for the record (6.20.2, default `detect`): `C E B` gives `["Cmaj7no5"]`; `C Eb Bb` gives `["Cm7no5"]`; `C E Bb` gives `["C7no5"]`. With `assumePerfectFifth` the only changes were to replace `no5` with the plain name, and for `C E Bb` to add the plain name as a second entry. So dropping the option loses no chord, only the plain spelling.

## 4. What is left in Iteration 4

After the deferrals, **the list of new Chart > Options is empty**: `assumePerfectFifth` is dropped, the filter and custom chords are deferred, and the two display options already exist and are excluded from `/ct`. So Iteration 4 as literally written would build a `/ct` chooser with nothing to choose. This is the main thing to settle.

The features still open in the sprint ([161-design.md](161-design.md), Iteration 1 analysis) are:

| Candidate | What it is | Fits "option on Chart > Options + `/ct`"? |
|---|---|---|
| **Tonal bass note** (Iteration 1 analysis section 4.3, Q1) | One three-way setting, `root` (today) / `lowest` (lowest actual pitch, honest slash chords) / `any` (try each note as bass). An explicit `noteRoot` always wins. | **Yes.** One `<select>`, a Song-level value. This is the feature the sprint originally set out to add ("turn off root injection", "send actual pitch"). |
| Delta display for `maj7` | Display layer only: store Tonal's ASCII symbol, map to `Δ` at print time (Iteration 1 analysis section 6). | Yes, as a checkbox, but it is a separate display feature with its own list to store; it does not need Tonal changes. |
| Custom chords, filter box | Deferred (section 3). | Not this iteration. |

## 5. Critique of the Iteration 4 ideas, re-done (what survives of the earlier critique)

Numbers refer to the points in main report section 7.2.

| Earlier point | Status now |
|---|---|
| 1. Display options and detection options are mixed in one list | **Still applies.** Put the new option under its own sub-heading ("Tonal: suggestions") away from the two display checkboxes, and prefix its key `tonal...`. |
| 2. `add` only works when `strip` is on; `/ct` must respect that | **Gone.** Those two options are GUI only, so the macro interdependency never arises. The GUI greying-out stays as is. |
| 3. `assumePerfectFifth` is not a clean win | **Gone.** The option is not added. |
| 4. How options reach Tonal (five `getTonalForTable` call sites) | **Still applies, and is now the main design point.** Read the value inside `getTonalForTable` through one helper, `getTonalDetectOptions(song)`, with a default. No call-site changes. |
| 5. Song-file compatibility | **Still applies, lighter.** Add the default to `songDefaults` ([SongPersistence.js](../../../../SongPersistence.js#L280)) and a tolerant read in `getEffectiveSongChartOptions` ([section-printer.js](../../../../section-printer.js#L153)). The default is the old behaviour (`root`), so older Songs are unchanged. |
| 6. Caches, the `ChartInput` catalog, custom-chord rebuild | **Gone for Iteration 4.** Without custom chords `ChordType` is never mutated, so the catalog ([ChartInput.js](../../../../ChartInput.js#L170)) stays valid. It returns with the deferred custom-chords sprint. |
| 7. Widget kinds (checkbox vs select) | **Simpler.** One select for the bass note. `formatSongChartFontsizeSelectControl` is the closest existing pattern in [section-printer.js](../../../../section-printer.js#L443). |
| 8. Macro surface | **Decided:** new options only. |
| 9. Undo and dirty state | **Unchanged:** `linkToSongChartOption` writes directly; there is no undo or dirty flag for chart options today. |
| 10. Print the options on the Section Printer `noteRoot:` line | **Still optional.** With a bass setting it is genuinely useful (`bass:lowest`), so I would do it. |

New points, because of the simplifications:

- **`/ct` has a precedent in [menu.js](../../../../menu.js#L366):** the `userLogLevel` node is a chooser with children that carry a `value` and `"preserveMenuStack": true`, plus a `vars` caption like `[${userLogLevel}]`. A `t)onal options` node under `c)hart` should copy that shape (three children for `root` / `lowest` / `any`), and `t` is free under `c)hart` (taken: s i n d o c l h). I have not read how `value` reaches the action, so the handler signature is an Iteration 4 first step.
- **`lowest` needs pitch data that `NamedNote` does not have** (Iteration 1 analysis section 4.3): `NamedNote` falls back to `any`. The setting's label and help must say so, or users will think `lowest` is broken for named notes.
- **The `mb6` noise interacts with `any`.** `any` returns every inversion, and 6.20.2 adds more of them. Since the filter is deferred, `any` will look noisy. It does not block the work, but it is a reason to ship `root` (default) and `lowest` first if you want the smallest step.
- **Tests must pin the defaults.** The re-baselined lists (`["Cmaj7","Emb6/C"]`) are the `root` behaviour; an Iteration 4 test should assert the default setting still returns them, so the new code cannot change what Songs show by default.

## 6. Recommendations

1. **Define Iteration 4 as "Tonal bass note" only.** One option (`tonalBassMode`: `root` | `lowest` | `any`, default `root`), on Chart > Options under a "Tonal: suggestions" heading, stored in `Song.chartOptions`, with a `/ct` chooser for it. This is the smallest change that gives the `/ct` chooser something to choose and delivers the sprint's original purpose.
2. **Leave Delta for a later iteration** (display layer, separate list). It is independent and does not touch Tonal.
3. **Read the option inside `getTonalForTable`** via `getTonalDetectOptions(song)`; do not change the five call sites. Keep an explicit `options` override for Jest.
4. **Keep the chord list behaviour as it is:** `mb6` readings and `no5` names stay (decision in section 3). Add one Jest test that documents `C E B` gives `Cmaj7no5` and `C E G B` gives `["Cmaj7","Emb6/C"]` under the default setting, so a later Tonal bump is noticed.
5. **Suggested order inside Iteration 4:**
   1. Persistence default, effective-option read, and the setting helper, with Jest round-trip tests (old Song without the key, Song with each value).
   2. `root` unchanged, then `lowest` (MIDI sort, `NamedNote` fallback), then `any`, each with tests.
   3. The Chart > Options select and its change handler.
   4. The `/ct` chooser.
   5. Optional: the bass setting on the Section Printer `noteRoot:` line, and a picker tooltip.
6. **Defer** to the later "added and filtered chords" sprint: the filter boxes, the custom chords, the hardcoded Western-mode filter becoming visible, `assumePerfectFifth` (if an example ever needs it), and the Delta list.

## 7. Questions

1. **Conflicting wording in [161-design.md](161-design.md).** The first Iteration 4 bullet says `/ct` should include "Strip Tonal roots (view only)" and "Add transposed root to chords" for macro use; the later "Agree that..." paragraph says those stay GUI only. I followed the later paragraph. Confirm, and consider deleting the earlier sentence so the doc does not contradict itself.
2. **Iteration 4 scope:** is the bass note (`root` / `lowest` / `any`) the one option for this iteration, as recommended? If you would rather not do it yet, the `/ct` chooser has nothing to select and Iteration 4 should be re-planned.
3. **Is Delta display in or out** of Iteration 4? Recommended out.
4. **Q1 from Iteration 1:** one three-way setting, or two independent toggles? Recommended one setting.
5. **Mode suggestions (Q3):** does the bass setting affect chords only? Recommended yes; `Scale.detect` keeps the Key as tonic.
6. **Granularity (Q4):** per Song only for now? Recommended yes.
7. **Sharp spelling (Q7):** keep suggestions flat-spelled in this iteration? Recommended yes.
8. **Tutorial / Workbook Songs:** should the bass setting be locked in strict Tutorial mode, as some other Song options may be, or is it just data? I did not check this.
9. **Diagnostics:** do you want the active bass setting printed on the Section Printer `noteRoot:` line (recommended), and a tooltip on the picker?
10. **Backlog note:** shall I record the deferred items in section 6 (item 6) in [sprint-161.md](sprint-161.md) as a "Later sprint" line so they are not lost?

## 8. Open items

- Browser QA of the section 2 recipes.
- Answers to section 7, especially questions 1 and 2.
- `tonal-6.4.3.min.js` stays in the repo for rollback; it is a clean-up candidate.
