# sprint-159-note-art

sprint number: 159

sprint shortname: note-art

date: 20261127

Index of all sprints for reference: [sprint planning index](../../../lifecycle/sprints.md)

## Purpose

Purpose of this sprint is to: 
- Add features to support using Notes as art, to make more memorable chord, progression, and mode representations. Specifically, note roles and pitch values should be able to have distinct borders to set them appart as more and less important.
- Add note borders that support guilded, illuminated, curlicue, sketchy, and other hand-drawn looks.
- Possibly allow editing of border and cell spacing to make emphasized or irregular layouts of groups of notes, still in the grid of the neck.
- Possibly allow this editing through a property editor popup like the color and hatch pop-ups with more controls.

## Sprint document locations

- [Iteration 1 design document](159-it1-design.md) 
- [Iteration 1 analysis 3](./159-it1-analysis-3.md) Copilot analysis which was used to inform the design.
- [Iteration 1 Implementation report](./159-it1-round-4-implementation-report.md) Details what was actually built in Iteration 1.
- [Iteration 2 design document](159-it2-design.md)

## Iterations

  - "Iteration 1": Define the scope of the first deliverable, focusing on images as borders per note role.  Round 4 implemented borders as slice-9 and as an `::after` overlay.
  - "Iteration 2": Discover whether we can apply the note role and palette picker via background image.
    - answer in [159-it2-analysis-1.md](159-it2-analysis-1.md)
  - "Iteration 3": [Iteration 3 Design](159-it3-design.md)
    - Simplify design.
