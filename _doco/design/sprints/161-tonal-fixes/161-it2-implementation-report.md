# sprint-161 Iteration 2: Implementation report, root-name (flat character / HTML key) fix

Status: implemented and tested on the current Tonal.js (**6.4.3**, unchanged). The Tonal 6.20.2 upgrade is deliberately **not** part of this iteration; it follows.

Inputs: [161-it1-analysis](161-it1-analysis.md) section 3 (root cause) and section 8 step 1; [161-design.md](161-design.md); [sprint-161.md](sprint-161.md).

## 1. The bug, in one paragraph

`Song.noteIDToNoteName()` returns screen HTML such as `E<small>&#9837;</small>`. `getTonalForTable` used it as the Section Key, put it at the head of the note list, and sent it to `Chord.detect` / `Scale.detect`. Tonal cannot parse it and silently ignores it, so with notes `Eb G D Bb` the first valid note (`Bb`) became the bass: `Ebmaj7/Bb`, and mode suggestions came back with an empty tonic. Four `linkToSection*` functions passed the same HTML to the chord/mode canonicalizers.

## 2. What changed

| File | Change |
|---|---|
| [Constants.js](../../../../Constants.js) | New `noteIDToTonalName(noteID)`: the raw ASCII model name (`Eb`, `Db`; flat-spelled, never HTML) for a Section noteID. Accepts numbers and numeric strings, wraps out-of-range IDs, falls back to `A` for non-numeric input (same convention as `noteIdPrefersSharps`). |
| [TonalFunctions.js](../../../../TonalFunctions.js) | `getTonalForTable` now takes the Key from `Constants.noteIDToTonalName(section.rootID)` instead of `theSong.noteIDToNoteName(...)`. The TinyNote LeadKey comes from `section.rootIDLead` the same way (a `rootIDLead` of `-1`, or anything not a non-negative integer, means "follow the Key", as before). |
| [TonalFunctions.js](../../../../TonalFunctions.js) | New private boundary guard `toTonalSafeNoteName(name)`: returns the name only if `Note.get(name)` is non-empty, else `''`. Applied to the Key, the `noteRoot` name, the LeadKey, and every collected note name before `Chord.detect` / `Scale.detect`. A display string can no longer reach Tonal; an unparseable name is dropped (which is what Tonal did silently anyway, minus the wrong bass). |
| [infinite-neck.js](../../../../infinite-neck.js) | The four `rootNoteName` sites (`linkToSectionChartChord`, `linkToSectionChartMode`, `linkToSectionTableChord`, `linkToSectionTableMode`) now use `Constants.noteIDToTonalName(section?.rootID ?? 0)`. Before, typing a type-only chord such as `maj7` in a flat or sharp Key composed `Chord.get("E<small>...maj7")`, got an empty chord, and quietly stored the un-rooted type. |
| [_tests/jest/tonal-functions.test.js](../../../../_tests/jest/tonal-functions.test.js) | 11 new tests (below). |

Not changed, on purpose:

- `getTonalForTable`'s signature. It keeps `theSong` (five call sites); the parameter is now unused for note names and the code comment says so.
- `Song.noteIDToNoteName`, `Section.noteIDToDisplayName`, `Section.getRootKey`, `Section.getRootKeyLead`: they remain the screen-only names. `♭` and `♯` stay view-only, as the design doc asks.
- [NoteTableController.js](../../../../NoteTableController.js#L1119) `getReplayOptionsArray` (`opts.rootKey`): display/replay context, not sent to Tonal.
- [chart-tonal-resolver.js](../../../../plugins/chart/chart-tonal-resolver.js) and [ChartInput.js](../../../../ChartInput.js): already used raw names.
- No Song file format change, no menu or `/fpo` change, no Tonal version change.

## 3. Behaviour before and after (real `Section`, key Eb, named notes `Eb G D Bb`, no `noteRoot`)

| | Before | After |
|---|---|---|
| `rootKey` | `E<small>&#9837;</small>` | `Eb` |
| `normalizedNamedNotes` | `["E<small>&#9837;</small>","Bb","D","Eb","G"]` | `["Eb","G","Bb","D"]` |
| `chords` | `["Ebmaj7/Bb"]` | `["Ebmaj7"]` |
| first mode | `" minor"` (empty tonic) | `"Eb major"` |

Same fix for sharps-spelled Keys (`Section.sharps` true, Key Db): the root is `Db`, not `C<small>&#9839;</small>`.

## 4. One visible side effect

The Section Printer ([section-printer.js](../../../../section-printer.js#L1027)) prints `noteRoot:<rootKey>` and the note list that was sent to Tonal. Those now read `Eb` (ASCII) instead of the old mixed `E♭,Bb,D,Eb,G`. This is intentional: the line shows exactly what Tonal received. If a pretty `♭` is wanted there, it should be a view-only conversion at that line; that was not done, to keep this iteration to the bug fix.

## 5. Tests

New, in [tonal-functions.test.js](../../../../_tests/jest/tonal-functions.test.js). They use a **real `Section`** and a Song whose `noteIDToNoteName` returns the real display HTML, which is what the old mock (a plain `'C'`) could not catch:

1. The display name for Eb really is HTML (documents the hazard).
2. Flat Key Eb: `rootKey` `Eb`, notes `["Eb","G","Bb","D"]`, chords `["Ebmaj7"]`, first mode `Eb major`.
3. Sharps-spelled Key Db: root `Db`, chords `["Dbmaj7"]`, first mode `Db major`.
4. Mode suggestions all start with `Eb ` (no empty tonic).
5. TinyNote LeadKey, sharp- and flat-spelled, comes through as a raw name (`D`, `Eb`).
6. `rootIDLead` of `-1` leaves the Key as the TinyNote root.
7. An explicit `noteRoot` still overrides the Key (`G`, and `Ebmaj7/G` is offered).
8. Boundary guard: an HTML name and a Unicode `E♭` among the notes and as `noteRoot` never reach detect; only `Bb D Eb G` remain and every name matches `^[A-G](b|#)?$`.
9. to 11. `Constants.noteIDToTonalName`: all 12 IDs (numbers and strings), wrapping and fallbacks, never HTML or non-ASCII.

Verification:

- With the fix temporarily reverted (`git apply -R`, then re-applied), 6 of the new tests fail, so they do guard the bug. The 16 other tests in the file passed either way.
- Full pre-checkin run, `node --experimental-vm-modules node_modules/.bin/jest _tests/jest/ --runInBand`: **101 suites, 1572 tests, all passing**.
- The editor reports no errors in the changed files.
- Not run: a browser acceptance pass. Suggested check: Key Eb, named notes `Eb G Bb D`, no `noteRoot`; open `/fpoa` and confirm the chord list leads with `Ebmaj7` and modes start with `Eb`. Then type `maj7` into the chart chord for the same Section and confirm `Ebmaj7` is stored.

## 6. Readiness for the Tonal 6.20.2 upgrade

- This fix is independent of the Tonal version (the HTML root reproduced on both in Iteration 1), so it is safe to install 6.20.2 next.
- **Expect Jest failures after the upgrade, and re-baseline them.** 6.20.2 returns extra inversions, for example `["Ebmaj7","Gmb6/Eb"]` and `["Cmaj7","Emb6/C"]`. The `toEqual([...])` chord expectations in this file, including several of the new tests (2, 3, 5, 6) and older ones, will need updating, or a decision to filter the extra results (Q8 in the analysis). The assertions on `rootKey`, `normalizedNamedNotes`, mode names and the guard test do not depend on the version.
- The upgrade touches the `<script>` tag in [index.html](../../../../index.html#L53) **and** `package.json` / `package-lock.json` (Jest and Node use `node_modules/tonal`, currently 6.4.3); they must move together.

## 7. Open items carried to Iteration 3

- Upgrade to Tonal 6.20.2 and re-baseline expectations (section 6).
- Bass setting (`root` / `lowest` / `any`), custom chords, Δ display layer: Iteration 1 sections 4 to 6, still awaiting Design Team answers (Q1 to Q8).
- Optional: view-only `♭` in the Section Printer root line (section 4).
