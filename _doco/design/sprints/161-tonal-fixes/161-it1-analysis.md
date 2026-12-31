# sprint-161 Iteration 1: Analysis of Tonal.js chord suggestions: bass/pitch, custom chords, delta symbol

Status: design analysis only. No code in the application was changed. Facts marked "verified" were read from the code or **measured by running Tonal under Node**. Two versions were measured: **6.4.3**, which is what the App uses today (browser: [index.html](../../../../index.html#L53) loads [tonal-6.4.3.min.js](../../../../tonal-6.4.3.min.js); Jest and Node: `node_modules/tonal` is 6.4.3, pinned in [package-lock.json](../../../../package-lock.json)), and **6.20.2**, from the downloaded [tonal-6.20.2.min.js](../../../../tonal-6.20.2.min.js), loaded in a Node `vm` sandbox the same way a browser `<script>` would. Where a result depends on the version it says so; unlabelled Tonal results are identical in both. Throwaway scripts were deleted after use. Anything not measured is labelled "not tested".

Inputs: [161-design.md](161-design.md), [sprint-161.md](sprint-161.md), [sort-before-suggest.txt](sort-before-suggest.txt), [custom-chords.txt](custom-chords.txt), [delta-for-Maj7.txt](delta-for-Maj7.txt).

## 1. Summary

1. **The `Ebmaj7/Bb` bug is not about sorting. It is a display string leaking into Tonal.** With no `noteRoot` placed, [TonalFunctions.js](../../../../TonalFunctions.js#L33) takes the Section Key from `Song.noteIDToNoteName()`, which returns **HTML** such as `E<small>&#9837;</small>`, not `Eb`. That string is put at the head of the note list sent to `Chord.detect`. Tonal cannot parse it, ignores it, and so treats `Bb` (first valid note) as the bass. Reproduced exactly (section 3). It affects **every Key that is not a natural note**, for chord *and* mode suggestions, and the existing Jest tests hid it because their song mock returns a plain `'C'`.
2. **Octave handling depends on the Tonal version, and that explains `sort-before-suggest.txt`.** In **6.4.3** (what we ship) `Chord.detect` uses the **first array element** as the bass and ignores octave numbers. In **6.20.2** it **sorts by actual pitch when octaves are present** (and still uses first-element order when they are not), which is exactly what the txt file describes. So the txt file is right for 6.20.2 and wrong for 6.4.3 (section 4.2). Either way, a version-independent approach is for *us* to sort by MIDI number before calling `detect`; then the result is the same on both versions. Upgrading is a separate decision with side effects (section 4.5).
3. Because of (2), **"turn off root injection" and "send actual pitch" are one decision, not two**: *which note do we tell Tonal is the bass?* Recommended single setting, three values: `root` (today's behaviour, fixed), `lowest` (lowest actual pitch, honest slash chords), `any` (try every note as bass, root-position first). An explicit `noteRoot` always wins, so the existing override is untouched.
4. **Custom chords** are feasible with `ChordType.add()`, but the dictionary is **global, mutable and not idempotent** (adding twice grows it, see 5.2). It needs one owner module that rebuilds from a baseline snapshot on every Song load. Measured: snapshot, `removeAll()`, re-add gives an identical dictionary (106 entries in 6.4.3, 115 in 6.20.2).
5. **Delta (Δ)**: the txt file's recipe does **not** behave as claimed. `ChordType.add` *appends*: detect returns `["Cmaj7","CΔ"]`, not Δ first, and `Chord.get("Cmaj7").symbol` stays `Cmaj7`. A rebuild does make Δ primary, but it would also change autocomplete and the chart alias matching. **Recommended: do not touch Tonal for Δ. Store the Tonal ASCII symbol, and map to Δ at display time** from a small Song-stored list (section 6).
6. Custom chords and Δ both want to mutate the same global dictionary, which is the main strategy conflict in the inputs. The display-layer recommendation removes the conflict (section 7).
7. **Version question (new):** 6.20.2 changes octave handling, adds 9 chord types, and adds extra low-value inversion results (for example `Cmaj7` now returns `["Cmaj7","Emb6/C"]`). Recommendation: fix the root bug and ship the bass setting on **6.4.3** first, and treat the 6.20.2 upgrade as its own step (section 4.5).
8. Questions for the Design Team are in section 10, each with a recommendation. Q1 to Q3 block coding.

## 2. How it works today (verified)

| Fact | Where |
|---|---|
| `getTonalForTable(song, section, tableID, options)` builds the Tonal input and returns `{ rootKey, normalizedNamedNotes, chords, scale, chord, mode, tonalSourceSet, noteRootTablename }`. | [TonalFunctions.js](../../../../TonalFunctions.js#L30) |
| Root choice order: `noteRoot` Note (own table first, then other tables) wins; else for **TinyNote** only, LeadKey if it differs from Key; else the Section Key. | [TonalFunctions.js](../../../../TonalFunctions.js#L33), [Section.getNoteRoot](../../../../Section.js#L293) |
| The root is **unshifted onto the note list** if not already present (string `includes`), then `normalizeChord` de-dupes, sorts by `NOTE_NAMES_ARRAY` order (A, Bb, B, C ...), and **rotates so the root is first**. | [TonalFunctions.js](../../../../TonalFunctions.js#L54), [normalizeChord](../../../../TonalFunctions.js#L118) |
| That array goes straight to `Chord.detect(...)` and `Scale.detect(..., { tonic: rootKey })`. | [TonalFunctions.js](../../../../TonalFunctions.js#L59) |
| Source of notes depends on `SectionNotes.tonalSourceSet`: NamedNote (keys of `namedNotes`, **pitch class only**), SingleNote or TinyNote (`playedNotes` of that style, which carry `midinum` and `row`). | [TonalFunctions.js](../../../../TonalFunctions.js#L85) |
| `getTonalForTable` has **five call sites**, so any new option cannot be plumbed per call site cheaply: two in [NoteTableController.js](../../../../NoteTableController.js#L534) (L534, L1195), [section-printer.js](../../../../section-printer.js#L1018), [SongHeadless.js](../../../../SongHeadless.js#L26), and [tonalPicker-functions.js](../../../../tonalPicker-functions.js#L64) (which the `/fpo` plugin uses). | grep |
| `/fpo` is [TonalPlugin](../../../../plugins/tonal/TonalPlugin.js). Its state is declared in [properties.json](../../../../plugins/tonal/properties.json) and **persisted in `Song.plugins.tonal.properties`** via `exportSongState` / `loadSongState`. Datatypes available: Select, toggle, ObjectArray, IntegerArray, Action. | [PluginProperty.js](../../../../plugins/PluginProperty.js#L117) |
| Stored chords are Tonal symbols (`Cmaj7`). `canonicalizeChordForStorage` stores `Chord.get(x).symbol`. Chart code derives the chord *type* and **strips any slash bass** (`split('/')[0]`). | [chart-tonal-resolver.js](../../../../plugins/chart/chart-tonal-resolver.js#L187), [L237](../../../../plugins/chart/chart-tonal-resolver.js#L237) |
| The chart autocomplete catalog is `ChordType.symbols()`, built **once** when the ChartInput controller is created. | [ChartInput.js](../../../../ChartInput.js#L170), [L344](../../../../ChartInput.js#L344) |
| Pitch convention already matches Tonal: middle C is MIDI 60, Tonal `C4`. `Midi.midiToNoteName(63)` gives `Eb4` (flat spelling by default), consistent with our flat model names. | measured |

## 3. The flat character: root cause (verified)

`Song.noteIDToNoteName(i)` is `getCurrentSection().noteIDToDisplayName(i)`, which returns from `NOTE_NAMES_FLATS` / `NOTE_NAMES_SHARPS` in [Section.js](../../../../Section.js#L8):

```
B<small>&#9837;</small>      // flat key, sharps=false
C<small>&#9839;</small>      // sharp key, sharps=true
```

Those are for the screen. `getTonalForTable` uses one of them as the Tonal root. Run with a real `Section` (`rootID 6`, notes `Eb G D Bb`):

| Case | `rootKey` | `normalizedNamedNotes` | `chords` | first scales |
|---|---|---|---|---|
| Real Section, Key Eb | `E<small>&#9837;</small>` | `["E<small>&#9837;</small>","Bb","D","Eb","G"]` | `["Ebmaj7/Bb"]` | `[" minor"," dorian"]` (empty tonic) |
| Real Section, Key Db, sharps on | `C<small>&#9839;</small>` | `["C<small>&#9839;</small>","Bb","D","Eb","G"]` | `["Ebmaj7/Bb"]` | `[" minor"," dorian"]` |
| Same, root forced to plain `Eb` | `Eb` | `["Eb","G","Bb","D"]` | `["Ebmaj7"]` | `["Eb major","Eb lydian",...]` |

That is the exact `E♭,Bb,D,Eb,G` line in [161-design.md](161-design.md): the first entry is the rendered HTML key, followed by the real notes. Consequences:

- Chord suggestions are wrong (`/Bb` slash chord), and **mode suggestions are wrong too**: the tonic is invalid, so scales come back with an empty tonic name.
- `Note.get('E♭')` (literal Unicode flat) is also **empty** in Tonal, and `Chord.detect(['E♭','G','Bb','D'])` returns `["Gm"]`. So even the "just use ♭" idea would fail. Tonal needs ASCII `b` and `#`.
- Nothing wrong is **persisted**: the `♭` hits in `songs/**` are prose captions and macro labels, not note names. The leak is in memory only.
- Same family of bug, **four more sites** pass the HTML name as `rootNoteName` to the chord/mode canonicalizers in [infinite-neck.js](../../../../infinite-neck.js#L3523) (L3523, L3532, L3563, L3577). When the user types a type-only chord like `maj7`, `composeChordWithRoot` then calls `Chord.get("E<small>...maj7")`, gets empty, and quietly stores the un-rooted type. (Read from the code; the end-to-end effect on stored data was not run.)
- For **TinyNote with a LeadKey**, [`section.getRootKeyLead()`](../../../../Section.js#L86) has the same problem. `Section.getRootNoteName()` and `getLeadNoteName()` already return the raw names (`'Eb'`) and handle `rootIDLead == '-1'`.
- `rootKey` is also compared to note names with `includes`, so even correctly spelled sharps would duplicate a pitch class (`C#` vs `Db`). Compare by chroma, or just use the raw model names (flats), which is what `namedNotes` keys use.

**Fix (small, independent of every other feature):** feed Tonal only raw model names: `section.getRootNoteName()` / `getLeadNoteName()`, or `Constants.noteIDToNoteNameRaw(rootID)`. Add one boundary helper in TonalFunctions that returns a Tonal-safe name or logs and skips (`Note.get(name).empty`), so a display string can never reach `detect` again. The UI keeps `♭` and `♯` as view-only, which is what the design doc asks for. Ship this first; it needs no option or menu.

## 4. feature-sort-pitch-order

### 4.1 What the inputs get right and wrong

| Claim in [sort-before-suggest.txt](sort-before-suggest.txt) | Verdict |
|---|---|
| Tonal "assigns ascending MIDI numbers internally" for pitch classes, so `Bb` becomes the bass after the wrap. | **Wrong as a diagnosis in both versions.** With no octaves the bass is simply the first element (measured 6.4.3 and 6.20.2). In our case the real cause is the unparseable HTML root (section 3). |
| "Include octave numbers (Recommended)" so that Tonal sees Eb as lowest. | **True in 6.20.2, false in 6.4.3** (the version we ship). In 6.4.3 octaves are ignored by `detect` (4.2); they only help once we **sort by pitch ourselves**. |
| "Sort by MIDI before detecting." | **Correct and necessary** if we want pitch to decide the bass. |
| "Strip the slash if you only care about root harmony." | **Conflicts with the goal** (we want Tonal to offer inversions). Also redundant: the chart pipeline already drops the slash bass when deriving the chord type. Do not strip in the suggestion list. |

Also: the current "note order, not pitch order" sort in `normalizeChord` plus rotate-to-root **is** a correct root-first close voicing for pitch classes. It only produced a wrong order when the root string failed to match (`indexOf(rootKey) === -1` returns the A-based sort unrotated).

### 4.2 How `Chord.detect` treats order and octaves (measured, both versions)

| Input | 6.4.3 (shipped) | 6.20.2 |
|---|---|---|
| `['Eb','G','D','Bb']` (no octaves) | `["Ebmaj7"]` | `["Ebmaj7","Gmb6/Eb"]` |
| `['Bb','D','Eb','G']` (our A-based order, no rotation) | `["Ebmaj7/Bb"]` | `["Ebmaj7/Bb","Gmb6/Bb"]` |
| `['Eb4','G4','D4','Bb4']` (D4 is lowest, listed 3rd) | `["Ebmaj7"]` (octave ignored, first is bass) | `["Ebmaj7/D","Gmb6/D"]` (lowest pitch is bass) |
| `['D4','Eb4','G4','Bb4']` (same notes, sorted) | `["Ebmaj7/D"]` | `["Ebmaj7/D","Gmb6/D"]` |
| `['Eb4','G4','D3','Bb4']` (D3 clearly lowest) | `["Ebmaj7"]` (ignored) | `["Ebmaj7/D","Gmb6/D"]` |
| `['Eb5','Bb3','G4','D4']` (Bb3 lowest, listed 2nd) | `["Ebmaj7"]` (ignored) | `["Ebmaj7/Bb","Gmb6/Bb"]` |
| `['G3','Eb4','Bb4','D5']` | `["Ebmaj7/G"]` | `["Ebmaj7/G","Gmb6"]` |
| `['E3','C4','G4','B4']` | `["Cmaj7/E"]` | `["Cmaj7/E","Emb6"]` |
| HTML root `E<small>&#9837;</small>` + `Bb D Eb G` | `["Ebmaj7/Bb"]` | `["Ebmaj7/Bb","Gmb6/Bb"]` (**the bug reproduces in both**) |
| Unicode `['E♭','G','Bb','D']` | `["Gm"]` | `["Gm"]` |
| each of the four notes tried as first, merged (6.4.3) | `["Ebmaj7","Ebmaj7/G","Ebmaj7/Bb","Ebmaj7/D"]` | not run |
| `['C','E','B']` with `{ assumePerfectFifth: true }` | `["Cmaj7"]` (`[]` without it) | `["Cmaj7"]` (without it: not run) |

In **6.4.3 only the first element matters**; "pitch order" is a way for us to *choose* it. In **6.20.2** octave-bearing input is ordered by Tonal itself. Behaviour for input that **mixes** names with and without octaves was not tested in either version, so never mix them. The extra `Xmb6/...` entries in the 6.20.2 column are new chord types (4.5), not an octave effect.

### 4.3 One setting instead of two: "Tonal bass note"

The design doc asks whether "turn off root injection" is the same feature as "send actual pitch". Mostly yes: both answer which note leads the array. Proposed values:

| Value | Meaning | Notes array | Works for |
|---|---|---|---|
| `root` (default; today's behaviour, after the fix) | Root (noteRoot, else TinyNote LeadKey, else Section Key) is **injected** and forced to be bass. | Pitch-class names, rotated root-first (current `normalizeChord`). | All source sets |
| `lowest` | No Key injection. The **lowest actual played pitch** is the bass. Honest slash chords. | Played notes converted `midinum -> Tonal name` (`Midi.midiToNoteName`), sorted ascending by `midinum`. | SingleNote, TinyNote. **NamedNote has no pitch**, so it falls back to `any`. |
| `any` | No Key injection, bass unknown. Run `detect` once per candidate bass, merge, put root-position (no `/`) results first. | Pitch-class rotations. | All source sets |

Rules that keep the user's override intact:

- **An explicit `noteRoot` always wins**, in every mode: it is injected and forced to bass. This is the "bass table tells the guitar table the root" feature, and it is untouched. `noteRootTablename` stays in the result.
- In `lowest`, if `noteRoot` is placed, give the root a pitch **below the lowest played note** (the highest MIDI number below it with the right pitch class) so it sorts first.
- With `root`, pitch is irrelevant to `detect` (the root is already first, pitch-class names, no octaves). That works the same in both versions and is why `root` should stay on pitch classes.
- For `lowest`, **sort by `midinum` ourselves and send octave names**. On 6.4.3 the sort is what makes the bass correct; on 6.20.2 it is redundant but harmless. This keeps the feature independent of the Tonal upgrade.
- Mode suggestions: `Scale.detect` also uses `{ tonic: rootKey }`. Whether the injected pitch class should be removed from the scale note set when the setting is not `root` is **not tested**; Tonal's exact-match behaviour needs a quick experiment first. Recommendation: the setting governs **chord** detection in v1, and `Scale.detect` keeps the Key as tonic (a "mode of the Key" is meaningless without a tonic). See Q3.

### 4.4 Granularity, storage and UI

**Granularity:** the design doc asks about song, instrument or section. Recommendation: **per Song**, stored as a new Select property in [properties.json](../../../../plugins/tonal/properties.json) (so it persists in `Song.plugins.tonal.properties` for free). Reasons: the per-Section and per-instrument override already exists, as the `noteRoot` marker and `tonalSourceSet`; a per-Song default plus those two overrides covers the cases in the design doc. Keep the door open: pass the value through an `options.bassSource` parameter of `getTonalForTable`, so a per-table value can later come from `SectionNotes` exactly as `tonalSourceSet` does, with no refactor.

**How the core function sees it:** five call sites (section 2) and the core module must not import a plugin. Recommendation: a tiny settings holder in TonalFunctions (`setTonalSettings` / `getTonalSettings`, default `root`), written by `TonalPlugin.loadSongState` and `setPropertyValue`, with an explicit `options` argument overriding for tests. This matches the provider-injection style already used in [key-handlers.js](../../../../key-handlers.js). To verify before coding: whether `loadSongState` runs when the plugin is *disabled*, because the picker widget calls `getTonalForTable` regardless of plugin state (Q2).

**Menu:** `/fpoa` already has `I`, `a`, `s`, `A`, `,`, `.`, `N`, `c`, `C`, `m`, `M`, `r`, `h`; **`b` is free**. Add it beside `autoWrite` via `getProperty(...).getMenuNodeSpec(this)` ([TonalPlugin.js](../../../../plugins/tonal/TonalPlugin.js#L286)). The test that pins the menu shape ([tonal-plugin.test.js](../../../../_tests/jest/tonal-plugin.test.js#L116)) and the help text must be updated.

**Picker status:** the picker already has a source-set `<select>` ([tonalPicker.js](../../../../tonalPicker.js#L384)). No new control. Put the active setting and the actual root in that label's `title`, and show a small marker **only when the setting is not the default**. The result already carries `rootKey` and `noteRootTablename`, so the tooltip can say "root: Eb (Key)" or "root: B (noteRoot on BASS_1)". A read-only border is not needed.

### 4.5 Tonal 6.4.3 versus 6.20.2 (measured)

| Area | 6.4.3 (shipped) | 6.20.2 (downloaded) |
|---|---|---|
| Bass when octaves are present | First array element; octaves ignored. | Lowest actual pitch. |
| Bass when no octaves | First array element. | First array element. |
| Chord dictionary size | 106 types | 115 types (`ChordType.all()`) |
| Extra `detect` results | `["Cmaj7"]`, `["Dmaj7"]` for `C E G B`, `D F# A Db` | `["Cmaj7","Emb6/C"]`, `["Dmaj7","F#mb6/D"]` (a new `mb6` chord reads the same pitches from another root) |
| `ChordType` / chord-type entries | Keys: `add, addAlias, all, chordType, default, entries, get, keys, names, removeAll, symbols`. | Adds `complexity` and `family` (entries now carry `family`, `complexity`). |
| `maj7` aliases | `maj7 Δ ma7 M7 Maj7 ^7` | `maj7 Δ Δ7 ma7 M7 Maj7 ^7` (adds `Δ7`) |
| `Scale.detect` for `C E G B` | 17 results | 20 results (adds `lydian #6`, `ionian #2`, `lydian #2 #6`); the Western filter in [TonalFunctions.js](../../../../TonalFunctions.js#L129) would still hide them (inferred from the filter list, not run). |
| Delta recipe (`ChordType.add` with `Δ` first) | Appends: `["Cmaj7","CΔ"]`, symbol stays `Cmaj7`. | Same: `["Cmaj7","CΔ","Emb6/C"]`, symbol stays `Cmaj7`. |
| Custom chord `sus2Maj7` | `["Csus2Maj7","Bmb6b9/C"]` | `["Csus2Maj7","GMadd4/C","Bmb6b9/C"]` |
| Snapshot, `removeAll()`, re-add | 106 to 107 (with custom) to 106 | 115 to 116 to 115. Round trip works. Whether `family` / `complexity` survive the re-add was not checked. |
| `Note.get('E♭')` and HTML names | Empty | Empty (**the flat-character bug is not fixed by upgrading**) |
| `Midi.midiToNoteName(63)` | `Eb4` | `Eb4` |
| Delivery | Same IIFE global `Tonal` in a `<script>`, so a drop-in for [index.html](../../../../index.html#L53). | File is 134,611 bytes against 43,119 bytes, about 3x larger. |

What this means for the sprint:

1. **The root bug (section 3) is independent of the version.** Do not wait for an upgrade.
2. **6.20.2 makes the txt file's octave advice true**, but our own MIDI sort gives the same answer on both versions, so the feature does not depend on upgrading.
3. **An upgrade changes suggestion lists.** More inversion entries (`Emb6/C`) push useful chords down the 1..9 limited lists in [tonalPicker-functions.js](../../../../tonalPicker-functions.js#L15), and existing Jest expectations such as `['Cmaj7']` and `['Dmaj7']` in [tonal-functions.test.js](../../../../_tests/jest/tonal-functions.test.js) would fail. The Jest suite was **not run** against 6.20.2.
4. **Browser and Jest must move together.** The browser loads the min file; Jest and Node load `node_modules/tonal`. An upgrade means the `<script>` tag, `package.json` / `package-lock.json`, and the other references to the old file name (only a Sprint 143 document) in one change. The `^6.4.3` range in [package.json](../../../../package.json#L57) already permits 6.20.2 on a fresh install, so the lockfile is what holds Jest at 6.4.3.
5. **Custom chords and Δ are not affected by the upgrade** (same API, same append behaviour).
6. **Open question:** is the unwanted `mb6` noise acceptable, or do we want to filter results with a small deny list when upgrading? See Q8.

## 5. feature-custom-chords

### 5.1 What [custom-chords.txt](custom-chords.txt) gets right

`ChordType.add(intervals, aliases, name)` registers a chord that `Chord.get` and `Chord.detect` then use. Measured: `Chord.get('Csus2Maj7').notes` is `["C","D","G","B"]`, and `detect(['C','D','G','B'])` returns `["Csus2Maj7","Bmb6b9/C"]`. Note the **second entry**: the text's "=> ["Csus2Maj7"]" omits it; it is a built-in reading of the same four pitch classes and is expected.

### 5.2 What it does not say (measured)

| Finding | Consequence |
|---|---|
| `ChordType.add` is **not idempotent**: calling it twice took the dictionary from 106 to 108 entries and `detect` returned `"CΔ"` twice. | Calling it on every Song open would accumulate duplicates. |
| There is **no per-entry remove**. The API is `add`, `addAlias`, `all`, `entries`, `get`, `keys`, `names`, `removeAll`, `symbols`. | Cannot "unload" Song A's chords by name. |
| Snapshot `ChordType.all()` once, then `removeAll()` and re-`add` the snapshot: dictionary returns to 106 entries and `detect` is back to baseline. | **A rebuild from a baseline is the safe lifecycle.** |
| The dictionary is a module singleton shared by `Chord`, `ChartInput` and the resolver. | One Song's chords leak into the next Song unless rebuilt. |
| A custom type with the same intervals as a built-in adds a **second** detect result (`CmyMaj7` after `Cmaj7`). Which entry wins on an **alias collision** with a built-in alias was not tested. | Reject or warn on collision (`!ChordType.get(alias).empty`). |
| `ChartInput` builds its autocomplete catalog **once** at controller creation. | Custom chords will not appear in chart autocomplete until the catalog is rebuilt after each dictionary apply. |

### 5.3 Proposed strategy

- Data: `customChords` as an **ObjectArray** property on the Tonal plugin: `[{ "symbol": "sus2Maj7", "aliases": ["maj7sus2"], "intervals": ["1P","2M","5P","7M"], "name": "major seventh suspended second" }]`. It persists in the Song with no format work. Validate every interval with `Interval.get(i).empty`.
- One function, `applyTonalDictionary(customChords)`: take a module-level baseline snapshot **the first time it runs**, `removeAll()`, re-add the baseline, then add the customs. Idempotent, and a Song load always replaces the previous Song's chords.
- Call it from the plugin's `loadSongState`, `resetToDefaults`, and after any edit, then rebuild the ChartInput catalog and refresh suggestions.
- Editing UI for v1: keep minimal. Suggested `/fpo` actions: "add custom chord" taking `symbol intervals...` as one line (for example `sus2Maj7 1P 2M 5P 7M`), "print custom chords", "remove". Whether ObjectArray properties already have an edit path in the menu was not checked (Q5).
- Out of scope for v1: importing from a User/Workbook template ("current feature would be complete if it just were stored in the current Song"), and the Fill plugin's fixed interval table ([FillPlugin.js](../../../../plugins/fill/FillPlugin.js#L128)), which will not generate custom chords.
- Because `Chord.get(rootName + symbol)` is how the resolver turns a stored chord into notes, **stored custom chords resolve for free** once registered, and a Song opened on a machine without the chord simply stores a symbol Tonal cannot parse (the resolver already returns an empty set for that).

## 6. feature-delta-for-maj7

### 6.1 [delta-for-Maj7.txt](delta-for-Maj7.txt) versus measured behaviour

| Claim | Measured |
|---|---|
| `ChordType.add(maj7.intervals, ["Δ", ...])` makes Δ the primary symbol; `Chord.detect` gives `"CΔ"` first. | **No.** After the add, `detect` returns `["Cmaj7","CΔ"]`; after a second add, `["Cmaj7","CΔ","CΔ"]`. `ChordType.get('maj7').aliases` does show Δ first, but detect output does not follow it. |
| `Chord.get("Cmaj7").symbol` becomes `"CΔ"`. | **No.** It stays `"Cmaj7"`, and `Chord.get("CΔ").symbol` echoes `"CΔ"`. |
| Tonal already recognises Δ (U+0394) as input. | **Yes.** The built-in entry is `maj7 Δ ma7 M7 Maj7 ^7`. The increment sign U+2206 is not in the dictionary string, so it would not be recognised (read from the bundle, not run). |
| Extended types (maj9, maj13) need the same treatment. | True; the built-ins are `Δ9`, `Δ#4` etc. as aliases already. |
| What does work: `removeAll()` then re-adding the snapshot with `Δ` moved first for `major seventh`. | `detect` returns `["CΔ"]` only. |

So a working Tonal-level Δ needs the rebuild, which has side effects (6.2).

### 6.2 Side effects of making Δ the Tonal primary symbol

- `ChartInput` completion is `ChordType.symbols()`, which would list `Δ` instead of `maj7`; typing `maj7` would no longer prefix-match.
- Stored chords become `CΔ`. `chordTypeFromStoredChord` then returns `Δ`, and `CHART_CHORD_ALIASES['4,7,11']` in [chart-aliases.js](../../../../plugins/chart/chart-aliases.js#L12) is `['maj7','M7','Maj7']`, so it would no longer match the fixed option (read from the code; not run).
- Songs would store a mix of `Cmaj7` and `CΔ` over time.
- It shares the global dictionary with custom chords (section 7).

### 6.3 Recommendation: display layer, Tonal untouched

- **Store the Tonal ASCII symbol** (`maj7`); convert to Δ **only when rendering**. No migration, no dictionary change, autocomplete and chart matching unaffected.
- A small ordered list `chordDisplay`, an ObjectArray property on the Tonal plugin so it is stored in the Song: `[{ "type": "maj7", "display": "Δ" }, { "type": "maj9", "display": "Δ9" }, ...]`. Ship defaults; later the user edits it (the design doc's "simple list we can edit").
- One function, `formatChordForDisplay(symbol, displayList)`, that rewrites only the **type part after the root** and keeps the slash bass. Call it at render points: the picker chord lists ([tonalPicker.js](../../../../tonalPicker.js#L291)), the `/fpo` summaries ([tonalPicker-functions.js](../../../../tonalPicker-functions.js#L88)), and chart/caption rendering (list to be confirmed in Iteration 2).
- Display text must be escaped like any plugin string; `Δ` is a plain Unicode character, so no HTML entity is needed.

## 7. Conflicts between the input files, and proposed fixes

| # | Conflict | Proposed resolution |
|---|---|---|
| C1 | sort txt: octave numbers make Tonal pick the bass. Measured: true in 6.20.2, ignored in 6.4.3 (the shipped version). | Treat pitch as **our** sort key (4.3) so the result is identical on both versions; decide the upgrade separately (4.5). |
| C2 | sort txt option 3 (strip slash) versus the sprint goal of seeing inversions. | Do not strip. The chart pipeline already derives the type without the slash. |
| C3 | Design doc frames "root injection off" and "actual pitch" as separate; the txt frames pitch as the fix for a bug that is really HTML. | Fix the HTML first (section 3), then one setting `root | lowest | any` (4.3). |
| C4 | delta txt (mutate Tonal) versus custom-chords txt (mutate Tonal): two features, one global dictionary, two incompatible lifecycles (`add` accumulates; rebuild replaces). | Δ is a **display layer** (6.3); only custom chords touch the dictionary, through one idempotent `applyTonalDictionary`. |
| C5 | delta txt expects `Chord.get('Cmaj7').symbol === 'CΔ'`; custom txt expects `detect(...) === ['Csus2Maj7']`. Both measured differently. | Do not write tests from the txt expectations; use the measured values in sections 4.2, 5.1 and 6.1. |
| C6 | Both txts say "run once at app init". Our dictionary must be **per Song** (Song A's custom chords must not appear in Song B). | Apply on every Song load from the baseline snapshot. |
| C7 | sort txt sample uses `notes.sort(...)` (mutates the input), and names with octaves from strings. We hold MIDI numbers already. | Convert from `midinum` with `Midi.midiToNoteName`; do not mutate Section data (copy first). |

## 8. High-level strategy and ordering for Iteration 2

Each step is independently shippable. Steps 1 and 2 need no design decisions and should not wait on any question.

1. **Root name bug.** Use raw model names in `getTonalForTable` (and the four `linkToSection*` sites). Add the Tonal-safe-name boundary helper. Add a Jest regression using a **real `Section`** (not the plain-name mock) for flat and sharp keys, for TinyNote LeadKey, and a guard that no `<` or `&` character can reach `Chord.detect`. Expected after fix: `Ebmaj7` and `Eb major` suggestions for the reproduced case.
2. **Make the order explicit.** Replace the implicit "rotate to root" with an explicit builder that returns `{ notes, bassName }`, so steps 3 and 5 plug in without more edits to `getTonalForTable`.
3. **Bass setting.** New Select property (`root`, `lowest`, `any`) in [properties.json](../../../../plugins/tonal/properties.json), `b` item in `/fpoa`, settings holder in TonalFunctions, `lowest` and `any` paths, picker tooltip, updated menu-shape test and help text.
4. **Custom chords.** Property, `applyTonalDictionary`, baseline snapshot, hooks on load/reset/edit, ChartInput catalog rebuild, collision and interval validation, minimal edit commands.
5. **Delta display.** Property with defaults, `formatChordForDisplay`, call at the render points.

Jest plan (headless, per repo convention, no JSDom): use `jest` imports from `@jest/globals` where mocks are used; run the pre-checkin command from [.github/copilot-instructions.md](../../../../.github/copilot-instructions.md). Test the dictionary rebuild by comparing `ChordType.all().length` before and after repeated `applyTonalDictionary` calls, because this is the property that silently regresses. Because the dictionary is a singleton, each test that applies custom chords should reset to the baseline in `afterEach`.

Acceptance checks for the browser (not Jest):

- Key Eb, named notes `Eb G Bb D`, no `noteRoot`: suggestion list leads with `Ebmaj7`, modes start with `Eb ...`.
- Same, `noteRoot` placed on a bass table at `G`: suggestions reflect G as bass, regardless of the bass setting.
- `lowest` with SingleNote notes where G is the lowest played pitch: `Ebmaj7/G` is offered.
- Custom chord survives Save, reopen, and disappears when a different Song is opened.
- `maj7` shows as Δ in the picker and `/fpo` summaries while the stored value remains `Cmaj7`.

## 9. Risks

- The fix changes suggestions for every flat or sharp Key Song. That is a correction, but the Jest expectations that were written against the plain-name mock will not change, which is why the regression test must use a real Section.
- A module-level settings holder and a global dictionary are both singletons: Jest runs `--runInBand`, so tests must reset them.
- `lowest` depends on `midinum` being present and numeric on played notes. [Note.js](../../../../Note.js) does not define it; it is set by the table, Fill, Arpeggio and Clip code. Notes without it (for example older recorded data) should drop out of the pitch path and fall back to `any` rather than throw. Not verified for every writer.
- Scale detection semantics when the Key is not injected are untested (4.3).
- Upgrading to 6.20.2 changes suggestion lists and would break existing Jest expectations; mixing octave and non-octave names in one `detect` call is untested in both versions (4.2, 4.5).

## 10. Questions for the Design Team

| # | Question | Recommendation |
|---|---|---|
| Q1 | Single setting `root ; lowest ; any`, with `noteRoot` always overriding, or keep two separate toggles? | Single setting (section 4.3). Two toggles produce combinations that mean the same thing to Tonal. |
| Q2 | Should the bass setting apply when the Tonal plugin is **disabled**? The picker widget works without the plugin. | Yes: setting is Song data and the picker is core UI. Needs a check of when `loadSongState` runs for disabled plugins. |
| Q3 | Does the setting also change **mode** suggestions, or chords only? | Chords only in v1; modes keep the Key as tonic until the `Scale.detect` experiment is done. |
| Q4 | Per Song, or also per instrument/Section? | Per Song now; keep `options.bassSource` so a per-table value can be added like `tonalSourceSet`. |
| Q5 | How should users edit `customChords` and `chordDisplay` in v1? | Command-line actions for add/remove/print, plus hand-editing the Song JSON. A form UI is a later sprint. |
| Q6 | Pass `{ assumePerfectFifth: true }` to `Chord.detect` so chords with an omitted fifth (`C E B`) are found? | Out of scope for this sprint; note as a possible follow-up. |
| Q7 | Spell output with sharps when `Section.sharps` is true? Today suggestions are always flat-spelled (`Db`, never `C#`). `Midi.midiToNoteName(m, { sharps: true })` supports it. | Keep flat in v1; revisit with the display-layer work. |
| Q8 | Upgrade the shipped Tonal to 6.20.2 in this sprint? | Not as a prerequisite. Do steps 1 to 3 of section 8 on 6.4.3 (the results are identical on both). If wanted, upgrade as a separate step with Jest expectations re-baselined and a decision on the extra `mb6` inversions (4.5). |
