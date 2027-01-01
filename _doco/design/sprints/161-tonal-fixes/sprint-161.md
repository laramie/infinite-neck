# sprint-161-tonal-fixes

sprint number: 161

sprint shortname: tonal-fixes

date: 20261231

Index of all sprints for reference: [sprint planning index](../../../lifecycle/sprints.md)

## Purpose

Purpose of this sprint is to: 

## Sprint document locations

- [design document](161-design.md) 

## Iterations

  - "Iteration 1": Define the sprint, and choose features. 
    - See input file [design document](161-design.md) 
    - See output analysis: [161-it1-analysis](161-it1-analysis.md) 

  - "Iteration 2": Root bug fix (flat character / HTML key sent to Tonal.js), on the current Tonal.js 6.4.3, before installing 6.20.2.
    - See input analysis: [161-it1-analysis](161-it1-analysis.md), section 3 and section 8 step 1
    - See output report: [161-it2-implementation-report](161-it2-implementation-report.md)

  - "Iteration 3": Install Tonal.js 6.20.2 (browser `<script>` and `package.json` for Jest), re-baseline tests, QA recipes, and review the Iteration 4 specs for preliminary work.
    - See input: [design document](161-design.md), Iteration 3
    - See output report: [161-it3-implementation-report](161-it3-implementation-report.md) (includes the critique of the Iteration 4 ideas and new questions, section 7)
    - See parallel report with the Iteration 4 scope simplified (no `assumePerfectFifth` option, `no5` and `mb6` accepted, filter and custom chords deferred): [161-it3-implementation-report-simpler](161-it3-implementation-report-simpler.md)

  - "Iteration 4": One Tonal option, the Tonal Bass Note (root / lowest / any), per Song, on Chart > Options under "Tonal.js: Suggestions", plus a `/ctb` chooser. Also the Chart Input `no5` chord fix (QA recipe 10), and a CSS wrap fix for the all-chords list.
    - See input: [design document](161-design.md), Iteration 4
    - See output report: [161-it4-implementation-report](161-it4-implementation-report.md)
    - QA: the wrap fix did not work (no break opportunities between the chord spans); see [161-it5-analysis](161-it5-analysis.md) section 1.

  - "Iteration 5" (analysis only, not coded): suggestion filters (no5 / assume perfect fifth, mb6, slash) and the Δ display substitution, plus the wrap fix.
    - See input: [design document](161-design.md), Iteration 5
    - See analysis: [161-it5-analysis](161-it5-analysis.md)

## Later sprint / deferrals (Sprint 161)

Decided out of scope for this sprint, in the Iteration 4 discussion:

- **Added and filtered chords**: a filter box and custom chords (`ChordType.add` is global and non-idempotent, see [161-it1-analysis](161-it1-analysis.md)), and making the hardcoded Western-mode filter visible on Chart > Options.
- **`Emb6/C` filter**: a view filter that hides the extra `mb6` reading. For now `mb6` chords are allowed and left as is.
- **`assumePerfectFifth`**: not an option. `no5` forms work out of the box (suggested in Chart Input since it4). If wanted later, it is a possible *view filter*.
- **Delta (Δ) display checkbox**: Δ is a display layer, not coded. Not part of the Tonal Bass Note select.
- **Per-table or per-Section bass note**: the setting is per Song only.
- **Tutorial / Workbook**: strict mode may not reach the new option; left alone.


