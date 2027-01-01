# Sprint 161: custom chords analysis (later sprint)

Back to [sprint-161](sprint-161.md). Related: [161-it1-analysis](161-it1-analysis.md) (`ChordType.add` is global and non-idempotent), [161-it3-implementation-report](161-it3-implementation-report.md) (Q8: custom chords in `chartOptions` or their own Song field).

Analysis only. No code was changed.

## Question

How do we add user chords such as `Cmaj7sus2` (C, D, G, B), which Tonal.js leaves out? A textarea, or a widget that associates notes with a name, or a formula with a name?

## Probe results (Tonal 6.20.2)

| Probe | Result |
|---|---|
| `Chord.detect(['C','D','G','B'])` | `["GMadd4/C","Bmb6b9/C"]` (no `Cmaj7sus2`) |
| Types with both `2M` and `7M` | none; the only sus2 types are `sus2` and `sus24` |
| `ChordType.add(['1P','2M','5P','7M'], ['maj7sus2','M7sus2'], 'major seventh suspended second')` | count 115 to 116 |
| `Chord.get('Cmaj7sus2')` after add | notes `C D G B`, intervals `1P 2M 5P 7M` |
| `detect` `C D G B` after add | `["Cmaj7sus2","GMadd4/C","Bmb6b9/C"]` |
| `detect` `D G B C` after add | `["Cmaj7sus2/D","GMadd4/D","Bmb6b9/D"]` (slash bass works) |
| Second identical add | count 116 to 117 (not idempotent) |
| Add with alias `maj7` | silently takes over the built-in name: `Cmaj7` became `C E G Bb` |

Conclusions:

- One `ChordType.add` entry covers all 12 roots, so a custom chord is stored as intervals from the root, not as a note list.
- Alias collisions with built-ins must be rejected, not allowed through.
- Adding twice duplicates the type, so one module must own the dictionary.

## Recommendation

### Input: textarea first, notes helper later

A widget pairing notes with a name is not enough alone: notes only mean something relative to a root, so the tool must pick a root and convert to intervals anyway.

A textarea with one chord per line is easy to edit, copy, paste and diff:

```
maj7sus2, M7sus2, Δsus2 = 1P 2M 5P 7M
```

The first name is the primary name, the rest are aliases.

A later optional "From notes" helper: type `C D G B`, the first note is the root, and the field fills in `1P 2M 5P 7M`. The user types the name.

### Storage: a new Song field, not `chartOptions`

- `Song.customChords: [{ name, aliases, intervals }]`. It is a list, not a scalar option.
- Schema entry in [bin/song-file-schema.js](../../../../bin/song-file-schema.js).
- Per-Song only for now, consistent with the earlier decision. Import from a user template or the Workbook can come later.

### Runtime: one owner module

Because `ChordType.add` is global, one module owns the Tonal chord dictionary. On every Song load or edit it:

1. snapshots the baseline dictionary once at startup (`ChordType.all()`),
2. calls `removeAll()`,
3. re-adds the baseline, then the Song's custom chords.

Then it rebuilds the suggestion catalog in [ChartInput.js](../../../../ChartInput.js), clears the note-table caches, and calls `sectionChanged()`. This prevents custom chords leaking between Songs.

`canonicalizeChordForStorage` in [plugins/chart/chart-tonal-resolver.js](../../../../plugins/chart/chart-tonal-resolver.js) uses `Chord.get`, so it gets custom names for free.

### Validation (on Apply, per-line errors beside the textarea)

- Reject aliases that collide with a built-in or another custom chord.
- Reject intervals Tonal does not parse.
- Reject an interval set that already exists as a type (suggest an alias on the built-in instead).
- Reject empty names, and names containing `/`, spaces or HTML.

### Interactions with existing work

- The `Δ` display option applies to custom chords only if `Δ` is listed as an alias; otherwise they print as typed.
- The deferred exclude box and the visible Western-mode filter sit next to the custom-chords box in a Chart Options group.
- Custom chords appear in `detect` results. The `assumePerfectFifth` and `mb6` filters do not touch them.

## Suggested split

1. Song field, schema, owner module, textarea and validation; Jest covering the reset-per-Song behaviour.
2. The "From notes" helper.
3. The exclude and added chords box, together with the Western-mode filter.

## Open questions

1. Textarea first, then the helper?
2. Per-Song only for now, with Workbook import later?
3. A collision with a built-in name: always an error, or an explicit "override" line?
4. Should custom chords appear in the picker's all-chords list, with a marker?
