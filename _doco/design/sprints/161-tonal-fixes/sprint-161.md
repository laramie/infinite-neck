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

  - "Iteration 4" (planned, not coded): Tonal options on Chart > Options (`assumePerfectFifth`, and so on), and a `/ct` command-line chooser.
    - See input: [design document](161-design.md), Iteration 4
    - Waiting on: answers to the questions in [161-it3-implementation-report](161-it3-implementation-report.md) section 7.4 and [161-it1-analysis](161-it1-analysis.md) Q1 to Q8.


