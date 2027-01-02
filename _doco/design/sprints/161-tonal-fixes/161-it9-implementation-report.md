# Sprint 161, Iteration 9: Tonal options in the command menus (implementation report)

Back to [sprint-161](sprint-161.md). Input: [161-design.md](161-design.md) Iteration 9.

## What was built

Three lines, in two menus, all on the same Song-wide settings as Chart > Options and the tonalBassWidget pop-up:

| Menu | Lines |
|---|---|
| `/ctb`, `/cta`, `/cth` (Chart > tonal options, [menu.js](../../../../menu.js)) | `b)ass note [lowest>any]` (children `r)oot`, `l)owest`, `a)ny`), `a)ssume perfect 5th [true]`, `h)ide mb6 chords [false]` |
| `/fpoab`, `/fpoa5`, `/fpoa6` (Tonal plugin accept menu, [TonalPlugin.js](../../../../plugins/tonal/TonalPlugin.js)) | `b)ass note [...]` (children `r`, `l`, `a`), `assume perfect <b>5</b>th [true]`, `hide mb<b>6</b> chords [false]` |

Decisions made with the User before coding:

- In `/fpoa` the triggers `a` (auto write) and `h` (help) are taken, so the two toggles use `5` and `6`. In `/ctb` they stay `a` and `h`.
- The lines go in the accept menu `/fpoa` (where `s)ource note type` is), directly after `A  Apply source note type to All sections`, so the `s` / `A` pair stays together.
- The value in effect is computed for the plugin's target Instrument in `/fpoa`, and for the first Instrument of the current Section in `/ctb` (which has no Instrument selector).

## Value in effect

`b)ass note [lowest>any]` means: the Song's choice is Lowest, but the table used for the caption uses Any. The `>` is written as `&gt;` because captions are HTML. Without a table (a Song with no Instrument) the bracket is just the Song's choice. Toggles show `true` / `false`.

| Piece | Where |
|---|---|
| `formatTonalBassMenuValue(requested, effective)` (pure) | [TonalFunctions.js](../../../../TonalFunctions.js) |
| `getTonalBassMenuValue(song, section, tablename)`: runs `getTonalForTable` + `describeTonalBass` for that table | TonalFunctions.js |
| `getFirstTonalTableID(song)`: first Instrument, skipping display-only wired tables | TonalFunctions.js |
| `getTonalToggleMenuValue(song, optionName)`, `TONAL_TOGGLE_OPTIONS` (labels for results) | TonalFunctions.js |
| `getValue` tokens `tonalBassModeInEffect`, `tonalAssumePerfectFifth`, `tonalHide_mb6`; action `toggleTonalChartOption` (`menuItem.value` is the option name, only the two known options are accepted) | [key-handlers.js](../../../../key-handlers.js) |
| Plugin values `bassNote`, `assumePerfectFifth`, `hideMb6` in `resolveValue`; actions `setTonalBassMode:<mode>`, `toggleTonalOption:<option>`; help text lines | TonalPlugin.js |

The existing `tonalBassMode` token (the plain Song choice) is unchanged.

## Refresh when the Section changes

Menu captions are expanded each time the menu is drawn (`expandCaption` in menu.js resolves the `vars` tokens), and the plugin rebuilds its nodes in `getVisibleMenuChildren()`. Section changes from `,`, `.`, `N`, `r)efresh` or the transport therefore give a fresh value with no extra code, as for `source note type`, `chords` and `modes`. The toggles and the bass children stay in their menu after the action (`preserveMenuStack` in `/ctb`, `popOnBang: false` in `/fpoa`), and the writer is `linkToSongChartOption`, which runs `sectionChanged()`, so the charts, the pickers and the circle buttons redraw.

## Verification

- Full Jest: 105 suites, 1693 tests pass.
- `node bin/validate-command-menu.js`: 0 errors (the 6 warnings were there before).
- New tests: [tonal-bass-mode.test.js](../../../../_tests/jest/tonal-bass-mode.test.js) (pure value functions, Single with pitches stays `lowest`, Named and Tiny-without-notes give `lowest&gt;any`, a placed noteRoot gives `any&gt;root`); [tonal-plugin.test.js](../../../../_tests/jest/tonal-plugin.test.js) (menu shape, captions, triggers, actions, value follows the Section); [key-handlers.test.js](../../../../_tests/jest/key-handlers.test.js) (`toggleTonalChartOption`, tokens). The Tonal plugin test mock of infinite-neck.js gained `linkToSongChartOption`.

## Browser QA recipes (not yet run)

1. `/ct` shows three lines: `b)ass note [root]`, `a)ssume perfect 5th [false]`, `h)ide mb6 chords [false]`.
2. `/cta`: the line shows `[true]` and the menu stays open; Chart > Options "Assume Perfect Fifth" is ticked and the pop-up checkbox agrees. `/cth` likewise; press again to untick.
3. `/ctbl`: the bass line shows `[lowest>any]` when the first Instrument is a Named table, and `[lowest]` when it is a Single table with played notes. Circle buttons show **L** everywhere (red on the Named table).
4. `/fpoa`: after `A  Apply source note type ...` come `b)ass note [...]`, `assume perfect 5th [...]`, `hide mb6 chords [...]`. `/fpoab` then `a`: value `[any]`, stays in the bass menu; `/fpoa5` and `/fpoa6` toggle and show `[true]` / `[false]`.
5. In `/fpoa`, pick another target Instrument with `I`, and change its source note type with `s`: the bass value recomputes (`[lowest>any]` becomes `[lowest]` on a Single table with notes).
6. In `/fpoa` press `.` and `,`, `N`, and `r`: the bass value follows each new Section.
7. Songs saved after toggling reopen with the same values (the options are the same Song fields as Chart > Options).
8. `/fpoah` (help) lists the new `/fpoab`, `/fpoa5`, `/fpoa6` lines.

## Notes

- `/ctb` uses the first Instrument only for the caption value; the setting itself is Song-wide, as everywhere.
- Not done: an `/fpo`-root shortcut `/fpob` (it would collide with the root menu's `a`, `p`, `c`, `m` layout); the menu is `/fpoab`.
